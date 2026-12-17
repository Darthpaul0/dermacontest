# Pasos a seguir para implementar la idea

1. Comprar dominio **dermacontest.com** ✅
2. ✅ Coger fuentes de información: de dónde sacaremos la información de los concursos. Detalle en `FUENTES.md`.
   - Fuente principal: AEDV (https://aedv.es/becas/). Agrupa premios del congreso, concurso de casos clínicos para residentes, becas y ayudas, y patrocinios de laboratorios (Almirall, J&J, La Roche-Posay, Ceramol, Viñas, Pierre Fabre).
   - Becas y premios de la Fundación Piel Sana de la AEDV: se publican a través de AEDV.
   - Internacionales (secundarias): EADV (https://eadv.org/funding/grants/) y AAD (https://www.aad.org/member/career/awards). Muchas becas AAD son solo para EE. UU.
   - Laboratorios: revisión puntual o manual. Sus webs apenas publican convocatorias en HTML estático.
3. 🔄 Extraer de los PDF de AEDV (datos extraídos ✅ en `data/convocatorias-2026.json`; web ⬜ pendiente): plazo, dotación, requisitos (residentes o no), fecha de resolución. Luego plasmar esas fuentes en una web simple. Solo queremos ofrecer la información clara y fácil de encontrar. Ponemos unos filtros con fecha, tipo, premio... Y así ayudamos a los dermas a concursar en cositas y ganar pasta. Hay que pensar en que la web sea lo más sencilla posible. También hay que ver cómo vamos a tener actualizada la información de los concursos. Entiendo que habrá que hacer un poco de web scraping, idealmente a diario. Quizás podamos usar github actions o algo así.
4. Sacar primera versión de web.

---

## Estado actual (para retomar en la próxima sesión)

- Pasos 1 y 2 completados. Fuentes en `FUENTES.md`.
- Paso 3, parte 1 completada: 16 convocatorias 2026 de AEDV extraídas de sus PDF a `data/convocatorias-2026.json` (plazo, dotación, requisitos, fecha de resolución, URL del PDF).
- Paso 3, parte 2 (web) completada y revisada en escritorio y móvil en `web/` (estática, sin dependencias; filtros en barra lateral en escritorio y menú hamburguesa en móvil; filtro de residentes con `Todos`/`Sí`/`No`; tests con `npm test`: 13/13 OK).
- Próximo paso: publicación en GitHub Pages (`dermacontest.com`, requiere crear repositorio remoto) y configuración de la automatización diaria vía GitHub Actions (propuesta: detectar PDF nuevos en `aedv.es/becas/`).
- Decisiones tomadas:
  - AEDV es la fuente principal. Los laboratorios se revisan de forma puntual, no se rastrean uno a uno.
  - La sociedad de referencia es AEDV. SEDERM no es válida (una versión anterior de `FUENTES.md` lo citó por error).
  - Fuentes internacionales (EADV, AAD) como secundarias.
  - Alertas de nuevas convocatorias vía canal público de **Telegram** (evita almacenar datos personales de suscriptores).
- Pendiente de decidir: si el scraping se hace sobre los PDF o sobre las páginas HTML de AEDV, y la frecuencia (diaria vía GitHub Actions u otra).

---

## Mejoras futuras (Backlog)

1. **Histórico por años**: añadir un filtro de año (con el año actual por defecto) para consultar convocatorias de ediciones anteriores.
2. **Ganadores y Hall of Fame**: recopilar los ganadores públicos de cada convocatoria (si AEDV los publica) para mostrar un ranking o cuadro de honor. *Nota RGPD*: limitar a información publicada oficialmente, enlazar a la fuente de AEDV e incluir un contacto para solicitar retirada si alguien lo pide.
3. **Rediseño visual ligero**: pulir la estética manteniendo la sencillez y velocidad actuales (sin frameworks).
4. **Alertas por canal de Telegram + nota legal mínima**: conectar la automatización diaria con un canal público de Telegram para avisar al instante cuando salga una nueva convocatoria, y añadir una breve nota de privacidad/aviso legal en el pie de página (sin cookies ni analítica).

