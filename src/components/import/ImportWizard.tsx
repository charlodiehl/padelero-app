'use client'

import { useState, useCallback } from 'react'
import CsvDropzone from './CsvDropzone'

interface PreviewRow {
  fila: number
  nombre: string
  apellido: string
  email: string
  telefono: string
  nivel?: string
  fecha_vencimiento_membresia?: string
}

interface RowError {
  fila: number
  error: string
  raw: string
}

interface PreviewResult {
  archivoNombre: string
  totalFilas: number
  filasOk: number
  filasError: number
  preview: PreviewRow[]
  errores: RowError[]
  _rows: PreviewRow[]
}

interface ImportJob {
  jobId: string
  estado: string
}

type Step = 1 | 2 | 3 | 4 | 5

interface ImportWizardProps {
  clubId: string
  adminId?: string
}

const CSV_TEMPLATE = `nombre,apellido,email,telefono,nivel,fecha_vencimiento_membresia
Juan,Pérez,juan@email.com,+541112345678,intermedio,2026-12-31
María,García,maria@email.com,+541198765432,,`

export default function ImportWizard({ clubId, adminId = 'demo-admin' }: ImportWizardProps) {
  const [step, setStep] = useState<Step>(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [job, setJob] = useState<ImportJob | null>(null)
  const [jobStatus, setJobStatus] = useState<Record<string, unknown> | null>(null)

  // Step 1 → 2: subir y previsualizar
  const handleFile = useCallback(async (file: File) => {
    setError(null)
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`/api/clubs/${clubId}/imports/preview`, {
        method: 'POST',
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Error procesando el archivo')
        return
      }
      setPreview(data)
      setStep(2)
    } catch {
      setError('Error de red al subir el archivo')
    } finally {
      setLoading(false)
    }
  }, [clubId])

  // Step 3: confirmación
  const handleConfirm = async () => {
    if (!preview) return
    setError(null)
    setLoading(true)
    try {
      const res = await fetch(`/api/clubs/${clubId}/imports/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          archivoNombre: preview.archivoNombre,
          adminId,
          rows: preview._rows,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Error iniciando el import')
        return
      }
      setJob(data)
      setStep(4)
      // Polling para progreso
      pollStatus(data.jobId)
    } catch {
      setError('Error de red al confirmar')
    } finally {
      setLoading(false)
    }
  }

  const pollStatus = async (jobId: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/clubs/${clubId}/imports/${jobId}`)
        const data = await res.json()
        if (res.ok && data.job) {
          setJobStatus(data.job)
          if (data.job.estado === 'done' || data.job.estado === 'failed') {
            clearInterval(interval)
            setStep(5)
          }
        }
      } catch {
        // ignorar errores de polling
      }
    }, 2000)
    // Timeout: parar después de 5 minutos
    setTimeout(() => clearInterval(interval), 5 * 60 * 1000)
  }

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'template-jugadores.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const reset = () => {
    setStep(1)
    setPreview(null)
    setJob(null)
    setJobStatus(null)
    setError(null)
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Steps indicator */}
      <div className="flex items-center justify-between mb-8">
        {[
          { n: 1, label: 'Subir archivo' },
          { n: 2, label: 'Preview' },
          { n: 3, label: 'Confirmar' },
          { n: 4, label: 'Importando' },
          { n: 5, label: 'Resultado' },
        ].map(({ n, label }) => (
          <div key={n} className="flex flex-col items-center flex-1">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mb-1 ${
                step > n
                  ? 'bg-green-500 text-white'
                  : step === n
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {step > n ? '✓' : n}
            </div>
            <span className="text-xs text-gray-500 text-center hidden sm:block">{label}</span>
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Step 1: Subir */}
      {step === 1 && (
        <div>
          <h2 className="text-xl font-bold mb-2 text-gray-800">Subir archivo CSV</h2>
          <p className="text-gray-500 text-sm mb-4">
            Importá la base de jugadores de tu club. Máximo 1000 jugadores por importación.
          </p>
          <CsvDropzone onFile={handleFile} loading={loading} />
          <div className="mt-4 text-center">
            <button
              onClick={downloadTemplate}
              className="text-sm text-blue-600 hover:underline"
            >
              📥 Descargar template CSV
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Preview */}
      {step === 2 && preview && (
        <div>
          <h2 className="text-xl font-bold mb-2 text-gray-800">Preview de datos</h2>
          <div className="flex gap-4 mb-4 text-sm">
            <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full">
              ✅ {preview.filasOk} correctos
            </span>
            {preview.filasError > 0 && (
              <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full">
                ❌ {preview.filasError} con errores
              </span>
            )}
          </div>

          {/* Tabla de preview */}
          <div className="overflow-x-auto rounded-lg border border-gray-200 mb-4">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-3 py-2 text-gray-600">Fila</th>
                  <th className="text-left px-3 py-2 text-gray-600">Nombre</th>
                  <th className="text-left px-3 py-2 text-gray-600">Email</th>
                  <th className="text-left px-3 py-2 text-gray-600">Nivel</th>
                </tr>
              </thead>
              <tbody>
                {preview.preview.map(row => (
                  <tr key={row.fila} className="border-t border-gray-100">
                    <td className="px-3 py-2 text-gray-400">{row.fila}</td>
                    <td className="px-3 py-2">{row.nombre} {row.apellido}</td>
                    <td className="px-3 py-2 text-gray-500">{row.email}</td>
                    <td className="px-3 py-2 text-gray-500">{row.nivel || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.totalFilas > 10 && (
            <p className="text-xs text-gray-400 mb-4">
              Mostrando 10 de {preview.totalFilas} filas
            </p>
          )}

          {/* Errores */}
          {preview.errores.length > 0 && (
            <div className="mb-4">
              <h3 className="font-semibold text-red-700 mb-2 text-sm">Errores por fila:</h3>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {preview.errores.map(e => (
                  <div key={e.fila} className="text-xs bg-red-50 border border-red-100 rounded px-3 py-1">
                    <span className="font-mono text-red-400">Fila {e.fila}:</span>{' '}
                    <span className="text-red-700">{e.error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={reset}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
            >
              ← Volver
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={preview.filasOk === 0}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Continuar →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Confirmación */}
      {step === 3 && preview && (
        <div>
          <h2 className="text-xl font-bold mb-2 text-gray-800">Confirmar importación</h2>
          <div className="bg-gray-50 rounded-xl p-6 mb-6 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Archivo:</span>
              <span className="font-medium">{preview.archivoNombre}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Jugadores a importar:</span>
              <span className="font-bold text-blue-700">{preview.filasOk}</span>
            </div>
            {preview.filasError > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Filas con errores (se saltan):</span>
                <span className="font-medium text-red-600">{preview.filasError}</span>
              </div>
            )}
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Los jugadores nuevos recibirán una invitación por email para activar su cuenta en Padelero.
            Los que ya tienen cuenta quedarán vinculados automáticamente.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
            >
              ← Volver
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60"
            >
              {loading ? 'Procesando...' : '🚀 Importar jugadores'}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Progreso */}
      {step === 4 && (
        <div className="text-center py-8">
          <div className="text-5xl mb-4">⚙️</div>
          <h2 className="text-xl font-bold mb-2 text-gray-800">Importando jugadores...</h2>
          <p className="text-gray-500 text-sm mb-6">
            Esto puede tardar unos segundos. No cerrés esta ventana.
          </p>
          <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
            <div className="bg-blue-600 h-3 rounded-full animate-pulse w-2/3 transition-all duration-500" />
          </div>
          {jobStatus && typeof jobStatus === 'object' && 'filas_ok' in jobStatus && (
            <p className="text-sm text-gray-500">
              {String(jobStatus.filas_ok)} procesados...
            </p>
          )}
        </div>
      )}

      {/* Step 5: Resultado */}
      {step === 5 && jobStatus && typeof jobStatus === 'object' && (
        <div>
          <div className="text-center mb-6">
            <div className="text-5xl mb-3">
              {'estado' in jobStatus && jobStatus.estado === 'done' ? '🎉' : '⚠️'}
            </div>
            <h2 className="text-xl font-bold text-gray-800">
              {'estado' in jobStatus && jobStatus.estado === 'done'
                ? 'Import completado'
                : 'Import finalizado con errores'}
            </h2>
          </div>

          <div className="bg-gray-50 rounded-xl p-6 mb-6 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Jugadores importados:</span>
              <span className="font-bold text-green-600">
                {'filas_ok' in jobStatus ? String(jobStatus.filas_ok) : '0'}
              </span>
            </div>
            {'filas_error' in jobStatus && Number(jobStatus.filas_error) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Filas con error:</span>
                <span className="font-medium text-red-600">{String(jobStatus.filas_error)}</span>
              </div>
            )}
          </div>

          {'errores' in jobStatus && Array.isArray(jobStatus.errores) && jobStatus.errores.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold text-red-700 mb-2 text-sm">Errores:</h3>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {(jobStatus.errores as Array<{ fila: number; error: string }>).map((e, i) => (
                  <div key={i} className="text-xs bg-red-50 border border-red-100 rounded px-3 py-1">
                    <span className="font-mono text-red-400">Fila {e.fila}:</span>{' '}
                    <span className="text-red-700">{e.error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={reset}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Nueva importación
          </button>
        </div>
      )}
    </div>
  )
}
