'use client';

import { useState, useMemo } from 'react';
import { FilterState } from '@/types/club';
import { clubs, provinces, getCitiesByProvince, filterClubs } from '@/data/clubs';
import { ClubCard } from '@/components/ClubCard';
import { FilterSidebar } from '@/components/FilterSidebar';
import { SearchBar } from '@/components/SearchBar';
import { Filter, LayoutGrid, List } from 'lucide-react';

type ViewMode = 'grid' | 'list';

export default function BuscarPage() {
  const [filters, setFilters] = useState<FilterState>({
    province: null,
    city: null,
    minRating: null,
    hasAvailableCourts: null,
    amenities: [],
    searchQuery: '',
  });
  
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const cities = useMemo(() => {
    return getCitiesByProvince(filters.province);
  }, [filters.province]);

  const filteredClubs = useMemo(() => {
    return filterClubs(clubs, {
      province: filters.province,
      city: filters.city,
      minRating: filters.minRating,
      hasAvailableCourts: filters.hasAvailableCourts,
      amenities: filters.amenities,
      searchQuery: filters.searchQuery,
    });
  }, [filters]);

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
              <a href="/buscar" className="text-primary-600 font-medium">Buscar</a>
              <a href="/partidos" className="text-gray-600 hover:text-gray-900">Encontrá partido</a>
              <a href="#" className="text-gray-600 hover:text-gray-900">Mis reservas</a>
              <a href="#" className="text-gray-600 hover:text-gray-900">Perfil</a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search Section */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Encontrá tu club de pádel</h1>
          <SearchBar
            value={filters.searchQuery}
            onChange={(value) => setFilters(prev => ({ ...prev, searchQuery: value }))}
            placeholder="Buscar por nombre, ciudad o dirección..."
          />
        </div>

        <div className="flex gap-6">
          {/* Filters Sidebar */}
          <FilterSidebar
            filters={filters}
            onFilterChange={setFilters}
            provinces={provinces}
            cities={cities}
            resultCount={filteredClubs.length}
            isOpen={isMobileFiltersOpen}
            onClose={() => setIsMobileFiltersOpen(false)}
          />

          {/* Results */}
          <div className="flex-1">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                {/* Mobile filter button */}
                <button
                  onClick={() => setIsMobileFiltersOpen(true)}
                  className="lg:hidden flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <Filter className="w-4 h-4" />
                  Filtros
                </button>
                
                <span className="text-sm text-gray-600 hidden sm:inline">
                  {filteredClubs.length} resultado{filteredClubs.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* View mode toggle */}
              <div className="flex items-center gap-1 bg-white border border-gray-300 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Clubs Grid/List */}
            {filteredClubs.length > 0 ? (
              <div className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                  : 'space-y-4'
              }>
                {filteredClubs.map(club => (
                  <ClubCard key={club.id} club={club} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                <p className="text-gray-500 mb-2">No se encontraron clubes</p>
                <p className="text-sm text-gray-400">Probá ajustando los filtros o la búsqueda</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
