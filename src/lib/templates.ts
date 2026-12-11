/** Plantillas: cada rubro arranca con servicios, horarios y color ya cargados. Después se cambia todo. */
import type { DayHours, Service } from './types';

export interface Template {
  id: string;
  emoji: string;
  name: string;
  sub: string;
  rubro: string;
  color: string;
  slotStep: number;
  hours: DayHours[];
  services: Omit<Service, 'id' | 'active'>[];
}

const week = (
  from: string,
  to: string,
  sat?: [string, string],
  days = [1, 2, 3, 4, 5],
): DayHours[] =>
  [0, 1, 2, 3, 4, 5, 6].map((d) =>
    d === 6 && sat
      ? { open: true, from: sat[0], to: sat[1] }
      : { open: days.includes(d), from, to },
  );

export const TEMPLATES: Template[] = [
  {
    id: 'peluqueria',
    emoji: '💈',
    name: 'Peluquería y barbería',
    sub: 'Corte · Barba · Color',
    rubro: 'Peluquería',
    color: '#7B61FF',
    slotStep: 15,
    hours: week('10:00', '20:00', ['10:00', '15:00'], [2, 3, 4, 5]),
    services: [
      { name: 'Corte', minutes: 30, price: 12000, note: '' },
      { name: 'Corte + barba', minutes: 45, price: 16000, note: 'el más pedido' },
      { name: 'Barba', minutes: 20, price: 7000, note: '' },
      { name: 'Color', minutes: 60, price: 22000, note: '' },
    ],
  },
  {
    id: 'kinesiologia',
    emoji: '🩺',
    name: 'Kinesiología y salud',
    sub: 'Sesión · Evaluación',
    rubro: 'Kinesiología',
    color: '#3FBF94',
    slotStep: 60,
    hours: week('08:00', '18:00'),
    services: [
      { name: 'Sesión de kinesiología', minutes: 45, price: 25000, note: '' },
      { name: 'Evaluación inicial', minutes: 60, price: 30000, note: 'primera vez' },
      { name: 'Drenaje linfático', minutes: 50, price: 28000, note: '' },
      { name: 'Masaje descontracturante', minutes: 40, price: 22000, note: '' },
    ],
  },
  {
    id: 'clases',
    emoji: '📚',
    name: 'Clases particulares',
    sub: 'Clase · Pack · Grupal',
    rubro: 'Clases particulares',
    color: '#4C8DFF',
    slotStep: 30,
    hours: week('16:00', '22:00', ['09:00', '13:00']),
    services: [
      { name: 'Clase individual', minutes: 60, price: 15000, note: '' },
      { name: 'Preparación de final', minutes: 90, price: 22000, note: 'el más pedido' },
      { name: 'Clase grupal', minutes: 60, price: 9000, note: 'hasta 3 · c/u' },
    ],
  },
  {
    id: 'unas',
    emoji: '💅',
    name: 'Uñas y estética',
    sub: 'Semi · Esculpidas',
    rubro: 'Uñas y estética',
    color: '#E25C9E',
    slotStep: 30,
    hours: week('10:00', '19:00', ['09:00', '18:00'], [2, 3, 4, 5]),
    services: [
      { name: 'Semipermanente', minutes: 60, price: 18000, note: '' },
      { name: 'Esculpidas', minutes: 120, price: 32000, note: 'el más pedido' },
      { name: 'Kapping', minutes: 75, price: 22000, note: '' },
      { name: 'Pedicura spa', minutes: 60, price: 20000, note: '' },
    ],
  },
  {
    id: 'psicologia',
    emoji: '🧠',
    name: 'Psicología',
    sub: 'Sesión · Online',
    rubro: 'Psicología',
    color: '#8C6A8F',
    slotStep: 60,
    hours: week('09:00', '20:00'),
    services: [
      { name: 'Sesión individual', minutes: 50, price: 30000, note: '' },
      { name: 'Sesión online', minutes: 50, price: 28000, note: 'por videollamada' },
      { name: 'Primera entrevista', minutes: 60, price: 30000, note: '' },
    ],
  },
  {
    id: 'entrenador',
    emoji: '🏋️',
    name: 'Entrenador',
    sub: 'Clase · Evaluación',
    rubro: 'Entrenamiento personal',
    color: '#FF8A65',
    slotStep: 60,
    hours: week('07:00', '21:00', ['08:00', '12:00']),
    services: [
      { name: 'Clase personalizada', minutes: 60, price: 14000, note: '' },
      { name: 'Evaluación física', minutes: 45, price: 12000, note: 'primera vez' },
      { name: 'Clase en dupla', minutes: 60, price: 9000, note: 'c/u' },
    ],
  },
  {
    id: 'veterinaria',
    emoji: '🐾',
    name: 'Veterinaria',
    sub: 'Consulta · Vacuna',
    rubro: 'Veterinaria',
    color: '#2BA57B',
    slotStep: 20,
    hours: week('09:00', '19:00', ['09:00', '13:00']),
    services: [
      { name: 'Consulta', minutes: 20, price: 18000, note: '' },
      { name: 'Vacunación', minutes: 20, price: 15000, note: 'traé la libreta' },
      { name: 'Baño y corte', minutes: 60, price: 20000, note: '' },
    ],
  },
  {
    id: 'oficios',
    emoji: '🔧',
    name: 'Taller y oficios',
    sub: 'Visita · Presupuesto',
    rubro: 'Servicio técnico',
    color: '#D9A441',
    slotStep: 60,
    hours: week('09:00', '18:00', ['09:00', '13:00']),
    services: [
      { name: 'Visita técnica', minutes: 60, price: 20000, note: '' },
      { name: 'Presupuesto', minutes: 30, price: 0, note: 'sin cargo' },
      { name: 'Service completo', minutes: 120, price: 45000, note: '' },
    ],
  },
];

export const COLORS = ['#7B61FF', '#3FBF94', '#FF8A65', '#4C8DFF', '#E25C9E', '#2A2347'];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);

let n = 0;
export const newServiceId = () => `s${Date.now().toString(36)}${(n++).toString(36)}`;
