/** Cliente de la API de Turnito. El token del profesional vive en localStorage. */
import type {
  Appointment,
  Business,
  Client,
  Day,
  PublicBusiness,
  Slot,
  Status,
  WaState,
} from './types';

export const API_URL = (import.meta.env.PUBLIC_API_URL ?? 'http://localhost:8080').replace(
  /\/$/,
  '',
);
const TOKEN_KEY = 'turnito:token';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export const session = {
  get: () => storage()?.getItem(TOKEN_KEY) ?? null,
  set: (t: string | null) =>
    t ? storage()?.setItem(TOKEN_KEY, t) : storage()?.removeItem(TOKEN_KEY),
};

async function request<T>(method: string, path: string, body?: unknown, auth = false): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const t = session.get();
  if (auth && t) headers.Authorization = `Bearer ${t}`;
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers,
      body: body === undefined ? null : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'No hay conexión. Revisá tu internet y probá de nuevo.');
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    if (res.status === 401 && auth) session.set(null);
    throw new ApiError(res.status, data.error ?? 'Algo salió mal. Probá de nuevo.');
  }
  return data as T;
}

const q = (o: Record<string, string | number | undefined>) =>
  '?' +
  Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');

export const api = {
  register: (email: string, password: string) =>
    request<{ token: string; business: Business }>('POST', '/auth/register', { email, password }),
  login: (email: string, password: string) =>
    request<{ token: string; business: Business }>('POST', '/auth/login', { email, password }),
  me: () => request<{ business: Business; wa: WaState }>('GET', '/me', undefined, true),
  saveBusiness: (patch: Partial<Business>) =>
    request<{ business: Business }>('PUT', '/me/business', patch, true),
  slugAvailable: (slug: string) =>
    request<{ available: boolean; reason?: string }>(
      'GET',
      `/slug/${encodeURIComponent(slug)}`,
      undefined,
      true,
    ),
  appointments: (from: string, to: string) =>
    request<{ appointments: Appointment[] }>(
      'GET',
      `/me/appointments${q({ from, to })}`,
      undefined,
      true,
    ),
  addAppointment: (b: {
    serviceId: string;
    date: string;
    time: string;
    client: { name: string; phone: string };
    note: string;
    force: boolean;
  }) => request<{ appointment: Appointment }>('POST', '/me/appointments', b, true),
  setStatus: (id: string, status: Status) =>
    request<{ appointment: Appointment }>('PATCH', `/me/appointments/${id}`, { status }, true),
  remind: (id: string) =>
    request<{ sent: boolean; link: string | null }>(
      'POST',
      `/me/appointments/${id}/remind`,
      {},
      true,
    ),
  clients: () => request<{ clients: Client[] }>('GET', '/me/clients', undefined, true),
  wa: () => request<WaState>('GET', '/me/wa', undefined, true),
  waConnect: (phone?: string) =>
    request<WaState>('POST', '/me/wa/connect', phone ? { phone } : {}, true),
  waLogout: () => request<WaState>('POST', '/me/wa/logout', {}, true),

  // Público
  page: (slug: string) =>
    request<{ business: PublicBusiness; next: { date: string; time: string } | null }>(
      'GET',
      `/p/${encodeURIComponent(slug)}`,
    ),
  days: (slug: string, serviceId: string, count = 14) =>
    request<{ days: Day[] }>(
      'GET',
      `/p/${encodeURIComponent(slug)}/days${q({ serviceId, count })}`,
    ),
  slots: (slug: string, serviceId: string, date: string) =>
    request<{ slots: Slot[] }>(
      'GET',
      `/p/${encodeURIComponent(slug)}/slots${q({ serviceId, date })}`,
    ),
  book: (
    slug: string,
    b: {
      serviceId: string;
      date: string;
      time: string;
      client: { name: string; phone: string };
      note: string;
      remind: boolean;
    },
  ) =>
    request<{
      appointment: Appointment;
      manageUrl: string;
      token: string;
      whatsappSent: boolean;
    }>('POST', `/p/${encodeURIComponent(slug)}/bookings`, b),
  booking: (t: string) =>
    request<{ appointment: Appointment; business: PublicBusiness }>('GET', `/bookings${q({ t })}`),
  confirmBooking: (t: string) =>
    request<{ appointment: Appointment; business: PublicBusiness }>(
      'POST',
      `/bookings/confirm${q({ t })}`,
      {},
    ),
  cancelBooking: (t: string) =>
    request<{ appointment: Appointment; business: PublicBusiness }>(
      'POST',
      `/bookings/cancel${q({ t })}`,
      {},
    ),
};
