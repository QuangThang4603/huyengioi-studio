import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '..', 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'huyengioi.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function uid(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const hashBuffer = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  if (hashBuffer.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(hashBuffer, keyBuffer);
}

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      bio TEXT DEFAULT '',
      ai_api_key TEXT DEFAULT '',
      ai_model TEXT DEFAULT 'gemini-2.5-flash',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS worlds (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      subgenre TEXT DEFAULT 'Đông Phương Huyền Huyễn',
      format_mode TEXT DEFAULT 'hybrid',
      synopsis TEXT DEFAULT '',
      style_guide TEXT DEFAULT '',
      art_style TEXT DEFAULT 'Thủy mặc kim sắc Manhua',
      is_public INTEGER DEFAULT 1,
      status TEXT DEFAULT 'Đang ra',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS power_tiers (
      id TEXT PRIMARY KEY,
      world_id TEXT NOT NULL,
      rank_order INTEGER NOT NULL,
      name TEXT NOT NULL,
      sub_stages TEXT DEFAULT 'Sơ kỳ · Trung kỳ · Hậu kỳ · Viên mãn',
      lifespan TEXT DEFAULT '150 năm',
      abilities TEXT DEFAULT '',
      breakthrough_condition TEXT DEFAULT '',
      FOREIGN KEY (world_id) REFERENCES worlds(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lore_entries (
      id TEXT PRIMARY KEY,
      world_id TEXT NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      aliases TEXT DEFAULT '',
      power_tier_name TEXT DEFAULT '',
      summary TEXT NOT NULL,
      details TEXT DEFAULT '',
      unlock_chapter INTEGER DEFAULT 1,
      status_tag TEXT DEFAULT 'Đã xác lập',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (world_id) REFERENCES worlds(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS idea_threads (
      id TEXT PRIMARY KEY,
      world_id TEXT,
      user_id TEXT NOT NULL,
      direction TEXT NOT NULL,
      input_prompt TEXT DEFAULT '',
      parameters_json TEXT DEFAULT '{}',
      response_json TEXT NOT NULL,
      is_saved INTEGER DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (world_id) REFERENCES worlds(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chapters (
      id TEXT PRIMARY KEY,
      world_id TEXT NOT NULL,
      chapter_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      summary TEXT DEFAULT '',
      content TEXT NOT NULL,
      word_count INTEGER DEFAULT 0,
      continuity_notes_json TEXT DEFAULT '[]',
      is_published INTEGER DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (world_id) REFERENCES worlds(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comic_panels (
      id TEXT PRIMARY KEY,
      world_id TEXT NOT NULL,
      chapter_id TEXT,
      panel_order INTEGER NOT NULL,
      layout_type TEXT DEFAULT 'wide',
      camera_angle TEXT DEFAULT 'Góc thấp ngưỡng vọng',
      scene_description TEXT NOT NULL,
      dialogue TEXT DEFAULT '',
      sfx TEXT DEFAULT '',
      image_prompt TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      mood_palette TEXT DEFAULT 'ink-gold',
      detail_level TEXT DEFAULT 'ultra',
      art_preset TEXT DEFAULT 'manhua-cel',
      created_at TEXT NOT NULL,
      FOREIGN KEY (world_id) REFERENCES worlds(id) ON DELETE CASCADE,
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
    );
  `);

  // Safe schema migrations for existing SQLite databases
  const worldCols = new Set(db.prepare("PRAGMA table_info('worlds')").all().map((c) => c.name));
  const addWorldCol = (col, def) => {
    if (!worldCols.has(col)) {
      db.exec(`ALTER TABLE worlds ADD COLUMN ${col} ${def}`);
    }
  };
  addWorldCol('cover_url', "TEXT DEFAULT ''");
  addWorldCol('tags', "TEXT DEFAULT 'Đông Phương Huyền Huyễn,Kiếm Đạo,Phàm Nhân Lưu,Manhua'");
  addWorldCol('intro_blurb', "TEXT DEFAULT ''");
  addWorldCol('protagonist_hook', "TEXT DEFAULT ''");
  addWorldCol('author_note', "TEXT DEFAULT ''");
  addWorldCol('published_at', "TEXT DEFAULT ''");

  const panelCols = new Set(db.prepare("PRAGMA table_info('comic_panels')").all().map((c) => c.name));
  if (!panelCols.has('detail_level')) {
    db.exec("ALTER TABLE comic_panels ADD COLUMN detail_level TEXT DEFAULT 'ultra'");
  }
  if (!panelCols.has('art_preset')) {
    db.exec("ALTER TABLE comic_panels ADD COLUMN art_preset TEXT DEFAULT 'manhua-cel'");
  }
}

export function countWords(text = '') {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function seedDemoDataIfNeeded() {
  const defaultIntroBlurb = `【VĂN ÁN GIỚI THIỆU】
Chín vạn năm trước, Thiên Lộ đứt gãy, chư thần chôn vùi dưới chín tòa Kiếm Mộ lạnh lẽo.
Chín vạn năm sau, tại Thanh Vân Kiếm Tông suy tàn nơi Nam Hoang, thiếu niên tạp dịch Lục Trầm mang trong mình Cửu Tuyệt Đoạn Mạch — kẻ bị xem là phế nhân không thể giữ nổi một tia linh khí quá ba canh giờ.

Thế nhưng không một ai biết, đêm tháng Chạp quét tuyết bên bờ Hàn Đàm, một giọt máu của hắn rơi xuống mặt nước đen ngòm đã đánh thức mảnh Vẫn Thiết Cổ Kiếm ngủ say từ kỷ nguyên Thái Cổ!

Người đời tu kiếm cầu trường sinh, Lục Trầm nuốt kiếm sát rèn nhục thân.
Dưới Kim Đan cấm ngự không? Hắn đạp nát bậc đá trảm thiên kiêu!
Thượng Giới đóng cổng thu hoạch chúng sinh? Hắn mượn vạn thanh tàn kiếm dưới mồ, một nhát chém toạc Nam Thiên Môn!

"Nếu thiên đạo đã xem vạn vật làm cỏ rác... vậy ta lấy mảnh sắt gãy này, viết lại quy tắc Cửu Châu!"`;

  const defaultProtagonistHook =
    'Lục Trầm (Cửu Tuyệt Đoạn Mạch · Sát phạt quyết đoán, ẩn nhẫn cực sâu) × Vẫn Thiết Cổ Kiếm (Thôn phệ vạn kiếm chi khí, mở Thái Hư Thôn Kiếm Quyết)';
  const defaultAuthorNote =
    'Lịch ra chương: Đều đặn mỗi ngày · Thế giới thiết lập chặt chẽ theo Thang Cảnh Giới 5 đại bậc, có bản chuyển thể Manhua song song từng chương.';

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get('macdinh');
  if (existing) {
    const demoW = db.prepare('SELECT id, intro_blurb FROM worlds WHERE id = ?').get('wld_thai_hu_kiem_vuc');
    if (demoW && !demoW.intro_blurb) {
      db.prepare(
        `UPDATE worlds
         SET intro_blurb = ?, protagonist_hook = ?, author_note = ?, tags = ?, published_at = COALESCE(NULLIF(published_at, ''), updated_at)
         WHERE id = ?`
      ).run(
        defaultIntroBlurb,
        defaultProtagonistHook,
        defaultAuthorNote,
        'Đông Phương Huyền Huyễn,Kiếm Đạo,Phàm Nhân Nghịch Thiên,Cổ Phong,Manhua',
        demoW.id
      );
    }
    return;
  }

  const now = new Date().toISOString();
  const userId = 'usr_demo_macdinh';
  const worldId = 'wld_thai_hu_kiem_vuc';

  db.prepare(`
    INSERT INTO users (id, email, username, display_name, password_hash, bio, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    'demo@huyengioi.ink',
    'macdinh',
    'Mặc Đỉnh Đạo Nhân',
    hashPassword('123456'),
    'Chuyên viết Đông Phương Huyền Huyễn & Kiếm Đạo cổ phong. Yêu thích xây dựng Lore chặt chẽ và chuyển thể Manhua.',
    now
  );

  db.prepare(`
    INSERT INTO worlds (id, user_id, slug, title, subtitle, subgenre, format_mode, synopsis, intro_blurb, protagonist_hook, author_note, tags, published_at, style_guide, art_style, is_public, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'Đang ra', ?, ?)
  `).run(
    worldId,
    userId,
    'thai-hu-kiem-vuc',
    'Thái Hư Kiếm Vực',
    'Vạn cổ tàn kiếm, nhất niệm trảm thiên môn',
    'Đông Phương Huyền Huyễn',
    'hybrid',
    'Giữa Cửu Châu mênh mông nơi linh mạch khô cạn sau Trận Chiến Đứt Thiên Lộ, thiếu niên phế mạch Lục Trầm vô tình nhặt được mảnh Vẫn Thiết Cổ Kiếm dưới đáy Hàn Đàm. Mỗi lần kiếm ngân vang là một lần nuốt chửng tà sát, mở ra bí mật kinh hoàng về Chín Tòa Kiếm Mộ trấn áp chư thần.',
    defaultIntroBlurb,
    defaultProtagonistHook,
    defaultAuthorNote,
    'Đông Phương Huyền Huyễn,Kiếm Đạo,Phàm Nhân Nghịch Thiên,Cổ Phong,Manhua',
    now,
    'Văn phong cổ phong trầm hùng, giàu hình ảnh thủy mặc (sương lạnh, ráng chiều, tiếng kiếm ngân). Không lạm dụng từ hiện đại; tuân thủ nghiêm ngặt giới hạn cảnh giới: dưới Kim Đan không thể ngự không phi hành lâu quá ba nhịp thở.',
    'Thủy mặc kim sắc Manhua (Đường nét sắc bén, ánh kim kiếm khí trên nền mực đêm)',
    now,
    now
  );

  const tiers = [
    [1, 'Tụ Khí Cảnh', 'Tầng 1 → Tầng 9 · Đại viên mãn', '100 năm', 'Dẫn thiên địa linh khí tẩy tủy phạt mao, cường hóa gân cốt, phóng xuất kiếm mang tối đa ba trượng. Chưa thể phi hành.', 'Đả thông mười hai chính kinh, hội tụ khí hải tại đan điền.'],
    [2, 'Trúc Cơ Cảnh', 'Sơ kỳ · Trung kỳ · Hậu kỳ · Đạo cơ hoàn mỹ', '220 năm', 'Chân khí hóa dịch, ngưng tụ Đạo Đài. Có thể mượn kiếm lướt gió đoạn ngắn nhưng cấm ngự không vượt biển mây.', 'Dùng Trúc Cơ Linh Dịch hoặc tự trảm tâm ma đúc thành Đạo Đài.'],
    [3, 'Kim Đan Cảnh', 'Hạ phẩm → Thượng phẩm → Cửu chuyển Kim Đan', '500 năm', 'Kết đan bất hủ, chính thức ngự kiếm phi hành xuyên châu vực, thức tỉnh Bản Mệnh Kiếm Ý sơ khai.', 'Độ qua Tam Cửu Phong Lôi Kiếp, nén chân nguyên thành Kim Đan.'],
    [4, 'Nguyên Anh Cảnh', 'Sơ anh · Hóa linh · Xuất khiếu · Đỉnh phong', '1.200 năm', 'Phá đan sinh anh, thần thức bao phủ trăm dặm, nhục thân tan nát vẫn có thể đoạt xá trùng sinh một lần.', 'Tâm cảnh thông thấu Sinh Tử Luân, chịu đựng Tâm Ma Kiếp.'],
    [5, 'Hóa Thần Cảnh', 'Sơ kỳ · Trung kỳ · Hậu kỳ · Bán bộ Phản Hư', '3.000 năm', 'Chạm tới Pháp Tắc Thiên Địa, một nhát kiếm có thể xé rách hư không cự ly ngắn, lập nên Kiếm Vực riêng.', 'Dung hợp Nguyên Anh cùng một đạo Thiên Địa Pháp Tắc hoàn chỉnh.']
  ];

  const insertTier = db.prepare(`
    INSERT INTO power_tiers (id, world_id, rank_order, name, sub_stages, lifespan, abilities, breakthrough_condition)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const [rank, name, sub, life, abil, cond] of tiers) {
    insertTier.run(uid('tier'), worldId, rank, name, sub, life, abil, cond);
  }

  const lores = [
    ['character', 'Lục Trầm', 'Thiếu niên thủ mộ, Trầm Kiếm Khách', 'Tụ Khí Cảnh (Tầng 7)', 'Đệ tử tạp dịch trông coi Hàn Đàm Kiếm Trủng của Thanh Vân Tông. Mang Cửu Tuyệt Đoạn Mạch bẩm sinh nhưng sở hữu thần hồn kiên định khác thường.', 'Mắt đen sâu thẳm, thường mặc áo vải xanh bạc màu, lưng đeo hộp gỗ mục chứa mảnh Vẫn Thiết Cổ Kiếm. Tính cách điềm tĩnh, ẩn nhẫn, có ân tất báo.', 1, 'Đã xác lập'],
    ['artifact', 'Vẫn Thiết Cổ Kiếm (Tàn phiến)', 'Táng Thiên Đệ Nhất Kiếm', 'Cổ Bảo tàn khuyết (Chưa rõ phẩm cấp)', 'Mảnh kiếm gãy dài hai tấc rưỡi phủ gỉ sắt đen nhánh dưới đáy Hàn Đàm, chỉ thức tỉnh khi chạm vào máu người mang Đoạn Mạch và sát khí thượng cổ.', 'Có khả năng thôn phệ Kiếm Sát tàn dư trong Kiếm Mộ để phản哺 (bồi bổ) kinh mạch đứt gãy của chủ nhân, nhưng mỗi lần vận dụng sẽ khiến thức hải chịu hàn ý thấu xương.', 1, 'Đã xác lập'],
    ['sect', 'Thanh Vân Kiếm Tông', 'Thanh Vân Môn', 'Nhất lưu tông môn Nam Hoang', 'Tông môn kiếm tu ngàn năm trấn giữ dãy Thương Ngô, từng cực thịnh trước Trận Chiến Đứt Thiên Lộ nhưng nay chỉ còn một vị Thái Thượng Trưởng Lão Nguyên Anh tọa trấn.', 'Chia làm Ngoại Môn, Nội Môn và Tứ Đại Kiếm Phong (Lạc Nhật, Vọng Nguyệt, Hàn Sương, Tàng Kiếm).', 1, 'Đã xác lập'],
    ['world_rule', 'Thiết Luật Ngự Không Cửu Châu', 'Cấm Chế Trầm Không', 'Quy tắc Thiên Đạo', 'Sau khi Thiên Lộ đứt gãy, trọng lực linh từ Cửu Châu tăng gấp bảy lần: tu sĩ dưới Kim Đan Cảnh tuyệt đối không thể ngự kiếm bay lơ lửng quá ba nhịp thở.', 'Bất kỳ ai cưỡng ép phi hành ở Tụ Khí hoặc Trúc Cơ sẽ bị Trầm Không Sát Khí nghiền nát kinh mạch, trừ phi nắm giữ Pháp Bảo Không Gian cổ đại.', 1, 'Đã xác lập'],
    ['world_rule', 'Hàn Đàm Tịch Kiếm Giới', 'Cấm lệnh rút kiếm sau giờ Tý', 'Quy tắc Tông Môn', 'Trong phạm vi ba dặm quanh Hàn Đàm Kiếm Trủng, sau canh ba (giờ Tý) tuyệt đối cấm phóng xuất Hỏa Linh Lực hoặc rút linh kiếm khỏi vỏ.', 'Vi phạm sẽ kích động vạn thanh tàn kiếm dưới mồ cộng hưởng, tạo thành Vạn Kiếm Sát Trận không phân địch ta.', 2, 'Đã xác lập'],
    ['character', 'Tô Thanh Hàn', 'Hàn Sương Thủ Tọa Đệ Tử', 'Trúc Cơ Cảnh (Hậu kỳ)', 'Thiên kiêu trẻ tuổi nhất Hàn Sương Phong, mang Hàn Ngọc Linh Thể, lạnh lùng như băng sương nhưng từng lặng lẽ để lại bình Ngưng Huyết Đan cứu Lục Trầm.', 'Sở hữu linh kiếm Thu Thủy, kiếm pháp nhẹ tựa tuyết rơi nhưng sát lực đóng băng ba trượng.', 2, 'Đã xác lập'],
    ['technique', 'Thái Hư Thôn Kiếm Quyết', 'Phệ Kiếm Thiên Kinh', 'Thượng cổ tàn thiên', 'Công pháp thần bí hiện lên trên mặt trong mảnh Vẫn Thiết, lấy vạn kiếm chi khí trong thiên địa rèn đúc nhục thân thành Kiếm Thai sống.', 'Mỗi tầng luyện thành sẽ khắc một đạo Kim Văn Kiếm Ấn dọc sống lưng.', 3, 'Bí ẩn chưa lộ'],
    ['event', 'Chân Tướng Huyết Tế Kiếm Mộ', 'Bí mật Thái Thượng Trưởng Lão', 'Cơ mật tối cao', 'Thực chất Thanh Vân Kiếm Tông không hề canh giữ Kiếm Mộ vì chính nghĩa, mà cứ mỗi sáu mươi năm lại âm thầm dùng đệ tử Đoạn Mạch làm vật dẫn mở phong ấn tầng đáy.', 'Bí mật chỉ hé lộ khi Lục Trầm bước chân vào tầng thứ ba dưới đáy Hàn Đàm.', 5, 'Bí ẩn chưa lộ']
  ];

  const insertLore = db.prepare(`
    INSERT INTO lore_entries (id, world_id, category, name, aliases, power_tier_name, summary, details, unlock_chapter, status_tag, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const l of lores) {
    insertLore.run(uid('lore'), worldId, ...l, now, now);
  }

  const ch1Content = `Sương đêm trên đỉnh Hàn Đàm đặc quánh như mực cổ vừa mài.

Lục Trầm quỳ một gối bên phiến đá xanh nứt nẻ, hơi thở phả ra trắng đục giữa cái lạnh thấu xương của tháng Chạp Nam Hoang. Trước mặt hắn, mặt nước Hàn Đàm phẳng lặng không một gợn sóng, nhưng sâu dưới mười trượng nước đen ngòm kia là hàng vạn thanh cổ kiếm gãy nát từ thời Thượng Cổ — nơi người đời gọi là Kiếm Trủng, cũng là chốn lưu đày dành cho phế nhân Cửu Tuyệt Đoạn Mạch như hắn.

"Lục sư đệ, canh ba sắp điểm rồi. Đừng tới gần mép đàm nữa, hàn sát dâng lên thì thân thể Tụ Khí tầng ba cũng chẳng chịu nổi đâu, huống hồ kinh mạch của đệ..."

Giọng lão Chu gác cổng vọng lại từ bậc thang đá mờ sương, vừa thở dài vừa mang theo vài phần thương hại. Lục Trầm khẽ nghiêng đầu, bàn tay chai sần siết chặt cán chổi trúc, đáp khẽ:

"Đa tạ Chu bá nhắc nhở. Quét nốt bậc đá quanh bia Trấn Kiếm này, đệ liền về lều tranh."

Lão Chu lắc đầu bước khuất sau rặng tùng khô. Đợi tiếng bước chân xa hẳn, ánh mắt vốn trầm lặng của Lục Trầm chợt sắc lại như đốm lửa nhỏ nhen giữa đêm đen. Hắn chậm rãi cởi lớp vải thô quấn nơi cổ tay trái — một vết cắt mảnh như sợi tơ vừa rỉ máu khi nãy chạm phải rêu đá, thế nhưng giọt máu rơi xuống mặt Hàn Đàm lại không hề tan ra!

Keng—!

Một tiếng ngân trầm đục, cổ xưa tới mức tưởng như vọng về từ vạn năm trước, bất ngờ xuyên thủng tầng nước băng giá. Ngay khoảnh khắc ấy, hàng vạn thanh tàn kiếm chôn dưới đáy đàm đồng loạt run rẩy, nhưng kỳ lạ thay chúng không hề bạo động mà lại cúi rạp mũi kiếm về cùng một hướng — tựa như quần thần bái kiến Đế Vương trong cõi chết.

Từ tâm điểm vòng xoáy đen kịt, một mảnh sắt gãy dài chừng hai tấc rưỡi, phủ đầy vết rỉ màu đồng cổ và đường vân kim sắc mờ ảo, lặng lẽ trồi lên khỏi mặt nước, lơ lửng ngay trước mi tâm Lục Trầm.`;

  const ch2Content = `Luồng hàn ý từ mảnh sắt gãy phả thẳng vào ấn đường khiến Lục Trầm rùng mình, máu nóng trong lồng ngực như đông cứng lại. Thế nhưng ngay khi đầu ngón tay hắn vừa chạm vào cạnh kiếm sứt mẻ, chín đạo kinh mạch vốn tắc nghẽn suốt mười sáu năm bỗng vang lên tiếng nổ trầm khàn như băng sông đầu xuân vỡ toạc!

"Đây là... Thái Hư Thôn Kiếm Quyết?"

Từng dòng cổ tự màu vàng kim khắc sâu vào thức hải. Chưa kịp để hắn định thần, từ hướng rừng tùng phía Bắc Hàn Đàm bỗng bùng lên một đạo Hỏa Diễm Chưởng chói lòa xé toạc màn đêm!

"Kẻ nào dám tự ý mở phong ấn Hàn Đàm?! Giao dị bảo ra đây!"

Ba bóng đen bịt mặt vận kính trang Nội Môn lao vút qua mặt đá. Kẻ đi đầu vung trường đao rực lửa — rõ ràng đã bước nửa chân vào Trúc Cơ Cảnh! Thế nhưng hắn vừa chém ra đạo hỏa quang giữa canh ba giờ Tý, sắc mặt Lục Trầm không hề hoảng loạn mà ngược lại khẽ nhếch môi lạnh lẽo:

"Sau giờ Tý tại Hàn Đàm mà dám động Hỏa Linh Lực... Các ngươi tự tìm đường chết rồi."

Ầm ầm ầm!

Mặt đất dưới chân ba tên áo đen lập tức nứt toác. Hàn Đàm Tịch Kiếm Giới bị chọc giận, hàng trăm luồng kiếm khí vô chủ từ khe đá bắn vút lên trời đêm. Giữa cơn mưa tàn kiếm gào thét ấy, một bóng áo trắng thanh khiết như tuyết đầu mùa chợt đáp xuống mỏm đá cao — Tô Thanh Hàn khẽ đặt ngón tay lên chuôi kiếm Thu Thủy chưa tuốt vỏ, đôi mắt phượng lạnh lùng nhìn xuyên màn sương về phía thiếu niên tạp dịch đang đứng bình yên vô sự giữa tâm bão kiếm sát.`;

  const ch1Id = 'ch_demo_1';
  const ch2Id = 'ch_demo_2';

  const insertChapter = db.prepare(`
    INSERT INTO chapters (id, world_id, chapter_number, title, summary, content, word_count, continuity_notes_json, is_published, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  insertChapter.run(
    ch1Id,
    worldId,
    1,
    'Dưới Đáy Hàn Đàm Có Cổ Kiếm',
    'Đêm tháng Chạp bên Hàn Đàm Kiếm Trủng, giọt máu của thiếu niên phế mạch Lục Trầm đánh thức mảnh Vẫn Thiết Cổ Kiếm ngủ say vạn năm.',
    ch1Content,
    countWords(ch1Content),
    JSON.stringify([
      { type: 'pass', rule: 'Thiết Luật Ngự Không Cửu Châu', message: 'Nhất quán: Lục Trầm (Tụ Khí Cảnh) và lão Chu di chuyển trên bậc đá, không vi phạm cấm chế phi hành.' },
      { type: 'lore_extracted', entity: 'Vẫn Thiết Cổ Kiếm (Tàn phiến)', message: 'Đã neo tình tiết xuất hiện lần đầu tại Chương 1.' }
    ]),
    now,
    now
  );

  insertChapter.run(
    ch2Id,
    worldId,
    2,
    'Giờ Tý Động Hỏa, Vạn Kiếm Phản Phệ',
    'Lục Trầm lĩnh ngộ Thái Hư Thôn Kiếm Quyết; ba kẻ áo đen tập kích phạm phải cấm lệnh giờ Tý tại Hàn Đàm, kinh động Tô Thanh Hàn xuất hiện.',
    ch2Content,
    countWords(ch2Content),
    JSON.stringify([
      { type: 'pass', rule: 'Hàn Đàm Tịch Kiếm Giới', message: 'Nhất quán xuất sắc: Kẻ địch dùng Hỏa Diễm Chưởng sau giờ Tý lập tức kích hoạt Vạn Kiếm Sát Trận đúng như Lore đã thiết lập.' },
      { type: 'pass', rule: 'Hàn Đàm Tịch Kiếm Giới', message: 'Tô Thanh Hàn đặt tay lên chuôi Thu Thủy nhưng chưa rút kiếm khỏi vỏ — giữ trọn quy tắc tông môn.' }
    ]),
    now,
    now
  );

  const panels = [
    [1, 'wide', 'Toàn cảnh từ trên cao (Bird’s-eye)', 'Đêm đông sương mù bao phủ Hàn Đàm Kiếm Trủng. Hàng ngàn thanh cổ kiếm gãy cắm rải rác quanh bờ đá đen, thiếu niên Lục Trầm nhỏ bé cầm chổi trúc đứng bên mép nước tối thẳm.', 'Lão Chu (vọng lại): "Canh ba sắp điểm rồi, hàn sát dâng lên kinh mạch phế nhân không chịu nổi đâu..."', 'VÙ... VÙ...', 'Masterpiece oriental xuanhuan manhua panel, wide cinematic shot, misty winter night at Frozen Sword Pond, thousands of ancient broken swords embedded in dark stone cliffs, lone young servant boy in faded青布 robe standing by black mirror water, ink wash and antique gold accents', 'ink-gold'],
    [2, 'closeup', 'Đặc tả cực cận (Extreme Close-up)', 'Giọt máu đỏ thẫm từ cổ tay Lục Trầm rơi chạm mặt nước đen như gương của Hàn Đàm, không hề tan ra mà tỏa thành gợn sóng kim sắc kỳ dị.', 'Lục Trầm (độc thoại): "Máu của ta... không chìm?"', 'TÁCH...', 'Extreme close-up manhua panel, single crimson blood drop hitting pitch-black icy water, glowing antique gold concentric ripples awakening beneath the surface, dramatic lighting, crisp ink lineart', 'crimson-tribulation'],
    [3, 'tall', 'Góc sâu dưới đáy nước hướng lên (Worm’s-eye)', 'Dưới đáy vực sâu mười trượng, hàng vạn thanh tàn kiếm thượng cổ đồng loạt rung chuyển, nghiêng mình bái phục mảnh Vẫn Thiết Cổ Kiếm rỉ đen đang phát ra hào quang vàng sẫm.', '', 'KENG——!!', 'Vertical webtoon scroll panel, underwater abyss filled with ten thousand ancient broken swords bowing toward a floating rusted black iron sword fragment with golden runes, majestic xianxia aura', 'abyss-purple'],
    [4, 'splash', 'Đại cảnh ngang đôi (Epic Splash)', 'Mảnh Vẫn Thiết Cổ Kiếm phá nước bay lên, lơ lửng ngay trước mi tâm Lục Trầm. Đôi mắt thiếu niên phản chiếu kiếm văn thái cổ rực sáng giữa màn sương đêm.', 'Cổ âm vang vọng: "Vạn cổ tàn khu... cuối cùng cũng đợi được kẻ mang Cửu Tuyệt Đoạn Mạch!"', 'ÔNG ÔNG ÔNG!', 'Epic splash page xuanhuan manhua, rusted ancient sword shard hovering inches before a determined black-eyed youth, swirling golden sword qi piercing dark mist, dramatic chiaroscuro ink and gold style', 'ink-gold']
  ];

  const insertPanel = db.prepare(`
    INSERT INTO comic_panels (id, world_id, chapter_id, panel_order, layout_type, camera_angle, scene_description, dialogue, sfx, image_prompt, mood_palette, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of panels) {
    insertPanel.run(uid('pnl'), worldId, ch1Id, ...p, now);
  }

  const sampleAiToAuthor = {
    mode: 'ai_to_author',
    summary: '3 hạt giống cơ duyên Huyền Huyễn độc bản do AI khởi tạo theo thiết lập cổ phong - nghịch thiên:',
    seeds: [
      {
        title: 'Đăng Tiên Chưởng Đèn Nhân',
        trope: 'Phàm nhân thủ đăng · Thôn phệ tàn hồn đại năng',
        hook: 'Thiên địa bước vào Kỷ Nguyên Hắc Ám, mỗi tông môn chỉ sống sót nhờ một ngọn Trường Minh Đăng đốt bằng thọ nguyên tu sĩ. Nhân vật chính là kẻ châm bấc đèn thấp hèn nhất, phát hiện tro bấc đèn chứa ký ức công pháp nguyên vẹn của các bậc Đại Đế đã vẫn lạc.',
        goldenFinger: 'Tro Tàn Minh Đăng — chạm vào tàn tro đèn ai, kế thừa một môn tuyệt học đỉnh phong nhưng phải gánh một đoạn nhân quả chưa dứt của người đó.',
        realmPreview: 'Châm Hỏa → Ngưng Quang → Minh Đăng → Chiếu Dạ → Phần Thiên Đế Cảnh',
        manhuaVisual: 'Tương phản cực mạnh giữa bóng tối vĩnh hằng với ngọn lửa vàng rực cô độc trên tay thiếu niên áo vải.'
      },
      {
        title: 'Thiên Đạo Khiếm Nợ Ta Chín Vạn Năm',
        trope: 'Khế ước nhân quả · Tu luyện ngược dòng thời gian',
        hook: 'Tỉnh dậy trong quan tài đồng xanh giữa phế tích sơn môn từng đứng đầu Cửu Giới, nhân vật chính cầm một quyển Sổ Khế Ước rách nát: chín vị Tiên Tôn đương thời đều từng ký giấy nợ linh thạch và công pháp của hắn từ chín vạn năm trước!',
        goldenFinger: 'Thiên Đạo Đòi Nợ Lệnh — mỗi khi đối phương chối bỏ nhân quả, tu vi của kẻ đó tự động chiết khấu một thành chuyển thẳng về bản thể.',
        realmPreview: 'Khởi Mạch → Đúc Khế → Trảm Quả → Vấn Đạo → Siêu Thoát Chư Thiên',
        manhuaVisual: 'Những sợi xích vàng kim khắc chữ Phạn cổ xuyên qua hư không trói chặt pháp tướng khổng lồ của các Tiên Tôn.'
      }
    ]
  };

  db.prepare(`
    INSERT INTO idea_threads (id, world_id, user_id, direction, input_prompt, parameters_json, response_json, is_saved, created_at)
    VALUES (?, ?, ?, 'ai_to_author', ?, ?, ?, 1, ?)
  `).run(
    uid('idea'),
    worldId,
    userId,
    'Gợi ý cơ duyên mở đầu lạ mắt, không đi theo lối mòn từ hôn truyền thống',
    JSON.stringify({ subgenre: 'Đông Phương Huyền Huyễn', tone: 'Trầm hùng cổ phong', outputType: 'hybrid' }),
    JSON.stringify(sampleAiToAuthor),
    now
  );
}
