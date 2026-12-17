import { readdirSync, readFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const AEDV_BECAS_URL = 'https://aedv.es/becas/';
const IGNORED_PDF_RE = /(estatutos|codigo-etico)/i;

function loadKnownPdfUrls() {
  const known = new Set();
  for (const file of readdirSync(DATA_DIR)) {
    if (!/^convocatorias-\d{4}\.json$/.test(file)) continue;
    const raw = JSON.parse(readFileSync(path.join(DATA_DIR, file), 'utf8'));
    for (const c of raw.convocatorias ?? []) {
      if (c.url_bases) known.add(c.url_bases.trim());
    }
  }
  return known;
}

async function fetchAedvPdfs() {
  const res = await fetch(AEDV_BECAS_URL, {
    headers: { 'User-Agent': 'Dermacontest-Checker/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${AEDV_BECAS_URL}`);
  const html = await res.text();
  const matches = [...html.matchAll(/https?:\/\/[^"'\s<>]+\.pdf/gi)].map(m => m[0].trim());
  return [...new Set(matches)].filter(u => !IGNORED_PDF_RE.test(u));
}

function writeGithubOutput(hasNew, newPdfs) {
  const outPath = process.env.GITHUB_OUTPUT;
  if (!outPath) return;
  appendFileSync(outPath, `has_new=${hasNew}\n`);
  appendFileSync(outPath, `new_pdfs<<EOF\n${newPdfs.join('\n')}\nEOF\n`);
}

async function main() {
  const known = loadKnownPdfUrls();
  const found = await fetchAedvPdfs();
  const newPdfs = found.filter(u => !known.has(u));

  console.log(`Known PDFs in data/: ${known.size}`);
  console.log(`PDFs found on ${AEDV_BECAS_URL}: ${found.length}`);
  console.log(`New PDFs: ${newPdfs.length}`);
  for (const u of newPdfs) console.log(`  - ${u}`);

  writeGithubOutput(newPdfs.length > 0, newPdfs);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
