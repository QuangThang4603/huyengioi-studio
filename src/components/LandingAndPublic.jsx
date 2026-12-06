import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  BookOpen,
  Compass,
  ShieldCheck,
  Film,
  Lock,
  Unlock,
  ArrowLeft,
  ChevronRight,
  Layers
} from 'lucide-react';
import { apiFetch, getLoreCategoryLabel } from '../lib/api';
import { ScrollHeroArtwork, ManhuaPanelCard } from './ManhuaPanelArt';

export function LandingView({ user, onOpenStudio, onDemoLogin, onOpenAuth, onOpenPublicWorld }) {
  const [shelf, setShelf] = useState([]);

  useEffect(() => {
    apiFetch('/api/public/shelf')
      .then((d) => setShelf(d.worlds || []))
      .catch(() => {});
  }, []);

  return (
    <div className="container-narrow">
      {/* Hero Section inspired by Loreveil */}
      <section style={{ textAlign: 'center', padding: '1.2rem 0 2.8rem' }}>
        <ScrollHeroArtwork />
        <div
          className="serif-heading"
          style={{
            fontSize: '0.95rem',
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            color: 'var(--gold-primary)',
            marginBottom: '0.45rem'
          }}
        >
          HUYỀN GIỚI · XƯỞNG SÁNG TÁC VẠN GIỚI
        </div>
        <p
          className="serif-heading"
          style={{ fontStyle: 'italic', color: 'var(--text-secondary)', fontSize: '1.18rem', marginBottom: '0.75rem' }}
        >
          “Khắc họa vạn giới. Giữ trọn đạo tâm.”
        </p>
        <h1 style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.25rem)', lineHeight: 1.15, marginBottom: '1rem' }}>
          Kiến tạo Tiểu thuyết Huyền Huyễn &amp; Truyện tranh Manhua nhất quán từng chi tiết.
        </h1>
        <p style={{ maxWidth: 660, margin: '0 auto 1.75rem', color: 'var(--text-secondary)', fontSize: '1.02rem' }}>
          Nền tảng Fullstack lấy cảm hứng từ <strong>Loreveil</strong>, nâng cấp chuyên biệt cho dòng{' '}
          <strong>Huyền Huyễn · Tiên Hiệp</strong>: Xưởng Ý Tưởng AI 2 chiều, Thang Cảnh Giới chống mâu thuẫn thiết lập,
          Đồng tác giả viết chương và Chuyển thể Phân cảnh Manhua.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {user ? (
            <button className="btn btn-gold" onClick={onOpenStudio}>
              <Sparkles size={16} /> Vào Xưởng Sáng Tác của {user.displayName}
            </button>
          ) : (
            <>
              <button className="btn btn-gold" onClick={onDemoLogin}>
                <Sparkles size={16} /> Vào Xưởng Ngay (Tài khoản Demo 1 chạm)
              </button>
              <button className="btn" onClick={() => onOpenAuth('register')}>
                Đăng ký Đạo Hiệu riêng
              </button>
            </>
          )}
          <a href="#ke-truyen" className="btn btn-ghost">
            <BookOpen size={16} /> Đọc truyện &amp; Xem Manhua mẫu
          </a>
        </div>
      </section>

      {/* Book-style Table of Contents */}
      <section className="card" style={{ marginBottom: '2.6rem' }}>
        <div className="lore-section-head" style={{ marginBottom: '0.9rem' }}>
          <span className="lore-eyebrow">Mục lục kiến trúc</span>
          <h2 style={{ fontSize: '1.55rem' }}>Năm trụ cột của Huyền Giới</h2>
          <div className="lore-rule" />
        </div>
        <div className="grid-2" style={{ gap: '0.75rem' }}>
          {[
            ['Chương Một', 'Xưởng Ý Tưởng 2 Chiều (AI ↔ Tác giả)', '#tru-cot-1'],
            ['Chương Hai', 'Lorebook Vạn Giới & Thang Cảnh Giới Tu Luyện', '#tru-cot-2'],
            ['Chương Ba', 'Trình Viết Tiểu Thuyết & Kiểm Duyệt Mâu Thuẫn', '#tru-cot-3'],
            ['Chương Bốn', 'Xưởng Phân Cảnh Truyện Tranh Manhua / Webtoon', '#tru-cot-4']
          ].map(([ch, label, href]) => (
            <a
              key={href}
              href={href}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.6rem 0.8rem',
                borderRadius: 7,
                border: '1px solid var(--border-line)',
                background: 'var(--bg-primary)'
              }}
            >
              <span>
                <em className="serif-heading" style={{ color: 'var(--gold-primary)', marginRight: 8 }}>
                  {ch} ·
                </em>
                {label}
              </span>
              <ChevronRight size={15} color="var(--text-muted)" />
            </a>
          ))}
        </div>
      </section>

      {/* Feature Specimens */}
      <section id="tru-cot-1" style={{ marginBottom: '2.8rem' }}>
        <div className="lore-section-head">
          <span className="lore-eyebrow">Chương một · Tương tác sáng tạo 2 chiều</span>
          <h2 style={{ fontSize: '1.9rem' }}>AI tung cơ duyên cho bạn — hoặc nhận ý tưởng thô và trả về trọn gói</h2>
          <div className="lore-rule" />
        </div>
        <div className="grid-2">
          <div className="card-ai">
            <div className="badge badge-gold" style={{ marginBottom: '0.6rem' }}>
              <Compass size={13} /> Chiều 1: AI → Người làm
            </div>
            <h3 style={{ fontSize: '1.3rem', marginBottom: '0.45rem' }}>Khơi nguồn Hạt Giống Cơ Duyên</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: 0 }}>
              Chưa biết mở đầu thế nào? Chọn phân nhánh (Đông Phương Huyền Huyễn, Ám Hắc Tu Chân, Họa Đạo...), AI chủ động
              tung 3 bộ hạt giống gồm <strong>Bàn Tay Vàng + Cái giá nhân quả + Thang cảnh giới + Cảnh đắt giá Manhua</strong>.
              Bấm 1 nút tạo ngay Thế Giới mới!
            </p>
          </div>
          <div className="card-ai">
            <div className="badge badge-gold" style={{ marginBottom: '0.6rem' }}>
              <Sparkles size={13} /> Chiều 2: Người làm → AI trả về
            </div>
            <h3 style={{ fontSize: '1.3rem', marginBottom: '0.45rem' }}>Biến ý tưởng thô thành Đề cương, Chương &amp; Khung tranh</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: 0 }}>
              Bạn đưa vào dù chỉ 1 câu ý tưởng thô, Server AI sẽ đối chiếu Lore hiện có và trả về:{' '}
              <strong>Đề cương 4 hồi, Thẻ Lore trích xuất, Kiểm tra vi phạm Thiết Luật, Đoạn tiểu thuyết mẫu</strong> và{' '}
              <strong>4 khung Storyboard Manhua</strong>.
            </p>
          </div>
        </div>
      </section>

      <section id="tru-cot-2" style={{ marginBottom: '2.8rem' }}>
        <div className="grid-3">
          <div className="card" id="tru-cot-3">
            <ShieldCheck size={20} color="var(--gold-primary)" style={{ marginBottom: 8 }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: 6 }}>Bắt lỗi Mâu Thuẫn Cảnh Giới</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
              Thiết lập quy tắc như <em>“Dưới Kim Đan cấm ngự không phi hành”</em>. Khi viết chương hoặc lên ý tưởng vi phạm,
              Thủ Thư AI lập tức cảnh báo xung đột.
            </p>
          </div>
          <div className="card" id="tru-cot-4">
            <Film size={20} color="var(--gold-primary)" style={{ marginBottom: 8 }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: 6 }}>Chuyển Chương → Phân Cảnh Manhua</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
              Tự động tách chương chữ thành dải khung tranh dọc chuẩn Webtoon: góc máy, thoại, từ tượng thanh thư pháp và
              minh họa thủy mặc kim sắc.
            </p>
          </div>
          <div className="card">
            <Layers size={20} color="var(--gold-primary)" style={{ marginBottom: 8 }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: 6 }}>Lore Wiki Chống Lộ Tình Tiết</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
              Độc giả xem tới chương nào thì Lore Wiki chỉ mở khóa bí mật tới chương đó — bảo toàn tuyệt đối các cú twist
              về sau giống hệt Loreveil.
            </p>
          </div>
        </div>
      </section>

      {/* Public Shelf (Open on the shelf) */}
      <section id="ke-truyen">
        <div className="lore-section-head">
          <span className="lore-eyebrow">Kệ truyện công khai</span>
          <h2 style={{ fontSize: '1.95rem' }}>Thế giới đang mở trên Huyền Giới</h2>
          <div className="lore-rule" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {shelf.map((w) => (
            <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <span className="lore-eyebrow" style={{ fontSize: '0.92rem' }}>
                    {w.subgenre} · Tác giả: {w.author_name}
                  </span>
                  <h3 style={{ fontSize: '1.55rem' }}>{w.title}</h3>
                  {w.subtitle && (
                    <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.9rem' }}>{w.subtitle}</div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span className="badge badge-gold">{w.chapter_count} chương</span>
                  <span className="badge">{w.lore_count} mục Lore</span>
                  <span className="badge">{w.panel_count} khung Manhua</span>
                </div>
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>{w.synopsis}</p>
              <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                <button className="btn btn-gold btn-sm" onClick={() => onOpenPublicWorld(w.slug, 'read')}>
                  <BookOpen size={14} /> Đọc Tiểu Thuyết
                </button>
                <button className="btn btn-sm" onClick={() => onOpenPublicWorld(w.slug, 'manhua')}>
                  <Film size={14} /> Xem Bản Manhua
                </button>
                <button className="btn btn-sm" onClick={() => onOpenPublicWorld(w.slug, 'wiki')}>
                  <ShieldCheck size={14} /> Mở Lore Wiki (Chống Spoil)
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function PublicWorldReader({ slug, initialTab = 'read', onBack }) {
  const [tab, setTab] = useState(initialTab);
  const [worldData, setWorldData] = useState(null);
  const [uptoChapter, setUptoChapter] = useState(2);
  const [activeChapterNum, setActiveChapterNum] = useState(1);
  const [chapterPayload, setChapterPayload] = useState(null);
  const [readerSurface, setReaderSurface] = useState('ink');
  const [fontSize, setFontSize] = useState(18);

  useEffect(() => {
    apiFetch(`/api/public/worlds/${slug}?uptoChapter=${uptoChapter}`)
      .then((d) => {
        setWorldData(d);
        if (d.chapters?.length && !d.chapters.some((c) => c.chapter_number === activeChapterNum)) {
          setActiveChapterNum(d.chapters[0].chapter_number);
        }
      })
      .catch(() => {});
  }, [slug, uptoChapter]);

  useEffect(() => {
    if (!slug || !activeChapterNum) return;
    apiFetch(`/api/public/worlds/${slug}/chapters/${activeChapterNum}`)
      .then((d) => setChapterPayload(d))
      .catch(() => {});
  }, [slug, activeChapterNum]);

  if (!worldData) {
    return (
      <div className="container-narrow">
        <p style={{ color: 'var(--text-secondary)' }}>Đang mở cuộn thế giới...</p>
      </div>
    );
  }

  const { world, chapters, tiers, lores, panels } = worldData;

  return (
    <div className="container-narrow">
      <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '1rem' }}>
        <ArrowLeft size={15} /> Quay lại Kệ Truyện
      </button>

      <div className="lore-section-head">
        <span className="lore-eyebrow">
          {world.subgenre} · Đạo hiệu tác giả: {world.author_name}
        </span>
        <h1 style={{ fontSize: '2.3rem' }}>{world.title}</h1>
        {world.subtitle && <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>{world.subtitle}</p>}
        <div className="lore-rule" />
      </div>

      <div className="studio-tabs">
        <button className={`studio-tab ${tab === 'read' ? 'active' : ''}`} onClick={() => setTab('read')}>
          <BookOpen size={16} /> Đọc Chương Tiểu Thuyết ({chapters.length})
        </button>
        <button className={`studio-tab ${tab === 'manhua' ? 'active' : ''}`} onClick={() => setTab('manhua')}>
          <Film size={16} /> Truyện Tranh Manhua ({panels.length} khung)
        </button>
        <button className={`studio-tab ${tab === 'wiki' ? 'active' : ''}`} onClick={() => setTab('wiki')}>
          <ShieldCheck size={16} /> Lore Wiki &amp; Cảnh Giới ({lores.length})
        </button>
      </div>

      {tab === 'read' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '1rem',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {chapters.map((c) => (
                <button
                  key={c.id}
                  className={`btn btn-sm ${activeChapterNum === c.chapter_number ? 'btn-gold' : ''}`}
                  onClick={() => {
                    setActiveChapterNum(c.chapter_number);
                    setUptoChapter(Math.max(uptoChapter, c.chapter_number));
                  }}
                >
                  Chương {c.chapter_number}: {c.title}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Nền đọc:</span>
              {[
                ['paper', 'Giấy cổ'],
                ['grey', 'Xám dịu'],
                ['ink', 'Mực đêm']
              ].map(([key, label]) => (
                <button
                  key={key}
                  className={`btn btn-sm ${readerSurface === key ? 'btn-ai' : ''}`}
                  onClick={() => setReaderSurface(key)}
                >
                  {label}
                </button>
              ))}
              <button className="btn btn-sm" onClick={() => setFontSize((s) => Math.max(15, s - 1))}>
                A-
              </button>
              <button className="btn btn-sm" onClick={() => setFontSize((s) => Math.min(24, s + 1))}>
                A+
              </button>
            </div>
          </div>

          {chapterPayload?.chapter ? (
            <article
              className={`prose-serif reader-surface-${readerSurface}`}
              style={{
                padding: 'clamp(1.5rem, 4vw, 3rem)',
                borderRadius: 12,
                fontSize: `${fontSize}px`,
                lineHeight: 1.85
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <div style={{ fontSize: '0.85rem', opacity: 0.7, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  Chương {chapterPayload.chapter.chapter_number} · {chapterPayload.chapter.word_count} chữ
                </div>
                <h2 style={{ fontSize: '1.9rem', marginTop: '0.3rem' }}>{chapterPayload.chapter.title}</h2>
              </div>

              {chapterPayload.chapter.content.split(/\n\s*\n/).map((para, i) => (
                <p key={i} style={{ marginBottom: '1.25em', textIndent: '1.5em' }}>
                  {para}
                </p>
              ))}
            </article>
          ) : (
            <div className="card">Chưa có chương nào được xuất bản.</div>
          )}
        </div>
      )}

      {tab === 'manhua' && (
        <div>
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '1.25rem' }}>
            Chế độ cuộn dọc Webtoon · Phong cách mỹ thuật: <strong>{world.art_style}</strong>
          </p>
          {panels.length > 0 ? (
            <div className="manhua-strip">
              {panels.map((p, idx) => (
                <ManhuaPanelCard key={p.id} panel={p} index={idx} />
              ))}
            </div>
          ) : (
            <div className="card">Thế giới này chưa xuất bản khung tranh Manhua nào.</div>
          )}
        </div>
      )}

      {tab === 'wiki' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Spoiler Gate Control */}
          <div className="card-ai" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--gold-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={16} /> Khiên Chống Lộ Tình Tiết (Spoiler-Safe Lore Gate)
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Chỉ hiển thị các thiết lập đã xuất hiện tính đến cột mốc chương bạn chọn. Các bí mật về sau sẽ tự động khóa.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              {[1, 2, 5].map((chMilestone) => (
                <button
                  key={chMilestone}
                  className={`btn btn-sm ${uptoChapter === chMilestone ? 'btn-gold' : ''}`}
                  onClick={() => setUptoChapter(chMilestone)}
                >
                  Tính đến Chương {chMilestone}
                </button>
              ))}
            </div>
          </div>

          {/* Cultivation Ladder */}
          <div>
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.75rem' }}>Thang Cảnh Giới Tu Luyện</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {tiers.map((t) => (
                <div key={t.id} className="card" style={{ padding: '0.85rem 1.1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>
                      <span style={{ color: 'var(--gold-primary)' }}>Bậc {t.rank_order} · </span>
                      {t.name}
                    </strong>
                    <span className="badge">{t.sub_stages} · Thọ nguyên {t.lifespan}</span>
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>{t.abilities}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Lore Entries */}
          <div>
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.75rem' }}>Từ Điển Vạn Giới (Lorebook)</h3>
            <div className="grid-2">
              {lores.map((l) => (
                <div key={l.id} className="card" style={{ opacity: l.locked ? 0.68 : 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span className="badge badge-gold">{getLoreCategoryLabel(l.category)}</span>
                    <span className="badge">
                      {l.locked ? <Lock size={12} /> : <Unlock size={12} />} Chương {l.unlock_chapter}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '1.2rem', marginBottom: 4 }}>{l.name}</h4>
                  {!l.locked && l.power_tier_name && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--gold-primary)', marginBottom: 6 }}>
                      {l.power_tier_name}
                    </div>
                  )}
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{l.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
