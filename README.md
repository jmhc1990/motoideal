# MotoIdeal

![Playwright Tests](https://github.com/jmhc1990/motoideal/actions/workflows/playwright.yml/badge.svg)
![Deploy to GitHub Pages](https://github.com/jmhc1990/motoideal/actions/workflows/deploy.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-orange.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![Vite](https://img.shields.io/badge/Vite-6-purple.svg)

Desarrollo y mantengo MotoIdeal (motoideal.es), Beta 0.9, probado con 67 tests Playwright y CI en GitHub Actions en cada cambio. Autor: [José María Holgado Carrasco](https://www.linkedin.com/in/jose-maria-holgado-carrasco/), QA Automation Tester Junior en Málaga.

![MotoIdeal](public/hero.webp)

**Deja de mirar anuncios. Empieza por ti.**

Tu moto ideal en 1 minuto: carnet, experiencia, altura, uso, presupuesto y kilómetros al año.

**[Prueba la web en vivo](https://motoideal.es)**

---

## Qué hace

- Test guiado de 10 pasos que calcula un ranking personalizado de motos
- Top 3 recomendado con % de afinidad y motivos claros ("encaja con tu carnet A2", "altura cómoda")
- Comparativa lado a lado de hasta 3 motos
- Estimación de coste anual: seguro, gasolina, mantenimiento, neumáticos e ITV
- Buscador de segunda mano con filtros por modelo, año, precio y km
- Ficha detallada por modelo con especificaciones completas

---

## Tests

Suite de 67 tests Playwright con Page Object Model, ejecutada en CI (GitHub Actions) en cada cambio a main.

Cobertura agrupada:

- Flujo completo del test y top 3
- Reglas de carnet y presupuesto
- Segunda mano
- Comparativa y costes
- Navegación y estados

```bash
npm test               # headless
npm run test:ui        # modo UI interactivo
npm run test:report    # ver informe HTML
```

---

## Stack

- Playwright
- TypeScript
- GitHub Actions
- Vite
- Firebase/Firestore

Playwright con Page Object Model. CI con GitHub Actions en cada cambio a main.

---

## Ejecutar en local

```bash
npm install
npm run dev
```

---

## Autor

**José María Holgado Carrasco** — QA Automation Tester Junior en Málaga

- LinkedIn: https://www.linkedin.com/in/jose-maria-holgado-carrasco/
- GitHub: https://github.com/jmhc1990

---

## Licencia

MIT

## Entornos y separación de tráfico

MotoIdeal separa producción y pruebas de forma determinista:

- **Producción:** solo `motoideal.es` y `www.motoideal.es`, sin automatización y sin exclusión activada en el navegador. Solo ahí se guardan tests, votos, reportes y eventos en Firebase y se incrementan los contadores.
- **Pruebas:** `npm run dev:test`, cualquier host que no sea el dominio real (local, preview o GitHub Pages), Playwright/CI, navegadores automatizados y navegadores excluidos manualmente. En pruebas no se escribe en Firebase ni se tocan los contadores de producción, y se muestra el aviso «Entorno de pruebas · los datos no cuentan».
- Para excluir un navegador concreto en producción, abre una vez `https://motoideal.es/?env=test`. Para reactivarlo, abre `https://motoideal.es/?env=production`.
- Comandos: `npm run dev:test`, `npm run build:test` y `npm run preview:test`. Playwright arranca siempre el servidor en modo test.

El contador público usa un espacio nuevo de producción para no arrastrar el recuento anterior contaminado por pruebas.


## Estado actual (diciembre de 2026)

- **Test:** 10 pasos (carnet, experiencia, altura, uso, km/año, presupuesto, nueva/segunda mano, pasajero, cilindrada y ABS) con top 3, comparativa coherente con el ranking y explicación de apartados cuando otra moto gana más filas de la tabla.
- **Ranking:** primero se aplican los filtros duros (carnet, presupuesto, uso y demás respuestas); después se priorizan las motos más vendidas en España y las marcas importantes, incluidas las emergentes Voge, Kove, Zontes, CFMoto, ZXMoto y QJMotor, sin romper esos filtros.
- **Modelos:** catálogo de 1.029 modelos de 61 marcas en `src/bikes.ts`, incluidas eléctricas homologadas y matriculables en España (Zero, Talaria y Stark) con selector de combustible dentro del paso de uso, sin pasar de 10 preguntas.
- **Fotos:** 17 fotos verificadas con crédito en `src/photos.ts`; el resto usa una ilustración de reserva sin huecos. La numeración 1/2/3 va dentro de la tarjeta, arriba a la izquierda y sin pisar el borde ni la foto.
- **Rieju:** quedan 12 modelos en catálogo. La Rieju 307 R está fuera; Rieju Aventura 500 y Rieju MR 250 figuran solo de segunda mano (`secondHandOnly`).
- **Tests:** 67 tests Playwright en CI, incluida la matriz visual móvil/PC en modo claro y oscuro (paso 4 legible, top 3 dentro de la tarjeta, sin `/div>` visible y comparativa coherente).
