// PAD-200: POST /api/clubs/:id/imports/preview
// Sube CSV, parsea y devuelve preview + errores (sin persistir)

import { NextRequest, NextResponse } from 'next/server'
import { parseCsv } from '@/lib/csv-parser'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'Archivo requerido' }, { status: 400 })
    }

    const ext = file.name.split('.').pop()?.toLowerCase()
    if (!['csv'].includes(ext ?? '')) {
      return NextResponse.json(
        { error: 'Solo se aceptan archivos CSV' },
        { status: 400 }
      )
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'El archivo no puede superar 5 MB' },
        { status: 400 }
      )
    }

    const text = await file.text()
    const result = parseCsv(text)

    if (result.totalFilas > 1000) {
      return NextResponse.json(
        { error: 'Máximo 1000 jugadores por importación' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      clubId: params.id,
      archivoNombre: file.name,
      totalFilas: result.totalFilas,
      filasOk: result.rows.length,
      filasError: result.errors.length,
      preview: result.rows.slice(0, 10),
      errores: result.errors,
      // Pasar filas para el confirm (en producción esto iría en cache/session)
      _rows: result.rows,
    })
  } catch (err) {
    console.error('[CSV Preview] Error:', err)
    return NextResponse.json({ error: 'Error procesando el archivo' }, { status: 500 })
  }
}
