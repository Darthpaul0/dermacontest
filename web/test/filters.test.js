import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  comunidadAutonomaDeProvincia,
  comunidadesAutonomasDisponibles,
  estadoConvocatoria,
  filtrarGanadores,
  filtrarYOrdenar,
  formatearHospital,
  rankingHospitales,
  seleccionarAnioPorDefecto,
} from '../js/filters.js';

const HOY = '2026-05-01';

function conv(overrides = {}) {
  return {
    id: 'x',
    nombre: 'Convocatoria',
    tipo: 'premio',
    plazo_inicio: null,
    plazo_fin: null,
    para_residentes: null,
    ...overrides,
  };
}

const DATA_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'convocatorias-2026.json');
const GANADORES_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'ganadores.json');

test('estadoConvocatoria: sin_plazo cuando plazo_fin es null', () => {
  assert.equal(estadoConvocatoria(conv({ plazo_fin: null }), HOY), 'sin_plazo');
  assert.equal(estadoConvocatoria(conv({ plazo_inicio: null, plazo_fin: null }), HOY), 'sin_plazo');
});

test('estadoConvocatoria: proxima cuando hoy < plazo_inicio', () => {
  const c = conv({ plazo_inicio: '2026-06-01', plazo_fin: '2026-07-01' });
  assert.equal(estadoConvocatoria(c, '2026-05-31'), 'proxima');
});

test('estadoConvocatoria: abierta dentro del periodo e incluye los límites', () => {
  const c = conv({ plazo_inicio: '2026-01-12', plazo_fin: '2026-03-31' });
  assert.equal(estadoConvocatoria(c, '2026-02-15'), 'abierta');
  assert.equal(estadoConvocatoria(c, '2026-01-12'), 'abierta');
  assert.equal(estadoConvocatoria(c, '2026-03-31'), 'abierta');
});

test('estadoConvocatoria: abierta sin plazo_inicio si hoy <= plazo_fin', () => {
  const c = conv({ plazo_inicio: null, plazo_fin: '2026-10-27' });
  assert.equal(estadoConvocatoria(c, HOY), 'abierta');
});

test('estadoConvocatoria: cerrada cuando hoy > plazo_fin', () => {
  const c = conv({ plazo_inicio: '2026-01-12', plazo_fin: '2026-03-31' });
  assert.equal(estadoConvocatoria(c, '2026-04-01'), 'cerrada');
  const sinInicio = conv({ plazo_inicio: null, plazo_fin: '2026-03-31' });
  assert.equal(estadoConvocatoria(sinInicio, HOY), 'cerrada');
});

test('filtrarYOrdenar: tipo filtra por el tipo exacto; todos no filtra', () => {
  const lista = [
    conv({ id: 'a', tipo: 'premio' }),
    conv({ id: 'b', tipo: 'beca' }),
    conv({ id: 'c', tipo: 'ayuda' }),
    conv({ id: 'd', tipo: 'concurso' }),
  ];
  assert.deepEqual(filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'todas' }, HOY).map(c => c.id).sort(), ['a', 'b', 'c', 'd']);
  assert.deepEqual(filtrarYOrdenar(lista, { tipo: 'beca', residentes: 'todos', estado: 'todas' }, HOY).map(c => c.id), ['b']);
  assert.deepEqual(filtrarYOrdenar(lista, { tipo: 'concurso', residentes: 'todos', estado: 'todas' }, HOY).map(c => c.id), ['d']);
});

test('filtrarYOrdenar: residentes "si" y "no" excluyen los otros valores', () => {
  const lista = [
    conv({ id: 'si', para_residentes: true }),
    conv({ id: 'no', para_residentes: false }),
    conv({ id: 'null', para_residentes: null }),
  ];
  const rSi = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'si', estado: 'todas' }, HOY);
  assert.deepEqual(rSi.map(c => c.id), ['si']);
  const rNo = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'no', estado: 'todas' }, HOY);
  assert.deepEqual(rNo.map(c => c.id), ['no']);
  const todos = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'todas' }, HOY);
  assert.equal(todos.length, 3);
});

test('filtrarYOrdenar: estado "abiertas" solo deja estado abierta', () => {
  const lista = [
    conv({ id: 'abierta', plazo_inicio: '2026-01-01', plazo_fin: '2026-12-31' }),
    conv({ id: 'proxima', plazo_inicio: '2026-06-01', plazo_fin: '2026-12-31' }),
    conv({ id: 'cerrada', plazo_inicio: '2026-01-01', plazo_fin: '2026-02-01' }),
    conv({ id: 'sin', plazo_fin: null }),
  ];
  const abiertas = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'abiertas' }, HOY);
  assert.deepEqual(abiertas.map(c => c.id), ['abierta']);
  const todas = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'todas' }, HOY);
  assert.equal(todas.length, 4);
});

test('filtrarYOrdenar: dotacion filtra por rangos y excluye null salvo en todas', () => {
  const lista = [
    conv({ id: 'baja', dotacion_eur: 1500 }),
    conv({ id: 'lim1', dotacion_eur: 2000 }),
    conv({ id: 'media', dotacion_eur: 3000 }),
    conv({ id: 'lim2', dotacion_eur: 5000 }),
    conv({ id: 'alta', dotacion_eur: 12000 }),
    conv({ id: 'sin', dotacion_eur: null }),
  ];
  assert.equal(filtrarYOrdenar(lista, { dotacion: 'todas' }, HOY).length, 6);
  assert.deepEqual(filtrarYOrdenar(lista, { dotacion: 'hasta-2000' }, HOY).map(c => c.id).sort(), ['baja', 'lim1']);
  assert.deepEqual(filtrarYOrdenar(lista, { dotacion: '2001-5000' }, HOY).map(c => c.id).sort(), ['lim2', 'media']);
  assert.deepEqual(filtrarYOrdenar(lista, { dotacion: 'mas-5000' }, HOY).map(c => c.id), ['alta']);
});

test('filtrarYOrdenar: combina filtros', () => {
  const lista = [
    conv({ id: 'ok', tipo: 'beca', para_residentes: true, plazo_fin: '2026-12-31' }),
    conv({ id: 'premio', tipo: 'premio', para_residentes: true, plazo_fin: '2026-12-31' }),
    conv({ id: 'nores', tipo: 'beca', para_residentes: false, plazo_fin: '2026-12-31' }),
    conv({ id: 'cerrada', tipo: 'beca', para_residentes: true, plazo_fin: '2026-02-01' }),
  ];
  const r = filtrarYOrdenar(lista, { tipo: 'beca', residentes: 'si', estado: 'abiertas' }, HOY);
  assert.deepEqual(r.map(c => c.id), ['ok']);
});

test('filtrarYOrdenar: orden abiertas/proximas primero, plazo_fin asc, nulls al final, desempate por nombre', () => {
  const lista = [
    conv({ id: 'A', nombre: 'A cerrada', plazo_inicio: '2026-01-01', plazo_fin: '2026-02-01' }),
    conv({ id: 'B', nombre: 'Zeta abierta', plazo_inicio: '2026-01-01', plazo_fin: '2026-06-01' }),
    conv({ id: 'C', nombre: 'Proxima', plazo_inicio: '2026-07-01', plazo_fin: '2026-08-01' }),
    conv({ id: 'D', nombre: 'Sin plazo', plazo_fin: null }),
    conv({ id: 'E', nombre: 'Alfa abierta', plazo_inicio: '2026-01-01', plazo_fin: '2026-06-01' }),
  ];
  const r = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'todas' }, HOY);
  // Grupo 0 (abierta/proxima): E y B empatan en plazo_fin -> por nombre (Alfa antes que Zeta); luego C.
  // Grupo 1 (cerrada/sin_plazo): A por plazo_fin; D (null) al final.
  assert.deepEqual(r.map(c => c.id), ['E', 'B', 'C', 'A', 'D']);
});

test('filtrarYOrdenar: sin_plazo siempre después de las que tienen plazo_fin dentro del mismo grupo de cierre', () => {
  const lista = [
    conv({ id: 'sin', nombre: 'Aaa', plazo_fin: null }),
    conv({ id: 'cer', nombre: 'Zzz', plazo_inicio: '2026-01-01', plazo_fin: '2026-02-01' }),
  ];
  const r = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'todas' }, HOY);
  assert.deepEqual(r.map(c => c.id), ['cer', 'sin']);
});

test('filtrarYOrdenar: no muta la entrada ni los objetos, devuelve array nuevo', () => {
  const lista = [
    conv({ id: 'B', nombre: 'B', plazo_inicio: '2026-01-01', plazo_fin: '2026-09-01' }),
    conv({ id: 'A', nombre: 'A', plazo_inicio: '2026-01-01', plazo_fin: '2026-02-01' }),
    conv({ id: 'C', nombre: 'C', plazo_fin: null }),
  ];
  const copiaOriginal = structuredClone(lista);
  const ordenOriginal = lista.map(c => c.id);
  const r = filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'todas' }, HOY);
  assert.notEqual(r, lista);
  assert.deepEqual(lista, copiaOriginal);
  assert.deepEqual(lista.map(c => c.id), ordenOriginal);
});

test('seleccionarAnioPorDefecto: usa el año actual si existe, si no el más reciente', () => {
  assert.equal(seleccionarAnioPorDefecto([2025, 2026], 2026), 2026);
  assert.equal(seleccionarAnioPorDefecto([2025, 2026], 2025), 2025);
  assert.equal(seleccionarAnioPorDefecto([2025, 2026], 2027), 2026);
  assert.equal(seleccionarAnioPorDefecto([], 2026), null);
});

test('filtrarYOrdenar sobre el JSON real: 16 convocatorias y todas las combinaciones devuelven arrays', () => {
  const datos = JSON.parse(readFileSync(DATA_PATH, 'utf8'));
  const lista = datos.convocatorias;
  assert.equal(lista.length, 16);

  const hoyReal = '2026-05-01';
  for (const c of lista) {
    assert.ok(['proxima', 'abierta', 'cerrada', 'sin_plazo'].includes(estadoConvocatoria(c, hoyReal)));
  }

  for (const tipo of ['todos', 'premio', 'beca', 'ayuda', 'concurso']) {
    for (const residentes of ['todos', 'si', 'no']) {
      for (const estado of ['todas', 'abiertas']) {
        for (const dotacion of ['todas', 'hasta-2000', '2001-5000', 'mas-5000']) {
          const r = filtrarYOrdenar(lista, { tipo, residentes, estado, dotacion }, hoyReal);
          assert.ok(Array.isArray(r), `${tipo}/${residentes}/${estado}/${dotacion} debe devolver array`);
          assert.ok(r.length <= lista.length);
          for (const c of r) assert.ok(lista.includes(c));
        }
      }
    }
  }
  assert.equal(filtrarYOrdenar(lista, { tipo: 'todos', residentes: 'todos', estado: 'todas' }, hoyReal).length, 16);
});

test('filtrarGanadores: filtra por año y ordena descendente por año', () => {
  const lista = [
    { anio: 2025, evento: 'GEDOC', premio: 'Premio B', hospital: 'H1' },
    { anio: 2026, evento: 'Residentes', premio: 'Premio A', hospital: 'H2' },
    { anio: 2026, evento: 'GEDOC', premio: 'Premio C', hospital: 'H1' },
  ];
  assert.deepEqual(filtrarGanadores(lista, { anio: 2025 }).map(g => g.evento), ['GEDOC']);
  assert.deepEqual(filtrarGanadores(lista, { anio: 'todos' }).map(g => g.anio), [2026, 2026, 2025]);
});

test('rankingHospitales: cuenta premios por hospital, ignora null y ordena descendente', () => {
  const lista = [
    { hospital: 'Hospital B' },
    { hospital: 'Hospital A' },
    { hospital: 'Hospital B' },
    { hospital: null },
  ];
  assert.deepEqual(rankingHospitales(lista), [
    { hospital: 'Hospital B', premios: 2 },
    { hospital: 'Hospital A', premios: 1 },
  ]);
});

test('rankingHospitales: conserva provincia cuando viene informada', () => {
  const lista = [
    { hospital: 'H1', provincia: 'Granada' },
    { hospital: 'H1', provincia: 'Granada' },
  ];
  assert.deepEqual(rankingHospitales(lista), [{ hospital: 'H1', provincia: 'Granada', premios: 2 }]);
});

test('formatearHospital: añade la provincia entre paréntesis', () => {
  assert.equal(formatearHospital('Hospital A', 'Sevilla'), 'Hospital A (Sevilla)');
});

test('formatearHospital: sin provincia devuelve solo el hospital', () => {
  assert.equal(formatearHospital('Hospital A', null), 'Hospital A');
});

test('formatearHospital: sin hospital devuelve null', () => {
  assert.equal(formatearHospital(null, 'Sevilla'), null);
});

test('filtrarGanadores: comunidad "todas" no filtra por comunidad', () => {
  const lista = [
    { anio: 2026, evento: 'E', premio: 'P', provincia: 'Sevilla' },
    { anio: 2026, evento: 'E', premio: 'Q', provincia: 'Madrid' },
  ];
  assert.equal(filtrarGanadores(lista, { comunidad: 'todas' }).length, 2);
  assert.equal(filtrarGanadores(lista).length, 2);
});

test('filtrarGanadores: filtra por comunidad autónoma derivada de la provincia', () => {
  const lista = [
    { anio: 2026, evento: 'E', premio: 'P', provincia: 'Sevilla' },
    { anio: 2026, evento: 'E', premio: 'Q', provincia: 'Cádiz' },
    { anio: 2026, evento: 'E', premio: 'R', provincia: 'Madrid' },
  ];
  const r = filtrarGanadores(lista, { comunidad: 'Andalucía' });
  assert.deepEqual(r.map(g => g.provincia).sort(), ['Cádiz', 'Sevilla']);
});

test('filtrarGanadores: combina anio y comunidad', () => {
  const lista = [
    { anio: 2025, evento: 'E', premio: 'P', provincia: 'Sevilla' },
    { anio: 2026, evento: 'E', premio: 'Q', provincia: 'Sevilla' },
    { anio: 2026, evento: 'E', premio: 'R', provincia: 'Madrid' },
  ];
  const r = filtrarGanadores(lista, { anio: 2026, comunidad: 'Andalucía' });
  assert.deepEqual(r.map(g => g.premio), ['Q']);
});

test('comunidadAutonomaDeProvincia: mapea provincias a su comunidad autónoma', () => {
  assert.equal(comunidadAutonomaDeProvincia('Sevilla'), 'Andalucía');
  assert.equal(comunidadAutonomaDeProvincia('Cádiz'), 'Andalucía');
  assert.equal(comunidadAutonomaDeProvincia('Granada'), 'Andalucía');
  assert.equal(comunidadAutonomaDeProvincia('Madrid'), 'Comunidad de Madrid');
  assert.equal(comunidadAutonomaDeProvincia('Vizcaya'), 'País Vasco');
  assert.equal(comunidadAutonomaDeProvincia('Bizkaia'), 'País Vasco');
  assert.equal(comunidadAutonomaDeProvincia('Barcelona'), 'Cataluña');
  assert.equal(comunidadAutonomaDeProvincia('Guadalajara'), 'Castilla-La Mancha');
  assert.equal(comunidadAutonomaDeProvincia('Valencia'), 'Comunidad Valenciana');
  assert.equal(comunidadAutonomaDeProvincia('Murcia'), 'Región de Murcia');
  assert.equal(comunidadAutonomaDeProvincia('Salamanca'), 'Castilla y León');
  assert.equal(comunidadAutonomaDeProvincia('A Coruña'), 'Galicia');
  assert.equal(comunidadAutonomaDeProvincia('La Coruña'), 'Galicia');
});

test('comunidadAutonomaDeProvincia: ignora mayúsculas, acentos y espacios', () => {
  assert.equal(comunidadAutonomaDeProvincia('  SEVILLA '), 'Andalucía');
  assert.equal(comunidadAutonomaDeProvincia('cadiz'), 'Andalucía');
});

test('comunidadAutonomaDeProvincia: null o desconocida devuelve null', () => {
  assert.equal(comunidadAutonomaDeProvincia(null), null);
  assert.equal(comunidadAutonomaDeProvincia(undefined), null);
  assert.equal(comunidadAutonomaDeProvincia('Atlantis'), null);
});

test('comunidadesAutonomasDisponibles: devuelve únicas y ordenadas, ignorando provincias desconocidas', () => {
  const lista = [
    { provincia: 'Vizcaya' },
    { provincia: 'Sevilla' },
    { provincia: 'Cádiz' },
    { provincia: 'Barcelona' },
    { provincia: 'Atlantis' },
    { provincia: null },
    {},
  ];
  assert.deepEqual(comunidadesAutonomasDisponibles(lista), ['Andalucía', 'Cataluña', 'País Vasco']);
});

test('ganadores.json real: carga correctamente y genera ranking válido', () => {
  const datos = JSON.parse(readFileSync(GANADORES_PATH, 'utf8'));
  assert.ok(Array.isArray(datos.ganadores) && datos.ganadores.length > 0);
  for (const g of datos.ganadores) {
    if (!g.hospital) continue;
    assert.ok(typeof g.provincia === 'string' && g.provincia.trim().length > 0, `${g.id} sin provincia`);
    assert.equal(typeof comunidadAutonomaDeProvincia(g.provincia), 'string', `${g.id}: provincia sin comunidad`);
  }
  assert.ok(comunidadesAutonomasDisponibles(datos.ganadores).length > 0);
  const ranking = rankingHospitales(datos.ganadores);
  assert.ok(ranking.length > 0);
  assert.ok(ranking[0].premios >= ranking[ranking.length - 1].premios);
});
