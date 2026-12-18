import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const AEDV_BECAS_URL = 'https://aedv.es/becas/';
const USER_AGENT = 'Dermacontest-Checker/1.0';
const MAX_PDF_BYTES = 20 * 1024 * 1024;
const MAX_PDFTOTEXT_BUFFER = 10 * 1024 * 1024;
const MIN_TEXT_CHARS = 40;
const MAX_TEXT_CHARS = 24000;

export const VALID_TIPOS = ['premio', 'beca', 'ayuda', 'concurso'];

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';
const NVIDIA_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';
const OPENAI_BASE_URL = 'https://api.openai.com/v1';
const OPENAI_MODEL = 'gpt-4o-mini';

// ---------- Utilidades puras ----------

export function slugifyId(nombre, anio, existingIds = new Set()) {
  let base = String(nombre)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!base.endsWith(`-${anio}`)) base = `${base}-${anio}`;

  let id = base;
  let n = 2;
  while (existingIds.has(id)) id = `${base}-${n++}`;
  return id;
}

export function isIsoDate(val) {
  if (typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const d = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === val;
}

export function inferYear(entry, pdfUrl) {
  for (const iso of [entry?.plazo_fin, entry?.plazo_inicio]) {
    if (isIsoDate(iso)) return Number(iso.slice(0, 4));
  }
  const match = String(pdfUrl ?? '').match(/\/uploads\/(\d{4})\//);
  return match ? Number(match[1]) : null;
}

export function parseJsonFromLlm(raw) {
  const cleaned = String(raw ?? '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```(?:json)?/gi, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end < start) throw new Error('La respuesta del LLM no contiene JSON');
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw new Error('La respuesta del LLM no es JSON válido');
  }
}

function fail(msg) {
  throw new Error(`Convocatoria inválida: ${msg}`);
}

function isHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function nullableText(value, field) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') fail(`${field} debe ser texto o null`);
  return value.trim();
}

export function validateConvocatoria(raw, { pdfUrl, existingIds = new Set(), fallbackYear } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('la salida no es un objeto');

  const nombre = typeof raw.nombre === 'string' ? raw.nombre.trim() : '';
  if (!nombre) fail('nombre vacío');
  const tipo = typeof raw.tipo === 'string' ? raw.tipo.trim().toLowerCase() : raw.tipo;
  if (!VALID_TIPOS.includes(tipo)) fail(`tipo inválido (${raw.tipo})`);

  const paraResidentes = raw.para_residentes ?? null;
  if (paraResidentes !== null && typeof paraResidentes !== 'boolean') {
    fail('para_residentes debe ser true, false o null');
  }

  const plazoInicio = raw.plazo_inicio ?? null;
  const plazoFin = raw.plazo_fin ?? null;
  const fechaResolucion = raw.fecha_resolucion ?? null;
  for (const [field, value] of [
    ['plazo_inicio', plazoInicio],
    ['plazo_fin', plazoFin],
    ['fecha_resolucion', fechaResolucion],
  ]) {
    if (value !== null && !isIsoDate(value)) fail(`${field} debe ser YYYY-MM-DD o null (${value})`);
  }
  if (plazoInicio && plazoFin && plazoInicio > plazoFin) fail('plazo_inicio posterior a plazo_fin');

  const dotacionEur = raw.dotacion_eur ?? null;
  if (dotacionEur !== null && (!Number.isInteger(dotacionEur) || dotacionEur < 0)) {
    fail('dotacion_eur debe ser entero >= 0 o null');
  }

  const urlInscripcion = raw.url_inscripcion ?? null;
  if (urlInscripcion !== null && !isHttpUrl(urlInscripcion)) fail('url_inscripcion debe ser http(s) o null');

  const anio = inferYear({ plazo_fin: plazoFin, plazo_inicio: plazoInicio }, pdfUrl) ?? fallbackYear;
  if (!Number.isInteger(anio)) fail('no se puede determinar el año');

  return {
    anio,
    entry: {
      id: slugifyId(nombre, anio, existingIds),
      nombre,
      tipo,
      organizador: nullableText(raw.organizador, 'organizador'),
      patrocinador: nullableText(raw.patrocinador, 'patrocinador'),
      dotacion_eur: dotacionEur,
      dotacion: nullableText(raw.dotacion, 'dotacion'),
      plazo_inicio: plazoInicio,
      plazo_fin: plazoFin,
      fecha_resolucion: fechaResolucion,
      para_residentes: paraResidentes,
      requisitos: nullableText(raw.requisitos, 'requisitos'),
      entrega: nullableText(raw.entrega, 'entrega'),
      url_bases: pdfUrl,
      url_inscripcion: urlInscripcion,
    },
  };
}

// ---------- Persistencia en data/ ----------

const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');

function addAnio(dataDir, anio) {
  const file = path.join(dataDir, 'anios.json');
  const data = existsSync(file) ? readJson(file) : { anios: [] };
  if (data.anios.includes(anio)) return;
  data.anios = [...data.anios, anio].sort((a, b) => b - a);
  writeJson(file, data);
}

export function upsertConvocatoriaIntoData({ dataDir, entry, anio }) {
  mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, `convocatorias-${anio}.json`);
  const data = existsSync(file)
    ? readJson(file)
    : {
        anio,
        fuente: AEDV_BECAS_URL,
        extraido_de: 'Bases en PDF publicadas en aedv.es',
        convocatorias: [],
      };

  const convocatorias = data.convocatorias ?? [];
  const url = entry.url_bases.trim();
  if (convocatorias.some(c => c.url_bases?.trim() === url)) {
    return { added: false, reason: 'duplicate_url' };
  }

  data.convocatorias = [...convocatorias, entry];
  writeJson(file, data);
  addAnio(dataDir, anio);
  return { added: true, file };
}

function loadExistingIds(dataDir) {
  const ids = new Set();
  for (const file of readdirSync(dataDir)) {
    if (!/^convocatorias-\d{4}\.json$/.test(file)) continue;
    for (const c of readJson(path.join(dataDir, file)).convocatorias ?? []) ids.add(c.id);
  }
  return ids;
}

// ---------- PDF ----------

export function isAllowedPdfUrl(value) {
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    return u.protocol === 'https:' && (host === 'aedv.es' || host.endsWith('.aedv.es'));
  } catch {
    return false;
  }
}

export async function downloadAndExtractPdfText(pdfUrl, { fetchImpl = fetch } = {}) {
  if (!isAllowedPdfUrl(pdfUrl)) throw new Error(`URL de PDF no permitida: ${pdfUrl}`);
  const res = await fetchImpl(pdfUrl, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} descargando ${pdfUrl}`);

  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_PDF_BYTES) throw new Error(`PDF demasiado grande (${bytes.length} bytes)`);

  const tmpFile = path.join(os.tmpdir(), `aedv-${randomUUID()}.pdf`);
  let text;
  try {
    writeFileSync(tmpFile, bytes);
    text = execFileSync('pdftotext', ['-layout', tmpFile, '-'], {
      encoding: 'utf8',
      maxBuffer: MAX_PDFTOTEXT_BUFFER,
    });
  } finally {
    rmSync(tmpFile, { force: true });
  }

  if (text.replace(/\s/g, '').length < MIN_TEXT_CHARS) {
    throw new Error('PDF sin texto extraíble (¿escaneado?)');
  }
  return text.length > MAX_TEXT_CHARS ? text.slice(0, MAX_TEXT_CHARS) : text;
}

// ---------- LLM ----------

function buildPrompt(pdfText, pdfUrl) {
  return `Eres un extractor de datos de convocatorias de la AEDV (dermatología española). A partir de las bases en PDF que se incluyen abajo, devuelve ÚNICAMENTE un objeto JSON (sin prosa, sin markdown) con exactamente estas claves:
{
  "nombre": string,
  "tipo": "premio" | "beca" | "ayuda" | "concurso",
  "organizador": string | null,
  "patrocinador": string | null,
  "dotacion_eur": integer | null,
  "dotacion": string | null,
  "plazo_inicio": "YYYY-MM-DD" | null,
  "plazo_fin": "YYYY-MM-DD" | null,
  "fecha_resolucion": "YYYY-MM-DD" | null,
  "para_residentes": true | false | null,
  "requisitos": string | null,
  "entrega": string | null,
  "url_inscripcion": string | null
}

Reglas:
- "tipo": exactamente uno de "premio", "beca", "ayuda", "concurso".
- "para_residentes": true si los residentes MIR de dermatología pueden optar; false si los residentes están expresamente excluidos o si es solo para dermatólogos adjuntos; null si las bases no lo especifican.
- Fechas: formato YYYY-MM-DD o null. "plazo_fin" es la fecha límite de presentación de solicitudes o trabajos, NUNCA la fecha del congreso, de la entrega del premio ni de la ceremonia.
- "dotacion_eur": importe total o importe por premio en euros como entero (p. ej. "12.000 €" -> 12000; "16 mil euros" -> 16000); null si no es monetaria o no se indica.
- "url_inscripcion": URL donde se inscribe o presenta la solicitud, o null.
- Nunca inventes datos. Si un dato no aparece en las bases, usa null.

URL del PDF: ${pdfUrl}

--- TEXTO DEL PDF ---
${pdfText}
--- FIN DEL TEXTO ---`;
}

function buildConfig(apiKey, { base, model }, env) {
  const cleanBase = (env.LLM_BASE_URL?.trim() || base).replace(/\/+$/, '');
  return {
    apiKey,
    endpoint: cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`,
    model: env.LLM_MODEL?.trim() || model,
  };
}

export function resolveLlmConfig(env) {
  const candidates = [
    [env.LLM_API_KEY, { base: OPENAI_BASE_URL, model: OPENAI_MODEL }],
    [env.NVIDIA_API_KEY, { base: NVIDIA_BASE_URL, model: NVIDIA_MODEL }],
    [env.OPENAI_API_KEY, { base: OPENAI_BASE_URL, model: OPENAI_MODEL }],
  ];
  for (const [rawKey, defaults] of candidates) {
    const apiKey = rawKey?.trim();
    if (apiKey) return buildConfig(apiKey, defaults, env);
  }
  return null;
}

export async function extractConvocatoriaWithLlm({
  pdfText,
  pdfUrl,
  existingIds,
  fallbackYear,
  config,
  fetchImpl = fetch,
}) {
  const res = await fetchImpl(config.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      messages: [{ role: 'user', content: buildPrompt(pdfText, pdfUrl) }],
    }),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 300);
    throw new Error(`LLM HTTP ${res.status}: ${detail}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('LLM sin contenido en choices[0].message.content');

  return validateConvocatoria(parseJsonFromLlm(content), { pdfUrl, existingIds, fallbackYear });
}

// ---------- CLI ----------

export function writeGithubOutput({ published, publishedPdfs, failedPdfs }, outPath = process.env.GITHUB_OUTPUT) {
  if (!outPath) return;
  const delim = `EOF_${randomUUID().replaceAll('-', '')}`;
  appendFileSync(outPath, `published=${published}\n`);
  appendFileSync(outPath, `published_pdfs<<${delim}\n${publishedPdfs.join('\n')}\n${delim}\n`);
  appendFileSync(outPath, `failed_pdfs<<${delim}\n${failedPdfs.join('\n')}\n${delim}\n`);
}

async function main() {
  const dryRun = process.env.DRY_RUN === 'true' || process.argv.includes('--dry-run');
  const urls = [...(process.env.NEW_PDFS ?? '').split('\n'), ...process.argv.slice(2)]
    .map(u => u.trim())
    .filter(u => u && u !== '--dry-run');
  const publishedPdfs = [];
  const failedPdfs = [];

  const config = resolveLlmConfig(process.env);
  if (!config) {
    if (dryRun) {
      console.error('Sin API key de LLM (NVIDIA_API_KEY, LLM_API_KEY u OPENAI_API_KEY).');
      process.exit(1);
    }
    console.warn('Sin API key de LLM (NVIDIA_API_KEY, LLM_API_KEY u OPENAI_API_KEY): no se extrae nada.');
    failedPdfs.push(...urls.map(u => `${u} (no_llm_api_key)`));
  } else {
    const existingIds = loadExistingIds(DATA_DIR);
    for (const url of urls) {
      try {
        const pdfText = await downloadAndExtractPdfText(url);
        const { entry, anio } = await extractConvocatoriaWithLlm({
          pdfText,
          pdfUrl: url,
          existingIds,
          fallbackYear: new Date().getUTCFullYear(),
          config,
        });
        if (dryRun) {
          console.log(`[DRY RUN] Extraída (${anio}) desde ${url}:\n${JSON.stringify(entry, null, 2)}`);
          continue;
        }
        const result = upsertConvocatoriaIntoData({ dataDir: DATA_DIR, entry, anio });
        if (!result.added) throw new Error(result.reason);
        existingIds.add(entry.id);
        publishedPdfs.push(url);
        console.log(`Publicada ${entry.id} (${anio}) desde ${url}`);
      } catch (err) {
        console.error(`Fallo con ${url}: ${err.message}`);
        if (dryRun) process.exitCode = 1;
        const safeMsg = err.message.replace(/[\r\n\t`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
        failedPdfs.push(`${url} (${safeMsg})`);
      }
    }
  }

  if (!dryRun) {
    writeGithubOutput({ published: publishedPdfs.length > 0, publishedPdfs, failedPdfs });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
