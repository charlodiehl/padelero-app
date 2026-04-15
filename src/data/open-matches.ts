import { OpenMatch } from '@/types/open-match';

export const openMatches: OpenMatch[] = [
  {
    id: 'om-1',
    reserva_id: 'res-1',
    organizador_id: 'user-1',
    organizador_nombre: 'Martín García',
    organizador_elo: 1450,
    club_id: '910c97b3-209b-4c08-8acc-84e3a338baef',
    club_nombre: 'Padel Korn La Cotona',
    club_direccion: 'Av. Hipólito Yrigoyen 28929',
    club_ciudad: 'Alejandro Korn',
    cancha_nombre: 'Cancha 1',
    fecha: '2026-04-17',
    hora_inicio: '19:00',
    hora_fin: '20:30',
    nivel_elo_min: 1300,
    nivel_elo_max: 1600,
    modalidad: 'amistoso',
    precio_por_jugador_ars: 5000,
    lugares_totales: 4,
    jugadores_confirmados: 2,
    jugadores: [
      {
        id: 'omp-1',
        open_match_id: 'om-1',
        jugador_id: 'user-1',
        nombre: 'Martín García',
        elo: 1450,
        estado: 'confirmado',
        joined_at: '2026-04-15T10:00:00Z',
      },
      {
        id: 'omp-2',
        open_match_id: 'om-1',
        jugador_id: 'user-2',
        nombre: 'Lucas Fernández',
        elo: 1380,
        estado: 'confirmado',
        joined_at: '2026-04-15T11:30:00Z',
      },
    ],
    estado: 'abierto',
    moderacion_activa: false,
    lat: -34.985,
    lng: -58.492,
    created_at: '2026-04-15T10:00:00Z',
  },
  {
    id: 'om-2',
    reserva_id: 'res-2',
    organizador_id: 'user-3',
    organizador_nombre: 'Diego Ramírez',
    organizador_elo: 1650,
    club_id: 'club-2',
    club_nombre: 'Club Deportivo Palermo',
    club_direccion: 'Av. del Libertador 4567',
    club_ciudad: 'Buenos Aires',
    cancha_nombre: 'Cancha 3',
    fecha: '2026-04-17',
    hora_inicio: '20:00',
    hora_fin: '21:30',
    nivel_elo_min: 1500,
    nivel_elo_max: 1800,
    modalidad: 'competitivo',
    precio_por_jugador_ars: 7500,
    lugares_totales: 4,
    jugadores_confirmados: 3,
    jugadores: [
      {
        id: 'omp-3',
        open_match_id: 'om-2',
        jugador_id: 'user-3',
        nombre: 'Diego Ramírez',
        elo: 1650,
        estado: 'confirmado',
        joined_at: '2026-04-15T09:00:00Z',
      },
      {
        id: 'omp-4',
        open_match_id: 'om-2',
        jugador_id: 'user-4',
        nombre: 'Sebastián Torres',
        elo: 1720,
        estado: 'confirmado',
        joined_at: '2026-04-15T09:30:00Z',
      },
      {
        id: 'omp-5',
        open_match_id: 'om-2',
        jugador_id: 'user-5',
        nombre: 'Carlos López',
        elo: 1580,
        estado: 'confirmado',
        joined_at: '2026-04-15T10:15:00Z',
      },
    ],
    estado: 'abierto',
    moderacion_activa: true,
    lat: -34.573,
    lng: -58.446,
    created_at: '2026-04-15T09:00:00Z',
  },
  {
    id: 'om-3',
    reserva_id: 'res-3',
    organizador_id: 'user-6',
    organizador_nombre: 'Ana Belén Suárez',
    organizador_elo: 1200,
    club_id: 'club-3',
    club_nombre: 'Padel Center Quilmes',
    club_direccion: 'Av. Mitre 1230',
    club_ciudad: 'Quilmes',
    cancha_nombre: 'Cancha 2',
    fecha: '2026-04-18',
    hora_inicio: '09:00',
    hora_fin: '10:30',
    nivel_elo_min: 1000,
    nivel_elo_max: 1400,
    modalidad: 'amistoso',
    precio_por_jugador_ars: 4000,
    lugares_totales: 4,
    jugadores_confirmados: 1,
    jugadores: [
      {
        id: 'omp-6',
        open_match_id: 'om-3',
        jugador_id: 'user-6',
        nombre: 'Ana Belén Suárez',
        elo: 1200,
        estado: 'confirmado',
        joined_at: '2026-04-15T14:00:00Z',
      },
    ],
    estado: 'abierto',
    moderacion_activa: false,
    lat: -34.720,
    lng: -58.255,
    created_at: '2026-04-15T14:00:00Z',
  },
  {
    id: 'om-4',
    reserva_id: 'res-4',
    organizador_id: 'user-7',
    organizador_nombre: 'Pablo Moreno',
    organizador_elo: 1550,
    club_id: 'club-4',
    club_nombre: 'Arena Padel San Isidro',
    club_direccion: 'Av. Libertad 890',
    club_ciudad: 'San Isidro',
    cancha_nombre: 'Cancha Premium 1',
    fecha: '2026-04-16',
    hora_inicio: '18:00',
    hora_fin: '19:30',
    nivel_elo_min: 1400,
    nivel_elo_max: 1700,
    modalidad: 'competitivo',
    precio_por_jugador_ars: 6500,
    lugares_totales: 4,
    jugadores_confirmados: 4,
    jugadores: [
      {
        id: 'omp-7',
        open_match_id: 'om-4',
        jugador_id: 'user-7',
        nombre: 'Pablo Moreno',
        elo: 1550,
        estado: 'confirmado',
        joined_at: '2026-04-14T16:00:00Z',
      },
    ],
    estado: 'completo',
    moderacion_activa: false,
    lat: -34.471,
    lng: -58.514,
    created_at: '2026-04-14T16:00:00Z',
  },
];

export const ciudades = [...new Set(openMatches.map((m) => m.club_ciudad))].sort();

export function filterOpenMatches(
  matches: OpenMatch[],
  filters: {
    modalidad?: string | null;
    soloDisponibles?: boolean;
    eloMin?: number | null;
    eloMax?: number | null;
    ciudad?: string;
  }
): OpenMatch[] {
  return matches.filter((m) => {
    if (filters.soloDisponibles && m.jugadores_confirmados >= m.lugares_totales) return false;
    if (filters.modalidad && m.modalidad !== filters.modalidad) return false;
    if (filters.ciudad && m.club_ciudad !== filters.ciudad) return false;
    if (filters.eloMin != null && m.nivel_elo_max < filters.eloMin) return false;
    if (filters.eloMax != null && m.nivel_elo_min > filters.eloMax) return false;
    return true;
  });
}
