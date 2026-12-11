import type { Appointment, PublicBusiness } from '@/lib/types';

const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');

/** Archivo de calendario (.ics) para que el cliente lo agende en su celu. */
export function icsFor(b: PublicBusiness, a: Appointment) {
  const start = new Date(a.start);
  const end = new Date(+start + a.minutes * 60_000);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Turnito//ES',
    'BEGIN:VEVENT',
    `UID:${a.id}@turnito`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(`${a.serviceName} · ${b.name}`)}`,
    b.address ? `LOCATION:${esc(b.address)}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(a.serviceName)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function downloadIcs(b: PublicBusiness, a: Appointment) {
  const blob = new Blob([icsFor(b, a)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `turno-${a.date}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
