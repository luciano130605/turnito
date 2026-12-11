import { useState, type SubmitEvent } from 'react';
import { api, session } from '@/lib/api';
import { onboardingStep } from '@/lib/useBusiness';
import { ErrorNote, Icon, TopBar } from '../ui/ui';

export default function Auth({ mode }: { mode: 'registro' | 'ingresar' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isNew = mode === 'registro';
  const expired =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('vencida');

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (isNew && password.length < 8)
      return setError('La contraseña tiene que tener al menos 8 caracteres.');
    setBusy(true);
    try {
      const r = isNew ? await api.register(email, password) : await api.login(email, password);
      session.set(r.token);
      window.location.assign(onboardingStep(r.business) ?? '/panel');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-dvh flex-col px-[22px] pt-4 pb-7" noValidate>
      <TopBar back="/" />
      <h1 className="title mb-2">{isNew ? 'Creá tu página de turnos' : 'Hola de nuevo 👋'}</h1>
      <p className="text-gris mb-6 text-[15px]">
        {isNew
          ? 'Gratis. En 3 pasos tenés tu link para pasarle a tus clientes.'
          : 'Entrá para ver tu agenda de hoy.'}
      </p>
      {expired && !isNew && (
        <div className="mb-4">
          <ErrorNote>Tu sesión se venció. Entrá de nuevo.</ErrorNote>
        </div>
      )}
      <label className="label" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        className="field mb-3.5"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="vos@mail.com"
      />
      <label className="label" htmlFor="pass">
        Contraseña
      </label>
      <input
        id="pass"
        type="password"
        autoComplete={isNew ? 'new-password' : 'current-password'}
        required
        className="field mb-4"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={isNew ? 'Mínimo 8 caracteres' : ''}
      />
      <ErrorNote>{error}</ErrorNote>
      <div className="flex-1" />
      <button className="btn-primary mt-6" disabled={busy || !email || !password}>
        {busy ? 'Un segundo…' : isNew ? 'Crear cuenta' : 'Entrar'} <Icon name="arrow" />
      </button>
      <p className="text-gris mt-4 text-center text-[14px]">
        {isNew ? '¿Ya tenés cuenta? ' : '¿Todavía no tenés cuenta? '}
        <a className="text-lav font-bold" href={isNew ? '/ingresar' : '/registro'}>
          {isNew ? 'Entrá' : 'Creala gratis'}
        </a>
      </p>
    </form>
  );
}
