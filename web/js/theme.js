/* Dermacontest — tema claro/oscuro. Sin cookies: solo localStorage. */

export const THEME_STORAGE_KEY = 'dermacontest-theme';

const MEDIA_OSCURO = '(prefers-color-scheme: dark)';

export function resolveTheme(savedTheme, prefersDark) {
  if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme;
  return prefersDark ? 'dark' : 'light';
}

export function nextTheme(currentTheme) {
  return currentTheme === 'dark' ? 'light' : 'dark';
}

export function readSavedTheme(storage = globalThis.localStorage) {
  try {
    return storage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveTheme(theme, storage = globalThis.localStorage) {
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Almacenamiento no disponible (modo privado, política del navegador): se ignora.
  }
}

const ICONO_SOL = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path></svg>`;
const ICONO_LUNA = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

function pintarBoton(button, theme) {
  const oscuro = theme === 'dark';
  button.setAttribute('aria-pressed', String(oscuro));
  button.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  button.innerHTML = `${oscuro ? ICONO_SOL : ICONO_LUNA}<span>${oscuro ? 'Modo claro' : 'Modo oscuro'}</span>`;
}

export function initThemeToggle(button) {
  if (!button) return;
  const media = window.matchMedia(MEDIA_OSCURO);
  const saved = readSavedTheme();
  const root = document.documentElement;

  if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;

  let theme = resolveTheme(saved, media.matches);
  pintarBoton(button, theme);

  button.addEventListener('click', () => {
    theme = nextTheme(theme);
    root.dataset.theme = theme;
    saveTheme(theme);
    pintarBoton(button, theme);
  });

  media.addEventListener('change', e => {
    const currentSaved = readSavedTheme();
    if (currentSaved === 'dark' || currentSaved === 'light') return;
    theme = e.matches ? 'dark' : 'light';
    pintarBoton(button, theme);
  });
}
