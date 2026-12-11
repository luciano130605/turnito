import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { initials, money, prettyPhone } from '@/lib/format';
import type { Client } from '@/lib/types';
import { useBusiness } from '@/lib/useBusiness';
import { ErrorNote, Icon, Spinner } from '../ui/ui';
import TabBar from './TabBar';

const DAY = 86_400_000;
const ago = (iso: string) => {
  const d = Math.round((Date.now() - +new Date(iso)) / DAY);
  if (d <= 0) return 'hoy';
  if (d === 1) return 'ayer';
  if (d < 14) return `hace ${d} días`;
  if (d < 60) return `hace ${Math.round(d / 7)} semanas`;
  return `hace ${Math.round(d / 30)} meses`;
};

export default function Clientes() {
  const { business, error } = useBusiness();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (business)
      api.clients().then(
        (r) => setClients(r.clients),
        (e: Error) => setErr(e.message),
      );
  }, [business]);
  const shown = useMemo(
    () =>
      (clients ?? []).filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q.toLowerCase()) ||
          c.phone.includes(q.replace(/\D/g, '') || '§'),
      ),
    [clients, q],
  );
  if (!business) return error ? <ErrorNote>{error}</ErrorNote> : <Spinner />;

  const tag = (c: Client) => {
    if (c.noshows >= 2) return ['Pedir seña', 'bg-durazno-soft text-durazno-ink'];
    if (c.visits >= 5) return ['Habitual', 'bg-lav-soft text-[#5b45d6]'];
    if (c.visits === 0 && c.next) return ['Nuevo', 'bg-menta-soft text-menta-ink'];
    if (c.last && !c.next && Date.now() - +new Date(c.last) > 45 * DAY)
      return ['Escribirle', 'bg-durazno-soft text-durazno-ink'];
    return null;
  };

  return (
    <div className="px-[22px] pt-4 pb-32">
      <div className="mb-1 flex min-h-10 items-center">
        <span className="pill bg-lav-soft text-lav">
          {clients ? `${clients.length} clientes` : 'Clientes'}
        </span>
      </div>
      <h1 className="title mt-2 mb-3">Tus clientes</h1>
      <input
        className="field mb-4"
        placeholder="Buscar por nombre o teléfono"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Buscar"
      />
      <ErrorNote>{err}</ErrorNote>
      {!clients ? (
        <Spinner label="Buscando clientes…" />
      ) : clients.length === 0 ? (
        <div className="shadow-suave rounded-[22px] bg-white p-6 text-center">
          <p className="mb-1 text-[28px]">🌱</p>
          <b className="block">Todavía no hay clientes</b>
          <p className="text-gris mt-1 text-[14px]">
            Cuando alguien reserve por tu link, aparece acá con sus visitas.
          </p>
          <a href="/panel/mi-pagina" className="btn-soft mt-4">
            Compartir mi link <Icon name="arrow" />
          </a>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((c) => {
            const t = tag(c);
            return (
              <li
                key={c.phone}
                className="shadow-suave flex items-center gap-3 rounded-[20px] bg-white p-3"
              >
                <span className="bg-niebla font-display text-lav grid size-11 shrink-0 place-items-center rounded-full font-bold">
                  {initials(c.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-[15px]">{c.name}</b>
                  <small className="text-gris text-[12.5px]">
                    {c.visits} {c.visits === 1 ? 'visita' : 'visitas'}
                    {c.spent ? ` · ${money(c.spent)}` : ''}
                    {c.last ? ` · última ${ago(c.last)}` : c.next ? ' · primer turno próximo' : ''}
                    {c.noshows ? ` · ${c.noshows} sin avisar` : ''}
                  </small>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {t && (
                    <span className={`rounded-xl px-2 py-0.5 text-[11px] font-bold ${t[1]}`}>
                      {t[0]}
                    </span>
                  )}
                  <a
                    href={`https://wa.me/${c.phone}`}
                    target="_blank"
                    rel="noopener"
                    aria-label={`WhatsApp de ${c.name}, ${prettyPhone(c.phone)}`}
                    className="text-menta-ink"
                  >
                    <Icon name="wa" className="size-5" />
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <TabBar active="/panel/clientes" />
    </div>
  );
}
