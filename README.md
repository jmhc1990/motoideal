# MotoIdeal

**Tu moto ideal en 6 pasos. Deja de mirar anuncios. Empieza por ti.**

MotoIdeal recomienda las 3 motos que mejor encajan con cada piloto a partir de cinco respuestas: carnet, experiencia, altura, uso y presupuesto.

## Cómo funciona

1. **Carnet** (B, A1, A2 o A): nunca recomienda una moto que no puedas llevar legalmente. Las limitables para A2 van marcadas.
2. **Experiencia**: penaliza la potencia excesiva para quien empieza.
3. **Altura**: penaliza asientos demasiado altos para el piloto.
4. **Uso** (ciudad, viajes, campo, carretera o curvas): puntúa cada modelo según su uso real.
5. **Presupuesto**: solo recomienda motos que puedas pagar. Si nuevas no hay 3 dentro del presupuesto, pregunta si quieres buscar de segunda mano.

## Base de datos

218 modelos de 43 marcas en [`src/bikes.ts`](src/bikes.ts): precio orientativo en España, potencia, cilindrada, altura de asiento, peso, coste de mantenimiento anual, limitación A2 y puntuación por uso. Datos contrastados con webs oficiales de fabricantes y fichas técnicas, con fecha de revisión en el propio archivo.

## Resultado

Top 3 en tarjetas con porcentaje de encaje, precio, datos clave, enlaces de segunda mano (Wallapop, Coches.net y Milanuncios) y opción de compartir por WhatsApp.

## Tecnología

- TypeScript + Vite
- Playwright para tests end-to-end
- GitHub Actions para ejecutar los tests en cada push

## Tests

```bash
npm install
npx playwright install chromium
npx playwright test
```

Los tests verifican que el top 3 siempre está completo y dentro de presupuesto, que con carnet B nunca se recomiendan motos de más de 15 CV, que con presupuesto bajo se ofrece segunda mano en vez de pasarse del presupuesto, y que cada moto enlaza a los portales de segunda mano.

## Desarrollo

```bash
npm run dev
```

## Autor

Jose María Holgado Carrasco, QA Automation Tester. Proyecto personal que une automatización de pruebas y motos.

## Licencia

MIT
