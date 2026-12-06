import React, { useEffect, useState } from 'react';
import {
  Sun,
  Moon,
  Sparkles,
  BookOpen,
  Layers,
  Film,
  KeyRound,
  LogOut,
  PlusCircle,
  Globe,
  User,
  BookMarked
} from 'lucide-react';
import { apiFetch } from './lib/api';
import { LandingView, PublicWorldReader } from './components/LandingAndPublic';
import { IdeaStudioTab } from './components/IdeaStudioTab';
import { ChapterEditorTab, LoreAndRealmTab, ManhuaStoryboardTab } from './components/StudioTabs';
import { PublishAndIntroTab } from './components/PublishAndIntroTab';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [user, setUser] = useState(null);
  const [route, setRoute] = useState('landing'); // 'landing' | 'studio' | 'public-world'
  const [publicSlug, setPublicSlug] = useState('thai-hu-kiem-vuc');
  const [publicInitialTab, setPublicInitialTab] = useState('read');

  // Studio State
  const [worlds, setWorlds] = useState([]);
  const [activeWorldId, setActiveWorldId] = useState(null);
  const [worldDetail, setWorldDetail] = useState(null);
  const [studioTab, setStudioTab] = useState('ideas'); // 'ideas' | 'chapters' | 'lore' | 'manhua'

  // Modals & Toast
  const [authModalMode, setAuthModalMode] = useState(null); // 'login' | 'register' | null
  const [showNewWorldModal, setShowNewWorldModal] = useState(false);
  const [showAiConfigModal, setShowAiConfigModal] = useState(false);
  const [toast, setToast] = useState(null);

  // Auth form fields
  const [authEmail, setAuthEmail] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  // New World form fields
  const [nwTitle, setNwTitle] = useState('');
  const [nwSubtitle, setNwSubtitle] = useState('');
  const [nwSubgenre, setNwSubgenre] = useState('Đông Phương Huyền Huyễn');
  const [nwSynopsis, setNwSynopsis] = useState('');

  // AI Server Key form fields
  const [aiKeyInput, setAiKeyInput] = useState('');
  const [aiModelInput, setAiModelInput] = useState('gemini-2.5-flash');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  function notify(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  }

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then((d) => {
        if (d.user) {
          setUser(d.user);
          setAiModelInput(d.user.aiModel || 'gemini-2.5-flash');
        }
      })
      .catch(() => {});
  }, []);

  async function loadUserWorlds(preferredId = null) {
    try {
      const d = await apiFetch('/api/worlds');
      const list = d.worlds || [];
      setWorlds(list);
      const chosen = preferredId || activeWorldId || list[0]?.id || null;
      if (chosen) {
        setActiveWorldId(chosen);
        await loadSingleWorld(chosen);
      } else {
        setWorldDetail(null);
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function loadSingleWorld(id) {
    if (!id) return;
    try {
      const detail = await apiFetch(`/api/worlds/${id}`);
      setWorldDetail(detail);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  useEffect(() => {
    if (user && route === 'studio') {
      loadUserWorlds();
    }
  }, [user, route]);

  async function handleDemoLogin() {
    try {
      const d = await apiFetch('/api/auth/demo', { method: 'POST' });
      setUser(d.user);
      setRoute('studio');
      notify(`Chào mừng ${d.user.displayName}! Bạn đã vào Xưởng Sáng Tác.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    try {
      if (authModalMode === 'register') {
        const d = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: {
            email: authEmail,
            username: authUsername,
            displayName: authDisplayName || authUsername,
            password: authPassword
          }
        });
        setUser(d.user);
        setAuthModalMode(null);
        setRoute('studio');
        notify('Đăng ký Đạo Hiệu thành công! Hãy khởi tạo Thế Giới đầu tiên của bạn.');
      } else {
        const d = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: {
            identifier: authEmail,
            password: authPassword
          }
        });
        setUser(d.user);
        setAuthModalMode(null);
        setRoute('studio');
        notify(`Mừng đạo hữu ${d.user.displayName} trở lại!`);
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleLogout() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setWorldDetail(null);
    setRoute('landing');
    notify('Đã đăng xuất khỏi Xưởng Sáng Tác.');
  }

  async function handleCreateNewWorld(e) {
    e.preventDefault();
    try {
      const d = await apiFetch('/api/worlds', {
        method: 'POST',
        body: {
          title: nwTitle,
          subtitle: nwSubtitle,
          subgenre: nwSubgenre,
          synopsis: nwSynopsis
        }
      });
      setShowNewWorldModal(false);
      setNwTitle('');
      setNwSubtitle('');
      setNwSynopsis('');
      await loadUserWorlds(d.world.id);
      notify(`Đã khai mở thế giới "${d.world.title}"!`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleSaveAiConfig(e) {
    e.preventDefault();
    try {
      const d = await apiFetch('/api/auth/ai-config', {
        method: 'PUT',
        body: {
          aiApiKey: aiKeyInput,
          aiModel: aiModelInput
        }
      });
      setUser(d.user);
      setAiKeyInput('');
      setShowAiConfigModal(false);
      notify('Đã lưu cấu hình AI trên máy chủ thành công!');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div>
      {/* Sticky Topbar */}
      <header className="topbar">
        <div className="topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
            <div className="brand-wordmark" onClick={() => setRoute('landing')}>
              <span>
                <span className="brand-gold">HUYỀN</span> GIỚI
              </span>
            </div>

            {route === 'studio' && worlds.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <select
                  className="select"
                  style={{ width: 'auto', padding: '0.36rem 0.7rem', fontSize: '0.85rem' }}
                  value={activeWorldId || ''}
                  onChange={(e) => {
                    setActiveWorldId(e.target.value);
                    loadSingleWorld(e.target.value);
                  }}
                >
                  {worlds.map((w) => (
                    <option key={w.id} value={w.id}>
                      Thế giới: {w.title}
                    </option>
                  ))}
                </select>
                <button className="btn btn-sm" onClick={() => setShowNewWorldModal(true)} title="Tạo Thế Giới mới">
                  <PlusCircle size={14} /> Mới
                </button>
              </div>
            )}
          </div>

          <div className="nav-actions">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPublicSlug(worldDetail?.world?.slug || 'thai-hu-kiem-vuc');
                setPublicInitialTab('intro');
                setRoute('public-world');
              }}
            >
              <Globe size={14} /> Kệ Đọc &amp; Nghe Truyện
            </button>

            {user ? (
              <>
                <button
                  className={`btn btn-sm ${route === 'studio' ? 'btn-gold' : ''}`}
                  onClick={() => setRoute('studio')}
                >
                  <Sparkles size={14} /> Xưởng Sáng Tác
                </button>
                <button className="btn btn-sm" onClick={() => setShowAiConfigModal(true)}>
                  <KeyRound size={14} /> {user.hasServerAiKey ? 'Gemini Live: Bật' : 'Cấu hình Gemini Key'}
                </button>
                <span className="badge" style={{ padding: '0.32rem 0.65rem' }}>
                  <User size={12} /> {user.displayName}
                </span>
                <button className="btn btn-ghost btn-sm" onClick={handleLogout} title="Đăng xuất">
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-ghost btn-sm" onClick={() => setAuthModalMode('login')}>
                  Đăng nhập
                </button>
                <button className="btn btn-gold btn-sm" onClick={handleDemoLogin}>
                  Vào Xưởng Nhanh
                </button>
              </>
            )}

            <button
              className="btn btn-sm"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title="Chuyển đổi giao diện Mực Đêm / Giấy Cổ"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Views */}
      {route === 'landing' && (
        <LandingView
          user={user}
          onOpenStudio={() => setRoute('studio')}
          onDemoLogin={handleDemoLogin}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onOpenPublicWorld={(slug, tab) => {
            setPublicSlug(slug);
            setPublicInitialTab(tab || 'read');
            setRoute('public-world');
          }}
        />
      )}

      {route === 'public-world' && (
        <PublicWorldReader
          slug={publicSlug}
          initialTab={publicInitialTab}
          onBack={() => setRoute('landing')}
        />
      )}

      {route === 'studio' && user && (
        <div className="container-wide">
          {!worldDetail ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <h2 style={{ fontSize: '1.9rem', marginBottom: '0.6rem' }}>Bạn chưa có Thế Giới Huyền Huyễn nào</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                Hãy tạo Thế Giới đầu tiên để bắt đầu trao đổi ý tưởng 2 chiều với AI, xây dựng Thang Cảnh Giới và viết
                tiểu thuyết / Manhua.
              </p>
              <button className="btn btn-gold" onClick={() => setShowNewWorldModal(true)}>
                <PlusCircle size={16} /> Khai Mở Thế Giới Đầu Tiên
              </button>
            </div>
          ) : (
            <>
              {/* World Header Banner */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.85rem' }}>
                <div>
                  <span className="lore-eyebrow">
                    {worldDetail.world.subgenre} · Nghệ thuật: {worldDetail.world.art_style}
                  </span>
                  <h1 style={{ fontSize: '2.1rem' }}>{worldDetail.world.title}</h1>
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="badge badge-gold">{worldDetail.tiers.length} Bậc cảnh giới</span>
                  <span className="badge">{worldDetail.lores.length} Mục Lore</span>
                  <span className="badge">{worldDetail.chapters.length} Chương chữ</span>
                  <span className="badge">{worldDetail.panels.length} Khung Manhua</span>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => setStudioTab('publish')}
                  >
                    <BookMarked size={14} /> Giới Thiệu &amp; Xuất Bản
                  </button>
                </div>
              </div>

              {/* Studio Navigation Tabs */}
              <div className="studio-tabs">
                <button
                  className={`studio-tab ${studioTab === 'ideas' ? 'active' : ''}`}
                  onClick={() => setStudioTab('ideas')}
                >
                  <Sparkles size={16} /> Xưởng Ý Tưởng 2 Chiều (AI ↔ Tác Giả)
                </button>
                <button
                  className={`studio-tab ${studioTab === 'chapters' ? 'active' : ''}`}
                  onClick={() => setStudioTab('chapters')}
                >
                  <BookOpen size={16} /> Viết Tiểu Thuyết &amp; Đồng Tác Giả ({worldDetail.chapters.length})
                </button>
                <button
                  className={`studio-tab ${studioTab === 'lore' ? 'active' : ''}`}
                  onClick={() => setStudioTab('lore')}
                >
                  <Layers size={16} /> Lorebook &amp; Thang Cảnh Giới ({worldDetail.lores.length})
                </button>
                <button
                  className={`studio-tab ${studioTab === 'manhua' ? 'active' : ''}`}
                  onClick={() => setStudioTab('manhua')}
                >
                  <Film size={16} /> Xưởng Phân Cảnh Manhua ({worldDetail.panels.length})
                </button>
                <button
                  className={`studio-tab ${studioTab === 'publish' ? 'active' : ''}`}
                  onClick={() => setStudioTab('publish')}
                >
                  <BookMarked size={16} /> Giới Thiệu Bộ Truyện &amp; Xuất Bản
                </button>
              </div>

              {studioTab === 'ideas' && (
                <IdeaStudioTab
                  world={worldDetail.world}
                  ideasHistory={worldDetail.ideas}
                  onWorldCreated={(newId) => loadUserWorlds(newId)}
                  onRefreshWorld={() => loadSingleWorld(worldDetail.world.id)}
                  onJumpToTab={(t) => setStudioTab(t)}
                  notify={notify}
                />
              )}

              {studioTab === 'chapters' && (
                <ChapterEditorTab
                  world={worldDetail.world}
                  chapters={worldDetail.chapters}
                  lores={worldDetail.lores}
                  onRefreshWorld={() => loadSingleWorld(worldDetail.world.id)}
                  onJumpToTab={(t) => setStudioTab(t)}
                  notify={notify}
                />
              )}

              {studioTab === 'lore' && (
                <LoreAndRealmTab
                  world={worldDetail.world}
                  tiers={worldDetail.tiers}
                  lores={worldDetail.lores}
                  onRefreshWorld={() => loadSingleWorld(worldDetail.world.id)}
                  notify={notify}
                />
              )}

              {studioTab === 'manhua' && (
                <ManhuaStoryboardTab
                  world={worldDetail.world}
                  chapters={worldDetail.chapters}
                  panels={worldDetail.panels}
                  onRefreshWorld={() => loadSingleWorld(worldDetail.world.id)}
                  notify={notify}
                />
              )}

              {studioTab === 'publish' && (
                <PublishAndIntroTab
                  world={worldDetail.world}
                  chapters={worldDetail.chapters}
                  tiers={worldDetail.tiers}
                  authorName={user?.displayName || ''}
                  onRefreshWorld={() => loadSingleWorld(worldDetail.world.id)}
                  onOpenPublicPreview={(slug) => {
                    setPublicSlug(slug);
                    setPublicInitialTab('intro');
                    setRoute('public-world');
                  }}
                  notify={notify}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* ==================== AUTH MODAL ==================== */}
      {authModalMode && (
        <div className="modal-backdrop" onClick={() => setAuthModalMode(null)}>
          <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleAuthSubmit}>
            <h3 style={{ fontSize: '1.6rem', marginBottom: '0.3rem' }}>
              {authModalMode === 'register' ? 'Đăng Ký Đạo Hiệu Sáng Tác' : 'Đăng Nhập Huyền Giới'}
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Tài khoản lưu trữ toàn bộ Thế Giới, Lorebook, Chương truyện và Kịch bản Manhua trên Database Server.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label className="field-label">
                  {authModalMode === 'register' ? 'Email' : 'Email hoặc Username (VD: macdinh)'}
                </label>
                <input
                  className="input"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder={authModalMode === 'register' ? 'ban@example.com' : 'demo@huyengioi.ink'}
                />
              </div>

              {authModalMode === 'register' && (
                <>
                  <div>
                    <label className="field-label">Username viết liền (URL định danh)</label>
                    <input
                      className="input"
                      required
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                      placeholder="kiemkhach99"
                    />
                  </div>
                  <div>
                    <label className="field-label">Đạo hiệu hiển thị (Bút danh)</label>
                    <input
                      className="input"
                      value={authDisplayName}
                      onChange={(e) => setAuthDisplayName(e.target.value)}
                      placeholder="Thanh Liên Kiếm Khách"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="field-label">Mật khẩu</label>
                <input
                  type="password"
                  className="input"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setAuthModalMode(authModalMode === 'register' ? 'login' : 'register')}
                >
                  {authModalMode === 'register' ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
                </button>
                <button type="submit" className="btn btn-gold">
                  {authModalMode === 'register' ? 'Tạo Tài Khoản' : 'Đăng Nhập'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== NEW WORLD MODAL ==================== */}
      {showNewWorldModal && (
        <div className="modal-backdrop" onClick={() => setShowNewWorldModal(false)}>
          <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateNewWorld}>
            <h3 style={{ fontSize: '1.55rem', marginBottom: '0.85rem' }}>Khai Mở Thế Giới Huyền Huyễn Mới</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label className="field-label">Tên Thế Giới / Tác Phẩm</label>
                <input
                  className="input"
                  required
                  placeholder="VD: Cửu Vực Thần Hoàng"
                  value={nwTitle}
                  onChange={(e) => setNwTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Khẩu hiệu / Phụ đề</label>
                <input
                  className="input"
                  placeholder="VD: Nhất kiếm khai thiên, vạn đạo quy tông"
                  value={nwSubtitle}
                  onChange={(e) => setNwSubtitle(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Phân nhánh</label>
                <select className="select" value={nwSubgenre} onChange={(e) => setNwSubgenre(e.target.value)}>
                  <option>Đông Phương Huyền Huyễn</option>
                  <option>Tiên Hiệp Cổ Điển</option>
                  <option>Ám Hắc Tu Chân</option>
                  <option>Hồng Hoang Thần Thoại</option>
                  <option>Cao Võ Tinh Tế</option>
                </select>
              </div>
              <div>
                <label className="field-label">Đại cương sơ lược</label>
                <textarea
                  className="textarea"
                  placeholder="Mô tả bối cảnh chính và nhân vật trung tâm..."
                  value={nwSynopsis}
                  onChange={(e) => setNwSynopsis(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn" onClick={() => setShowNewWorldModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-gold">
                  Khởi Tạo Thế Giới
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== SERVER AI CONFIG MODAL ==================== */}
      {showAiConfigModal && (
        <div className="modal-backdrop" onClick={() => setShowAiConfigModal(false)}>
          <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveAiConfig}>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.35rem' }}>Cấu Hình Kết Nối Gemini AI (Server-Side)</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              API Key được lưu bảo mật trên Database Backend (không lộ ra trình duyệt). Khi chưa nhập Key, hệ thống tự
              động dùng <strong>Huyền Giới Procedural Engine</strong> để bạn luôn trải nghiệm trọn vẹn mọi tính năng!
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label className="field-label">Mô hình Gemini</label>
                <select className="select" value={aiModelInput} onChange={(e) => setAiModelInput(e.target.value)}>
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Nhanh &amp; tối ưu sáng tác)</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (Suy luận cốt truyện phức tạp)</option>
                </select>
              </div>
              <div>
                <label className="field-label">
                  Google Gemini API Key {user?.hasCustomKey ? '(Đã lưu trên Server — nhập mới để thay thế hoặc để trống để xóa)' : ''}
                </label>
                <input
                  type="password"
                  className="input"
                  placeholder="AIzaSy..."
                  value={aiKeyInput}
                  onChange={(e) => setAiKeyInput(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: 6 }}>
                <button type="button" className="btn" onClick={() => setShowAiConfigModal(false)}>
                  Đóng
                </button>
                <button type="submit" className="btn btn-gold">
                  Lưu Lên Server
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 100,
            padding: '0.75rem 1.1rem',
            borderRadius: 9,
            background: toast.type === 'error' ? '#3a1818' : '#231f17',
            border: `1px solid ${toast.type === 'error' ? 'var(--danger)' : 'var(--gold-primary)'}`,
            color: '#f5efe2',
            boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
            fontSize: '0.88rem',
            maxWidth: 420
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
