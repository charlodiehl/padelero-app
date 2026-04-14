'use client';

import { useState, useEffect } from 'react';
import { Download, Eye, QrCode, TrendingUp, Scan } from 'lucide-react';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';

interface CanchaQR {
  cancha_id: string;
  cancha_nombre: string;
  qr_slug: string;
  total_scans: number;
  total_converted: number;
  conversion_rate: number | null;
  scans_7d: number;
  scans_30d: number;
  last_scan_at: string | null;
}

interface AnalyticsResponse {
  canchas: CanchaQR[];
  totals: {
    total_scans: number;
    total_converted: number;
    scans_7d: number;
    scans_30d: number;
  };
}

// En producción esto vendría del contexto de auth; acá usamos un club de ejemplo.
const DEMO_CLUB_ID = '7a30b65f-c9bc-4ff2-9497-c5fb0e262b10';

export default function QRCodesPage() {
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/clubs/${DEMO_CLUB_ID}/qr-analytics`)
      .then((r) => r.json())
      .then(setAnalytics)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const downloadQR = (slug: string, format: 'png' | 'svg') => {
    window.open(`/api/canchas/${slug}/qr?format=${format}`, '_blank');
  };

  const previewLanding = (slug: string) => {
    window.open(`/reservar/cancha/${slug}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 h-16">
            <QrCode className="w-5 h-5 text-emerald-600" />
            <h1 className="text-xl font-bold text-gray-900">QR de mis canchas</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* Totales */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              label="Scans totales"
              value={analytics.totals.total_scans}
              icon={<Scan className="w-4 h-4" />}
            />
            <StatCard
              label="Scans últimos 7 días"
              value={analytics.totals.scans_7d}
              icon={<TrendingUp className="w-4 h-4" />}
              accent
            />
            <StatCard
              label="Scans últimos 30 días"
              value={analytics.totals.scans_30d}
              icon={<TrendingUp className="w-4 h-4" />}
            />
            <StatCard
              label="Conversiones totales"
              value={analytics.totals.total_converted}
              icon={<TrendingUp className="w-4 h-4" />}
            />
          </div>
        )}

        {/* Cards por cancha */}
        {loading && (
          <div className="text-center py-12 text-gray-400">Cargando QRs...</div>
        )}

        {!loading && analytics?.canchas.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <QrCode className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No hay canchas con QR generado todavía.</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {analytics?.canchas.map((cancha) => (
            <CanchaQRCard
              key={cancha.cancha_id}
              cancha={cancha}
              onDownload={downloadQR}
              onPreview={previewLanding}
            />
          ))}
        </div>

        {/* Instrucciones */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
          <h3 className="font-semibold text-emerald-800 mb-2">¿Cómo usarlo?</h3>
          <ol className="text-sm text-emerald-700 space-y-1 list-decimal list-inside">
            <li>Descargá el QR en PNG (impresión A5/A4) o SVG (impresión profesional).</li>
            <li>Pegá el QR en la pared o estructura de cada cancha.</li>
            <li>Los jugadores lo escanean y ven la página de reserva directamente.</li>
            <li>Cada scan queda registrado — podés ver la conversión en tiempo real.</li>
          </ol>
        </div>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  accent = false,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-xl p-4 border ${accent ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-gray-100'}`}>
      <div className={`flex items-center gap-2 mb-2 ${accent ? 'text-emerald-600' : 'text-gray-400'}`}>
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${accent ? 'text-emerald-700' : 'text-gray-900'}`}>
        {value.toLocaleString('es-AR')}
      </p>
    </div>
  );
}

function CanchaQRCard({
  cancha,
  onDownload,
  onPreview,
}: {
  cancha: CanchaQR;
  onDownload: (slug: string, format: 'png' | 'svg') => void;
  onPreview: (slug: string) => void;
}) {
  const qrUrl = `${APP_URL}/api/canchas/${cancha.qr_slug}/qr`;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col gap-4">
      {/* QR image preview */}
      <div className="flex items-center justify-between gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/canchas/${cancha.qr_slug}/qr`}
          alt={`QR ${cancha.cancha_nombre}`}
          className="w-24 h-24 rounded-lg border border-gray-100"
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">{cancha.cancha_nombre}</p>
          <p className="text-xs text-gray-400 font-mono mt-0.5 truncate">{cancha.qr_slug}</p>
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <MiniStat label="Total scans" value={cancha.total_scans} />
        <MiniStat label="Últimos 7d" value={cancha.scans_7d} accent />
        <MiniStat
          label="Conversión"
          value={cancha.conversion_rate !== null ? `${cancha.conversion_rate}%` : '—'}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => onPreview(cancha.qr_slug)}
          className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          Vista previa
        </button>
        <button
          onClick={() => onDownload(cancha.qr_slug, 'png')}
          className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          PNG
        </button>
        <button
          onClick={() => onDownload(cancha.qr_slug, 'svg')}
          className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-50 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          SVG
        </button>
      </div>
    </div>
  );
}

function MiniStat({ label, value, accent = false }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={`rounded-lg p-2 ${accent ? 'bg-emerald-50' : 'bg-gray-50'}`}>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`font-bold text-sm ${accent ? 'text-emerald-700' : 'text-gray-800'}`}>
        {typeof value === 'number' ? value.toLocaleString('es-AR') : value}
      </p>
    </div>
  );
}
