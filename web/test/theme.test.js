import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  resolveTheme,
  nextTheme,
  readSavedTheme,
  saveTheme,
} from '../js/theme.js';

test('THEME_STORAGE_KEY es la clave acordada en localStorage', () => {
  assert.equal(THEME_STORAGE_KEY, 'dermacontest-theme');
});

test('resolveTheme: un tema guardado "dark" gana al sistema claro', () => {
  assert.equal(resolveTheme('dark', false), 'dark');
});

test('resolveTheme: un tema guardado "light" gana al sistema oscuro', () => {
  assert.equal(resolveTheme('light', true), 'light');
});

for (const invalido of [null, undefined, '', 'purple']) {
  test(`resolveTheme: valor no válido (${JSON.stringify(invalido)}) cae al sistema`, () => {
    assert.equal(resolveTheme(invalido, true), 'dark');
    assert.equal(resolveTheme(invalido, false), 'light');
  });
}

test('nextTheme: de oscuro pasa a claro', () => {
  assert.equal(nextTheme('dark'), 'light');
});

test('nextTheme: de claro pasa a oscuro', () => {
  assert.equal(nextTheme('light'), 'dark');
});

function storageFalso(valores = {}) {
  const datos = { ...valores };
  return {
    getItem: k => (k in datos ? datos[k] : null),
    setItem: (k, v) => { datos[k] = String(v); },
  };
}

test('readSavedTheme: devuelve el valor guardado bajo la clave', () => {
  const storage = storageFalso({ [THEME_STORAGE_KEY]: 'dark' });
  assert.equal(readSavedTheme(storage), 'dark');
});

test('readSavedTheme: devuelve null si no hay nada guardado', () => {
  assert.equal(readSavedTheme(storageFalso()), null);
});

test('readSavedTheme: devuelve null si localStorage lanza excepción', () => {
  const storage = { getItem() { throw new Error('SecurityError'); } };
  assert.equal(readSavedTheme(storage), null);
});

test('saveTheme: escribe el tema bajo la clave', () => {
  const storage = storageFalso();
  saveTheme('light', storage);
  assert.equal(storage.getItem(THEME_STORAGE_KEY), 'light');
});

test('saveTheme: no lanza si localStorage lanza excepción', () => {
  const storage = { setItem() { throw new Error('QuotaExceededError'); } };
  assert.doesNotThrow(() => saveTheme('dark', storage));
});
