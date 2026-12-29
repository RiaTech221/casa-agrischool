import React from 'react';
import { Award, Printer, X, ShieldCheck, Sprout } from 'lucide-react';

interface CertificateModalProps {
  open: boolean;
  onClose: () => void;
  learnerName: string;
  courseTitle: string;
  score: number;
  date?: string;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  open,
  onClose,
  learnerName,
  courseTitle,
  score,
  date,
}) => {
  if (!open) return null;

  const formattedDate = date
    ? new Date(date).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <Award className="w-5 h-5" />
            <span>Attestation de Réussite Casa AgriSchool</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Zone imprimable / PDF */}
        <div
          id="casa-certificate-print"
          className="border-4 border-double border-[#0b3d2e] rounded-2xl p-6 sm:p-10 bg-gradient-to-b from-[#f2fbf6] to-white text-center space-y-5"
        >
          <div className="flex items-center justify-center gap-2 text-[#0b3d2e]">
            <div className="w-10 h-10 rounded-xl bg-[#0b3d2e] text-white flex items-center justify-center">
              <Sprout className="w-6 h-6" />
            </div>
            <div className="text-left leading-tight">
              <p className="font-extrabold text-lg tracking-tight">Casa AgriSchool</p>
              <p className="text-[11px] uppercase tracking-widest text-emerald-700 font-bold">
                Casamance • Sénégal
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              Attestation de Réussite
            </p>
            <p className="text-sm text-slate-600">Décernée à</p>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 border-b-2 border-emerald-200 inline-block pb-2 px-6">
            {learnerName}
          </h2>

          <p className="text-sm sm:text-base text-slate-700 max-w-lg mx-auto leading-relaxed">
            Pour avoir validé avec succès l&apos;évaluation pratique :
            <strong className="block text-slate-900 mt-1 text-base sm:text-lg">
              « {courseTitle} »
            </strong>
          </p>

          <div className="inline-flex items-center gap-4 px-5 py-2.5 rounded-full bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-900">
            <span>Score obtenu : {score}%</span>
            <span>•</span>
            <span>Délivrée le {formattedDate}</span>
          </div>

          <div className="pt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Plateforme Casa AgriSchool — Former • Anticiper • Accompagner • Vendre</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b3d2e] hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer / Enregistrer en PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
