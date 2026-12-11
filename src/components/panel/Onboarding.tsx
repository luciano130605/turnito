/** Los 3 pasos para armar la página: plantilla → personalizar → horarios y avisos. Después, compartir. */
import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { api } from '@/lib/api';
import { DIAS, PUBLIC_HOST, initials, money, slugify } from '@/lib/format';
import { COLORS, TEMPLATES, newServiceId, templateById } from '@/lib/templates';
import type { Business, DayHours, Service } from '@/lib/types';
import { useBusiness } from '@/lib/useBusiness';
import {
  ErrorNote,
  Eyebrow,
  Icon,
  Progress,
  Spinner,
  Toast,
  Toggle,
  TopBar,
  go,
  useFlash,
} from '../ui/ui';

// ---------------- Paso 1: plantilla ----------------
export function Plantilla() {
  const { business, save, error } = useBusiness({ onboarding: true });
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (business && pick === null) setPick(business.template || TEMPLATES[0]!.id);
  }, [business, pick]);
  if (!business) return error ? <ErrorNote>{error}</ErrorNote> : <Spinner />;
  const t = templateById(pick ?? '') ?? TEMPLATES[0]!;

  async function next() {
    setBusy(true);
    setErr(null);
    try {
      // Si cambia de plantilla, se cargan sus servicios y horarios. Si es la misma, se respeta lo editado.
      const same = business!.template === t.id && business!.services.length > 0;
      await save(
        same
          ? { template: t.id }
          : {
              template: t.id,
              rubro: business!.rubro || t.rubro,
              color: t.color,
              emoji: t.emoji,
              slotStep: t.slotStep,
              hours: t.hours,
              services: t.services.map((s) => ({ ...s, id: newServiceId(), active: true })),
            },
      );
      go('/panel/personalizar');
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col px-[22px] pt-4 pb-7">
      <Progress step={1} />
      <TopBar brand right={<Eyebrow>Paso 1 de 3</Eyebrow>} />
      <h1 className="title mb-2">Contanos a qué te dedicás</h1>
      <p className="text-gris mb-4 text-[15px] leading-snug">
        Arrancá con servicios, horarios y textos ya cargados. Después cambiás todo.
      </p>
      <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Plantilla">
        {TEMPLATES.map((x) => {
          const on = x.id === t.id;
          return (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPick(x.id)}
              className={`relative flex min-h-[92px] flex-col gap-0.5 rounded-[22px] p-3 text-left transition active:scale-[0.98] ${on ? 'ring-lav bg-linear-to-br from-[#efeaff] to-[#e2f8ef] ring-[2.5px]' : 'shadow-suave bg-white'}`}
            >
              <span className="mb-1 text-[22px]">{x.emoji}</span>
              <b className="text-[14.5px] leading-tight">{x.name}</b>
              <small className="text-gris text-[12px]">{x.sub}</small>
              {on && (
                <span className="bg-lav absolute top-2.5 right-2.5 grid size-[22px] place-items-center rounded-full text-white">
                  <Icon name="check" className="size-3.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex-1" />
      <div className="mt-4">
        <ErrorNote>{err}</ErrorNote>
      </div>
      <button className="btn-primary mt-3" onClick={next} disabled={busy}>
        Usar «{t.name}» <Icon name="arrow" />
      </button>
    </div>
  );
}

// ---------------- Paso 2: personalizar ----------------
export function Personalizar() {
  const { business, save, error } = useBusiness({ onboarding: true });
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [address, setAddress] = useState('');
  const [addressNote, setAddressNote] = useState('');
  const [color, setColor] = useState('#7B61FF');
  const [services, setServices] = useState<Service[]>([]);
  const [slugState, setSlugState] = useState<{ ok: boolean; msg: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editing =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('editar');

  useEffect(() => {
    if (!business) return;
    setName(business.name);
    setSlug(business.slug ?? '');
    setSlugTouched(!!business.slug);
    setAddress(business.address);
    setAddressNote(business.addressNote);
    setColor(business.color);
    setServices(business.services);
  }, [business]);

  // Revisa si el link está libre mientras escribe.
  useEffect(() => {
    if (!slug) return setSlugState(null);
    const t = setTimeout(async () => {
      try {
        const r = await api.slugAvailable(slug);
        setSlugState(
          r.available
            ? { ok: true, msg: 'libre' }
            : { ok: false, msg: r.reason ?? 'ya está usado' },
        );
      } catch {
        setSlugState(null);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [slug]);

  if (!business) return error ? <ErrorNote>{error}</ErrorNote> : <Spinner />;

  const upd = (id: string, p: Partial<Service>) =>
    setServices((l) => l.map((s) => (s.id === id ? { ...s, ...p } : s)));

  async function next() {
    setErr(null);
    if (name.trim().length < 2) return setErr('Poné el nombre de tu negocio.');
    if (!slug || slugState?.ok === false) return setErr('Elegí un link libre para tu página.');
    const clean = services.filter((s) => s.name.trim());
    if (!clean.some((s) => s.active)) return setErr('Dejá al menos un servicio activo.');
    setBusy(true);
    try {
      await save({ name: name.trim(), slug, address, addressNote, color, services: clean });
      go(editing ? '/panel/mi-pagina' : '/panel/horarios');
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div
      className="flex min-h-dvh flex-col px-[22px] pt-4 pb-7"
      style={{ ['--brand' as string]: color }}
    >
      {!editing && <Progress step={2} />}
      <TopBar
        back={editing ? '/panel/mi-pagina' : '/panel/plantilla'}
        right={<Eyebrow>{editing ? 'Mi página' : 'Paso 2 de 3'}</Eyebrow>}
      />
      <h1 className="title mb-3">Dale tu estilo</h1>

      {/* Vista previa en vivo */}
      <div
        className="mb-4 rounded-[22px] bg-linear-to-br from-[#f1edff] to-[#e6faf2] p-3"
        aria-hidden
      >
        <div className="flex items-center gap-2.5">
          <span
            className="grid size-9 place-items-center rounded-xl font-bold text-white"
            style={{ background: color }}
          >
            {initials(name || business.rubro)}
          </span>
          <div className="min-w-0">
            <b className="block truncate text-[14px]">{name || 'Tu negocio'}</b>
            <small className="text-gris text-[11.5px]">{business.rubro}</small>
          </div>
        </div>
        <div className="my-2.5 space-y-1.5">
          {services.slice(0, 2).map((s) => (
            <div
              key={s.id}
              className="flex justify-between rounded-lg bg-white/80 px-2 py-1 text-[11.5px]"
            >
              <span>{s.name}</span>
              <b>{money(s.price)}</b>
            </div>
          ))}
        </div>
        <div
          className="grid h-7 place-items-center rounded-xl text-[12px] font-bold text-white"
          style={{ background: color }}
        >
          Reservar turno
        </div>
      </div>

      <label className="label" htmlFor="name">
        Nombre del negocio
      </label>
      <input
        id="name"
        className="field mb-3"
        value={name}
        placeholder="Barbería Don Tito"
        onChange={(e) => {
          setName(e.target.value);
          if (!slugTouched) setSlug(slugify(e.target.value));
        }}
      />
      <label className="label" htmlFor="slug">
        Tu link
      </label>
      <div className="field mb-3 flex items-center gap-0 !py-0">
        <span className="text-gris shrink-0">{PUBLIC_HOST}/</span>
        <input
          id="slug"
          className="h-12 min-w-0 flex-1 bg-transparent outline-none"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(slugify(e.target.value));
          }}
          aria-describedby="slug-state"
        />
        {slugState && (
          <span
            id="slug-state"
            className={`flex shrink-0 items-center gap-1 text-[12.5px] ${slugState.ok ? 'text-menta-ink' : 'text-durazno-ink'}`}
          >
            {slugState.ok && <Icon name="check" className="size-3.5" />} {slugState.msg}
          </span>
        )}
      </div>
      <div className="mb-3 grid grid-cols-[1.4fr_1fr] gap-2.5">
        <div>
          <label className="label" htmlFor="addr">
            Dirección
          </label>
          <input
            id="addr"
            className="field"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Thames 1410"
          />
        </div>
        <div>
          <label className="label" htmlFor="note">
            Aclaración
          </label>
          <input
            id="note"
            className="field"
            value={addressNote}
            onChange={(e) => setAddressNote(e.target.value)}
            placeholder="Timbre B"
          />
        </div>
      </div>
      <span className="label">Color</span>
      <div className="mb-4 flex gap-2.5" role="radiogroup" aria-label="Color">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={c}
            onClick={() => setColor(c)}
            className="size-8 rounded-full transition"
            style={{
              background: c,
              boxShadow: color === c ? `0 0 0 3px #fff, 0 0 0 5px ${c}` : undefined,
            }}
          />
        ))}
      </div>

      <div className="mb-2 flex items-baseline justify-between">
        <b className="font-display text-[16px]">Servicios</b>
        <button
          type="button"
          className="text-lav flex items-center gap-1 text-[13px] font-medium"
          onClick={() =>
            setServices((l) => [
              ...l,
              { id: newServiceId(), name: '', minutes: 30, price: 0, note: '', active: true },
            ])
          }
        >
          <Icon name="plus" className="size-3.5" /> Agregar
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {services.map((s) => (
          <div
            key={s.id}
            className={`shadow-suave rounded-2xl bg-white p-3 ${s.active ? '' : 'opacity-55'}`}
          >
            <div className="flex items-center gap-2">
              <input
                aria-label="Nombre del servicio"
                className="min-w-0 flex-1 bg-transparent text-[15px] font-bold outline-none"
                value={s.name}
                placeholder="Nombre del servicio"
                onChange={(e) => upd(s.id, { name: e.target.value })}
              />
              <Toggle
                on={s.active}
                onChange={(v) => upd(s.id, { active: v })}
                label={`Mostrar ${s.name}`}
              />
            </div>
            <div className="text-gris mt-2 flex items-center gap-2 text-[13px]">
              <label className="bg-niebla flex items-center gap-1 rounded-lg px-2 py-1">
                <select
                  aria-label="Duración"
                  className="bg-transparent outline-none"
                  value={s.minutes}
                  onChange={(e) => upd(s.id, { minutes: Number(e.target.value) })}
                >
                  {[15, 20, 30, 40, 45, 50, 60, 75, 90, 120, 150, 180].map((m) => (
                    <option key={m} value={m}>
                      {m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-0.5 rounded-lg bg-[#f3f0ff] px-2 py-1 font-bold text-[#5b45d6]">
                $
                <input
                  aria-label="Precio"
                  inputMode="numeric"
                  className="w-20 bg-transparent outline-none"
                  value={s.price ? s.price.toLocaleString('es-AR') : ''}
                  placeholder="0"
                  onChange={(e) =>
                    upd(s.id, { price: Number(e.target.value.replace(/\D/g, '')) || 0 })
                  }
                />
              </label>
              <button
                type="button"
                className="text-gris ml-auto text-[12.5px] underline"
                onClick={() => setServices((l) => l.filter((x) => x.id !== s.id))}
              >
                Quitar
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <ErrorNote>{err}</ErrorNote>
      </div>
      <div className="flex-1" />
      <button className="btn-primary mt-4" onClick={next} disabled={busy}>
        {editing ? 'Guardar' : 'Seguir'} <Icon name="arrow" />
      </button>
    </div>
  );
}

// ---------------- Paso 3: horarios y avisos ----------------
export function HoursEditor({
  hours,
  onChange,
}: {
  hours: DayHours[];
  onChange: (h: DayHours[]) => void;
}) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const set = (d: number, p: Partial<DayHours>) =>
    onChange(hours.map((h, i) => (i === d ? { ...h, ...p } : h)));
  return (
    <div className="shadow-suave rounded-[22px] bg-white px-3">
      {order.map((d, i) => {
        const h = hours[d]!;
        return (
          <div
            key={d}
            className={`flex items-center gap-2 py-2.5 ${i ? 'border-t border-[#f0edfa]' : ''}`}
          >
            <b className="w-10 text-[15px]">{DIAS[d]}</b>
            {h.open ? (
              <div className="flex flex-1 items-center gap-1 text-[14.5px]">
                <input
                  type="time"
                  step={900}
                  aria-label={`${DIAS[d]} desde`}
                  className="bg-niebla rounded-lg px-1.5 py-1"
                  value={h.from}
                  onChange={(e) => set(d, { from: e.target.value })}
                />
                <span className="text-gris">–</span>
                <input
                  type="time"
                  step={900}
                  aria-label={`${DIAS[d]} hasta`}
                  className="bg-niebla rounded-lg px-1.5 py-1"
                  value={h.to}
                  onChange={(e) => set(d, { to: e.target.value })}
                />
              </div>
            ) : (
              <span className="text-gris flex-1 text-[14.5px]">Cerrado</span>
            )}
            <Toggle on={h.open} onChange={(v) => set(d, { open: v })} label={`Abrir ${DIAS[d]}`} />
          </div>
        );
      })}
    </div>
  );
}

export function SettingsEditor({
  b,
  onChange,
}: {
  b: Pick<Business, 'settings' | 'waPhone'>;
  onChange: (p: Pick<Business, 'settings' | 'waPhone'>) => void;
}) {
  const s = b.settings;
  const opt = (
    icon: 'wa' | 'bell' | 'cash',
    title: string,
    sub: string,
    on: boolean,
    set: (v: boolean) => void,
  ) => (
    <div className="shadow-suave flex items-center gap-3 rounded-[20px] bg-white p-3">
      <span className="bg-menta-soft text-menta-ink grid size-9 shrink-0 place-items-center rounded-[14px]">
        <Icon name={icon} className="size-[19px]" />
      </span>
      <div className="flex-1">
        <b className="block text-[14.5px]">{title}</b>
        <small className="text-gris text-[12.5px]">{sub}</small>
      </div>
      <Toggle on={on} onChange={set} label={title} />
    </div>
  );
  return (
    <div className="flex flex-col gap-2">
      {opt(
        'wa',
        'Recordatorio por WhatsApp',
        '24 h antes · responden 1 para confirmar',
        s.reminder,
        (v) => onChange({ ...b, settings: { ...s, reminder: v } }),
      )}
      {opt(
        'bell',
        'Avisarme cada turno nuevo',
        'Te llega a tu WhatsApp al instante',
        s.notifyNew,
        (v) => onChange({ ...b, settings: { ...s, notifyNew: v } }),
      )}
      {s.notifyNew && (
        <div className="px-1">
          <label className="label" htmlFor="waPhone">
            Tu WhatsApp (para los avisos)
          </label>
          <input
            id="waPhone"
            inputMode="tel"
            className="field"
            placeholder="11 5832-4417"
            value={b.waPhone}
            onChange={(e) => onChange({ ...b, waPhone: e.target.value })}
          />
        </div>
      )}
      {opt(
        'cash',
        'Pedir seña',
        s.deposit.on
          ? `${money(s.deposit.amount)} en turnos de más de 1 h`
          : 'Se avisa en la reserva',
        s.deposit.on,
        (v) =>
          onChange({
            ...b,
            settings: { ...s, deposit: { ...s.deposit, on: v, amount: s.deposit.amount || 5000 } },
          }),
      )}
      {s.deposit.on && (
        <div className="px-1">
          <label className="label" htmlFor="dep">
            Monto de la seña
          </label>
          <input
            id="dep"
            inputMode="numeric"
            className="field"
            value={s.deposit.amount.toLocaleString('es-AR')}
            onChange={(e) =>
              onChange({
                ...b,
                settings: {
                  ...s,
                  deposit: { ...s.deposit, amount: Number(e.target.value.replace(/\D/g, '')) || 0 },
                },
              })
            }
          />
        </div>
      )}
    </div>
  );
}

export function Horarios() {
  const { business, save, error } = useBusiness({ onboarding: true });
  const [hours, setHours] = useState<DayHours[] | null>(null);
  const [extra, setExtra] = useState<Pick<Business, 'settings' | 'waPhone'> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!business) return;
    setHours(business.hours);
    setExtra({ settings: business.settings, waPhone: business.waPhone });
  }, [business]);
  if (!business || !hours || !extra) return error ? <ErrorNote>{error}</ErrorNote> : <Spinner />;

  async function publish() {
    setErr(null);
    if (!hours!.some((h) => h.open)) return setErr('Abrí al menos un día.');
    if (hours!.some((h) => h.open && h.from >= h.to))
      return setErr('Revisá los horarios: el cierre tiene que ser después de la apertura.');
    setBusy(true);
    try {
      await save({
        hours: hours!,
        settings: extra!.settings,
        waPhone: extra!.waPhone.trim(),
        published: true,
      });
      go('/panel/compartir');
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col px-[22px] pt-4 pb-7">
      <Progress step={3} />
      <TopBar back="/panel/personalizar" right={<Eyebrow>Paso 3 de 3</Eyebrow>} />
      <h1 className="title mb-3">Tus horarios</h1>
      <HoursEditor hours={hours} onChange={setHours} />
      <b className="font-display mt-5 mb-2.5 text-[16px]">Avisos automáticos</b>
      <SettingsEditor b={extra} onChange={setExtra} />
      <div className="mt-4">
        <ErrorNote>{err}</ErrorNote>
      </div>
      <div className="flex-1" />
      <button className="btn-primary mt-4" onClick={publish} disabled={busy}>
        {busy ? 'Publicando…' : 'Publicar mi página'} <Icon name="arrow" />
      </button>
    </div>
  );
}

// ---------------- Listo: compartir ----------------
export function Compartir({ tab = false }: { tab?: boolean }) {
  const { business, error } = useBusiness();
  const [qr, setQr] = useState<string | null>(null);
  const [flash, setFlash] = useFlash();
  const url = useMemo(
    () => (business?.slug ? `https://${PUBLIC_HOST}/${business.slug}` : ''),
    [business],
  );
  useEffect(() => {
    if (url)
      void QRCode.toDataURL(url, {
        margin: 1,
        width: 600,
        color: { dark: '#2A2347', light: '#FFFFFF' },
      }).then(setQr);
  }, [url]);
  if (!business) return error ? <ErrorNote>{error}</ErrorNote> : <Spinner />;

  const message = `¡Hola! Ya podés sacar turno conmigo online, cuando quieras: ${url}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setFlash('¡Link copiado!');
    } catch {
      setFlash(url);
    }
  };
  const share = async () => {
    if (navigator.share)
      await navigator.share({ title: business.name, text: message, url }).catch(() => {});
    else await copy();
  };

  return (
    <div className={`flex min-h-dvh flex-col px-[22px] pt-4 ${tab ? 'pb-32' : 'pb-7'}`}>
      <TopBar brand right={<Eyebrow>{tab ? 'Mi página' : 'Listo'}</Eyebrow>} />
      {tab ? (
        <>
          <h1 className="title mt-2">Tu página</h1>
          <p className="text-gris mt-2 mb-4 text-[15px] leading-snug">
            Compartila donde quieras. Cada reserva aparece sola en tu agenda.
          </p>
        </>
      ) : (
        <>
          <div className="my-6 grid place-items-center">
            <span className="from-lav to-menta grid size-[84px] place-items-center rounded-full bg-linear-to-br text-white shadow-[0_0_0_14px_#EDE8FF,0_0_0_28px_#F5F2FF]">
              <Icon name="check" className="size-10" />
            </span>
          </div>
          <h1 className="title mt-4 text-center">¡Tu página ya está lista!</h1>
          <p className="text-gris mt-2 mb-4 text-center text-[15px] leading-snug">
            Pasá el link por WhatsApp, ponelo en tu Instagram o imprimí el QR para el mostrador.
          </p>
        </>
      )}
      <div className="ring-linea flex h-14 items-center justify-between rounded-[20px] bg-white pr-2 pl-4 ring-[1.5px]">
        <span className="truncate text-[15px]">
          <span className="text-gris">{PUBLIC_HOST}/</span>
          {business.slug}
        </span>
        <button
          onClick={copy}
          className="bg-lav flex shrink-0 items-center gap-1.5 rounded-[14px] px-3 py-2 text-[14px] font-bold text-white"
        >
          <Icon name="copy" className="size-4" /> Copiar
        </button>
      </div>
      <div className="shadow-suave mt-2.5 flex items-center gap-3.5 rounded-[20px] bg-white p-3">
        {qr ? (
          <img src={qr} alt={`QR de ${url}`} className="size-[76px]" />
        ) : (
          <span className="size-[76px]" />
        )}
        <div className="flex-1">
          <b className="block text-[15px]">QR para el local</b>
          <small className="text-gris text-[12.5px]">
            Descargalo e imprimilo para el mostrador
          </small>
        </div>
        {qr && (
          <a
            href={qr}
            download={`turnito-${business.slug}.png`}
            className="pill bg-lav-soft text-lav"
          >
            Bajar
          </a>
        )}
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener"
          className="bg-menta-soft text-menta-ink flex flex-col items-center gap-1.5 rounded-[18px] py-3 text-[13px]"
        >
          <Icon name="wa" className="size-[22px]" /> WhatsApp
        </a>
        <button
          onClick={share}
          className="shadow-suave flex flex-col items-center gap-1.5 rounded-[18px] bg-white py-3 text-[13px] text-[#5b45d6]"
        >
          <Icon name="ig" className="size-[22px]" /> Instagram
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener"
          className="shadow-suave flex flex-col items-center gap-1.5 rounded-[18px] bg-white py-3 text-[13px] text-[#5b45d6]"
        >
          <Icon name="ext" className="size-[22px]" /> Ver página
        </a>
      </div>
      {tab ? (
        <div className="mt-5 flex flex-col gap-2">
          <a
            href="/panel/personalizar?editar"
            className="shadow-suave flex items-center gap-3 rounded-[20px] bg-white p-3.5"
          >
            <span className="bg-lav-soft text-lav grid size-9 place-items-center rounded-[14px]">
              <Icon name="gear" />
            </span>
            <span className="flex-1">
              <b className="block text-[14.5px]">Nombre, link, color y servicios</b>
              <small className="text-gris text-[12.5px]">
                {business.services.filter((s) => s.active).length} servicios activos
              </small>
            </span>
            <Icon name="arrow" className="text-gris size-4" />
          </a>
          <a
            href="/panel/plantilla"
            className="shadow-suave flex items-center gap-3 rounded-[20px] bg-white p-3.5"
          >
            <span className="bg-menta-soft text-menta-ink grid size-9 place-items-center rounded-[14px] text-lg">
              {business.emoji}
            </span>
            <span className="flex-1">
              <b className="block text-[14.5px]">Cambiar de plantilla</b>
              <small className="text-gris text-[12.5px]">
                {templateById(business.template)?.name ?? 'Sin plantilla'}
              </small>
            </span>
            <Icon name="arrow" className="text-gris size-4" />
          </a>
        </div>
      ) : (
        <>
          <div className="flex-1" />
          <button className="btn-soft mt-5" onClick={() => go('/panel')}>
            Ver mi agenda <Icon name="arrow" />
          </button>
        </>
      )}
      <Toast msg={flash} />
    </div>
  );
}
