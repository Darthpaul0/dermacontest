// Lógica pura de filtrado y ordenación de convocatorias. Sin DOM.

/**
 * Elige el año por defecto: el año actual si existe en la lista, si no el más reciente.
 * @param {number[]} anios
 * @param {number} anioActual
 * @returns {number|null}
 */
export function seleccionarAnioPorDefecto(anios, anioActual) {
  if (!Array.isArray(anios) || anios.length === 0) return null;
  if (anios.includes(anioActual)) return anioActual;
  return Math.max(...anios);
}

/**
 * Estado de una convocatoria respecto a una fecha.
 * @param {{plazo_inicio: string|null, plazo_fin: string|null}} c
 * @param {string} hoy 'YYYY-MM-DD'
 * @returns {'proxima'|'abierta'|'cerrada'|'sin_plazo'}
 */
export function estadoConvocatoria(c, hoy) {
  if (c.plazo_fin == null) return 'sin_plazo';
  if (c.plazo_inicio != null && hoy < c.plazo_inicio) return 'proxima';
  if (hoy > c.plazo_fin) return 'cerrada';
  return 'abierta';
}

function esAbiertaOProxima(c, hoy) {
  const estado = estadoConvocatoria(c, hoy);
  return estado === 'abierta' || estado === 'proxima';
}

function compararConvocatorias(a, b, hoy) {
  const grupoA = esAbiertaOProxima(a, hoy) ? 0 : 1;
  const grupoB = esAbiertaOProxima(b, hoy) ? 0 : 1;
  if (grupoA !== grupoB) return grupoA - grupoB;

  const sinFinA = a.plazo_fin == null;
  const sinFinB = b.plazo_fin == null;
  if (sinFinA !== sinFinB) return sinFinA ? 1 : -1;
  if (!sinFinA && a.plazo_fin !== b.plazo_fin) return a.plazo_fin < b.plazo_fin ? -1 : 1;

  return a.nombre.localeCompare(b.nombre, 'es');
}

function cumpleDotacion(c, dotacion) {
  if (dotacion === 'todas') return true;
  if (c.dotacion_eur == null) return false;
  if (dotacion === 'hasta-2000') return c.dotacion_eur <= 2000;
  if (dotacion === '2001-5000') return c.dotacion_eur > 2000 && c.dotacion_eur <= 5000;
  if (dotacion === 'mas-5000') return c.dotacion_eur > 5000;
  return true;
}

/**
 * Filtra y ordena convocatorias. No muta la entrada.
 * @param {object[]} convocatorias
 * @param {{tipo?: string, residentes?: string, estado?: string, dotacion?: string}} opciones
 *   tipo: 'todos'|'premio'|'beca'|'ayuda'|'concurso'
 *   residentes: 'todos'|'si'|'no' ('si': para_residentes === true; 'no': para_residentes === false)
 *   estado: 'todas'|'abiertas' (solo estado 'abierta')
 *   dotacion: 'todas'|'hasta-2000'|'2001-5000'|'mas-5000'
 * @param {string} hoy 'YYYY-MM-DD'
 * @returns {object[]} array nuevo
 */
export function filtrarYOrdenar(convocatorias, opciones = {}, hoy) {
  const { tipo = 'todos', residentes = 'todos', estado = 'todas', dotacion = 'todas' } = opciones;

  return convocatorias
    .filter(c =>
      (tipo === 'todos' || c.tipo === tipo) &&
      (residentes === 'todos' ||
        (residentes === 'si' && c.para_residentes === true) ||
        (residentes === 'no' && c.para_residentes === false)) &&
      (estado === 'todas' || estadoConvocatoria(c, hoy) === 'abierta') &&
      cumpleDotacion(c, dotacion))
    .sort((a, b) => compararConvocatorias(a, b, hoy));
}

// Provincias (claves normalizadas: sin acentos, minúsculas, sin espacios sobrantes) agrupadas por Comunidad Autónoma.
// Incluye las formas cooficiales. Ceuta y Melilla son ciudades autónomas: se devuelven con su propio nombre.
const PROVINCIAS_POR_COMUNIDAD = {
  'Andalucía': ['almeria', 'cadiz', 'cordoba', 'granada', 'huelva', 'jaen', 'malaga', 'sevilla'],
  'Aragón': ['huesca', 'teruel', 'zaragoza'],
  'Principado de Asturias': ['asturias'],
  'Islas Baleares': ['islas baleares', 'illes balears', 'baleares'],
  'Canarias': ['las palmas', 'santa cruz de tenerife'],
  'Cantabria': ['cantabria'],
  'Castilla y León': ['avila', 'burgos', 'leon', 'palencia', 'salamanca', 'segovia', 'soria', 'valladolid', 'zamora'],
  'Castilla-La Mancha': ['albacete', 'ciudad real', 'cuenca', 'guadalajara', 'toledo'],
  'Cataluña': ['barcelona', 'girona', 'gerona', 'lleida', 'lerida', 'tarragona'],
  'Comunidad Valenciana': ['alicante', 'alacant', 'castellon', 'castello', 'valencia'],
  'Extremadura': ['badajoz', 'caceres'],
  'Galicia': ['a coruna', 'la coruna', 'lugo', 'ourense', 'orense', 'pontevedra'],
  'Comunidad de Madrid': ['madrid'],
  'Región de Murcia': ['murcia'],
  'Comunidad Foral de Navarra': ['navarra'],
  'País Vasco': ['alava', 'araba', 'bizkaia', 'vizcaya', 'gipuzkoa', 'guipuzcoa'],
  'La Rioja': ['la rioja', 'rioja'],
  'Ceuta': ['ceuta'],
  'Melilla': ['melilla'],
};

const COMUNIDAD_POR_PROVINCIA = new Map(
  Object.entries(PROVINCIAS_POR_COMUNIDAD).flatMap(([comunidad, provincias]) =>
    provincias.map(provincia => [provincia, comunidad])),
);

function normalizarProvincia(texto) {
  return String(texto).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * Comunidad Autónoma (nombre canónico en español) de una provincia.
 * @param {string|null|undefined} provincia
 * @returns {string|null} null si no se reconoce
 */
export function comunidadAutonomaDeProvincia(provincia) {
  if (provincia == null) return null;
  return COMUNIDAD_POR_PROVINCIA.get(normalizarProvincia(provincia)) ?? null;
}

/**
 * Comunidades Autónomas presentes en los ganadores, únicas y ordenadas.
 * Ignora los ganadores cuya provincia no se reconoce.
 * @param {object[]} ganadores
 * @returns {string[]}
 */
export function comunidadesAutonomasDisponibles(ganadores) {
  const comunidades = new Set();
  for (const g of ganadores) {
    const comunidad = comunidadAutonomaDeProvincia(g.provincia);
    if (comunidad) comunidades.add(comunidad);
  }
  return [...comunidades].sort((a, b) => a.localeCompare(b, 'es'));
}

/**
 * Filtra ganadores por año y comunidad, y ordena por año descendente, evento y premio.
 * @param {object[]} ganadores
 * @param {{anio?: number|string, comunidad?: string}} opciones
 *   comunidad: 'todas' o nombre canónico de la Comunidad Autónoma
 * @returns {object[]}
 */
export function filtrarGanadores(ganadores, opciones = {}) {
  const { anio = 'todos', comunidad = 'todas' } = opciones;
  return ganadores
    .filter(g => anio === 'todos' || g.anio === anio)
    .filter(g => comunidad === 'todas' || comunidadAutonomaDeProvincia(g.provincia) === comunidad)
    .sort((a, b) =>
      b.anio - a.anio ||
      a.evento.localeCompare(b.evento, 'es') ||
      a.premio.localeCompare(b.premio, 'es'));
}

/**
 * Agrupa premios por hospital, ordenado por número de premios descendente.
 * @param {object[]} ganadores
 * @returns {{hospital: string, provincia?: string, premios: number}[]}
 */
export function rankingHospitales(ganadores) {
  const conteo = new Map();
  for (const g of ganadores) {
    if (!g.hospital) continue;
    const previo = conteo.get(g.hospital) ?? { premios: 0, provincia: null };
    conteo.set(g.hospital, {
      premios: previo.premios + 1,
      provincia: previo.provincia || g.provincia || null,
    });
  }
  return [...conteo.entries()]
    .map(([hospital, { premios, provincia }]) => ({ hospital, ...(provincia ? { provincia } : {}), premios }))
    .sort((a, b) => b.premios - a.premios || a.hospital.localeCompare(b.hospital, 'es'));
}

/**
 * Nombre del hospital con su provincia entre paréntesis, p. ej. 'Hospital A (Sevilla)'.
 * @param {string|null} hospital
 * @param {string|null} [provincia]
 * @returns {string|null}
 */
export function formatearHospital(hospital, provincia) {
  if (!hospital) return null;
  return provincia ? `${hospital} (${provincia})` : hospital;
}
