'use client';

import { useEffect, useState } from 'react';
import { PricingHeatmapSlot } from '@/types/pricing';

interface Props {
  clubId: string;
}

const DIAS_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const HORAS = ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00',
               '15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'];

function nivelColor(nivel: string): string {
  switch (nivel) {
    case 'alto':   return 'bg-red-500 text-white';
    case 'medio':  return 'bg-yellow-400 text-gray-900';
    case 'bajo':   return 'bg-green-400 text-gray-900';
    default:       return 'bg-gray-100 text-gray-500';
  }
}

export default function PricingHeatmap({ clubId }: Props) {
  const [slots, setSlots] = useState<PricingHeatmapSlot[]>([]);
  const [semana, setSemana] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/clubs/${clubId}/pricing-heatmap?semana=${semana}`)
      .then(r => r.json())
      .then(d => { setSlots(d.slots ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [clubId, semana]);

  // Organizar por día y hora
  const grid: Record<string, Record<string, PricingHeatmapSlot>> = {};
  for (const slot of slots) {
    if (!grid[slot.dia]) grid[slot.dia] = {};
    grid[slot.dia][slot.hora] = slot;
  }
  const dias = Object.keys(grid).sort();

  function prevSemana() {
    const d = new Date(semana + 'T00:00:00');
    d.setDate(d.getDate() - 7);
    setSemana(d.toISOString().slice(0, 10));
  }
  function nextSemana() {
    const d = new Date(semana + 'T00:00:00');
    d.setDate(d.getDate() + 7);
    setSemana(d.toISOString().slice(0, 10));
  }

  return (
    <div className="overflow-auto">
      {/* Navegación de semana */}
      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={prevSemana}
          className="px-3 py-1 rounded border border-gray-300 hover:bg-gray-100 text-sm"
        >
          ← Semana anterior
        </button>
        <span className="text-sm font-medium text-gray-700">
          Semana del {semana}
        </span>
        <button
          onClick={nextSemana}
          className="px-3 py-1 rounded border border-gray-300 hover:bg-gray-100 text-sm"
        >
          Semana siguiente →
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-500">Cargando heatmap...</div>
      ) : (
        <table className="text-xs border-collapse w-full">
          <thead>
            <tr>
              <th className="p-2 text-left text-gray-500 font-medium">Hora</th>
              {dias.map((dia, i) => (
                <th key={dia} className="p-2 text-center text-gray-600 font-medium min-w-[80px]">
                  <div>{DIAS_LABELS[i % 7]}</div>
                  <div className="text-gray-400 font-normal">{dia.slice(5)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HORAS.map(hora => (
              <tr key={hora} className="border-t border-gray-100">
                <td className="p-2 text-gray-500 font-mono">{hora}</td>
                {dias.map(dia => {
                  const slot = grid[dia]?.[hora];
                  if (!slot) return <td key={dia} className="p-1"><div className="w-full h-8 bg-gray-100 rounded" /></td>;
                  return (
                    <td key={dia} className="p-1">
                      <div
                        className={`w-full h-8 rounded flex items-center justify-center font-medium text-xs ${nivelColor(slot.nivel)}`}
                        title={`${dia} ${hora} — $${slot.precio.toLocaleString('es-AR')}`}
                      >
                        ${slot.precio.toLocaleString('es-AR')}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Leyenda */}
      <div className="flex gap-4 mt-3 text-xs text-gray-600">
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-green-400" /> Precio bajo
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-yellow-400" /> Precio medio
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-red-500" /> Precio alto
        </div>
      </div>
    </div>
  );
}
