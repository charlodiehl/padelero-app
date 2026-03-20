'use client';

import { useState, useEffect } from 'react';
import { FilterState, AMENITIES_OPTIONS, COURT_TYPES } from '@/types/club';
import { ChevronDown, Star, MapPin, Filter, X } from 'lucide-react';

interface FilterSidebarProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  provinces: string[];
  cities: string[];
  resultCount: number;
  isOpen: boolean;
  onClose: () => void;
}

export function FilterSidebar({
  filters,
  onFilterChange,
  provinces,
  cities,
  resultCount,
  isOpen,
  onClose,
}: FilterSidebarProps) {
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    const newFilters = { ...localFilters, [key]: value };
    
    // Reset city when province changes
    if (key === 'province') {
      newFilters.city = null;
    }
    
    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  const toggleAmenity = (amenityId: string) => {
    const currentAmenities = localFilters.amenities;
    const newAmenities = currentAmenities.includes(amenityId)
      ? currentAmenities.filter(id => id !== amenityId)
      : [...currentAmenities, amenityId];
    updateFilter('amenities', newAmenities);
  };

  const clearFilters = () => {
    const reset: FilterState = {
      province: null,
      city: null,
      minRating: null,
      hasAvailableCourts: null,
      amenities: [],
      searchQuery: localFilters.searchQuery,
    };
    setLocalFilters(reset);
    onFilterChange(reset);
  };

  const hasActiveFilters = 
    localFilters.province || 
    localFilters.city || 
    localFilters.minRating || 
    localFilters.hasAvailableCourts || 
    localFilters.amenities.length > 0;

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Header with clear button */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Filtros</h2>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            Limpiar todo
          </button>
        )}
      </div>

      {/* Province */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <MapPin className="w-4 h-4 inline mr-1" />
          Provincia
        </label>
        <select
          value={localFilters.province ?? ''}
          onChange={(e) => updateFilter('province', e.target.value || null)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
        >
          <option value="">Todas las provincias</option>
          {provinces.map(province => (
            <option key={province} value={province}>{province}</option>
          ))}
        </select>
      </div>

      {/* City */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ciudad
        </label>
        <select
          value={localFilters.city ?? ''}
          onChange={(e) => updateFilter('city', e.target.value || null)}
          disabled={!localFilters.province}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm disabled:bg-gray-100 disabled:text-gray-500"
        >
          <option value="">Todas las ciudades</option>
          {cities.map(city => (
            <option key={city} value={city}>{city}</option>
          ))}
        </select>
      </div>

      {/* Min Rating */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <Star className="w-4 h-4 inline mr-1" />
          Rating mínimo
        </label>
        <div className="flex gap-2">
          {[7, 8, 8.5, 9].map(rating => (
            <button
              key={rating}
              onClick={() => updateFilter('minRating', localFilters.minRating === rating ? null : rating)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                localFilters.minRating === rating
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {rating}+
            </button>
          ))}
        </div>
      </div>

      {/* Available Courts */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Disponibilidad
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={localFilters.hasAvailableCourts === true}
            onChange={(e) => updateFilter('hasAvailableCourts', e.target.checked ? true : null)}
            className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
          />
          <span className="text-sm text-gray-700">Solo con canchas disponibles</span>
        </label>
      </div>

      {/* Amenities */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Amenities
        </label>
        <div className="space-y-2">
          {AMENITIES_OPTIONS.map(amenity => (
            <label
              key={amenity.id}
              className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded transition-colors"
            >
              <input
                type="checkbox"
                checked={localFilters.amenities.includes(amenity.id)}
                onChange={() => toggleAmenity(amenity.id)}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">{amenity.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Results count */}
      <div className="pt-4 border-t border-gray-200">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-900">{resultCount}</span> club{resultCount !== 1 ? 'es' : ''} encontrado{resultCount !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-72 shrink-0">
        <div className="sticky top-4 bg-white rounded-xl border border-gray-200 p-5">
          <FilterContent />
        </div>
      </aside>

      {/* Mobile drawer */}
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={onClose}
          />
          <div className="fixed inset-y-0 left-0 w-80 bg-white z-50 p-5 overflow-y-auto lg:hidden">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Filtros</h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterContent />
          </div>
        </>
      )}
    </>
  );
}
