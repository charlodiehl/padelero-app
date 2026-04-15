// PAD-200: POST /api/clubs/:id/imports/confirm
// Confirma y ejecuta el import del CSV previamente parseado

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { CsvRow } from '@/lib/csv-parser'

interface ConfirmBody {
  archivoNombre: string
  adminId: string
  rows: CsvRow[]
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const clubId = params.id

  try {
    const body: ConfirmBody = await request.json()
    const { archivoNombre, adminId, rows } = body

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Sin filas para importar' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()

    // Crear el import job
    const { data: job, error: jobError } = await supabase
      .from('import_jobs')
      .insert({
        club_id: clubId,
        admin_id: adminId,
        estado: 'processing',
        total_filas: rows.length,
        filas_ok: 0,
        filas_error: 0,
        errores: [],
        archivo_nombre: archivoNombre,
      })
      .select()
      .single()

    if (jobError || !job) {
      throw new Error(`Error creando import job: ${jobError?.message}`)
    }

    // Procesar en background (fire-and-forget)
    processImport(job.id, clubId, rows).catch(err =>
      console.error('[CSV Import] Error en procesamiento:', err)
    )

    return NextResponse.json({
      jobId: job.id,
      estado: 'processing',
      message: 'Import iniciado. Consultá el estado con GET /api/clubs/:id/imports/:jobId',
    })
  } catch (err) {
    console.error('[CSV Confirm] Error:', err)
    return NextResponse.json({ error: 'Error iniciando el import' }, { status: 500 })
  }
}

async function processImport(jobId: string, clubId: string, rows: CsvRow[]) {
  const supabase = getSupabaseAdmin()
  const errores: { fila: number; error: string }[] = []
  let filasOk = 0
  let filasError = 0

  const BATCH_SIZE = 50

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE)

    for (const row of batch) {
      try {
        // Buscar si el usuario ya existe por email
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('email', row.email)
          .single()

        if (existingUser) {
          // Usuario existe → vincular al club (en tabla membresías si existiera)
          // Por ahora solo contamos como OK
          filasOk++
        } else {
          // Usuario no existe → crear invitación
          const { error: invError } = await supabase
            .from('import_invitations')
            .insert({
              import_job_id: jobId,
              email: row.email,
              nombre: `${row.nombre} ${row.apellido}`,
              enviado: false,
            })

          if (invError) {
            errores.push({ fila: row.fila, error: invError.message })
            filasError++
          } else {
            filasOk++
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error desconocido'
        errores.push({ fila: row.fila, error: msg })
        filasError++
      }
    }
  }

  // Actualizar job como done
  await supabase
    .from('import_jobs')
    .update({
      estado: filasError === rows.length ? 'failed' : 'done',
      filas_ok: filasOk,
      filas_error: filasError,
      errores,
      completed_at: new Date().toISOString(),
    })
    .eq('id', jobId)
}
