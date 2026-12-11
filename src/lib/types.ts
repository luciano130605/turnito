export interface Service {
  id: string;
  name: string;
  minutes: number;
  price: number;
  note: string;
  active: boolean;
}

export interface DayHours {
  open: boolean;
  from: string;
  to: string;
}

export interface Settings {
  reminder: boolean;
  notifyNew: boolean;
  deposit: { on: boolean; amount: number; fromMinutes: number };
}

export interface Business {
  id: string;
  email: string;
  slug: string | null;
  name: string;
  template: string;
  rubro: string;
  address: string;
  addressNote: string;
  color: string;
  emoji: string;
  services: Service[];
  hours: DayHours[]; // 0 = domingo
  slotStep: number;
  settings: Settings;
  waPhone: string;
  published: boolean;
}

export type PublicBusiness = Pick<
  Business,
  | 'slug'
  | 'name'
  | 'rubro'
  | 'address'
  | 'addressNote'
  | 'color'
  | 'emoji'
  | 'template'
  | 'services'
  | 'hours'
> & { deposit: Settings['deposit'] };

export type Status = 'booked' | 'confirmed' | 'cancelled' | 'done' | 'noshow';

export interface Appointment {
  id: string;
  serviceId: string;
  serviceName: string;
  minutes: number;
  price: number;
  date: string;
  time: string;
  end: string;
  start: string;
  client: { name: string; phone: string };
  note: string;
  status: Status;
  source: 'web' | 'manual';
  reminded: boolean;
  createdAt: string;
}

export interface Client {
  name: string;
  phone: string;
  visits: number;
  noshows: number;
  spent: number;
  last: string | null;
  next: string | null;
}

export interface WaState {
  status: 'off' | 'connecting' | 'qr' | 'open';
  qr: string | null;
  pairingCode: string | null;
  phone: string | null;
}

export interface Slot {
  time: string;
  free: boolean;
}

export interface Day {
  date: string;
  open: boolean;
  free: number;
}
