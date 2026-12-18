# Pasos a seguir para implementar la idea

1. Comprar dominio **dermacontest.com** ✅
2. ✅ Coger fuentes de información: de dónde sacaremos la información de los concursos. Detalle en `FUENTES.md`.
   - Fuente principal: AEDV (https://aedv.es/becas/). Agrupa premios del congreso, concurso de casos clínicos para residentes, becas y ayudas, y patrocinios de laboratorios (Almirall, J&J, La Roche-Posay, Ceramol, Viñas, Pierre Fabre).
   - Becas y premios de la Fundación Piel Sana de la AEDV: se publican a través de AEDV.
   - Internacionales (secundarias): EADV (https://eadv.org/funding/grants/) y AAD (https://www.aad.org/member/career/awards). Muchas becas AAD son solo para EE. UU.
   - Laboratorios: revisión puntual o manual. Sus webs apenas publican convocatorias en HTML estático.
3. ✅ Extraer de los PDF de AEDV (datos extraídos ✅ en `data/convocatorias-2020.json`–`2026.json`; web ✅ en `web/`): plazo, dotación, requisitos (residentes o no), fecha de resolución. Luego plasmar esas fuentes en una web simple. Solo queremos ofrecer la información clara y fácil de encontrar. Ponemos unos filtros con fecha, tipo, premio... Y así ayudamos a los dermas a concursar en cositas y ganar pasta. Hay que pensar en que la web sea lo más sencilla posible. También hay que ver cómo vamos a tener actualizada la información de los concursos. Entiendo que habrá que hacer un poco de web scraping, idealmente a diario. Quizás podamos usar github actions o algo así.
4. ✅ Sacar primera versión de web.

---

## Estado actual (para retomar en la próxima sesión)

- Pasos 1, 2, 3 y 4 completados. Fuentes en `FUENTES.md`.
- Web y datos en producción (`https://dermacontest.com/` vía GitHub Pages + `Darthpaul0/dermacontest`):
  - Datos históricos 2020–2026 extraídos de los PDF de AEDV (`data/convocatorias-2020.json` a `data/convocatorias-2026.json`, 92 convocatorias en total) + manifiesto `data/anios.json`.
  - Web estática en `web/` (sin dependencias): barra lateral en escritorio y menú hamburguesa en móvil; filtros de Año, Tipo, Residentes (`Todos`/`Sí`/`No`), Estado y Dotación; modo oscuro automático (`prefers-color-scheme`) + botón manual en cabecera (`localStorage`); emblema oficial clicable en cabecera + favicon SVG/PNG; meta tags Open Graph; página `web/privacidad.html` (RGPD + contacto `pablofr95@gmail.com`).
  - Pestaña **Hall of Fame** con ranking por hospital, 15 ganadores oficiales 2025–2026 en `data/ganadores.json` con provincia española y filtro por **Año** y **Comunidad Autónoma**.
  - Automatización diaria (`08:00 UTC`) en `.github/workflows/check-aedv.yml`: `scripts/check-aedv.mjs` detecta PDFs nuevos en `aedv.es/becas/`, `scripts/extract-convocatoria.mjs` extrae el texto (`pdftotext`) y estructura el JSON con NVIDIA NIM (`NVIDIA_API_KEY`), valida esquema + ejecuta `npm test`, hace commit/push a `master` y dispara `deploy-pages.yml` (o abre Issue si falla), y `scripts/notify-telegram.mjs` envía alerta al canal público `@dermacontest`.
  - Tests con `npm test`: **85/85 OK**.
- Próxima sesión (revisión en ~1 mes):
  1. Revisar ejecución diaria de `Check AEDV Becas` en GitHub Actions, posibles nuevas convocatorias/PDFs y evolución de `@dermacontest` (además de evitar la pausa por 60 días sin commits en GitHub Actions).
  2. Confirmar que `www.dermacontest.com` resuelve tras la configuración DNS en Cloudflare.
- Decisiones tomadas:
  - AEDV es la fuente principal. Los laboratorios se revisan de forma puntual, no se rastrean uno a uno.
  - La sociedad de referencia es AEDV. SEDERM no es válida (una versión anterior de `FUENTES.md` lo citó por error).
  - Fuentes internacionales (EADV, AAD) como secundarias.
  - Alertas de nuevas convocatorias vía canal público de **Telegram** (evita almacenar datos personales de suscriptores).
  - Scraping diario vía GitHub Actions sobre los enlaces PDF de `https://aedv.es/becas/`.

---

## Mejoras futuras (Backlog)

1. ✅ **Histórico por años**: implementado (2020–2026 en `data/anios.json`, año actual por defecto).
2. ✅ **Ganadores y Hall of Fame**: implementado en pestaña `#hall-of-fame` con `data/ganadores.json` (2025–2026) y ranking por hospital.
3. ✅ **Rediseño visual ligero**: implementado.
4. ✅ **Alertas por canal de Telegram + aviso de privacidad**: alertas en `@dermacontest`; aviso de privacidad y contacto en `web/privacidad.html` (enlazado desde el pie); `data/ganadores.json` con contacto `pablofr95@gmail.com`.
5. ⬜ **Métricas y publicidad**: valorar analítica sin cookies (Plausible, Umami o Cloudflare Web Analytics) y patrocinios estáticos o anuncios (actualizando `web/privacidad.html` y añadiendo banner de consentimiento si hubiera cookies de terceros).
6. ⬜ **Fuentes internacionales secundarias**: valorar añadir EADV y AAD según `FUENTES.md`.

