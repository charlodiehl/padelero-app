'use client';

import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VISIT_KEY = 'padelero_visit_count';
const DISMISSED_KEY = 'padelero_install_dismissed';

export default function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Registrar service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Contar visitas
    const visits = parseInt(localStorage.getItem(VISIT_KEY) ?? '0', 10) + 1;
    localStorage.setItem(VISIT_KEY, String(visits));

    const dismissed = localStorage.getItem(DISMISSED_KEY) === 'true';
    if (dismissed || visits < 2) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShow(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setShow(false);
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, 'true');
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 bg-gray-900 text-white rounded-xl shadow-xl p-4 flex items-center gap-3">
      <span className="text-2xl">🏓</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">Instalá Padelero en tu celu</p>
        <p className="text-xs text-gray-400">Accedé más rápido, sin abrir el browser</p>
      </div>
      <button
        onClick={handleInstall}
        className="shrink-0 bg-yellow-400 text-gray-900 text-xs font-bold px-3 py-2 rounded-lg"
      >
        Instalar
      </button>
      <button
        onClick={handleDismiss}
        className="shrink-0 text-gray-400 text-xs px-2 py-2"
        aria-label="Cerrar"
      >
        ✕
      </button>
    </div>
  );
}
