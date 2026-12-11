import { useCallback, useEffect, useMemo, useState, type SubmitEvent } from 'react';
import { api } from '@/lib/api';
import {
  DIAS,
  addDays,
  dayNum,
  duration,
  hhmm,
  initials,
  longDate,
  money,
  moneyShort,
  nowTimeAr,
  prettyPhone,
  toMin,
  todayAr,
  weekday,
} from '@/lib/format';
import type { Appointment, Business, Slot, Status } from '@/lib/types';
import { useBusiness } from '@/lib/useBusiness';
import { ErrorNote, Icon, Sheet, Spinner, Toast, useFlash } from '../ui/ui';
import TabBar from './TabBar';

const BADGE: Record<Status, [string, string]> = {
  booked: ['Sin confirmar', 'bg-durazno-soft text-durazno-ink'],
  confirmed: ['Confirmó', 'bg-menta-soft text-menta-ink'],
  done: ['Vino', 'bg-lav-soft text-[#5b45d6]'],
  noshow: ['No vino', 'bg-[#ffe4e4] text-[#c43d3d]'],
  cancelled: ['Canceló', 'bg-[#f0eef7] text-gris'],
};

type Row =
  | { kind: 'appt'; a: Appointment }
  | { kind: 'free'; from: string; minutes: number }
  | { kind: 'now'; time: string };

/** Turnos del día con los huecos libres y la línea de "ahora" intercalados. */
function buildRows(b: Business, date: string, list: Appointment[], now: Date): Row[] {
  const h = b.hours[weekday(date)];
  const active = list.filter((a) => a.status !== 'cancelled');
  const rows: Row[] = [];
  const minService = Math.min(...b.services.filter((s) => s.active).map((s) => s.minutes), 60);
  let cursor = h?.open ? toMin(h.from) : null;
  // Hoy, los huecos libres empiezan desde ahora (redondeado a la media hora siguiente).
  if (cursor !== null && date === todayAr(now))
    cursor = Math.max(cursor, Math.ceil(toMin(nowTimeAr(now)) / 30) * 30);
  for (const a of active) {
    if (cursor !== null && toMin(a.time) - cursor >= minService)
      rows.push({
        kind: 'free',
        from: `${String(Math.floor(cursor / 60)).padStart(2, '0')}:${String(cursor % 60).padStart(2, '0')}`,
        minutes: toMin(a.time) - cursor,
      });
    rows.push({ kind: 'appt', a });
    cursor = Math.max(cursor ?? 0, toMin(a.end));
  }
  if (h?.open && cursor !== null && toMin(h.to) - cursor >= minService)
    rows.push({
      kind: 'free',
      from: `${String(Math.floor(cursor / 60)).padStart(2, '0')}:${String(cursor % 60).padStart(2, '0')}`,
      minutes: toMin(h.to) - cursor,
    });
  for (const a of list.filter((x) => x.status === 'cancelled')) rows.push({ kind: 'appt', a });
  if (date === todayAr(now)) {
    const t = nowTimeAr(now);
    const i = rows.findIndex(
      (r) => (r.kind === 'appt' ? r.a.time : r.kind === 'free' ? r.from : '99') > t,
    );
    rows.splice(i === -1 ? rows.length : i, 0, { kind: 'now', time: t });
  }
  return rows;
}

function greeting(now = new Date()) {
  const h = toMin(nowTimeAr(now)) / 60;
  return h < 5 ? 'Buenas noches' : h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

export default function Agenda() {
  const { business, wa, error } = useBusiness();
  const today = todayAr();
  const [date, setDate] = useState(today);
  const [list, setList] = useState<Appointment[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<Appointment | null>(null);
  const [adding, setAdding] = useState(false);
  const [flash, setFlash] = useFlash(2200);

  const load = useCallback(async () => {
    try {
      const r = await api.appointments(date, date);
      setList(r.appointments);
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [date]);

  useEffect(() => {
    if (!business) return;
    setList(null);
    void load();
    const t = setInterval(load, 60_000); // los turnos nuevos aparecen solos
    return () => clearInterval(t);
  }, [business, load]);

  const rows = useMemo(
    () => (business && list ? buildRows(business, date, list, new Date()) : []),
    [business, list, date],
  );
  if (!business) return error ? <ErrorNote>{error}</ErrorNote> : <Spinner />;

  const active = (list ?? []).filter((a) => a.status !== 'cancelled' && a.status !== 'noshow');
  const toCharge = active.reduce((s, a) => s + a.price, 0);
  const confirmed = active.filter((a) => a.status === 'confirmed' || a.status === 'done').length;
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  async function setStatus(a: Appointment, status: Status) {
    const r = await api.setStatus(a.id, status);
    setList((l) => l?.map((x) => (x.id === a.id ? r.appointment : x)) ?? null);
    setOpen(null);
  }
  async function remind(a: Appointment) {
    try {
      const r = await api.remind(a.id);
      if (r.sent) setFlash('Recordatorio enviado por WhatsApp ✅');
      else if (r.link) window.open(r.link, '_blank', 'noopener');
      setList((l) => l?.map((x) => (x.id === a.id ? { ...x, reminded: true } : x)) ?? null);
      setOpen(null);
    } catch (e) {
      setFlash((e as Error).message);
    }
  }

  return (
    <div className="px-[22px] pt-4 pb-32">
      <div className="mb-1 flex items-center justify-between">
        <span className="pill bg-lav-soft text-lav">{longDate(today)}</span>
        <a
          href="/panel/ajustes"
          aria-label="Ajustes"
          className="from-lav grid size-10 place-items-center rounded-full bg-linear-to-br to-[#ffb59a] font-bold text-white"
        >
          {initials(business.name)}
        </a>
      </div>
      <h1 className="title mt-2 mb-3">{greeting()} 👋</h1>

      {wa?.status !== 'open' && business.settings.reminder && (
        <a
          href="/panel/ajustes#whatsapp"
          className="bg-menta-soft text-menta-ink mb-3 flex items-center gap-3 rounded-[20px] p-3"
        >
          <Icon name="wa" className="size-6 shrink-0" />
          <span className="flex-1 text-[13.5px] leading-snug">
            <b>Vinculá tu WhatsApp</b> para que los recordatorios salgan solos.
          </span>
          <Icon name="arrow" className="size-4" />
        </a>
      )}

      <div
        className="-mx-[22px] mb-3 flex gap-1.5 overflow-x-auto px-[22px] pb-1"
        role="tablist"
        aria-label="Día"
      >
        {days.map((d) => {
          const on = d === date;
          const closed = !business.hours[weekday(d)]?.open;
          return (
            <button
              key={d}
              role="tab"
              aria-selected={on}
              onClick={() => setDate(d)}
              className={`flex w-12 shrink-0 flex-col items-center rounded-[18px] py-2 transition ${on ? 'from-lav to-lav-2 shadow-lav bg-linear-to-br text-white' : 'shadow-suave bg-white'} ${closed && !on ? 'opacity-45' : ''}`}
            >
              <small className="text-[11.5px]">{d === today ? 'Hoy' : DIAS[weekday(d)]}</small>
              <b className="font-display text-[19px]">{dayNum(d)}</b>
            </button>
          );
        })}
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="from-lav to-lav-2 rounded-[20px] bg-linear-to-br px-3 py-2.5 text-white">
          <small className="block text-[11.5px] text-[#e9e4ff]">Turnos</small>
          <b className="font-display text-[24px]">{active.length}</b>
        </div>
        <div className="card px-3 py-2.5">
          <small className="text-gris block text-[11.5px]">A cobrar</small>
          <b className="font-display text-[24px]">{moneyShort(toCharge)}</b>
        </div>
        <div className="card px-3 py-2.5">
          <small className="text-gris block text-[11.5px]">Confirmados</small>
          <b className="font-display text-[24px]">
            {confirmed}/{active.length}
          </b>
        </div>
      </div>

      <div className="mb-2.5 flex items-baseline justify-between">
        <b className="font-display text-[16px]">
          {date === today ? 'Agenda de hoy' : longDate(date)}
        </b>
        <a href="/panel/mi-pagina" className="text-gris flex items-center gap-1 text-[13px]">
          <Icon name="link" className="size-3.5" />/{business.slug}
        </a>
      </div>

      <ErrorNote>{err}</ErrorNote>
      {!list ? (
        <div className="space-y-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[58px] animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : !business.hours[weekday(date)]?.open && list.length === 0 ? (
        <p className="text-gris rounded-[20px] bg-white p-5 text-center text-[14.5px]">
          Este día no atendés. ¡A descansar! 🌿
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {rows.map((r, i) =>
            r.kind === 'now' ? (
              <li
                key={`now${i}`}
                className="flex items-center gap-2"
                aria-label={`Ahora, ${r.time}`}
              >
                <span className="text-durazno w-11 text-[12px] font-bold">{hhmm(r.time)}</span>
                <i className="bg-durazno before:bg-durazno relative h-0.5 flex-1 before:absolute before:-top-[3px] before:-left-1 before:size-2 before:rounded-full" />
              </li>
            ) : r.kind === 'free' ? (
              <li key={`f${r.from}`} className="flex gap-2.5">
                <span className="text-gris w-11 pt-2.5 text-[12.5px]">{hhmm(r.from)}</span>
                <button
                  onClick={() => setAdding(true)}
                  className="text-lav flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-[#c9beff] py-2.5 text-[13.5px]"
                >
                  <Icon name="plus" className="size-3.5" /> Libre · {duration(r.minutes)}
                </button>
              </li>
            ) : (
              <li key={r.a.id} className="flex gap-2.5">
                <span className="text-gris w-11 pt-2.5 text-[12.5px]">{hhmm(r.a.time)}</span>
                <button
                  onClick={() => setOpen(r.a)}
                  className={`border-lav shadow-suave flex flex-1 items-center justify-between gap-2 rounded-2xl border-l-4 bg-white px-3 py-2.5 text-left ${r.a.status === 'cancelled' ? 'opacity-50' : ''}`}
                >
                  <div className="min-w-0">
                    <b className="block truncate text-[14.5px]">{r.a.client.name}</b>
                    <small className="text-gris text-[12px]">
                      {r.a.serviceName} · {duration(r.a.minutes)}
                    </small>
                  </div>
                  <span
                    className={`shrink-0 rounded-xl px-2 py-1 text-[11px] font-bold ${BADGE[r.a.status][1]}`}
                  >
                    {BADGE[r.a.status][0]}
                  </span>
                </button>
              </li>
            ),
          )}
          {rows.length === 0 && (
            <p className="text-gris rounded-[20px] bg-white p-5 text-center text-[14.5px]">
              Todavía no hay turnos.
            </p>
          )}
        </ol>
      )}

      <button
        onClick={() => setAdding(true)}
        className="from-durazno fixed right-[max(22px,calc(50%-218px))] bottom-28 z-30 flex h-[52px] items-center gap-1.5 rounded-full bg-linear-to-r to-[#ffb59a] px-5 text-[16px] font-bold text-white shadow-[0_12px_24px_-10px_rgb(255_138_101/0.9)]"
      >
        <Icon name="plus" /> Turno
      </button>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.client.name ?? ''}>
        {open && (
          <ApptDetail a={open} wa={wa?.status === 'open'} onStatus={setStatus} onRemind={remind} />
        )}
      </Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Nuevo turno">
        {adding && (
          <NewAppointment
            business={business}
            date={date}
            onDone={(a) => {
              setAdding(false);
              if (a.date === date)
                setList((l) => [...(l ?? []), a].sort((x, y) => x.time.localeCompare(y.time)));
              setFlash('Turno agendado ✅');
            }}
          />
        )}
      </Sheet>
      <Toast msg={flash} />
      <TabBar active="/panel" />
    </div>
  );
}

function ApptDetail({
  a,
  wa,
  onStatus,
  onRemind,
}: {
  a: Appointment;
  wa: boolean;
  onStatus: (a: Appointment, s: Status) => void;
  onRemind: (a: Appointment) => void;
}) {
  const past = new Date(a.start) < new Date();
  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-2 rounded-[20px] bg-linear-to-br from-[#f1edff] to-[#e6faf2] p-3.5 text-[13.5px]">
        <div>
          <small className="text-gris block text-[11.5px]">Servicio</small>
          <b>{a.serviceName}</b>
        </div>
        <div>
          <small className="text-gris block text-[11.5px]">Horario</small>
          <b>
            {hhmm(a.time)} – {hhmm(a.end)}
          </b>
        </div>
        <div>
          <small className="text-gris block text-[11.5px]">Precio</small>
          <b>{money(a.price)}</b>
        </div>
      </div>
      <a
        href={`https://wa.me/${a.client.phone}`}
        target="_blank"
        rel="noopener"
        className="shadow-suave mb-2 flex items-center gap-3 rounded-[18px] bg-white p-3"
      >
        <Icon name="wa" className="text-menta-ink size-5" />
        <span className="flex-1 text-[14.5px]">{prettyPhone(a.client.phone)}</span>
        <span className="text-lav text-[13px]">Escribirle</span>
      </a>
      {a.note && (
        <p className="bg-durazno-soft text-durazno-ink mb-2 rounded-[18px] p-3 text-[14px]">
          “{a.note}”
        </p>
      )}
      <p className="text-gris mb-4 text-[12.5px]">
        {a.source === 'web' ? 'Reservó por tu link' : 'Lo agendaste vos'} ·{' '}
        {a.reminded ? 'recordatorio enviado' : 'sin recordatorio todavía'}
      </p>
      {a.status !== 'cancelled' && !past && (
        <button className="btn-soft mb-2" onClick={() => onRemind(a)}>
          <Icon name="wa" /> {wa ? 'Mandar recordatorio' : 'Recordar por WhatsApp'}
        </button>
      )}
      <div className="grid grid-cols-2 gap-2">
        {past ? (
          <>
            <button
              className="btn bg-menta-soft text-menta-ink"
              onClick={() => onStatus(a, 'done')}
            >
              Vino
            </button>
            <button
              className="btn bg-[#ffe4e4] text-[#c43d3d]"
              onClick={() => onStatus(a, 'noshow')}
            >
              No vino
            </button>
          </>
        ) : (
          <>
            <button
              className="btn bg-menta-soft text-menta-ink"
              onClick={() => onStatus(a, 'confirmed')}
              disabled={a.status === 'confirmed'}
            >
              Confirmó
            </button>
            <button
              className="btn text-gris bg-[#f0eef7]"
              onClick={() => onStatus(a, 'cancelled')}
              disabled={a.status === 'cancelled'}
            >
              Cancelar
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function NewAppointment({
  business,
  date,
  onDone,
}: {
  business: Business;
  date: string;
  onDone: (a: Appointment) => void;
}) {
  const services = business.services.filter((s) => s.active);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? '');
  const [day, setDay] = useState(date);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!business.slug || !serviceId) return;
    setSlots(null);
    setTime('');
    api.slots(business.slug, serviceId, day).then(
      (r) => setSlots(r.slots),
      () => setSlots([]),
    );
  }, [business.slug, serviceId, day]);

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    if (!time) return setErr('Elegí un horario.');
    setBusy(true);
    try {
      const r = await api.addAppointment({
        serviceId,
        date: day,
        time,
        client: { name, phone },
        note,
        force: false,
      });
      onDone(r.appointment);
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div>
        <label className="label" htmlFor="svc">
          Servicio
        </label>
        <select
          id="svc"
          className="field"
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {duration(s.minutes)} · {money(s.price)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="day">
          Día
        </label>
        <input
          id="day"
          type="date"
          className="field"
          value={day}
          min={todayAr()}
          onChange={(e) => e.target.value && setDay(e.target.value)}
        />
      </div>
      <div>
        <span className="label">Horario</span>
        {!slots ? (
          <p className="text-gris text-[13px]">Buscando horarios…</p>
        ) : slots.filter((s) => s.free).length === 0 ? (
          <p className="text-gris text-[13px]">No hay horarios libres ese día.</p>
        ) : (
          <div className="grid grid-cols-4 gap-1.5">
            {slots
              .filter((s) => s.free)
              .map((s) => (
                <button
                  type="button"
                  key={s.time}
                  onClick={() => setTime(s.time)}
                  className={`chip h-10 text-[14px] ${time === s.time ? 'bg-menta font-bold text-white' : ''}`}
                >
                  {hhmm(s.time)}
                </button>
              ))}
          </div>
        )}
      </div>
      <div>
        <label className="label" htmlFor="cn">
          Nombre
        </label>
        <input
          id="cn"
          className="field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="cp">
          WhatsApp
        </label>
        <input
          id="cp"
          className="field"
          inputMode="tel"
          placeholder="11 5832-4417"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="cnote">
          Nota (opcional)
        </label>
        <input
          id="cnote"
          className="field"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <ErrorNote>{err}</ErrorNote>
      <button className="btn-primary" disabled={busy || !name || !phone}>
        Agendar turno <Icon name="check" />
      </button>
    </form>
  );
}
