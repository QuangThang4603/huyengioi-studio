import React, { useState } from 'react';
import { Maximize2, X } from 'lucide-react';

const PALETTES = {
  'ink-gold': {
    bg1: '#0c0b09',
    bg2: '#211a10',
    bg3: '#382a16',
    accent: '#e2be6f',
    glow: '#fff0c2',
    robe: '#19222d',
    mist: 'rgba(226, 190, 111, 0.2)'
  },
  'crimson-tribulation': {
    bg1: '#120708',
    bg2: '#2e0e13',
    bg3: '#4f1720',
    accent: '#f05e5e',
    glow: '#ffc6b3',
    robe: '#251216',
    mist: 'rgba(240, 94, 94, 0.22)'
  },
  'jade-immortal': {
    bg1: '#07120f',
    bg2: '#112a22',
    bg3: '#1c4539',
    accent: '#66d6a6',
    glow: '#d4ffee',
    robe: '#132822',
    mist: 'rgba(102, 214, 166, 0.2)'
  },
  'abyss-purple': {
    bg1: '#0b0816',
    bg2: '#1f1538',
    bg3: '#362261',
    accent: '#b38df7',
    glow: '#ede0ff',
    robe: '#1b1630',
    mist: 'rgba(179, 141, 247, 0.22)'
  },
  'frost-azure': {
    bg1: '#071019',
    bg2: '#11263b',
    bg3: '#1b3f60',
    accent: '#74c0f0',
    glow: '#dcf3ff',
    robe: '#142434',
    mist: 'rgba(116, 192, 240, 0.22)'
  }
};

export function ScrollHeroArtwork() {
  return (
    <div style={{ maxWidth: 700, margin: '0 auto 1.4rem', position: 'relative' }}>
      <svg
        viewBox="0 0 760 225"
        style={{ width: '100%', height: 'auto', display: 'block', filter: 'drop-shadow(0 14px 28px rgba(0,0,0,0.45))' }}
        role="img"
        aria-label="Cuộn tranh sơn hà Huyền Giới"
      >
        <defs>
          <linearGradient id="scrollSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#12110f" />
            <stop offset="58%" stopColor="#211c14" />
            <stop offset="100%" stopColor="#312618" />
          </linearGradient>
          <linearGradient id="goldRod" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7a5e25" />
            <stop offset="50%" stopColor="#e8ca82" />
            <stop offset="100%" stopColor="#7a5e25" />
          </linearGradient>
          <radialGradient id="moonHalo" cx="50%" cy="42%" r="38%">
            <stop offset="0%" stopColor="rgba(232, 202, 130, 0.48)" />
            <stop offset="100%" stopColor="rgba(232, 202, 130, 0)" />
          </radialGradient>
        </defs>

        <rect x="18" y="14" width="14" height="196" rx="5" fill="url(#goldRod)" />
        <rect x="728" y="14" width="14" height="196" rx="5" fill="url(#goldRod)" />
        <rect x="32" y="24" width="696" height="176" fill="url(#scrollSky)" stroke="#d2b065" strokeOpacity="0.45" />

        <circle cx="380" cy="88" r="82" fill="url(#moonHalo)" />
        <circle cx="380" cy="84" r="56" fill="none" stroke="#d2b065" strokeWidth="0.9" strokeDasharray="5 4" opacity="0.55" />
        <circle cx="380" cy="84" r="25" fill="#f6e9c7" fillOpacity="0.92" />

        <path
          d="M32 178 L110 110 L178 148 L265 74 L342 142 L428 90 L512 146 L598 80 L676 138 L728 114 L728 200 L32 200 Z"
          fill="#1b1814"
          stroke="#d2b065"
          strokeOpacity="0.32"
        />
        <path
          d="M32 190 L145 138 L230 168 L325 118 L405 162 L510 124 L618 168 L728 140 L728 200 L32 200 Z"
          fill="#110f0d"
        />

        <path
          d="M195 142 Q380 34 575 132"
          fill="none"
          stroke="#e5c883"
          strokeWidth="1.8"
          strokeDasharray="6 4"
          opacity="0.82"
        />
        <g transform="translate(380, 84) rotate(-18)">
          <rect x="-2.4" y="-38" width="4.8" height="58" fill="#ebd08e" />
          <polygon points="-2.4,-38 2.4,-38 0,-50" fill="#fff6da" />
          <rect x="-12" y="18" width="24" height="3.8" rx="1.5" fill="#d2b065" />
          <rect x="-2" y="21.8" width="4" height="12" fill="#8d6b2c" />
        </g>

        {[
          [115, 56],
          [195, 72],
          [290, 46],
          [475, 50],
          [565, 68],
          [645, 48]
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="1.8" fill="#f3dc9f" opacity="0.85" />
        ))}
      </svg>
    </div>
  );
}

export function BookCoverArtwork({ world = {}, authorName = '', width = 220 }) {
  if (world.cover_url) {
    return (
      <img
        src={world.cover_url}
        alt={world.title}
        style={{
          width,
          aspectRatio: '5 / 7',
          objectFit: 'cover',
          borderRadius: 10,
          border: '1.5px solid var(--gold-primary)',
          boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
          display: 'block'
        }}
      />
    );
  }

  return (
    <div
      style={{
        width,
        aspectRatio: '5 / 7',
        borderRadius: 10,
        overflow: 'hidden',
        border: '1.5px solid var(--gold-primary)',
        boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
        background: '#12100d'
      }}
    >
      <svg viewBox="0 0 400 560" style={{ width: '100%', height: '100%', display: 'block' }}>
        <defs>
          <linearGradient id="inlineCovBg" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#0e0c0a" />
            <stop offset="55%" stopColor="#231b11" />
            <stop offset="100%" stopColor="#100e0b" />
          </linearGradient>
          <radialGradient id="inlineCovHalo" cx="50%" cy="38%" r="42%">
            <stop offset="0%" stopColor="rgba(255, 240, 196, 0.5)" />
            <stop offset="100%" stopColor="rgba(14, 12, 10, 0)" />
          </radialGradient>
        </defs>
        <rect width="400" height="560" fill="url(#inlineCovBg)" />
        <rect width="400" height="560" fill="url(#inlineCovHalo)" />
        <rect x="14" y="14" width="372" height="532" fill="none" stroke="#d2b065" strokeWidth="1.5" opacity="0.72" />
        <circle cx="200" cy="210" r="92" fill="none" stroke="#d2b065" strokeDasharray="6 4" opacity="0.6" />
        <circle cx="200" cy="210" r="38" fill="#f7e6bd" opacity="0.88" />
        <polygon points="14,440 92,295 160,372 222,262 290,368 352,292 386,365 386,546 14,546" fill="#13110e" stroke="#d2b065" strokeOpacity="0.32" />
        <g transform="translate(200, 208)">
          <polygon points="-4,-105 4,-105 2.5,48 -2.5,48" fill="#f3d894" />
          <polygon points="-4,-105 4,-105 0,-124" fill="#ffffff" />
          <polygon points="-20,48 20,48 13,56 -13,56" fill="#d2b065" />
          <rect x="-3" y="56" width="6" height="22" fill="#6e5120" />
        </g>
        <rect x="30" y="382" width="340" height="126" rx="6" fill="#0d0c0a" fillOpacity="0.85" stroke="#d2b065" strokeOpacity="0.45" />
        <text x="200" y="426" textAnchor="middle" fill="#f6efe0" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="26" fontWeight="700">
          {(world.title || 'Huyền Giới').slice(0, 22)}
        </text>
        <line x1="105" y1="442" x2="295" y2="442" stroke="#d2b065" strokeWidth="1" />
        <text x="200" y="466" textAnchor="middle" fill="#d2b065" fontFamily="Georgia, serif" fontStyle="italic" fontSize="12">
          {(world.subgenre || 'Đông Phương Huyền Huyễn').slice(0, 34)}
        </text>
        {(authorName || world.author_name) && (
          <text x="200" y="492" textAnchor="middle" fill="#bfb5a2" fontSize="11">
            {authorName || world.author_name}
          </text>
        )}
      </svg>
    </div>
  );
}

export function ManhuaPanelCard({ panel, index, compact = false }) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const pal = PALETTES[panel.mood_palette] || PALETTES['ink-gold'];

  const heightByLayout =
    panel.layout_type === 'tall'
      ? compact
        ? 290
        : 430
      : panel.layout_type === 'splash'
      ? compact
        ? 250
        : 360
      : panel.layout_type === 'closeup'
      ? compact
        ? 205
        : 260
      : compact
      ? 225
      : 300;

  const gradId = `pnlSky_${panel.id || index}`;
  const auraId = `pnlAura_${panel.id || index}`;

  const renderDetailedInlineSvg = () => (
    <svg
      viewBox="0 0 800 460"
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0%" stopColor={pal.bg1} />
          <stop offset="55%" stopColor={pal.bg2} />
          <stop offset="100%" stopColor={pal.bg3} />
        </linearGradient>
        <radialGradient id={auraId} cx="52%" cy="42%" r="48%">
          <stop offset="0%" stopColor={pal.glow} stopOpacity="0.42" />
          <stop offset="45%" stopColor={pal.accent} stopOpacity="0.16" />
          <stop offset="100%" stopColor={pal.bg1} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="800" height="460" fill={`url(#${gradId})`} />
      <rect width="800" height="460" fill={`url(#${auraId})`} />

      {/* Ancient Eight-Trigram Spiritual Array (Trận Pháp Chi Tiết) */}
      <g opacity="0.62">
        <circle cx="420" cy="195" r="132" fill="none" stroke={pal.accent} strokeWidth="1.4" strokeDasharray="8 5" />
        <circle cx="420" cy="195" r="108" fill="none" stroke={pal.glow} strokeWidth="0.9" opacity="0.6" />
        <polygon points="420,85 515,250 325,250" fill="none" stroke={pal.accent} strokeWidth="1" opacity="0.45" />
        <polygon points="420,305 515,140 325,140" fill="none" stroke={pal.accent} strokeWidth="1" opacity="0.45" />
      </g>

      {/* Distant Xianxia Mountains & Sect Pagoda */}
      <path
        d="M0 365 L105 235 L205 315 L320 205 L435 305 L575 188 L695 295 L800 245 L800 460 L0 460 Z"
        fill="#0d0c0a"
        opacity="0.72"
        stroke={pal.accent}
        strokeOpacity="0.28"
      />
      <g transform="translate(575, 188)" fill="#0c0b09" stroke={pal.accent} strokeWidth="1">
        <polygon points="-26,0 26,0 17,-11 -17,-11" />
        <polygon points="-20,-13 20,-13 12,-24 -12,-24" />
        <polygon points="-14,-26 14,-26 0,-40" />
        <line x1="0" y1="-40" x2="0" y2="-52" stroke={pal.glow} strokeWidth="1.3" />
      </g>

      {/* Mist Layers */}
      <ellipse cx="220" cy="360" rx="280" ry="42" fill={pal.bg2} opacity="0.58" />
      <ellipse cx="610" cy="390" rx="260" ry="48" fill={pal.bg1} opacity="0.7" />

      {panel.layout_type === 'closeup' ? (
        <g>
          <rect x="0" y="122" width="800" height="196" fill="#070606" opacity="0.84" />
          <line x1="0" y1="122" x2="800" y2="122" stroke={pal.accent} strokeWidth="2.4" />
          <line x1="0" y1="318" x2="800" y2="318" stroke={pal.accent} strokeWidth="2.4" />
          <path d="M95 122 Q195 235 135 318" stroke="#151311" strokeWidth="14" fill="none" />
          <path d="M675 122 Q595 225 710 318" stroke="#151311" strokeWidth="16" fill="none" />
          {/* Detailed Brow, Eyelashes & Glowing Cultivator Iris */}
          <path d="M265 192 Q390 162 525 198" stroke={pal.glow} strokeWidth="3.8" fill="none" />
          <path d="M292 224 Q405 186 516 224 Q405 256 292 224 Z" fill="#171310" stroke={pal.accent} strokeWidth="2.4" />
          <circle cx="405" cy="221" r="20" fill={pal.accent} />
          <circle cx="405" cy="221" r="8.5" fill="#090807" />
          <circle cx="399" cy="215" r="3.8" fill="#ffffff" />
          {/* Brow Sword Mark */}
          <polygon points="215,198 223,222 215,246 207,222" fill={pal.glow} />
        </g>
      ) : (
        <g>
          {/* Foreground Cliff */}
          <polygon points="0,460 0,355 265,315 430,368 575,460" fill="#090807" stroke={pal.accent} strokeOpacity="0.35" />

          {/* Detailed Cultivator in Layered Hanfu Robes & Ancient Sword */}
          <g transform="translate(310, 240)">
            {/* Flowing outer robe & sash */}
            <path d="M-14 -16 Q-75 12 -118 62 Q-62 54 -18 78 L28 82 Q64 42 92 22 Q42 8 16 -16 Z" fill={pal.robe} stroke={pal.accent} strokeWidth="1.6" />
            <path d="M-6 6 Q-62 35 -108 42" stroke={pal.accent} strokeWidth="2.2" fill="none" />
            <path d="M-16 -20 L0 10 L16 -20 L22 76 L-22 76 Z" fill="#11141b" stroke={pal.glow} strokeWidth="1.1" />
            <rect x="-17" y="12" width="34" height="7" rx="2" fill={pal.accent} />
            {/* Head, Crown & Hair Ribbons */}
            <circle cx="0" cy="-35" r="12.5" fill="#eedcc5" />
            <path d="M-13 -37 Q0 -52 14 -35 Q12 -24 9 -21 L-11 -21 Z" fill="#111010" />
            <rect x="-5" y="-52" width="10" height="7" rx="1.5" fill={pal.accent} />
            <path d="M6 -49 Q58 -64 108 -42" stroke="#151311" strokeWidth="5.5" fill="none" />
            <path d="M6 -49 Q66 -56 118 -28" stroke={pal.accent} strokeWidth="1.6" fill="none" />
            {/* Glowing Spirit Sword */}
            <g transform="translate(42, -18) rotate(-28)">
              <polygon points="-4,-96 4,-96 2.5,35 -2.5,35" fill={pal.glow} />
              <polygon points="-4,-96 4,-96 0,-115" fill="#ffffff" />
              <polygon points="-17,35 17,35 11,42 -11,42" fill={pal.accent} />
              <rect x="-3" y="42" width="6" height="18" fill="#523b1a" />
            </g>
          </g>

          {/* Sweeping Sword Qi Crescent */}
          <path d="M65 390 Q380 88 755 68" fill="none" stroke={pal.glow} strokeWidth="3.6" opacity="0.9" />
          <path d="M110 412 Q425 135 770 112" fill="none" stroke={pal.accent} strokeWidth="1.6" strokeDasharray="10 6" opacity="0.75" />
        </g>
      )}

      {/* Spiritual Particles */}
      {[
        [130, 95],
        [245, 72],
        [360, 118],
        [515, 78],
        [665, 115],
        [715, 198],
        [185, 265],
        [540, 310]
      ].map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={i % 2 === 0 ? 2.4 : 1.5} fill={i % 2 === 0 ? pal.glow : pal.accent} opacity="0.82" />
      ))}

      {/* Red Seal Stamp */}
      <g transform="translate(748, 16)">
        <rect width="34" height="34" rx="4" fill="#8b1e1e" opacity="0.86" stroke={pal.accent} strokeWidth="1" />
        <text x="17" y="23" textAnchor="middle" fill="#f7ead0" fontFamily="serif" fontSize="14" fontWeight="bold">
          玄界
        </text>
      </g>
    </svg>
  );

  return (
    <>
      <div
        style={{
          borderRadius: 10,
          overflow: 'hidden',
          border: `1.5px solid ${pal.accent}66`,
          background: pal.bg1,
          position: 'relative',
          boxShadow: '0 10px 28px rgba(0,0,0,0.42)'
        }}
      >
        {/* Top Camera & Frame Ribbon */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.42rem 0.8rem',
            background: 'rgba(10, 9, 8, 0.88)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            fontSize: '0.75rem',
            color: '#c7beae'
          }}
        >
          <span>
            <strong style={{ color: pal.accent }}>Khung #{panel.panel_order || index + 1}</strong> ·{' '}
            {panel.layout_type?.toUpperCase()} {panel.image_url ? '· HD Art' : ''}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span>{panel.camera_angle}</span>
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              style={{
                background: 'transparent',
                border: 'none',
                color: pal.accent,
                cursor: 'pointer',
                padding: 2,
                display: 'inline-flex'
              }}
              title="Phóng to xem chi tiết khung tranh"
            >
              <Maximize2 size={13} />
            </button>
          </span>
        </div>

        {/* Visual Canvas (Click to Zoom) */}
        <div
          onClick={() => setZoomOpen(true)}
          style={{
            position: 'relative',
            height: heightByLayout,
            width: '100%',
            overflow: 'hidden',
            cursor: 'zoom-in'
          }}
        >
          {panel.image_url ? (
            <img
              src={panel.image_url}
              alt={panel.scene_description}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            renderDetailedInlineSvg()
          )}

          {/* SFX Calligraphy Burst */}
          {panel.sfx && (
            <div
              className="sfx-calligraphy"
              style={{
                position: 'absolute',
                top: 14,
                right: 56,
                fontSize: compact ? '1.35rem' : '1.8rem',
                color: pal.glow,
                transform: 'rotate(-6deg)',
                pointerEvents: 'none'
              }}
            >
              {panel.sfx}
            </div>
          )}

          {/* Dialogue Bubble */}
          {panel.dialogue && (
            <div
              style={{
                position: 'absolute',
                bottom: 14,
                left: 14,
                right: 14,
                display: 'flex',
                justifyContent: index % 2 === 0 ? 'flex-start' : 'flex-end',
                pointerEvents: 'none'
              }}
            >
              <div className="speech-bubble">{panel.dialogue}</div>
            </div>
          )}
        </div>

        {/* Scene Direction Footer */}
        <div
          style={{
            padding: '0.7rem 0.9rem',
            background: 'rgba(18, 17, 15, 0.96)',
            color: '#dfd7c8',
            fontSize: '0.84rem',
            borderTop: '1px solid rgba(255,255,255,0.07)'
          }}
        >
          {panel.scene_description}
        </div>
      </div>

      {/* Fullscreen High-Detail Lightbox Modal */}
      {zoomOpen && (
        <div className="modal-backdrop" onClick={() => setZoomOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 980,
              background: '#141210',
              border: `1.5px solid ${pal.accent}`,
              borderRadius: 12,
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.75)'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1.1rem',
                borderBottom: '1px solid #2b2620'
              }}
            >
              <div>
                <strong style={{ color: pal.accent }}>
                  Khung #{panel.panel_order || index + 1} · {panel.camera_angle}
                </strong>
              </div>
              <button className="btn btn-sm" onClick={() => setZoomOpen(false)}>
                <X size={15} /> Đóng
              </button>
            </div>

            <div style={{ maxHeight: '72vh', overflow: 'auto', background: '#090807' }}>
              {panel.image_url ? (
                <img
                  src={panel.image_url}
                  alt={panel.scene_description}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              ) : (
                <div style={{ height: 520 }}>{renderDetailedInlineSvg()}</div>
              )}
            </div>

            <div style={{ padding: '0.9rem 1.2rem', fontSize: '0.9rem', color: '#e6dfd1' }}>
              {panel.dialogue && (
                <div style={{ marginBottom: 6, color: pal.glow, fontWeight: 600 }}>Thoại: {panel.dialogue}</div>
              )}
              <div>{panel.scene_description}</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
