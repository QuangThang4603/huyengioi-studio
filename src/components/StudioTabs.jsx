import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Save,
  Sparkles,
  ShieldCheck,
  Film,
  Trash2,
  Copy,
  Eye,
  Edit3,
  Layers,
  BookmarkPlus,
  Loader2,
  Lock,
  Volume2,
  Palette,
  Upload,
  Globe
} from 'lucide-react';
import { apiFetch, LORE_CATEGORIES, getLoreCategoryLabel } from '../lib/api';
import { ManhuaPanelCard } from './ManhuaPanelArt';
import { AudioNarratorBar } from './AudioNarratorBar';

// ==================== 1. CHAPTER EDITOR & AI CO-AUTHOR ====================
export function ChapterEditorTab({ world, chapters = [], lores = [], onRefreshWorld, onJumpToTab, notify }) {
  const [selectedId, setSelectedId] = useState(chapters[0]?.id || null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAudioPreview, setShowAudioPreview] = useState(false);

  // Co-author & Continuity Scanner
  const [aiInstruction, setAiInstruction] = useState('');
  const [lengthMode, setLengthMode] = useState('vừa');
  const [aiLoading, setAiLoading] = useState(false);
  const [pendingContinuation, setPendingContinuation] = useState('');
  const [continuityNotes, setContinuityNotes] = useState([]);
  const [loreInbox, setLoreInbox] = useState([]);

  useEffect(() => {
    if (!chapters.length) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !chapters.some((c) => c.id === selectedId)) {
      setSelectedId(chapters[0].id);
    }
  }, [chapters]);

  useEffect(() => {
    const ch = chapters.find((c) => c.id === selectedId);
    if (ch) {
      setTitle(ch.title || '');
      setSummary(ch.summary || '');
      setContent(ch.content || '');
      setIsPublished(Boolean(ch.is_published));
      setPendingContinuation('');
      try {
        setContinuityNotes(JSON.parse(ch.continuity_notes_json || '[]'));
      } catch {
        setContinuityNotes([]);
      }
    }
  }, [selectedId, chapters]);

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  async function handleCreateChapter() {
    try {
      const data = await apiFetch(`/api/worlds/${world.id}/chapters`, {
        method: 'POST',
        body: {
          title: `Chương ${chapters.length + 1}: Khởi Phong`,
          summary: '',
          content: ''
        }
      });
      await onRefreshWorld();
      setSelectedId(data.chapter.id);
      notify('Đã tạo chương mới!');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleSaveChapter(overridePublished = null) {
    if (!selectedId) return;
    setSaving(true);
    const pubState = overridePublished !== null ? overridePublished : isPublished;
    try {
      await apiFetch(`/api/chapters/${selectedId}`, {
        method: 'PUT',
        body: { title, summary, content, is_published: pubState }
      });
      setIsPublished(pubState);
      await onRefreshWorld();
      notify(pubState ? 'Đã lưu & xuất bản chương lên kệ!' : 'Đã lưu chương ở chế độ Bản nháp!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteChapter(id) {
    try {
      await apiFetch(`/api/chapters/${id}`, { method: 'DELETE' });
      await onRefreshWorld();
      notify('Đã xóa chương truyện.');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleCoAuthor() {
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/ai/chapters/coauthor', {
        method: 'POST',
        body: {
          worldId: world.id,
          chapterTitle: title,
          currentContent: content,
          instruction: aiInstruction,
          lengthMode
        }
      });
      setPendingContinuation(res.continuation || '');
      if (res.continuityCheck?.length) {
        setContinuityNotes(res.continuityCheck);
      }
      notify('Đồng tác giả AI đã viết xong đoạn nối tiếp!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleScanLore() {
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/ai/chapters/scan', {
        method: 'POST',
        body: {
          worldId: world.id,
          chapterId: selectedId,
          chapterTitle: title,
          content
        }
      });
      setContinuityNotes(res.continuityNotes || []);
      setLoreInbox(res.suggestedLoreInbox || []);
      notify('Đã quét mâu thuẫn Thiết Luật & trích xuất thực thể Lore!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleConvertCurrentToManhua() {
    if (!content.trim()) {
      notify('Chương chưa có nội dung để chuyển thể Manhua.', 'error');
      return;
    }
    setAiLoading(true);
    try {
      await handleSaveChapter();
      await apiFetch('/api/ai/storyboard/convert', {
        method: 'POST',
        body: {
          worldId: world.id,
          chapterId: selectedId,
          chapterTitle: title,
          content,
          panelCount: 4,
          autoSave: true
        }
      });
      await onRefreshWorld();
      notify('Đã chuyển thể chương thành 4 khung tranh Manhua!');
      onJumpToTab('manhua');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  }

  async function acceptInboxItem(item, index) {
    try {
      await apiFetch(`/api/worlds/${world.id}/lores`, {
        method: 'POST',
        body: {
          category: item.category || 'character',
          name: item.name,
          power_tier_name: item.power_tier_name || '',
          summary: item.summary || ''
        }
      });
      setLoreInbox((prev) => prev.filter((_, idx) => idx !== index));
      await onRefreshWorld();
      notify(`Đã thêm "${item.name}" vào Lorebook!`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="workspace-split">
      {/* Left Column: Chapter List */}
      <div className="card" style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <h4 style={{ fontSize: '1.15rem' }}>Danh Sách Chương</h4>
          <button className="btn btn-gold btn-sm" onClick={handleCreateChapter}>
            <Plus size={14} /> Thêm
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {chapters.map((ch) => (
            <div
              key={ch.id}
              onClick={() => setSelectedId(ch.id)}
              style={{
                padding: '0.6rem 0.75rem',
                borderRadius: 7,
                cursor: 'pointer',
                background: selectedId === ch.id ? 'var(--gold-soft)' : 'var(--bg-primary)',
                border: `1px solid ${selectedId === ch.id ? 'var(--gold-primary)' : 'var(--border-line)'}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 6
              }}
            >
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--gold-primary)', fontWeight: 600 }}>
                  Chương {ch.chapter_number} · {ch.word_count} chữ {!ch.is_published ? '· [Nháp]' : ''}
                </div>
                <div style={{ fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {ch.title}
                </div>
              </div>
              {chapters.length > 1 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0.2rem' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteChapter(ch.id);
                  }}
                  title="Xóa chương"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </div>

        <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-line)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Đang neo {lores.length} thực thể Lore để kiểm soát tính nhất quán.
        </div>
      </div>

      {/* Center Column: Manuscript Editor */}
      <div className="card">
        {selectedId ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-gold">{wordCount} chữ</span>
                <button
                  type="button"
                  className={`btn btn-sm ${isPublished ? 'btn-ai' : ''}`}
                  onClick={() => handleSaveChapter(!isPublished)}
                  title="Đổi trạng thái Xuất bản / Bản nháp của chương này"
                >
                  <Globe size={13} /> {isPublished ? 'Đã xuất bản' : 'Đang để Nháp'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${showAudioPreview ? 'btn-ai' : ''}`}
                  onClick={() => setShowAudioPreview((v) => !v)}
                >
                  <Volume2 size={14} /> Nghe Giọng Đọc
                </button>
                <button className="btn btn-sm" onClick={handleConvertCurrentToManhua} disabled={aiLoading}>
                  <Film size={14} /> Chuyển Sang Manhua
                </button>
                <button className="btn btn-gold btn-sm" onClick={() => handleSaveChapter()} disabled={saving}>
                  <Save size={14} /> {saving ? 'Đang lưu...' : 'Lưu Chương'}
                </button>
              </div>
            </div>

            {showAudioPreview && (
              <AudioNarratorBar title={title} text={content} />
            )}

            <input
              className="input serif-heading"
              style={{ fontSize: '1.45rem', fontWeight: 600 }}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề chương..."
            />

            <input
              className="input"
              style={{ fontSize: '0.86rem' }}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Tóm tắt ngắn gọn biến cố chính trong chương..."
            />

            <textarea
              className="textarea prose-serif"
              style={{ minHeight: 420, fontSize: '1.06rem', lineHeight: 1.85, padding: '1.1rem' }}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Đặt bút khai mở thiên địa..."
            />

            {/* Anchored Continuation Preview Card */}
            {pendingContinuation && (
              <div className="card-ai">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ color: 'var(--gold-primary)', fontSize: '0.88rem' }}>
                    Đoạn viết tiếp do Đồng Tác Giả AI đề xuất:
                  </strong>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      className="btn btn-gold btn-sm"
                      onClick={() => {
                        setContent((prev) => `${prev.trim()}\n\n${pendingContinuation}`);
                        setPendingContinuation('');
                      }}
                    >
                      Chèn vào chương
                    </button>
                    <button className="btn btn-sm" onClick={() => setPendingContinuation('')}>
                      Bỏ qua
                    </button>
                  </div>
                </div>
                <div className="prose-serif" style={{ whiteSpace: 'pre-line', fontSize: '0.96rem' }}>
                  {pendingContinuation}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Chưa có chương nào. Hãy tạo chương đầu tiên!</p>
            <button className="btn btn-gold" onClick={handleCreateChapter}>
              <Plus size={15} /> Tạo Chương 1
            </button>
          </div>
        )}
      </div>

      {/* Right Column: AI Co-Author & Lore Continuity Guard */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="card-ai">
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.55rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={16} color="var(--gold-primary)" /> Đồng Tác Giả Cổ Phong
          </h4>
          <label className="field-label">Chỉ dẫn hướng viết tiếp (tùy chọn)</label>
          <textarea
            className="textarea"
            style={{ minHeight: 74, fontSize: '0.85rem', marginBottom: '0.6rem' }}
            placeholder="VD: Kẻ địch tung sát chiêu nhưng chạm phải kiếm ý ẩn trong hộp gỗ..."
            value={aiInstruction}
            onChange={(e) => setAiInstruction(e.target.value)}
          />
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <select
              className="select"
              style={{ width: 'auto', padding: '0.38rem 0.6rem', fontSize: '0.82rem' }}
              value={lengthMode}
              onChange={(e) => setLengthMode(e.target.value)}
            >
              <option value="ngắn">Đoạn ngắn</option>
              <option value="vừa">Đoạn vừa</option>
              <option value="dài">Đoạn dài</option>
            </select>
            <button className="btn btn-gold btn-sm" onClick={handleCoAuthor} disabled={aiLoading}>
              {aiLoading ? <Loader2 size={14} /> : <Sparkles size={14} />} Viết Tiếp Chương
            </button>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <h4 style={{ fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={16} color="var(--gold-primary)" /> Kiểm Duyệt Lore
            </h4>
            <button className="btn btn-ai btn-sm" onClick={handleScanLore} disabled={aiLoading}>
              Quét Mâu Thuẫn
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {continuityNotes.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Bấm “Quét Mâu Thuẫn” để kiểm tra giới hạn cảnh giới &amp; quy tắc thế giới trong chương.
              </div>
            ) : (
              continuityNotes.map((n, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.55rem 0.7rem',
                    borderRadius: 7,
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-line)',
                    fontSize: '0.82rem'
                  }}
                >
                  <span
                    className={`badge ${
                      n.type === 'conflict' ? 'badge-conflict' : n.type === 'warning' ? 'badge-warn' : 'badge-pass'
                    }`}
                    style={{ marginBottom: 4 }}
                  >
                    {n.rule || n.entity || 'Kiểm tra Lore'}
                  </span>
                  <div style={{ color: 'var(--text-secondary)' }}>{n.message}</div>
                </div>
              ))
            )}
          </div>

          {loreInbox.length > 0 && (
            <div style={{ marginTop: '0.9rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-line)' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold-primary)', marginBottom: 6 }}>
                Lore Inbox — Thực thể mới phát hiện:
              </div>
              {loreInbox.map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 6,
                    fontSize: '0.82rem'
                  }}
                >
                  <span>
                    <strong>{item.name}</strong> ({getLoreCategoryLabel(item.category)})
                  </span>
                  <button className="btn btn-sm btn-ai" onClick={() => acceptInboxItem(item, i)}>
                    <BookmarkPlus size={12} /> Lưu
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== 2. LOREBOOK & CULTIVATION REALM LADDER ====================
export function LoreAndRealmTab({ world, tiers = [], lores = [], onRefreshWorld, notify }) {
  const [filterCat, setFilterCat] = useState('all');

  const [tierName, setTierName] = useState('');
  const [tierLifespan, setTierLifespan] = useState('800 năm');
  const [tierAbilities, setTierAbilities] = useState('');

  const [loreCat, setLoreCat] = useState('character');
  const [loreName, setLoreName] = useState('');
  const [lorePower, setLorePower] = useState('');
  const [loreUnlock, setLoreUnlock] = useState(1);
  const [loreSummary, setLoreSummary] = useState('');

  async function handleAddTier(e) {
    e.preventDefault();
    if (!tierName.trim()) return;
    try {
      await apiFetch(`/api/worlds/${world.id}/tiers`, {
        method: 'POST',
        body: {
          name: tierName,
          lifespan: tierLifespan,
          abilities: tierAbilities
        }
      });
      setTierName('');
      setTierAbilities('');
      await onRefreshWorld();
      notify('Đã thêm bậc Cảnh Giới mới vào Thang Tu Luyện!');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleAddLore(e) {
    e.preventDefault();
    if (!loreName.trim() || !loreSummary.trim()) {
      notify('Vui lòng nhập tên và mô tả tóm tắt cho mục Lore.', 'error');
      return;
    }
    try {
      await apiFetch(`/api/worlds/${world.id}/lores`, {
        method: 'POST',
        body: {
          category: loreCat,
          name: loreName,
          power_tier_name: lorePower,
          unlock_chapter: Number(loreUnlock) || 1,
          summary: loreSummary
        }
      });
      setLoreName('');
      setLorePower('');
      setLoreSummary('');
      await onRefreshWorld();
      notify('Đã ghi nhận mục mới vào Từ Điển Vạn Giới!');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const filteredLores = filterCat === 'all' ? lores : lores.filter((l) => l.category === filterCat);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: '1.4rem', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="var(--gold-primary)" /> Thang Cảnh Giới Tu Luyện ({tiers.length} bậc)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {tiers.map((t) => (
              <div
                key={t.id}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: 8,
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-line)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8
                }}
              >
                <div>
                  <div>
                    <strong style={{ color: 'var(--gold-primary)' }}>Bậc {t.rank_order} · </strong>
                    <strong>{t.name}</strong>{' '}
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>(Thọ {t.lifespan})</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 3 }}>{t.abilities}</div>
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={async () => {
                    await apiFetch(`/api/tiers/${t.id}`, { method: 'DELETE' });
                    onRefreshWorld();
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <form className="card" onSubmit={handleAddTier}>
            <h4 style={{ fontSize: '1.2rem', marginBottom: '0.65rem' }}>Thêm Bậc Cảnh Giới Mới</h4>
            <div className="grid-2" style={{ gap: '0.6rem', marginBottom: '0.6rem' }}>
              <input
                className="input"
                placeholder="Tên cảnh giới (VD: Phản Hư Cảnh)"
                value={tierName}
                onChange={(e) => setTierName(e.target.value)}
              />
              <input
                className="input"
                placeholder="Thọ nguyên (VD: 5.000 năm)"
                value={tierLifespan}
                onChange={(e) => setTierLifespan(e.target.value)}
              />
            </div>
            <input
              className="input"
              style={{ marginBottom: '0.65rem' }}
              placeholder="Đặc trưng thần thông & giới hạn quy tắc..."
              value={tierAbilities}
              onChange={(e) => setTierAbilities(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-gold">
              <Plus size={14} /> Thêm Vào Thang Tu Luyện
            </button>
          </form>

          <form className="card-ai" onSubmit={handleAddLore}>
            <h4 style={{ fontSize: '1.2rem', marginBottom: '0.65rem' }}>Thêm Thực Thể Vào Lorebook</h4>
            <div className="grid-2" style={{ gap: '0.6rem', marginBottom: '0.6rem' }}>
              <select className="select" value={loreCat} onChange={(e) => setLoreCat(e.target.value)}>
                {LORE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                className="input"
                placeholder="Tên nhân vật / pháp bảo / thiết luật..."
                value={loreName}
                onChange={(e) => setLoreName(e.target.value)}
              />
            </div>
            <div className="grid-2" style={{ gap: '0.6rem', marginBottom: '0.6rem' }}>
              <input
                className="input"
                placeholder="Cảnh giới / Phẩm cấp (VD: Kim Đan Sơ kỳ)"
                value={lorePower}
                onChange={(e) => setLorePower(e.target.value)}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.78rem', whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                  Mở Wiki ở Chương:
                </span>
                <input
                  type="number"
                  min={1}
                  className="input"
                  value={loreUnlock}
                  onChange={(e) => setLoreUnlock(e.target.value)}
                />
              </div>
            </div>
            <textarea
              className="textarea"
              style={{ minHeight: 68, marginBottom: '0.6rem' }}
              placeholder="Mô tả cốt lõi, ngoại hình trang phục/vũ khí (để đồng bộ vẽ Manhua chi tiết)..."
              value={loreSummary}
              onChange={(e) => setLoreSummary(e.target.value)}
            />
            <button type="submit" className="btn btn-gold btn-sm">
              <BookmarkPlus size={14} /> Lưu Vào Lorebook
            </button>
          </form>
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: '0.9rem' }}>
          <h3 style={{ fontSize: '1.45rem' }}>Từ Điển Lorebook ({filteredLores.length})</h3>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button className={`btn btn-sm ${filterCat === 'all' ? 'btn-gold' : ''}`} onClick={() => setFilterCat('all')}>
              Tất cả
            </button>
            {LORE_CATEGORIES.map((c) => (
              <button
                key={c.value}
                className={`btn btn-sm ${filterCat === c.value ? 'btn-gold' : ''}`}
                onClick={() => setFilterCat(c.value)}
              >
                {c.badge}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-3">
          {filteredLores.map((l) => (
            <div key={l.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-gold">{getLoreCategoryLabel(l.category)}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="badge" title="Chương mở khóa trên Wiki công khai">
                    <Lock size={11} /> Ch.{l.unlock_chapter}
                  </span>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '0.15rem' }}
                    onClick={async () => {
                      await apiFetch(`/api/lores/${l.id}`, { method: 'DELETE' });
                      onRefreshWorld();
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <h4 style={{ fontSize: '1.2rem' }}>{l.name}</h4>
              {l.power_tier_name && (
                <div style={{ fontSize: '0.8rem', color: 'var(--gold-primary)', fontWeight: 500 }}>{l.power_tier_name}</div>
              )}
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{l.summary}</p>
              {l.details && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-line)', paddingTop: 6 }}>
                  {l.details}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== 3. HIGH-DETAIL MANHUA STORYBOARD STUDIO ====================
export function ManhuaStoryboardTab({ world, chapters = [], panels = [], onRefreshWorld, notify }) {
  const [viewMode, setViewMode] = useState('director'); // 'director' | 'webtoon'
  const [sourceChapterId, setSourceChapterId] = useState(chapters[0]?.id || '');
  const [panelCount, setPanelCount] = useState(4);
  const [artPreset, setArtPreset] = useState('manhua-cel');
  const [converting, setConverting] = useState(false);
  const [renderingId, setRenderingId] = useState(null); // 'all' or panel.id
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const uploadTargetIdRef = useRef(null);
  const filePickerRef = useRef(null);

  async function handleAiConvert() {
    const ch = chapters.find((c) => c.id === sourceChapterId) || chapters[0];
    if (!ch) {
      notify('Hãy tạo ít nhất 1 chương tiểu thuyết trước khi chuyển đổi tự động.', 'error');
      return;
    }
    setConverting(true);
    try {
      await apiFetch('/api/ai/storyboard/convert', {
        method: 'POST',
        body: {
          worldId: world.id,
          chapterId: ch.id,
          chapterTitle: ch.title,
          content: ch.content,
          panelCount,
          autoSave: true
        }
      });
      await onRefreshWorld();
      notify(`AI đã dựng ${panelCount} khung tranh Manhua từ "${ch.title}"!`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setConverting(false);
    }
  }

  async function handleRenderPanelArtwork(panelId = null) {
    setRenderingId(panelId || 'all');
    try {
      const res = await apiFetch('/api/ai/panels/render-image', {
        method: 'POST',
        body: {
          worldId: world.id,
          panelId,
          artPreset
        }
      });
      await onRefreshWorld();
      const count = res.panels?.length || 1;
      notify(
        panelId
          ? 'Đã vẽ xong ảnh Manhua chi tiết cao cho khung tranh!'
          : `Đã vẽ xong trọn bộ ${count} khung tranh Manhua chi tiết cao!`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setRenderingId(null);
    }
  }

  function triggerUploadForPanel(panelId) {
    uploadTargetIdRef.current = panelId;
    filePickerRef.current?.click();
  }

  function handlePanelFileSelected(e) {
    const file = e.target.files?.[0];
    const targetId = uploadTargetIdRef.current;
    if (!file || !targetId) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const up = await apiFetch('/api/upload-image', {
          method: 'POST',
          body: { dataUrl: reader.result, prefix: 'panel' }
        });
        await apiFetch(`/api/panels/${targetId}`, {
          method: 'PUT',
          body: { image_url: up.url }
        });
        await onRefreshWorld();
        notify('Đã cập nhật ảnh riêng cho khung tranh!');
      } catch (err) {
        notify(err.message, 'error');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  async function handleAddBlankPanel() {
    try {
      await apiFetch(`/api/worlds/${world.id}/panels`, {
        method: 'POST',
        body: {
          chapter_id: sourceChapterId || null,
          layout_type: 'wide',
          camera_angle: 'Góc thấp ngưỡng vọng (Heroic Low Angle)',
          scene_description: 'Kiếm khí bùng nổ giữa màn sương đêm, tà áo phần phật ngược gió, trận pháp thái cổ rực sáng.',
          dialogue: '"Một kiếm này, trảm đứt ân oán!"',
          sfx: 'KENG——!!',
          mood_palette: 'ink-gold',
          image_prompt: 'Masterpiece oriental xuanhuan manhua panel, golden sword qi piercing night mist'
        }
      });
      await onRefreshWorld();
      notify('Đã thêm khung tranh mới!');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function startEdit(panel) {
    setEditingId(panel.id);
    setEditForm({ ...panel });
  }

  async function saveEdit() {
    if (!editingId) return;
    try {
      await apiFetch(`/api/panels/${editingId}`, {
        method: 'PUT',
        body: editForm
      });
      setEditingId(null);
      await onRefreshWorld();
      notify('Đã cập nhật kịch bản khung tranh Manhua!');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
      <input
        ref={filePickerRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handlePanelFileSelected}
      />

      {/* Top Toolbar */}
      <div className="card-ai" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Nguồn chương:</span>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 200, padding: '0.4rem 0.65rem', fontSize: '0.84rem' }}
              value={sourceChapterId}
              onChange={(e) => setSourceChapterId(e.target.value)}
            >
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  Chương {c.chapter_number}: {c.title}
                </option>
              ))}
            </select>
            <select
              className="select"
              style={{ width: 'auto', padding: '0.4rem 0.65rem', fontSize: '0.84rem' }}
              value={panelCount}
              onChange={(e) => setPanelCount(Number(e.target.value))}
            >
              {[3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} khung tranh
                </option>
              ))}
            </select>
            <button className="btn btn-gold btn-sm" onClick={handleAiConvert} disabled={converting}>
              {converting ? <Loader2 size={14} /> : <Sparkles size={14} />}
              {converting ? 'Đang tách khung...' : '1. AI Tách Phân Cảnh'}
            </button>
            <button className="btn btn-sm" onClick={handleAddBlankPanel}>
              <Plus size={14} /> Thêm Khung
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              className={`btn btn-sm ${viewMode === 'director' ? 'btn-gold' : ''}`}
              onClick={() => setViewMode('director')}
            >
              <Edit3 size={14} /> Bàn Đạo Diễn ({panels.length})
            </button>
            <button
              className={`btn btn-sm ${viewMode === 'webtoon' ? 'btn-gold' : ''}`}
              onClick={() => setViewMode('webtoon')}
            >
              <Eye size={14} /> Xem Cuộn Webtoon
            </button>
          </div>
        </div>

        {/* Row 2: High-Detail Art Style & Batch Render */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.83rem', color: 'var(--gold-primary)', fontWeight: 600 }}>
              <Palette size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Nét vẽ chi tiết Manhua:
            </span>
            <select
              className="select"
              style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.83rem' }}
              value={artPreset}
              onChange={(e) => setArtPreset(e.target.value)}
            >
              <option value="manhua-cel">Manhua Màu Chi Tiết Cao (Webtoon 8K)</option>
              <option value="ink-wash-gold">Thủy Mặc Kim Sắc Cổ Phong</option>
              <option value="cinematic-cg">Tiên Hiệp 3D CG Điện Ảnh</option>
              <option value="dark-crimson">Ám Hắc Huyết Chiến Sắc Nét</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-ai btn-sm"
            disabled={renderingId !== null || panels.length === 0}
            onClick={() => handleRenderPanelArtwork(null)}
          >
            {renderingId === 'all' ? <Loader2 size={14} /> : <Palette size={14} />}
            {renderingId === 'all'
              ? 'Đang vẽ chi tiết từng khung (vui lòng đợi 10-20s)...'
              : `2. AI Vẽ Ảnh Chi Tiết Toàn Bộ (${panels.length} khung)`}
          </button>
        </div>
      </div>

      {viewMode === 'webtoon' ? (
        <div className="manhua-strip">
          {panels.map((p, idx) => (
            <ManhuaPanelCard key={p.id} panel={p} index={idx} />
          ))}
        </div>
      ) : (
        <div className="grid-2">
          {panels.map((p, idx) => (
            <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <ManhuaPanelCard panel={editingId === p.id ? editForm : p} index={idx} compact />

              {editingId === p.id ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <div className="grid-2" style={{ gap: '0.5rem' }}>
                    <select
                      className="select"
                      value={editForm.layout_type}
                      onChange={(e) => setEditForm({ ...editForm, layout_type: e.target.value })}
                    >
                      <option value="wide">Ngang điện ảnh (Wide)</option>
                      <option value="closeup">Đặc tả (Close-up)</option>
                      <option value="tall">Dọc cuộn Webtoon (Tall)</option>
                      <option value="splash">Đại cảnh toàn trang (Splash)</option>
                    </select>
                    <select
                      className="select"
                      value={editForm.mood_palette}
                      onChange={(e) => setEditForm({ ...editForm, mood_palette: e.target.value })}
                    >
                      <option value="ink-gold">Mực Đêm Kim Sắc</option>
                      <option value="crimson-tribulation">Huyết Hỏa Sát Phạt</option>
                      <option value="abyss-purple">Tử Lôi Thiên Kiếp</option>
                      <option value="frost-azure">Hàn Sương Kiếm Ý</option>
                      <option value="jade-immortal">Thanh Ngọc Tiên Đạo</option>
                    </select>
                  </div>
                  <input
                    className="input"
                    placeholder="Góc máy..."
                    value={editForm.camera_angle || ''}
                    onChange={(e) => setEditForm({ ...editForm, camera_angle: e.target.value })}
                  />
                  <textarea
                    className="textarea"
                    style={{ minHeight: 62 }}
                    placeholder="Mô tả chi tiết trang phục, kiếm khí, bối cảnh để AI vẽ chuẩn..."
                    value={editForm.scene_description || ''}
                    onChange={(e) => setEditForm({ ...editForm, scene_description: e.target.value })}
                  />
                  <div className="grid-2" style={{ gap: '0.5rem' }}>
                    <input
                      className="input"
                      placeholder="Lời thoại bóng thoại..."
                      value={editForm.dialogue || ''}
                      onChange={(e) => setEditForm({ ...editForm, dialogue: e.target.value })}
                    />
                    <input
                      className="input"
                      placeholder="Hiệu ứng âm thanh SFX..."
                      value={editForm.sfx || ''}
                      onChange={(e) => setEditForm({ ...editForm, sfx: e.target.value })}
                    />
                  </div>
                  <input
                    className="input"
                    placeholder="URL ảnh minh họa riêng (hoặc dùng nút Vẽ Ảnh Chi Tiết)"
                    value={editForm.image_url || ''}
                    onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })}
                  />
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button className="btn btn-gold btn-sm" onClick={saveEdit}>
                      Lưu Khung
                    </button>
                    <button className="btn btn-sm" onClick={() => setEditingId(null)}>
                      Hủy
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-ai btn-sm"
                      disabled={renderingId !== null}
                      onClick={() => handleRenderPanelArtwork(p.id)}
                    >
                      {renderingId === p.id ? <Loader2 size={13} /> : <Palette size={13} />}
                      {renderingId === p.id ? 'Đang vẽ...' : 'Vẽ Ảnh Chi Tiết'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => triggerUploadForPanel(p.id)}
                      title="Tải ảnh từ máy tính"
                    >
                      <Upload size={13} /> Tải Ảnh
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(p.image_prompt || '');
                        notify('Đã sao chép Prompt vẽ ảnh chi tiết!');
                      }}
                      title="Copy Prompt vẽ ảnh"
                    >
                      <Copy size={13} />
                    </button>
                    <button className="btn btn-sm" onClick={() => startEdit(p)}>
                      <Edit3 size={13} /> Sửa
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={async () => {
                        await apiFetch(`/api/panels/${p.id}`, { method: 'DELETE' });
                        onRefreshWorld();
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
