'use client';

import { useState, useMemo } from 'react';
import { OpenMatch } from '@/types/open-match';
import { openMatches, ciudades, filterOpenMatches } from '@/data/open-matches';
import { OpenMatchCard } from '@/components/OpenMatchCard';
import { JoinMatchModal } from '@/components/JoinMatchModal';
import { SlidersHorizontal, X } from 'lucide-react';

type ModalidadFilter = 'todos' | 'amistoso' | 'competitivo';

export default function PartidosPage() {
  const [selectedMatch, setSelectedMatch] = useState<OpenMatch | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [modalidad, setModalidad] = useState<ModalidadFilter>('todos');
  const [soloDisponibles, setSoloDisponibles] = useState(true);
  const [ciudad, setCiudad] = useState('');

  const filteredMatches = useMemo(() => {
    return filterOpenMatches(openMatches, {
      modalidad: modalidad === 'todos' ? null : modalidad,
      soloDisponibles,
      ciudad: ciudad || undefined,
    });
  }, [modalidad, soloDisponibles, ciudad]);

  function handleJoin(match: OpenMatch) {
    setSelectedMatch(null);
    setJoinSuccess(
      match.moderacion_activa
        ? `¡Solicitud enviada para ${match.club_nombre}! El organizador te confirmará pronto.`
        : `¡Te uniste a ${match.club_nombre}! Recibirás la confirmación por WhatsApp.`
    );
    setTimeout(() => setJoinSuccess(null), 5000);
  }

  const activeFiltersCount = [
    modalidad !== 'todos',
    !soloDisponibles,
    ciudad !== '',
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Padelero</span>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <a href="/buscar" className="text-gray-600 hover:text-gray-900">Buscar</a>
              <a href="/partidos" className="text-primary-600 font-medium">Encontrá partido</a>
              <a href="#" className="text-gray-600 hover:text-gray-900">Mis reservas</a>
              <a href="#" className="text-gray-600 hover:text-gray-900">Perfil</a>
            </nav>
            {/* Mobile nav */}
            <nav className="flex md:hidden items-center gap-4">
              <a href="/buscar" className="text-sm text-gray-600">Buscar</a>
              <a href="/partidos" className="text-sm text-primary-600 font-medium">Partidos</a>
            </nav>
          </div>
        </div>
      </header>

      {/* Success toast */}
      {joinSuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium max-w-sm text-center">
          {joinSuccess}
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Hero */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Encontrá partido</h1>
          <p className="text-gray-500 text-sm">
            Uníte a partidos abiertos cerca tuyo y completá tu cuarteto
          </p>
        </div>

        {/* Filters bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-semibold text-gray-700">Filtros</span>
              {activeFiltersCount > 0 && (
                <span className="text-xs bg-primary-600 text-white px-1.5 py-0.5 rounded-full">
                  {activeFiltersCount}
                </span>
              )}
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="text-xs text-primary-600 font-medium"
            >
              {showFilters ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          {/* Quick toggles always visible */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setModalidad('todos')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                modalidad === 'todos'
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setModalidad('amistoso')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                modalidad === 'amistoso'
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
              }`}
            >
              Amistoso
            </button>
            <button
              onClick={() => setModalidad('competitivo')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                modalidad === 'competitivo'
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
              }`}
            >
              Competitivo
            </button>
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border border-gray-300 bg-white cursor-pointer hover:border-gray-400">
              <input
                type="checkbox"
                checked={soloDisponibles}
                onChange={(e) => setSoloDisponibles(e.target.checked)}
                className="w-4 h-4 accent-primary-600"
              />
              Solo con lugares
            </label>
          </div>

          {/* Extended filters */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Ciudad</label>
                <select
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                >
                  <option value="">Todas las ciudades</option>
                  {ciudades.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                {activeFiltersCount > 0 && (
                  <button
                    onClick={() => {
                      setModalidad('todos');
                      setSoloDisponibles(true);
                      setCiudad('');
                    }}
                    className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700 font-medium"
                  >
                    <X className="w-4 h-4" /> Limpiar filtros
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-600">
            {filteredMatches.length} partido{filteredMatches.length !== 1 ? 's' : ''} encontrado
            {filteredMatches.length !== 1 ? 's' : ''}
          </p>
        </div>

        {filteredMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMatches.map((match) => (
              <OpenMatchCard
                key={match.id}
                match={match}
                onJoin={(m) => setSelectedMatch(m)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
            <div className="text-4xl mb-3">🎾</div>
            <p className="text-gray-600 font-medium mb-1">No hay partidos disponibles</p>
            <p className="text-sm text-gray-400">Probá ajustando los filtros</p>
          </div>
        )}

        {/* CTA: open own match */}
        <div className="mt-8 bg-primary-600 rounded-2xl p-6 text-white text-center">
          <h2 className="text-xl font-bold mb-2">¿Tenés cancha y te faltan jugadores?</h2>
          <p className="text-primary-100 text-sm mb-4">
            Abrí tu reserva y encontrá compañeros para completar el partido
          </p>
          <button
            className="bg-white text-primary-700 font-semibold px-6 py-2.5 rounded-xl hover:bg-primary-50 transition-colors"
            onClick={() => alert('Próximamente: flujo de reserva con opción de abrir partido')}
          >
            Abrir mi partido
          </button>
        </div>
      </main>

      {/* Join modal */}
      {selectedMatch && (
        <JoinMatchModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onConfirm={handleJoin}
        />
      )}
    </div>
  );
}
