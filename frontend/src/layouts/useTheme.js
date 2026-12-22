import { useLayoutEffect, useState } from 'react';

const loginThemeKey = 'osteopilot.loginTheme';

function useDocumentTheme(dark) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (dark) root.dataset.bsTheme = 'dark';
    return () => {
      delete root.dataset.bsTheme;
    };
  }, [dark]);
}

export function useLoginTheme() {
  const [dark] = useState(() => {
    try {
      return sessionStorage.getItem(loginThemeKey) === 'dark';
    } catch {
      return false;
    }
  });
  useDocumentTheme(dark);
}

function readTheme(key) {
  try {
    return Boolean(key && localStorage.getItem(key) === 'dark');
  } catch {
    return false;
  }
}

export function useTheme(userId, allowed) {
  const key = allowed ? 'osteopilot.theme.' + userId : null;
  const [preference, setPreference] = useState(() => ({ key, dark: readTheme(key) }));
  if (preference.key !== key) setPreference({ key, dark: readTheme(key) });
  const dark = allowed && preference.dark;
  useDocumentTheme(dark);
  useLayoutEffect(() => {
    try {
      if (dark) sessionStorage.setItem(loginThemeKey, 'dark');
      else sessionStorage.removeItem(loginThemeKey);
    } catch {
      // La préférence de connexion reste facultative.
    }
  }, [dark]);

  function toggle() {
    if (!allowed) return;
    setPreference({ key, dark: !dark });
    try {
      localStorage.setItem(key, dark ? 'light' : 'dark');
    } catch {
      // Le changement reste disponible lorsque le stockage est bloqué.
    }
  }
  return allowed ? { dark, toggle } : null;
}
