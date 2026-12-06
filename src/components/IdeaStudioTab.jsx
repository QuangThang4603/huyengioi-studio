import React, { useState } from 'react';
import {
  Compass,
  Sparkles,
  PlusCircle,
  BookmarkPlus,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  BookOpen,
  Film,
  History,
  Loader2
} from 'lucide-react';
import { apiFetch, getLoreCategoryLabel } from '../lib/api';
import { ManhuaPanelCard } from './ManhuaPanelArt';

export function IdeaStudioTab({
  world,
  ideasHistory = [],
  onWorldCreated,
  onRefreshWorld,
  onJumpToTab,
  notify
}) {
  const [direction, setDirection] = useState('author_to_ai');

  // State for AI -> Author
  const [subgenre, setSubgenre] = useState(world?.subgenre || 'Đông Phương Huyền Huyễn');
  const [trope, setTrope] = useState('Phàm nhân nghịch thiên · Cổ bảo thức tỉnh');
  const [tone, setTone] = useState('Trầm hùng cổ phong');
  const [customHint, setCustomHint] = useState('');
  const [seedResult, setSeedResult] = useState(() => {
    const found = ideasHistory.find((i) => i.direction === 'ai_to_author');
    if (found) {
      try {
        return JSON.parse(found.response_json);
      } catch {
        return null;
      }
    }
    return null;
  });

  // State for Author -> AI
  const [authorIdea, setAuthorIdea] = useState('');
  const [outputFocus, setOutputFocus] = useState('full');
  const [expandResult, setExpandResult] = useState(() => {
    const found = ideasHistory.find((i) => i.direction === 'author_to_ai');
    if (found) {
      try {
        return JSON.parse(found.response_json);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [loading, setLoading] = useState(false);
  const [savedLoreKeys, setSavedLoreKeys] = useState({});

  async function handleGenerateSeeds(e) {
    e?.preventDefault();
    setLoading(true);
    try {
      const data = await apiFetch('/api/ai/ideas/generate', {
        method: 'POST',
        body: {
          worldId: world?.id || null,
          params: { subgenre, trope, tone, customHint }
        }
      });
      setSeedResult(data.result);
      onRefreshWorld?.();
      notify('AI đã kiến tạo 3 hạt giống cơ duyên Huyền Huyễn mới!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleExpandIdea(e) {
    e?.preventDefault();
    if (!authorIdea.trim()) {
      notify('Hãy nhập ý tưởng, nhân vật hoặc tình tiết bạn muốn triển khai.', 'error');
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch('/api/ai/ideas/expand', {
        method: 'POST',
        body: {
          worldId: world?.id || null,
          authorIdea,
          outputFocus
        }
      });
      setExpandResult(data.result);
      setSavedLoreKeys({});
      onRefreshWorld?.();
      notify('Đã phân tích ý tưởng & trả về gói Đề cương + Lore + Tiểu thuyết + Phân cảnh Manhua!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateWorldFromSeed(seed) {
    try {
      const data = await apiFetch('/api/worlds', {
        method: 'POST',
        body: {
          title: seed.title,
          subtitle: seed.trope,
          subgenre,
          formatMode: 'hybrid',
          synopsis: `${seed.hook}\n\nBàn tay vàng: ${seed.goldenFinger}`,
          artStyle: seed.manhuaVisual || 'Thủy mặc kim sắc Manhua',
          seedData: seed
        }
      });
      notify(`Đã khởi tạo Thế Giới mới "${data.world.title}" kèm Thang Cảnh Giới & Lore!`);
      onWorldCreated?.(data.world.id);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleImportSeedLore(seed, idx) {
    if (!world?.id) return;
    try {
      for (const item of seed.suggestedLore || []) {
        await apiFetch(`/api/worlds/${world.id}/lores`, {
          method: 'POST',
          body: {
            category: item.category || 'artifact',
            name: item.name,
            power_tier_name: item.power_tier_name || '',
            summary: item.summary || '',
            status_tag: 'Ý tưởng từ Xưởng AI'
          }
        });
      }
      setSavedLoreKeys((prev) => ({ ...prev, [`seed_${idx}`]: true }));
      onRefreshWorld?.();
      notify(`Đã nạp ${seed.suggestedLore?.length || 0} mục Lore vào "${world.title}"!`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleSaveSingleLore(loreItem, keyId) {
    if (!world?.id) return;
    try {
      await apiFetch(`/api/worlds/${world.id}/lores`, {
        method: 'POST',
        body: {
          category: loreItem.category || 'artifact',
          name: loreItem.name,
          power_tier_name: loreItem.power_tier_name || '',
          summary: loreItem.summary || '',
          details: loreItem.details || '',
          status_tag: 'Đã xác lập'
        }
      });
      setSavedLoreKeys((prev) => ({ ...prev, [keyId]: true }));
      onRefreshWorld?.();
      notify(`Đã lưu "${loreItem.name}" vào Lorebook!`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleCreateChapterFromSample() {
    if (!world?.id || !expandResult?.sampleNovelPassage) return;
    try {
      await apiFetch(`/api/worlds/${world.id}/chapters`, {
        method: 'POST',
        body: {
          title: expandResult.refinedTitle || 'Chương Khởi Đầu Mới',
          summary: expandResult.critiqueAndElevation?.slice(0, 180) || '',
          content: expandResult.sampleNovelPassage
        }
      });
      await onRefreshWorld?.();
      notify('Đã tạo chương mới từ đoạn văn mẫu! Chuyển sang Trình Viết Chương...');
      onJumpToTab?.('chapters');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handlePushStoryboardToManhua() {
    if (!world?.id || !expandResult?.storyboardPreview?.length) return;
    try {
      await apiFetch(`/api/worlds/${world.id}/panels`, {
        method: 'POST',
        body: {
          panels: expandResult.storyboardPreview
        }
      });
      await onRefreshWorld?.();
      notify('Đã đẩy bộ 4 khung tranh sang Xưởng Manhua!');
      onJumpToTab?.('manhua');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function loadHistoryItem(item) {
    try {
      const parsed = JSON.parse(item.response_json);
      if (item.direction === 'ai_to_author') {
        setDirection('ai_to_author');
        setSeedResult(parsed);
      } else {
        setDirection('author_to_ai');
        setAuthorIdea(item.input_prompt || '');
        setExpandResult(parsed);
      }
    } catch {
      // ignore malformed
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
      {/* 2-Way Mode Selector Banner */}
      <div className="grid-2">
        <button
          type="button"
          onClick={() => setDirection('author_to_ai')}
          className={direction === 'author_to_ai' ? 'card-ai' : 'card'}
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: direction === 'author_to_ai' ? 'var(--gold-primary)' : 'var(--border-line)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--gold-primary)', fontWeight: 700, marginBottom: 4 }}>
            <Sparkles size={18} /> Chiều 1: Người Làm Đưa Ý Tưởng → AI Trả Về
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Nhập ý tưởng thô, nhân vật hoặc cảnh truyện của bạn. AI đối chiếu Lore hiện tại và trả về Đề cương 4 hồi,
            Kiểm tra mâu thuẫn, Đoạn tiểu thuyết mẫu &amp; 4 khung Manhua.
          </div>
        </button>

        <button
          type="button"
          onClick={() => setDirection('ai_to_author')}
          className={direction === 'ai_to_author' ? 'card-ai' : 'card'}
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: direction === 'ai_to_author' ? 'var(--gold-primary)' : 'var(--border-line)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--gold-primary)', fontWeight: 700, marginBottom: 4 }}>
            <Compass size={18} /> Chiều 2: AI Chủ Động Tung Ý Tưởng Cho Người Làm
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Chọn nhánh Huyền Huyễn &amp; âm hưởng bạn thích. AI tung ra 3 Hạt Giống Cơ Duyên độc bản (kèm Bàn Tay Vàng,
            Cái giá nhân quả, Cảnh giới &amp; Gợi ý Manhua) để bạn chọn làm.
          </div>
        </button>
      </div>

      {/* ==================== VIEW 1: AUTHOR -> AI ==================== */}
      {direction === 'author_to_ai' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          <form className="card" onSubmit={handleExpandIdea}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.4rem' }}>Nhập ý tưởng của bạn để AI triển khai &amp; kiểm duyệt Lore</h3>
              <span className="badge badge-gold">Đang gắn với: {world?.title}</span>
            </div>

            {/* Quick Test Prompts */}
            <div style={{ marginBottom: '0.8rem' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                Gợi ý thử nhanh (bấm để điền mẫu, bao gồm cả mẫu thử bắt lỗi vi phạm quy tắc thế giới):
              </span>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {[
                  [
                    'Thử bắt lỗi vượt cấp & cấm lệnh',
                    'Đệ tử tạp dịch Tụ Khí tầng 4 bất ngờ đạp không bay vút lên mây và tung Hỏa Diễm Chưởng giữa Hàn Đàm lúc nửa đêm giờ Tý để đoạt kiếm.'
                  ],
                  [
                    'Thợ rèn mù ngộ kiếm đạo',
                    'Một thợ rèn mù ở ngoại môn suốt mười năm chỉ đập sắt phế, không ngờ mỗi nhát búa lại âm thầm phong ấn một tia Lôi Kiếp Thượng Cổ vào thanh đoản đao.'
                  ],
                  [
                    'Nữ đế trùng sinh đòi nợ tông môn',
                    'Vị Kiếm Tôn từng hiến tế đạo cốt bảo vệ sơn môn tỉnh lại sau ba trăm năm trong thân xác nha hoàn thấp kém, phát hiện tượng đá của mình bị đập bỏ.'
                  ]
                ].map(([label, sample]) => (
                  <button
                    key={label}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setAuthorIdea(sample)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="field-label">Ý tưởng thô / Tình tiết / Thiết lập bạn muốn đưa vào</label>
            <textarea
              className="textarea"
              rows={4}
              placeholder="Ví dụ: Nhân vật chính phát hiện dưới đáy lò luyện đan phế bỏ của tông môn có một sợi xích đồng khóa chặt tàn hồn Dược Đế, mỗi viên phế đan ném xuống sẽ đổi lại một đạo Đan Phương thất truyền..."
              value={authorIdea}
              onChange={(e) => setAuthorIdea(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.9rem', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Định dạng trả về:</span>
                <select className="select" style={{ width: 'auto' }} value={outputFocus} onChange={(e) => setOutputFocus(e.target.value)}>
                  <option value="full">Trọn gói (Đề cương + Lore + Tiểu thuyết + Manhua)</option>
                  <option value="novel">Chuyên sâu Tiểu thuyết Huyền Huyễn</option>
                  <option value="comic">Chuyên sâu Kịch bản Khung tranh Manhua</option>
                </select>
              </div>

              <button type="submit" className="btn btn-gold" disabled={loading}>
                {loading ? <Loader2 size={16} /> : <Sparkles size={16} />}
                {loading ? 'Đang suy diễn thiên cơ...' : 'Phân Tích Ý Tưởng & Trả Về Kết Quả'}
              </button>
            </div>
          </form>

          {expandResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {/* 1. Critique & Elevation */}
              <div className="card-ai">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
                  <span className="badge badge-gold">
                    Kết quả phản hồi từ AI ({expandResult.engineUsed === 'gemini' ? 'Gemini Live' : 'Huyền Giới Engine'})
                  </span>
                </div>
                <h3 style={{ fontSize: '1.65rem', marginBottom: '0.45rem' }}>{expandResult.refinedTitle}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                  {expandResult.critiqueAndElevation}
                </p>
              </div>

              {/* 2. World Rule & Continuity Checks (Loreveil signature feature) */}
              {expandResult.ruleChecks?.length > 0 && (
                <div className="card">
                  <h4 style={{ fontSize: '1.25rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ShieldAlert size={18} color="var(--gold-primary)" /> Đối Chiếu Thiết Luật &amp; Thang Cảnh Giới
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {expandResult.ruleChecks.map((rc, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '0.65rem 0.9rem',
                          borderRadius: 8,
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--border-line)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.7rem'
                        }}
                      >
                        <span
                          className={`badge ${
                            rc.status === 'conflict'
                              ? 'badge-conflict'
                              : rc.status === 'warning'
                              ? 'badge-warn'
                              : 'badge-pass'
                          }`}
                        >
                          {rc.status === 'conflict' ? 'Xung đột Lore' : rc.status === 'warning' ? 'Lưu ý' : 'Nhất quán'}
                        </span>
                        <div style={{ fontSize: '0.88rem' }}>
                          <strong>{rc.ruleName}:</strong> {rc.explanation}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. 4-Beat Outline & Extracted Lore */}
              <div className="grid-2">
                <div className="card">
                  <h4 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Đề Cương Triển Khai 4 Hồi</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {(expandResult.outline || []).map((step, idx) => (
                      <div key={idx} style={{ paddingBottom: '0.55rem', borderBottom: '1px solid var(--border-line)' }}>
                        <div style={{ fontWeight: 600, color: 'var(--gold-primary)', fontSize: '0.88rem' }}>{step.phase}</div>
                        <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{step.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <h4 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Thẻ Lore Trích Xuất Tự Động</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {(expandResult.extractedLore || []).map((l, idx) => {
                      const k = `ext_${idx}_${l.name}`;
                      return (
                        <div
                          key={idx}
                          style={{
                            padding: '0.75rem',
                            borderRadius: 8,
                            background: 'var(--bg-primary)',
                            border: '1px solid var(--border-line)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <span className="badge badge-gold">{getLoreCategoryLabel(l.category)}</span>
                            <button
                              type="button"
                              className="btn btn-sm btn-ai"
                              disabled={Boolean(savedLoreKeys[k])}
                              onClick={() => handleSaveSingleLore(l, k)}
                            >
                              {savedLoreKeys[k] ? (
                                <>
                                  <CheckCircle2 size={13} /> Đã lưu Lorebook
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus size={13} /> Lưu vào Lorebook
                                </>
                              )}
                            </button>
                          </div>
                          <div style={{ fontWeight: 600 }}>{l.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--gold-primary)', marginBottom: 4 }}>{l.power_tier_name}</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{l.summary}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4. Sample Novel Passage */}
              {expandResult.sampleNovelPassage && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: '0.8rem' }}>
                    <h4 style={{ fontSize: '1.3rem' }}>Bản Thảo Tiểu Thuyết Huyền Huyễn Khởi Tạo</h4>
                    <button type="button" className="btn btn-gold btn-sm" onClick={handleCreateChapterFromSample}>
                      <BookOpen size={14} /> Tạo Chương Mới Từ Đoạn Này
                    </button>
                  </div>
                  <div
                    className="prose-serif"
                    style={{
                      padding: '1.25rem',
                      borderRadius: 8,
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-line)',
                      whiteSpace: 'pre-line',
                      lineHeight: 1.8
                    }}
                  >
                    {expandResult.sampleNovelPassage}
                  </div>
                </div>
              )}

              {/* 5. Manhua Storyboard Preview */}
              {expandResult.storyboardPreview?.length > 0 && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: '0.9rem' }}>
                    <div>
                      <h4 style={{ fontSize: '1.3rem' }}>Phác Thảo Phân Cảnh Manhua ({expandResult.storyboardPreview.length} khung)</h4>
                      <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                        Chuyển thể trực tiếp từ ý tưởng của bạn sang kịch bản khung tranh dọc/ngang
                      </span>
                    </div>
                    <button type="button" className="btn btn-gold btn-sm" onClick={handlePushStoryboardToManhua}>
                      <Film size={14} /> Đẩy Sang Xưởng Manhua Để Chỉnh Sửa
                    </button>
                  </div>
                  <div className="grid-2">
                    {expandResult.storyboardPreview.map((p, idx) => (
                      <ManhuaPanelCard key={idx} panel={p} index={idx} compact />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 2: AI -> AUTHOR ==================== */}
      {direction === 'ai_to_author' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.3rem' }}>
          <form className="card" onSubmit={handleGenerateSeeds}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '0.85rem' }}>
              Để AI chủ động đề xuất Đề Tài &amp; Cơ Duyên Huyền Huyễn cho bạn
            </h3>
            <div className="grid-3" style={{ marginBottom: '0.9rem' }}>
              <div>
                <label className="field-label">Phân nhánh Huyền Huyễn</label>
                <select className="select" value={subgenre} onChange={(e) => setSubgenre(e.target.value)}>
                  <option>Đông Phương Huyền Huyễn</option>
                  <option>Tiên Hiệp Cổ Điển</option>
                  <option>Ám Hắc Tu Chân</option>
                  <option>Họa Đạo · Trận Đạo Kỳ Nhân</option>
                  <option>Hồng Hoang Thần Thoại</option>
                  <option>Cao Võ Tinh Tế</option>
                </select>
              </div>
              <div>
                <label className="field-label">Motif Cơ Duyên (Bàn Tay Vàng)</label>
                <select className="select" value={trope} onChange={(e) => setTrope(e.target.value)}>
                  <option>Phàm nhân nghịch thiên · Cổ bảo thức tỉnh</option>
                  <option>Thủ mộ / Thủ thư nhân ẩn thế</option>
                  <option>Khế ước nhân quả chín vạn năm</option>
                  <option>Sửa lỗi công pháp vạn giới</option>
                  <option> Phong ấn yêu ma vào tranh vẽ</option>
                </select>
              </div>
              <div>
                <label className="field-label">Âm hưởng tác phẩm</label>
                <select className="select" value={tone} onChange={(e) => setTone(e.target.value)}>
                  <option>Trầm hùng cổ phong</option>
                  <option>Nhiệt huyết sảng văn</option>
                  <option>Bí ẩn thiên cơ đan xen</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <label className="field-label">Từ khóa hoặc hình ảnh bạn muốn xuất hiện (Tùy chọn)</label>
                <input
                  className="input"
                  placeholder="VD: lồng đèn dẫn hồn, tiệm cầm đồ cổ tiên, kiếm gãy dưới đáy giếng..."
                  value={customHint}
                  onChange={(e) => setCustomHint(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-gold" disabled={loading}>
                {loading ? <Loader2 size={16} /> : <Compass size={16} />}
                {loading ? 'Đang gieo quẻ cơ duyên...' : 'Tung 3 Hạt Giống Ý Tưởng Mới'}
              </button>
            </div>
          </form>

          {seedResult?.seeds?.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{seedResult.summary}</div>
              {seedResult.seeds.map((seed, idx) => (
                <div key={idx} className="card-ai" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <span className="badge badge-gold" style={{ marginBottom: 6 }}>
                        Hạt giống #{idx + 1} · {seed.trope}
                      </span>
                      <h4 style={{ fontSize: '1.5rem' }}>{seed.title}</h4>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        onClick={() => handleCreateWorldFromSeed(seed)}
                      >
                        <PlusCircle size={14} /> Khởi Tạo Thế Giới Mới Từ Ý Này
                      </button>
                      {seed.suggestedLore?.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={Boolean(savedLoreKeys[`seed_${idx}`])}
                          onClick={() => handleImportSeedLore(seed, idx)}
                        >
                          <BookmarkPlus size={14} />{' '}
                          {savedLoreKeys[`seed_${idx}`] ? 'Đã nạp Lore' : `Nạp Lore vào ${world?.title}`}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-ai"
                        onClick={() => {
                          setAuthorIdea(`${seed.title}: ${seed.hook} Cơ duyên: ${seed.goldenFinger}`);
                          setDirection('author_to_ai');
                        }}
                      >
                        Triển khai sâu ở Chiều 1 <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.94rem' }}>{seed.hook}</p>

                  <div className="grid-2" style={{ fontSize: '0.86rem', marginTop: 4 }}>
                    <div style={{ padding: '0.65rem', borderRadius: 7, background: 'var(--bg-primary)', border: '1px solid var(--border-line)' }}>
                      <strong style={{ color: 'var(--gold-primary)' }}>Bàn Tay Vàng &amp; Nhân Quả:</strong> {seed.goldenFinger}
                    </div>
                    <div style={{ padding: '0.65rem', borderRadius: 7, background: 'var(--bg-primary)', border: '1px solid var(--border-line)' }}>
                      <strong style={{ color: 'var(--gold-primary)' }}>Điểm nhấn vẽ Manhua:</strong> {seed.manhuaVisual}
                    </div>
                  </div>

                  {seed.realmPreview && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      <strong>Thang cảnh giới gợi ý:</strong> {seed.realmPreview}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Ideation History in SQLite */}
      {ideasHistory.length > 0 && (
        <div className="card">
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <History size={16} color="var(--gold-primary)" /> Lịch Sử Trao Đổi Ý Tưởng Đã Lưu ({ideasHistory.length})
          </h4>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {ideasHistory.slice(0, 8).map((item) => (
              <button
                key={item.id}
                type="button"
                className="btn btn-sm"
                onClick={() => loadHistoryItem(item)}
              >
                <span style={{ color: 'var(--gold-primary)' }}>
                  {item.direction === 'ai_to_author' ? '[AI → Bạn]' : '[Bạn → AI]'}
                </span>
                {(item.input_prompt || 'Phiên ý tưởng').slice(0, 38)}
                {(item.input_prompt || '').length > 38 ? '...' : ''}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
