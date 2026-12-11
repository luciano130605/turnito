/** Piezas chicas que se repiten en todas las pantallas. */
import { useEffect, useState, type ReactNode } from 'react';

const P = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth="2.4" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" strokeWidth="2.2" />,
  back: <path d="M15 6l-6 6 6 6" strokeWidth="2.2" />,
  plus: <path d="M12 5v14M5 12h14" strokeWidth="2.4" />,
  close: <path d="M6 6l12 12M18 6L6 18" strokeWidth="2.2" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h8" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  cal: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c2 .7 3.2 2.4 3.6 5.2" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.2 4.2l1.7 1.7M18.1 18.1l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.2 19.8l1.7-1.7M18.1 5.9l1.7-1.7" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
    </>
  ),
  bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" />,
  cash: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  qr: (
    <>
      <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1" />
      <rect x="14" y="3.5" width="6.5" height="6.5" rx="1" />
      <rect x="3.5" y="14" width="6.5" height="6.5" rx="1" />
      <path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM18 14h2.5M14 18v2.5" />
    </>
  ),
  ig: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
    </>
  ),
  share: <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />,
  ext: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  phone: <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />,
} as const;

export type IconName = keyof typeof P | 'wa';

export function Icon({ name, className = 'size-[18px]' }: { name: IconName; className?: string }) {
  if (name === 'wa')
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
        <path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.9L2.2 21.8l4.8-1.3A9.8 9.8 0 1 0 12 2.2zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1.1.1-1.2l-.5-.3z" />
      </svg>
    );
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {P[name]}
    </svg>
  );
}

export const go = (href: string) => window.location.assign(href);

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? 'bg-menta' : 'bg-linea'}`}
    >
      <span
        className={`absolute top-[3px] size-[18px] rounded-full bg-white shadow transition-all ${on ? 'left-[19px]' : 'left-[3px]'}`}
      />
    </button>
  );
}

export function Progress({ step }: { step: number }) {
  return (
    <div className="mb-3 flex gap-1.5" aria-label={`Paso ${step} de 3`}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`h-1 flex-1 rounded ${i <= step ? 'from-lav to-lav-2 bg-linear-to-r' : 'bg-linea'}`}
        />
      ))}
    </div>
  );
}

export function TopBar({
  back,
  right,
  brand,
}: {
  back?: string | (() => void);
  right?: ReactNode;
  brand?: boolean;
}) {
  return (
    <div className="mb-2.5 flex min-h-10 items-center justify-between">
      {back ? (
        <button
          type="button"
          aria-label="Volver"
          onClick={() => (typeof back === 'string' ? go(back) : back())}
          className="bg-lav-soft text-lav grid size-10 place-items-center rounded-full"
        >
          <Icon name="back" className="size-5" />
        </button>
      ) : brand ? (
        <a href="/" className="font-display text-lav text-[22px] font-extrabold">
          Turnito
        </a>
      ) : (
        <span />
      )}
      {right}
    </div>
  );
}

export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <span className="pill bg-lav-soft text-lav">{children}</span>
);

export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center" role="status">
      <div className="text-gris flex flex-col items-center gap-3">
        <span className="border-lav-soft border-t-lav size-9 animate-spin rounded-full border-[3px]" />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="bg-durazno-soft text-durazno-ink rounded-2xl px-4 py-3 text-[14px]">
      {children}
    </p>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="bg-tinta/35 fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="bg-papel max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[32px] px-5 pt-3 pb-8"
      >
        <div className="bg-linea mx-auto mb-3 h-1.5 w-11 rounded-full" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-[22px] font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="bg-lav-soft text-lav grid size-9 place-items-center rounded-full"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Muestra "¡Copiado!" un ratito. */
export function useFlash(ms = 1600): [string | null, (msg: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), ms);
    return () => clearTimeout(t);
  }, [msg, ms]);
  return [msg, setMsg];
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div
      role="status"
      className="bg-tinta fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-3 text-sm font-medium text-white shadow-lg"
    >
      {msg}
    </div>
  );
}
