/** Fechas, horas y plata, siempre en hora argentina (UTC-3). */
const OFFSET = -180;
export const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const DIAS_LARGO = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];
export const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function todayAr(now = new Date()) {
  return new Date(now.getTime() + OFFSET * 60_000).toISOString().slice(0, 10);
}
export function nowTimeAr(now = new Date()) {
  return new Date(now.getTime() + OFFSET * 60_000).toISOString().slice(11, 16);
}
export function addDays(date: string, n: number) {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function weekday(date: string) {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
export const dayNum = (date: string) => Number(date.slice(8, 10));
export const monthName = (date: string) => MESES[Number(date.slice(5, 7)) - 1] ?? '';

/** "Viernes 11 de diciembre" */
export function longDate(date: string) {
  const s = `${DIAS_LARGO[weekday(date)]} ${dayNum(date)} de ${monthName(date)}`;
  return s[0]!.toUpperCase() + s.slice(1);
}
/** "hoy", "mañana" o "vie 11" */
export function relDay(date: string, now = new Date()) {
  const t = todayAr(now);
  if (date === t) return 'hoy';
  if (date === addDays(t, 1)) return 'mañana';
  return `${DIAS[weekday(date)]!.toLowerCase()} ${dayNum(date)}`;
}
export const hhmm = (t: string) => t.replace(/^0(\d)/, '$1');

export const money = (n: number) => '$' + n.toLocaleString('es-AR');
export function moneyShort(n: number) {
  if (n >= 1_000_000)
    return '$' + (n / 1_000_000).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + 'M';
  if (n >= 10_000) return '$' + Math.round(n / 1000) + 'k';
  return money(n);
}
export function duration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m}` : ''}` : `${m} min`;
}

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number) as [number, number];
  return h * 60 + m;
};

/** 5491158324417 → +54 9 11 5832-4417 */
export function prettyPhone(n: string) {
  const m = /^549(11|\d{3,4})(\d{3,4})(\d{4})$/.exec(n);
  return m ? `+54 9 ${m[1]} ${m[2]}-${m[3]}` : `+${n}`;
}

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '·';

/** Texto → link: "Barbería Don Tito" → "barberia-don-tito" */
export function slugify(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export const PUBLIC_HOST = 'turnos.lucianodelapena.com';
