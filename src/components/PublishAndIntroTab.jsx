import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Globe,
  Lock,
  Download,
  FileText,
  BookMarked,
  Upload,
  Palette,
  Save,
  ExternalLink,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { BookCoverArtwork } from './ManhuaPanelArt';
import { AudioNarratorBar } from './AudioNarratorBar';

export function PublishAndIntroTab({
  world,
  chapters = [],
  tiers = [],
  authorName = '',
  onRefreshWorld,
  onOpenPublicPreview,
  notify
}) {
  const [title, setTitle] = useState(world?.title || '');
  const [subtitle, setSubtitle] = useState(world?.subtitle || '');
  const [subgenre, setSubgenre] = useState(world?.subgenre || 'Đông Phương Huyền Huyễn');
  const [status, setStatus] = useState(world?.status || 'Đang ra');
  const [isPublic, setIsPublic] = useState(Boolean(world?.is_public));
  const [tags, setTags] = useState(world?.tags || '');
  const [protagonistHook, setProtagonistHook] = useState(world?.protagonist_hook || '');
  const [introBlurb, setIntroBlurb] = useState(world?.intro_blurb || '');
  const [synopsis, setSynopsis] = useState(world?.synopsis || '');
  const [authorNote, setAuthorNote] = useState(world?.author_note || '');
  const [coverUrl, setCoverUrl] = useState(world?.cover_url || '');

  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [coverLoading, setCoverLoading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!world) return;
    setTitle(world.title || '');
    setSubtitle(world.subtitle || '');
    setSubgenre(world.subgenre || 'Đông Phương Huyền Huyễn');
    setStatus(world.status || 'Đang ra');
    setIsPublic(Boolean(world.is_public));
    setTags(world.tags || '');
    setProtagonistHook(world.protagonist_hook || '');
    setIntroBlurb(world.intro_blurb || '');
    setSynopsis(world.synopsis || '');
    setAuthorNote(world.author_note || '');
    setCoverUrl(world.cover_url || '');
  }, [world?.id, world?.updated_at]);

  const totalWords = chapters.reduce((acc, c) => acc + (c.word_count || 0), 0);
  const publishedChapters = chapters.filter((c) => c.is_published).length;

  async function handleSaveMetadata(e) {
    e?.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/worlds/${world.id}`, {
        method: 'PUT',
        body: {
          title,
          subtitle,
          subgenre,
          status,
          is_public: isPublic,
          tags,
          protagonist_hook: protagonistHook,
          intro_blurb: introBlurb,
          synopsis,
          author_note: authorNote,
          cover_url: coverUrl
        }
      });
      await onRefreshWorld?.();
      notify('Đã lưu Trang Giới Thiệu Bộ Truyện thành công!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishAction(publishState) {
    setSaving(true);
    try {
      // Save latest intro edits first
      await apiFetch(`/api/worlds/${world.id}`, {
        method: 'PUT',
        body: {
          title,
          subtitle,
          subgenre,
          status,
          tags,
          protagonist_hook: protagonistHook,
          intro_blurb: introBlurb,
          synopsis,
          author_note: authorNote,
          cover_url: coverUrl
        }
      });

      const res = await apiFetch(`/api/worlds/${world.id}/publish`, {
        method: 'POST',
        body: {
          publish: publishState,
          status,
          publishAllChapters: true
        }
      });
      setIsPublic(Boolean(res.world.is_public));
      if (res.world.cover_url) setCoverUrl(res.world.cover_url);
      await onRefreshWorld?.();
      notify(
        publishState
          ? `🎉 Đã xuất bản "${title}" lên Kệ Truyện Công Khai (${chapters.length} chương)!`
          : 'Đã chuyển bộ truyện về chế độ Bản Thảo Riêng Tư.'
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleAiGenerateIntro() {
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/ai/worlds/generate-intro', {
        method: 'POST',
        body: { worldId: world.id }
      });
      if (res.subtitle) setSubtitle(res.subtitle);
      if (res.introBlurb) setIntroBlurb(res.introBlurb);
      if (res.protagonistHook) setProtagonistHook(res.protagonistHook);
      if (res.suggestedTags) setTags(res.suggestedTags);
      if (res.authorNote) setAuthorNote(res.authorNote);
      notify('AI đã biên soạn Văn Án Giới Thiệu Bộ Truyện đầy khí phách!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleAiGenerateCover() {
    setCoverLoading(true);
    try {
      const res = await apiFetch('/api/ai/worlds/generate-cover', {
        method: 'POST',
        body: { worldId: world.id, artPreset: 'manhua-cel' }
      });
      setCoverUrl(res.coverUrl);
      await onRefreshWorld?.();
      notify('Đã tạo Ảnh Bìa Tiểu Thuyết mới!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setCoverLoading(false);
    }
  }

  function handleCoverFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/api/upload-image', {
          method: 'POST',
          body: { dataUrl: reader.result, prefix: 'cover' }
        });
        setCoverUrl(res.url);
        notify('Đã tải ảnh bìa từ máy lên! Hãy bấm Lưu hoặc Xuất bản.');
      } catch (err) {
        notify(err.message, 'error');
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '320px minmax(0, 1fr)', gap: '1.35rem', alignItems: 'start' }}>
      {/* Left Column: Cover Art + Publishing Center + Ebook Export */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
          <BookCoverArtwork
            world={{ ...world, title, subgenre, cover_url: coverUrl }}
            authorName={authorName}
            width={210}
          />

          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
            <button
              type="button"
              className="btn btn-ai btn-sm"
              onClick={handleAiGenerateCover}
              disabled={coverLoading}
            >
              {coverLoading ? <Loader2 size={13} /> : <Palette size={13} />}
              {coverLoading ? 'Đang vẽ bìa...' : 'AI Thiết Kế Bìa'}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} /> Tải Bìa Lên
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleCoverFileUpload}
            />
          </div>

          <div style={{ width: '100%', fontSize: '0.82rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-line)', paddingTop: '0.7rem' }}>
            <div>• Đã xuất bản: <strong>{publishedChapters} / {chapters.length} chương</strong></div>
            <div>• Tổng dung lượng: <strong>{totalWords.toLocaleString('vi-VN')} chữ</strong></div>
            <div>• Thang tu luyện: <strong>{tiers.length} đại cảnh giới</strong></div>
          </div>
        </div>

        {/* Publish to Shelf Card */}
        <div className="card-ai" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ fontSize: '1.2rem' }}>Xuất Bản Tiểu Thuyết</h4>
            <span className={`badge ${isPublic ? 'badge-pass' : 'badge-warn'}`}>
              {isPublic ? (
                <>
                  <Globe size={12} /> Đang công khai
                </>
              ) : (
                <>
                  <Lock size={12} /> Bản nháp kín
                </>
              )}
            </span>
          </div>

          <div>
            <label className="field-label">Tiến độ bộ truyện</label>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="Đang ra">Đang ra (Serial liên tục)</option>
              <option value="Hoàn thành">Hoàn thành (Trọn bộ)</option>
              <option value="Tạm ngưng">Tạm ngưng</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-gold"
            onClick={() => handlePublishAction(true)}
            disabled={saving}
            style={{ width: '100%' }}
          >
            <CheckCircle2 size={16} /> Xuất Bản Lên Kệ Truyện Ngay
          </button>

          {isPublic && (
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ flex: 1 }}
                onClick={() => onOpenPublicPreview?.(world.slug)}
              >
                <ExternalLink size={13} /> Xem Trang Độc Giả
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => handlePublishAction(false)}
              >
                Ẩn khỏi kệ
              </button>
            </div>
          )}
        </div>

        {/* Download / Export Ebook Volume Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <h4 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <BookMarked size={16} color="var(--gold-primary)" /> Đóng Quyển &amp; Tải Sách Về Máy
          </h4>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Xuất trọn bộ Bìa + Văn Án Giới Thiệu + Thang Cảnh Giới + toàn bộ Chương:
          </p>

          <a
            className="btn btn-gold btn-sm"
            href={`/api/worlds/${world.id}/export?format=html`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={13} /> Mở Bản Sách Điện Tử (In / Lưu PDF)
          </a>

          <div className="grid-2" style={{ gap: '0.45rem' }}>
            <a className="btn btn-sm" href={`/api/worlds/${world.id}/export?format=doc`}>
              <Download size={13} /> File Word (.DOC)
            </a>
            <a className="btn btn-sm" href={`/api/worlds/${world.id}/export?format=html&download=1`}>
              <Download size={13} /> Ebook (.HTML)
            </a>
            <a className="btn btn-sm" href={`/api/worlds/${world.id}/export?format=md`}>
              <FileText size={13} /> Markdown (.MD)
            </a>
            <a className="btn btn-sm" href={`/api/worlds/${world.id}/export?format=txt`}>
              <FileText size={13} /> Văn bản (.TXT)
            </a>
          </div>
        </div>
      </div>

      {/* Right Column: Book Introduction / Blurb Editor */}
      <form className="card" onSubmit={handleSaveMetadata} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ fontSize: '1.55rem' }}>Giới Thiệu Về Bộ Truyện (Văn Án &amp; Thông Tin Đầu Sách)</h3>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Hiển thị nổi bật tại Trang Giới Thiệu Truyện khi độc giả mở tác phẩm của bạn
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ai btn-sm"
              onClick={handleAiGenerateIntro}
              disabled={aiLoading}
            >
              {aiLoading ? <Loader2 size={14} /> : <Sparkles size={14} />}
              {aiLoading ? 'Đang soạn văn án...' : 'AI Soạn Văn Án Cuốn Hút'}
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={saving}>
              <Save size={14} /> Lưu Giới Thiệu
            </button>
          </div>
        </div>

        <div className="grid-2">
          <div>
            <label className="field-label">Tên Bộ Truyện</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label className="field-label">Phân Nhánh Huyền Huyễn</label>
            <select className="select" value={subgenre} onChange={(e) => setSubgenre(e.target.value)}>
              <option>Đông Phương Huyền Huyễn</option>
              <option>Tiên Hiệp Cổ Điển</option>
              <option>Ám Hắc Tu Chân</option>
              <option>Họa Đạo · Trận Đạo Kỳ Nhân</option>
              <option>Hồng Hoang Thần Thoại</option>
              <option>Cao Võ Tinh Tế</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div>
            <label className="field-label">Câu Khẩu Hiệu Đầu Sách (Tagline)</label>
            <input
              className="input"
              placeholder="VD: Vạn cổ tàn kiếm, nhất niệm trảm thiên môn"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Nhãn Thể Loại / Tags (phân cách bằng dấu phẩy)</label>
            <input
              className="input"
              placeholder="Kiếm Đạo, Phàm Nhân Lưu, Sát Phạt Quyết Đoán, Manhua..."
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="field-label">Điểm Nhấn Nhân Vật Chính &amp; Bàn Tay Vàng</label>
          <input
            className="input"
            placeholder="VD: Lục Trầm (Ẩn nhẫn cực sâu, trọng ân oán) × Vẫn Thiết Cổ Kiếm (Thôn phệ kiếm sát vạn năm)"
            value={protagonistHook}
            onChange={(e) => setProtagonistHook(e.target.value)}
          />
        </div>

        <div>
          <label className="field-label">Bài Văn Án Giới Thiệu Bộ Truyện (Đầy đủ, giàu cảm xúc)</label>
          <textarea
            className="textarea prose-serif"
            style={{ minHeight: 220, fontSize: '1.02rem', lineHeight: 1.8 }}
            placeholder="Viết lời giới thiệu lôi cuốn hoặc bấm nút 'AI Soạn Văn Án Cuốn Hút' ở góc trên..."
            value={introBlurb}
            onChange={(e) => setIntroBlurb(e.target.value)}
          />
        </div>

        {/* Audio Preview right inside Book Introduction */}
        {introBlurb.trim() && (
          <AudioNarratorBar
            title={`Giới thiệu bộ truyện ${title}`}
            text={introBlurb}
          />
        )}

        <div className="grid-2">
          <div>
            <label className="field-label">Tóm tắt ngắn ngoài Kệ Truyện (2-3 câu)</label>
            <textarea
              className="textarea"
              style={{ minHeight: 80, fontSize: '0.88rem' }}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Lời Nhắn Tác Giả / Lịch Ra Chương</label>
            <textarea
              className="textarea"
              style={{ minHeight: 80, fontSize: '0.88rem' }}
              placeholder="VD: Ra đều 2 chương/ngày lúc 20h, có bản Manhua cuối mỗi quyển..."
              value={authorNote}
              onChange={(e) => setAuthorNote(e.target.value)}
            />
          </div>
        </div>
      </form>
    </div>
  );
}
