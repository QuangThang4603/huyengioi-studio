import express from 'express';
import { exec } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  db,
  uid,
  hashPassword,
  verifyPassword,
  initSchema,
  seedDemoDataIfNeeded,
  countWords,
  UPLOADS_DIR
} from './db.mjs';
import {
  generateIdeasForAuthor,
  expandAuthorIdea,
  coAuthorChapter,
  scanChapterContinuity,
  convertChapterToStoryboard,
  generateBookIntroduction,
  renderDetailedPanelImage,
  buildBookCoverSvg
} from './ai.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const shouldAutoOpen = process.argv.includes('--open') || process.env.AUTO_OPEN === '1';
const BASE_PORT = Number(process.env.PORT || 4688);

initSchema();
seedDemoDataIfNeeded();

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  }
  return out;
}

function createSession(userId) {
  const token = uid('sess') + '_' + uid('k');
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    token,
    userId,
    expires.toISOString(),
    now.toISOString()
  );
  return token;
}

function setSessionCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    `hg_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 60 * 60}`
  );
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'hg_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    displayName: u.display_name,
    bio: u.bio || '',
    aiModel: u.ai_model || 'gemini-2.5-flash',
    hasServerAiKey: Boolean((u.ai_api_key && u.ai_api_key.trim()) || process.env.GEMINI_API_KEY),
    hasCustomKey: Boolean(u.ai_api_key && u.ai_api_key.trim()),
    createdAt: u.created_at
  };
}

function getAuthUser(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || cookies.hg_session;
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT u.*, s.token AS session_token, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);

  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return row;
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để sử dụng xưởng sáng tác.' });
  }
  req.user = user;
  next();
}

function slugifyVi(str = '') {
  return (
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'the-gioi-moi'
  );
}

function loadWorldContext(worldId) {
  if (!worldId) return {};
  const world = db.prepare('SELECT * FROM worlds WHERE id = ?').get(worldId);
  if (!world) return {};
  const tiers = db.prepare('SELECT * FROM power_tiers WHERE world_id = ? ORDER BY rank_order ASC').all(worldId);
  const lores = db.prepare('SELECT * FROM lore_entries WHERE world_id = ? ORDER BY unlock_chapter ASC, created_at ASC').all(worldId);
  return { world, tiers, lores };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Upload custom image (base64 data URL -> /uploads/...)
  app.post('/api/upload-image', requireAuth, (req, res) => {
    try {
      const { dataUrl = '', prefix = 'img' } = req.body || {};
      const match = String(dataUrl).match(/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,(.+)$/i);
      if (!match) {
        return res.status(400).json({ error: 'Định dạng ảnh tải lên không hợp lệ.' });
      }
      const rawExt = match[1].toLowerCase();
      const ext = rawExt === 'svg+xml' ? 'svg' : rawExt === 'jpeg' ? 'jpg' : rawExt;
      const fileName = `${prefix}_${uid('f')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, fileName), Buffer.from(match[2], 'base64'));
      res.json({ url: `/uploads/${fileName}` });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==================== AUTH ROUTES ====================
  app.get('/api/auth/me', (req, res) => {
    const user = getAuthUser(req);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    try {
      const { email = '', username = '', displayName = '', password = '' } = req.body || {};
      const cleanEmail = email.trim().toLowerCase();
      const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      const cleanName = (displayName || username).trim();

      if (!cleanEmail || !cleanUser || password.length < 4) {
        return res.status(400).json({ error: 'Vui lòng nhập email, đạo hiệu (username) và mật khẩu từ 4 ký tự.' });
      }

      const dup = db
        .prepare('SELECT id FROM users WHERE email = ? OR username = ?')
        .get(cleanEmail, cleanUser);
      if (dup) {
        return res.status(409).json({ error: 'Email hoặc đạo hiệu này đã được đăng ký.' });
      }

      const id = uid('usr');
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO users (id, email, username, display_name, password_hash, bio, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(id, cleanEmail, cleanUser, cleanName, hashPassword(password), 'Tác giả Huyền Giới.', now);

      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      const token = createSession(id);
      setSessionCookie(res, token);
      res.status(201).json({ user: sanitizeUser(user), token });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { identifier = '', password = '' } = req.body || {};
    const clean = identifier.trim().toLowerCase();
    const user = db
      .prepare('SELECT * FROM users WHERE email = ? OR username = ?')
      .get(clean, clean);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Thông tin đăng nhập không chính xác.' });
    }
    const token = createSession(user.id);
    setSessionCookie(res, token);
    res.json({ user: sanitizeUser(user), token });
  });

  app.post('/api/auth/demo', (_req, res) => {
    seedDemoDataIfNeeded();
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get('macdinh');
    const token = createSession(user.id);
    setSessionCookie(res, token);
    res.json({ user: sanitizeUser(user), token });
  });

  app.post('/api/auth/logout', (req, res) => {
    const cookies = parseCookies(req.headers.cookie || '');
    if (cookies.hg_session) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(cookies.hg_session);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.put('/api/auth/ai-config', requireAuth, (req, res) => {
    const { aiApiKey, aiModel = 'gemini-2.5-flash' } = req.body || {};
    if (typeof aiApiKey === 'string') {
      db.prepare('UPDATE users SET ai_api_key = ?, ai_model = ? WHERE id = ?').run(
        aiApiKey.trim(),
        aiModel.trim() || 'gemini-2.5-flash',
        req.user.id
      );
    } else {
      db.prepare('UPDATE users SET ai_model = ? WHERE id = ?').run(
        aiModel.trim() || 'gemini-2.5-flash',
        req.user.id
      );
    }
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: sanitizeUser(updated) });
  });

  // ==================== PUBLIC SHELF & SPOILER-SAFE WIKI ====================
  app.get('/api/public/shelf', (req, res) => {
    const { q = '', subgenre = '' } = req.query;
    let rows = db
      .prepare(
        `SELECT w.*, u.display_name AS author_name, u.username AS author_username,
          (SELECT COUNT(*) FROM chapters c WHERE c.world_id = w.id AND c.is_published = 1) AS chapter_count,
          (SELECT COALESCE(SUM(c.word_count), 0) FROM chapters c WHERE c.world_id = w.id AND c.is_published = 1) AS total_words,
          (SELECT COUNT(*) FROM lore_entries l WHERE l.world_id = w.id) AS lore_count,
          (SELECT COUNT(*) FROM comic_panels p WHERE p.world_id = w.id) AS panel_count
         FROM worlds w
         JOIN users u ON u.id = w.user_id
         WHERE w.is_public = 1
         ORDER BY w.updated_at DESC`
      )
      .all();

    if (q) {
      const lq = String(q).toLowerCase();
      rows = rows.filter(
        (r) =>
          r.title.toLowerCase().includes(lq) ||
          (r.synopsis || '').toLowerCase().includes(lq) ||
          r.author_name.toLowerCase().includes(lq)
      );
    }
    if (subgenre) {
      rows = rows.filter((r) => r.subgenre === subgenre);
    }
    res.json({ worlds: rows });
  });

  app.get('/api/public/worlds/:slug', (req, res) => {
    const world = db
      .prepare(
        `SELECT w.*, u.display_name AS author_name, u.username AS author_username
         FROM worlds w
         JOIN users u ON u.id = w.user_id
         WHERE (w.slug = ? OR w.id = ?) AND w.is_public = 1`
      )
      .get(req.params.slug, req.params.slug);

    if (!world) return res.status(404).json({ error: 'Không tìm thấy thế giới công khai này.' });

    const chapters = db
      .prepare(
        `SELECT id, chapter_number, title, summary, word_count, updated_at
         FROM chapters
         WHERE world_id = ? AND is_published = 1
         ORDER BY chapter_number ASC`
      )
      .all(world.id);

    const maxChapter = chapters.length ? chapters[chapters.length - 1].chapter_number : 1;
    const uptoChapter = req.query.uptoChapter ? Number(req.query.uptoChapter) : maxChapter;

    const tiers = db
      .prepare('SELECT * FROM power_tiers WHERE world_id = ? ORDER BY rank_order ASC')
      .all(world.id);

    const rawLores = db
      .prepare('SELECT * FROM lore_entries WHERE world_id = ? ORDER BY unlock_chapter ASC, name ASC')
      .all(world.id);

    // Spoiler-safe gating inspired by Loreveil!
    const lores = rawLores.map((l) => {
      const locked = l.unlock_chapter > uptoChapter;
      if (locked) {
        return {
          id: l.id,
          category: l.category,
          name: l.name,
          aliases: '???',
          power_tier_name: 'Chưa mở khóa',
          summary: `🔒 Chống lộ tình tiết — Mục Lore này sẽ tự động mở khóa khi bạn đọc tới Chương ${l.unlock_chapter}.`,
          details: '',
          unlock_chapter: l.unlock_chapter,
          locked: true
        };
      }
      return { ...l, locked: false };
    });

    const panels = db
      .prepare('SELECT * FROM comic_panels WHERE world_id = ? ORDER BY panel_order ASC')
      .all(world.id);

    res.json({ world, chapters, tiers, lores, panels, uptoChapter, maxChapter });
  });

  app.get('/api/public/worlds/:slug/chapters/:num', (req, res) => {
    const world = db
      .prepare('SELECT * FROM worlds WHERE (slug = ? OR id = ?) AND is_public = 1')
      .get(req.params.slug, req.params.slug);
    if (!world) return res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });

    const chapterNum = Number(req.params.num);
    const chapter = db
      .prepare('SELECT * FROM chapters WHERE world_id = ? AND chapter_number = ? AND is_published = 1')
      .get(world.id, chapterNum);
    if (!chapter) return res.status(404).json({ error: 'Không tìm thấy chương truyện.' });

    const panels = db
      .prepare('SELECT * FROM comic_panels WHERE chapter_id = ? ORDER BY panel_order ASC')
      .all(chapter.id);

    const allNums = db
      .prepare('SELECT chapter_number, title FROM chapters WHERE world_id = ? AND is_published = 1 ORDER BY chapter_number ASC')
      .all(world.id);

    res.json({ world, chapter, panels, chaptersNav: allNums });
  });

  // ==================== STUDIO WORLDS CRUD ====================
  app.get('/api/worlds', requireAuth, (req, res) => {
    const worlds = db
      .prepare(
        `SELECT w.*,
          (SELECT COUNT(*) FROM chapters c WHERE c.world_id = w.id) AS chapter_count,
          (SELECT COUNT(*) FROM lore_entries l WHERE l.world_id = w.id) AS lore_count,
          (SELECT COUNT(*) FROM comic_panels p WHERE p.world_id = w.id) AS panel_count,
          (SELECT COUNT(*) FROM power_tiers t WHERE t.world_id = w.id) AS tier_count
         FROM worlds w
         WHERE w.user_id = ?
         ORDER BY w.updated_at DESC`
      )
      .all(req.user.id);
    res.json({ worlds });
  });

  app.post('/api/worlds', requireAuth, (req, res) => {
    const {
      title = '',
      subtitle = '',
      subgenre = 'Đông Phương Huyền Huyễn',
      formatMode = 'hybrid',
      synopsis = '',
      styleGuide = '',
      artStyle = 'Thủy mặc kim sắc Manhua',
      seedData = null
    } = req.body || {};

    if (!title.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập tên Thế Giới / Tác phẩm.' });
    }

    const id = uid('wld');
    const now = new Date().toISOString();
    const baseSlug = slugifyVi(title);
    const slug = `${baseSlug}-${id.slice(-4)}`;

    db.prepare(
      `INSERT INTO worlds (id, user_id, slug, title, subtitle, subgenre, format_mode, synopsis, style_guide, art_style, is_public, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'Đang ra', ?, ?)`
    ).run(
      id,
      req.user.id,
      slug,
      title.trim(),
      subtitle.trim(),
      subgenre,
      formatMode,
      synopsis.trim(),
      styleGuide.trim() || 'Văn phong cổ phong trầm hùng, nhất quán cảnh giới và nhân quả.',
      artStyle.trim(),
      now,
      now
    );

    // Populate realms & lore if created directly from an AI Seed!
    if (seedData) {
      if (typeof seedData.realmPreview === 'string' && seedData.realmPreview.includes('→')) {
        const stages = seedData.realmPreview.split('→').map((s) => s.trim()).filter(Boolean);
        const insTier = db.prepare(
          `INSERT INTO power_tiers (id, world_id, rank_order, name, sub_stages, lifespan, abilities, breakthrough_condition)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        );
        stages.forEach((stName, i) => {
          insTier.run(
            uid('tier'),
            id,
            i + 1,
            stName,
            'Sơ kỳ · Trung kỳ · Hậu kỳ · Viên mãn',
            `${(i + 1) * 200} năm`,
            i < 2 ? 'Cường hóa chân nguyên, chưa thể ngự không đường dài.' : 'Chưởng khống linh vực, ngự không phi hành.',
            `Vượt qua khảo nghiệm đạo tâm tầng thứ ${i + 1}.`
          );
        });
      }

      if (Array.isArray(seedData.suggestedLore)) {
        const insLore = db.prepare(
          `INSERT INTO lore_entries (id, world_id, category, name, aliases, power_tier_name, summary, details, unlock_chapter, status_tag, created_at, updated_at)
           VALUES (?, ?, ?, ?, '', ?, ?, '', 1, 'Đã xác lập', ?, ?)`
        );
        for (const item of seedData.suggestedLore) {
          if (item?.name) {
            insLore.run(
              uid('lore'),
              id,
              item.category || 'artifact',
              item.name,
              item.power_tier_name || '',
              item.summary || '',
              now,
              now
            );
          }
        }
      }
    } else {
      // Default starter cultivation tiers for any brand-new Xuanhuan world
      const starterTiers = [
        [1, 'Tụ Khí Cảnh', 'Dẫn linh nhập thể, mở mười hai kinh mạch, chưa thể phi hành.'],
        [2, 'Trúc Cơ Cảnh', 'Đúc Đạo Đài chân nguyên, mượn gió lướt ngắn, thọ 200 năm.'],
        [3, 'Kim Đan Cảnh', 'Ngưng kết Kim Đan bất hoại, chính thức ngự kiếm phi hành.'],
        [4, 'Nguyên Anh Cảnh', 'Phá đan sinh anh, thần thức bao phủ trăm dặm.']
      ];
      const insTier = db.prepare(
        `INSERT INTO power_tiers (id, world_id, rank_order, name, sub_stages, lifespan, abilities, breakthrough_condition)
         VALUES (?, ?, ?, ?, 'Sơ kỳ · Trung kỳ · Hậu kỳ · Viên mãn', '200+ năm', ?, 'Độ kiếp đột phá')`
      );
      for (const [r, n, ab] of starterTiers) {
        insTier.run(uid('tier'), id, r, n, ab);
      }
    }

    const world = db.prepare('SELECT * FROM worlds WHERE id = ?').get(id);
    res.status(201).json({ world });
  });

  app.get('/api/worlds/:id', requireAuth, (req, res) => {
    const world = db
      .prepare('SELECT * FROM worlds WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);
    if (!world) return res.status(404).json({ error: 'Không tìm thấy thế giới hoặc bạn không có quyền truy cập.' });

    const tiers = db.prepare('SELECT * FROM power_tiers WHERE world_id = ? ORDER BY rank_order ASC').all(world.id);
    const lores = db.prepare('SELECT * FROM lore_entries WHERE world_id = ? ORDER BY unlock_chapter ASC, created_at DESC').all(world.id);
    const chapters = db.prepare('SELECT * FROM chapters WHERE world_id = ? ORDER BY chapter_number ASC').all(world.id);
    const panels = db.prepare('SELECT * FROM comic_panels WHERE world_id = ? ORDER BY panel_order ASC').all(world.id);
    const ideas = db
      .prepare('SELECT * FROM idea_threads WHERE world_id = ? OR (user_id = ? AND world_id IS NULL) ORDER BY created_at DESC LIMIT 25')
      .all(world.id, req.user.id);

    res.json({ world, tiers, lores, chapters, panels, ideas });
  });

  app.put('/api/worlds/:id', requireAuth, (req, res) => {
    const existing = db.prepare('SELECT * FROM worlds WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy thế giới.' });

    const {
      title = existing.title,
      subtitle = existing.subtitle,
      subgenre = existing.subgenre,
      format_mode = existing.format_mode,
      synopsis = existing.synopsis,
      intro_blurb = existing.intro_blurb,
      protagonist_hook = existing.protagonist_hook,
      author_note = existing.author_note,
      tags = existing.tags,
      cover_url = existing.cover_url,
      style_guide = existing.style_guide,
      art_style = existing.art_style,
      is_public = existing.is_public,
      status = existing.status
    } = req.body || {};

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE worlds
       SET title = ?, subtitle = ?, subgenre = ?, format_mode = ?, synopsis = ?, intro_blurb = ?, protagonist_hook = ?, author_note = ?, tags = ?, cover_url = ?, style_guide = ?, art_style = ?, is_public = ?, status = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      title,
      subtitle,
      subgenre,
      format_mode,
      synopsis,
      intro_blurb,
      protagonist_hook,
      author_note,
      tags,
      cover_url,
      style_guide,
      art_style,
      is_public ? 1 : 0,
      status,
      now,
      existing.id
    );

    res.json({ world: db.prepare('SELECT * FROM worlds WHERE id = ?').get(existing.id) });
  });

  // Publish / Unpublish Novel onto Public Shelf + Stamp Publication
  app.post('/api/worlds/:id/publish', requireAuth, (req, res) => {
    const existing = db.prepare('SELECT * FROM worlds WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy bộ truyện.' });

    const { publish = true, status = existing.status || 'Đang ra', publishAllChapters = true } = req.body || {};
    const now = new Date().toISOString();
    let coverUrl = existing.cover_url || '';

    if (publish && !coverUrl) {
      const svg = buildBookCoverSvg({ world: existing, authorName: req.user.display_name });
      const fileName = `cover_${existing.id}_${Date.now()}.svg`;
      fs.writeFileSync(path.join(UPLOADS_DIR, fileName), svg, 'utf-8');
      coverUrl = `/uploads/${fileName}`;
    }

    db.prepare(
      `UPDATE worlds
       SET is_public = ?, status = ?, cover_url = ?, published_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(publish ? 1 : 0, status, coverUrl, publish ? now : existing.published_at, now, existing.id);

    if (publish && publishAllChapters) {
      db.prepare('UPDATE chapters SET is_published = 1 WHERE world_id = ?').run(existing.id);
    }

    res.json({
      world: db.prepare('SELECT * FROM worlds WHERE id = ?').get(existing.id)
    });
  });

  // Export Complete Novel Volume (Ebook HTML/PDF-ready, Word .doc, Markdown .md, Plaintext .txt)
  app.get('/api/worlds/:id/export', (req, res) => {
    const world = db
      .prepare(
        `SELECT w.*, u.display_name AS author_name
         FROM worlds w
         JOIN users u ON u.id = w.user_id
         WHERE w.id = ? OR w.slug = ?`
      )
      .get(req.params.id, req.params.id);
    if (!world) return res.status(404).json({ error: 'Không tìm thấy bộ truyện để xuất file.' });

    const authUser = getAuthUser(req);
    const isOwner = authUser && authUser.id === world.user_id;
    if (!world.is_public && !isOwner) {
      return res.status(403).json({ error: 'Bộ truyện này đang ở chế độ riêng tư.' });
    }

    const chapters = db
      .prepare(
        `SELECT * FROM chapters
         WHERE world_id = ? ${isOwner ? '' : 'AND is_published = 1'}
         ORDER BY chapter_number ASC`
      )
      .all(world.id);
    const tiers = db.prepare('SELECT * FROM power_tiers WHERE world_id = ? ORDER BY rank_order ASC').all(world.id);
    const format = String(req.query.format || 'html').toLowerCase();
    const safeSlug = world.slug || 'tieu-thuyet-huyen-gioi';
    const blurbText = world.intro_blurb || world.synopsis || '';

    if (format === 'txt') {
      const lines = [
        `====================================================`,
        `${world.title.toUpperCase()}`,
        world.subtitle ? `${world.subtitle}` : '',
        `Tác giả: ${world.author_name} | Thể loại: ${world.subgenre} | Trạng thái: ${world.status}`,
        `====================================================`,
        '',
        '【GIỚI THIỆU BỘ TRUYỆN】',
        blurbText,
        '',
        ...chapters.flatMap((c) => [
          `----------------------------------------------------`,
          `CHƯƠNG ${c.chapter_number}: ${c.title.toUpperCase()}`,
          `----------------------------------------------------`,
          '',
          c.content,
          ''
        ])
      ];
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}.txt"`);
      return res.send(lines.join('\r\n'));
    }

    if (format === 'md') {
      const md = [
        `# ${world.title}`,
        world.subtitle ? `> *${world.subtitle}*` : '',
        '',
        `- **Tác giả:** ${world.author_name}`,
        `- **Phân nhánh:** ${world.subgenre}`,
        `- **Trạng thái:** ${world.status}`,
        world.tags ? `- **Nhãn:** ${world.tags}` : '',
        '',
        `## Giới Thiệu Bộ Truyện`,
        blurbText,
        '',
        tiers.length
          ? `## Thang Cảnh Giới Tu Luyện\n` +
            tiers.map((t) => `${t.rank_order}. **${t.name}** (${t.sub_stages}) — ${t.abilities}`).join('\n')
          : '',
        '',
        ...chapters.map((c) => `---\n\n## Chương ${c.chapter_number}: ${c.title}\n\n${c.content}\n`)
      ].join('\n');
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}.md"`);
      return res.send(md);
    }

    // Rich Book HTML (supports both standalone Ebook .html + Print-to-PDF and Word .doc)
    const isDoc = format === 'doc';
    const esc = (s = '') =>
      String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const htmlBook = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${esc(world.title)} — ${esc(world.author_name)}</title>
  <style>
    body { font-family: 'Literata', 'Times New Roman', Georgia, serif; max-width: 780px; margin: 0 auto; padding: 40px 26px; background: #faf6ec; color: #1f1c18; line-height: 1.85; }
    .no-print { text-align: right; margin-bottom: 24px; font-family: sans-serif; }
    .print-btn { background: #9a7428; color: #fff; border: none; padding: 10px 18px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .cover-box { text-align: center; border: 2px solid #9a7428; padding: 48px 28px; margin-bottom: 42px; background: #fffdf7; }
    h1 { font-size: 36px; margin: 10px 0; color: #1a1610; }
    .sub { font-style: italic; color: #7a5c1e; font-size: 19px; margin-bottom: 16px; }
    .meta { font-family: sans-serif; font-size: 13px; color: #665e50; }
    .section { margin-bottom: 40px; page-break-after: always; }
    h2 { border-bottom: 1px solid #d5c7a8; padding-bottom: 8px; color: #3a2e16; }
    p.indent { text-indent: 1.6em; margin: 0 0 1.15em; font-size: 18px; }
    @media print { body { background: #fff; padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  ${isDoc ? '' : `<div class="no-print"><button class="print-btn" onclick="window.print()">In sách / Lưu thành PDF</button></div>`}
  <div class="cover-box section">
    <div class="meta">${esc(world.subgenre)} · ${esc(world.status)}</div>
    <h1>${esc(world.title)}</h1>
    <div class="sub">${esc(world.subtitle || '')}</div>
    <div class="meta">Tác giả: <strong>${esc(world.author_name)}</strong> · Xuất bản trên HUYỀN GIỚI</div>
  </div>
  <div class="section">
    <h2>Giới Thiệu Bộ Truyện</h2>
    ${blurbText
      .split(/\n\s*\n/)
      .map((p) => `<p>${esc(p)}</p>`)
      .join('')}
    ${
      tiers.length
        ? `<h3>Thang Cảnh Giới Tu Luyện</h3><ul>` +
          tiers.map((t) => `<li><strong>Bậc ${t.rank_order} — ${esc(t.name)}:</strong> ${esc(t.abilities)}</li>`).join('') +
          `</ul>`
        : ''
    }
  </div>
  ${chapters
    .map(
      (c) => `<div class="section">
    <h2>Chương ${c.chapter_number}: ${esc(c.title)}</h2>
    ${c.content
      .split(/\n\s*\n/)
      .map((p) => `<p class="indent">${esc(p)}</p>`)
      .join('')}
  </div>`
    )
    .join('')}
</body>
</html>`;

    if (isDoc) {
      res.setHeader('Content-Type', 'application/msword; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}.doc"`);
      return res.send('\ufeff' + htmlBook);
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-ebook.html"`);
    }
    return res.send(htmlBook);
  });

  // ==================== POWER TIERS (THANG CẢNH GIỚI) ====================
  app.post('/api/worlds/:id/tiers', requireAuth, (req, res) => {
    const world = db.prepare('SELECT id FROM worlds WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!world) return res.status(404).json({ error: 'Không tìm thấy thế giới.' });

    const maxRow = db.prepare('SELECT MAX(rank_order) AS mx FROM power_tiers WHERE world_id = ?').get(world.id);
    const nextRank = Number(req.body?.rank_order) || (maxRow?.mx || 0) + 1;
    const id = uid('tier');
    db.prepare(
      `INSERT INTO power_tiers (id, world_id, rank_order, name, sub_stages, lifespan, abilities, breakthrough_condition)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      world.id,
      nextRank,
      req.body?.name || `Cảnh giới bậc ${nextRank}`,
      req.body?.sub_stages || 'Sơ kỳ · Trung kỳ · Hậu kỳ · Viên mãn',
      req.body?.lifespan || '500 năm',
      req.body?.abilities || '',
      req.body?.breakthrough_condition || ''
    );
    res.status(201).json({ tier: db.prepare('SELECT * FROM power_tiers WHERE id = ?').get(id) });
  });

  app.delete('/api/tiers/:tierId', requireAuth, (req, res) => {
    const row = db
      .prepare('SELECT t.id FROM power_tiers t JOIN worlds w ON w.id = t.world_id WHERE t.id = ? AND w.user_id = ?')
      .get(req.params.tierId, req.user.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy cảnh giới.' });
    db.prepare('DELETE FROM power_tiers WHERE id = ?').run(row.id);
    res.json({ ok: true });
  });

  // ==================== LOREBOOK CRUD ====================
  app.post('/api/worlds/:id/lores', requireAuth, (req, res) => {
    const world = db.prepare('SELECT id FROM worlds WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!world) return res.status(404).json({ error: 'Không tìm thấy thế giới.' });

    const {
      category = 'character',
      name = '',
      aliases = '',
      power_tier_name = '',
      summary = '',
      details = '',
      unlock_chapter = 1,
      status_tag = 'Đã xác lập'
    } = req.body || {};

    if (!name.trim()) return res.status(400).json({ error: 'Vui lòng nhập tên mục Lore.' });

    const id = uid('lore');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO lore_entries (id, world_id, category, name, aliases, power_tier_name, summary, details, unlock_chapter, status_tag, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      world.id,
      category,
      name.trim(),
      aliases.trim(),
      power_tier_name.trim(),
      summary.trim(),
      details.trim(),
      Number(unlock_chapter) || 1,
      status_tag,
      now,
      now
    );
    db.prepare('UPDATE worlds SET updated_at = ? WHERE id = ?').run(now, world.id);
    res.status(201).json({ lore: db.prepare('SELECT * FROM lore_entries WHERE id = ?').get(id) });
  });

  app.delete('/api/lores/:loreId', requireAuth, (req, res) => {
    const row = db
      .prepare('SELECT l.id FROM lore_entries l JOIN worlds w ON w.id = l.world_id WHERE l.id = ? AND w.user_id = ?')
      .get(req.params.loreId, req.user.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy mục Lore.' });
    db.prepare('DELETE FROM lore_entries WHERE id = ?').run(row.id);
    res.json({ ok: true });
  });

  // ==================== CHAPTERS CRUD ====================
  app.post('/api/worlds/:id/chapters', requireAuth, (req, res) => {
    const world = db.prepare('SELECT id FROM worlds WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!world) return res.status(404).json({ error: 'Không tìm thấy thế giới.' });

    const maxRow = db.prepare('SELECT MAX(chapter_number) AS mx FROM chapters WHERE world_id = ?').get(world.id);
    const nextNum = Number(req.body?.chapter_number) || (maxRow?.mx || 0) + 1;
    const content = req.body?.content || '';
    const title = (req.body?.title || `Chương mới ${nextNum}`).trim();
    const summary = (req.body?.summary || '').trim();
    const id = uid('ch');
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO chapters (id, world_id, chapter_number, title, summary, content, word_count, continuity_notes_json, is_published, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, '[]', 1, ?, ?)`
    ).run(id, world.id, nextNum, title, summary, content, countWords(content), now, now);

    db.prepare('UPDATE worlds SET updated_at = ? WHERE id = ?').run(now, world.id);
    res.status(201).json({ chapter: db.prepare('SELECT * FROM chapters WHERE id = ?').get(id) });
  });

  app.put('/api/chapters/:chapterId', requireAuth, (req, res) => {
    const existing = db
      .prepare('SELECT c.* FROM chapters c JOIN worlds w ON w.id = c.world_id WHERE c.id = ? AND w.user_id = ?')
      .get(req.params.chapterId, req.user.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy chương truyện.' });

    const title = req.body?.title ?? existing.title;
    const summary = req.body?.summary ?? existing.summary;
    const content = req.body?.content ?? existing.content;
    const continuity_notes_json = req.body?.continuity_notes_json
      ? JSON.stringify(req.body.continuity_notes_json)
      : existing.continuity_notes_json;
    const is_published = req.body?.is_published !== undefined ? (req.body.is_published ? 1 : 0) : existing.is_published;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE chapters
       SET title = ?, summary = ?, content = ?, word_count = ?, continuity_notes_json = ?, is_published = ?, updated_at = ?
       WHERE id = ?`
    ).run(title, summary, content, countWords(content), continuity_notes_json, is_published, now, existing.id);

    db.prepare('UPDATE worlds SET updated_at = ? WHERE id = ?').run(now, existing.world_id);
    res.json({ chapter: db.prepare('SELECT * FROM chapters WHERE id = ?').get(existing.id) });
  });

  app.delete('/api/chapters/:chapterId', requireAuth, (req, res) => {
    const existing = db
      .prepare('SELECT c.id FROM chapters c JOIN worlds w ON w.id = c.world_id WHERE c.id = ? AND w.user_id = ?')
      .get(req.params.chapterId, req.user.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy chương truyện.' });
    db.prepare('DELETE FROM chapters WHERE id = ?').run(existing.id);
    res.json({ ok: true });
  });

  // ==================== MANHUA COMIC PANELS CRUD ====================
  app.post('/api/worlds/:id/panels', requireAuth, (req, res) => {
    const world = db.prepare('SELECT id FROM worlds WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!world) return res.status(404).json({ error: 'Không tìm thấy thế giới.' });

    const { panels = null, chapter_id = null } = req.body || {};
    const now = new Date().toISOString();

    // Batch insert support (from Storyboard converter or Idea Studio!)
    if (Array.isArray(panels)) {
      if (req.body.replaceChapterPanels && chapter_id) {
        db.prepare('DELETE FROM comic_panels WHERE world_id = ? AND chapter_id = ?').run(world.id, chapter_id);
      }
      const maxRow = db.prepare('SELECT MAX(panel_order) AS mx FROM comic_panels WHERE world_id = ?').get(world.id);
      let order = req.body.replaceChapterPanels ? 1 : (maxRow?.mx || 0) + 1;

      const ins = db.prepare(
        `INSERT INTO comic_panels (id, world_id, chapter_id, panel_order, layout_type, camera_angle, scene_description, dialogue, sfx, image_prompt, image_url, mood_palette, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const inserted = [];
      for (const p of panels) {
        const pid = uid('pnl');
        ins.run(
          pid,
          world.id,
          chapter_id || null,
          order++,
          p.layout_type || 'wide',
          p.camera_angle || 'Góc điện ảnh',
          p.scene_description || '',
          p.dialogue || '',
          p.sfx || '',
          p.image_prompt || '',
          p.image_url || '',
          p.mood_palette || 'ink-gold',
          now
        );
        inserted.push(db.prepare('SELECT * FROM comic_panels WHERE id = ?').get(pid));
      }
      return res.status(201).json({ panels: inserted });
    }

    const maxRow = db.prepare('SELECT MAX(panel_order) AS mx FROM comic_panels WHERE world_id = ?').get(world.id);
    const id = uid('pnl');
    db.prepare(
      `INSERT INTO comic_panels (id, world_id, chapter_id, panel_order, layout_type, camera_angle, scene_description, dialogue, sfx, image_prompt, image_url, mood_palette, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      world.id,
      chapter_id || null,
      (maxRow?.mx || 0) + 1,
      req.body?.layout_type || 'wide',
      req.body?.camera_angle || 'Góc thấp ngưỡng vọng',
      req.body?.scene_description || 'Mô tả khung tranh mới...',
      req.body?.dialogue || '',
      req.body?.sfx || 'KENG!',
      req.body?.image_prompt || '',
      req.body?.image_url || '',
      req.body?.mood_palette || 'ink-gold',
      now
    );

    res.status(201).json({ panel: db.prepare('SELECT * FROM comic_panels WHERE id = ?').get(id) });
  });

  app.put('/api/panels/:panelId', requireAuth, (req, res) => {
    const existing = db
      .prepare('SELECT p.* FROM comic_panels p JOIN worlds w ON w.id = p.world_id WHERE p.id = ? AND w.user_id = ?')
      .get(req.params.panelId, req.user.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy khung tranh.' });

    const {
      layout_type = existing.layout_type,
      camera_angle = existing.camera_angle,
      scene_description = existing.scene_description,
      dialogue = existing.dialogue,
      sfx = existing.sfx,
      image_prompt = existing.image_prompt,
      image_url = existing.image_url,
      mood_palette = existing.mood_palette
    } = req.body || {};

    db.prepare(
      `UPDATE comic_panels
       SET layout_type = ?, camera_angle = ?, scene_description = ?, dialogue = ?, sfx = ?, image_prompt = ?, image_url = ?, mood_palette = ?
       WHERE id = ?`
    ).run(layout_type, camera_angle, scene_description, dialogue, sfx, image_prompt, image_url, mood_palette, existing.id);

    res.json({ panel: db.prepare('SELECT * FROM comic_panels WHERE id = ?').get(existing.id) });
  });

  app.delete('/api/panels/:panelId', requireAuth, (req, res) => {
    const existing = db
      .prepare('SELECT p.id FROM comic_panels p JOIN worlds w ON w.id = p.world_id WHERE p.id = ? AND w.user_id = ?')
      .get(req.params.panelId, req.user.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy khung tranh.' });
    db.prepare('DELETE FROM comic_panels WHERE id = ?').run(existing.id);
    res.json({ ok: true });
  });

  // ==================== 2-WAY AI IDEATION & CO-AUTHOR ENDPOINTS ====================
  app.get('/api/ideas', requireAuth, (req, res) => {
    const { worldId } = req.query;
    const rows = worldId
      ? db
          .prepare('SELECT * FROM idea_threads WHERE user_id = ? AND (world_id = ? OR world_id IS NULL) ORDER BY created_at DESC LIMIT 30')
          .all(req.user.id, String(worldId))
      : db.prepare('SELECT * FROM idea_threads WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').all(req.user.id);
    res.json({ ideas: rows });
  });

  // Direction 1: AI -> Author ("Đưa ra ý tưởng cho người làm")
  app.post('/api/ai/ideas/generate', requireAuth, async (req, res) => {
    try {
      const { worldId = null, params = {} } = req.body || {};
      const worldContext = worldId ? loadWorldContext(worldId) : {};
      const result = await generateIdeasForAuthor({
        apiKey: req.user.ai_api_key,
        model: req.user.ai_model,
        params,
        worldContext
      });

      const id = uid('idea');
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO idea_threads (id, world_id, user_id, direction, input_prompt, parameters_json, response_json, is_saved, created_at)
         VALUES (?, ?, ?, 'ai_to_author', ?, ?, ?, 1, ?)`
      ).run(
        id,
        worldId || null,
        req.user.id,
        params.customHint || `${params.subgenre || 'Huyền Huyễn'} · ${params.trope || 'Cơ duyên nghịch thiên'}`,
        JSON.stringify(params),
        JSON.stringify(result),
        now
      );

      res.json({ threadId: id, result });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Direction 2: Author -> AI ("Người làm đưa ý tưởng và trả về")
  app.post('/api/ai/ideas/expand', requireAuth, async (req, res) => {
    try {
      const { worldId = null, authorIdea = '', outputFocus = 'full' } = req.body || {};
      if (!authorIdea.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập ý tưởng, câu mở đầu hoặc tình tiết bạn muốn AI phát triển.' });
      }
      const worldContext = worldId ? loadWorldContext(worldId) : {};
      const result = await expandAuthorIdea({
        apiKey: req.user.ai_api_key,
        model: req.user.ai_model,
        authorIdea,
        outputFocus,
        worldContext
      });

      const id = uid('idea');
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO idea_threads (id, world_id, user_id, direction, input_prompt, parameters_json, response_json, is_saved, created_at)
         VALUES (?, ?, ?, 'author_to_ai', ?, ?, ?, 1, ?)`
      ).run(
        id,
        worldId || null,
        req.user.id,
        authorIdea.trim(),
        JSON.stringify({ outputFocus }),
        JSON.stringify(result),
        now
      );

      res.json({ threadId: id, result });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Co-author chapter continuation
  app.post('/api/ai/chapters/coauthor', requireAuth, async (req, res) => {
    try {
      const { worldId, chapterTitle = '', currentContent = '', instruction = '', lengthMode = 'vừa' } = req.body || {};
      const worldContext = worldId ? loadWorldContext(worldId) : {};
      const result = await coAuthorChapter({
        apiKey: req.user.ai_api_key,
        model: req.user.ai_model,
        chapterTitle,
        currentContent,
        instruction,
        lengthMode,
        worldContext
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Scan chapter continuity & extract Lore Inbox candidates
  app.post('/api/ai/chapters/scan', requireAuth, async (req, res) => {
    try {
      const { worldId, chapterId = null, chapterTitle = '', content = '' } = req.body || {};
      const worldContext = worldId ? loadWorldContext(worldId) : {};
      const result = await scanChapterContinuity({
        apiKey: req.user.ai_api_key,
        model: req.user.ai_model,
        chapterTitle,
        content,
        worldContext
      });

      if (chapterId) {
        db.prepare('UPDATE chapters SET continuity_notes_json = ? WHERE id = ?').run(
          JSON.stringify(result.continuityNotes || []),
          chapterId
        );
      }

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Convert Chapter to Manhua Storyboard Panels
  app.post('/api/ai/storyboard/convert', requireAuth, async (req, res) => {
    try {
      const { worldId, chapterId = null, chapterTitle = '', content = '', panelCount = 4, autoSave = true } = req.body || {};
      const worldContext = worldId ? loadWorldContext(worldId) : {};
      const result = await convertChapterToStoryboard({
        apiKey: req.user.ai_api_key,
        model: req.user.ai_model,
        chapterTitle,
        content,
        panelCount,
        worldContext
      });

      let savedPanels = result.panels || [];
      if (autoSave && worldId && Array.isArray(result.panels)) {
        if (chapterId) {
          db.prepare('DELETE FROM comic_panels WHERE world_id = ? AND chapter_id = ?').run(worldId, chapterId);
        }
        const now = new Date().toISOString();
        const ins = db.prepare(
          `INSERT INTO comic_panels (id, world_id, chapter_id, panel_order, layout_type, camera_angle, scene_description, dialogue, sfx, image_prompt, image_url, mood_palette, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
        );
        savedPanels = result.panels.map((p, idx) => {
          const pid = uid('pnl');
          ins.run(
            pid,
            worldId,
            chapterId || null,
            idx + 1,
            p.layout_type || 'wide',
            p.camera_angle || 'Góc điện ảnh',
            p.scene_description || '',
            p.dialogue || '',
            p.sfx || '',
            p.image_prompt || '',
            p.mood_palette || 'ink-gold',
            now
          );
          return db.prepare('SELECT * FROM comic_panels WHERE id = ?').get(pid);
        });
      }

      res.json({ engineUsed: result.engineUsed, panels: savedPanels });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Generate Captivating Book Introduction / Văn Án
  app.post('/api/ai/worlds/generate-intro', requireAuth, async (req, res) => {
    try {
      const { worldId } = req.body || {};
      const worldContext = loadWorldContext(worldId);
      if (!worldContext.world || worldContext.world.user_id !== req.user.id) {
        return res.status(404).json({ error: 'Không tìm thấy bộ truyện.' });
      }
      const chapters = db
        .prepare('SELECT chapter_number, title, summary, content FROM chapters WHERE world_id = ? ORDER BY chapter_number ASC LIMIT 6')
        .all(worldId);

      const intro = await generateBookIntroduction({
        apiKey: req.user.ai_api_key,
        model: req.user.ai_model,
        worldContext,
        chapters
      });
      res.json(intro);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Generate High-Detail Book Cover Artwork
  app.post('/api/ai/worlds/generate-cover', requireAuth, async (req, res) => {
    try {
      const { worldId, artPreset = 'manhua-cel' } = req.body || {};
      const worldContext = loadWorldContext(worldId);
      const world = worldContext.world;
      if (!world || world.user_id !== req.user.id) {
        return res.status(404).json({ error: 'Không tìm thấy bộ truyện.' });
      }

      // Render detailed cover art (attempts AI Flux/Imagen vertical cover first, falls back to ornate gold cover SVG)
      let coverUrl = '';
      const rendered = await renderDetailedPanelImage({
        apiKey: req.user.ai_api_key,
        panel: {
          id: `cov_${world.id}`,
          layout_type: 'tall',
          camera_angle: 'Epic Xuanhuan Novel Book Cover Composition',
          scene_description: `Vertical fantasy novel cover art for "${world.title}": ${world.synopsis || world.subtitle || 'lone sword cultivator facing celestial gate'}`,
          mood_palette: 'ink-gold'
        },
        worldContext,
        artPreset,
        uploadsDir: UPLOADS_DIR
      });

      if (rendered.source === 'detailed-xuanhuan-svg') {
        const svg = buildBookCoverSvg({ world, authorName: req.user.display_name });
        const fileName = `cover_${world.id}_${Date.now()}.svg`;
        fs.writeFileSync(path.join(UPLOADS_DIR, fileName), svg, 'utf-8');
        coverUrl = `/uploads/${fileName}`;
      } else {
        coverUrl = rendered.imageUrl;
      }

      db.prepare('UPDATE worlds SET cover_url = ?, updated_at = ? WHERE id = ?').run(
        coverUrl,
        new Date().toISOString(),
        world.id
      );
      res.json({ coverUrl, source: rendered.source });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Render High-Detail Manhua Panel Artwork (Single Panel or Batch All Panels)
  app.post('/api/ai/panels/render-image', requireAuth, async (req, res) => {
    try {
      const { worldId, panelId = null, artPreset = 'manhua-cel' } = req.body || {};
      const worldContext = loadWorldContext(worldId);
      if (!worldContext.world || worldContext.world.user_id !== req.user.id) {
        return res.status(404).json({ error: 'Không tìm thấy thế giới.' });
      }

      const targetPanels = panelId
        ? db.prepare('SELECT * FROM comic_panels WHERE id = ? AND world_id = ?').all(panelId, worldId)
        : db.prepare('SELECT * FROM comic_panels WHERE world_id = ? ORDER BY panel_order ASC').all(worldId);

      if (!targetPanels.length) {
        return res.status(404).json({ error: 'Không tìm thấy khung tranh nào để vẽ.' });
      }

      const updatedPanels = [];
      for (const p of targetPanels) {
        const rendered = await renderDetailedPanelImage({
          apiKey: req.user.ai_api_key,
          panel: p,
          worldContext,
          artPreset,
          uploadsDir: UPLOADS_DIR
        });
        db.prepare(
          `UPDATE comic_panels
           SET image_url = ?, image_prompt = ?, art_preset = ?, detail_level = 'ultra'
           WHERE id = ?`
        ).run(rendered.imageUrl, rendered.imagePrompt, artPreset, p.id);

        updatedPanels.push({
          ...db.prepare('SELECT * FROM comic_panels WHERE id = ?').get(p.id),
          render_source: rendered.source
        });
      }

      res.json({ panels: updatedPanels });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==================== FRONTEND VITE / STATIC SERVING ====================
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: { middlewareMode: true },
      appType: 'custom'
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    const distPath = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  function checkHostInUse(port, host) {
    return new Promise((resolve) => {
      const sock = new net.Socket();
      sock.setTimeout(250);
      sock.once('connect', () => {
        sock.destroy();
        resolve(true);
      });
      sock.once('timeout', () => {
        sock.destroy();
        resolve(false);
      });
      sock.once('error', () => {
        sock.destroy();
        resolve(false);
      });
      sock.connect(port, host);
    });
  }

  async function isPortCompletelyFree(port) {
    const [v4Used, v6Used] = await Promise.all([
      checkHostInUse(port, '127.0.0.1'),
      checkHostInUse(port, '::1')
    ]);
    return !v4Used && !v6Used;
  }

  async function listenWithFallback(port, maxTries = 15) {
    const free = await isPortCompletelyFree(port);
    if (!free && maxTries > 0) {
      console.log(`[HUYỀN GIỚI] Cổng ${port} đang có ứng dụng khác chạy, tự động chuyển sang cổng ${port + 1}...`);
      return listenWithFallback(port + 1, maxTries - 1);
    }

    const httpServer = http.createServer(app);
    httpServer.on('error', (err) => {
      if (err.code === 'EADDRINUSE' && maxTries > 0) {
        console.log(`[HUYỀN GIỚI] Cổng ${port} đang bận, tự động chuyển sang cổng ${port + 1}...`);
        listenWithFallback(port + 1, maxTries - 1);
      } else {
        console.error('[HUYỀN GIỚI] Lỗi khởi động máy chủ:', err.message);
        process.exit(1);
      }
    });

    httpServer.listen(port, () => {
      const url = `http://localhost:${port}`;
      console.log('==========================================================');
      console.log(`  [HUYỀN GIỚI] Web đã sẵn sàng tại: ${url}`);
      console.log('  Giữ cửa sổ này mở trong lúc sử dụng. Nhấn Ctrl+C để tắt.');
      console.log('==========================================================');
      if (shouldAutoOpen) {
        if (process.platform === 'win32') {
          exec(`cmd /c start "" "${url}"`);
        } else if (process.platform === 'darwin') {
          exec(`open "${url}"`);
        } else {
          exec(`xdg-open "${url}"`);
        }
      }
    });
  }

  await listenWithFallback(BASE_PORT);
}

startServer();
