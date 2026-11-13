# Fuentes de información — Dermacontest (paso 2)

Revisión realizada con acceso directo a las webs (`curl`). Los años de las convocatorias son los que aparecen en la web de AEDV en el momento de la revisión.

## 1. Fuente principal: AEDV (Academia Española de Dermatología y Venereología)

| Campo | Valor |
|---|---|
| URL | https://aedv.es/becas/ |
| Tipo | Oficial (sociedad científica nacional) |
| Estado | ✅ Accesible (HTTP 200) |
| Qué publica | Becas, premios, ayudas y concursos: congreso nacional, premios propios, becas FPS, ayudas de investigación, concursos de residentes |
| Formato | Listado en HTML + bases de cada convocatoria en PDF (`/wp-content/uploads/...`) |

**Convocatorias detectadas en la página (2026):**
- Congreso Nacional 2026: Premio García Pérez (mejor comunicación), Premio Gómez Orbaneja (mejor póster), Premio Mejor Póster de Tricología
- Becas y ayudas AEDV 2026: **Concurso Casos Clínicos Residentes 2026**, Premio Profesor Giménez Camarasa, Premio Mejor trabajo sobre eczema de manos, Premio Miguel Armijo (artículo en actas), Beca Innovación e IA
- Becas y ayudas FPS 2026: Beca Juan de Azúa (Unidad de Investigación), Ayuda para proyecto de investigación, Beca "Excelencia AEDV" (centros extranjeros), EUROMELANOMA (proyecto de investigación y actividad original), Premio a proyecto de cooperación dermatológica, Beca IFID (intercambio internacional), Premio trabajo académico sobre dermatología solidaria

**Notas:**
- https://aedv.es/premios redirige a una convocatoria de 2012 (obsoleta). Usar solo `/becas/`.
- No se ha descargado ni leído cada PDF: plazos, dotación y requisitos (p. ej. si son solo para residentes) hay que extraerlos de cada uno en el paso 3.
- Es la fuente más relevante: ya agrupa la mayoría de premios de laboratorios (ver sección 3).

## 2. Otras fuentes oficiales

| Fuente | URL | Estado | Valoración |
|---|---|---|---|
| EADV (European Academy of Dermatology and Venereology) | https://www.eadv.org | ✅ Accesible. Sección de premios no localizada con URLs probadas | Pendiente: buscar manualmente la sección de awards/grants. Útil para concursos europeos |
| AAD (American Academy of Dermatology) | https://www.aad.org | ✅ Accesible. Rutas probadas `/member/awards` dan 404 | Pendiente: localizar becas/premios para residentes. Baja prioridad para España |
| BOE | https://www.boe.es | ✅ Accesible | Solo para convocatorias oficiales públicas. Poco probable que haya concursos de derma aquí |

**Descartadas o no verificadas:**
- `sederm.es`: no resuelve (DNS). `sederm.org` es una clínica de EE. UU., no la sociedad española. Hay que identificar la web correcta de la sociedad antes de usarla.
- `fundacionaedv.org` / `fundacionaedv.es`: no resuelven. Confirmar si la fundación tiene web propia o si todo va por aedv.es.

## 3. Laboratorios farmacéuticos y dermocosméticos

**Hallazgo clave:** los premios de laboratorios a residentes en España aparecen casi siempre a través de AEDV, patrocinados por:

| Laboratorio | Convocatoria patrocinada (vía AEDV) |
|---|---|
| Almirall | Premio Profesor Giménez Camarasa |
| Johnson & Johnson | Premio Miguel Armijo; Premio Gómez Orbaneja (mejor póster) |
| La Roche-Posay | Premios casos clínicos (incluye concurso de residentes) |
| Ceramol | Premio mejor trabajo sobre eczema de manos |
| Viñas | Premio mejor póster de tricología |
| Pierre Fabre | Beca IFID |

**Webs de laboratorios revisadas:**

| Laboratorio | URL revisada | Resultado |
|---|---|---|
| ISDIN | /es/premios, /es/becas | 404 real. Solo "Award Winners" (premios de productos, no concursos) |
| Almirall | /es/premios, /es/becas | Responde 200 pero sin contenido visible (probablemente renderizado por JS) |
| Sanofi | /es/nuestra-compania/premios | Responde 200, sin convocatorias visibles |
| Janssen (J&J) | /spain/premios | Responde 200, sin convocatorias visibles |
| Novartis | home | Solo premios de gestión sanitaria (IESE), no dermatología |
| LEO Pharma, Galderma, La Roche-Posay, Pierre Fabre, Bioderma, Vichy, Pfizer, Viñas, Sesderma | home y rutas probadas | Sin sección de premios localizada en HTML estático |
| Bayer, AbbVie, Sun Pharma, Uriage, Avene | — | Bloqueadas (Cloudflare) o sin respuesta |

**Conclusión:** rastrear las webs de laboratorios uno a uno da poco rendimiento: muchas están renderizadas con JavaScript o no tienen sección de premios. Propuesta: usar AEDV como fuente principal y revisar las webs de laboratorios solo de forma manual o puntual (p. ej. boletines de prensa de Almirall, ISDIN, LEO, Galderma).

## 4. Pendiente / próximos pasos

- [ ] Abrir los PDF de AEDV y extraer: plazo, dotación, requisitos, fecha de resolución.
- [ ] Localizar la web correcta de la sociedad española de dermatología (SEDERM, nombre a confirmar) y de la fundación AEDV.
- [ ] Buscar manualmente en EADV y AAD las convocatorias para residentes.
- [ ] Decidir si se vigilan los laboratorios de forma automática o solo se mantienen como referencia.
