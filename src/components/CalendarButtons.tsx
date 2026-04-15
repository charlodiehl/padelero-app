'use client';

/**
 * CalendarButtons
 * Botones para agregar una reserva al calendario.
 * Se usa en la pantalla de confirmación de reserva.
 *
 * PAD-188
 */

interface CalendarButtonsProps {
  reservaId: string;
}

export default function CalendarButtons({ reservaId }: CalendarButtonsProps) {
  const handleGoogleCalendar = async () => {
    const res = await fetch(`/api/reservas/${reservaId}/google-calendar-url`);
    if (!res.ok) return;
    const { url } = await res.json();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadIcs = () => {
    window.location.href = `/api/reservas/${reservaId}/ics`;
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2 mt-4">
      <button
        onClick={handleGoogleCalendar}
        className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
      >
        <span>📅</span>
        Agregar a Google Calendar
      </button>

      <button
        onClick={handleDownloadIcs}
        className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
      >
        <span>📥</span>
        Descargar .ics
      </button>
    </div>
  );
}
