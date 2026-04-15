/**
 * Helpers para generar contenido iCal (RFC 5545)
 * PAD-188
 */

function formatDate(fecha: string, hora: string): string {
  // fecha: "2026-02-23", hora: "21:00:00"
  const [y, m, d] = fecha.split('-');
  const [hh, mm] = hora.split(':');
  // Formato iCal: YYYYMMDDTHHMMSS (sin zona = floating, suficiente para eventos locales)
  return `${y}${m}${d}T${hh}${mm}00`;
}

function escapeIcal(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function foldLine(line: string): string {
  // iCal permite máx 75 octetos por línea; continúa con espacio
  if (line.length <= 75) return line;
  let result = '';
  while (line.length > 75) {
    result += line.slice(0, 75) + '\r\n ';
    line = line.slice(75);
  }
  result += line;
  return result;
}

export interface ICalEvent {
  uid: string;
  dtstart: string; // "YYYYMMDDTHHMMSS"
  dtend: string;
  summary: string;
  description?: string;
  location?: string;
  url?: string;
  rrule?: string; // e.g. "FREQ=WEEKLY;BYDAY=MO"
}

export function buildVEvent(event: ICalEvent): string {
  const lines = [
    'BEGIN:VEVENT',
    foldLine(`UID:${event.uid}`),
    `DTSTART:${event.dtstart}`,
    `DTEND:${event.dtend}`,
    foldLine(`SUMMARY:${escapeIcal(event.summary)}`),
  ];
  if (event.description) lines.push(foldLine(`DESCRIPTION:${escapeIcal(event.description)}`));
  if (event.location)    lines.push(foldLine(`LOCATION:${escapeIcal(event.location)}`));
  if (event.url)         lines.push(foldLine(`URL:${event.url}`));
  if (event.rrule)       lines.push(`RRULE:${event.rrule}`);
  lines.push('END:VEVENT');
  return lines.join('\r\n');
}

export function buildCalendar(events: ICalEvent[], calName = 'Padelero'): string {
  const header = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Padelero//Padelero.app//ES',
    `X-WR-CALNAME:${calName}`,
    'X-WR-CALDESC:Tus reservas de pádel en Padelero',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ].join('\r\n');

  const body = events.map(buildVEvent).join('\r\n');
  return `${header}\r\n${body}\r\nEND:VCALENDAR`;
}

interface ReservaRow {
  id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  cancha_nombre: string;
  club_nombre: string;
  club_direccion: string;
  club_slug: string;
}

export function reservaToICalEvent(r: ReservaRow, baseUrl: string): ICalEvent {
  return {
    uid: `reserva-${r.id}@padelero.app`,
    dtstart: formatDate(r.fecha, r.hora_inicio),
    dtend:   formatDate(r.fecha, r.hora_fin),
    summary: `Pádel — ${r.cancha_nombre} en ${r.club_nombre}`,
    description: `Club: ${r.club_nombre}\nCancha: ${r.cancha_nombre}\nDirección: ${r.club_direccion}`,
    location: r.club_direccion,
    url: `${baseUrl}/reservas/${r.id}`,
  };
}
