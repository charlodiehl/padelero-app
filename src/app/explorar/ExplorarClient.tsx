'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Search, MapPin, List, Map as MapIcon, SlidersHorizontal, X, Star, Phone, ExternalLink } from 'lucide-react';
import type { ClubMapItem } from '@/app/api/clubs/map/route';

// Leaflet solo en cliente (no SSR)
const MapaLeaflet = dynamic(() => import('@/components/MapaLeaflet'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-xl">
      <div className="text-gray-500 text-sm">Cargando mapa...</div>
    </div>
  ),
});

type ViewMode = 'map' | 'list';

interface Filters {
  ciudad: string;
  disponibleHoy: boolean;
  precioMax: string;
  tipo: string;
}

export default function ExplorarClient() {
  const [clubs, setClubs] = useState<ClubMapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [selectedClub, setSelectedClub] = useState<ClubMapItem | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<Filters>({
    ciudad: '',
    disponibleHoy: false,
    precioMax: '',
    tipo: '',
  });

  const fetchClubs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.ciudad) params.set('ciudad', filters.ciudad);
      if (filters.disponibleHoy) params.set('disponible_hoy', 'true');
      if (filters.precioMax) params.set('precio_max', filters.precioMax);
      if (filters.tipo) params.set('tipo', filters.tipo);

      const res = await fetch(`/api/clubs/map?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setClubs(data.clubs ?? []);
      }
    } catch (e) {
      console.error('Error cargando clubes:', e);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchClubs();
  }, [fetchClubs]);

  // Filtro por búsqueda de texto (client-side)
  const filteredClubs = clubs.filter(club => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      club.nombre.toLowerCase().includes(q) ||
      club.direccion.toLowerCase().includes(q) ||
      (club.ciudad ?? '').toLowerCase().includes(q) ||
      (club.barrio ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <a href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Padelero</span>
            </a>
            <nav className="hidden md:flex items-center gap-6">
              <a href="/buscar" className="text-gray-600 hover:text-gray-900 text-sm">Lista</a>
              <a href="/explorar" className="text-blue-600 font-medium text-sm">Mapa</a>
            </nav>
          </div>
        </div>
      </header>

      {/* Search + Controls Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 sticky top-16 z-20">
        <div className="max-w-7xl mx-auto flex items-center gap-3">
          {/* Buscador */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por club, ciudad o barrio..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="w-4 h-4 text-gray-400" />
              </button>
            )}
          </div>

          {/* Toggle mapa/lista */}
          <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('map')}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm ${viewMode === 'map' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <MapIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Mapa</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <List className="w-4 h-4" />
              <span className="hidden sm:inline">Lista</span>
            </button>
          </div>

          {/* Filtros */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg ${showFilters ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filtros</span>
            {(filters.ciudad || filters.disponibleHoy || filters.precioMax || filters.tipo) && (
              <span className="w-2 h-2 bg-blue-600 rounded-full" />
            )}
          </button>
        </div>

        {/* Panel de filtros */}
        {showFilters && (
          <div className="max-w-7xl mx-auto mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200 flex flex-wrap gap-3">
            <div className="flex-1 min-w-[150px]">
              <label className="block text-xs font-medium text-gray-700 mb-1">Ciudad</label>
              <input
                type="text"
                placeholder="ej. Buenos Aires"
                value={filters.ciudad}
                onChange={e => setFilters(f => ({ ...f, ciudad: e.target.value }))}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex-1 min-w-[150px]">
              <label className="block text-xs font-medium text-gray-700 mb-1">Precio máximo/hora</label>
              <input
                type="number"
                placeholder="ej. 30000"
                value={filters.precioMax}
                onChange={e => setFilters(f => ({ ...f, precioMax: e.target.value }))}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex-1 min-w-[150px]">
              <label className="block text-xs font-medium text-gray-700 mb-1">Tipo de cancha</label>
              <select
                value={filters.tipo}
                onChange={e => setFilters(f => ({ ...f, tipo: e.target.value }))}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Todos</option>
                <option value="indoor">Cubierta</option>
                <option value="outdoor">Descubierta</option>
              </select>
            </div>
            <div className="flex items-end pb-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.disponibleHoy}
                  onChange={e => setFilters(f => ({ ...f, disponibleHoy: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm text-gray-700">Disponible hoy</span>
              </label>
            </div>
            {(filters.ciudad || filters.disponibleHoy || filters.precioMax || filters.tipo) && (
              <div className="flex items-end">
                <button
                  onClick={() => setFilters({ ciudad: '', disponibleHoy: false, precioMax: '', tipo: '' })}
                  className="text-sm text-gray-500 hover:text-gray-700 underline"
                >
                  Limpiar
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden" style={{ height: 'calc(100vh - 120px)' }}>
        {viewMode === 'map' ? (
          <>
            {/* Map */}
            <div className="flex-1 relative">
              {loading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                  <div className="text-gray-500">Cargando clubes...</div>
                </div>
              ) : (
                <MapaLeaflet
                  clubs={filteredClubs}
                  onClubClick={setSelectedClub}
                  selectedClubId={selectedClub?.id}
                />
              )}

              {/* Count overlay */}
              <div className="absolute top-4 left-4 bg-white rounded-lg shadow px-3 py-2 text-sm text-gray-700 z-10">
                <span className="font-semibold">{filteredClubs.length}</span> clubes encontrados
              </div>
            </div>

            {/* Sidebar de club seleccionado */}
            {selectedClub && (
              <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto flex-shrink-0">
                <ClubSidebar club={selectedClub} onClose={() => setSelectedClub(null)} />
              </div>
            )}
          </>
        ) : (
          /* Vista lista */
          <div className="flex-1 overflow-y-auto p-4">
            <div className="max-w-7xl mx-auto">
              <p className="text-sm text-gray-600 mb-4">
                {loading ? 'Cargando...' : `${filteredClubs.length} clubes encontrados`}
              </p>
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="h-48 bg-gray-200 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredClubs.map(club => (
                    <ClubCardMap key={club.id} club={club} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ClubSidebar({ club, onClose }: { club: ClubMapItem; onClose: () => void }) {
  return (
    <div className="p-5">
      <div className="flex items-start justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900 leading-tight">{club.nombre}</h2>
        <button onClick={onClose} className="ml-2 text-gray-400 hover:text-gray-600">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 text-gray-600 text-sm mb-3">
        <MapPin className="w-4 h-4 shrink-0 text-gray-400" />
        <span>{club.direccion}</span>
      </div>

      {club.rating_promedio > 0 && (
        <div className="flex items-center gap-1.5 text-sm mb-3">
          <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
          <span className="font-medium">{club.rating_promedio.toFixed(1)}</span>
          <span className="text-gray-500">({club.total_reviews} reseñas)</span>
        </div>
      )}

      {club.precio_base > 0 && (
        <div className="bg-gray-50 rounded-lg p-3 mb-4">
          <p className="text-sm text-gray-500">Precio por hora desde</p>
          <p className="text-xl font-bold text-gray-900">${club.precio_base.toLocaleString('es-AR')}</p>
        </div>
      )}

      <div className={`rounded-lg p-3 mb-4 ${club.canchas_disponibles_hoy > 0 ? 'bg-green-50' : 'bg-red-50'}`}>
        <p className={`text-sm font-medium ${club.canchas_disponibles_hoy > 0 ? 'text-green-700' : 'text-red-600'}`}>
          {club.canchas_disponibles_hoy > 0
            ? `✓ ${club.canchas_disponibles_hoy} cancha${club.canchas_disponibles_hoy > 1 ? 's' : ''} disponible${club.canchas_disponibles_hoy > 1 ? 's' : ''} hoy`
            : 'Sin disponibilidad hoy'}
        </p>
        {club.total_canchas > 0 && (
          <p className="text-xs text-gray-500 mt-0.5">{club.total_canchas} cancha{club.total_canchas > 1 ? 's' : ''} en total</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <a
          href={`/club/${club.slug}`}
          className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          Ver club completo
        </a>
        {club.telefono && (
          <a
            href={`tel:${club.telefono}`}
            className="flex items-center justify-center gap-2 w-full border border-gray-300 hover:bg-gray-50 text-gray-700 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Phone className="w-4 h-4" />
            Llamar
          </a>
        )}
      </div>

      {club.distancia_km && (
        <p className="text-xs text-gray-400 mt-3 text-center">
          A {club.distancia_km.toFixed(1)} km de tu ubicación
        </p>
      )}
    </div>
  );
}

function ClubCardMap({ club }: { club: ClubMapItem }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-gray-900 text-sm leading-tight">{club.nombre}</h3>
        {club.rating_promedio > 0 && (
          <div className="flex items-center gap-1 bg-yellow-50 px-2 py-0.5 rounded-full shrink-0 ml-2">
            <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
            <span className="text-xs font-medium text-yellow-700">{club.rating_promedio.toFixed(1)}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 text-gray-500 text-xs mb-3">
        <MapPin className="w-3 h-3 shrink-0" />
        <span className="line-clamp-1">{club.direccion}</span>
      </div>

      <div className="flex items-center justify-between mb-3">
        {club.precio_base > 0 && (
          <span className="text-sm font-semibold text-gray-900">
            ${club.precio_base.toLocaleString('es-AR')}/h
          </span>
        )}
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
          club.canchas_disponibles_hoy > 0
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-500'
        }`}>
          {club.canchas_disponibles_hoy > 0 ? `${club.canchas_disponibles_hoy} disponible${club.canchas_disponibles_hoy > 1 ? 's' : ''}` : 'Sin disponibilidad'}
        </span>
      </div>

      <a
        href={`/club/${club.slug}`}
        className="flex items-center justify-center gap-1.5 w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-xs font-medium transition-colors"
      >
        <ExternalLink className="w-3 h-3" />
        Ver club
      </a>
    </div>
  );
}
