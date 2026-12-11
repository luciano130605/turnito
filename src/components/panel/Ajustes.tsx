import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { prettyPhone } from '@/lib/format';
import type { Business, DayHours, WaState } from '@/lib/types';
import { logout, useBusiness } from '@/lib/useBusiness';
import { ErrorNote, Icon, Spinner, Toast, useFlash } from '../ui/ui';
import { HoursEditor, SettingsEditor } from './Onboarding';
import TabBar from './TabBar';

export default function Ajustes() {
  const { business, wa, setWa, save, error } = useBusiness();
  const [hours, setHours] = useState<DayHours[] | null>(null);
  const [extra, setExtra] = useState<Pick<Business, 'settings' | 'waPhone'> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [flash, setFlash] = useFlash();
  useEffect(() => {
    if (!business) return;
    setHours(business.hours);
    setExtra({ settings: business.settings, waPhone: business.waPhone });
  }, [business]);
  if (!business || !hours || !extra || !wa)
    return error ? <ErrorNote>{error}</ErrorNote> : <Spinner />;

  const dirty =
    JSON.stringify(hours) !== JSON.stringify(business.hours) ||
    JSON.stringify(extra) !==
      JSON.stringify({ settings: business.settings, waPhone: business.waPhone });
  async function saveAll() {
    setErr(null);
    try {
      await save({ hours: hours!, settings: extra!.settings, waPhone: extra!.waPhone.trim() });
      setFlash('Guardado ✅');
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <div className="px-[22px] pt-4 pb-36">
      <div className="mb-1 flex min-h-10 items-center">
        <span className="pill bg-lav-soft text-lav">{business.email}</span>
      </div>
      <h1 className="title mt-2 mb-4">Ajustes</h1>

      <section id="whatsapp" className="mb-6 scroll-mt-4">
        <b className="font-display mb-2.5 block text-[16px]">WhatsApp</b>
        <WhatsAppLink wa={wa} onChange={setWa} />
      </section>

      <b className="font-display mb-2.5 block text-[16px]">Horarios</b>
      <HoursEditor hours={hours} onChange={setHours} />
      <b className="font-display mt-6 mb-2.5 block text-[16px]">Avisos</b>
      <SettingsEditor b={extra} onChange={setExtra} />
      <div className="mt-4">
        <ErrorNote>{err}</ErrorNote>
      </div>
      {dirty && (
        <div className="fixed inset-x-0 bottom-24 z-30 mx-auto max-w-[480px] px-[22px]">
          <button className="btn-primary" onClick={saveAll}>
            Guardar cambios <Icon name="check" />
          </button>
        </div>
      )}

      <button onClick={logout} className="btn text-gris mt-8 bg-[#f0eef7]">
        Cerrar sesión
      </button>
      <Toast msg={flash} />
      <TabBar active="/panel/ajustes" />
    </div>
  );
}

/** Vincular el WhatsApp del negocio: QR (desde la compu) o código de 8 letras (desde el mismo celu). */
function WhatsAppLink({ wa, onChange }: { wa: WaState; onChange: (w: WaState) => void }) {
  const [mode, setMode] = useState<'qr' | 'code'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 'code' : 'qr',
  );
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Mientras espera el escaneo, consulta el estado cada 2,5 s.
  useEffect(() => {
    if (wa.status !== 'qr' && wa.status !== 'connecting') return;
    const t = setInterval(() => api.wa().then(onChange, () => {}), 2500);
    return () => clearInterval(t);
  }, [wa.status, onChange]);

  async function connect() {
    setErr(null);
    setBusy(true);
    try {
      onChange(await api.waConnect(mode === 'code' ? phone : undefined));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (wa.status === 'open')
    return (
      <div className="bg-menta-soft text-menta-ink rounded-[22px] p-4">
        <div className="flex items-center gap-3">
          <Icon name="wa" className="size-7" />
          <div className="flex-1">
            <b className="block text-[15px]">WhatsApp vinculado</b>
            <small className="text-[13px]">
              {wa.phone ? prettyPhone(wa.phone) : ''} · los recordatorios salen solos
            </small>
          </div>
        </div>
        <button
          onClick={async () => onChange(await api.waLogout())}
          className="mt-3 text-[13px] underline"
        >
          Desvincular
        </button>
      </div>
    );

  return (
    <div className="shadow-suave rounded-[22px] bg-white p-4">
      {wa.status === 'qr' && wa.qr ? (
        <div className="text-center">
          <img
            src={wa.qr}
            alt="Código QR para vincular WhatsApp"
            className="mx-auto size-56 rounded-xl"
          />
          <p className="text-gris mt-3 text-[13.5px]">
            En tu celu: WhatsApp → <b>Dispositivos vinculados</b> → <b>Vincular un dispositivo</b> y
            escaneá el código.
          </p>
        </div>
      ) : wa.status === 'qr' && wa.pairingCode ? (
        <div className="text-center">
          <p className="text-gris mb-2 text-[13.5px]">Tu código</p>
          <p className="font-display text-lav text-[34px] font-extrabold tracking-[0.12em]">
            {wa.pairingCode.slice(0, 4)}-{wa.pairingCode.slice(4)}
          </p>
          <p className="text-gris mt-3 text-[13.5px]">
            En WhatsApp → <b>Dispositivos vinculados</b> → <b>Vincular un dispositivo</b> →{' '}
            <b>Vincular con número de teléfono</b>, y escribí el código.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-3 text-[14px] leading-snug">
            Vinculá tu número y Turnito manda desde tu WhatsApp la confirmación, el recordatorio del
            día antes y te avisa cada turno nuevo.
          </p>
          <div
            className="bg-niebla mb-3 grid grid-cols-2 gap-1 rounded-2xl p-1 text-[13.5px]"
            role="tablist"
          >
            {(['qr', 'code'] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-xl py-2 ${mode === m ? 'text-lav bg-white font-bold shadow-sm' : 'text-gris'}`}
              >
                {m === 'qr' ? 'Con QR (compu)' : 'Con código (celu)'}
              </button>
            ))}
          </div>
          {mode === 'code' && (
            <>
              <label className="label" htmlFor="wan">
                Número que vas a vincular
              </label>
              <input
                id="wan"
                className="field mb-3"
                inputMode="tel"
                placeholder="11 5832-4417"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </>
          )}
          <ErrorNote>{err}</ErrorNote>
          <button
            className="btn-primary mt-1"
            onClick={connect}
            disabled={
              busy ||
              wa.status === 'connecting' ||
              (mode === 'code' && phone.replace(/\D/g, '').length < 8)
            }
          >
            {busy || wa.status === 'connecting'
              ? 'Conectando…'
              : mode === 'qr'
                ? 'Mostrar QR'
                : 'Pedir código'}
          </button>
          <p className="text-gris mt-3 text-[12px] leading-snug">
            Usa WhatsApp Web (no la API oficial de Meta): es gratis, pero WhatsApp puede limitar
            números que mandan mensajes en masa. Turnito solo escribe a quien sacó turno.
          </p>
        </>
      )}
    </div>
  );
}
