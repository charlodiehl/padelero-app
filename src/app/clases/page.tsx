'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ClassCard } from '@/components/ClassCard';
import { ClaseCard, ClaseFilterState, NivelClase, CategoriaClase } from '@/types/clases';
import Link from 'next/link';

const NIVELES: { value: NivelClase; label: string }[] = [
  { value: 'principiante', label: 'Principiante' },
  { value: 'intermedio', label: 'Intermedio' },
  { value: 'avanzado', label: 'Avanzado' },
  { value: 'todos', label: 'Todos los niveles' },
];

const CATEGORIAS: { value: CategoriaClase; label: string }[] = [
  { value: 'tecnica', label: 'Técnica' },
  { value: 'tactica', label: 'Táctica' },
  { value: 'fisica', label: 'Física' },
  { value: 'open', label: 'Open' },
];

// Mock data for development (replace with real API call)
const MOCK_CLASES: ClaseCard[] = [
  {
    id: '1',
    nombre: 'Iniciación al Pádel',
    descripcion: 'Clase para jugadores que quieren comenzar desde cero.',
    nivel: 'principiante',
    categoria: 'tecnica',
    fecha_inicio: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
    fecha_fin: new Date(Date.now() + 2 * 24 * 3600 * 1000 + 90 * 60000).toISOString(),
    duracion_min: 90,
    precio_ars: 8000,
    capacidad_max: 8,
    inscriptos_count: 5,
    instructor: {
      id: 'i1',
      nombre: 'Martín García',
      foto_url: null,
      rating_promedio: 4.8,
      especialidad: 'Técnica básica',
    },
    club_nombre: 'Pádel Club Palermo',
    club_id: 'c1',
    estado: 'programada',
  },
  {
    id: '2',
    nombre: 'Táctica Avanzada',
    descripcion: 'Mejorá tu juego con estrategias de pared y posicionamiento.',
    nivel: 'avanzado',
    categoria: 'tactica',
    fecha_inicio: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
    fecha_fin: new Date(Date.now() + 3 * 24 * 3600 * 1000 + 60 * 60000).toISOString(),
    duracion_min: 60,
    precio_ars: 12000,
    capacidad_max: 4,
    inscriptos_count: 4,
    instructor: {
      id: 'i2',
      nombre: 'Laura Fernández',
      foto_url: null,
      rating_promedio: 4.9,
      especialidad: 'Táctica y estrategia',
    },
    club_nombre: 'Club Deportivo Belgrano',
    club_id: 'c2',
    estado: 'programada',
  },
  {
    id: '3',
    nombre: 'Preparación Física para Pádel',
    descripcion: 'Trabajá la velocidad, resistencia y agilidad específica para el pádel.',
    nivel: 'todos',
    categoria: 'fisica',
    fecha_inicio: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
    fecha_fin: new Date(Date.now() + 5 * 24 * 3600 * 1000 + 60 * 60000).toISOString(),
    duracion_min: 60,
    precio_ars: 6500,
    capacidad_max: 10,
    inscriptos_count: 3,
    instructor: {
      id: 'i3',
      nombre: 'Diego Torres',
      foto_url: null,
      rating_promedio: 4.6,
      especialidad: 'Preparación física',
    },
    club_nombre: 'Pádel Club Palermo',
    club_id: 'c1',
    estado: 'programada',
  },
];

export default function ClasesPage() {
  const [clases, setClases] = useState<ClaseCard[]>(MOCK_CLASES);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<ClaseFilterState>({
    nivel: null,
    categoria: null,
    club_id: null,
    instructor_id: null,
    fecha_desde: null,
    precio_max: null,
    searchQuery: '',
  });

  const fetchClases = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.nivel) params.set('nivel', filters.nivel);
      if (filters.categoria) params.set('categoria', filters.categoria);
      if (filters.club_id) params.set('club_id', filters.club_id);
      if (filters.fecha_desde) params.set('fecha_desde', filters.fecha_desde);
      if (filters.precio_max) params.set('precio_max', String(filters.precio_max));
      if (filters.searchQuery) params.set('q', filters.searchQuery);

      const res = await fetch(`/api/classes?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        // Map API response to ClaseCard format
        if (json.data && json.data.length > 0) {
          setClases(json.data);
        }
        // Fall back to mock data if no results yet (tables not seeded)
      }
    } catch {
      // Keep mock data on error
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchClases();
  }, [fetchClases]);

  const activeFiltersCount = [
    filters.nivel,
    filters.categoria,
    filters.club_id,
    filters.fecha_desde,
    filters.precio_max,
  ].filter(Boolean).length;

  function clearFilters() {
    setFilters({
      nivel: null,
      categoria: null,
      club_id: null,
      instructor_id: null,
      fecha_desde: null,
      precio_max: null,
      searchQuery: '',
    });
  }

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
              <Link href="/buscar" className="text-gray-600 hover:text-gray-900">Buscar clubs</Link>
              <Link href="/clases" className="text-primary-600 font-medium">Clases</Link>
              <a href="#" className="text-gray-600 hover:text-gray-900">Mis reservas</a>
            </nav>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Title */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Clases y Entrenamientos</h1>
          <p className="text-gray-500 mt-1">Encontrá clases de pádel con los mejores instructores</p>
        </div>

        {/* Search and filter bar */}
        <div className="flex gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar clases..."
              value={filters.searchQuery}
              onChange={e => setFilters(prev => ({ ...prev, searchQuery: e.target.value }))}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg text-sm font-medium transition-colors ${
              showFilters || activeFiltersCount > 0
                ? 'bg-primary-50 border-primary-300 text-primary-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filtros
            {activeFiltersCount > 0 && (
              <span className="bg-primary-600 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900">Filtros</h3>
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
                >
                  <X className="w-4 h-4" />
                  Limpiar
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Nivel */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nivel</label>
                <select
                  value={filters.nivel ?? ''}
                  onChange={e => setFilters(prev => ({ ...prev, nivel: (e.target.value as NivelClase) || null }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Todos los niveles</option>
                  {NIVELES.map(n => (
                    <option key={n.value} value={n.value}>{n.label}</option>
                  ))}
                </select>
              </div>

              {/* Categoría */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                <select
                  value={filters.categoria ?? ''}
                  onChange={e => setFilters(prev => ({ ...prev, categoria: (e.target.value as CategoriaClase) || null }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Todas</option>
                  {CATEGORIAS.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              {/* Fecha */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Desde</label>
                <input
                  type="date"
                  value={filters.fecha_desde ?? ''}
                  onChange={e => setFilters(prev => ({ ...prev, fecha_desde: e.target.value || null }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Precio máximo */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Precio máximo (ARS)</label>
                <input
                  type="number"
                  placeholder="Sin límite"
                  value={filters.precio_max ?? ''}
                  onChange={e => setFilters(prev => ({ ...prev, precio_max: e.target.value ? Number(e.target.value) : null }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 h-48 animate-pulse" />
            ))}
          </div>
        ) : clases.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500 text-lg">No hay clases disponibles con esos filtros</p>
            <button onClick={clearFilters} className="mt-3 text-primary-600 font-medium">
              Ver todas las clases
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4">{clases.length} clases disponibles</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {clases.map(clase => (
                <ClassCard key={clase.id} clase={clase} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
