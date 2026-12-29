import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Play,
  Square,
  X,
  Send,
  ArrowRight,
  Headphones,
  Loader2,
} from 'lucide-react';
import api from '../services/api';

type VoiceLang = 'fr' | 'wo';

interface AssistantReply {
  reponse: string;
  langue: string;
  actionRoute?: string | null;
  actionLabel?: string | null;
  source?: string;
}

interface ChatEntry {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  actionRoute?: string | null;
  actionLabel?: string | null;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getPageAudioKey(pathname: string): { key: string; label: string } {
  if (pathname.startsWith('/formations')) return { key: 'formations', label: 'Audio · Formations' };
  if (pathname.startsWith('/marche')) return { key: 'marche', label: 'Audio · Marché Local' };
  if (pathname.startsWith('/alertes')) return { key: 'alertes', label: 'Audio · Alertes' };
  if (pathname.startsWith('/forum')) return { key: 'forum', label: 'Audio · Forum' };
  return { key: 'accueil', label: 'Audio · Présentation' };
}

const QUICK_PROMPTS: Record<VoiceLang, string[]> = {
  fr: ['Formations tomate', 'Prix du marché', 'Alertes saison'],
  wo: ['Formations', 'Marché Local', 'Alertes'],
};

export const VoiceAssistantWidget: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<VoiceLang>('fr');
  const [hasHumanAudio, setHasHumanAudio] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [audioStatus, setAudioStatus] = useState('');
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const pageAudio = getPageAudioKey(location.pathname);

  const stopHumanAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingAudio(false);
  };

  useEffect(() => {
    stopHumanAudio();
    setAudioStatus('');
    let cancelled = false;
    const audioPath = `/audio/${lang}/${pageAudio.key}.mp3`;
    fetch(audioPath, { method: 'HEAD' })
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        if (!cancelled) setHasHumanAudio(res.ok && ct.startsWith('audio/'));
      })
      .catch(() => {
        if (!cancelled) setHasHumanAudio(false);
      });
    return () => {
      cancelled = true;
    };
  }, [location.pathname, lang, pageAudio.key]);

  useEffect(() => {
    return () => {
      stopHumanAudio();
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  /**
   * Lit exclusivement une vraie capsule audio humaine (/audio/fr|wo/<page>.mp3).
   * Aucune voix robotique du navigateur.
   */
  const toggleHumanAudio = () => {
    if (playingAudio) {
      stopHumanAudio();
      return;
    }
    setAudioStatus('');
    const audioPath = `/audio/${lang}/${pageAudio.key}.mp3`;
    const audio = new Audio(audioPath);
    audioRef.current = audio;

    audio.onplay = () => setPlayingAudio(true);
    audio.onended = () => setPlayingAudio(false);
    audio.onerror = () => {
      audioRef.current = null;
      setPlayingAudio(false);
      setAudioStatus(
        lang === 'wo'
          ? 'Enregistrement wolof en préparation · Posez votre question ci-dessous.'
          : 'Capsule audio en préparation · Posez votre question ci-dessous.'
      );
    };
    audio.play().catch(() => {
      audioRef.current = null;
      setPlayingAudio(false);
      setAudioStatus(
        lang === 'wo'
          ? 'Enregistrement wolof en préparation · Posez votre question ci-dessous.'
          : 'Capsule audio en préparation · Posez votre question ci-dessous.'
      );
    });
  };

  const askAgent = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatEntry = {
      id: Date.now(),
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post<AssistantReply>('/assistant/vocal', {
        message: trimmed,
        langue: lang,
        page: location.pathname,
      });
      const data = res.data;
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: data.reponse,
          actionRoute: data.actionRoute,
          actionLabel: data.actionLabel,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text:
            lang === 'wo'
              ? 'Jéggalu, serveur bi dafay liggéey. Jéemaatal ci kanam tuuti.'
              : 'Le conseiller IA est momentanément occupé. Réessayez dans quelques secondes.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    stopHumanAudio();

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setAudioStatus('Micro vocal disponible sur Chrome / Edge.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (spoken) askAgent(spoken);
    };
    rec.onerror = () => {
      setListening(false);
      setAudioStatus('Micro non détecté. Vous pouvez aussi écrire votre question.');
    };
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askAgent(input);
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-80 sm:w-96 bg-white rounded-3xl border border-emerald-200/80 shadow-2xl overflow-hidden flex flex-col max-h-[75vh] animate-fade-up">
          {/* En-tête + Sélecteur FR / WO */}
          <div className="px-5 py-4 bg-[#08341d] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                <Headphones className="w-4 h-4 text-emerald-300" />
              </div>
              <span className="text-sm font-extrabold tracking-tight">
                Conseiller Casa AgriSchool
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-full bg-white/10 p-0.5">
                <button
                  type="button"
                  onClick={() => setLang('fr')}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                    lang === 'fr'
                      ? 'bg-white text-[#08341d]'
                      : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  FR
                </button>
                <button
                  type="button"
                  onClick={() => setLang('wo')}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                    lang === 'wo'
                      ? 'bg-white text-[#08341d]'
                      : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  WO
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopHumanAudio();
                  setOpen(false);
                }}
                aria-label="Fermer"
                className="p-1.5 rounded-full text-emerald-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Lecteur de capsule audio humaine (affiché uniquement si un vrai MP3 existe) */}
          {hasHumanAudio && (
            <div className="px-4 py-3 bg-[#f4faf6] border-b border-emerald-100 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={toggleHumanAudio}
                  className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white border border-emerald-200/80 hover:border-emerald-500 text-[#08341d] text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  {playingAudio ? (
                    <Square className="w-3.5 h-3.5 fill-current text-amber-600" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current text-emerald-700" />
                  )}
                  <span>
                    {playingAudio
                      ? 'Arrêter'
                      : `${pageAudio.label} (${lang.toUpperCase()})`}
                  </span>
                </button>

                {playingAudio && (
                  <div className="flex items-end gap-1 h-4 pr-1">
                    <span className="w-1 h-2 bg-emerald-600 rounded-full animate-pulse" />
                    <span className="w-1 h-4 bg-[#08341d] rounded-full animate-pulse" />
                    <span className="w-1 h-3 bg-emerald-500 rounded-full animate-pulse" />
                  </div>
                )}
              </div>

              {audioStatus && (
                <p className="text-[11px] font-medium text-slate-500 px-1">
                  {audioStatus}
                </p>
              )}
            </div>
          )}

          {/* Zone de discussion avec l'Agent IA Agronome */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[160px] max-h-64 bg-white"
          >
            {messages.length === 0 ? (
              <div className="space-y-3 py-2">
                <p className="text-xs font-semibold text-slate-500">
                  {lang === 'wo'
                    ? 'Nanga def ! Laaj ma ci mbay mi walla tànnal benn :'
                    : 'Posez une question à l’oral ou choisissez un sujet :'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS[lang].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => askAgent(q)}
                      className="px-3 py-1.5 rounded-full bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] border border-emerald-200/70 text-xs font-bold transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col gap-1.5 ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed font-medium ${
                      m.role === 'user'
                        ? 'bg-[#08341d] text-white rounded-br-sm'
                        : 'bg-[#f4faf6] text-slate-800 border border-emerald-100 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.actionRoute && m.actionLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(m.actionRoute!);
                        setOpen(false);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#08341d] text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <span>{m.actionLabel}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#f4faf6] text-xs font-semibold text-emerald-800">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Réflexion...</span>
              </div>
            )}
          </div>

          {/* Barre de saisie + Micro vocal */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label="Dicter une question"
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                listening
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening
                  ? 'Je vous écoute...'
                  : lang === 'wo'
                  ? 'Bindal walla waxal...'
                  : 'Votre question...'
              }
              className="flex-1 px-3.5 py-2 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-emerald-700"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Envoyer"
              className="w-10 h-10 rounded-full bg-[#08341d] hover:bg-emerald-800 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Bouton flottant sobre */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Ouvrir le conseiller Casa AgriSchool"
        className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-300 cursor-pointer border-2 border-white ${
          playingAudio || listening
            ? 'bg-emerald-600 text-white scale-105'
            : 'bg-[#08341d] hover:bg-emerald-800 text-white hover:scale-105'
        }`}
      >
        {listening ? (
          <Mic className="w-6 h-6 animate-pulse" />
        ) : (
          <Headphones className="w-6 h-6" />
        )}
      </button>
    </div>
  );
};
