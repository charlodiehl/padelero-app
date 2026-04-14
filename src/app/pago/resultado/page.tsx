import Link from 'next/link';

interface Props {
  searchParams: { estado?: string; reserva?: string };
}

const estadoConfig = {
  aprobado: {
    icon: '✅',
    titulo: '¡Pago exitoso!',
    mensaje: 'Tu reserva fue confirmada. Te esperamos en la cancha.',
    color: 'text-green-700',
    bg: 'bg-green-50',
    border: 'border-green-200',
  },
  pendiente: {
    icon: '⏳',
    titulo: 'Pago en proceso',
    mensaje:
      'Tu pago está siendo procesado. Recibirás una confirmación cuando se apruebe.',
    color: 'text-yellow-700',
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
  },
  fallido: {
    icon: '❌',
    titulo: 'Pago rechazado',
    mensaje:
      'No pudimos procesar tu pago. Podés intentar de nuevo o elegir otro método.',
    color: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
  },
};

export default function PagoResultadoPage({ searchParams }: Props) {
  const estado = (searchParams.estado ?? 'fallido') as keyof typeof estadoConfig;
  const reservaId = searchParams.reserva;
  const config = estadoConfig[estado] ?? estadoConfig.fallido;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        {/* Logo */}
        <div className="mb-6 text-center">
          <span className="text-2xl font-bold text-gray-900">
            Padelero<span className="text-[#009EE3]">.app</span>
          </span>
        </div>

        {/* Estado */}
        <div className={`rounded-xl border ${config.border} ${config.bg} p-6 text-center`}>
          <div className="mb-3 text-5xl">{config.icon}</div>
          <h1 className={`mb-2 text-xl font-bold ${config.color}`}>{config.titulo}</h1>
          <p className="text-sm text-gray-600">{config.mensaje}</p>
        </div>

        {/* Detalle de reserva */}
        {reservaId && (
          <div className="mt-4 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-500">
            <span className="font-medium">N° de reserva:</span>{' '}
            <span className="font-mono">{reservaId.slice(0, 8).toUpperCase()}</span>
          </div>
        )}

        {/* Acciones */}
        <div className="mt-6 flex flex-col gap-3">
          {estado === 'fallido' && reservaId && (
            <Link
              href={`/reserva/${reservaId}`}
              className="flex w-full items-center justify-center rounded-lg bg-[#009EE3] px-4 py-3 font-semibold text-white hover:bg-[#007ab8]"
            >
              Intentar de nuevo
            </Link>
          )}
          <Link
            href="/"
            className="flex w-full items-center justify-center rounded-lg border border-gray-200 px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
