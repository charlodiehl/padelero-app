'use client';

import { useEffect, useRef } from 'react';
import { BadgeDefinition, RAREZA_COLORS, RAREZA_LABEL } from '@/types/badge';
import { X, Share2 } from 'lucide-react';

interface BadgeCelebrationModalProps {
  badge: BadgeDefinition | null;
  playerId?: string;
  onClose: () => void;
  onShare?: (slug: string) => void;
}

/** Confetti mínimo usando canvas para no añadir dependencias externas */
function useConfetti(active: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const pieces = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      r: Math.random() * 8 + 4,
      d: Math.random() * 80 + 20,
      color: ['#f59e0b', '#8b5cf6', '#3b82f6', '#10b981', '#ef4444'][Math.floor(Math.random() * 5)],
      vx: Math.random() * 2 - 1,
      vy: Math.random() * 3 + 2,
    }));

    let frame = 0;
    const MAX_FRAMES = 120;

    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > canvas.height) {
          p.y = -10;
          p.x = Math.random() * canvas.width;
        }
      });
      frame++;
      if (frame < MAX_FRAMES) {
        rafRef.current = requestAnimationFrame(draw);
      }
    }

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active]);

  return canvasRef;
}

export function BadgeCelebrationModal({
  badge,
  playerId,
  onClose,
  onShare,
}: BadgeCelebrationModalProps) {
  const canvasRef = useConfetti(!!badge);

  if (!badge) return null;

  const colorClass = RAREZA_COLORS[badge.rareza];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      {/* Confetti canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Modal */}
      <div className={`relative z-10 rounded-3xl border-2 p-8 max-w-sm w-full mx-4 text-center shadow-2xl ${colorClass}`}
           style={{ background: 'white' }}>
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">
          ¡Nuevo logro desbloqueado!
        </p>

        <div className="text-8xl my-4">{badge.icono_emoji}</div>

        <h2 className="text-2xl font-extrabold text-gray-900 mb-1">{badge.nombre}</h2>

        <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full mb-3 ${colorClass}`}>
          {RAREZA_LABEL[badge.rareza]}
        </span>

        <p className="text-gray-600 text-sm mb-6">{badge.descripcion}</p>

        <div className="flex gap-3 justify-center">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Ver logros
          </button>
          {playerId && onShare && (
            <button
              onClick={() => onShare(badge.slug)}
              className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium flex items-center gap-2 hover:bg-blue-700"
            >
              <Share2 className="w-4 h-4" />
              Compartir
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
