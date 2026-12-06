import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Gauge
} from 'lucide-react';

const SPEED_PRESETS = [
  { value: 0.65, label: '0.65x Chậm' },
  { value: 0.85, label: '0.85x Kể chuyện' },
  { value: 1.0, label: '1.0x Chuẩn' },
  { value: 1.25, label: '1.25x Hơi nhanh' },
  { value: 1.5, label: '1.5x Nhanh' },
  { value: 2.0, label: '2.0x Siêu tốc' }
];

export function AudioNarratorBar({
  title = '',
  text = '',
  onParagraphChange,
  onFinishedChapter,
  autoNextEnabled = false,
  onToggleAutoNext,
  jumpToParagraph = null
}) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const paragraphs = useMemo(() => {
    const raw = String(text || '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    return title ? [`${title}.`, ...raw] : raw;
  }, [title, text]);

  const [voices, setVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(0.95); // Trầm ấm kể chuyện mặc định
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused'
  const [currentIdx, setCurrentIdx] = useState(0);

  const statusRef = useRef('idle');
  const idxRef = useRef(0);
  const rateRef = useRef(1.0);
  const pitchRef = useRef(0.95);
  const voiceURIRef = useRef('');
  const voicesRef = useRef([]);
  const paragraphsRef = useRef(paragraphs);
  const sessionIdRef = useRef(0);

  paragraphsRef.current = paragraphs;
  rateRef.current = rate;
  pitchRef.current = pitch;
  voiceURIRef.current = selectedVoiceURI;
  voicesRef.current = voices;

  // Load system TTS voices (prioritizing Vietnamese Natural voices)
  useEffect(() => {
    if (!supported) return;

    function refreshVoices() {
      const all = window.speechSynthesis.getVoices() || [];
      const viVoices = all.filter((v) => v.lang?.toLowerCase().startsWith('vi'));
      const sorted = [
        ...viVoices.sort((a, b) => {
          const aNat = /natural|online|namminh|hoaimy/i.test(a.name) ? -1 : 1;
          const bNat = /natural|online|namminh|hoaimy/i.test(b.name) ? -1 : 1;
          return aNat - bNat;
        }),
        ...all.filter((v) => !v.lang?.toLowerCase().startsWith('vi')).slice(0, 6)
      ];
      setVoices(sorted);
      if (!voiceURIRef.current && sorted.length > 0) {
        setSelectedVoiceURI(sorted[0].voiceURI);
        voiceURIRef.current = sorted[0].voiceURI;
      }
    }

    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  // Stop & reset when chapter text changes
  useEffect(() => {
    if (!supported) return;
    sessionIdRef.current += 1;
    window.speechSynthesis.cancel();
    statusRef.current = 'idle';
    setStatus('idle');
    idxRef.current = 0;
    setCurrentIdx(0);
    onParagraphChange?.(-1);
  }, [title, text]);

  // Allow external click-on-paragraph to jump narration
  useEffect(() => {
    if (jumpToParagraph === null || jumpToParagraph === undefined || jumpToParagraph < 0) return;
    const targetIdx = title ? jumpToParagraph + 1 : jumpToParagraph;
    if (targetIdx >= 0 && targetIdx < paragraphsRef.current.length) {
      speakFromIndex(targetIdx);
    }
  }, [jumpToParagraph]);

  function speakFromIndex(index) {
    if (!supported || !paragraphsRef.current.length) return;
    const mySession = ++sessionIdRef.current;
    window.speechSynthesis.cancel();

    const clamped = Math.max(0, Math.min(index, paragraphsRef.current.length - 1));
    idxRef.current = clamped;
    setCurrentIdx(clamped);
    statusRef.current = 'playing';
    setStatus('playing');

    // Map index back to body paragraph index (0 is title if title exists)
    onParagraphChange?.(title ? clamped - 1 : clamped);

    const utterText = paragraphsRef.current[clamped]
      .replace(/【|】|「|」|『|』/g, ' ')
      .replace(/—+/g, ', ');

    const utter = new SpeechSynthesisUtterance(utterText);
    utter.lang = 'vi-VN';
    utter.rate = rateRef.current;
    utter.pitch = pitchRef.current;

    const chosen = voicesRef.current.find((v) => v.voiceURI === voiceURIRef.current);
    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang || 'vi-VN';
    }

    utter.onend = () => {
      if (sessionIdRef.current !== mySession) return;
      const next = clamped + 1;
      if (next < paragraphsRef.current.length) {
        speakFromIndex(next);
      } else {
        statusRef.current = 'idle';
        setStatus('idle');
        onParagraphChange?.(-1);
        onFinishedChapter?.();
      }
    };

    utter.onerror = () => {
      if (sessionIdRef.current !== mySession) return;
    };

    window.speechSynthesis.speak(utter);
  }

  function handlePlayPause() {
    if (!supported) return;
    if (status === 'playing') {
      sessionIdRef.current += 1;
      window.speechSynthesis.cancel();
      statusRef.current = 'paused';
      setStatus('paused');
    } else if (status === 'paused') {
      speakFromIndex(idxRef.current);
    } else {
      speakFromIndex(0);
    }
  }

  function handleStop() {
    if (!supported) return;
    sessionIdRef.current += 1;
    window.speechSynthesis.cancel();
    statusRef.current = 'idle';
    setStatus('idle');
    idxRef.current = 0;
    setCurrentIdx(0);
    onParagraphChange?.(-1);
  }

  function handleRateChange(newRate) {
    const clean = Number(Number(newRate).toFixed(2));
    setRate(clean);
    rateRef.current = clean;
    if (statusRef.current === 'playing') {
      speakFromIndex(idxRef.current);
    }
  }

  function handlePitchChange(newPitch) {
    const clean = Number(newPitch);
    setPitch(clean);
    pitchRef.current = clean;
    if (statusRef.current === 'playing') {
      speakFromIndex(idxRef.current);
    }
  }

  function handleVoiceChange(uri) {
    setSelectedVoiceURI(uri);
    voiceURIRef.current = uri;
    if (statusRef.current === 'playing') {
      speakFromIndex(idxRef.current);
    }
  }

  if (!supported) {
    return (
      <div className="card" style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
        Trình duyệt hiện tại không hỗ trợ bộ đọc giọng nói Web Speech.
      </div>
    );
  }

  return (
    <div
      className="card-ai"
      style={{
        padding: '0.9rem 1.1rem',
        marginBottom: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.7rem'
      }}
    >
      {/* Row 1: Main Playback Controls + Progress */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="badge badge-gold" style={{ padding: '0.28rem 0.65rem' }}>
            <Volume2 size={14} /> Kể Chuyện Audio
          </span>

          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={handlePlayPause}
          >
            {status === 'playing' ? (
              <>
                <Pause size={14} /> Tạm dừng
              </>
            ) : (
              <>
                <Play size={14} /> {status === 'paused' ? 'Đọc tiếp' : 'Nghe Kể Chuyện'}
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => speakFromIndex(Math.max(0, currentIdx - 1))}
            disabled={paragraphs.length === 0}
            title="Lùi 1 đoạn"
          >
            <SkipBack size={13} />
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => speakFromIndex(Math.min(paragraphs.length - 1, currentIdx + 1))}
            disabled={paragraphs.length === 0}
            title="Tiến 1 đoạn"
          >
            <SkipForward size={13} />
          </button>

          {status !== 'idle' && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleStop} title="Dừng hẳn">
              <Square size={13} /> Dừng
            </button>
          )}

          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {status === 'idle'
              ? `${paragraphs.length} đoạn đọc · Bấm vào đoạn bất kỳ trong chương để đọc từ đó`
              : `Đang đọc đoạn ${currentIdx + 1} / ${paragraphs.length}`}
          </span>
        </div>

        {/* Voice & Tone Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          {voices.length > 0 && (
            <select
              className="select"
              style={{ width: 'auto', maxWidth: 215, padding: '0.3rem 0.55rem', fontSize: '0.79rem' }}
              value={selectedVoiceURI}
              onChange={(e) => handleVoiceChange(e.target.value)}
              title="Chọn giọng đọc"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.lang?.startsWith('vi') ? '🇻🇳 ' : ''}{v.name.replace(/Microsoft |Online \(Natural\) - /g, '')}
                </option>
              ))}
            </select>
          )}

          <select
            className="select"
            style={{ width: 'auto', padding: '0.3rem 0.55rem', fontSize: '0.79rem' }}
            value={pitch}
            onChange={(e) => handlePitchChange(e.target.value)}
            title="Âm sắc giọng kể"
          >
            <option value={0.85}>Giọng trầm Tiên Hiệp</option>
            <option value={0.95}>Giọng ấm kể chuyện</option>
            <option value={1.05}>Giọng sáng thanh thoát</option>
          </select>

          {onToggleAutoNext && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoNextEnabled}
                onChange={(e) => onToggleAutoNext(e.target.checked)}
              />
              Tự qua chương
            </label>
          )}
        </div>
      </div>

      {/* Row 2: Speed Controls (Nhanh / Chậm presets + smooth slider) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', paddingTop: '0.4rem', borderTop: '1px solid var(--border-line)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold-primary)' }}>
          <Gauge size={14} /> Tốc độ đọc ({rate.toFixed(2)}x):
        </span>

        {SPEED_PRESETS.map((sp) => (
          <button
            key={sp.value}
            type="button"
            className={`btn btn-sm ${Math.abs(rate - sp.value) < 0.03 ? 'btn-gold' : ''}`}
            style={{ padding: '0.22rem 0.55rem', fontSize: '0.76rem' }}
            onClick={() => handleRateChange(sp.value)}
          >
            {sp.label}
          </button>
        ))}

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Chậm</span>
          <input
            type="range"
            min="0.5"
            max="2.2"
            step="0.05"
            value={rate}
            onChange={(e) => handleRateChange(e.target.value)}
            style={{ width: 110, accentColor: 'var(--gold-primary)', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nhanh</span>
        </div>
      </div>
    </div>
  );
}
