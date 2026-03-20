export interface Club {
  id: string;
  name: string;
  city: string;
  province: string;
  ig?: string;
  wa?: string;
  phone?: string;
  website?: string;
  address?: string;
  rating: number;
  status: string;
  source: string;
  // Extended fields for search functionality
  amenities?: Amenity[];
  courts?: Court[];
}

export interface Amenity {
  id: string;
  name: string;
  icon: string;
}

export interface Court {
  id: string;
  type: 'indoor' | 'outdoor';
  surface: string;
  available: boolean;
}

export interface FilterState {
  province: string | null;
  city: string | null;
  minRating: number | null;
  hasAvailableCourts: boolean | null;
  amenities: string[];
  searchQuery: string;
}

export const AMENITIES_OPTIONS = [
  { id: 'parking', name: 'Estacionamiento', icon: 'Parking' },
  { id: 'lockers', name: 'Vestuarios', icon: 'ShowerHead' },
  { id: 'showers', name: 'Duchas', icon: 'Droplets' },
  { id: 'cafe', name: 'Cafetería', icon: 'Coffee' },
  { id: 'proshop', name: 'Pro Shop', icon: 'ShoppingBag' },
  { id: 'wifi', name: 'WiFi', icon: 'Wifi' },
  { id: 'lighting', name: 'Iluminación', icon: 'Lightbulb' },
  { id: 'parking_covered', name: 'Estacionamiento Cubierto', icon: 'Car' },
] as const;

export const COURT_TYPES = [
  { id: 'indoor', name: 'Cubierta' },
  { id: 'outdoor', name: 'Descubierta' },
] as const;
