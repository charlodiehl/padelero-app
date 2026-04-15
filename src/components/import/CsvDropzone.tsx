'use client'

import { useCallback, useState } from 'react'

interface CsvDropzoneProps {
  onFile: (file: File) => void
  loading?: boolean
}

export default function CsvDropzone({ onFile, loading }: CsvDropzoneProps) {
  const [dragging, setDragging] = useState(false)

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) onFile(file)
    },
    [onFile]
  )

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFile(file)
  }

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
        dragging ? 'border-green-500 bg-green-50' : 'border-gray-300 bg-gray-50 hover:border-gray-400'
      }`}
    >
      <input
        type="file"
        accept=".csv"
        className="hidden"
        id="csv-upload"
        onChange={handleChange}
        disabled={loading}
      />
      <label htmlFor="csv-upload" className="cursor-pointer">
        <div className="text-4xl mb-3">📂</div>
        {loading ? (
          <p className="text-gray-600">Procesando archivo...</p>
        ) : (
          <>
            <p className="font-semibold text-gray-700">
              Arrastrá tu archivo CSV aquí
            </p>
            <p className="text-sm text-gray-500 mt-1">
              o hacé clic para seleccionarlo
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Máximo 1000 jugadores · Solo archivos .csv
            </p>
          </>
        )}
      </label>
    </div>
  )
}
