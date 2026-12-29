import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  Square,
  X,
  BookOpen,
  Store,
  Bell,
  MessageSquare,
} from 'lucide-react';

type VoiceLang = 'fr' | 'wo';

interface PageScript {
  key: string;
  fr: string;
  woFallback: string;
}

function getPageScript(pathname: string): PageScript {
  if (pathname.startsWith('/formations')) {
    return {
      key: 'formations',
      fr: "Vous êtes sur les formations Casa AgriSchool. Choisissez une culture pour regarder les tutoriels vidéo, lire les fiches pratiques et valider vos quiz à quatre-vingt-dix pour cent afin d'obtenir votre attestation.",
      woFallback:
        "Dalal ak jamm ci jàngum Casa AgriSchool. Fi la ngay gis vidéo yi ak fiiš yi ngir jàng mbayum Casamance.",
    };
  }
  if (pathname.startsWith('/marche')) {
    return {
      key: 'marche',
      fr: "Bienvenue au Marché Local de Casamance. Parcourez les récoltes, semences et matériels des producteurs, débloquez le numéro du vendeur pour cinq cents francs avec Wave ou Orange Money, ou publiez vos propres produits.",
      woFallback:
        "Dalal ak jamm ci marse bu Casamance. Fi la ngay jënd walla jaay meññeef yi ak ndimbalu Wave walla Orange Money.",
    };
  }
  if (pathname.startsWith('/alertes')) {
    return {
      key: 'alertes',
      fr: "Voici les alertes agricoles de saison. Survolez une carte pour écouter ou lire les conseils sur l'arrosage, la météo et la protection de vos cultures.",
      woFallback:
        "Fi la ngay am xibaar yi ak kàddu yi jëm ci taw bi, ndox mi ak aar mbay mi ci Casamance.",
    };
  }
  if (pathname.startsWith('/forum')) {
    return {
      key: 'forum',
      fr: "Vous êtes sur le forum d'entraide. Vous pouvez poser librement une question aux agronomes et aux autres producteurs, même sans être connecté.",
      woFallback:
        "Fi moo di barabu waxtaan bi. Mën nga laaj sa laaj yi ci mbay mi, agronomes yi dinañu la tontu.",
    };
  }
  if (pathname.startsWith('/exploitations')) {
    return {
      key: 'exploitations',
      fr: "Ici vous gérez vos parcelles et vos cultures déclarées pour suivre la surface cultivée et recevoir des alertes adaptées.",
      woFallback:
        "Fi la ngay bind say tool ak sa mbay yi ngir topp say liggéey bu baax.",
    };
  }
  if (pathname.startsWith('/dashboard')) {
    return {
      key: 'dashboard',
      fr: "Bienvenue sur votre tableau de bord maraîcher. Retrouvez vos formations en cours, l'occupation de vos parcelles et l'accès rapide au marché local.",
      woFallback:
        "Nanga def ! Dalal ak jamm ci sa bër bu Casa AgriSchool. Fi la ngay gis say jàng ak say tool.",
    };
  }
  return {
    key: 'accueil',
    fr: "Bienvenue sur Casa AgriSchool, la plateforme agricole de Casamance. Formez-vous gratuitement pendant sept jours avec nos vidéos pratiques, suivez les alertes de saison et vendez directement vos récoltes sur le marché local. Dites Formations, Marché, Alertes ou Forum pour naviguer.",
    woFallback:
      "Nanga def ! Dalal ak jamm ci Casa AgriSchool, barabu mbaykat yi ci Casamance. Waxal Formations, Marché, Alertes walla Forum ngir dem ci sa bër.",
  };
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

export const VoiceAssistantWidget: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<VoiceLang>('fr');
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  useEffect(() => {
    return () => {
      stopAudio();
      recognitionRef.current?.stop();
    };
  }, []);

  const speakText = (text: string) => {
    stopAudio();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setFeedback('Synthèse vocale non disponible sur ce navigateur.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.96;
    const voices = window.speechSynthesis.getVoices();
    const frVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
    if (frVoice) utterance.voice = frVoice;

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleNarratePage = () => {
    if (speaking) {
      stopAudio();
      return;
    }
    setFeedback('');
    const script = getPageScript(location.pathname);

    if (lang === 'wo') {
      // Tente d'abord une capsule audio Wolof dédiée (/audio/wolof/<page>.mp3)
      const audio = new Audio(`/audio/wolof/${script.key}.mp3`);
      audioRef.current = audio;
      audio.onplay = () => setSpeaking(true);
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => {
        audioRef.current = null;
        speakText(script.woFallback);
      };
      audio.play().catch(() => {
        audioRef.current = null;
        speakText(script.woFallback);
      });
      return;
    }

    speakText(script.fr);
  };

  const handleVoiceCommand = (spoken: string) => {
    const clean = spoken.toLowerCase().trim();
    setTranscript(spoken);

    if (clean.includes('formation') || clean.includes('cours') || clean.includes('jàng') || clean.includes('apprend')) {
      navigate('/formations');
      speakText(lang === 'wo' ? 'Jàngum Casa AgriSchool ubbi na.' : 'Ouverture des formations.');
      return;
    }
    if (clean.includes('marché') || clean.includes('marche') || clean.includes('vendre') || clean.includes('acheter') || clean.includes('marse')) {
      navigate('/marche');
      speakText(lang === 'wo' ? 'Marse bu Casamance ubbi na.' : 'Ouverture du Marché Local.');
      return;
    }
    if (clean.includes('alerte') || clean.includes('météo') || clean.includes('meteo') || clean.includes('xibaar')) {
      navigate('/alertes');
      speakText(lang === 'wo' ? 'Xibaar yi ubbi nañu.' : 'Ouverture des alertes agricoles.');
      return;
    }
    if (clean.includes('forum') || clean.includes('question') || clean.includes('waxtaan')) {
      navigate('/forum');
      speakText(lang === 'wo' ? 'Barabu waxtaan bi ubbi na.' : "Ouverture du forum d'entraide.");
      return;
    }
    if (clean.includes('parcelle') || clean.includes('champ') || clean.includes('tool')) {
      navigate('/exploitations');
      speakText('Ouverture de vos parcelles.');
      return;
    }
    if (clean.includes('accueil') || clean.includes('maison')) {
      navigate('/');
      speakText("Retour à l'accueil Casa AgriSchool.");
      return;
    }
    if (clean.includes('connexion') || clean.includes('connecter')) {
      navigate('/login');
      speakText('Ouverture de la page de connexion.');
      return;
    }
    if (clean.includes('contact')) {
      navigate('/contact');
      speakText('Ouverture de la page contact.');
      return;
    }

    // Recherche directe sur le marché si le mot correspond à une culture / produit
    const keywords = ['tomate', 'piment', 'oignon', 'gombo', 'mangue', 'compost', 'semence', 'irrigation'];
    const matched = keywords.find((k) => clean.includes(k));
    if (matched) {
      navigate(`/marche?q=${encodeURIComponent(matched)}`);
      speakText(`Voici les offres pour ${matched} sur le marché local.`);
      return;
    }

    setFeedback('Dites « Formations », « Marché », « Alertes » ou « Forum ».');
    speakText('Je peux ouvrir les formations, le marché local, les alertes ou le forum.');
  };

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    stopAudio();
    setFeedback('');
    setTranscript('');

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setFeedback('Micro vocal non supporté par ce navigateur (utilisez Chrome ou Edge).');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (text) handleVoiceCommand(text);
    };
    rec.onerror = () => {
      setListening(false);
      setFeedback('Je ne vous ai pas entendu. Réessayez en parlant près du micro.');
    };
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const quickNav = (path: string, spokenLabel: string) => {
    navigate(path);
    speakText(spokenLabel);
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-72 sm:w-80 bg-white rounded-3xl border border-emerald-200/80 shadow-2xl p-5 space-y-4 animate-fade-up">
          {/* En-tête + Sélecteur FR / WO */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-extrabold text-[#08341d]">
                Guide vocal
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-full bg-[#f4faf6] p-0.5 border border-emerald-200/70">
                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setLang('fr');
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                    lang === 'fr'
                      ? 'bg-[#08341d] text-white'
                      : 'text-slate-600 hover:text-[#08341d]'
                  }`}
                >
                  FR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setLang('wo');
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                    lang === 'wo'
                      ? 'bg-[#08341d] text-white'
                      : 'text-slate-600 hover:text-[#08341d]'
                  }`}
                >
                  WO
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setOpen(false);
                }}
                aria-label="Fermer le guide vocal"
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2 gros boutons accessibles : Écouter + Parler */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleNarratePage}
              className={`flex flex-col items-center justify-center gap-2 py-4 px-3 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
                speaking
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-[#f4faf6] hover:bg-emerald-100/70 text-[#08341d] border-emerald-200/70'
              }`}
            >
              {speaking ? (
                <Square className="w-6 h-6" />
              ) : (
                <Volume2 className="w-6 h-6" />
              )}
              <span>
                {speaking
                  ? 'Arrêter'
                  : lang === 'wo'
                  ? 'Déglu (WO)'
                  : 'Écouter'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleListening}
              className={`flex flex-col items-center justify-center gap-2 py-4 px-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                listening
                  ? 'bg-rose-600 text-white shadow-md animate-pulse'
                  : 'bg-[#08341d] hover:bg-emerald-800 text-white shadow-xs'
              }`}
            >
              {listening ? (
                <MicOff className="w-6 h-6" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
              <span>
                {listening
                  ? 'J’écoute...'
                  : lang === 'wo'
                  ? 'Waxal (WO)'
                  : 'Parler'}
              </span>
            </button>
          </div>

          {/* Retour vocal / transcription */}
          {(transcript || feedback) && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#f4faf6] border border-emerald-100 text-xs text-slate-700 font-medium">
              {transcript ? `« ${transcript} »` : feedback}
            </div>
          )}

          {/* 4 raccourcis visuels parlants (sans besoin de lire) */}
          <div className="grid grid-cols-4 gap-2 pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => quickNav('/formations', 'Formations Casa AgriSchool')}
              className="flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-[#f4faf6] text-[#08341d] transition-colors cursor-pointer"
              title="Formations"
            >
              <BookOpen className="w-4 h-4" />
              <span className="text-[10px] font-bold">Cours</span>
            </button>
            <button
              type="button"
              onClick={() => quickNav('/marche', 'Marché Local de Casamance')}
              className="flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-[#f4faf6] text-[#08341d] transition-colors cursor-pointer"
              title="Marché Local"
            >
              <Store className="w-4 h-4" />
              <span className="text-[10px] font-bold">Marché</span>
            </button>
            <button
              type="button"
              onClick={() => quickNav('/alertes', 'Alertes agricoles')}
              className="flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-[#f4faf6] text-[#08341d] transition-colors cursor-pointer"
              title="Alertes"
            >
              <Bell className="w-4 h-4" />
              <span className="text-[10px] font-bold">Alertes</span>
            </button>
            <button
              type="button"
              onClick={() => quickNav('/forum', "Forum d'entraide")}
              className="flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-[#f4faf6] text-[#08341d] transition-colors cursor-pointer"
              title="Forum"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="text-[10px] font-bold">Forum</span>
            </button>
          </div>
        </div>
      )}

      {/* Bouton flottant discret vert forêt */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Ouvrir le guide vocal Casa AgriSchool"
        className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-300 cursor-pointer border-2 border-white ${
          speaking || listening
            ? 'bg-emerald-600 text-white scale-105'
            : 'bg-[#08341d] hover:bg-emerald-800 text-white hover:scale-105'
        }`}
      >
        {listening ? (
          <Mic className="w-6 h-6 animate-pulse" />
        ) : (
          <Volume2 className="w-6 h-6" />
        )}
      </button>
    </div>
  );
};
