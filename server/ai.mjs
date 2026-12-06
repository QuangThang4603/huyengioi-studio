// Server-side AI Orchestrator for HUYỀN GIỚI
// Supports live Google Gemini REST API (server env or user-stored key)
// with seamless fallback to a context-aware Xuanhuan Procedural & Rule-Check Engine.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

async function callGeminiJson({ apiKey, model = 'gemini-2.5-flash', systemInstruction, userPrompt }) {
  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!effectiveKey) return null;

  const targetModel = (model || 'gemini-2.5-flash').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(effectiveKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }]
        }
      ],
      generationConfig: {
        temperature: 0.85,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API lỗi (${response.status}): ${errText.slice(0, 240)}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini API không trả về nội dung hợp lệ.');

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned);
}

function formatWorldContext(worldContext = {}) {
  const { world, tiers = [], lores = [] } = worldContext;
  if (!world) return 'Chưa gắn thế giới cụ thể.';
  const tierStr = tiers
    .map((t) => `${t.rank_order}. ${t.name} (${t.sub_stages}) — Giới hạn/Thần thông: ${t.abilities}`)
    .join('\n');
  const loreStr = lores
    .map((l) => `[${l.category}] ${l.name} (${l.power_tier_name || 'Chưa rõ'}): ${l.summary} ${l.details || ''}`)
    .join('\n');
  return `Thế giới: ${world.title} (${world.subgenre})
Văn phong: ${world.style_guide || 'Cổ phong huyền huyễn'}
Phong cách Manhua: ${world.art_style || 'Thủy mặc kim sắc'}
Thang cảnh giới:\n${tierStr || 'Chưa thiết lập'}
Lorebook & Quy tắc thế giới:\n${loreStr || 'Chưa thiết lập'}`;
}

function detectElementTheme(text = '') {
  const lower = text.toLowerCase();
  if (/lôi|sấm|sét|thiên kiếp/.test(lower)) {
    return { element: 'Lôi Đạo', palette: 'abyss-purple', sfx: 'ẦM ĐOÀNG!!', motif: 'tử lôi thiên phạt xé rách mây đen' };
  }
  if (/hỏa|lửa|viêm|phần|nhật|huyết|máu|ma/.test(lower)) {
    return { element: 'Huyết Hỏa', palette: 'crimson-tribulation', sfx: 'PHỪNG PHỰC!', motif: 'nghịch diễm đỏ thẫm thiêu rụi tàn không' };
  }
  if (/băng|hàn|sương|tuyết|nguyệt|thủy/.test(lower)) {
    return { element: 'Hàn Sương', palette: 'frost-azure', sfx: 'RẮC... KENG!', motif: 'hàn sương vạn dặm đóng băng kiếm ảnh' };
  }
  if (/đan|dược|mộc|thanh|ngọc|linh thú/.test(lower)) {
    return { element: 'Thanh Ngọc Linh Đạo', palette: 'jade-immortal', sfx: 'ÔNG——!', motif: 'dược hương hóa rồng xanh quấn quanh đỉnh cổ' };
  }
  return { element: 'Kiếm Đạo Thái Cổ', palette: 'ink-gold', sfx: 'KENG——!!', motif: 'kiếm khí kim sắc cắt đôi màn mực đêm' };
}

function evaluateWorldRuleConflicts(inputText = '', worldContext = {}) {
  const { tiers = [], lores = [] } = worldContext;
  const checks = [];
  const lower = inputText.toLowerCase();

  const rules = lores.filter((l) => l.category === 'world_rule');
  const mentionsFlight = /ngự không|bay vút lên mây|phi hành xuyên|bay lơ lửng trên cao|đạp không mà đi/.test(lower);
  const mentionsLowRealm = /tụ khí|luyện khí|trúc cơ|phế mạch|tạp dịch/.test(lower);

  if (mentionsFlight && mentionsLowRealm) {
    const flightRule = rules.find((r) => /ngự không|trầm không|phi hành/i.test(`${r.name} ${r.summary} ${r.details}`));
    checks.push({
      status: 'conflict',
      ruleName: flightRule ? flightRule.name : 'Giới hạn Cảnh Giới Phi Hành',
      explanation:
        'Cảnh báo mâu thuẫn: Nội dung mô tả tu sĩ bậc thấp (Tụ Khí / Trúc Cơ) ngự không phi hành, xung đột trực tiếp với quy tắc dưới Kim Đan Cảnh không thể bay quá ba nhịp thở trừ khi dùng Pháp Bảo Không Gian cổ đại.'
    });
  }

  const mentionsFire = /hỏa|lửa|viêm chưởng|thiêu đốt/.test(lower);
  const mentionsHanDamNight = /hàn đàm/.test(lower) && /giờ tý|canh ba|nửa đêm/.test(lower);
  if (mentionsFire && mentionsHanDamNight) {
    checks.push({
      status: 'warning',
      ruleName: 'Hàn Đàm Tịch Kiếm Giới',
      explanation:
        'Lưu ý nhân quả: Dùng Hỏa Linh Lực quanh Hàn Đàm sau giờ Tý sẽ lập tức kích hoạt Vạn Kiếm Sát Trận không phân địch ta.'
    });
  }

  for (const r of rules) {
    if (checks.some((c) => c.ruleName === r.name)) continue;
    checks.push({
      status: 'pass',
      ruleName: r.name,
      explanation: `Tương thích với thiết lập "${r.name}" (mở khóa Chương ${r.unlock_chapter}).`
    });
  }

  if (checks.length === 0) {
    checks.push({
      status: 'pass',
      ruleName: tiers.length ? `Hệ thống ${tiers[0].name} → ${tiers[tiers.length - 1].name}` : 'Chuẩn mực Huyền Huyễn',
      explanation: 'Mạch logic tu luyện và nhân quả nhất quán, chưa phát hiện xung đột thiết lập.'
    });
  }

  return checks.slice(0, 4);
}

// 1. AI -> AUTHOR: Đưa ra ý tưởng cho người làm
export async function generateIdeasForAuthor({ apiKey, model, params = {}, worldContext = {} }) {
  const {
    subgenre = 'Đông Phương Huyền Huyễn',
    trope = 'Phàm nhân nghịch thiên · Cổ bảo thức tỉnh',
    tone = 'Trầm hùng cổ phong',
    customHint = ''
  } = params;

  const systemInstruction = `Bạn là Đại Tông Sư biên kịch Tiểu thuyết Huyền Huyễn & Đạo diễn Manhua cấp cao (phong cách Loreveil).
Nhiệm vụ: Chủ động đề xuất 3 ý tưởng hạt giống (Seeds) độc đáo, tránh sáo rỗng, giàu hình ảnh điện ảnh và có hệ thống tu luyện chặt chẽ bằng tiếng Việt chuẩn mực.
Trả về đúng định dạng JSON:
{
  "summary": "Nhận định ngắn gọn về hướng khai thác",
  "seeds": [
    {
      "title": "Tên tác phẩm hoặc đại quyển",
      "trope": "Nhãn cốt lõi (ngắn gọn)",
      "hook": "Tiền đề mở đầu đầy kịch tính (3-4 câu)",
      "goldenFinger": "Bàn tay vàng / Cơ duyên độc nhất kèm cái giá phải trả để giữ cân bằng",
      "conflict": "Mâu thuẫn trung tâm / Đại kiếp nạn",
      "realmPreview": "Cảnh giới 1 → Cảnh giới 2 → Cảnh giới 3 → Cảnh giới 4 → Cảnh giới 5",
      "manhuaVisual": "Khung tranh đắt giá nhất khi chuyển thể truyện tranh Manhua",
      "suggestedLore": [
        { "category": "character|artifact|sect|world_rule|technique", "name": "Tên thực thể", "power_tier_name": "Phẩm cấp/Cảnh giới", "summary": "Mô tả 1-2 câu" }
      ]
    }
  ]
}`;

  const userPrompt = `Phân nhánh: ${subgenre}
Motif ưu tiên: ${trope}
Âm hưởng: ${tone}
Gợi ý thêm từ tác giả: ${customHint || 'Không có, hãy tạo bất ngờ đắt giá'}
Bối cảnh thế giới hiện tại (nếu có):\n${formatWorldContext(worldContext)}`;

  try {
    const aiRes = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt });
    if (aiRes && Array.isArray(aiRes.seeds)) {
      return { mode: 'ai_to_author', engineUsed: 'gemini', ...aiRes };
    }
  } catch (err) {
    console.warn('[AI Fallback - ai_to_author]:', err.message);
  }

  // Context-aware procedural Xuanhuan Seed Pool
  const hintNote = customHint ? ` (Xoay quanh cảm hứng: "${customHint}")` : '';
  const worldTitle = worldContext?.world?.title;

  const seedPool = [
    {
      title: ` Táng Thần Quan Tài Nhân${hintNote}`.trim(),
      trope: `${subgenre} · Khâm liệm chư thần · Nhân quả đạo`,
      hook: `Trên Đứt Thiên Nhai có một tiệm quan tài gỗ liễu không ai dám bén mảng. Thiếu niên mù lòa Thẩm Dạ mỗi lần đóng đinh liệm xác một vị cường giả vẫn lạc là một lần nhìn thấy ba khắc ký ức cuối đời của kẻ đó — và phát hiện tất cả bọn họ đều bị giết bởi cùng một chiêu kiếm đến từ tương lai.${worldTitle ? ` Có thể lồng ghép làm nhánh ngoại truyện mật thiết với ${worldTitle}.` : ''}`,
      goldenFinger: 'Cửu Đinh Táng Hồn Chùy — Thu liệm di hài cường giả để trích xuất một đạo Bản Mệnh Thần Thông tinh thuần, đổi lại mỗi chiếc đinh đóng xuống sẽ gánh một phần oán niệm người chết.',
      conflict: 'Thiên Đình Thượng Giới ráo riết truy lùng kẻ đang âm thầm thu thập di cốt Chín Vị Cổ Đế trước kỳ Đại Thế Mở Cổng.',
      realmPreview: 'Thính Phong Cảnh → Chấp Đinh Cảnh → Minh Thị Cảnh → Trấn Quan Cảnh → Táng Thiên Chí Tôn',
      manhuaVisual: 'Thiếu niên bịt mắt bằng dải lụa trắng cũ kỹ, một tay gõ búa đồng làm bắn tung tia lửa vàng kim giữa cơn mưa máu đen tuyền.',
      suggestedLore: [
        { category: 'character', name: 'Thẩm Dạ', power_tier_name: 'Thính Phong Cảnh (Viên mãn)', summary: 'Chủ tiệm quan tài gỗ liễu dưới chân Đứt Thiên Nhai, đôi mắt mù bẩm sinh nhưng sở hữu Linh Giác nghe thấu tiếng vọng tàn hồn.' },
        { category: 'artifact', name: 'Cửu Đinh Táng Hồn Chùy', power_tier_name: 'Hung Bảo Thái Cổ', summary: 'Chiếc búa đồng khắc chín vết máu cổ xưa, chỉ vang lên khi chạm vào xương cốt kẻ mang đại oán.' },
        { category: 'world_rule', name: 'Luật Tam Khắc Hồi Quang', power_tier_name: 'Thiên Quy Minh Giới', summary: 'Người khâm liệm chỉ được xem ba khắc ký ức cuối; nếu cưỡng ép nhìn quá giới hạn sẽ bị đồng hóa thành người chết.' }
      ]
    },
    {
      title: 'Vạn Cổ Đệ Nhất Tàng Kinh Các',
      trope: `${tone} · Thủ thư nhân · Sửa lỗi công pháp vạn giới`,
      hook: 'Bị phế truất khỏi vị trí Thiếu Tông Chủ vì đan điền nứt vỡ, Cố Trường Ca bị đày vào tầng đáy Tàng Kinh Các mục nát. Tại đây, bất kỳ bí kíp tàn khuyết nào hắn chạm tay vào đều hiện lên các vết mực đỏ vạch trần sơ hở trí mạng — kể cả môn Trấn Tông Thần Công mà kẻ thù vừa cướp đoạt của hắn!',
      goldenFinger: 'Thiên Đạo Phê Chú Bút — Nhìn thấu lỗ hổng công pháp của mọi tu sĩ đối diện và tự động suy diễn bản Hoàn Mỹ Cổ Thiên từ những trang giấy rách.',
      conflict: 'Toàn bộ công pháp lưu truyền ở Cửu Châu suốt vạn năm qua đều bị một bàn tay vô hình cố tình cài "Ám Môn" để thu hoạch tu sĩ khi độ kiếp.',
      realmPreview: 'Mặc Khởi → Tri Vi → Phá Vọng → Chưởng Quyển → Ngôn Xuất Pháp Tùy',
      manhuaVisual: 'Hàng ngàn trang kinh thư bay lượn tạo thành vòng xoáy chữ Hán rực sáng ánh vàng đồng, một nét bút mực đen gạch nát pháp tướng đối thủ.',
      suggestedLore: [
        { category: 'character', name: 'Cố Trường Ca', power_tier_name: 'Tri Vi Cảnh', summary: 'Thủ thư nhân Tàng Kinh Các, bề ngoài ốm yếu ho ra máu nhưng nắm giữ mệnh môn công pháp của toàn tông môn.' },
        { category: 'technique', name: 'Bổ Thiên Khuyết Kinh', power_tier_name: 'Vô Thượng Đạo Điển', summary: 'Tâm pháp chuyên tu sửa kinh mạch đứt vỡ thành Mạng Lưới Đại Đạo không thể bị phong ấn.' },
        { category: 'world_rule', name: 'Ám Môn Độ Kiếp', power_tier_name: 'Bí ẩn Thiên Đạo', summary: 'Mọi tu sĩ tu luyện công pháp đương đại khi lên Kim Đan đều mất ba thành thần hồn về tay Thượng Giới.' }
      ]
    },
    {
      title: 'Họa Quyển Sơn Hà Đồ',
      trope: 'Họa đạo thông thần · Phong ấn yêu ma vào tranh thủy mặc',
      hook: 'Giữa thời đại Yêu Tinh xâm thực nhân gian, các tông môn tranh giành thần binh lợi khí, duy chỉ có Lục Thanh Huyền背 (đeo) một cuộn giấy tuyên thành trống không đi khắp thiên hạ. Kẻ khác giết yêu lấy đan, còn hắn vẽ yêu vào tranh — biến hung thú thượng cổ thành sơn linh canh cổng cho thế giới riêng trong bức họa!',
      goldenFinger: 'Thái Sơ Sơn Hà Quyển — Thế giới thu nhỏ bên trong cuộn tranh có tốc độ thời gian nhanh gấp mười lần bên ngoài, vạn vật được vẽ bằng tinh huyết yêu vương sẽ hóa thành thực thể.',
      conflict: 'Cuộn tranh thực chất là mảnh vỡ bản đồ dẫn tới Vực Ngoại Chân Giới, nơi các Cổ Yêu Hoàng đang tìm cách xé giấy thoát ra.',
      realmPreview: 'Nghiền Mặc → Điểm Tinh → Hóa Cảnh → Dựng Giới → Họa Đạo Thánh Sư',
      manhuaVisual: 'Cực kỳ hợp chuyển thể Manhua: khung tranh chuyển mượt từ nét vẽ thủy mặc đen trắng sang bùng nổ sắc vàng kim và chu sa khi triệu hồi cổ thú từ cuộn giấy.',
      suggestedLore: [
        { category: 'artifact', name: 'Thái Sơ Sơn Hà Quyển', power_tier_name: 'Tiên Thiên Chí Bảo (Phong ấn)', summary: 'Cuộn tranh da rồng cổ mở ra một tiểu thế giới độc lập có linh điền, kiếm phong và ngục trấn yêu.' },
        { category: 'sect', name: 'Đan Thanh Học Cung', power_tier_name: 'Thánh địa Nho - Đạo', summary: 'Thánh địa cổ xưa lấy cầm kỳ thi họa nhập đạo, nay chỉ còn lại một viện đổ nát phía Nam Hoàng Thành.' }
      ]
    }
  ];

  return {
    mode: 'ai_to_author',
    engineUsed: 'builtin-xuanhuan',
    summary: `Đã kiến tạo 3 hạt giống cơ duyên theo phong cách "${subgenre}" (${tone})${customHint ? ` kết hợp ý niệm "${customHint}"` : ''}. Bạn có thể chọn bất kỳ hạt giống nào để khởi tạo Thế Giới mới hoặc nạp thẳng Lore vào dự án hiện tại.`,
    seeds: seedPool
  };
}

// 2. AUTHOR -> AI: Người làm đưa ý tưởng và AI trả về trọn gói (Đề cương + Lore + Rule Check + Văn mẫu + Manhua Storyboard)
export async function expandAuthorIdea({ apiKey, model, authorIdea = '', outputFocus = 'full', worldContext = {} }) {
  const cleanIdea = authorIdea.trim() || 'Thiếu niên phế mạch nhặt được cổ vật nghịch thiên trong đêm mưa gió tại sơn môn.';

  const systemInstruction = `Bạn là Đồng Tác Giả Huyền Huyễn & Đạo Diễn Phân Cảnh Manhua trên nền tảng HUYỀN GIỚI (lấy cảm hứng từ Loreveil).
Tác giả sẽ đưa vào một ý tưởng thô. Bạn phải:
1. Tôn trọng tuyệt đối Thang Cảnh Giới và Quy Tắc Thế Giới (World Rules) trong bối cảnh được cung cấp, đồng thời kiểm tra mâu thuẫn (ruleChecks).
2. Phát triển ý tưởng thành gói sáng tác chuyên sâu, giàu chất cổ phong tiên hiệp/huyền huyễn tiếng Việt.
Trả về JSON chính xác theo cấu trúc:
{
  "refinedTitle": "Tên chương hoặc đại cương đắt giá",
  "critiqueAndElevation": "Phân tích điểm sáng trong ý tưởng của tác giả và gợi ý 2 cú twist/phục bút sâu sắc",
  "outline": [
    { "phase": "Khởi — Dị biến", "detail": "..." },
    { "phase": "Thừa — Áp bức & Giao phong", "detail": "..." },
    { "phase": "Chuyển — Tuyệt cảnh ngộ đạo", "detail": "..." },
    { "phase": "Hợp — Dư âm & Phục bút", "detail": "..." }
  ],
  "extractedLore": [
    { "category": "character|artifact|sect|technique|location|world_rule", "name": "...", "power_tier_name": "...", "summary": "...", "details": "..." }
  ],
  "ruleChecks": [
    { "status": "pass|warning|conflict", "ruleName": "...", "explanation": "..." }
  ],
  "sampleNovelPassage": "Đoạn tiểu thuyết huyền huyễn mẫu khoảng 220-320 chữ, chia đoạn rõ ràng, giàu hình ảnh và đối thoại",
  "storyboardPreview": [
    {
      "layout_type": "wide|closeup|tall|splash|split",
      "camera_angle": "...",
      "scene_description": "...",
      "dialogue": "...",
      "sfx": "...",
      "image_prompt": "Detailed English prompt for oriental xuanhuan manhua illustration...",
      "mood_palette": "ink-gold|crimson-tribulation|jade-immortal|abyss-purple|frost-azure"
    }
  ]
}`;

  const userPrompt = `Ý tưởng của tác giả: "${cleanIdea}"
Trọng tâm đầu ra: ${outputFocus}
Bối cảnh Thế Giới hiện tại:\n${formatWorldContext(worldContext)}`;

  try {
    const aiRes = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt });
    if (aiRes && aiRes.refinedTitle) {
      return { mode: 'author_to_ai', engineUsed: 'gemini', ...aiRes };
    }
  } catch (err) {
    console.warn('[AI Fallback - author_to_ai]:', err.message);
  }

  // Context-aware local synthesis tailored directly to the author's input & database World Rules!
  const theme = detectElementTheme(cleanIdea);
  const ruleChecks = evaluateWorldRuleConflicts(cleanIdea, worldContext);
  const mainChar =
    worldContext?.lores?.find((l) => l.category === 'character')?.name || 'Lâm Huyền';
  const lowestTier = worldContext?.tiers?.[0]?.name || 'Tụ Khí Cảnh';
  const nextTier = worldContext?.tiers?.[1]?.name || 'Trúc Cơ Cảnh';
  const shortSnippet = cleanIdea.length > 72 ? `${cleanIdea.slice(0, 72)}...` : cleanIdea;

  return {
    mode: 'author_to_ai',
    engineUsed: 'builtin-xuanhuan',
    refinedTitle: `${theme.element} Kinh Biến — Phá Cục Nghịch Thiên`,
    critiqueAndElevation: `Ý tưởng gốc của bạn ("${shortSnippet}") có xung lực mở màn rất tốt cho dòng Huyền Huyễn. Để tránh nhịp truyện đi thẳng một chiều, có thể cài thêm 2 tầng phục bút: (1) Cơ duyên xuất hiện không phải ngẫu nhiên mà là một cuộc khảo nghiệm ngầm từ vạn năm trước; (2) Chính kẻ ra tay chèn ép nhân vật chính lại vô tình trở thành "chìa khóa" giúp mở tầng phong ấn đầu tiên của dị bảo.`,
    outline: [
      {
        phase: 'Khởi — Dị biến âm thầm',
        detail: `Triển khai trực tiếp từ hạt nhân "${cleanIdea}". Bối cảnh nén chặt không khí áp lực quanh ${mainChar}, dị tượng ${theme.motif} chớm xuất hiện nhưng chỉ mình nhân vật chính cảm nhận được.`
      },
      {
        phase: 'Thừa — Uy áp ập xuống',
        detail: `Thế lực đối lập (cậy thế ${nextTier}) xuất hiện chèn ép hoặc truy xét dị bảo, đẩy ${mainChar} đang ở ${lowestTier} vào thế không thể lùi.`
      },
      {
        phase: 'Chuyển — Phản sát trong lằn ranh sinh tử',
        detail: `${mainChar} lợi dụng đúng quy tắc cấm chế địa hình kết hợp uy năng sơ tỉnh của ${theme.element}, tung một đòn dứt khoát xoay chuyển cục diện.`
      },
      {
        phase: 'Hợp — Dư âm & Phục bút chương kế',
        detail: 'Chiến cuộc khép lại trong chớp nhoáng trước khi cao thủ tầng trên kịp phát giác, nhưng một vết ấn cổ xưa đã lặng lẽ khắc vào thức hải, mở đường cho đại kiếp lớn hơn.'
      }
    ],
    extractedLore: [
      {
        category: 'technique',
        name: `Tàn Thiên · ${theme.element} Ấn`,
        power_tier_name: `Khởi nguồn từ ${lowestTier}`,
        summary: `Pháp môn cổ xưa kết tinh từ ý niệm "${shortSnippet}", cho phép bộc phát sát lực vượt một tiểu cảnh giới trong khoảnh khắc ngắn.`,
        details: 'Mỗi lần thi triển tiêu hao ba phần tinh huyết và để lại luồng khí tức cổ xưa dễ thu hút linh thú hoặc cường giả ẩn thế.'
      },
      {
        category: 'artifact',
        name: 'Cổ Lệnh Khắc Vân Kim',
        power_tier_name: 'Dị bảo tàn khuyết',
        summary: 'Tín vật trung tâm gắn liền với biến cố trong ý tưởng của tác giả, bề mặt khắc trận văn dẫn hướng tới bí cảnh thất truyền.',
        details: 'Chỉ phản ứng khi gặp linh lực xung kích mạnh hoặc máu tươi của người mang đạo tâm bất khuất.'
      }
    ],
    ruleChecks,
    sampleNovelPassage: `Gió lạnh cuốn theo bụi đá gào rít qua triền núi hoang vu, ép chặt từng tấc linh khí xuống mặt đất.

Giữa vòng vây sát cơ chực chờ, ${mainChar} vẫn đứng thẳng tắp, bàn tay chậm rãi đặt lên lồng ngực đang dâng trào một luồng nhiệt lưu kỳ dị. Đúng như biến số chưa từng có tiền lệ — ${cleanIdea}

"Chỉ bằng tu vi ${lowestTier} của ngươi mà cũng vọng tưởng giữ được tạo hóa này sao?"

Tiếng cười gằn vừa dứt, uy áp của kẻ bước nửa chân vào ${nextTier} đã ập xuống nặng tựa núi Thái Sơn, làm mặt đá xanh dưới gót chân ${mainChar} rạn vỡ từng mảng hình mạng nhện. Thế nhưng trong đôi mắt đen thẳm của thiếu niên tuyệt nhiên không có lấy nửa phần kinh hoàng.

${theme.sfx}

Một luồng ${theme.motif} bất ngờ bùng lên từ đầu ngón tay hắn! Không thừa một động tác dư thừa, cũng chẳng phạm vào cấm chế thiên đạo, đạo quang mang ấy mượn chính thế công cuồng bạo của đối phương để phản chấn ngược trở lại, xé toạc màn sương đêm thành một vệt sáng chói lòa khiến toàn trường chết lặng.`,
    storyboardPreview: [
      {
        layout_type: 'wide',
        camera_angle: 'Góc rộng điện ảnh (Wide Establishing Shot)',
        scene_description: `Không gian u tịch bao trùm lấy bối cảnh chính: "${cleanIdea}". Bóng dáng ${mainChar} đứng ngược gió, tà áo phần phật giữa sương mù và áp lực linh khí đè nặng.`,
        dialogue: `Kẻ địch (ngoài khung): "Giao thứ trong tay ngươi ra, ta tha cho toàn thây!"`,
        sfx: 'VÙ—— VÙ——',
        image_prompt: `Cinematic wide oriental xuanhuan manhua panel, atmospheric dark ink wash clouds, lone cultivator standing firm against overwhelming spiritual pressure, ${theme.palette} lighting`,
        mood_palette: theme.palette
      },
      {
        layout_type: 'closeup',
        camera_angle: 'Đặc tả đôi mắt & ấn quyết (Extreme Close-up)',
        scene_description: `Đôi mắt ${mainChar} bừng sáng tia kim mang sắc lạnh, mạch máu nơi cổ tay ánh lên cổ văn huyền ảo khi kích hoạt cơ duyên.`,
        dialogue: `${mainChar} (trầm giọng): "Muốn lấy mạng ta... e là răng ngươi chưa đủ cứng."`,
        sfx: 'ÔNG...!',
        image_prompt: `Extreme close-up xuanhuan manhua panel, sharp determined eyes reflecting glowing ancient runes, intricate ink linework, dramatic rim light`,
        mood_palette: theme.palette
      },
      {
        layout_type: 'tall',
        camera_angle: 'Trục dọc tốc độ cao (Dynamic Vertical Scroll)',
        scene_description: `Đạo ${theme.motif} xuyên thẳng từ dưới lên trên khung tranh dọc chuẩn Webtoon, nghiền nát chưởng ảnh của kẻ địch thành từng mảnh linh quang vụn vỡ.`,
        dialogue: '',
        sfx: theme.sfx,
        image_prompt: `Vertical webtoon action panel, diagonal ${theme.element} energy slash tearing through dark spiritual palm strike, dynamic speed lines, gold and ink splatter`,
        mood_palette: theme.palette
      },
      {
        layout_type: 'splash',
        camera_angle: 'Góc thấp ngưỡng vọng (Heroic Low Angle Splash)',
        scene_description: `Khói bụi tan dần, ${mainChar} thu tay đứng sừng sững trên phiến đá nứt đôi, phía sau lưng lờ mờ hiện lên hư ảnh cổ xưa khiến quần tu chấn động.`,
        dialogue: `Độc thoại kết cảnh: "Con đường nghịch thiên này... bắt đầu từ hôm nay!"`,
        sfx: 'TỊCH——',
        image_prompt: `Epic low-angle manhua splash panel, young protagonist standing atop cracked stone cliff with faint colossal ancient phantom behind him, oriental fantasy masterpiece`,
        mood_palette: 'ink-gold'
      }
    ]
  };
}

// 3. CO-AUTHOR CHAPTER CONTINUATION
export async function coAuthorChapter({ apiKey, model, chapterTitle = '', currentContent = '', instruction = '', lengthMode = 'vừa', worldContext = {} }) {
  const wordTarget = lengthMode === 'ngắn' ? '120-180 chữ' : lengthMode === 'dài' ? '350-500 chữ' : '220-300 chữ';

  const systemInstruction = `Bạn là Đồng Tác Giả Tiểu Thuyết Huyền Huyễn trên HUYỀN GIỚI.
Hãy viết tiếp mạch chương hiện tại một cách mượt mà, văn phong cổ phong giàu nhịp điệu, tôn trọng tuyệt đối Thang Cảnh Giới và Lorebook.
Trả về JSON:
{
  "continuation": "Đoạn văn viết tiếp...",
  "continuityCheck": [
    { "type": "pass|warning|conflict", "rule": "Tên quy tắc", "message": "Giải thích ngắn" }
  ]
}`;

  const userPrompt = `Tiêu đề chương: ${chapterTitle}
Đoạn cuối hiện tại:\n${currentContent.slice(-1500)}
Yêu cầu của tác giả: ${instruction || 'Viết tiếp tự nhiên, đẩy nhịp kịch tính và khắc họa thần thái nhân vật'}
Độ dài mục tiêu: ${wordTarget}
Bối cảnh thế giới:\n${formatWorldContext(worldContext)}`;

  try {
    const aiRes = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt });
    if (aiRes && aiRes.continuation) {
      return { engineUsed: 'gemini', ...aiRes };
    }
  } catch (err) {
    console.warn('[AI Fallback - coAuthorChapter]:', err.message);
  }

  const theme = detectElementTheme(`${currentContent.slice(-400)} ${instruction}`);
  const mainChar = worldContext?.lores?.find((l) => l.category === 'character')?.name || 'Lục Trầm';
  const artifact = worldContext?.lores?.find((l) => l.category === 'artifact')?.name || 'cổ vật trong tay';

  const continuation = instruction
    ? `Theo sát biến chuyển ấy — ${instruction.trim().replace(/\.$/, '')} — không khí bốn bề chợt ngưng đọng như mặt hồ đóng băng.

${mainChar} khẽ hít sâu một hơi linh khí lạnh buốt, mười ngón tay âm thầm kết ấn dưới vạt áo rộng. Nơi ngực áo, ${artifact} khẽ rung lên một nhịp rất khẽ, truyền vào thức hải luồng cảm ứng sắc bén giúp hắn nhìn thấu sơ hở ẩn sau từng luồng sát cơ trước mặt.

"Đã bước chân vào cục diện này, há lại có chuyện tay không quay về?"

Lời vừa dứt, đạo ${theme.motif} lặng lẽ cuốn quanh mũi chân hắn. Chẳng cần phô trương thanh thế thừa thãi, thân ảnh ${mainChar} khẽ lướt ngang ba thước trên mặt đá phong hóa, vừa khéo lách qua luồng dư chấn trí mạng, vừa để lại một tia kiếm ý lạnh thấu tâm can khiến kẻ truy kích bất giác khựng bước.`
    : `Dư âm chấn động còn chưa kịp lắng xuống giữa màn sương đặc quánh, từ sâu dưới lòng đất lại vọng lên một tiếng ngân trầm đục khác — dài hơn, cổ xưa hơn và mang theo uy áp khiến vạn vật quanh đó đồng loạt câm lặng.

${mainChar} thu liễm toàn bộ khí tức ngoại phóng, ánh mắt trầm tĩnh quan sát từng đường vân sáng tối đang đan xen trên ${artifact}. Hắn hiểu rất rõ, ở chốn cá lớn nuốt cá bé này, lộ ra ba phần thực lực đã là mạo hiểm, bảy phần còn lại nhất định phải giấu kỹ làm đòn sát thủ cuối cùng.

"Xem ra bí mật chôn vùi nơi đây còn sâu hơn những gì tông môn ghi chép..."

Hắn khẽ phủi lớp sương lạnh bám trên vai áo, xoay người bước vào lối mòn khuất sau rặng đá đen đúng lúc tiếng chuông canh tư vừa điểm vang từ đỉnh núi xa xăm.`;

  const checks = evaluateWorldRuleConflicts(`${currentContent}\n${continuation}`, worldContext).map((c) => ({
    type: c.status,
    rule: c.ruleName,
    message: c.explanation
  }));

  return {
    engineUsed: 'builtin-xuanhuan',
    continuation,
    continuityCheck: checks
  };
}

// 4. CONTINUITY & LORE EXTRACTION SCANNER (Loreveil-inspired Rule Check)
export async function scanChapterContinuity({ apiKey, model, chapterTitle = '', content = '', worldContext = {} }) {
  const systemInstruction = `Bạn là Thủ Thư Kiểm Duyệt Lore (Librarian Rule Checker) của nền tảng HUYỀN GIỚI.
Hãy đối chiếu nội dung chương truyện với Thang Cảnh Giới và Quy Tắc Thế Giới để tìm lỗi mâu thuẫn hoặc xác nhận tính nhất quán, đồng thời gợi ý thực thể mới cho Lore Inbox.
Trả về JSON:
{
  "continuityNotes": [
    { "type": "pass|warning|conflict", "rule": "Tên quy tắc/cảnh giới", "message": "Chi tiết kiểm tra" }
  ],
  "suggestedLoreInbox": [
    { "category": "character|artifact|location|technique|world_rule", "name": "...", "power_tier_name": "...", "summary": "..." }
  ]
}`;

  const userPrompt = `Chương: ${chapterTitle}\nNội dung:\n${content.slice(0, 4000)}\n\nBối cảnh Thế Giới:\n${formatWorldContext(worldContext)}`;

  try {
    const aiRes = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt });
    if (aiRes && Array.isArray(aiRes.continuityNotes)) {
      return { engineUsed: 'gemini', ...aiRes };
    }
  } catch (err) {
    console.warn('[AI Fallback - scanChapterContinuity]:', err.message);
  }

  const rawChecks = evaluateWorldRuleConflicts(content, worldContext);
  const existingNames = new Set((worldContext?.lores || []).map((l) => l.name.toLowerCase()));

  // Heuristic proper-noun candidate extraction for Vietnamese Title-Cased bigrams/trigrams
  const matches = content.match(/\b([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+){1,3})\b/g) || [];
  const suggestedLoreInbox = [];
  const seen = new Set();

  for (const m of matches) {
    const key = m.toLowerCase();
    if (seen.has(key) || existingNames.has(key) || m.split(' ').length < 2) continue;
    if (/^(Đa Tạ|Thế Nhưng|Ngay Khi|Từ Tâm|Mặt Đất|Kẻ Nào)$/.test(m)) continue;
    seen.add(key);
    const cat = /Kiếm|Đao|Đỉnh|Lệnh|Chùy|Ấn/.test(m)
      ? 'artifact'
      : /Quyết|Chưởng|Kinh|Trận/.test(m)
      ? 'technique'
      : /Đàm|Phong|Sơn|Cốc|Môn|Tông/.test(m)
      ? 'location'
      : 'character';
    suggestedLoreInbox.push({
      category: cat,
      name: m,
      power_tier_name: 'Phát hiện trong chương',
      summary: `Thực thể "${m}" xuất hiện trong chương "${chapterTitle}", gợi ý lưu vào Lorebook để theo dõi nhất quán các chương sau.`
    });
    if (suggestedLoreInbox.length >= 3) break;
  }

  return {
    engineUsed: 'builtin-xuanhuan',
    continuityNotes: rawChecks.map((c) => ({
      type: c.status,
      rule: c.ruleName,
      message: c.explanation
    })),
    suggestedLoreInbox
  };
}

// 5. CHAPTER -> MANHUA STORYBOARD CONVERTER
export async function convertChapterToStoryboard({ apiKey, model, chapterTitle = '', content = '', panelCount = 4, worldContext = {} }) {
  const count = Math.min(Math.max(Number(panelCount) || 4, 3), 8);

  const systemInstruction = `Bạn là Đạo Diễn Phân Cảnh Truyện Tranh Manhua / Webtoon Huyền Huyễn.
Hãy chuyển thể nội dung chương tiểu thuyết thành ${count} khung tranh (panels) giàu nhịp điệu điện ảnh, giữ nhất quán ngoại hình nhân vật theo Lorebook.
Trả về JSON:
{
  "panels": [
    {
      "layout_type": "wide|closeup|tall|splash|split",
      "camera_angle": "...",
      "scene_description": "Mô tả chi tiết bố cục, động tác, ánh sáng, thần thái...",
      "dialogue": "Lời thoại hoặc độc thoại ngắn gọn đắt giá (để rỗng nếu là khung câm đặc tả)",
      "sfx": "Từ tượng thanh Manhua (VD: KENG!!, ẦM ẦM!, VÙ...)",
      "image_prompt": "Detailed English prompt for oriental xuanhuan manhua panel...",
      "mood_palette": "ink-gold|crimson-tribulation|jade-immortal|abyss-purple|frost-azure"
    }
  ]
}`;

  const userPrompt = `Chương: ${chapterTitle}\nSố khung mục tiêu: ${count}\nNội dung chương:\n${content.slice(0, 3800)}\n\nBối cảnh Thế Giới & Ngoại hình nhân vật:\n${formatWorldContext(worldContext)}`;

  try {
    const aiRes = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt });
    if (aiRes && Array.isArray(aiRes.panels) && aiRes.panels.length > 0) {
      return { engineUsed: 'gemini', panels: aiRes.panels };
    }
  } catch (err) {
    console.warn('[AI Fallback - convertChapterToStoryboard]:', err.message);
  }

  // Split chapter paragraphs intelligently into dramatic Manhua beats
  const paragraphs = content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 15);

  const layouts = ['wide', 'closeup', 'tall', 'split', 'splash', 'wide', 'closeup', 'splash'];
  const angles = [
    'Toàn cảnh từ trên cao (Bird’s-eye Establishing)',
    'Đặc tả ánh mắt & thần thái (Extreme Close-up)',
    'Trục dọc cuốn theo chiêu thức (Vertical Webtoon Action)',
    'Khung đôi đối kháng (Split Tension Shot)',
    'Đại cảnh ngưỡng vọng (Epic Low-Angle Splash)',
    'Góc nhìn qua vai (Over-the-shoulder)',
    'Cận cảnh pháp bảo cộng hưởng (Macro Detail)',
    'Đại cảnh kết chương dư âm (Cliffhanger Splash)'
  ];

  const panels = [];
  for (let i = 0; i < count; i++) {
    const idx = paragraphs.length ? Math.min(Math.floor((i * paragraphs.length) / count), paragraphs.length - 1) : 0;
    const para = paragraphs[idx] || chapterTitle || 'Khung cảnh huyền huyễn mở màn.';
    const quoteMatch = para.match(/"([^"]{4,140})"/);
    const theme = detectElementTheme(para);
    const cleanDesc = para.replace(/"[^"]*"/g, '').trim() || para;

    panels.push({
      layout_type: i === count - 1 ? 'splash' : layouts[i % layouts.length],
      camera_angle: angles[i % angles.length],
      scene_description:
        cleanDesc.length > 220
          ? `${cleanDesc.slice(0, 220)}... (Nhấn mạnh ánh sáng tương phản & khí tràng nhân vật)`
          : `${cleanDesc} (Khắc họa sắc nét đường vân linh khí theo phong cách ${worldContext?.world?.art_style || 'Thủy mặc kim sắc'})`,
      dialogue: quoteMatch ? `"${quoteMatch[1]}"` : i === 0 ? `[Dẫn truyện]: ${chapterTitle}` : '',
      sfx: theme.sfx,
      image_prompt: `Masterpiece oriental xuanhuan manhua panel, ${angles[i % angles.length]}, ${theme.motif}, intricate flowing robes, dramatic ink wash and gold lighting, high contrast webtoon art`,
      mood_palette: theme.palette
    });
  }

  return { engineUsed: 'builtin-xuanhuan', panels };
}

// 6. GENERATE CAPTIVATING BOOK INTRODUCTION / VĂN ÁN BỘ TRUYỆN
export async function generateBookIntroduction({ apiKey, model, worldContext = {}, chapters = [] }) {
  const { world = {}, tiers = [], lores = [] } = worldContext;
  const chSummary = chapters
    .slice(0, 5)
    .map((c) => `Chương ${c.chapter_number} (${c.title}): ${c.summary || c.content?.slice(0, 180) || ''}`)
    .join('\n');

  const systemInstruction = `Bạn là Tổng Biên Tập Tiểu Thuyết Huyền Huyễn hàng đầu (phong cách Qidian / Loreveil).
Hãy viết một bản Giới Thiệu Bộ Truyện (Văn Án) thật cuốn hút, giàu khí phách cổ phong, khơi gợi tò mò cực mạnh cho độc giả ngay từ 3 dòng đầu.
Trả về JSON:
{
  "subtitle": "Câu khẩu hiệu ngắn 8-14 chữ cực đắt giá",
  "introBlurb": "Bài văn án 3-4 đoạn (có câu mở đầu chấn động, nghịch cảnh nhân vật chính, cơ duyên nghịch thiên và một câu tuyên ngôn kết đầy bá khí)",
  "protagonistHook": "Tóm tắt điểm cuốn hút nhất của nhân vật chính & bàn tay vàng (1-2 câu)",
  "suggestedTags": "Đông Phương Huyền Huyễn,Kiếm Đạo,Phàm Nhân Nghịch Thiên,Cổ Phong,Manhua",
  "authorNote": "Lời nhắn của tác giả / cam kết mạch truyện nhất quán Lore"
}`;

  const userPrompt = `Thông tin thế giới:\n${formatWorldContext(worldContext)}\nCác chương đầu:\n${chSummary || 'Đang khởi thảo'}`;

  try {
    const aiRes = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt });
    if (aiRes && aiRes.introBlurb) {
      return { engineUsed: 'gemini', ...aiRes };
    }
  } catch (err) {
    console.warn('[AI Fallback - generateBookIntroduction]:', err.message);
  }

  const mainChar = lores.find((l) => l.category === 'character')?.name || 'Thiếu niên vô danh';
  const mainCharDesc =
    lores.find((l) => l.category === 'character')?.summary || 'mang huyết mạch bị phong ấn nơi sơn môn lạnh lẽo';
  const artifact = lores.find((l) => l.category === 'artifact')?.name || 'Cổ Bảo Thái Sơ';
  const sect = lores.find((l) => l.category === 'sect')?.name || 'cổ tông Nam Hoang';
  const realmSpan =
    tiers.length >= 2 ? `từ ${tiers[0].name} bước lên đỉnh ${tiers[tiers.length - 1].name}` : 'từ phàm trần bước lên Cửu Thiên';

  return {
    engineUsed: 'builtin-xuanhuan',
    subtitle: world.subtitle || 'Vạn cổ tàn thiên, nhất kiếm khai sinh tử',
    introBlurb: `【VĂN ÁN GIỚI THIỆU】
Thiên địa bất nhân, lấy vạn vật làm quân cờ trên bàn tiệc trường sinh.
Giữa thời đại linh cơ khô cạn tại ${sect}, ${mainChar} — ${mainCharDesc.charAt(0).toLowerCase() + mainCharDesc.slice(1)} — vốn chỉ là một kẻ đứng ngoài rìa đại thế, bị vạn người khinh rẻ.

Thế nhưng vào khoảnh khắc màn đêm buông xuống nơi cấm địa, tiếng ngân vang từ ${artifact} đã xé toạc vận mệnh tưởng chừng an bài sẵn!
Mỗi bước tu hành ${realmSpan} đều là một lần đối đầu trực diện với thiên quy khắc nghiệt và những âm mưu chôn vùi hàng vạn năm.

Kẻ khác cầu thiên đạo ban ân, hắn mượn sát kiếp mài sắc đạo tâm!
"Nếu trời cao đã khóa chặt đường lên Thượng Giới... vậy hôm nay ta tự chém ra một con đường của riêng mình!"`,
    protagonistHook: `${mainChar} (Ẩn nhẫn, quyết đoán, trọng ân oán) × ${artifact} (Cơ duyên thượng cổ gắn liền nhân quả vạn năm)`,
    suggestedTags: `${world.subgenre || 'Đông Phương Huyền Huyễn'},Kiếm Đạo,Phàm Nhân Nghịch Thiên,Thiết Lập Chặt Chẽ,Manhua`,
    authorNote:
      'Truyện được xây dựng hệ thống Lore & Thang Cảnh Giới nhất quán nghiêm ngặt, tích hợp bản truyện tranh Manhua và giọng đọc kể chuyện từng chương.'
  };
}

const ART_PRESET_PROMPTS = {
  'manhua-cel':
    'ultra-detailed full-color Chinese Xuanhuan Manhua webtoon keyframe, intricate golden silk embroidery, razor-sharp cel-shaded lineart, luminous spiritual qi particles, dramatic volumetric rim lighting, expressive eyes, 8k masterpiece',
  'ink-wash-gold':
    'masterpiece traditional Oriental ink-wash sumi-e and antique gold leaf illustration, fine hair-thin brushwork, swirling calligraphy mist, craggy xianxia mountain pavilions, museum grade detail',
  'cinematic-cg':
    'epic Xianxia 3D CG movie still, Unreal Engine 5 quality lighting, intricate jade and bronze armor ornaments, realistic fabric physics, glowing array runes, depth of field',
  'dark-crimson':
    'dark fantasy Xuanhuan comic art, intense chiaroscuro lighting, obsidian blades, glowing crimson blood-qi and lightning arcs, hyper-detailed textures'
};

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildUltraDetailedManhuaSvg({ panel, world = {}, artPreset = 'manhua-cel' }) {
  const paletteMap = {
    'ink-gold': { sky1: '#0b0a09', sky2: '#1f1910', sky3: '#3b2c17', pri: '#e6c473', sec: '#fff1c2', dark: '#0e0c0a', robe: '#1a232e' },
    'crimson-tribulation': { sky1: '#110608', sky2: '#2c0d12', sky3: '#52161f', pri: '#f25c5c', sec: '#ffc4b0', dark: '#0d0607', robe: '#241216' },
    'jade-immortal': { sky1: '#07120f', sky2: '#112922', sky3: '#1d463a', pri: '#68d8a8', sec: '#d4ffee', dark: '#07100d', robe: '#142924' },
    'abyss-purple': { sky1: '#0b0816', sky2: '#1f1538', sky3: '#372363', pri: '#b48ef7', sec: '#efe3ff', dark: '#090712', robe: '#1b1630' },
    'frost-azure': { sky1: '#071019', sky2: '#10253a', sky3: '#1b3f60', pri: '#74c0f0', sec: '#dcf3ff', dark: '#070d14', robe: '#142433' }
  };
  const c = paletteMap[panel.mood_palette] || paletteMap['ink-gold'];
  const isTall = panel.layout_type === 'tall';
  const W = isTall ? 800 : 1200;
  const H = isTall ? 1120 : 720;
  const cx = Math.round(W * 0.52);
  const cy = Math.round(H * 0.44);

  // Deterministic pseudo-random stars & qi particles
  const seedStr = `${panel.id || ''}${panel.scene_description || ''}${artPreset}`;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rand = () => {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    return ((hash ^= hash >>> 16) >>> 0) / 4294967296;
  };

  let particlesSvg = '';
  for (let i = 0; i < 48; i++) {
    const px = Math.round(rand() * W);
    const py = Math.round(rand() * H * 0.85);
    const r = (0.8 + rand() * 2.8).toFixed(1);
    const op = (0.25 + rand() * 0.7).toFixed(2);
    particlesSvg += `<circle cx="${px}" cy="${py}" r="${r}" fill="${i % 3 === 0 ? c.sec : c.pri}" opacity="${op}" />`;
  }

  let speedLinesSvg = '';
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const r1 = 150 + rand() * 90;
    const r2 = Math.max(W, H);
    const x1 = Math.round(cx + Math.cos(angle) * r1);
    const y1 = Math.round(cy + Math.sin(angle) * r1);
    const x2 = Math.round(cx + Math.cos(angle) * r2);
    const y2 = Math.round(cy + Math.sin(angle) * r2);
    speedLinesSvg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c.pri}" stroke-width="${(0.6 + rand() * 1.6).toFixed(1)}" opacity="${(0.08 + rand() * 0.18).toFixed(2)}" />`;
  }

  // Intricate Eight-Trigram / Cultivation Array behind scene
  let runeSpokes = '';
  for (let i = 0; i < 12; i++) {
    const deg = i * 30;
    runeSpokes += `<g transform="rotate(${deg} ${cx} ${cy})">
      <line x1="${cx}" y1="${cy - 165}" x2="${cx}" y2="${cy - 138}" stroke="${c.pri}" stroke-width="2" opacity="0.55" />
      <circle cx="${cx}" cy="${cy - 175}" r="3.5" fill="${c.sec}" opacity="0.7" />
    </g>`;
  }

  const isCloseup = panel.layout_type === 'closeup';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="bgSky" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="${c.sky1}" />
      <stop offset="52%" stop-color="${c.sky2}" />
      <stop offset="100%" stop-color="${c.sky3}" />
    </linearGradient>
    <radialGradient id="qiCore" cx="52%" cy="44%" r="48%">
      <stop offset="0%" stop-color="${c.sec}" stop-opacity="0.45" />
      <stop offset="40%" stop-color="${c.pri}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${c.sky1}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="bladeGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c.sec}" />
      <stop offset="50%" stop-color="${c.pri}" />
      <stop offset="100%" stop-color="#6b5222" />
    </linearGradient>
    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <!-- Sky & Volumetric Qi Aura -->
  <rect width="${W}" height="${H}" fill="url(#bgSky)" />
  <rect width="${W}" height="${H}" fill="url(#qiCore)" />
  ${speedLinesSvg}
  ${particlesSvg}

  <!-- Ancient Xianxia Formation Array (Trận Pháp Thái Cổ) -->
  <g opacity="0.68">
    <circle cx="${cx}" cy="${cy}" r="185" fill="none" stroke="${c.pri}" stroke-width="1.6" stroke-dasharray="10 6" />
    <circle cx="${cx}" cy="${cy}" r="158" fill="none" stroke="${c.sec}" stroke-width="1" opacity="0.6" />
    <polygon points="${cx},${cy - 152} ${cx + 132},${cy + 76} ${cx - 132},${cy + 76}" fill="none" stroke="${c.pri}" stroke-width="1.2" opacity="0.45" />
    <polygon points="${cx},${cy + 152} ${cx + 132},${cy - 76} ${cx - 132},${cy - 76}" fill="none" stroke="${c.pri}" stroke-width="1.2" opacity="0.45" />
    ${runeSpokes}
  </g>

  <!-- Distant Pagoda & Layered Xianxia Peaks -->
  <path d="M0 ${Math.round(H * 0.78)} L${Math.round(W * 0.14)} ${Math.round(H * 0.52)} L${Math.round(W * 0.27)} ${Math.round(H * 0.68)} L${Math.round(W * 0.41)} ${Math.round(H * 0.47)} L${Math.round(W * 0.58)} ${Math.round(H * 0.66)} L${Math.round(W * 0.76)} ${Math.round(H * 0.42)} L${Math.round(W * 0.91)} ${Math.round(H * 0.62)} L${W} ${Math.round(H * 0.54)} L${W} ${H} L0 ${H} Z" fill="${c.dark}" opacity="0.65" stroke="${c.pri}" stroke-opacity="0.24" />

  <!-- Sect Pagoda Silhouette on Peak -->
  <g transform="translate(${Math.round(W * 0.76)}, ${Math.round(H * 0.42)})" fill="${c.dark}" stroke="${c.pri}" stroke-width="1.1">
    <polygon points="-34,0 34,0 22,-14 -22,-14" />
    <polygon points="-26,-16 26,-16 16,-30 -16,-30" />
    <polygon points="-18,-32 18,-32 0,-52" />
    <line x1="0" y1="-52" x2="0" y2="-68" stroke="${c.sec}" stroke-width="1.5" />
  </g>

  <!-- Swirling Ink Mist Layer -->
  <ellipse cx="${Math.round(W * 0.3)}" cy="${Math.round(H * 0.76)}" rx="${Math.round(W * 0.42)}" ry="58" fill="${c.sky2}" opacity="0.62" />
  <ellipse cx="${Math.round(W * 0.75)}" cy="${Math.round(H * 0.82)}" rx="${Math.round(W * 0.38)}" ry="64" fill="${c.sky1}" opacity="0.72" />

  ${
    isCloseup
      ? `
  <!-- Extreme Close-up Dramatic Cultivator Eyes & Sword Reflection -->
  <g>
    <rect x="0" y="${Math.round(H * 0.26)}" width="${W}" height="${Math.round(H * 0.44)}" fill="#070606" opacity="0.84" />
    <line x1="0" y1="${Math.round(H * 0.26)}" x2="${W}" y2="${Math.round(H * 0.26)}" stroke="${c.pri}" stroke-width="3" filter="url(#softGlow)" />
    <line x1="0" y1="${Math.round(H * 0.70)}" x2="${W}" y2="${Math.round(H * 0.70)}" stroke="${c.pri}" stroke-width="3" filter="url(#softGlow)" />
    <!-- Flowing hair locks across foreground -->
    <path d="M${Math.round(W * 0.12)} ${Math.round(H * 0.26)} Q${Math.round(W * 0.28)} ${Math.round(H * 0.52)} ${Math.round(W * 0.18)} ${Math.round(H * 0.70)}" stroke="#161412" stroke-width="18" fill="none" />
    <path d="M${Math.round(W * 0.82)} ${Math.round(H * 0.26)} Q${Math.round(W * 0.70)} ${Math.round(H * 0.48)} ${Math.round(W * 0.88)} ${Math.round(H * 0.70)}" stroke="#161412" stroke-width="22" fill="none" />
    <!-- Sharp Manhua Brow & Glowing Pupil -->
    <path d="M${Math.round(W * 0.33)} ${Math.round(H * 0.42)} Q${Math.round(W * 0.48)} ${Math.round(H * 0.36)} ${Math.round(W * 0.65)} ${Math.round(H * 0.44)}" stroke="${c.sec}" stroke-width="5" fill="none" />
    <path d="M${Math.round(W * 0.36)} ${Math.round(H * 0.49)} Q${Math.round(W * 0.50)} ${Math.round(H * 0.41)} ${Math.round(W * 0.64)} ${Math.round(H * 0.49)} Q${Math.round(W * 0.50)} ${Math.round(H * 0.56)} ${Math.round(W * 0.36)} ${Math.round(H * 0.49)} Z" fill="#181410" stroke="${c.pri}" stroke-width="3" />
    <circle cx="${Math.round(W * 0.50)}" cy="${Math.round(H * 0.485)}" r="26" fill="${c.pri}" opacity="0.88" filter="url(#softGlow)" />
    <circle cx="${Math.round(W * 0.50)}" cy="${Math.round(H * 0.485)}" r="11" fill="#090807" />
    <circle cx="${Math.round(W * 0.49)}" cy="${Math.round(H * 0.472)}" r="5" fill="#ffffff" />
    <!-- Sword Rune Mark between Brows -->
    <polygon points="${Math.round(W * 0.26)},${Math.round(H * 0.44)} ${Math.round(W * 0.272)},${Math.round(H * 0.49)} ${Math.round(W * 0.26)},${Math.round(H * 0.54)} ${Math.round(W * 0.248)},${Math.round(H * 0.49)}" fill="${c.sec}" filter="url(#softGlow)" />
  </g>`
      : `
  <!-- Foreground Craggy Cliff & Detailed Xianxia Swordsman -->
  <polygon points="0,${H} 0,${Math.round(H * 0.78)} ${Math.round(W * 0.34)},${Math.round(H * 0.69)} ${Math.round(W * 0.56)},${Math.round(H * 0.80)} ${Math.round(W * 0.74)},${H}" fill="#090807" stroke="${c.pri}" stroke-opacity="0.35" />

  <!-- Detailed Cultivator Figure with Flowing Hanfu Robes, Hair Crown & Glowing Ancient Sword -->
  <g transform="translate(${Math.round(W * 0.39)}, ${Math.round(H * 0.52)})">
    <!-- Wind-blown outer cloak & silk sash -->
    <path d="M-18 -22 Q-95 15 -148 78 Q-78 68 -24 98 L36 105 Q78 52 112 28 Q52 12 20 -22 Z" fill="${c.robe}" stroke="${c.pri}" stroke-width="2" />
    <path d="M-8 8 Q-78 44 -135 52" stroke="${c.pri}" stroke-width="3" fill="none" opacity="0.85" />
    <!-- Inner layered collar & waist belt -->
    <path d="M-20 -26 L0 12 L20 -26 L28 96 L-28 96 Z" fill="#12151c" stroke="${c.sec}" stroke-width="1.4" />
    <rect x="-22" y="16" width="44" height="9" rx="3" fill="${c.pri}" />
    <!-- Head, topknot crown & fluttering hair ribbons -->
    <circle cx="0" cy="-46" r="16" fill="#eedcc5" />
    <path d="M-17 -48 Q0 -68 18 -46 Q16 -32 12 -28 L-14 -28 Z" fill="#111010" />
    <rect x="-6" y="-68" width="12" height="9" rx="2" fill="${c.pri}" />
    <path d="M8 -64 Q74 -82 136 -54" stroke="#141210" stroke-width="7" fill="none" />
    <path d="M8 -64 Q82 -72 148 -38" stroke="${c.pri}" stroke-width="2" fill="none" />
    <!-- Levitating Spirit Swords / Slashing Sword Qi Arc -->
    <g transform="translate(52, -26) rotate(-28)" filter="url(#softGlow)">
      <polygon points="-5,-125 5,-125 3,45 -3,45" fill="url(#bladeGlow)" />
      <polygon points="-5,-125 5,-125 0,-148" fill="#ffffff" />
      <polygon points="-22,45 22,45 14,54 -14,54" fill="${c.pri}" />
      <rect x="-3.5" y="54" width="7" height="24" fill="#4a3518" />
    </g>
  </g>

  <!-- Sweeping Golden/Elemental Sword Qi Crescent Across Panel -->
  <path d="M${Math.round(W * 0.08)} ${Math.round(H * 0.84)} Q${Math.round(W * 0.48)} ${Math.round(H * 0.18)} ${Math.round(W * 0.94)} ${Math.round(H * 0.14)}" fill="none" stroke="${c.sec}" stroke-width="5" filter="url(#softGlow)" />
  <path d="M${Math.round(W * 0.14)} ${Math.round(H * 0.89)} Q${Math.round(W * 0.54)} ${Math.round(H * 0.28)} ${Math.round(W * 0.96)} ${Math.round(H * 0.24)}" fill="none" stroke="${c.pri}" stroke-width="2" stroke-dasharray="14 8" />`
  }

  <!-- Subtle Manhua Frame Border & Seal Stamp -->
  <rect x="10" y="10" width="${W - 20}" height="${H - 20}" fill="none" stroke="${c.pri}" stroke-opacity="0.35" stroke-width="1.5" />
  <g transform="translate(${W - 58}, ${H - 58})">
    <rect width="38" height="38" rx="4" fill="#8b1e1e" opacity="0.88" stroke="${c.pri}" stroke-width="1" />
    <text x="19" y="25" text-anchor="middle" fill="#f7ead0" font-family="serif" font-size="16" font-weight="bold">玄界</text>
  </g>
</svg>`;
}

export function buildBookCoverSvg({ world = {}, authorName = 'Tác giả Huyền Giới' }) {
  const title = escapeXml(world.title || 'Thái Hư Kiếm Vực');
  const subtitle = escapeXml(world.subtitle || 'Vạn cổ tàn kiếm, nhất niệm trảm thiên môn');
  const subgenre = escapeXml(world.subgenre || 'Đông Phương Huyền Huyễn');
  const author = escapeXml(authorName);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1120" width="800" height="1120">
  <defs>
    <linearGradient id="covBg" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="#0d0c0a" />
      <stop offset="50%" stop-color="#1e1810" />
      <stop offset="100%" stop-color="#0f0d0b" />
    </linearGradient>
    <radialGradient id="covMoon" cx="50%" cy="38%" r="42%">
      <stop offset="0%" stop-color="#fff0c4" stop-opacity="0.55" />
      <stop offset="45%" stop-color="#d2b065" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#0d0c0a" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="800" height="1120" fill="url(#covBg)" />
  <rect width="800" height="1120" fill="url(#covMoon)" />

  <!-- Ornate Gold Double Frame -->
  <rect x="26" y="26" width="748" height="1068" fill="none" stroke="#d2b065" stroke-width="2.5" opacity="0.78" />
  <rect x="38" y="38" width="724" height="1044" fill="none" stroke="#d2b065" stroke-width="1" opacity="0.4" />

  <!-- Celestial Formation & Ancient Sword Centerpiece -->
  <circle cx="400" cy="430" r="190" fill="none" stroke="#d2b065" stroke-width="1.5" stroke-dasharray="8 6" opacity="0.65" />
  <circle cx="400" cy="430" r="145" fill="none" stroke="#f5dfa3" stroke-width="1" opacity="0.45" />
  <circle cx="400" cy="430" r="76" fill="#f7e7be" opacity="0.88" />

  <!-- Towering Sword Peaks -->
  <polygon points="38,880 185,590 310,745 435,520 570,735 690,575 762,720 762,1082 38,1082" fill="#13110e" stroke="#d2b065" stroke-opacity="0.35" />
  <polygon points="38,940 245,695 400,835 565,675 762,890 762,1082 38,1082" fill="#0b0a08" />

  <!-- Central Levitating Divine Sword -->
  <g transform="translate(400, 425)">
    <polygon points="-7,-210 7,-210 4,95 -4,95" fill="#f3d894" />
    <polygon points="-7,-210 7,-210 0,-245" fill="#ffffff" />
    <polygon points="-38,95 38,95 24,110 -24,110" fill="#d2b065" />
    <rect x="-5" y="110" width="10" height="42" fill="#6e5120" />
    <circle cx="0" cy="158" r="9" fill="#d2b065" />
  </g>

  <!-- Subgenre Top Pill -->
  <text x="400" y="108" text-anchor="middle" fill="#d2b065" font-family="Georgia, serif" font-size="22" letter-spacing="6">${subgenre.toUpperCase()}</text>

  <!-- Book Title & Subtitle -->
  <rect x="70" y="760" width="660" height="230" rx="8" fill="#0d0c0a" fill-opacity="0.82" stroke="#d2b065" stroke-opacity="0.45" />
  <text x="400" y="845" text-anchor="middle" fill="#f6efe0" font-family="Georgia, serif" font-size="52" font-weight="bold">${title.slice(0, 24)}</text>
  <line x1="230" y1="874" x2="570" y2="874" stroke="#d2b065" stroke-width="1.8" />
  <text x="400" y="914" text-anchor="middle" fill="#d2b065" font-family="Georgia, serif" font-style="italic" font-size="23">${subtitle.slice(0, 48)}</text>
  <text x="400" y="964" text-anchor="middle" fill="#bfb5a2" font-family="sans-serif" font-size="20">Tác giả: ${author}</text>

  <!-- Bottom Seal -->
  <text x="400" y="1050" text-anchor="middle" fill="#8b7d65" font-family="Georgia, serif" font-size="16" letter-spacing="5">HUYỀN GIỚI XUẤT BẢN</text>
</svg>`;
}

// 7. RENDER DETAILED MANHUA PANEL IMAGE (Live AI Image API -> Cached Local File -> Ultra-Detailed SVG Fallback)
export async function renderDetailedPanelImage({
  apiKey,
  panel,
  worldContext = {},
  artPreset = 'manhua-cel',
  uploadsDir
}) {
  const { world = {}, lores = [] } = worldContext;
  const charVisuals = lores
    .filter((l) => l.category === 'character' || l.category === 'artifact')
    .slice(0, 3)
    .map((l) => `${l.name}: ${l.details || l.summary}`)
    .join('; ');

  const presetStyle = ART_PRESET_PROMPTS[artPreset] || ART_PRESET_PROMPTS['manhua-cel'];
  const fullPrompt = `${presetStyle}. Camera: ${panel.camera_angle || 'cinematic shot'}. Scene: ${
    panel.scene_description || ''
  }. Lore visuals: ${charVisuals || world.art_style || 'oriental xuanhuan cultivator'}. No speech bubbles, clean detailed artwork.`;

  const isTall = panel.layout_type === 'tall';
  const width = isTall ? 768 : 1024;
  const height = isTall ? 1024 : 576;
  const fileStem = `panel_${panel.id || crypto.randomBytes(4).toString('hex')}_${Date.now()}`;

  // 1) Try Gemini Imagen 3 API if user configured an API key
  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (effectiveKey) {
    try {
      const imagenUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(effectiveKey)}`;
      const imgRes = await fetch(imagenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt: fullPrompt.slice(0, 900) }],
          parameters: {
            sampleCount: 1,
            aspectRatio: isTall ? '3:4' : '16:9'
          }
        })
      });
      if (imgRes.ok) {
        const imgJson = await imgRes.json();
        const b64 = imgJson?.predictions?.[0]?.bytesBase64Encoded;
        if (b64) {
          const fileName = `${fileStem}.png`;
          fs.writeFileSync(path.join(uploadsDir, fileName), Buffer.from(b64, 'base64'));
          return { imageUrl: `/uploads/${fileName}`, imagePrompt: fullPrompt, source: 'gemini-imagen' };
        }
      }
    } catch (err) {
      console.warn('[Imagen Fallback]:', err.message);
    }
  }

  // 2) Try Free AI Illustration Generator (Pollinations Flux) and cache locally on disk
  try {
    const seed = Math.floor(Math.random() * 999999);
    const pollUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      fullPrompt.slice(0, 550)
    )}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const pollRes = await fetch(pollUrl, { signal: controller.signal });
    clearTimeout(timer);

    const ctype = pollRes.headers.get('content-type') || '';
    if (pollRes.ok && ctype.startsWith('image/')) {
      const arrBuf = await pollRes.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      if (buf.length > 4000) {
        const ext = ctype.includes('png') ? 'png' : 'jpg';
        const fileName = `${fileStem}.${ext}`;
        fs.writeFileSync(path.join(uploadsDir, fileName), buf);
        return { imageUrl: `/uploads/${fileName}`, imagePrompt: fullPrompt, source: 'flux-ai' };
      }
    }
  } catch (err) {
    console.warn('[Pollinations Fallback -> Detailed SVG]:', err.message);
  }

  // 3) Guaranteed High-Detail Multi-Layer Oriental Xuanhuan SVG Artwork saved locally
  const svgContent = buildUltraDetailedManhuaSvg({ panel, world, artPreset });
  const svgFile = `${fileStem}.svg`;
  fs.writeFileSync(path.join(uploadsDir, svgFile), svgContent, 'utf-8');
  return { imageUrl: `/uploads/${svgFile}`, imagePrompt: fullPrompt, source: 'detailed-xuanhuan-svg' };
}

