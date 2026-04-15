'use client';

/**
 * ProfileTabs — Navegación entre tab Perfil y tab Estadísticas.
 * Feature: PAD-212
 */

import { useState } from 'react';
import { BarChart2, User } from 'lucide-react';
import { StatsTab } from './StatsTab';

interface Props {
  userId: string;
  profileContent: React.ReactNode;
}

type Tab = 'perfil' | 'estadisticas';

export function ProfileTabs({ userId, profileContent }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('perfil');

  return (
    <div>
      {/* Tab bar */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 flex gap-1">
          <button
            onClick={() => setActiveTab('perfil')}
            className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'perfil'
                ? 'border-emerald-500 text-emerald-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <User className="w-4 h-4" />
            Perfil
          </button>
          <button
            onClick={() => setActiveTab('estadisticas')}
            className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'estadisticas'
                ? 'border-emerald-500 text-emerald-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Estadísticas
          </button>
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {activeTab === 'perfil' ? (
          <>{profileContent}</>
        ) : (
          <StatsTab userId={userId} />
        )}
      </div>
    </div>
  );
}
