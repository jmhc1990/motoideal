# MotoIdeal

![Playwright Tests](https://github.com/jmhc1990/motoideal/actions/workflows/playwright.yml/badge.svg)
![Deploy to GitHub Pages](https://github.com/jmhc1990/motoideal/actions/workflows/deploy.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-orange.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![Vite](https://img.shields.io/badge/Vite-6-purple.svg)

**Deja de mirar anuncios. Empieza por ti.**

Tu moto ideal en 1 minuto: carnet, experiencia, altura, uso, presupuesto y kilómetros al año.

🌐 **Web en vivo:** https://jmhc1990.github.io/motoideal/

> Versión beta, en desarrollo. Precios y costes orientativos.

## Qué hace

- Top 3 de motos que encajan contigo, con porcentaje de encaje y motivos.
- Nunca recomienda motos fuera de tu presupuesto ni de tu carnet (regla A2: limitable solo si la potencia original no supera 95 CV).
- Consumo estimado según cilindrada, sin coste mensual. Privacidad anónima, voto interruptor, buscador, comparativa manual y ordenable, resultado guardado, aviso de precio local, informe de error e idiomas (es, en, fr, pt, de, it).
- Comparativa visual con el mejor valor destacado.
- Botón «Ver más opciones» para ampliar el resultado de 3 en 3.
- Fotos de los modelos, favoritas guardadas y compartir por WhatsApp.
- Si nuevas no hay 3 dentro de presupuesto, pregunta si quieres segunda mano, con enlaces a Wallapop, Coches.net y Milanuncios.
- Contador de moteros que han hecho el test, visible a partir de 50.
- Base de datos de 1052 modelos de 62 marcas, incluidos 484 descatalogados solo de segunda mano.

## Stack

Vite, TypeScript y Playwright con Page Object Model. CI con GitHub Actions: tests y despliegue automático en GitHub Pages en cada subida a `main`.

## Tests

| Test | Resultado |
|---|---|
| Inicio: tu moto ideal en 1 minuto | ✅ PASS |
| Perfil trail veterano: top 3 completo y dentro de presupuesto | ✅ PASS |
| Carnet B: nunca recomienda motos de más de 15 CV | ✅ PASS |
| Presupuesto bajo: pregunta segunda mano en vez de pasarse | ✅ PASS |
| Cada moto del top 3 nueva tiene enlace a concesionario y no de segunda mano | ✅ PASS |
| Resultado con comparativa, consumo estimado y motivos | ✅ PASS |
| Botón «Atrás» vuelve al paso anterior | ✅ PASS |
| Segunda mano directa desde el paso 7 | ✅ PASS |
| Ver más opciones amplía el resultado | ✅ PASS |
| Tarjeta con desplegable de costes y voto | ✅ PASS |

```bash
npm install
npx playwright test
```

## Ejecutar en local

```bash
npm install
npm run dev
```

## Autor

Creado por **José María Holgado Carrasco**, QA Automation Tester Junior en Málaga.
[LinkedIn](https://www.linkedin.com/in/jose-maria-holgado-carrasco) · [GitHub](https://github.com/jmhc1990)

## Licencia

MIT
