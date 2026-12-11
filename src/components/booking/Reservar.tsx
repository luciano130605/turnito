/** La página pública del negocio: el cliente elige servicio, día y hora, deja sus datos y listo. */
import { useEffect, useMemo, useState, type CSSProperties, type SubmitEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import {
  DIAS,
  dayNum,
  duration,
  hhmm,
  initials,
  longDate,
  money,
  monthName,
  relDay,
  weekday,
} from '@/lib/format';
import type { Appointment, Day, PublicBusiness, Service, Slot } from '@/lib/types';
import { ErrorNote, Icon, Spinner } from '../ui/ui';
import { downloadIcs } from './ics';

type Step = 'servicio' | 'horario' | 'datos' | 'listo';
const CLIENT_KEY = 'turnito:cliente';

function slugFromUrl() {
  const p = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (p && p !== 'reservar') return p.split('/')[0]!;
  return new URLSearchParams(window.location.search).get('n') ?? '';
}

export default function Reservar() {
  const [slug, setSlug] = useState('');
  const [biz, setBiz] = useState<PublicBusiness | null>(null);
  const [next, setNext] = useState<{ date: string; time: string } | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('servicio');
  const [service, setService] = useState<Service | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [done, setDone] = useState<{
    a: Appointment;
    manageUrl: string;
    whatsappSent: boolean;
  } | null>(null);

  useEffect(() => {
    const s = slugFromUrl();
    setSlug(s);
    api.page(s).then(
      (r) => {
        setBiz(r.business);
        setNext(r.next);
        setService(
          r.business.services.find((x) => x.note.includes('pedido')) ??
            r.business.services[0] ??
            null,
        );
        document.title = `${r.business.name} · Reservá tu turno`;
      },
      (e: Error) => setFatal(e instanceof ApiError && e.status === 404 ? 'notfound' : e.message),
    );
  }, []);

  // El botón "atrás" del celu vuelve al paso anterior en vez de salir de la página.
  useEffect(() => {
    const onPop = () =>
      setStep((s) => (s === 'datos' ? 'horario' : s === 'horario' ? 'servicio' : s));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const goStep = (s: Step) => {
    if (s !== 'listo') history.pushState({ s }, '');
    setStep(s);
    window.scrollTo(0, 0);
  };

  if (fatal === 'notfound')
    return (
      <div className="grid min-h-dvh place-items-center px-8 text-center">
        <div>
          <p className="mb-2 text-[40px]">🔍</p>
          <h1 className="title mb-2">No encontramos esta página</h1>
          <p className="text-gris">
            Revisá el link que te pasaron. Si sos el profesional, ¿ya publicaste tu página?
          </p>
          <a href="/" className="btn-soft mt-6">
            Conocé Turnito
          </a>
        </div>
      </div>
    );
  if (fatal)
    return (
      <div className="p-6">
        <ErrorNote>{fatal}</ErrorNote>
      </div>
    );
  if (!biz || !service) return <Spinner />;

  const style = { '--brand': biz.color } as CSSProperties;
  return (
    <div style={style} className="min-h-dvh">
      {step === 'servicio' && (
        <ServiceStep
          biz={biz}
          slug={slug}
          next={next}
          service={service}
          onPick={setService}
          onNext={() => goStep('horario')}
        />
      )}
      {step === 'horario' && (
        <TimeStep
          biz={biz}
          slug={slug}
          service={service}
          date={date}
          time={time}
          onDate={(d) => {
            setDate(d);
            setTime(null);
          }}
          onTime={setTime}
          onBack={() => history.back()}
          onNext={() => goStep('datos')}
        />
      )}
      {step === 'datos' && date && time && (
        <DataStep
          biz={biz}
          slug={slug}
          service={service}
          date={date}
          time={time}
          onBack={() => history.back()}
          onTaken={() => {
            setTime(null);
            history.back();
          }}
          onDone={(r) => {
            setDone(r);
            goStep('listo');
          }}
        />
      )}
      {step === 'listo' && done && <DoneStep biz={biz} done={done} />}
    </div>
  );
}

function ServiceStep({
  biz,
  slug,
  next,
  service,
  onPick,
  onNext,
}: {
  biz: PublicBusiness;
  slug: string;
  next: { date: string; time: string } | null;
  service: Service;
  onPick: (s: Service) => void;
  onNext: () => void;
}) {
  return (
    <div className="flex min-h-dvh flex-col pb-7">
      <header
        className="rounded-b-[34px] px-[22px] pt-3 pb-7 text-white"
        style={{
          background: `linear-gradient(160deg, ${biz.color}, color-mix(in oklab, ${biz.color} 70%, white))`,
        }}
      >
        <p className="mb-4 text-center text-[12.5px] opacity-80">
          turnos.lucianodelapena.com/{slug}
        </p>
        <div className="flex items-center gap-3.5">
          <span
            className="font-display grid size-16 shrink-0 place-items-center rounded-[20px] bg-white text-[28px] font-extrabold"
            style={{ color: biz.color }}
          >
            {initials(biz.name)}
          </span>
          <div>
            <h1 className="font-display text-[26px] leading-[1.05] font-extrabold">{biz.name}</h1>
            <p className="text-[14px] opacity-85">{biz.rubro}</p>
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-col px-[22px]">
        <div className="my-3.5 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-[#5a4f8a]">
          {biz.address && (
            <a
              className="flex items-center gap-1.5"
              target="_blank"
              rel="noopener"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(biz.address)}`}
            >
              <Icon name="pin" className="size-[15px]" /> {biz.address}
            </a>
          )}
          <span className="flex items-center gap-1.5">
            <Icon name="wa" className="text-menta-ink size-[15px]" /> Recordatorio por WhatsApp
          </span>
        </div>
        {next && (
          <div className="bg-menta-soft mb-1 flex items-center gap-2 rounded-[14px] px-3 py-2.5 text-[13.5px] text-[#1e6e52]">
            <Icon name="clock" className="size-4" /> Próximo lugar:{' '}
            <b>
              {relDay(next.date)} {hhmm(next.time)}
            </b>
          </div>
        )}
        <div className="mt-3 mb-2.5 flex items-baseline justify-between">
          <h2 className="font-display text-[17px] font-bold">¿Qué necesitás?</h2>
          <span className="text-gris text-[13px]">{biz.services.length} servicios</span>
        </div>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Servicio">
          {biz.services.map((s) => {
            const on = s.id === service.id;
            return (
              <button
                key={s.id}
                role="radio"
                aria-checked={on}
                onClick={() => onPick(s)}
                className="shadow-suave flex items-center gap-3 rounded-[18px] bg-white p-3 text-left transition"
                style={
                  on
                    ? {
                        boxShadow: `0 0 0 2.5px ${biz.color}`,
                        background: `color-mix(in oklab, ${biz.color} 6%, white)`,
                      }
                    : undefined
                }
              >
                <div className="flex-1">
                  <b className="block text-[15.5px]">{s.name}</b>
                  <small className="text-gris text-[12.5px]">
                    {duration(s.minutes)}
                    {s.note ? ` · ${s.note}` : ''}
                  </small>
                </div>
                <span className="text-[15px] font-bold">{s.price ? money(s.price) : 'Gratis'}</span>
                <span
                  className="grid size-6 shrink-0 place-items-center rounded-full text-white transition"
                  style={{ background: on ? biz.color : '#E6E1FA' }}
                >
                  {on && <Icon name="check" className="size-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
        {biz.deposit.on && (
          <p className="text-gris mt-3 text-[12.5px]">
            Los turnos de más de 1 h piden una seña de {money(biz.deposit.amount)}. Te pasamos los
            datos por WhatsApp.
          </p>
        )}
        <div className="flex-1" />
        <button className="btn-brand mt-6 justify-between px-5" onClick={onNext}>
          <span className="truncate">{service.name}</span>
          <span className="flex shrink-0 items-center gap-2">
            Elegir horario <Icon name="arrow" />
          </span>
        </button>
      </div>
    </div>
  );
}

function TimeStep({
  biz,
  slug,
  service,
  date,
  time,
  onDate,
  onTime,
  onBack,
  onNext,
}: {
  biz: PublicBusiness;
  slug: string;
  service: Service;
  date: string | null;
  time: string | null;
  onDate: (d: string) => void;
  onTime: (t: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [days, setDays] = useState<Day[] | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.days(slug, service.id, 14).then(
      (r) => {
        setDays(r.days);
        if (!date || !r.days.some((d) => d.date === date && d.free)) {
          const first = r.days.find((d) => d.free > 0);
          if (first) onDate(first.date);
        }
      },
      (e: Error) => setErr(e.message),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, service.id]);

  useEffect(() => {
    if (!date) return;
    setSlots(null);
    api.slots(slug, service.id, date).then(
      (r) => setSlots(r.slots),
      (e: Error) => setErr(e.message),
    );
  }, [slug, service.id, date]);

  const am = useMemo(() => (slots ?? []).filter((s) => s.time < '13:00'), [slots]);
  const pm = useMemo(() => (slots ?? []).filter((s) => s.time >= '13:00'), [slots]);
  const grid = (list: Slot[]) => (
    <div className="grid grid-cols-3 gap-2">
      {list.map((s) => {
        const on = s.time === time;
        return (
          <button
            key={s.time}
            disabled={!s.free}
            onClick={() => onTime(s.time)}
            aria-pressed={on}
            className={`chip disabled:text-gris/60 h-[46px] disabled:line-through ${on ? 'font-bold text-white' : ''}`}
            style={on ? { background: biz.color } : undefined}
          >
            {hhmm(s.time)}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col px-[22px] pt-4 pb-7">
      <div className="mb-2.5 flex min-h-10 items-center justify-between">
        <button
          onClick={onBack}
          aria-label="Volver"
          className="shadow-suave grid size-10 place-items-center rounded-full bg-white"
          style={{ color: biz.color }}
        >
          <Icon name="back" className="size-5" />
        </button>
        <span className="pill shadow-suave bg-white" style={{ color: biz.color }}>
          {biz.name}
        </span>
      </div>
      <h1 className="title mb-3">¿Cuándo te queda cómodo?</h1>
      <div className="mb-2.5 flex items-baseline justify-between">
        <b className="font-display text-[16px] capitalize">{date ? monthName(date) : ''}</b>
        <span className="text-gris text-[13px]">
          {service.name} · {duration(service.minutes)}
        </span>
      </div>
      <ErrorNote>{err}</ErrorNote>
      <div
        className="-mx-[22px] flex gap-1.5 overflow-x-auto px-[22px] pb-1"
        role="tablist"
        aria-label="Día"
      >
        {(days ?? Array.from({ length: 7 }, () => null)).map((d, i) =>
          d ? (
            <button
              key={d.date}
              role="tab"
              aria-selected={d.date === date}
              disabled={!d.free}
              onClick={() => onDate(d.date)}
              className={`flex w-[50px] shrink-0 flex-col items-center rounded-[18px] py-2 transition disabled:opacity-40 ${d.date === date ? 'text-white' : 'shadow-suave bg-white'}`}
              style={
                d.date === date
                  ? { background: biz.color, boxShadow: `0 10px 18px -8px ${biz.color}` }
                  : undefined
              }
            >
              <small className="text-[11.5px]">{DIAS[weekday(d.date)]}</small>
              <b className="font-display text-[19px]">{dayNum(d.date)}</b>
              <em
                className={`h-3 text-[9.5px] not-italic ${d.date === date ? 'text-white/85' : 'text-menta-ink'}`}
              >
                {!d.open ? 'cerrado' : d.free ? `${d.free} libres` : 'lleno'}
              </em>
            </button>
          ) : (
            <span
              key={i}
              className="h-[66px] w-[50px] shrink-0 animate-pulse rounded-[18px] bg-white"
            />
          ),
        )}
      </div>
      {slots === null ? (
        <p className="text-gris mt-6 text-center text-[14px]">Buscando horarios…</p>
      ) : slots.every((s) => !s.free) ? (
        <p className="text-gris mt-6 rounded-[18px] bg-white p-4 text-center text-[14px]">
          Ese día ya está completo. Probá con otro.
        </p>
      ) : (
        <>
          {am.length > 0 && (
            <>
              <p className="mt-4 mb-2 text-[13px] font-medium">Mañana</p>
              {grid(am)}
            </>
          )}
          {pm.length > 0 && (
            <>
              <p className="mt-4 mb-2 text-[13px] font-medium">Tarde</p>
              {grid(pm)}
            </>
          )}
        </>
      )}
      <div className="bg-durazno-soft text-durazno-ink mt-4 flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-[13.5px]">
        <Icon name="bell" className="size-4 shrink-0" /> Te recordamos el turno por WhatsApp el día
        antes.
      </div>
      <div className="flex-1" />
      {date && time && (
        <p className="text-gris mt-4 mb-2.5 text-center text-[13.5px]">
          {longDate(date)} · {hhmm(time)} · {money(service.price)}
        </p>
      )}
      <button className="btn-brand mt-2" disabled={!time} onClick={onNext}>
        Seguir <Icon name="arrow" />
      </button>
    </div>
  );
}

function DataStep({
  biz,
  slug,
  service,
  date,
  time,
  onBack,
  onTaken,
  onDone,
}: {
  biz: PublicBusiness;
  slug: string;
  service: Service;
  date: string;
  time: string;
  onBack: () => void;
  onTaken: () => void;
  onDone: (r: { a: Appointment; manageUrl: string; whatsappSent: boolean }) => void;
}) {
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(CLIENT_KEY) ?? 'null') as {
        name: string;
        phone: string;
      } | null;
    } catch {
      return null;
    }
  })();
  const [name, setName] = useState(saved?.name ?? '');
  const [phone, setPhone] = useState(saved?.phone ?? '');
  const [note, setNote] = useState('');
  const [remind, setRemind] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const r = await api.book(slug, {
        serviceId: service.id,
        date,
        time,
        client: { name, phone },
        note,
        remind,
      });
      try {
        localStorage.setItem(CLIENT_KEY, JSON.stringify({ name, phone }));
      } catch {
        /* sin almacenamiento */
      }
      onDone({ a: r.appointment, manageUrl: r.manageUrl, whatsappSent: r.whatsappSent });
    } catch (e2) {
      if (e2 instanceof ApiError && e2.status === 409) {
        setErr(e2.message);
        setTimeout(onTaken, 1800);
      } else setErr((e2 as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-dvh flex-col px-[22px] pt-4 pb-7">
      <div className="mb-2.5 flex min-h-10 items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver"
          className="shadow-suave grid size-10 place-items-center rounded-full bg-white"
          style={{ color: biz.color }}
        >
          <Icon name="back" className="size-5" />
        </button>
        <span className="pill shadow-suave bg-white" style={{ color: biz.color }}>
          Último paso
        </span>
      </div>
      <h1 className="title mb-3">{name ? `Casi listo, ${name.split(' ')[0]}` : 'Casi listo'}</h1>
      <div
        className="mb-4 grid grid-cols-3 gap-2 rounded-[20px] p-3.5 text-[13.5px]"
        style={{ background: `color-mix(in oklab, ${biz.color} 9%, white)` }}
      >
        <div>
          <small className="text-gris block text-[11.5px]">Servicio</small>
          <b className="leading-tight">{service.name}</b>
        </div>
        <div>
          <small className="text-gris block text-[11.5px]">Cuándo</small>
          <b className="leading-tight">
            {DIAS[weekday(date)]} {dayNum(date)} · {hhmm(time)}
          </b>
        </div>
        <div>
          <small className="text-gris block text-[11.5px]">Total</small>
          <b>{money(service.price)}</b>
        </div>
      </div>
      <label className="label" htmlFor="n">
        Nombre y apellido
      </label>
      <input
        id="n"
        className="field mb-3"
        autoComplete="name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <label className="label" htmlFor="p">
        WhatsApp
      </label>
      <div className="field mb-3 flex items-center gap-2 !py-0">
        <span aria-hidden>🇦🇷</span>
        <span className="text-gris">+54 9</span>
        <input
          id="p"
          className="h-12 min-w-0 flex-1 bg-transparent outline-none"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="11 5832-4417"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <label className="label" htmlFor="nt">
        Algo que tengamos que saber <span className="opacity-70">(opcional)</span>
      </label>
      <textarea
        id="nt"
        rows={2}
        className="field mb-3 resize-none"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <label className="flex items-center gap-2.5 text-[14.5px]">
        <input
          type="checkbox"
          checked={remind}
          onChange={(e) => setRemind(e.target.checked)}
          className="size-[22px] rounded-lg"
          style={{ accentColor: biz.color }}
        />
        Recordame por WhatsApp el día antes
      </label>
      <div className="mt-4">
        <ErrorNote>{err}</ErrorNote>
      </div>
      <div className="flex-1" />
      <p className="text-gris mt-4 mb-2.5 text-center text-[12.5px]">
        Sin crear cuenta. Podés cancelar o cambiar desde el mensaje.
      </p>
      <button className="btn-brand" disabled={busy || !name || !phone}>
        {busy ? 'Reservando…' : 'Confirmar turno'} <Icon name="check" />
      </button>
    </form>
  );
}

function DoneStep({
  biz,
  done,
}: {
  biz: PublicBusiness;
  done: { a: Appointment; manageUrl: string; whatsappSent: boolean };
}) {
  const a = done.a;
  return (
    <div className="from-niebla flex min-h-dvh flex-col bg-linear-to-b to-[#e8faf2] px-[22px] pt-10 pb-7">
      <div className="my-8 grid place-items-center">
        <span
          className="grid size-[84px] place-items-center rounded-full text-white"
          style={{
            background: `linear-gradient(160deg, ${biz.color}, #3FBF94)`,
            boxShadow: '0 0 0 14px #EDE8FF, 0 0 0 28px #F5F2FF',
          }}
        >
          <Icon name="check" className="size-10" />
        </span>
      </div>
      <h1 className="title mt-4 text-center">
        ¡Reservado! Nos vemos{' '}
        {relDay(a.date) === 'hoy' || relDay(a.date) === 'mañana'
          ? relDay(a.date)
          : `el ${DIAS_SHORT(a.date)}`}
      </h1>
      <p className="text-gris mt-2 text-center text-[15px]">
        {done.whatsappSent
          ? 'Te mandamos la confirmación al WhatsApp.'
          : 'Guardá este turno. Te recordamos por WhatsApp el día antes.'}
      </p>
      <div className="mt-5 rounded-[26px] bg-white py-1.5 shadow-[0_18px_40px_-18px_rgb(91_70_200/0.4)]">
        <div className="flex justify-between px-[18px] py-2.5">
          <div>
            <small className="text-gris block text-[12px]">Servicio</small>
            <b className="text-[16px]">{a.serviceName}</b>
          </div>
          <div className="text-right">
            <small className="text-gris block text-[12px]">Total</small>
            <b className="text-[16px]">{money(a.price)}</b>
          </div>
        </div>
        <div className="flex justify-between px-[18px] py-2.5">
          <div>
            <small className="text-gris block text-[12px]">Cuándo</small>
            <b className="text-[16px]">
              {longDate(a.date)} · {hhmm(a.time)}
            </b>
          </div>
        </div>
        {biz.address && (
          <>
            <div className="border-linea mx-[18px] my-1.5 border-t-2 border-dashed" />
            <div className="flex items-start gap-2.5 px-[18px] py-2.5">
              <Icon name="pin" className="text-gris mt-0.5 size-[18px]" />
              <div>
                <b className="text-[14.5px]">{biz.address}</b>
                {biz.addressNote && (
                  <small className="text-gris block text-[12px]">{biz.addressNote}</small>
                )}
              </div>
            </div>
          </>
        )}
      </div>
      <div className="flex-1" />
      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <button className="btn-soft" onClick={() => downloadIcs(biz, a)}>
          <Icon name="cal" /> Agendar
        </button>
        <a className="btn-soft" href={done.manageUrl.replace(/^https?:\/\/[^/]+/, '')}>
          Cambiar
        </a>
      </div>
    </div>
  );
}

const DIAS_SHORT = (date: string) =>
  `${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][weekday(date)]} ${dayNum(date)}`;
