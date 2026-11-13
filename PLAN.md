# Pasos a seguir para implementar la idea

1. Comprar dominio **dermacontest.com** ✅
2. ✅ Coger fuentes de información: de dónde sacaremos la información de los concursos. Detalle en `FUENTES.md`.
   - Fuente principal: AEDV (https://aedv.es/becas/). Agrupa premios del congreso, concurso de casos clínicos para residentes, becas y ayudas, y patrocinios de laboratorios (Almirall, J&J, La Roche-Posay, Ceramol, Viñas, Pierre Fabre).
   - Becas y premios de la Fundación Piel Sana de la AEDV: se publican a través de AEDV.
   - Internacionales (secundarias): EADV (https://eadv.org/funding/grants/) y AAD (https://www.aad.org/member/career/awards). Muchas becas AAD son solo para EE. UU.
   - Laboratorios: revisión puntual o manual. Sus webs apenas publican convocatorias en HTML estático.
3. ⬜ (Siguiente) Extraer de los PDF de AEDV: plazo, dotación, requisitos (residentes o no), fecha de resolución. Luego plasmar esas fuentes en una web simple. Solo queremos ofrecer la información clara y fácil de encontrar. Ponemos unos filtros con fecha, tipo, premio... Y así ayudamos a los dermas a concursar en cositas y ganar pasta. Hay que pensar en que la web sea lo más sencilla posible. También hay que ver cómo vamos a tener actualizada la información de los concursos. Entiendo que habrá que hacer un poco de web scraping, idealmente a diario. Quizás podamos usar github actions o algo así.
4. Sacar primera versión de web.

---

## Estado actual (para retomar en la próxima sesión)

- Pasos 1 y 2 completados. Fuentes en `FUENTES.md`.
- Siguiente: paso 3. Abrir los PDF de convocatorias de AEDV (https://aedv.es/becas/) y extraer plazo, dotación, requisitos y fecha de resolución de cada una.
- Decisiones tomadas:
  - AEDV es la fuente principal. Los laboratorios se revisan de forma puntual, no se rastrean uno a uno.
  - La sociedad de referencia es AEDV. SEDERM no es válida (una versión anterior de `FUENTES.md` lo citó por error).
  - Fuentes internacionales (EADV, AAD) como secundarias.
- Pendiente de decidir: si el scraping se hace sobre los PDF o sobre las páginas HTML de AEDV, y la frecuencia (diaria vía GitHub Actions u otra).
- Cambios aún sin commit en git (`PLAN.md`, `FUENTES.md`).
