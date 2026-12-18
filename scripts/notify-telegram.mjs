import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MAX_MESSAGE_LENGTH = 4096;

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function labelFromPdfUrl(url) {
  try {
    const pathname = new URL(url).pathname;
    const filename = path.posix.basename(pathname);
    return decodeURIComponent(filename) || url;
  } catch {
    return url;
  }
}

export function formatTelegramMessage(urls) {
  const cleanUrls = urls.map(u => u.trim()).filter(Boolean);
  const header =
    cleanUrls.length === 1
      ? '<b>Nueva convocatoria detectada en AEDV</b>'
      : `<b>${cleanUrls.length} nuevas convocatorias detectadas en AEDV</b>`;

  const footer =
    '\n\nConsulta el calendario en <a href="https://dermacontest.com">dermacontest.com</a>';

  const lines = [];
  for (const url of cleanUrls) {
    const label = escapeHtml(labelFromPdfUrl(url));
    const href = escapeHtml(url);
    const bullet = `• <a href="${href}">${label}</a>`;
    const candidate = `${header}\n\n${[...lines, bullet].join('\n')}${footer}`;
    if (candidate.length > MAX_MESSAGE_LENGTH - 64) {
      const remaining = cleanUrls.length - lines.length;
      lines.push(`• …y ${remaining} más en <a href="https://aedv.es/becas/">aedv.es/becas/</a>`);
      break;
    }
    lines.push(bullet);
  }

  return `${header}\n\n${lines.join('\n')}${footer}`;
}

export async function sendTelegramAlert({ token, chatId, urls, fetchImpl = fetch }) {
  const cleanUrls = urls.map(u => u.trim()).filter(Boolean);
  if (cleanUrls.length === 0) {
    return { sent: false, reason: 'no_urls' };
  }
  if (!token || !chatId) {
    return { sent: false, reason: 'missing_config' };
  }

  const text = formatTelegramMessage(cleanUrls);
  const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;

  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.ok) {
    const detail = payload?.description || `HTTP ${res.status}`;
    throw new Error(`Telegram API error: ${detail}`);
  }

  return { sent: true, messageId: payload.result?.message_id };
}

async function main() {
  const envUrls = (process.env.NEW_PDFS ?? '').split(/\r?\n/);
  const argUrls = process.argv.slice(2);
  const urls = (argUrls.length > 0 ? argUrls : envUrls).map(u => u.trim()).filter(Boolean);

  if (urls.length === 0) {
    console.log('No new PDFs to notify.');
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!token || !chatId) {
    console.warn('TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set; skipping Telegram alert.');
    return;
  }

  const result = await sendTelegramAlert({ token, chatId, urls });
  console.log(`Telegram alert sent (message_id=${result.messageId ?? 'unknown'}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
