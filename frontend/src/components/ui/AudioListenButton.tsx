import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Square, Loader2 } from 'lucide-react';
import api from '../../services/api';

interface AudioListenButtonProps {
  text: string;
  lang?: 'fr' | 'wo';
}

const audioCache = new Map<string, { base64: string; mimeType: string }>();

export const AudioListenButton: React.FC<AudioListenButtonProps> = ({
  text,
  lang = 'fr',
}) => {
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = slow ? 0.82 : 1.0;
    }
  }, [slow]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlaying(false);
  };

  const playBase64 = (base64: string, mimeType = 'audio/mpeg') => {
    stop();
    const audio = new Audio(`data:${mimeType};base64,${base64}`);
    audio.playbackRate = slow ? 0.82 : 1.0;
    audioRef.current = audio;
    audio.onplay = () => setPlaying(true);
    audio.onended = () => setPlaying(false);
    audio.onerror = () => setPlaying(false);
    audio.play().catch(() => setPlaying(false));
  };

  const handleToggle = async () => {
    if (playing) {
      stop();
      return;
    }
    const cacheKey = `${lang}:${text.slice(0, 120)}`;
    const cached = audioCache.get(cacheKey);
    if (cached) {
      playBase64(cached.base64, cached.mimeType);
      return;
    }

    setLoading(true);
    try {
      const res = await api.post<{ audioBase64?: string; mimeType?: string }>('/assistant/tts', {
        texte: text,
        langue: lang,
      });
      if (res.data?.audioBase64) {
        const entry = {
          base64: res.data.audioBase64,
          mimeType: res.data.mimeType || 'audio/mpeg',
        };
        audioCache.set(cacheKey, entry);
        playBase64(entry.base64, entry.mimeType);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleToggle}
        disabled={loading}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
          playing
            ? 'bg-[#08341d] text-white border-[#08341d]'
            : 'bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] border-emerald-200/80'
        }`}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : playing ? (
          <Square className="w-3 h-3 fill-current" />
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
        <span>{playing ? 'Arrêter' : 'Écouter'}</span>
      </button>

      {playing && (
        <button
          type="button"
          onClick={() => setSlow((s) => !s)}
          className="px-2 py-1 rounded-full bg-white border border-emerald-200 text-[#08341d] text-[10px] font-extrabold cursor-pointer"
          title="Vitesse normale ou lente"
        >
          {slow ? '0.8×' : '1×'}
        </button>
      )}
    </div>
  );
};
