import React, { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PwaStatusBar: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="bg-amber-600 text-white text-xs sm:text-sm px-4 py-2 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Mode hors ligne — les contenus déjà consultés restent accessibles.</span>
        </div>
      )}

      {installPrompt && !dismissed && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-40 max-w-sm bg-[#08341d] text-white rounded-2xl shadow-lg px-4 py-3 flex items-center gap-3 border border-white/10">
          <Download className="w-5 h-5 shrink-0 text-emerald-200" />
          <div className="text-xs sm:text-sm">
            <p className="font-semibold">Installer Casa AgriSchool</p>
            <p className="text-emerald-100">Accès rapide mobile, même avec faible réseau.</p>
          </div>
          <button
            type="button"
            onClick={handleInstall}
            className="bg-white text-emerald-900 font-semibold text-xs px-3 py-1.5 rounded-lg hover:bg-emerald-50 transition cursor-pointer shrink-0"
          >
            Installer
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Fermer"
            className="text-emerald-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
};
