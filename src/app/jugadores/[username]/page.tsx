/**
 * /jugadores/:username — Perfil público de jugador
 *
 * SSR + metadata para indexación Google.
 * Sin login requerido — acceso público.
 *
 * Feature: PAD-39 (perfil base) + PAD-212 (estadísticas avanzadas)
 */

import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Trophy, Target, TrendingUp, User } from 'lucide-react';
import { PlayerEloChart } from '@/components/PlayerEloChart';
import { ShareButton } from './ShareButton';
import { ProfileTabs } from './ProfileTabs';
import type { PlayerProfile } from '@/app/api/jugadores/[username]/route';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';

interface Props {
  params: { username: string };
}

async function getPlayerProfile(username: string): Promise<PlayerProfile | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/jugadores/${encodeURIComponent(username)}`, {
      next: { revalidate: 60 }, // cache 1 min
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getPlayerProfile(params.username);
  if (!profile) {
    return { title: 'Jugador no encontrado — Padelero' };
  }
  const displayName = profile.email.split('@')[0];
  return {
    title: `${displayName} — Perfil de jugador | Padelero`,
    description: `${displayName} tiene ${profile.bestRating} puntos ELO, ${profile.stats.gamesPlayed} partidos jugados y un winrate del ${profile.stats.winrate}% en Padelero.app`,
    openGraph: {
      title: `${displayName} en Padelero`,
      description: `ELO: ${profile.bestRating} | ${profile.stats.wins}V ${profile.stats.losses}D`,
    },
  };
}

function getEloCategory(elo: number): { label: string; color: string } {
  if (elo >= 1600) return { label: 'Elite', color: 'text-purple-600 bg-purple-50' };
  if (elo >= 1400) return { label: 'Avanzado', color: 'text-blue-600 bg-blue-50' };
  if (elo >= 1300) return { label: 'Intermedio', color: 'text-emerald-600 bg-emerald-50' };
  if (elo >= 1200) return { label: 'Principiante', color: 'text-amber-600 bg-amber-50' };
  return { label: 'Iniciando', color: 'text-gray-600 bg-gray-100' };
}

function getInitials(email: string): string {
  const name = email.split('@')[0];
  const parts = name.split(/[._-]/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default async function PlayerProfilePage({ params }: Props) {
  const profile = await getPlayerProfile(params.username);

  if (!profile) {
    notFound();
  }

  const displayName = profile.email.split('@')[0];
  const initials = getInitials(profile.email);
  const eloCategory = getEloCategory(profile.bestRating);

  // Contenido del tab "Perfil" (server-rendered)
  const profileContent = (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard
          icon={<Trophy className="w-4 h-4 text-yellow-500" />}
          label="ELO"
          value={profile.bestRating.toString()}
          highlight
        />
        <StatCard
          icon={<Target className="w-4 h-4 text-blue-500" />}
          label="Partidos"
          value={profile.stats.gamesPlayed.toString()}
        />
        <StatCard
          icon={<TrendingUp className="w-4 h-4 text-emerald-500" />}
          label="Victorias"
          value={profile.stats.wins.toString()}
        />
        <StatCard
          icon={<User className="w-4 h-4 text-gray-400" />}
          label="Win%"
          value={`${profile.stats.winrate}%`}
          valueColor={
            profile.stats.winrate >= 60
              ? 'text-emerald-600'
              : profile.stats.winrate >= 40
              ? 'text-gray-700'
              : 'text-red-500'
          }
        />
      </div>

      {/* Gráfico ELO */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Evolución ELO — últimos 30 días</h2>
        <PlayerEloChart data={profile.eloHistory} height={120} />
      </div>

      {/* Historial de partidos */}
      {profile.recentMatches.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h2 className="text-sm font-semibold text-gray-700">Últimos partidos</h2>
          </div>
          <ul className="divide-y divide-gray-50">
            {profile.recentMatches.map((match) => (
              <li key={match.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      match.result === 'win' ? 'bg-emerald-500' : 'bg-red-400'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {match.result === 'win' ? 'Victoria' : 'Derrota'}
                      <span className="ml-2 text-xs text-gray-400 font-normal bg-gray-100 px-1.5 py-0.5 rounded">
                        {match.category}
                      </span>
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDate(match.date)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-800">
                    {match.eloAfter} ELO
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      match.eloChange >= 0 ? 'text-emerald-600' : 'text-red-500'
                    }`}
                  >
                    {match.eloChange >= 0 ? '+' : ''}{match.eloChange}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Sin partidos todavía */}
      {profile.recentMatches.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-400 text-sm">
          Todavía no hay partidos registrados.
        </div>
      )}

      {/* Clubs */}
      {profile.clubs.length > 1 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h2 className="text-sm font-semibold text-gray-700">Clubs</h2>
          </div>
          <ul className="divide-y divide-gray-50">
            {profile.clubs.map((club) => (
              <li key={club.clubId} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm text-gray-600 font-mono text-xs">{club.clubId.slice(0, 8)}…</p>
                  <p className="text-xs text-gray-400">Cat. {club.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-600">{club.eloRating}</p>
                  <p className="text-xs text-gray-400">{club.gamesPlayed} partidos</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Footer */}
      <p className="text-center text-xs text-gray-400 pb-4">
        Perfil público en{' '}
        <a href="/" className="text-emerald-600 hover:underline">Padelero.app</a>
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Avatar */}
              <div className="w-16 h-16 rounded-2xl bg-emerald-500 flex items-center justify-center text-white font-bold text-xl shrink-0">
                {initials}
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{displayName}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${eloCategory.color}`}>
                    {eloCategory.label}
                  </span>
                  <span className="text-sm text-gray-500">Cat. {profile.category}</span>
                </div>
              </div>
            </div>
            <ShareButton username={params.username} />
          </div>
        </div>
      </div>

      {/* Tabs: Perfil + Estadísticas */}
      <ProfileTabs userId={profile.userId} profileContent={profileContent} />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  highlight = false,
  valueColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
  valueColor?: string;
}) {
  return (
    <div className={`bg-white rounded-xl border p-3 text-center ${highlight ? 'border-emerald-200' : 'border-gray-100'} shadow-sm`}>
      <div className="flex justify-center mb-1">{icon}</div>
      <p className={`text-lg font-bold ${valueColor ?? (highlight ? 'text-emerald-600' : 'text-gray-800')}`}>
        {value}
      </p>
      <p className="text-xs text-gray-400">{label}</p>
    </div>
  );
}
