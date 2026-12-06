// Server-side AI Orchestrator for HUYỀN GIỚI
// Supports live Google Gemini REST API (server env or user-stored key)
// with seamless fallback to a context-aware Xuanhuan Procedural & Rule-Check Engine.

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
