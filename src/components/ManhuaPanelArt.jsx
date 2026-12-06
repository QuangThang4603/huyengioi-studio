import React from 'react';

const PALETTES = {
  'ink-gold': {
    bg1: '#12110f',
    bg2: '#251f15',
    accent: '#d2b065',
    glow: '#f3d792',
    mist: 'rgba(210, 176, 101, 0.16)'
  },
  'crimson-tribulation': {
    bg1: '#160d0e',
    bg2: '#331417',
    accent: '#e05a5a',
    glow: '#ff9c7d',
    mist: 'rgba(224, 90, 90, 0.18)'
  },
  'jade-immortal': {
    bg1: '#0e1714',
    bg2: '#173028',
    accent: '#63c79a',
    glow: '#b4f3d3',
    mist: 'rgba(99, 199, 154, 0.16)'
  },
  'abyss-purple': {
    bg1: '#120f1c',
    bg2: '#261b3d',
    accent: '#a985f5',
    glow: '#dfd0ff',
    mist: 'rgba(169, 133, 245, 0.18)'
  },
  'frost-azure': {
    bg1: '#0d151d',
    bg2: '#162b3d',
    accent: '#70b8e8',
    glow: '#cbeaff',
    mist: 'rgba(112, 184, 232, 0.18)'
  }
};

export function ScrollHeroArtwork() {
  return (
    <div style={{ maxWidth: 680, margin: '0 auto 1.4rem', position: 'relative' }}>
      <svg
        viewBox="0 0 760 220"
        style={{ width: '100%', height: 'auto', display: 'block', filter: 'drop-shadow(0 14px 28px rgba(0,0,0,0.4))' }}
        role="img"
        aria-label="Cuộn tranh sơn hà Huyền Giới"
      >
        <defs>
          <linearGradient id="scrollSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#141311" />
            <stop offset="60%" stopColor="#211d16" />
            <stop offset="100%" stopColor="#2c2419" />
          </linearGradient>
          <linearGradient id="goldRod" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7a5e25" />
            <stop offset="50%" stopColor="#e2c379" />
            <stop offset="100%" stopColor="#7a5e25" />
          </linearGradient>
          <radialGradient id="moonHalo" cx="50%" cy="42%" r="36%">
            <stop offset="0%" stopColor="rgba(226, 195, 121, 0.42)" />
            <stop offset="100%" stopColor="rgba(226, 195, 121, 0)" />
          </radialGradient>
        </defs>

        {/* Left & Right Scroll Rollers */}
        <rect x="18" y="14" width="14" height="192" rx="5" fill="url(#goldRod)" />
        <rect x="728" y="14" width="14" height="192" rx="5" fill="url(#goldRod)" />
        <rect x="32" y="24" width="696" height="172" fill="url(#scrollSky)" stroke="#d2b065" strokeOpacity="0.42" />

        {/* Moon & Spiritual Halo */}
        <circle cx="380" cy="86" r="78" fill="url(#moonHalo)" />
        <circle cx="380" cy="82" r="24" fill="#f3e5c0" fillOpacity="0.9" />

        {/* Distant Xianxia Peaks */}
        <path
          d="M32 175 L110 112 L178 148 L265 78 L342 142 L428 92 L512 146 L598 84 L676 138 L728 116 L728 196 L32 196 Z"
          fill="#1b1814"
          stroke="#d2b065"
          strokeOpacity="0.28"
        />
        <path
          d="M32 188 L145 138 L230 168 L325 118 L405 162 L510 124 L618 168 L728 140 L728 196 L32 196 Z"
          fill="#12100e"
        />

        {/* Floating Ancient Sword & Sword Qi Arc */}
        <path
          d="M210 136 Q380 42 560 128"
          fill="none"
          stroke="#d2b065"
          strokeWidth="1.6"
          strokeDasharray="5 4"
          opacity="0.75"
        />
        <g transform="translate(380, 84) rotate(-18)">
          <rect x="-2.2" y="-34" width="4.4" height="54" fill="#e5c883" />
          <polygon points="-2.2,-34 2.2,-34 0,-45" fill="#fff2cf" />
          <rect x="-11" y="18" width="22" height="3.5" rx="1.5" fill="#d2b065" />
          <rect x="-2" y="21.5" width="4" height="11" fill="#8d6b2c" />
        </g>

        {/* Stars / Spiritual Motes */}
        {[
          [120, 56],
          [195, 72],
          [290, 48],
          [475, 52],
          [565, 68],
          [645, 50]
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="1.7" fill="#f0d696" opacity="0.8" />
        ))}
      </svg>
    </div>
  );
}

export function ManhuaPanelCard({ panel, index, compact = false }) {
  const pal = PALETTES[panel.mood_palette] || PALETTES['ink-gold'];
  const heightByLayout =
    panel.layout_type === 'tall'
      ? compact
        ? 250
        : 360
      : panel.layout_type === 'splash'
      ? compact
        ? 230
        : 320
      : panel.layout_type === 'closeup'
      ? compact
        ? 175
        : 220
      : compact
      ? 195
      : 255;

  const gradId = `pnlGrad_${panel.id || index}`;

  return (
    <div
      style={{
        borderRadius: 10,
        overflow: 'hidden',
        border: `1.5px solid ${pal.accent}55`,
        background: pal.bg1,
        position: 'relative',
        boxShadow: '0 10px 26px rgba(0,0,0,0.38)'
      }}
    >
      {/* Top Camera & Frame Ribbon */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.4rem 0.75rem',
          background: 'rgba(10, 9, 8, 0.82)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          fontSize: '0.74rem',
          color: '#bfb6a6'
        }}
      >
        <span>
          <strong style={{ color: pal.accent }}>Khung #{panel.panel_order || index + 1}</strong> ·{' '}
          {panel.layout_type?.toUpperCase()}
        </span>
        <span>{panel.camera_angle}</span>
      </div>

      {/* Visual Canvas */}
      <div style={{ position: 'relative', height: heightByLayout, width: '100%', overflow: 'hidden' }}>
        {panel.image_url ? (
          <img
            src={panel.image_url}
            alt={panel.scene_description}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <svg
            viewBox="0 0 600 320"
            preserveAspectRatio="xMidYMid slice"
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={pal.bg1} />
                <stop offset="55%" stopColor={pal.bg2} />
                <stop offset="100%" stopColor="#090807" />
              </linearGradient>
            </defs>
            <rect width="600" height="320" fill={`url(#${gradId})`} />

            {/* Dramatic speed / spiritual qi lines */}
            <circle cx="430" cy="110" r="95" fill={pal.mist} />
            <path
              d="M40 280 Q250 90 570 48"
              stroke={pal.accent}
              strokeWidth="2.8"
              fill="none"
              opacity="0.82"
            />
            <path
              d="M90 305 Q300 135 585 92"
              stroke={pal.glow}
              strokeWidth="1.2"
              strokeDasharray="8 6"
              fill="none"
              opacity="0.65"
            />

            {/* Jagged Cliffs & Silhouette */}
            <polygon points="0,320 0,210 135,155 245,238 355,175 495,245 600,185 600,320" fill="#0d0c0b" opacity="0.88" />

            {panel.layout_type === 'closeup' ? (
              <g>
                <rect x="0" y="108" width="600" height="86" fill="#070606" opacity="0.72" />
                <line x1="0" y1="108" x2="600" y2="108" stroke={pal.accent} strokeWidth="1.5" />
                <line x1="0" y1="194" x2="600" y2="194" stroke={pal.accent} strokeWidth="1.5" />
                <ellipse cx="350" cy="151" rx="34" ry="13" fill="none" stroke={pal.glow} strokeWidth="2" />
                <circle cx="350" cy="151" r="6" fill={pal.accent} />
              </g>
            ) : (
              <g transform="translate(275, 148)">
                {/* Cultivator silhouette on cliff */}
                <path d="M0 -28 C6 -28 9 -22 9 -16 C9 -10 5 -6 0 -6 C-5 -6 -9 -10 -9 -16 C-9 -22 -6 -28 0 -28 Z" fill="#f3ead8" />
                <path d="M-14 -4 L14 -4 L28 48 L-24 48 Z" fill="#171512" stroke={pal.accent} strokeWidth="1.3" />
                <line x1="-36" y1="18" x2="46" y2="-34" stroke={pal.glow} strokeWidth="2.4" />
              </g>
            )}
          </svg>
        )}

        {/* SFX Calligraphy Burst */}
        {panel.sfx && (
          <div
            className="sfx-calligraphy"
            style={{
              position: 'absolute',
              top: 14,
              right: 18,
              fontSize: compact ? '1.3rem' : '1.75rem',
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
              justifyContent: index % 2 === 0 ? 'flex-start' : 'flex-end'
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
          background: 'rgba(18, 17, 15, 0.95)',
          color: '#d9d1c3',
          fontSize: '0.84rem',
          borderTop: '1px solid rgba(255,255,255,0.07)'
        }}
      >
        {panel.scene_description}
      </div>
    </div>
  );
}
