# Pasos a seguir para implementar la idea

1. Comprar dominio **dermacontest.com** ✅
2. ✅ Coger fuentes de información: de dónde sacaremos la información de los concursos. Detalle en `FUENTES.md`.
   - Fuente principal: AEDV (https://aedv.es/becas/). Agrupa premios del congreso, concurso de casos clínicos para residentes, becas y ayudas, y patrocinios de laboratorios (Almirall, J&J, La Roche-Posay, Ceramol, Viñas, Pierre Fabre).
   - Becas y premios de la Fundación Piel Sana de la AEDV: se publican a través de AEDV.
   - Internacionales (secundarias): EADV (https://eadv.org/funding/grants/) y AAD (https://www.aad.org/member/career/awards). Muchas becas AAD son solo para EE. UU.
   - Laboratorios: revisión puntual o manual. Sus webs apenas publican convocatorias en HTML estático.
3. 🔄 Extraer de los PDF de AEDV (datos extraídos ✅ en `data/convocatorias-2026.json`; web ⬜ pendiente): plazo, dotación, requisitos (residentes o no), fecha de resolución. Luego plasmar esas fuentes en una web simple. Solo queremos ofrecer la información clara y fácil de encontrar. Ponemos unos filtros con fecha, tipo, premio... Y así ayudamos a los dermas a concursar en cositas y ganar pasta. Hay que pensar en que la web sea lo más sencilla posible. También hay que ver cómo vamos a tener actualizada la información de los concursos. Entiendo que habrá que hacer un poco de web scraping, idealmente a diario. Quizás podamos usar github actions o algo así.
4. ✅ Sacar primera versión de web.

---

## Estado actual (para retomar en la próxima sesión)

- Pasos 1 y 2 completados. Fuentes en `FUENTES.md`.
- Paso 3 completado:
  - Datos históricos 2020–2026 extraídos de los PDF de AEDV (`data/convocatorias-2020.json` a `data/convocatorias-2026.json`, 92 convocatorias en total) + manifiesto `data/anios.json`.
  - Web estática en `web/` (sin dependencias): rediseñada, con barra lateral en escritorio y menú hamburguesa en móvil; filtros de Año, Tipo, Residentes (`Todos`/`Sí`/`No`), Estado y Dotación; todos los campos visibles en tarjeta; pestaña **Hall of Fame** con ranking por hospital y 15 ganadores oficiales 2025–2026 en `data/ganadores.json` + nota RGPD y nota sin cookies en el pie.
  - Automatización diaria lista para GitHub: `scripts/check-aedv.mjs` (`npm run check:aedv`) y `.github/workflows/check-aedv.yml` (detecta PDF nuevos en `aedv.es/becas/` y abre Issue).
  - Tests con `npm test`: **25/25 OK**.
- Próxima sesión:
  1. ✅ Alertas conectadas al canal público de **Telegram** (`@dermacontest`) desde `.github/workflows/check-aedv.yml`.
  2. ✅ Repositorio en GitHub (`Darthpaul0/dermacontest`), publicado en **GitHub Pages** y dominio **dermacontest.com** con HTTPS.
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

