# MotoIdeal

![Playwright Tests](https://github.com/jmhc1990/motoideal/actions/workflows/playwright.yml/badge.svg)
![Deploy to GitHub Pages](https://github.com/jmhc1990/motoideal/actions/workflows/deploy.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-orange.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![Vite](https://img.shields.io/badge/Vite-6-purple.svg)

Desarrollo y mantengo MotoIdeal (motoideal.es), Beta 0.9, probado con 32 tests Playwright y CI en GitHub Actions en cada cambio. Autor: [José María Holgado Carrasco](https://www.linkedin.com/in/jose-maria-holgado-carrasco/), QA Automation Tester Junior en Málaga.

![MotoIdeal](public/hero.webp)

**Deja de mirar anuncios. Empieza por ti.**

Tu moto ideal en 1 minuto: carnet, experiencia, altura, uso, presupuesto y kilómetros al año.

**[Prueba la web en vivo](https://motoideal.es)**

---

## Qué hace

- Test guiado de 7 pasos que calcula un ranking personalizado de motos
- Top 3 recomendado con % de afinidad y motivos claros ("encaja con tu carnet A2", "altura cómoda")
- Comparativa lado a lado de hasta 3 motos
- Estimación de coste anual: seguro, gasolina, mantenimiento, neumáticos e ITV
- Buscador de segunda mano con filtros por modelo, año, precio y km
- Ficha detallada por modelo con especificaciones completas

---

## Tests

Suite de 32 tests Playwright con Page Object Model, ejecutada en CI (GitHub Actions) en cada cambio a main.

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
