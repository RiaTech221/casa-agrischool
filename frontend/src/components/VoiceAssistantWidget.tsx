import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Mic,
  Square,
  X,
  Send,
  Camera,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Volume2,
} from 'lucide-react';
import api from '../services/api';
import { Culture } from '../types';
import { useAuth } from '../contexts/AuthContext';

type VoiceLang = 'wo' | 'fr' | 'dy';

interface AssistantReply {
  transcription?: string | null;
  reponse: string;
  audioReponseBase64?: string | null;
  audioReponseMimeType?: string | null;
  langue: string;
  cultureNom?: string | null;
  confiance?: string | null;
  escaladeAgronome?: boolean;
  actionRoute?: string | null;
  actionLabel?: string | null;
  source?: string;
}

interface TurnItem {
  id: number;
  userText?: string;
  userImage?: string;
  userAudioUrl?: string;
  userAudioDuration?: number;
  hadAudio?: boolean;
  reply: AssistantReply;
  escalated?: { ticketId: number; route: string };
}

function getCultureThumb(c: Culture): string {
  if (c.imageUrl) return c.imageUrl;
  const n = (c.nom || '').toLowerCase();
  if (n.includes('piment')) {
    return 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=200&auto=format&fit=crop&q=70';
  }
  if (n.includes('oignon')) {
    return 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?w=200&auto=format&fit=crop&q=70';
  }
  if (n.includes('gombo')) {
    return 'https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=200&auto=format&fit=crop&q=70';
  }
  return 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=200&auto=format&fit=crop&q=70';
}

function compressImageToDataUrl(file: File, maxDim = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export const VoiceAssistantWidget: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<VoiceLang>('wo');
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [selectedCultureId, setSelectedCultureId] = useState<number | null>(null);

  // Enregistrement audio (MediaRecorder — fonctionne en Wolof, Français, Diola)
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedPreviewUrl, setRecordedPreviewUrl] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  // Photo feuille / ravageur
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  // Saisie texte optionnelle
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [turns, setTurns] = useState<TurnItem[]>([]);

  // Lecteur audio réponse IA (vitesse 1× / 0.8×) + lecture des vocaux envoyés par l'utilisateur
  const [playingTurnId, setPlayingTurnId] = useState<number | null>(null);
  const [playingUserTurnId, setPlayingUserTurnId] = useState<number | null>(null);
  const [loadingAudioTurnId, setLoadingAudioTurnId] = useState<number | null>(null);
  const [slowSpeed, setSlowSpeed] = useState(false);
  const [escalatingId, setEscalatingId] = useState<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const replyAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    api
      .get<Culture[]>('/cultures')
      .then((res) => setCultures((res.data || []).slice(0, 5)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, loading]);

  useEffect(() => {
    if (replyAudioRef.current) {
      replyAudioRef.current.playbackRate = slowSpeed ? 0.82 : 1.0;
    }
  }, [slowSpeed]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      previewAudioRef.current?.pause();
      replyAudioRef.current?.pause();
      if (recordedPreviewUrl) URL.revokeObjectURL(recordedPreviewUrl);
    };
  }, [recordedPreviewUrl]);

  const stopReplyAudio = () => {
    if (replyAudioRef.current) {
      replyAudioRef.current.pause();
      replyAudioRef.current.currentTime = 0;
      replyAudioRef.current = null;
    }
    setPlayingTurnId(null);
    setPlayingUserTurnId(null);
  };

  const playUserTurnAudio = (turnId: number, url?: string) => {
    if (!url) return;
    if (playingUserTurnId === turnId && replyAudioRef.current) {
      stopReplyAudio();
      return;
    }
    stopReplyAudio();
    const audio = new Audio(url);
    replyAudioRef.current = audio;
    audio.onplay = () => setPlayingUserTurnId(turnId);
    audio.onended = () => setPlayingUserTurnId(null);
    audio.onerror = () => setPlayingUserTurnId(null);
    audio.play().catch(() => setPlayingUserTurnId(null));
  };

  const playTurnAudio = (turnId: number, base64?: string | null, mime?: string | null) => {
    if (!base64) return;
    if (playingTurnId === turnId && replyAudioRef.current) {
      stopReplyAudio();
      return;
    }
    stopReplyAudio();
    const audio = new Audio(`data:${mime || 'audio/wav'};base64,${base64}`);
    audio.playbackRate = slowSpeed ? 0.82 : 1.0;
    replyAudioRef.current = audio;
    audio.onplay = () => setPlayingTurnId(turnId);
    audio.onended = () => setPlayingTurnId(null);
    audio.onerror = () => setPlayingTurnId(null);
    audio.play().catch(() => setPlayingTurnId(null));
  };

  const startRecording = async () => {
    setErrorMsg('');
    stopReplyAudio();
    clearRecordedAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setRecordedBlob(blob);
        setRecordedPreviewUrl(URL.createObjectURL(blob));
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 29) {
            stopRecording();
            return 30;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setErrorMsg('Autorisez le micro pour poser votre question à la voix.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const clearRecordedAudio = () => {
    previewAudioRef.current?.pause();
    setPreviewPlaying(false);
    if (recordedPreviewUrl) URL.revokeObjectURL(recordedPreviewUrl);
    setRecordedBlob(null);
    setRecordedPreviewUrl(null);
    setRecordSeconds(0);
  };

  const togglePreviewAudio = () => {
    if (!recordedPreviewUrl) return;
    if (previewPlaying && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewPlaying(false);
      return;
    }
    const audio = new Audio(recordedPreviewUrl);
    previewAudioRef.current = audio;
    audio.onplay = () => setPreviewPlaying(true);
    audio.onended = () => setPreviewPlaying(false);
    audio.play().catch(() => setPreviewPlaying(false));
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file, 800);
      setPhotoDataUrl(compressed);
    } catch {
      setErrorMsg('Impossible de lire cette photo.');
    } finally {
      e.target.value = '';
    }
  };

  const sendToAgent = async (options?: { simplifier?: boolean; customMessage?: string }) => {
    const textToSend = options?.customMessage ?? input.trim();
    const hasAudio = !options?.simplifier && recordedBlob !== null;
    const hasPhoto = !options?.simplifier && photoDataUrl !== null;

    if (!textToSend && !hasAudio && !hasPhoto) return;
    if (loading) return;

    setErrorMsg('');
    setLoading(true);
    stopReplyAudio();

    try {
      let audioBase64: string | undefined;
      let audioMimeType: string | undefined;
      let sentUserAudioUrl: string | undefined;
      const sentDuration = recordSeconds;
      if (hasAudio && recordedBlob) {
        audioBase64 = await blobToBase64(recordedBlob);
        audioMimeType = recordedBlob.type || 'audio/webm';
        sentUserAudioUrl = URL.createObjectURL(recordedBlob);
      }

      const res = await api.post<AssistantReply>('/assistant/vocal', {
        message: textToSend || undefined,
        audioBase64,
        audioMimeType,
        imageBase64: hasPhoto ? photoDataUrl : undefined,
        imageMimeType: hasPhoto ? 'image/jpeg' : undefined,
        langue: lang,
        cultureId: selectedCultureId,
        page: location.pathname,
        simplifier: Boolean(options?.simplifier),
        avecAudio: false,
      });

      const turnId = Date.now();
      const newTurn: TurnItem = {
        id: turnId,
        userText: textToSend || res.data.transcription || undefined,
        userImage: hasPhoto ? photoDataUrl || undefined : undefined,
        userAudioUrl: sentUserAudioUrl,
        userAudioDuration: hasAudio ? sentDuration : undefined,
        hadAudio: hasAudio,
        reply: res.data,
      };
      setTurns((prev) => [...prev, newTurn]);
      setInput('');
      if (hasAudio) clearRecordedAudio();
      if (hasPhoto) setPhotoDataUrl(null);
      setLoading(false);

      // Étape 2 non-bloquante : synthétise et lance automatiquement la voix naturelle Gemini TTS
      if (res.data.reponse) {
        setLoadingAudioTurnId(turnId);
        api
          .post<{ audioBase64?: string; mimeType?: string }>('/assistant/tts', {
            texte: res.data.reponse,
            langue: res.data.langue || lang,
          })
          .then((ttsRes) => {
            if (ttsRes.data?.audioBase64) {
              const b64 = ttsRes.data.audioBase64;
              const mime = ttsRes.data.mimeType || 'audio/wav';
              setTurns((prev) =>
                prev.map((t) =>
                  t.id === turnId
                    ? {
                        ...t,
                        reply: {
                          ...t.reply,
                          audioReponseBase64: b64,
                          audioReponseMimeType: mime,
                        },
                      }
                    : t
                )
              );
              playTurnAudio(turnId, b64, mime);
            }
          })
          .catch(() => {})
          .finally(() => setLoadingAudioTurnId((curr) => (curr === turnId ? null : curr)));
      }
      return;
    } catch {
      setErrorMsg('Connexion instable. Réessayez dans un instant.');
    } finally {
      setLoading(false);
    }
  };

  const playOrFetchTurnAudio = async (turn: TurnItem) => {
    if (turn.reply.audioReponseBase64) {
      playTurnAudio(turn.id, turn.reply.audioReponseBase64, turn.reply.audioReponseMimeType);
      return;
    }
    if (loadingAudioTurnId === turn.id) return;
    setLoadingAudioTurnId(turn.id);
    try {
      const res = await api.post<{ audioBase64?: string; mimeType?: string }>('/assistant/tts', {
        texte: turn.reply.reponse,
        langue: turn.reply.langue || lang,
      });
      if (res.data?.audioBase64) {
        const b64 = res.data.audioBase64;
        const mime = res.data.mimeType || 'audio/wav';
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turn.id
              ? {
                  ...t,
                  reply: {
                    ...t.reply,
                    audioReponseBase64: b64,
                    audioReponseMimeType: mime,
                  },
                }
              : t
          )
        );
        playTurnAudio(turn.id, b64, mime);
      }
    } catch {
      setErrorMsg("L'audio IA est momentanément saturé, réessayez dans 5 secondes.");
    } finally {
      setLoadingAudioTurnId(null);
    }
  };

  const handleEscalate = async (turn: TurnItem) => {
    if (turn.escalated || escalatingId === turn.id) return;
    setEscalatingId(turn.id);
    try {
      const res = await api.post<{ ticketId: number; route: string }>('/assistant/escalader', {
        transcription: turn.userText || turn.reply.transcription || 'Question vocale Mode Terrain',
        reponseIa: turn.reply.reponse,
        cultureId: selectedCultureId,
        auteurNom: user ? `${user.prenom} ${user.nom}`.trim() : 'Maraîcher (Mode Terrain)',
      });
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turn.id ? { ...t, escalated: res.data } : t
        )
      );
    } catch {
      setErrorMsg("Impossible d'envoyer à l'agronome pour le moment.");
    } finally {
      setEscalatingId(null);
    }
  };

  const formatTimer = (sec: number) =>
    `0:${sec < 10 ? '0' : ''}${sec}`;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[92vw] sm:w-[400px] bg-white rounded-3xl border border-emerald-200/80 shadow-2xl overflow-hidden flex flex-col max-h-[82vh] animate-chatbot-open">
          {/* En-tête Mode Terrain + Langues WO / FR / DY */}
          <div className="px-5 py-4 bg-gradient-to-r from-[#06251c] via-[#08341d] to-[#0f5132] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Mic className={`w-4 h-4 text-emerald-300 ${recording ? 'animate-bounce' : ''}`} />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#08341d] animate-pulse" />
              </div>
              <span className="text-sm font-extrabold tracking-tight truncate">
                Mode Terrain · Voix
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="inline-flex rounded-full bg-white/10 p-0.5">
                {(['wo', 'fr', 'dy'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase transition-colors cursor-pointer ${
                      lang === code
                        ? 'bg-white text-[#08341d]'
                        : 'text-emerald-100 hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  stopReplyAudio();
                  setOpen(false);
                }}
                aria-label="Fermer"
                className="p-1.5 rounded-full text-emerald-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sélecteur visuel de cultures (photos réelles — animé en cascade) */}
          {cultures.length > 0 && (
            <div className="px-4 py-2.5 bg-[#f4faf6] border-b border-emerald-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {cultures.map((c, idx) => {
                const active = selectedCultureId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    style={{ animationDelay: `${idx * 55}ms` }}
                    onClick={() => setSelectedCultureId(active ? null : c.id)}
                    className={`animate-card-enter shrink-0 inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border text-[11px] font-bold transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-95 ${
                      active
                        ? 'bg-[#08341d] text-white border-[#08341d] shadow-xs scale-105'
                        : 'bg-white text-slate-700 border-emerald-200/70 hover:border-emerald-500'
                    }`}
                  >
                    <img
                      src={getCultureThumb(c)}
                      alt={c.nom}
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                    <span className="whitespace-nowrap">{c.nom.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Fil vocal & photo */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[210px] max-h-72 bg-white"
          >
            {turns.length === 0 ? (
              <div className="py-6 flex flex-col items-center text-center gap-3.5">
                {/* Micro central vivant avec ondes vocales concentriques */}
                <div className="relative flex items-center justify-center my-2">
                  <span
                    aria-hidden="true"
                    className={`absolute w-20 h-20 rounded-full ${
                      recording
                        ? 'bg-rose-400/45 animate-voice-ripple-fast'
                        : 'bg-emerald-400/35 animate-voice-ripple'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    style={{ animationDelay: recording ? '0.42s' : '0.8s' }}
                    className={`absolute w-20 h-20 rounded-full ${
                      recording
                        ? 'bg-rose-400/35 animate-voice-ripple-fast'
                        : 'bg-emerald-400/25 animate-voice-ripple'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    style={{ animationDelay: recording ? '0.84s' : '1.6s' }}
                    className={`absolute w-20 h-20 rounded-full ${
                      recording
                        ? 'bg-rose-300/25 animate-voice-ripple-fast'
                        : 'bg-emerald-300/20 animate-voice-ripple'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={recording ? stopRecording : startRecording}
                    className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 cursor-pointer active:scale-95 ${
                      recording
                        ? 'bg-rose-600 text-white scale-108'
                        : 'bg-gradient-to-br from-[#08341d] to-emerald-600 text-white hover:scale-108 animate-float-gentle'
                    }`}
                  >
                    {recording ? (
                      <Square className="w-7 h-7 fill-current" />
                    ) : (
                      <Mic className="w-8 h-8" />
                    )}
                  </button>
                </div>

                {/* Barres d'égaliseur vocal animées en continu */}
                <div className="flex items-center justify-center gap-1 h-4" aria-hidden="true">
                  {[45, 85, 60, 100, 70, 90, 50].map((h, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${h}%`,
                        animationDelay: `${i * 0.12}s`,
                        animationDuration: recording ? '0.55s' : '1.35s',
                      }}
                      className={`w-1 rounded-full animate-eq-bar ${
                        recording ? 'bg-rose-500' : 'bg-emerald-500/75'
                      }`}
                    />
                  ))}
                </div>

                <div key={lang} className="animate-fade-up space-y-1">
                  <p className="text-sm font-extrabold text-slate-900">
                    {recording
                      ? `Enregistrement... ${formatTimer(recordSeconds)}`
                      : lang === 'wo'
                      ? 'Bës micro bi ngir wax'
                      : 'Parlez et écoutez'}
                  </p>
                  <p className="text-xs text-slate-500 max-w-[240px]">
                    {lang === 'wo'
                      ? 'Waxal sa laaj ci wolof walla yónnee foto xob.'
                      : 'Posez votre question à voix haute ou ajoutez une photo de feuille.'}
                  </p>
                </div>
              </div>
            ) : (
              turns.map((turn) => {
                const isPlaying = playingTurnId === turn.id;
                const hasWav = Boolean(turn.reply.audioReponseBase64);
                const needsAgronomist =
                  turn.reply.escaladeAgronome || turn.reply.confiance === 'BASSE';

                return (
                  <div key={turn.id} className="space-y-2.5">
                    {/* Bulle utilisateur (photo / vocal réécoutable / texte) */}
                    <div className="flex flex-col items-end gap-1.5 animate-msg-user">
                      {turn.userImage && (
                        <img
                          src={turn.userImage}
                          alt="Plante"
                          className="w-36 h-28 object-cover rounded-2xl border border-emerald-200 shadow-2xs"
                        />
                      )}
                      {turn.userAudioUrl && (
                        <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl rounded-br-sm bg-[#08341d] text-white min-w-[180px] max-w-[85%] shadow-2xs">
                          <button
                            type="button"
                            onClick={() => playUserTurnAudio(turn.id, turn.userAudioUrl)}
                            className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Réécouter mon vocal"
                          >
                            {playingUserTurnId === turn.id ? (
                              <Pause className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            )}
                          </button>
                          <div className="flex-1 flex items-center gap-0.5 h-4">
                            {[45, 80, 55, 95, 65, 85, 45, 70].map((h, i) => (
                              <span
                                key={i}
                                style={{ height: `${h}%` }}
                                className={`w-1 rounded-full ${
                                  playingUserTurnId === turn.id
                                    ? 'bg-emerald-300 animate-pulse'
                                    : 'bg-white/55'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] font-bold text-emerald-200 tabular-nums shrink-0">
                            {formatTimer(turn.userAudioDuration || 0)}
                          </span>
                        </div>
                      )}
                      {turn.userText && (
                        <div
                          className={`max-w-[85%] px-3 py-1.5 rounded-2xl rounded-br-sm text-xs font-medium ${
                            turn.userAudioUrl
                              ? 'bg-emerald-50 text-slate-600 border border-emerald-200/70'
                              : 'bg-[#08341d] text-white font-semibold'
                          }`}
                        >
                          {turn.userText}
                        </div>
                      )}
                    </div>

                    {/* Réponse IA + Lecteur Audio + Boucle 3 actions */}
                    <div className="animate-msg-ai bg-[#f4faf6] border border-emerald-100 rounded-2xl rounded-bl-sm p-3.5 space-y-3">
                      {/* Lecteur audio naturel Gemini TTS */}
                      {hasWav && (
                        <div className="flex items-center justify-between gap-2 bg-white rounded-full px-3 py-2 border border-emerald-200/80 shadow-2xs">
                          <button
                            type="button"
                            onClick={() =>
                              playTurnAudio(
                                turn.id,
                                turn.reply.audioReponseBase64,
                                turn.reply.audioReponseMimeType
                              )
                            }
                            className="w-8 h-8 rounded-full bg-[#08341d] text-white flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label={isPlaying ? 'Pause' : 'Écouter'}
                          >
                            {isPlaying ? (
                              <Pause className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            )}
                          </button>

                          {/* Waveform animée en temps réel */}
                          <div className="flex-1 flex items-center justify-center gap-1 h-5">
                            {[40, 75, 55, 95, 65, 85, 45, 70, 50].map((h, i) => (
                              <span
                                key={i}
                                style={{
                                  height: `${h}%`,
                                  animationDelay: `${i * 0.1}s`,
                                  animationDuration: '0.7s',
                                }}
                                className={`w-1 rounded-full transition-colors ${
                                  isPlaying
                                    ? 'bg-emerald-600 animate-eq-bar'
                                    : 'bg-emerald-300'
                                }`}
                              />
                            ))}
                          </div>

                          {/* Vitesse Normale / Lente */}
                          <button
                            type="button"
                            onClick={() => setSlowSpeed((s) => !s)}
                            className="px-2 py-1 rounded-full bg-emerald-50 text-[#08341d] text-[10px] font-extrabold cursor-pointer shrink-0"
                            title="Changer la vitesse de lecture"
                          >
                            {slowSpeed ? '0.8×' : '1×'}
                          </button>
                        </div>
                      )}

                      {/* Résumé court */}
                      <p className="text-xs text-slate-800 leading-relaxed font-medium">
                        {turn.reply.reponse}
                      </p>

                      {/* Lien rapide si suggéré */}
                      {turn.reply.actionRoute && turn.reply.actionLabel && (
                        <button
                          type="button"
                          onClick={() => {
                            navigate(turn.reply.actionRoute!);
                            setOpen(false);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#08341d] hover:underline cursor-pointer"
                        >
                          <span>{turn.reply.actionLabel}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}

                      {/* Boucle de compréhension : 3 actions visuelles uniquement */}
                      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-emerald-200/60">
                        <button
                          type="button"
                          disabled={loadingAudioTurnId === turn.id}
                          onClick={() => playOrFetchTurnAudio(turn)}
                          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-white hover:bg-emerald-50 disabled:opacity-50 text-slate-700 border border-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          {loadingAudioTurnId === turn.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RotateCcw className="w-3 h-3" />
                          )}
                          <span>{hasWav ? 'Réécouter' : 'Écouter'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            sendToAgent({
                              simplifier: true,
                              customMessage:
                                turn.userText || turn.reply.reponse,
                            })
                          }
                          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-white hover:bg-emerald-50 text-slate-700 border border-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Plus simple</span>
                        </button>

                        {turn.escalated ? (
                          <button
                            type="button"
                            onClick={() => {
                              navigate(turn.escalated!.route);
                              setOpen(false);
                            }}
                            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Envoyé</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={escalatingId === turn.id}
                            onClick={() => handleEscalate(turn)}
                            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                              needsAgronomist
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : 'bg-white hover:bg-emerald-50 text-[#08341d] border border-emerald-200'
                            }`}
                          >
                            <ShieldCheck className="w-3 h-3" />
                            <span>Agronome</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {loading && (
              <div className="animate-msg-ai inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#f4faf6] border border-emerald-100 text-xs font-bold text-[#08341d]">
                <div className="flex items-center gap-1 h-3.5">
                  {[60, 100, 70, 90].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%`, animationDelay: `${i * 0.12}s`, animationDuration: '0.65s' }}
                      className="w-1 rounded-full bg-emerald-600 animate-eq-bar"
                    />
                  ))}
                </div>
                <span>Analyse & voix en cours...</span>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Prévisualisation Photo ou Audio enregistré (style FarmerChat) */}
          {(photoDataUrl || recordedBlob || recording) && (
            <div className="px-3.5 py-2.5 bg-[#f4faf6] border-t border-emerald-100 space-y-2">
              {photoDataUrl && (
                <div className="flex items-center justify-between gap-2 bg-white rounded-2xl p-2 border border-emerald-200/70">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={photoDataUrl}
                      alt="Feuille"
                      className="w-11 h-11 rounded-xl object-cover"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      Photo prête à analyser
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(null)}
                    className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {recording && (
                <div className="flex items-center justify-between gap-3 bg-white rounded-full px-4 py-2 border border-rose-200">
                  <span className="inline-flex items-center gap-2 text-xs font-extrabold text-rose-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                    {formatTimer(recordSeconds)}
                  </span>
                  <div className="flex-1 flex items-center justify-center gap-1 h-4">
                    {[35, 80, 50, 95, 60, 85, 40].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}%` }}
                        className="w-1 rounded-full bg-emerald-600 animate-pulse"
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Stop
                  </button>
                </div>
              )}

              {!recording && recordedBlob && (
                <div className="flex items-center justify-between gap-2 bg-white rounded-full px-2.5 py-1.5 border border-emerald-200">
                  <button
                    type="button"
                    onClick={clearRecordedAudio}
                    aria-label="Supprimer l'audio"
                    className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePreviewAudio}
                    className="flex-1 inline-flex items-center justify-center gap-2 text-xs font-bold text-[#08341d] cursor-pointer"
                  >
                    {previewPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>Écouter ({formatTimer(recordSeconds)})</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => sendToAgent()}
                    className="w-8 h-8 rounded-full bg-[#08341d] hover:bg-emerald-800 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Envoyer l'audio"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Barre d'action inférieure : Micro + Photo + Saisie + Envoyer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendToAgent();
            }}
            className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoPick}
              className="hidden"
            />

            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              aria-label={recording ? 'Arrêter' : 'Enregistrer un vocal'}
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                recording
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-[#08341d] hover:bg-emerald-800 text-white'
              }`}
            >
              {recording ? (
                <Square className="w-4 h-4 fill-current" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Ajouter une photo de feuille"
              className="w-10 h-10 rounded-full bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === 'wo' ? 'Waxal walla bindal...' : 'Question...'}
              className="flex-1 px-3.5 py-2 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-emerald-700"
            />

            <button
              type="submit"
              disabled={(!input.trim() && !recordedBlob && !photoDataUrl) || loading}
              aria-label="Envoyer"
              className="w-10 h-10 rounded-full bg-emerald-700 hover:bg-[#08341d] disabled:opacity-35 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Bouton flottant Mode Terrain avec halo pulsant vivant */}
      <div className="relative flex items-center justify-center">
        {!open && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-emerald-500/35 animate-voice-ripple"
          />
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Ouvrir le Mode Terrain Vocal"
          className={`relative z-10 h-14 px-4 rounded-full shadow-xl flex items-center gap-2 transition-all duration-300 cursor-pointer border-2 border-white active:scale-95 ${
            recording || playingTurnId !== null
              ? 'bg-emerald-600 text-white scale-105'
              : 'bg-[#08341d] hover:bg-emerald-800 text-white hover:scale-105'
          }`}
        >
          {playingTurnId !== null ? (
            <Volume2 className="w-5 h-5 animate-bounce" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
          <span className="text-xs font-extrabold hidden sm:inline">
            {lang === 'wo' ? 'Waxal' : 'Parler'}
          </span>
        </button>
      </div>
    </div>
  );
};
