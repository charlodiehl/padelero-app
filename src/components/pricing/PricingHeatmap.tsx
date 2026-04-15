'use client';

import { HeatmapSlot } from '@/types/pricing';

interface Props {
  heatmap: HeatmapSlot[];
  canchas: Array<{ id: string; nombre: string; precio_base: number }>;
}

const HORAS = [
  '08:00','08:30','09:00','09:30','10:00','10:30',
  '11:00','11:30','12:00','12:30','13:00','13:30',
];
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function PricingHeatmap({ heatmap, canchas }: Props) {
  if (!heatmap.length) {
    return (
      <div className="text-center py-12 text-gray-400 text-sm">
        No hay datos de precios para esta semana.
      </div>
    );
  }

  // Agrupar por cancha
  const byCanchaId = heatmap.reduce<Record<string, HeatmapSlot[]>>((acc, slot) => {
    if (!acc[slot.cancha_id]) acc[slot.cancha_id] = [];
    acc[slot.cancha_id].push(slot);
    return acc;
  }, {});

  function cellColor(tipo: HeatmapSlot['tipo']): string {
    if (tipo === 'peak')   return 'bg-red-200 text-red-800';
    if (tipo === 'valley') return 'bg-blue-200 text-blue-800';
    return 'bg-green-100 text-green-800';
  }

  return (
    <div className="space-y-6 overflow-x-auto">
      {canchas.map((cancha) => {
        const slots = byCanchaId[cancha.id] ?? [];
        if (!slots.length) return null;

        return (
          <div key={cancha.id}>
            <h4 className="font-medium text-gray-800 mb-2 text-sm">
              {cancha.nombre}
              <span className="ml-2 text-gray-400 font-normal">
                (base: ${cancha.precio_base?.toLocaleString('es-AR')})
              </span>
            </h4>

            <table className="text-xs border-collapse">
              <thead>
                <tr>
                  <th className="w-14 pr-2 text-gray-400 font-normal text-right"></th>
                  {DIAS.map((d) => (
                    <th key={d} className="px-1 py-1 text-center text-gray-500 font-medium w-16">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HORAS.map((hora) => (
                  <tr key={hora}>
                    <td className="pr-2 text-right text-gray-400 py-0.5">{hora}</td>
                    {DIAS.map((dia) => {
                      const slot = slots.find(
                        (s) => s.dia_semana === dia && s.hora === hora
                      );
                      return (
                        <td key={dia} className="px-0.5 py-0.5">
                          {slot ? (
                            <div
                              className={`rounded px-1 py-0.5 text-center font-medium ${cellColor(slot.tipo)}`}
                              title={`$${slot.precio.toLocaleString('es-AR')}`}
                            >
                              ${Math.round(slot.precio / 1000)}K
                            </div>
                          ) : (
                            <div className="rounded px-1 py-0.5 text-center text-gray-200 bg-gray-50">
                              —
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Leyenda */}
            <div className="flex gap-3 mt-1.5 text-xs">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-red-200 inline-block" /> Hora pico
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-green-100 inline-block" /> Normal
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-blue-200 inline-block" /> Valle
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
