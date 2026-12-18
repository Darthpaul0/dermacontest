import {
  comunidadesAutonomasDisponibles,
  estadoConvocatoria,
  filtrarGanadores,
  filtrarYOrdenar,
  formatearHospital,
  rankingHospitales,
  seleccionarAnioPorDefecto,
} from './filters.js';
import { initThemeToggle } from './theme.js';

const DATA_DIR = location.pathname.includes('/web/') ? '../data' : './data';
const URL_ANIOS = `${DATA_DIR}/anios.json`;
const URL_GANADORES = `${DATA_DIR}/ganadores.json`;
const urlDatosAnio = anio => `${DATA_DIR}/convocatorias-${anio}.json`;

const GRUPOS_FILTRO = [
  {
    clave: 'tipo',
    etiqueta: 'Tipo',
    opciones: [['todos', 'Todos'], ['premio', 'Premio'], ['beca', 'Beca'], ['ayuda', 'Ayuda'], ['concurso', 'Concurso']],
  },
  {
    clave: 'residentes',
    etiqueta: 'Residentes',
    opciones: [['todos', 'Todos'], ['si', 'Sí'], ['no', 'No']],
  },
  {
    clave: 'estado',
    etiqueta: 'Estado',
    opciones: [['todas', 'Todas'], ['abiertas', 'Solo abiertas']],
  },
  {
    clave: 'dotacion',
    etiqueta: 'Dotación',
    opciones: [
      ['todas', 'Todas'],
      ['hasta-2000', 'Hasta 2.000 €'],
      ['2001-5000', '2.001 – 5.000 €'],
      ['mas-5000', 'Más de 5.000 €'],
    ],
  },
];

const TEXTO_TIPO = { premio: 'Premio', beca: 'Beca', ayuda: 'Ayuda', concurso: 'Concurso' };
const TEXTO_ESTADO = { abierta: 'Abierta', cerrada: 'Cerrada', sin_plazo: 'Sin plazo', proxima: 'Próxima' };

const filtros = { anio: null, tipo: 'todos', residentes: 'todos', estado: 'todas', dotacion: 'todas' };
let anioPorDefecto = null;
let aniosDisponibles = [];
const cachePorAnio = new Map();
let convocatorias = [];

let vistaActiva = 'convocatorias';
let datosGanadores = null;
let filtroAnioGanadores = 'todos';
let filtroComunidadGanadores = 'todas';

const elFiltros = document.getElementById('filtros');
const elBotonFiltros = document.getElementById('boton-filtros');
const elTextoBotonFiltros = document.getElementById('texto-boton-filtros');
const elResultados = document.getElementById('resultados');
const elContador = document.getElementById('contador');
const elTabConvocatorias = document.getElementById('tab-convocatorias');
const elTabHall = document.getElementById('tab-hall-of-fame');
initThemeToggle(document.getElementById('boton-tema'));

function el(tag, texto, clase) {
  const e = document.createElement(tag);
  if (texto != null) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function fila(etiqueta, valor, vacio = false) {
  const div = el('div', null, 'fila');
  const dd = el('dd', valor, vacio ? 'valor-vacio' : null);
  div.append(el('dt', etiqueta), dd);
  return div;
}

function hoyLocal() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// 'YYYY-MM-DD' -> 'DD/MM/AAAA' sin pasar por Date (evita desfases de zona horaria).
function fmtFecha(iso) {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}

function textoPlazo(c, estado) {
  if (c.plazo_fin == null) return 'Sin plazo indicado';
  const hasta = `Hasta el ${fmtFecha(c.plazo_fin)}`;
  return estado === 'proxima' ? `Desde el ${fmtFecha(c.plazo_inicio)}. ${hasta}` : hasta;
}

function textoResidentes(valor) {
  if (valor === true) return { texto: 'Para residentes', data: 'si' };
  if (valor === false) return { texto: 'No es para residentes', data: 'no' };
  return { texto: 'Requisito no indicado', data: 'null' };
}

function esUrlWeb(url) {
  return typeof url === 'string' && /^https?:\/\//.test(url);
}

function crearTarjeta(c, hoy) {
  const estado = estadoConvocatoria(c, hoy);
  const article = el('article', null, 'tarjeta');

  const badges = el('div', null, 'badges');
  const badgeTipo = el('span', TEXTO_TIPO[c.tipo] ?? c.tipo, 'badge');
  badgeTipo.dataset.tipo = c.tipo;
  const badgeEstado = el('span', TEXTO_ESTADO[estado], 'badge');
  badgeEstado.dataset.estado = estado;
  badges.append(badgeTipo, badgeEstado);

  const meta = el('dl', null, 'meta');
  meta.append(fila('Organiza', c.organizador ?? 'No indicado', c.organizador == null));
  meta.append(fila('Patrocina', c.patrocinador ?? 'No indicado', c.patrocinador == null));
  if (c.dotacion != null) {
    const dotacion = fila('Dotación', c.dotacion);
    dotacion.querySelector('dd').classList.add('dotacion');
    meta.append(dotacion);
  } else {
    meta.append(fila('Dotación', 'No indicada', true));
  }
  meta.append(fila('Plazo', textoPlazo(c, estado), c.plazo_fin == null));
  meta.append(fila(
    'Resolución',
    c.fecha_resolucion != null ? fmtFecha(c.fecha_resolucion) : 'No indicada',
    c.fecha_resolucion == null,
  ));

  const residentes = textoResidentes(c.para_residentes);
  const pill = el('span', residentes.texto, 'pill');
  pill.dataset.residentes = residentes.data;
  const filaResidentes = el('div', null, 'fila');
  filaResidentes.append(el('dt', 'Residentes'), el('dd'));
  filaResidentes.querySelector('dd').append(pill);
  meta.append(filaResidentes);

  const req = fila('Requisitos', c.requisitos ?? 'No indicados', c.requisitos == null);
  req.classList.add('fila-ancha');
  meta.append(req);

  const acciones = el('div', null, 'acciones');
  if (esUrlWeb(c.url_bases)) {
    acciones.append(enlaceBoton('Ver bases (PDF)', c.url_bases, false));
  }
  if (esUrlWeb(c.url_inscripcion)) {
    acciones.append(enlaceBoton('Inscripción', c.url_inscripcion, true));
  }

  article.append(badges, el('h2', c.nombre, 'tarjeta-titulo'), meta);
  if (acciones.childElementCount > 0) article.append(acciones);
  return article;
}

function enlaceBoton(texto, href, secundario) {
  const a = el('a', texto, secundario ? 'boton secundario' : 'boton');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

function actualizarBotonFiltros() {
  if (vistaActiva === 'hall-of-fame') {
    const activos = contarFiltrosGanadoresActivos();
    elTextoBotonFiltros.textContent = activos > 0 ? `Filtros (${activos})` : 'Filtros';
    return;
  }
  const activos =
    (filtros.anio !== anioPorDefecto ? 1 : 0) +
    (filtros.tipo !== 'todos' ? 1 : 0) +
    (filtros.residentes !== 'todos' ? 1 : 0) +
    (filtros.estado !== 'todas' ? 1 : 0) +
    (filtros.dotacion !== 'todas' ? 1 : 0);
  elTextoBotonFiltros.textContent = activos > 0 ? `Filtros (${activos})` : 'Filtros';
}

function renderResultados() {
  const hoy = hoyLocal();
  const lista = filtrarYOrdenar(convocatorias, filtros, hoy);

  actualizarBotonFiltros();
  elContador.textContent = `Mostrando ${lista.length} de ${convocatorias.length} convocatorias`;

  if (lista.length === 0) {
    elResultados.replaceChildren(el('p', 'No hay convocatorias que coincidan con estos filtros.', 'vacio'));
    return;
  }
  elResultados.replaceChildren(...lista.map(c => crearTarjeta(c, hoy)));
}

function crearGrupoChips({ clave, etiqueta, opciones, valorActual, alElegir }) {
  const idEtiqueta = `filtro-${clave}`;
  const grupo = el('div', null, 'grupo-filtro');
  grupo.setAttribute('role', 'group');
  grupo.setAttribute('aria-labelledby', idEtiqueta);

  const titulo = el('span', etiqueta, 'etiqueta-filtro');
  titulo.id = idEtiqueta;

  const chips = el('div', null, 'chips');
  for (const [valor, texto] of opciones) {
    const chip = el('button', texto, 'chip');
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(valorActual() === valor));
    chip.addEventListener('click', async () => {
      if (valorActual() === valor) return;
      for (const otro of chips.children) {
        otro.setAttribute('aria-pressed', String(otro === chip));
      }
      await alElegir(valor);
    });
    chips.append(chip);
  }

  grupo.append(titulo, chips);
  return grupo;
}

function crearGrupoFiltro({ clave, etiqueta, opciones }) {
  return crearGrupoChips({
    clave,
    etiqueta,
    opciones,
    valorActual: () => filtros[clave],
    alElegir: async valor => {
      filtros[clave] = valor;
      if (clave === 'anio') {
        await cargarYRenderizarAnio(valor);
      } else {
        renderResultados();
      }
    },
  });
}

function construirFiltros() {
  const grupoAnio = {
    clave: 'anio',
    etiqueta: 'Año',
    opciones: aniosDisponibles.map(a => [a, String(a)]),
  };
  elFiltros.replaceChildren(...[grupoAnio, ...GRUPOS_FILTRO].map(crearGrupoFiltro));
}

function construirFiltrosGanadores() {
  const anios = [...new Set(datosGanadores.ganadores.map(g => g.anio))].sort((a, b) => b - a);
  const comunidades = comunidadesAutonomasDisponibles(datosGanadores.ganadores);
  elFiltros.replaceChildren(
    crearGrupoChips({
      clave: 'anio-ganadores',
      etiqueta: 'Año',
      opciones: [['todos', 'Todos'], ...anios.map(a => [a, String(a)])],
      valorActual: () => filtroAnioGanadores,
      alElegir: valor => {
        filtroAnioGanadores = valor;
        renderHallOfFame();
      },
    }),
    crearGrupoChips({
      clave: 'comunidad-ganadores',
      etiqueta: 'Comunidad Autónoma',
      opciones: [['todas', 'Todas'], ...comunidades.map(c => [c, c])],
      valorActual: () => filtroComunidadGanadores,
      alElegir: valor => {
        filtroComunidadGanadores = valor;
        renderHallOfFame();
      },
    }),
  );
}

function crearRankingHospitales(ganadores) {
  const ranking = rankingHospitales(ganadores);
  const card = el('section', null, 'ranking-card');
  card.append(el('h2', 'Ranking por hospital', 'ranking-titulo'));

  if (ranking.length === 0) {
    card.append(el('p', 'No hay hospitales registrados para este filtro.', 'valor-vacio'));
    return card;
  }

  const max = ranking[0].premios;
  const ul = el('ul', null, 'ranking-lista');
  for (const item of ranking) {
    const li = el('li', null, 'ranking-fila');
    const cab = el('div', null, 'ranking-cabecera');
    cab.append(
      el('span', formatearHospital(item.hospital, item.provincia)),
      el('span', `${item.premios} ${item.premios === 1 ? 'premio' : 'premios'}`, 'ranking-cuenta'),
    );
    const fondo = el('div', null, 'ranking-barra-fondo');
    const barra = el('div', null, 'ranking-barra');
    barra.style.width = `${Math.round((item.premios / max) * 100)}%`;
    fondo.append(barra);
    li.append(cab, fondo);
    ul.append(li);
  }
  card.append(ul);
  return card;
}

function crearTarjetaGanador(g) {
  const article = el('article', null, 'tarjeta');

  const badges = el('div', null, 'badges');
  const badgeAnio = el('span', String(g.anio), 'badge');
  badgeAnio.dataset.estado = 'proxima';
  const badgePremio = el('span', g.premio, 'badge');
  badgePremio.dataset.tipo = 'premio';
  badges.append(badgeAnio, badgePremio);

  const meta = el('dl', null, 'meta');
  meta.append(fila('Evento', g.evento));
  meta.append(fila('Hospital', formatearHospital(g.hospital, g.provincia) ?? 'No indicado', g.hospital == null));
  const trabajo = fila('Trabajo', g.trabajo ?? 'No indicado', g.trabajo == null);
  trabajo.classList.add('fila-ancha');
  meta.append(trabajo);

  article.append(badges, el('h2', g.ganador, 'tarjeta-titulo'), meta);

  if (esUrlWeb(g.fuente_url)) {
    const acciones = el('div', null, 'acciones');
    acciones.append(enlaceBoton('Ver fuente oficial', g.fuente_url, true));
    article.append(acciones);
  }
  return article;
}

function contarFiltrosGanadoresActivos() {
  return (filtroAnioGanadores !== 'todos' ? 1 : 0) + (filtroComunidadGanadores !== 'todas' ? 1 : 0);
}

function renderHallOfFame() {
  const lista = filtrarGanadores(datosGanadores.ganadores, {
    anio: filtroAnioGanadores,
    comunidad: filtroComunidadGanadores,
  });
  actualizarBotonFiltros();
  elContador.textContent = `Mostrando ${lista.length} de ${datosGanadores.ganadores.length} premios registrados`;

  const elementos = [crearRankingHospitales(lista)];
  if (datosGanadores.nota) {
    elementos.push(el('p', datosGanadores.nota, 'nota-gdpr'));
  }
  if (lista.length === 0) {
    elementos.push(el('p', 'No hay ganadores registrados para estos filtros.', 'vacio'));
  } else {
    elementos.push(...lista.map(crearTarjetaGanador));
  }
  elResultados.replaceChildren(...elementos);
}

async function cargarGanadores() {
  if (datosGanadores) return datosGanadores;
  const respuesta = await fetch(URL_GANADORES);
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const datos = await respuesta.json();
  if (!Array.isArray(datos.ganadores)) throw new Error('Formato de ganadores inesperado');
  datosGanadores = datos;
  return datosGanadores;
}

async function activarVista(vista) {
  vistaActiva = vista;
  const esHall = vista === 'hall-of-fame';
  elTabConvocatorias.setAttribute('aria-selected', String(!esHall));
  elTabHall.setAttribute('aria-selected', String(esHall));
  if (location.hash !== `#${vista}`) {
    history.replaceState(null, '', `#${vista}`);
  }

  if (!esHall) {
    construirFiltros();
    renderResultados();
    return;
  }

  elContador.textContent = '';
  elResultados.replaceChildren(el('p', 'Cargando Hall of Fame…', 'aviso'));
  try {
    await cargarGanadores();
    construirFiltrosGanadores();
    renderHallOfFame();
  } catch (err) {
    console.error(err);
    elResultados.replaceChildren(
      el('p', 'No se pudo cargar el Hall of Fame. Recarga la página o inténtalo más tarde.', 'error'),
    );
  }
}

async function cargarAnios() {
  const respuesta = await fetch(URL_ANIOS);
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const datos = await respuesta.json();
  if (!Array.isArray(datos.anios) || datos.anios.length === 0) {
    throw new Error('Formato de años inesperado');
  }
  return [...datos.anios].sort((a, b) => b - a);
}

async function cargarConvocatorias(anio) {
  if (cachePorAnio.has(anio)) return cachePorAnio.get(anio);
  const respuesta = await fetch(urlDatosAnio(anio));
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const datos = await respuesta.json();
  if (!Array.isArray(datos.convocatorias)) throw new Error('Formato de datos inesperado');
  cachePorAnio.set(anio, datos.convocatorias);
  return datos.convocatorias;
}

async function cargarYRenderizarAnio(anio) {
  elContador.textContent = '';
  elResultados.replaceChildren(el('p', `Cargando convocatorias de ${anio}…`, 'aviso'));
  try {
    convocatorias = await cargarConvocatorias(anio);
    renderResultados();
  } catch (err) {
    console.error(err);
    elResultados.replaceChildren(
      el('p', 'No se pudieron cargar las convocatorias. Recarga la página o inténtalo más tarde.', 'error'),
    );
  }
}

async function init() {
  elBotonFiltros.addEventListener('click', () => {
    const abierto = elFiltros.classList.toggle('abierto');
    elBotonFiltros.setAttribute('aria-expanded', String(abierto));
  });
  elTabConvocatorias.addEventListener('click', () => activarVista('convocatorias'));
  elTabHall.addEventListener('click', () => activarVista('hall-of-fame'));

  try {
    aniosDisponibles = await cargarAnios();
    anioPorDefecto = seleccionarAnioPorDefecto(aniosDisponibles, new Date().getFullYear());
    filtros.anio = anioPorDefecto;

    if (location.hash === '#hall-of-fame') {
      await activarVista('hall-of-fame');
    } else {
      construirFiltros();
      await cargarYRenderizarAnio(filtros.anio);
    }
  } catch (err) {
    console.error(err);
    elContador.textContent = '';
    elResultados.replaceChildren(
      el('p', 'No se pudieron cargar las convocatorias. Recarga la página o inténtalo más tarde.', 'error'),
    );
  }
}

init();
