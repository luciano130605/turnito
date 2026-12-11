/** "Mi turno": el cliente entra con el link del WhatsApp y puede confirmar, agendar o cancelar. */
import { useEffect, useState, type CSSProperties } from 'react';
import { api } from '@/lib/api';
import { hhmm, longDate, money } from '@/lib/format';
import type { Appointment, PublicBusiness } from '@/lib/types';
import { ErrorNote, Icon, Spinner } from '../ui/ui';
import { downloadIcs } from './ics';

const STATUS: Record<Appointment['status'], [string, string]> = {
  booked: ['Reservado', 'bg-lav-soft text-[#5b45d6]'],
  confirmed: ['Confirmado', 'bg-menta-soft text-menta-ink'],
  cancelled: ['Cancelado', 'bg-[#f0eef7] text-gris'],
  done: ['Atendido', 'bg-menta-soft text-menta-ink'],
  noshow: ['No asistió', 'bg-durazno-soft text-durazno-ink'],
};

export default function MiTurno() {
  const [t, setT] = useState('');
  const [data, setData] = useState<{ appointment: Appointment; business: PublicBusiness } | null>(
    null,
  );
  const [err, setErr] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('t') ?? '';
    setT(token);
    api.booking(token).then(setData, (e: Error) => setErr(e.message));
  }, []);

  if (err && !data)
    return (
      <div className="p-6">
        <ErrorNote>{err}</ErrorNote>
      </div>
    );
  if (!data) return <Spinner />;
  const { appointment: a, business: b } = data;
  const past = new Date(a.start) < new Date();
  const open = !past && (a.status === 'booked' || a.status === 'confirmed');

  async function act(kind: 'confirm' | 'cancel') {
    setBusy(true);
    setErr(null);
    try {
      setData(kind === 'confirm' ? await api.confirmBooking(t) : await api.cancelBooking(t));
      setAsking(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="flex min-h-dvh flex-col px-[22px] pt-6 pb-7"
      style={{ '--brand': b.color } as CSSProperties}
    >
      <span className="pill shadow-suave self-start bg-white" style={{ color: b.color }}>
        {b.name}
      </span>
      <h1 className="title mt-4 mb-1">Tu turno</h1>
      <span
        className={`self-start rounded-xl px-2.5 py-1 text-[12.5px] font-bold ${STATUS[a.status][1]}`}
      >
        {STATUS[a.status][0]}
      </span>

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
        <div className="px-[18px] py-2.5">
          <small className="text-gris block text-[12px]">Cuándo</small>
          <b className="text-[16px]">
            {longDate(a.date)} · {hhmm(a.time)}
          </b>
        </div>
        {b.address && (
          <a
            target="_blank"
            rel="noopener"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`}
            className="border-linea flex items-start gap-2.5 border-t-2 border-dashed px-[18px] py-3"
          >
            <Icon name="pin" className="text-gris mt-0.5 size-[18px]" />
            <div>
              <b className="text-[14.5px]">{b.address}</b>
              {b.addressNote && (
                <small className="text-gris block text-[12px]">{b.addressNote}</small>
              )}
            </div>
          </a>
        )}
      </div>
      <div className="mt-4">
        <ErrorNote>{err}</ErrorNote>
      </div>
      <div className="flex-1" />
      {open && !asking && (
        <div className="mt-6 flex flex-col gap-2.5">
          {a.status === 'booked' && (
            <button className="btn-brand" onClick={() => act('confirm')} disabled={busy}>
              Confirmo que voy <Icon name="check" />
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button className="btn-soft" onClick={() => downloadIcs(b, a)}>
              <Icon name="cal" /> Agendar
            </button>
            <button className="btn text-gris bg-[#f0eef7]" onClick={() => setAsking(true)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {asking && (
        <div className="shadow-suave mt-6 rounded-[22px] bg-white p-4">
          <b className="block text-[15.5px]">¿Cancelamos el turno?</b>
          <p className="text-gris mt-1 mb-3 text-[13.5px]">
            El horario queda libre para otra persona. Podés sacar otro cuando quieras.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-soft" onClick={() => setAsking(false)}>
              No, lo mantengo
            </button>
            <button
              className="btn bg-[#ffe4e4] text-[#c43d3d]"
              onClick={() => act('cancel')}
              disabled={busy}
            >
              Sí, cancelar
            </button>
          </div>
        </div>
      )}
      {(a.status === 'cancelled' || past) && b.slug && (
        <a className="btn-brand mt-6" href={`/${b.slug}`}>
          Sacar otro turno <Icon name="arrow" />
        </a>
      )}
    </div>
  );
}
