/** Carga el negocio del profesional. Sin sesión → a /ingresar. Sin terminar de armar → al paso que falta. */
import { useCallback, useEffect, useState } from 'react';
import { ApiError, api, session } from './api';
import type { Business, WaState } from './types';

export function onboardingStep(b: Business) {
  if (!b.template || b.services.length === 0) return '/panel/plantilla';
  if (!b.slug || !b.name) return '/panel/personalizar';
  if (!b.published) return '/panel/horarios';
  return null;
}

export function useBusiness({ onboarding = false } = {}) {
  const [business, setBusiness] = useState<Business | null>(null);
  const [wa, setWa] = useState<WaState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session.get()) {
      window.location.replace('/ingresar');
      return;
    }
    try {
      const r = await api.me();
      const next = onboardingStep(r.business);
      if (!onboarding && next) {
        window.location.replace(next);
        return;
      }
      setBusiness(r.business);
      setWa(r.wa);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) window.location.replace('/ingresar?vencida');
      else setError((e as Error).message);
    }
  }, [onboarding]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(async (patch: Partial<Business>) => {
    const r = await api.saveBusiness(patch);
    setBusiness(r.business);
    return r.business;
  }, []);

  return { business, setBusiness, wa, setWa, error, reload: load, save };
}

export const logout = () => {
  session.set(null);
  window.location.replace('/');
};
