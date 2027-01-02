# MotoIdeal

![Playwright Tests](https://github.com/jmhc1990/motoideal/actions/workflows/playwright.yml/badge.svg)
![Deploy to GitHub Pages](https://github.com/jmhc1990/motoideal/actions/workflows/deploy.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-orange.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![Vite](https://img.shields.io/badge/Vite-6-purple.svg)

Desarrollo y mantengo MotoIdeal (motoideal.es), probado con 93 tests Playwright y CI en GitHub Actions en cada cambio. Autor: [José María Holgado Carrasco](https://www.linkedin.com/in/jose-maria-holgado-carrasco/), QA Automation Tester Junior en Málaga.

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

## Cómo funciona el ranking

1. **Filtros duros primero:** carnet compatible, presupuesto máximo, combustible, condición nueva o segunda mano y uso elegible. Ninguna moto fuera de esos filtros entra en el resultado. El presupuesto mínimo no excluye: una moto algo más barata puede aparecer si encaja mejor.
2. **Encaje:** uso principal, experiencia frente a potencia, altura y asiento, peso en personas bajas, acompañante, maletas y kilómetros al año. En Mixto no entra scooter salvo elección expresa; Curvas prioriza naked ligeras, Carretera deportivas con aerodinámica (solo y sin maletas, una deportiva R puede entrar en el Top 3), Campo trail ligeras y Viajes trail viajera y sport-touring, sin castigar el asiento alto de una trail viajera a quien mide 1,75 m o más.
3. **Desempate, sin sumar puntos de encaje:** superventas en España, marca conocida y asiento más bajo si la persona no es alta, después calidad-precio. Voge, Kove, CFMoto y Benelli van por delante de QJMotor en empate; SWM y Benda, poco conocidas en España, quedan en baja prioridad, SWM delante de Benda. El precio por sí solo no decide y no se inventan valoraciones de usuarios.
4. **Si faltan opciones:** con menos de 3 resultados visibles, el presupuesto máximo se amplía un 10 % con aviso en pantalla y exceso marcado en la tarjeta. El carnet nunca se flexibiliza.

---

## Tests

Suite de 93 tests Playwright con Page Object Model, ejecutada en CI (GitHub Actions) en cada cambio a main.

Cobertura agrupada:

- Flujo completo del test y top 3
- Reglas de carnet y presupuesto
- Coherencia de resultados por perfil de visitante (ciudad, mixto, campo, curvas, carretera, viajes y eléctrica): Top 3, filtros duros y desempates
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


## Estado actual (enero de 2027)

- **Test:** 10 pasos (carnet, experiencia, altura, uso, km/año, presupuesto, nueva/segunda mano, pasajero, cilindrada y ABS) con top 3, comparativa coherente con el ranking y explicación de apartados cuando otra moto gana más filas de la tabla.
- **Ranking:** filtros duros primero y encaje después; superventas y marca solo desempatan, sin sumar puntos. Detalle en «Cómo funciona el ranking».
- **Modelos:** catálogo de 1.029 modelos de 61 marcas en `src/bikes.ts`, incluidas eléctricas homologadas y matriculables en España (Zero, Talaria y Stark) con selector de combustible dentro del paso de uso, sin pasar de 10 preguntas.
- **Fotos:** 70 modelos con foto en producción, con crédito por marca cuando la foto es oficial y permiso escrito; el resto usa una ilustración de reserva sin huecos.
- **Rieju:** quedan 12 modelos en catálogo. La Rieju 307 R está fuera; Rieju Aventura 500 y Rieju MR 250 figuran solo de segunda mano (`secondHandOnly`).
- **Tests:** 93 tests Playwright en CI, incluidos los tests de coherencia por perfil de visitante y la matriz visual móvil/PC en modo claro y oscuro (paso 4 legible, top 3 dentro de la tarjeta, sin `/div>` visible y comparativa coherente).
