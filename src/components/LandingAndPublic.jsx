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
  Layers,
  Volume2,
  BookMarked,
  Download,
  Info
} from 'lucide-react';
import { apiFetch, getLoreCategoryLabel } from '../lib/api';
import { ScrollHeroArtwork, ManhuaPanelCard, BookCoverArtwork } from './ManhuaPanelArt';
import { AudioNarratorBar } from './AudioNarratorBar';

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
          HUYỀN GIỚI · XƯỞNG SÁNG TÁC &amp; XUẤT BẢN VẠN GIỚI
        </div>
        <p
          className="serif-heading"
          style={{ fontStyle: 'italic', color: 'var(--text-secondary)', fontSize: '1.18rem', marginBottom: '0.75rem' }}
        >
          “Khắc họa vạn giới. Giữ trọn đạo tâm.”
        </p>
        <h1 style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.2rem)', lineHeight: 1.15, marginBottom: '1rem' }}>
          Sáng tác, Xuất bản Tiểu thuyết Huyền Huyễn, Nghe kể chuyện &amp; Vẽ Manhua chi tiết cao.
        </h1>
        <p style={{ maxWidth: 680, margin: '0 auto 1.75rem', color: 'var(--text-secondary)', fontSize: '1.01rem' }}>
          Nền tảng Fullstack lấy cảm hứng từ <strong>Loreveil</strong>: Xưởng Ý Tưởng AI 2 chiều, Thang Cảnh Giới bắt lỗi
          mâu thuẫn, Xuất bản Sách điện tử, <strong>Giọng đọc kể chuyện nhanh/chậm</strong> và{' '}
          <strong>Xưởng vẽ Manhua chi tiết cao</strong>.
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
            <BookOpen size={16} /> Xem Kệ Tiểu Thuyết Đã Xuất Bản
          </a>
        </div>
      </section>

      {/* Book-style Table of Contents */}
      <section className="card" style={{ marginBottom: '2.6rem' }}>
        <div className="lore-section-head" style={{ marginBottom: '0.9rem' }}>
          <span className="lore-eyebrow">Mục lục tính năng</span>
          <h2 style={{ fontSize: '1.55rem' }}>Sáu trụ cột của Huyền Giới</h2>
          <div className="lore-rule" />
        </div>
        <div className="grid-2" style={{ gap: '0.7rem' }}>
          {[
            ['Chương Một', 'Xưởng Ý Tưởng 2 Chiều (AI ↔ Tác giả)', '#tru-cot-1'],
            ['Chương Hai', 'Vẽ Manhua Chi Tiết Cao & Phóng To 8K', '#tru-cot-2'],
            ['Chương Ba', 'Giọng Đọc Tiểu Thuyết Kể Chuyện (Nhanh / Chậm)', '#tru-cot-2'],
            ['Chương Bốn', 'Giới Thiệu Bộ Truyện & Xuất Bản Ebook / PDF / Word', '#ke-truyen']
          ].map(([ch, label, href], idx) => (
            <a
              key={idx}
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
      <section id="tru-cot-1" style={{ marginBottom: '2.6rem' }}>
        <div className="grid-2">
          <div className="card-ai">
            <div className="badge badge-gold" style={{ marginBottom: '0.55rem' }}>
              <Compass size={13} /> AI ↔ Tác giả 2 chiều
            </div>
            <h3 style={{ fontSize: '1.28rem', marginBottom: '0.4rem' }}>Tung Cơ Duyên &amp; Triển Khai Ý Tưởng Thô</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              AI chủ động gieo hạt giống Huyền Huyễn mới hoặc nhận ý tưởng của bạn để trả về Đề cương 4 hồi, Kiểm tra vi
              phạm Thiết Luật, Chương mẫu và Storyboard Manhua.
            </p>
          </div>
          <div className="card-ai" id="tru-cot-2">
            <div className="badge badge-gold" style={{ marginBottom: '0.55rem' }}>
              <Volume2 size={13} /> Kể Chuyện Audio &amp; Xuất Bản Sách
            </div>
            <h3 style={{ fontSize: '1.28rem', marginBottom: '0.4rem' }}>Nghe Truyện Tùy Chỉnh Tốc Độ &amp; Đóng Quyển</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              Tích hợp giọng kể chuyện tiếng Việt điều chỉnh nhanh/chậm (`0.5x–2.2x`), đánh dấu từng đoạn đang đọc, kèm
              Trang Giới Thiệu Văn Án và xuất bản Ebook `.HTML`/PDF, `.DOC`, `.MD`, `.TXT`.
            </p>
          </div>
        </div>
      </section>

      {/* Public Shelf (Open on the shelf) */}
      <section id="ke-truyen">
        <div className="lore-section-head">
          <span className="lore-eyebrow">Kệ tiểu thuyết đã xuất bản</span>
          <h2 style={{ fontSize: '1.95rem' }}>Tác phẩm đang mở trên Huyền Giới</h2>
          <div className="lore-rule" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {shelf.map((w) => {
            const tagList = (w.tags || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 5);

            return (
              <div
                key={w.id}
                className="card"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '135px minmax(0, 1fr)',
                  gap: '1.25rem',
                  alignItems: 'start'
                }}
              >
                <div onClick={() => onOpenPublicWorld(w.slug, 'intro')} style={{ cursor: 'pointer' }}>
                  <BookCoverArtwork world={w} authorName={w.author_name} width="100%" />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                    <div>
                      <span className="lore-eyebrow" style={{ fontSize: '0.9rem' }}>
                        {w.subgenre} · Tác giả: {w.author_name}
                      </span>
                      <h3
                        style={{ fontSize: '1.6rem', cursor: 'pointer' }}
                        onClick={() => onOpenPublicWorld(w.slug, 'intro')}
                      >
                        {w.title}
                      </h3>
                      {w.subtitle && (
                        <div style={{ color: 'var(--gold-primary)', fontStyle: 'italic', fontSize: '0.9rem' }}>
                          “{w.subtitle}”
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span className="badge badge-pass">{w.status || 'Đang ra'}</span>
                      <span className="badge badge-gold">{w.chapter_count} chương</span>
                      <span className="badge">{(w.total_words || 0).toLocaleString('vi-VN')} chữ</span>
                      <span className="badge">{w.panel_count} khung Manhua</span>
                    </div>
                  </div>

                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.91rem' }}>
                    {w.synopsis}
                  </p>

                  {tagList.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {tagList.map((tg, i) => (
                        <span key={i} className="badge" style={{ fontSize: '0.72rem' }}>
                          #{tg}
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.55rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                    <button className="btn btn-gold btn-sm" onClick={() => onOpenPublicWorld(w.slug, 'intro')}>
                      <Info size={14} /> Giới Thiệu Bộ Truyện
                    </button>
                    <button className="btn btn-sm" onClick={() => onOpenPublicWorld(w.slug, 'read')}>
                      <Volume2 size={14} /> Đọc &amp; Nghe Kể Chuyện
                    </button>
                    <button className="btn btn-sm" onClick={() => onOpenPublicWorld(w.slug, 'manhua')}>
                      <Film size={14} /> Xem Manhua Chi Tiết
                    </button>
                    <button className="btn btn-sm" onClick={() => onOpenPublicWorld(w.slug, 'wiki')}>
                      <ShieldCheck size={14} /> Lore Wiki
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function PublicWorldReader({ slug, initialTab = 'intro', onBack }) {
  const [tab, setTab] = useState(initialTab);
  const [worldData, setWorldData] = useState(null);
  const [uptoChapter, setUptoChapter] = useState(2);
  const [activeChapterNum, setActiveChapterNum] = useState(1);
  const [chapterPayload, setChapterPayload] = useState(null);
  const [readerSurface, setReaderSurface] = useState('ink');
  const [fontSize, setFontSize] = useState(19);

  // Narrator paragraph highlight & auto-next chapter
  const [speakingParaIdx, setSpeakingParaIdx] = useState(-1);
  const [jumpParaTrigger, setJumpParaTrigger] = useState(null);
  const [autoNextChapter, setAutoNextChapter] = useState(true);

  useEffect(() => {
    setTab(initialTab || 'intro');
  }, [initialTab, slug]);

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
      .then((d) => {
        setChapterPayload(d);
        setSpeakingParaIdx(-1);
        setJumpParaTrigger(null);
      })
      .catch(() => {});
  }, [slug, activeChapterNum]);

  if (!worldData) {
    return (
      <div className="container-narrow">
        <p style={{ color: 'var(--text-secondary)' }}>Đang mở trang sách...</p>
      </div>
    );
  }

  const { world, chapters, tiers, lores, panels } = worldData;
  const totalWords = chapters.reduce((s, c) => s + (c.word_count || 0), 0);
  const tagList = (world.tags || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const fullIntro = world.intro_blurb || world.synopsis || '';

  function openChapterAndRead(chNum) {
    setActiveChapterNum(chNum);
    setUptoChapter((prev) => Math.max(prev, chNum));
    setTab('read');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAudioFinishedChapter() {
    if (!autoNextChapter || !chapters.length) return;
    const idx = chapters.findIndex((c) => c.chapter_number === activeChapterNum);
    if (idx >= 0 && idx + 1 < chapters.length) {
      openChapterAndRead(chapters[idx + 1].chapter_number);
    }
  }

  return (
    <div className="container-narrow">
      <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '1rem' }}>
        <ArrowLeft size={15} /> Quay lại Kệ Truyện
      </button>

      {/* Top Navigation Tabs */}
      <div className="studio-tabs">
        <button className={`studio-tab ${tab === 'intro' ? 'active' : ''}`} onClick={() => setTab('intro')}>
          <BookMarked size={16} /> Giới Thiệu Bộ Truyện
        </button>
        <button className={`studio-tab ${tab === 'read' ? 'active' : ''}`} onClick={() => setTab('read')}>
          <Volume2 size={16} /> Đọc &amp; Nghe Kể Chuyện ({chapters.length} chương)
        </button>
        <button className={`studio-tab ${tab === 'manhua' ? 'active' : ''}`} onClick={() => setTab('manhua')}>
          <Film size={16} /> Truyện Tranh Manhua ({panels.length} khung)
        </button>
        <button className={`studio-tab ${tab === 'wiki' ? 'active' : ''}`} onClick={() => setTab('wiki')}>
          <ShieldCheck size={16} /> Lore Wiki Chống Spoil ({lores.length})
        </button>
      </div>

      {/* ==================== TAB 1: BOOK INTRODUCTION SHOWCASE ==================== */}
      {tab === 'intro' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Hero Book Card */}
          <div
            className="card"
            style={{
              display: 'grid',
              gridTemplateColumns: '220px minmax(0, 1fr)',
              gap: '1.6rem',
              alignItems: 'start'
            }}
          >
            <BookCoverArtwork world={world} authorName={world.author_name} width="100%" />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span className="badge badge-pass">{world.status || 'Đang ra'}</span>
                <span className="badge badge-gold">{world.subgenre}</span>
                <span className="badge">{chapters.length} chương</span>
                <span className="badge">{totalWords.toLocaleString('vi-VN')} chữ</span>
                <span className="badge">{panels.length} khung Manhua</span>
              </div>

              <h1 style={{ fontSize: '2.35rem', lineHeight: 1.15 }}>{world.title}</h1>
              {world.subtitle && (
                <div className="serif-heading" style={{ fontSize: '1.18rem', fontStyle: 'italic', color: 'var(--gold-primary)' }}>
                  “{world.subtitle}”
                </div>
              )}

              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Tác giả: <strong style={{ color: 'var(--text-primary)' }}>{world.author_name}</strong>
              </div>

              {world.protagonist_hook && (
                <div
                  style={{
                    padding: '0.65rem 0.85rem',
                    borderRadius: 8,
                    background: 'var(--bg-ai-card)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.86rem'
                  }}
                >
                  <strong style={{ color: 'var(--gold-primary)' }}>Nhân vật &amp; Cơ duyên: </strong>
                  {world.protagonist_hook}
                </div>
              )}

              {tagList.length > 0 && (
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {tagList.map((tg, i) => (
                    <span key={i} className="badge">
                      #{tg}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                {chapters.length > 0 && (
                  <button className="btn btn-gold" onClick={() => openChapterAndRead(chapters[0].chapter_number)}>
                    <BookOpen size={16} /> Đọc Từ Chương 1
                  </button>
                )}
                <button className="btn btn-ai" onClick={() => setTab('manhua')}>
                  <Film size={16} /> Xem Bản Manhua
                </button>
                <a
                  className="btn"
                  href={`/api/worlds/${world.id}/export?format=html`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download size={15} /> Tải Ebook / PDF
                </a>
              </div>
            </div>
          </div>

          {/* Full Blurb / Văn Án + Audio Narrator for Intro */}
          <div className="card">
            <div className="lore-section-head" style={{ marginBottom: '0.9rem' }}>
              <span className="lore-eyebrow">Lời tựa &amp; Văn án</span>
              <h2 style={{ fontSize: '1.65rem' }}>Giới Thiệu Bộ Truyện</h2>
              <div className="lore-rule" />
            </div>

            <AudioNarratorBar
              title={`Giới thiệu bộ truyện ${world.title}, tác giả ${world.author_name}`}
              text={fullIntro}
            />

            <div
              className="prose-serif"
              style={{
                fontSize: '1.06rem',
                lineHeight: 1.9,
                whiteSpace: 'pre-line',
                padding: '0.4rem 0.2rem'
              }}
            >
              {fullIntro}
            </div>

            {world.author_note && (
              <div
                style={{
                  marginTop: '1.2rem',
                  paddingTop: '0.9rem',
                  borderTop: '1px solid var(--border-line)',
                  fontSize: '0.88rem',
                  color: 'var(--text-secondary)'
                }}
              >
                <strong style={{ color: 'var(--gold-primary)' }}>Lời nhắn tác giả: </strong>
                {world.author_note}
              </div>
            )}
          </div>

          {/* Table of Contents */}
          <div className="card">
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.85rem' }}>
              Mục Lục Chương Đã Xuất Bản ({chapters.length})
            </h3>
            <div className="grid-2" style={{ gap: '0.6rem' }}>
              {chapters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openChapterAndRead(c.chapter_number)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    textAlign: 'left',
                    padding: '0.7rem 0.9rem',
                    borderRadius: 8,
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-line)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--gold-primary)', fontWeight: 600 }}>
                      Chương {c.chapter_number} · {c.word_count} chữ
                    </div>
                    <div style={{ fontWeight: 500 }}>{c.title}</div>
                  </div>
                  <ChevronRight size={16} color="var(--text-muted)" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: CHAPTER READER + AUDIOBOOK NARRATOR ==================== */}
      {tab === 'read' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.9rem',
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
              <button className="btn btn-sm" onClick={() => setFontSize((s) => Math.min(26, s + 1))}>
                A+
              </button>
            </div>
          </div>

          {chapterPayload?.chapter ? (
            <>
              {/* Audiobook TTS Narrator Bar with Speed & Pitch Controls */}
              <AudioNarratorBar
                title={`Chương ${chapterPayload.chapter.chapter_number}: ${chapterPayload.chapter.title}`}
                text={chapterPayload.chapter.content}
                onParagraphChange={(pIdx) => setSpeakingParaIdx(pIdx)}
                onFinishedChapter={handleAudioFinishedChapter}
                autoNextEnabled={autoNextChapter}
                onToggleAutoNext={setAutoNextChapter}
                jumpToParagraph={jumpParaTrigger}
              />

              <article
                className={`prose-serif reader-surface-${readerSurface}`}
                style={{
                  padding: 'clamp(1.5rem, 4vw, 3rem)',
                  borderRadius: 12,
                  fontSize: `${fontSize}px`,
                  lineHeight: 1.88
                }}
              >
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                  <div style={{ fontSize: '0.85rem', opacity: 0.7, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                    {world.title} · Chương {chapterPayload.chapter.chapter_number} · {chapterPayload.chapter.word_count} chữ
                  </div>
                  <h2 style={{ fontSize: '1.95rem', marginTop: '0.3rem' }}>{chapterPayload.chapter.title}</h2>
                </div>

                {chapterPayload.chapter.content
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((para, i) => {
                    const isSpeakingThis = speakingParaIdx === i;
                    return (
                      <p
                        key={i}
                        onClick={() => setJumpParaTrigger(i)}
                        title="Bấm vào đoạn này để giọng kể chuyện đọc ngay từ đây"
                        style={{
                          marginBottom: '1.2em',
                          textIndent: '1.5em',
                          cursor: 'pointer',
                          padding: isSpeakingThis ? '0.45rem 0.75rem' : '0.1rem 0',
                          borderLeft: isSpeakingThis ? '3px solid #d2b065' : '3px solid transparent',
                          background: isSpeakingThis ? 'rgba(210, 176, 101, 0.14)' : 'transparent',
                          borderRadius: 6,
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {para}
                      </p>
                    );
                  })}
              </article>
            </>
          ) : (
            <div className="card">Chưa có chương nào được xuất bản.</div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: DETAILED MANHUA READER ==================== */}
      {tab === 'manhua' && (
        <div>
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '1.25rem' }}>
            Cuộn dọc Webtoon · Phong cách mỹ thuật: <strong>{world.art_style}</strong> ·{' '}
            <em>(Bấm vào khung tranh bất kỳ để phóng to xem chi tiết)</em>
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

      {/* ==================== TAB 4: SPOILER-SAFE LORE WIKI ==================== */}
      {tab === 'wiki' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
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
