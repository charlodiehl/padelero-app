'use client';

import { useState, useEffect, useCallback } from 'react';
import { Copy, Share2, Gift, Users, Trophy, CheckCircle, Clock, QrCode } from 'lucide-react';

interface ReferralStats {
  codigo: string | null;
  referidos: { total: number; pendientes: number; completados: number };
  creditos: { ganados_ars: number; disponibles_ars: number };
}

interface LeaderboardEntry {
  posicion: number;
  alias: string;
  referidos_completados: number;
  creditos_ganados_ars: number;
}

interface Props {
  userId: string;
}

export function ReferidosSection({ userId }: Props) {
  const [stats, setStats]           = useState<ReferralStats | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [link, setLink]             = useState('');
  const [whatsappText, setWhatsappText] = useState('');
  const [copiado, setCopiado]       = useState(false);
  const [cargando, setCargando]     = useState(true);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [statsRes, codeRes, lbRes] = await Promise.all([
        fetch(`/api/referrals/my-stats?userId=${userId}`),
        fetch(`/api/referrals/my-code?userId=${userId}`),
        fetch('/api/referrals/leaderboard'),
      ]);

      const statsData = await statsRes.json();
      const codeData  = await codeRes.json();
      const lbData    = await lbRes.json();

      setStats(statsData);
      setLink(codeData.link ?? '');
      setWhatsappText(codeData.whatsappText ?? '');
      setLeaderboard(lbData.leaderboard ?? []);
    } catch (err) {
      console.error('Error cargando referidos:', err);
    } finally {
      setCargando(false);
    }
  }, [userId]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const copiarLink = async () => {
    await navigator.clipboard.writeText(link);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const compartirWhatsApp = () => {
    window.open(`https://wa.me/?text=${whatsappText}`, '_blank');
  };

  const compartirNativo = async () => {
    if (navigator.share) {
      await navigator.share({
        title: '¡Jugá pádel conmigo!',
        text: '¡Registrate en Padelero y los dos ganamos $500 de crédito para canchas! 🎾',
        url: link,
      });
    } else {
      copiarLink();
    }
  };

  if (cargando) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Banner principal */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-500 rounded-2xl p-6 text-white">
        <div className="flex items-start gap-4">
          <Gift className="w-10 h-10 flex-shrink-0 mt-1" />
          <div>
            <h2 className="text-xl font-bold mb-1">Invitá amigos y ganá $500 de crédito</h2>
            <p className="text-green-100 text-sm">
              Cuando tu amigo se registra con tu link y completa su primera reserva,
              los dos reciben $500 ARS de crédito para canchas en Padelero.
            </p>
          </div>
        </div>
      </div>

      {/* Link y código */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 mb-3">Tu link personal</h3>
        <div className="flex gap-2 mb-2">
          <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 truncate font-mono">
            {link || 'Generando tu link...'}
          </div>
          <button
            onClick={copiarLink}
            className="flex items-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
          >
            <Copy className="w-4 h-4" />
            {copiado ? '¡Copiado!' : 'Copiar'}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            onClick={compartirWhatsApp}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Share2 className="w-4 h-4" />
            Compartir por WhatsApp
          </button>
          <button
            onClick={compartirNativo}
            className="flex items-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
            title="Compartir"
          >
            <QrCode className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          Código: <span className="font-mono font-bold tracking-widest text-gray-700">{stats?.codigo ?? '------'}</span>
        </p>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-5 h-5 text-blue-600" />}
          label="Invitados"
          value={stats?.referidos.total ?? 0}
          bg="bg-blue-50"
        />
        <StatCard
          icon={<Clock className="w-5 h-5 text-orange-500" />}
          label="Pendientes"
          value={stats?.referidos.pendientes ?? 0}
          bg="bg-orange-50"
        />
        <StatCard
          icon={<CheckCircle className="w-5 h-5 text-green-600" />}
          label="Completados"
          value={stats?.referidos.completados ?? 0}
          bg="bg-green-50"
        />
        <StatCard
          icon={<Gift className="w-5 h-5 text-purple-600" />}
          label="Crédito disponible"
          value={`$${stats?.creditos.disponibles_ars ?? 0}`}
          bg="bg-purple-50"
        />
      </div>

      {/* Cómo funciona */}
      <div className="bg-gray-50 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-3">¿Cómo funciona?</h3>
        <ol className="space-y-2 text-sm text-gray-600">
          <li className="flex gap-2"><span className="font-bold text-green-600">1.</span> Compartí tu link con amigos jugadores de pádel</li>
          <li className="flex gap-2"><span className="font-bold text-green-600">2.</span> Tu amigo se registra usando tu link</li>
          <li className="flex gap-2"><span className="font-bold text-green-600">3.</span> Cuando completa su primera reserva, ambos reciben $500 ARS de crédito</li>
          <li className="flex gap-2"><span className="font-bold text-green-600">4.</span> El crédito se aplica automáticamente en la próxima reserva</li>
        </ol>
        <p className="text-xs text-gray-400 mt-3">
          * Los créditos vencen a los 90 días. Máximo 20 referidos por usuario.
        </p>
      </div>

      {/* Leaderboard */}
      {leaderboard.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <h3 className="font-semibold text-gray-900">Top referentes del mes</h3>
          </div>
          <div className="space-y-3">
            {leaderboard.map((entry) => (
              <div key={entry.posicion} className="flex items-center gap-3">
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                  ${entry.posicion === 1 ? 'bg-yellow-100 text-yellow-700'
                  : entry.posicion === 2 ? 'bg-gray-100 text-gray-600'
                  : entry.posicion === 3 ? 'bg-orange-100 text-orange-600'
                  : 'bg-gray-50 text-gray-500'}`}
                >
                  {entry.posicion}
                </span>
                <span className="flex-1 text-sm text-gray-700 font-medium">{entry.alias}</span>
                <span className="text-sm text-green-600 font-semibold">
                  {entry.referidos_completados} amigos
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  bg,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  bg: string;
}) {
  return (
    <div className={`${bg} rounded-xl p-4`}>
      <div className="mb-2">{icon}</div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
