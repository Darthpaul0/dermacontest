import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTelegramMessage,
  formatTelegramTestMessage,
  sendTelegramAlert,
  sendTelegramTestAlert,
} from './notify-telegram.mjs';

test('formatTelegramMessage: singular y plural, escapado HTML', () => {
  const single = formatTelegramMessage([
    'https://aedv.es/wp-content/uploads/2026/01/bases-premio&test.pdf',
  ]);
  assert.match(single, /Nueva convocatoria detectada en AEDV/);
  assert.match(single, /bases-premio&amp;test\.pdf/);
  assert.match(single, /https:\/\/aedv\.es\/wp-content\/uploads\/2026\/01\/bases-premio&amp;test\.pdf/);
  assert.match(single, /dermacontest\.com/);

  const multi = formatTelegramMessage([
    'https://aedv.es/a.pdf',
    'https://aedv.es/b.pdf',
  ]);
  assert.match(multi, /2 nuevas convocatorias detectadas en AEDV/);
  assert.match(multi, /a\.pdf/);
  assert.match(multi, /b\.pdf/);
});

test('sendTelegramAlert: omite si faltan URLs o credenciales', async () => {
  const r1 = await sendTelegramAlert({ token: 't', chatId: '@c', urls: [] });
  assert.deepEqual(r1, { sent: false, reason: 'no_urls' });

  const r2 = await sendTelegramAlert({ token: '', chatId: '@c', urls: ['https://aedv.es/a.pdf'] });
  assert.deepEqual(r2, { sent: false, reason: 'missing_config' });
});

test('sendTelegramAlert: envía POST correcto a Telegram Bot API y propaga errores', async () => {
  let calledUrl;
  let calledOptions;
  const okFetch = async (url, options) => {
    calledUrl = url;
    calledOptions = options;
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: { message_id: 42 } }),
    };
  };

  const res = await sendTelegramAlert({
    token: '123:ABC',
    chatId: '@dermacontest',
    urls: ['https://aedv.es/a.pdf'],
    fetchImpl: okFetch,
  });

  assert.deepEqual(res, { sent: true, messageId: 42 });
  assert.equal(calledUrl, 'https://api.telegram.org/bot123:ABC/sendMessage');
  assert.equal(calledOptions.method, 'POST');
  const body = JSON.parse(calledOptions.body);
  assert.equal(body.chat_id, '@dermacontest');
  assert.equal(body.parse_mode, 'HTML');
  assert.equal(body.disable_web_page_preview, true);
  assert.match(body.text, /a\.pdf/);

  const errFetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ ok: false, description: 'Unauthorized' }),
  });

  await assert.rejects(
    () =>
      sendTelegramAlert({
        token: 'bad',
        chatId: '@dermacontest',
        urls: ['https://aedv.es/a.pdf'],
        fetchImpl: errFetch,
      }),
    /Telegram API error: Unauthorized/
  );
});

test('formatTelegramTestMessage: mensaje [TEST] en HTML mencionando Dermacontest y GitHub Actions', () => {
  const text = formatTelegramTestMessage();
  assert.match(text, /\[TEST\]/);
  assert.match(text, /Dermacontest/);
  assert.match(text, /GitHub Actions/);
  assert.match(text, /<b>/);
  assert.match(text, /dermacontest\.com/);
});

test('sendTelegramTestAlert: omite si faltan credenciales', async () => {
  const r1 = await sendTelegramTestAlert({ token: '', chatId: '@c' });
  assert.deepEqual(r1, { sent: false, reason: 'missing_config' });

  const r2 = await sendTelegramTestAlert({ token: 't', chatId: '' });
  assert.deepEqual(r2, { sent: false, reason: 'missing_config' });
});

test('sendTelegramTestAlert: envía POST con el mensaje de prueba y devuelve messageId', async () => {
  let calledUrl;
  let calledOptions;
  const okFetch = async (url, options) => {
    calledUrl = url;
    calledOptions = options;
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: { message_id: 7 } }),
    };
  };

  const res = await sendTelegramTestAlert({
    token: '123:ABC',
    chatId: '@dermacontest',
    fetchImpl: okFetch,
  });

  assert.deepEqual(res, { sent: true, messageId: 7 });
  assert.equal(calledUrl, 'https://api.telegram.org/bot123:ABC/sendMessage');
  assert.equal(calledOptions.method, 'POST');
  const body = JSON.parse(calledOptions.body);
  assert.equal(body.chat_id, '@dermacontest');
  assert.equal(body.parse_mode, 'HTML');
  assert.equal(body.disable_web_page_preview, true);
  assert.equal(body.text, formatTelegramTestMessage());
});

test('sendTelegramTestAlert: propaga errores de la API de Telegram', async () => {
  const errFetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ ok: false, description: 'Unauthorized' }),
  });

  await assert.rejects(
    () =>
      sendTelegramTestAlert({
        token: 'bad',
        chatId: '@dermacontest',
        fetchImpl: errFetch,
      }),
    /Telegram API error: Unauthorized/
  );
});
