# Fuentes de información — Dermacontest (paso 2)

Revisión realizada con acceso directo a las webs (`curl`, sin navegador). Los años de las convocatorias son los que aparecen en cada web en el momento de la revisión.

## 1. Fuente principal: AEDV (Academia Española de Dermatología y Venereología)

| Campo | Valor |
|---|---|
| Web de convocatorias | https://aedv.es/becas/ |
| Anuncio de convocatoria 2026 | https://aedv.es/la-academia-y-su-fundacion-lanzan-la-convocatoria-de-becas-y-premios-2026/ |
| Tipo | Oficial (academia/sociedad científica nacional) |
| Estado | ✅ Accesible |
| Qué publica | Premios del congreso, concursos para residentes, becas y ayudas de investigación |
| Formato | Listado en HTML + bases de cada convocatoria en PDF (`/wp-content/uploads/...`) |

**Convocatorias 2026 detectadas:**
- **Premios propios del congreso nacional:** Premio García Pérez (mejor comunicación), Premio Gómez Orbaneja (mejor póster), Premio Mejor Póster de Tricología
- **Becas y ayudas AEDV:** **Concurso Casos Clínicos Residentes 2026**, Premio Profesor Giménez Camarasa, Premio mejor trabajo sobre eczema de manos, Premio Miguel Armijo (artículo en actas), Beca Innovación e IA
- **Becas y ayudas de la Fundación Piel Sana:** Beca Juan de Azúa (Unidad de Investigación), Ayuda para proyecto de investigación, Beca "Excelencia AEDV" (centros extranjeros), EUROMELANOMA (proyecto de investigación y actividad original), Premio a proyecto de cooperación dermatológica, Beca IFID (intercambio internacional), Premio a trabajo académico sobre dermatología solidaria

**Notas:**
- https://aedv.es/premios redirige a una convocatoria de 2012 (obsoleta). Usar solo `/becas/`.
- No he abierto los PDF: plazos, dotación y requisitos hay que extraerlos de cada uno en el paso 3.
- El grupo de residentes de AEDV existe (`/institucional/grupos-de-trabajo/`), pero su página directa devuelve 404. No he encontrado en ella convocatorias propias.

## 2. Fundación Piel Sana (AEDV)

| Campo | Valor |
|---|---|
| URL | https://aedv.fundacionpielsana.es/ |
| Estado | ✅ Accesible |
| Qué publica | Campañas de divulgación y noticias de la fundación. Las becas y premios se publican a través de AEDV |

**Aclaración:** los dominios `fundacionaedv.org/.es` que probé antes no existen. La fundación es **Fundación Piel Sana de la AEDV**, con web propia en el subdominio anterior.

## 3. Otras fuentes oficiales internacionales

| Fuente | URL | Estado | Qué hay para residentes |
|---|---|---|---|
| EADV — becas y grants | https://eadv.org/funding/grants/ | ✅ Accesible | Grants para dermatólogos jóvenes y residentes que quieran asistir a congresos (p. ej. AAD, FSD, Scottish Dermatological Society). Declara "no currently open grants" en el momento de la revisión |
| EADV — scholarships | https://eadv.org/funding/scholarships/ | ✅ Accesible | Becas EADV; el contenido de la página no se ha revisado en detalle |
| AAD — awards, grants and scholarships | https://www.aad.org/member/career/awards | ✅ Accesible | Sección "Residents & medical students" con premios y becas. Muchas son para EE. UU.; revisar las que admitan europeos |
| BOE | https://www.boe.es | ✅ Accesible | Solo convocatorias oficiales públicas. Poco probable que haya concursos de derma aquí |

**Descartado:**
- `sederm.es`/`sederm.org`: no es la sociedad española. `sederm.org` es una clínica de EE. UU. Error mío en la versión anterior: **la sociedad española de referencia es AEDV**, no SEDERM.

## 4. Laboratorios farmacéuticos y dermocosméticos

**Hallazgo clave:** los premios de laboratorios a residentes en España aparecen casi siempre a través de AEDV, patrocinados por:

| Laboratorio | Convocatoria patrocinada (vía AEDV) |
|---|---|
| Almirall | Premio Profesor Giménez Camarasa |
| Johnson & Johnson | Premio Miguel Armijo; Premio Gómez Orbaneja (mejor póster) |
| La Roche-Posay | Premios de casos clínicos (incluye concurso de residentes) |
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

**Conclusión:** rastrear las webs de laboratorios una a una da poco rendimiento. Propuesta: usar AEDV como fuente automática y revisar los laboratorios de forma puntual o manual.

## 5. Estado del paso 2

- ✅ Fuente principal identificada (AEDV) y su estructura verificada
- ✅ Fundación identificada (Piel Sana, dentro de AEDV)
- ✅ Fuentes internacionales revisadas (EADV, AAD)
- ✅ Laboratorios revisados; la decisión es vigilarlos de forma puntual
- ⬜ Pendiente para el paso 3: extraer plazos, dotación y requisitos de los PDF de AEDV
