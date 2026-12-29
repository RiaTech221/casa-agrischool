import React, { useState } from 'react';
import { Mail, MapPin, Send, CheckCircle2, Clock } from 'lucide-react';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { Reveal } from '../components/ui/Reveal';
import { SplitHeading } from '../components/ui/SplitHeading';
import { TiltCard } from '../components/ui/TiltCard';

export const ContactPage: React.FC = () => {
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [sujet, setSujet] = useState('');
  const [message, setMessage] = useState('');
  const [envoye, setEnvoye] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEnvoye(true);
  };

  return (
    <div className="bg-white pb-20">
      <ObliqueHero
        compact
        eyebrow="CASA AGRISCHOOL · ZIGUINCHOR"
        title="Contact"
      />

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* 3 tuiles claires et épurées animées en 3D + cascade */}
          <div className="lg:col-span-4 space-y-4">
            <Reveal variant="tilt-left" delay={40}>
              <TiltCard waveIndex={0}>
                <div className="group rounded-3xl bg-[#f4faf6] border border-emerald-100 hover:border-emerald-300 p-6 flex items-center gap-4 hover:shadow-lg transition-all duration-300">
                  <div className="w-11 h-11 rounded-2xl bg-[#08341d] text-white flex items-center justify-center shrink-0 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-800">Localisation</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">Ziguinchor, Casamance</p>
                  </div>
                </div>
              </TiltCard>
            </Reveal>

            <Reveal variant="tilt-right" delay={120}>
              <TiltCard waveIndex={1}>
                <a
                  href="mailto:contact@agrischool.sn"
                  className="group rounded-3xl bg-[#f4faf6] hover:bg-emerald-50 border border-emerald-100 hover:border-emerald-300 p-6 flex items-center gap-4 hover:shadow-lg transition-all duration-300"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#08341d] text-white flex items-center justify-center shrink-0 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-emerald-800">Email</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">
                      contact@agrischool.sn
                    </p>
                  </div>
                </a>
              </TiltCard>
            </Reveal>

            <Reveal variant="tilt-left" delay={200}>
              <TiltCard waveIndex={2}>
                <div className="group rounded-3xl bg-[#f4faf6] border border-emerald-100 hover:border-emerald-300 p-6 flex items-center gap-4 hover:shadow-lg transition-all duration-300">
                  <div className="w-11 h-11 rounded-2xl bg-[#08341d] text-white flex items-center justify-center shrink-0 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-800">Horaires</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">Lun – Sam · 8h30 – 18h30</p>
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          </div>

          {/* Formulaire épuré */}
          <Reveal variant="right" delay={90} className="lg:col-span-8 bg-white rounded-3xl p-8 sm:p-10 border border-slate-200/80 shadow-xs">
            {envoye ? (
              <div className="py-12 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                <h3 className="text-xl font-extrabold text-slate-900">Message envoyé</h3>
                <p className="text-sm text-slate-500">
                  Notre équipe vous répondra rapidement.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEnvoye(false);
                    setNom('');
                    setTelephone('');
                    setSujet('');
                    setMessage('');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#08341d] text-white text-sm font-bold cursor-pointer"
                >
                  Nouveau message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <SplitHeading
                  as="h2"
                  text="Écrire à"
                  accentText="l'équipe"
                  className="text-2xl font-extrabold text-[#08341d]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Nom *
                    </label>
                    <input
                      type="text"
                      required
                      value={nom}
                      onChange={(e) => setNom(e.target.value)}
                      placeholder="Votre nom"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={telephone}
                      onChange={(e) => setTelephone(e.target.value)}
                      placeholder="+221 77 000 00 00"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Sujet *
                  </label>
                  <input
                    type="text"
                    required
                    value={sujet}
                    onChange={(e) => setSujet(e.target.value)}
                    placeholder="Objet de votre demande"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Votre message..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Envoyer</span>
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </section>
    </div>
  );
};
