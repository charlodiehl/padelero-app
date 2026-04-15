export interface WeeklyReportResumen {
  reservas_total: number
  reservas_semana_anterior: number
  reservas_cambio_pct: number
  ingresos_total: number
  ingresos_semana_anterior: number
  ingresos_cambio_pct: number
  jugadores_unicos: number
}

export interface CanchaStats {
  cancha_id: string
  nombre: string
  horas_reservadas: number
  ingresos: number
  ocupacion_pct: number
}

export interface TopJugador {
  usuario_id: string
  total_reservas: number
}

export interface WeeklyReportDatos {
  resumen: WeeklyReportResumen
  por_cancha: CanchaStats[]
  top_jugadores: TopJugador[]
  proyeccion: {
    reservas_proxima_semana: number
    ingresos_proyectados: number
  }
  generado_at: string
  periodo: {
    inicio: string
    fin: string
  }
}

export interface WeeklyReport {
  id: string
  club_id: string
  semana_inicio: string
  semana_fin: string
  datos: WeeklyReportDatos
  pdf_url: string | null
  enviado_at: string | null
  created_at: string
}
