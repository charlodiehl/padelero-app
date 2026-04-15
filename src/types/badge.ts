// PAD-216: Logros y Badges

export type BadgeCategoria = 'partidos' | 'elo' | 'torneos' | 'social' | 'club';
export type BadgeRareza = 'common' | 'rare' | 'epic' | 'legendary';

export interface BadgeDefinition {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  icono_emoji: string;
  categoria: BadgeCategoria;
  criterio: BadgeCriterio;
  rareza: BadgeRareza;
  created_at: string;
}

export interface BadgeCriterio {
  tipo: string;
  valor: number;
}

export interface PlayerBadge {
  id: string;
  jugador_id: string;
  badge_id: string;
  earned_at: string;
  notificado: boolean;
  badge?: BadgeDefinition;
}

/** Badge enriquecido: ganado con fecha, o bloqueado con progreso */
export interface BadgeWithProgress {
  badge: BadgeDefinition;
  earned: boolean;
  earned_at?: string;
  progress?: number;   // ej. 7 de 10 → 7
  total?: number;      // ej. 10
}

export const RAREZA_COLORS: Record<BadgeRareza, string> = {
  common:    'bg-gray-100 border-gray-300 text-gray-600',
  rare:      'bg-blue-50 border-blue-300 text-blue-700',
  epic:      'bg-purple-50 border-purple-300 text-purple-700',
  legendary: 'bg-yellow-50 border-yellow-400 text-yellow-700',
};

export const RAREZA_GLOW: Record<BadgeRareza, string> = {
  common:    '',
  rare:      'shadow-blue-200',
  epic:      'shadow-purple-200',
  legendary: 'shadow-yellow-200',
};

export const RAREZA_LABEL: Record<BadgeRareza, string> = {
  common:    'Común',
  rare:      'Raro',
  epic:      'Épico',
  legendary: 'Legendario',
};

export const CATEGORIA_LABEL: Record<BadgeCategoria, string> = {
  partidos: 'Partidos',
  elo:      'ELO',
  torneos:  'Torneos',
  social:   'Social',
  club:     'Club',
};
