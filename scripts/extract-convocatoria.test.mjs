import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  VALID_TIPOS,
  slugifyId,
  isIsoDate,
  inferYear,
  parseJsonFromLlm,
  validateConvocatoria,
  upsertConvocatoriaIntoData,
  resolveLlmConfig,
  extractConvocatoriaWithLlm,
  downloadAndExtractPdfText,
  writeGithubOutput,
} from './extract-convocatoria.mjs';

const PDF_URL = 'https://aedv.es/wp-content/uploads/2027/01/1.-Premio-Catedra.pdf';
const PDF_URL_2 = 'https://aedv.es/wp-content/uploads/2027/01/2.-Beca-Otra.pdf';
const OPTS = { pdfUrl: PDF_URL, existingIds: new Set(), fallbackYear: 2027 };

function validRaw(overrides = {}) {
  return {
    nombre: 'Premio Cátedra Innovación',
    tipo: 'premio',
    organizador: 'AEDV',
    patrocinador: 'Laboratorio X',
    dotacion_eur: 3000,
    dotacion: '3.000 € brutos',
    plazo_inicio: '2027-01-12',
    plazo_fin: '2027-04-20',
    fecha_resolucion: '2027-05-13',
    para_residentes: true,
    requisitos: 'Residentes de dermatología.',
    entrega: 'Congreso Nacional AEDV 2027',
    url_bases: 'https://otra.url/x.pdf',
    url_inscripcion: 'https://example.com/login',
    ...overrides,
  };
}

// --- slugifyId ---

test('slugifyId: quita acentos y ñ, colapsa caracteres y añade el año', () => {
  assert.equal(slugifyId('Premio Cátedra Innovación', 2027, new Set()), 'premio-catedra-innovacion-2027');
  assert.equal(slugifyId('Beca  "Ñandú" / 2027!!', 2027, new Set()), 'beca-nandu-2027');
});

test('slugifyId: no duplica el año si ya aparece al final', () => {
  assert.equal(slugifyId('Premio 2027', 2027, new Set()), 'premio-2027');
});

test('slugifyId: desambigua colisiones con -2, -3', () => {
  const base = 'premio-catedra-innovacion-2027';
  assert.equal(slugifyId('Premio Cátedra Innovación', 2027, new Set([base])), `${base}-2`);
  assert.equal(slugifyId('Premio Cátedra Innovación', 2027, new Set([base, `${base}-2`])), `${base}-3`);
});

// --- isIsoDate ---

test('isIsoDate: acepta fechas YYYY-MM-DD reales', () => {
  assert.equal(isIsoDate('2027-04-20'), true);
  assert.equal(isIsoDate('2027-02-28'), true);
});

test('isIsoDate: rechaza fechas imposibles, otros formatos y vacíos', () => {
  for (const bad of ['2027-02-30', '2027-13-01', '20/04/2027', null, '']) {
    assert.equal(isIsoDate(bad), false, `debería rechazar ${bad}`);
  }
});

// --- inferYear ---

test('inferYear: prioriza plazo_fin, luego plazo_inicio, luego la URL', () => {
  assert.equal(inferYear({ plazo_fin: '2027-04-20', plazo_inicio: '2026-12-01' }, PDF_URL), 2027);
  assert.equal(inferYear({ plazo_fin: null, plazo_inicio: '2027-01-12' }, 'https://aedv.es/x.pdf'), 2027);
  assert.equal(
    inferYear({ plazo_fin: null, plazo_inicio: null }, 'https://aedv.es/wp-content/uploads/2028/02/x.pdf'),
    2028,
  );
  assert.equal(inferYear({ plazo_fin: null, plazo_inicio: null }, 'https://aedv.es/x.pdf'), null);
});

// --- parseJsonFromLlm ---

test('parseJsonFromLlm: JSON plano, con fences y precedido de <think>', () => {
  assert.deepEqual(parseJsonFromLlm('{"a":1}'), { a: 1 });
  assert.deepEqual(parseJsonFromLlm('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJsonFromLlm('<think>\nme planteo {algo} aquí\n</think>\n{"a":1}'), { a: 1 });
});

test('parseJsonFromLlm: lanza error si no hay JSON', () => {
  assert.throws(() => parseJsonFromLlm('no tengo datos'), /JSON/);
});

// --- validateConvocatoria ---

test('validateConvocatoria: acepta entrada válida, fuerza url_bases, genera id e infiere anio', () => {
  const { entry, anio } = validateConvocatoria(validRaw(), OPTS);
  assert.equal(anio, 2027);
  assert.equal(entry.url_bases, PDF_URL);
  assert.equal(entry.id, 'premio-catedra-innovacion-2027');
  assert.equal(entry.nombre, 'Premio Cátedra Innovación');
  assert.equal(entry.para_residentes, true);
  assert.equal(entry.anio, undefined);
});

test('validateConvocatoria: VALID_TIPOS contiene los cuatro tipos permitidos', () => {
  assert.deepEqual([...VALID_TIPOS].sort(), ['ayuda', 'beca', 'concurso', 'premio']);
});

const INVALID_CASES = [
  ['nombre nulo', validRaw({ nombre: null }), /nombre/],
  ['nombre vacío', validRaw({ nombre: '   ' }), /nombre/],
  ['tipo inválido', validRaw({ tipo: 'subvencion' }), /tipo/],
  ['para_residentes como texto', validRaw({ para_residentes: 'si' }), /para_residentes/],
  ['fecha inexistente', validRaw({ plazo_fin: '2027-02-30' }), /plazo_fin/],
  ['plazo_inicio posterior a plazo_fin', validRaw({ plazo_inicio: '2027-05-01', plazo_fin: '2027-04-20' }), /plazo_inicio/],
  ['dotación negativa', validRaw({ dotacion_eur: -1 }), /dotacion_eur/],
  ['dotación no entera', validRaw({ dotacion_eur: 12.5 }), /dotacion_eur/],
  ['url_inscripcion sin http', validRaw({ url_inscripcion: 'comunicaciones.example.com' }), /url_inscripcion/],
];

for (const [name, raw, pattern] of INVALID_CASES) {
  test(`validateConvocatoria: rechaza ${name}`, () => {
    assert.throws(() => validateConvocatoria(raw, OPTS), pattern);
  });
}

// --- upsertConvocatoriaIntoData ---

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');

test('upsertConvocatoriaIntoData: crea convocatorias-2027.json y anios.json si no existen', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aedv-data-'));
  try {
    const { entry } = validateConvocatoria(validRaw(), OPTS);
    const res = upsertConvocatoriaIntoData({ dataDir: dir, entry, anio: 2027 });

    assert.equal(res.added, true);
    const file = readJson(path.join(dir, 'convocatorias-2027.json'));
    assert.equal(file.anio, 2027);
    assert.equal(file.convocatorias.length, 1);
    assert.equal(file.convocatorias[0].id, entry.id);
    assert.deepEqual(readJson(path.join(dir, 'anios.json')).anios, [2027]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('upsertConvocatoriaIntoData: inserta 2027 ordenado descendente y no duplica el año', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aedv-data-'));
  try {
    writeJson(path.join(dir, 'anios.json'), { anios: [2026, 2025] });
    const first = validateConvocatoria(validRaw(), OPTS).entry;
    const second = validateConvocatoria(validRaw({ nombre: 'Beca Otra' }), { ...OPTS, pdfUrl: PDF_URL_2 }).entry;

    upsertConvocatoriaIntoData({ dataDir: dir, entry: first, anio: 2027 });
    const res = upsertConvocatoriaIntoData({ dataDir: dir, entry: second, anio: 2027 });

    assert.equal(res.added, true);
    assert.deepEqual(readJson(path.join(dir, 'anios.json')).anios, [2027, 2026, 2025]);
    assert.equal(readJson(path.join(dir, 'convocatorias-2027.json')).convocatorias.length, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('upsertConvocatoriaIntoData: omite duplicados por url_bases', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aedv-data-'));
  try {
    const { entry } = validateConvocatoria(validRaw(), OPTS);
    upsertConvocatoriaIntoData({ dataDir: dir, entry, anio: 2027 });
    const res = upsertConvocatoriaIntoData({ dataDir: dir, entry, anio: 2027 });

    assert.deepEqual(res, { added: false, reason: 'duplicate_url' });
    assert.equal(readJson(path.join(dir, 'convocatorias-2027.json')).convocatorias.length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// --- resolveLlmConfig ---

const NVIDIA_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';

test('resolveLlmConfig: usa NVIDIA_API_KEY con endpoint y modelo por defecto', () => {
  assert.deepEqual(resolveLlmConfig({ NVIDIA_API_KEY: 'nv-key' }), {
    apiKey: 'nv-key',
    endpoint: NVIDIA_ENDPOINT,
    model: NVIDIA_MODEL,
  });
});

test('resolveLlmConfig: NVIDIA_API_KEY tiene preferencia sobre OPENAI_API_KEY', () => {
  assert.equal(resolveLlmConfig({ NVIDIA_API_KEY: 'nv', OPENAI_API_KEY: 'oa' }).apiKey, 'nv');
});

test('resolveLlmConfig: LLM_API_KEY, LLM_BASE_URL y LLM_MODEL sobrescriben los valores', () => {
  assert.deepEqual(
    resolveLlmConfig({ LLM_API_KEY: 'k', LLM_BASE_URL: 'https://api.example.com/v1/', LLM_MODEL: 'm1' }),
    { apiKey: 'k', endpoint: 'https://api.example.com/v1/chat/completions', model: 'm1' },
  );
});

test('resolveLlmConfig: OPENAI_API_KEY como fallback', () => {
  assert.deepEqual(resolveLlmConfig({ OPENAI_API_KEY: 'oa' }), {
    apiKey: 'oa',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
  });
});

test('resolveLlmConfig: devuelve null sin ninguna key (ni vacías)', () => {
  assert.equal(resolveLlmConfig({}), null);
  assert.equal(resolveLlmConfig({ NVIDIA_API_KEY: '  ' }), null);
});

// --- extractConvocatoriaWithLlm ---

const CONFIG = { apiKey: 'test-key', endpoint: 'https://llm.example.com/v1/chat/completions', model: 'test-model' };
const llmOk = content => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) });
const extractWith = fetchImpl =>
  extractConvocatoriaWithLlm({
    pdfText: 'Texto de las bases del premio',
    pdfUrl: PDF_URL,
    existingIds: new Set(),
    fallbackYear: 2027,
    config: CONFIG,
    fetchImpl,
  });

test('extractConvocatoriaWithLlm: envía payload correcto y devuelve entrada validada', async () => {
  let call;
  const fetchImpl = async (url, options) => {
    call = { url, options };
    return llmOk(JSON.stringify(validRaw()));
  };

  const res = await extractWith(fetchImpl);

  assert.equal(call.url, CONFIG.endpoint);
  assert.equal(call.options.method, 'POST');
  assert.equal(call.options.headers.Authorization, 'Bearer test-key');
  const body = JSON.parse(call.options.body);
  assert.equal(body.model, 'test-model');
  assert.equal(body.temperature, 0);
  assert.match(body.messages.at(-1).content, /Texto de las bases del premio/);
  assert.equal(res.anio, 2027);
  assert.equal(res.entry.url_bases, PDF_URL);
  assert.equal(res.entry.id, 'premio-catedra-innovacion-2027');
});

test('extractConvocatoriaWithLlm: lanza error claro ante HTTP de error', async () => {
  const fetchImpl = async () => ({ ok: false, status: 429, text: async () => 'rate limited' });
  await assert.rejects(extractWith(fetchImpl), /LLM HTTP 429/);
});

test('extractConvocatoriaWithLlm: lanza error claro si la salida no cumple el esquema', async () => {
  const fetchImpl = async () => llmOk(JSON.stringify(validRaw({ tipo: 'subvencion' })));
  await assert.rejects(extractWith(fetchImpl), /tipo/);
});

// --- downloadAndExtractPdfText (solo ramas sin pdftotext) ---

test('downloadAndExtractPdfText: lanza si la descarga no es ok', async () => {
  const fetchImpl = async () => ({ ok: false, status: 404 });
  await assert.rejects(downloadAndExtractPdfText(PDF_URL, { fetchImpl }), /404/);
});

test('downloadAndExtractPdfText: rechaza PDFs de más de 20 MB', async () => {
  const big = new Uint8Array(20 * 1024 * 1024 + 1);
  const fetchImpl = async () => ({ ok: true, status: 200, arrayBuffer: async () => big.buffer });
  await assert.rejects(downloadAndExtractPdfText(PDF_URL, { fetchImpl }), /demasiado grande/);
});

test('downloadAndExtractPdfText: rechaza URLs fuera de aedv.es o sin HTTPS (anti-SSRF)', async () => {
  let called = false;
  const fetchImpl = async () => {
    called = true;
    return { ok: true };
  };
  await assert.rejects(
    downloadAndExtractPdfText('http://169.254.169.254/latest/meta-data.pdf', { fetchImpl }),
    /no permitida/,
  );
  await assert.rejects(
    downloadAndExtractPdfText('https://evil.example/a.pdf', { fetchImpl }),
    /no permitida/,
  );
  assert.equal(called, false);
});

test('validateConvocatoria: normaliza tipo en mayúsculas', () => {
  const { entry } = validateConvocatoria(validRaw({ tipo: 'PREMIO' }), OPTS);
  assert.equal(entry.tipo, 'premio');
});

test('writeGithubOutput: usa delimitador único resistente a EOF en los datos', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-out-'));
  try {
    const out = path.join(dir, 'output.txt');
    writeGithubOutput(
      { published: false, publishedPdfs: [], failedPdfs: ['https://aedv.es/a.pdf\nEOF\nMALICIOUS=1'] },
      out,
    );
    const content = fs.readFileSync(out, 'utf8');
    assert.match(content, /^published=false\n/m);
    assert.match(content, /failed_pdfs<<EOF_[0-9a-f]+\n/);
    assert.doesNotMatch(content, /failed_pdfs<<EOF\n/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
