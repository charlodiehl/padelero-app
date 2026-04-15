// PAD-200: Parser de CSV para importación de jugadores

export interface CsvRow {
  fila: number
  nombre: string
  apellido: string
  email: string
  telefono: string
  nivel?: string
  fecha_vencimiento_membresia?: string
}

export interface CsvRowError {
  fila: number
  error: string
  raw: string
}

export interface CsvParseResult {
  rows: CsvRow[]
  errors: CsvRowError[]
  totalFilas: number
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_NIVELES = ['principiante', 'intermedio', 'avanzado', 'profesional']

function parseDate(val: string): boolean {
  if (!val) return true // opcional
  const d = new Date(val)
  return !isNaN(d.getTime())
}

export function parseCsv(text: string): CsvParseResult {
  const lines = text.split(/\r?\n/).filter(l => l.trim())
  const rows: CsvRow[] = []
  const errors: CsvRowError[] = []

  // Saltar header
  const dataLines = lines.slice(1)

  if (dataLines.length > 1000) {
    // Solo procesar hasta 1000
    dataLines.splice(1000)
  }

  for (let i = 0; i < dataLines.length; i++) {
    const fila = i + 2 // fila 1 = header
    const line = dataLines[i]
    const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''))

    const [nombre, apellido, email, telefono, nivel, fecha_vencimiento_membresia] = cols

    const rowErrors: string[] = []

    if (!nombre) rowErrors.push('nombre requerido')
    if (!apellido) rowErrors.push('apellido requerido')
    if (!email) rowErrors.push('email requerido')
    else if (!EMAIL_REGEX.test(email)) rowErrors.push('email inválido')
    if (!telefono) rowErrors.push('teléfono requerido')
    if (nivel && !VALID_NIVELES.includes(nivel.toLowerCase())) {
      rowErrors.push(`nivel inválido (debe ser: ${VALID_NIVELES.join(', ')})`)
    }
    if (fecha_vencimiento_membresia && !parseDate(fecha_vencimiento_membresia)) {
      rowErrors.push('fecha_vencimiento_membresia inválida (formato: YYYY-MM-DD)')
    }

    if (rowErrors.length > 0) {
      errors.push({ fila, error: rowErrors.join('; '), raw: line })
    } else {
      rows.push({
        fila,
        nombre,
        apellido,
        email,
        telefono,
        nivel: nivel?.toLowerCase() || undefined,
        fecha_vencimiento_membresia: fecha_vencimiento_membresia || undefined,
      })
    }
  }

  return { rows, errors, totalFilas: dataLines.length }
}
