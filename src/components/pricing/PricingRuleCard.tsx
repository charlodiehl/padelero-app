'use client';

import { Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { PricingRule, TIPO_LABELS, TIPO_COLORS, DIAS_LABELS } from '@/types/pricing';

interface Props {
  rule: PricingRule;
  onEdit: (rule: PricingRule) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, activa: boolean) => void;
}

export default function PricingRuleCard({ rule, onEdit, onDelete, onToggle }: Props) {
  const tipoLabel = TIPO_LABELS[rule.tipo] ?? rule.tipo;
  const tipoColor = TIPO_COLORS[rule.tipo] ?? 'bg-gray-100 text-gray-700';

  const diasLabel = rule.dias_semana?.length
    ? rule.dias_semana.map((d) => DIAS_LABELS[d]).join(', ')
    : 'Todos los días';

  const horariosLabel =
    rule.hora_inicio && rule.hora_fin
      ? `${rule.hora_inicio.slice(0, 5)} - ${rule.hora_fin.slice(0, 5)}`
      : 'Todo el día';

  const precioLabel =
    rule.tipo === 'advance' || rule.tipo === 'surge'
      ? `${rule.porcentaje_ajuste && rule.porcentaje_ajuste > 0 ? '+' : ''}${rule.porcentaje_ajuste ?? 0}%`
      : `$${rule.precio_ars.toLocaleString('es-AR')}`;

  return (
    <div
      className={`bg-white border rounded-xl p-4 flex items-start gap-4 shadow-sm transition-opacity ${
        rule.activa ? '' : 'opacity-50'
      }`}
    >
      {/* Prioridad */}
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600">
        {rule.prioridad}
      </div>

      {/* Info principal */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-gray-900 truncate">{rule.nombre}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${tipoColor}`}>
            {tipoLabel}
          </span>
        </div>

        <div className="mt-1 text-sm text-gray-500 flex flex-wrap gap-x-4 gap-y-0.5">
          <span>{diasLabel}</span>
          {(rule.hora_inicio || rule.hora_fin) && <span>{horariosLabel}</span>}
          {rule.tipo === 'advance' && (
            <span>
              {rule.anticipacion_dias_min ?? 0}–{rule.anticipacion_dias_max ?? '∞'} días antes
            </span>
          )}
          {rule.tipo === 'surge' && rule.ocupacion_threshold && (
            <span>Activar con &gt;{rule.ocupacion_threshold}% ocupación</span>
          )}
        </div>
      </div>

      {/* Precio */}
      <div className="flex-shrink-0 text-right">
        <p className="font-bold text-lg text-gray-900">{precioLabel}</p>
        {(rule.tipo === 'advance' || rule.tipo === 'surge') && (
          <p className="text-xs text-gray-400">sobre precio base</p>
        )}
      </div>

      {/* Acciones */}
      <div className="flex-shrink-0 flex items-center gap-1">
        <button
          onClick={() => onToggle(rule.id, !rule.activa)}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
          title={rule.activa ? 'Desactivar' : 'Activar'}
        >
          {rule.activa ? (
            <ToggleRight className="w-5 h-5 text-green-500" />
          ) : (
            <ToggleLeft className="w-5 h-5" />
          )}
        </button>
        <button
          onClick={() => onEdit(rule)}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
          title="Editar"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(rule.id)}
          className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-red-400"
          title="Eliminar"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
