import { test, expect, type Page } from '@playwright/test'
import { MotoIdealPage } from './pages/MotoIdealPage'

// Coherencia de resultados como visitante real: cada test completa el
// cuestionario de 10 preguntas igual que una persona y comprueba el Top 3
// visible, no funciones internas. Los perfiles salen de las reglas de Jose
// (2027-01-01/02): carnet y presupuesto filtran primero, el uso manda en el
// encaje y superventas/marca solo desempatan.

test.use({ locale: 'es-ES' })

async function top3(page: Page): Promise<string[]> {
  await expect(page.getByRole('heading', { name: /Tu top 3/ })).toBeVisible()
  await expect(page.locator('.card')).toHaveCount(3)
  return page.locator('.card h2').allTextContents()
}

async function cardTexts(page: Page): Promise<string[]> {
  return page.locator('.card').allTextContents()
}

// Ninguna tarjeta supera el presupuesto máximo salvo aviso visible de
// ampliación del 10 % (caso cubierto en su propio test).
async function expectWithinBudget(motoideal: MotoIdealPage, max: number) {
  for (const price of await motoideal.prices()) {
    expect(price).toBeLessThanOrEqual(max)
  }
}

test('coherencia ciudad carnet B: NMAX delante de SH125i y máximo 15 CV', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '500 a 4.500 €', 'Nueva', 'Solo', '125 cc', 'Me da igual'])
  expect(await top3(page)).toEqual(['Honda PCX 125', 'Yamaha NMAX 125', 'Honda SH125i'])
  for (const power of await motoideal.powers()) expect(power).toBeLessThanOrEqual(15)
  await expectWithinBudget(motoideal, 4500)
})

test('coherencia scooter ciudad: solo scooters si se elige scooter', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '500 a 4.500 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  expect(await top3(page)).toEqual(['Honda PCX 125', 'Yamaha NMAX 125', 'Honda SH125i'])
  for (const text of await cardTexts(page)) expect(text.toLowerCase()).toContain('scooter')
})

test('coherencia mixto A2: trail polivalente y ninguna scooter', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,75 a 1,85 m', 'Mixto', '8.000 a 15.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  const names = await top3(page)
  expect(names).toEqual(['CFMoto 450MT', 'Kove 625X Pro Max', 'Rieju Aventura 607'])
  expect(names).not.toContain('Yamaha XMAX 300')
  for (const text of await cardTexts(page)) expect(text.toLowerCase()).not.toContain('scooter')
  await expectWithinBudget(motoideal, 8500)
})

test('coherencia persona baja: Eliminator entra, Benda queda detrás de SWM', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', 'Menos de 1,65 m', 'Mixto', '3.000 a 8.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  expect(await top3(page)).toEqual(['Voge CU525', 'SWM Gran Milano 500', 'Kawasaki Eliminator 500'])
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  const names = await page.locator('.card h2').allTextContents()
  expect(names.indexOf('SWM Gran Milano 500')).toBeLessThan(names.indexOf('Benda Chinchilla 350 Neo'))
})

test('coherencia campo: trail ligera de unos 300 cc manda', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,75 a 1,85 m', 'Campo', '3.000 a 8.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  expect(await top3(page)).toEqual(['Rieju Aventura Rally 307', 'Honda CRF300L', 'Voge 300 Rally'])
  await expectWithinBudget(motoideal, 8500)
})

test('coherencia curvas: naked ligeras, sin trail viajera pesada', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Carretera', '3.000 a 8.000 km', '8.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'No'])
  const names = await top3(page)
  expect(names).toEqual(['Yamaha MT-07', 'Triumph Trident 660', 'KTM 790 Duke'])
  for (const text of await cardTexts(page)) expect(text).not.toContain('Trail')
})

test('coherencia carretera A2: deportivas con carenado y límite A2', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Carretera', '8.000 a 15.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  expect(await top3(page)).toEqual(['Benelli Tornado 550', 'CFMoto 450SR', 'Kawasaki Ninja 650'])
  for (const text of await cardTexts(page)) {
    const power = Number(text.match(/(\d+) CV/)?.[1])
    expect(power <= 47 || /limitada a 47 CV/.test(text), text.slice(0, 80)).toBe(true)
  }
  await expectWithinBudget(motoideal, 8500)
  // Carretera solo y sin maletas: una deportiva R entra en el Top 3,
  // mientras que en curvas mandan las naked (test anterior).
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Carretera', '8.000 a 15.000 km', '12.000 a 16.000 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  expect((await top3(page))[0]).toBe('Yamaha R9')
})

test('coherencia viajes a dúo: DS900X superventas en el Top 3 de su banda', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', 'Más de 15.000 km', '8.000 a 12.000 €', 'Nueva', 'Con acompañante', 'Me da igual', 'Sí'])
  expect(await top3(page)).toEqual(['Voge DS900X', 'Benelli TRK 902 Xplorer', 'Benelli TRK 800'])
  await expectWithinBudget(motoideal, 12000)
  // Banda siguiente: la Africa Twin y la Versys 1100 pelean arriba sin
  // salir de presupuesto. Con 1,75 m el asiento alto de una trail
  // viajera no la esconde en Viajes.
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', 'Más de 15.000 km', '12.000 a 16.000 €', 'Nueva', 'Con acompañante', 'Me da igual', 'Sí'])
  expect(await top3(page)).toEqual(['Honda CRF1100L Africa Twin', 'Suzuki GSX-S1000GX', 'Kawasaki Versys 1100'])
  await expectWithinBudget(motoideal, 16000)
  // Banda alta: BMW GS y KTM Adventure entran en el Top 3 de Viajes.
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', 'Más de 15.000 km', '16.000 a 25.000 €', 'Nueva', 'Con acompañante', 'Me da igual', 'Sí'])
  expect(await top3(page)).toEqual(['BMW R 1300 GS', 'KTM 1390 Super Adventure S', 'Harley-Davidson Pan America 1250'])
  await expectWithinBudget(motoideal, 25000)
})

test('coherencia eléctrica campo A2: solo eléctricas dentro de presupuesto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,75 a 1,85 m', 'Eléctrica', 'Campo', '3.000 a 8.000 km', '6.000 a 14.000 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  expect(await top3(page)).toEqual(['Talaria Komodo L3e', 'Zero XE', 'Stark Varg EX'])
  for (const text of await cardTexts(page)) expect(text).toContain('eléctrica')
  await expectWithinBudget(motoideal, 14000)
})

test('coherencia filtros duros: carnet A1 y presupuesto con aviso, nunca en silencio', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  // A1: ninguna por encima de 125 cc ni 15 CV aunque el presupuesto sea alto.
  await motoideal.completeTest(['A1', '1 a 3 años', '1,75 a 1,85 m', 'Ciudad', '3.000 a 8.000 km', '500 a 40.000 €', 'Nueva', 'Solo', 'Me da igual', 'Me da igual'])
  await top3(page)
  for (const text of await cardTexts(page)) {
    expect(Number(text.match(/(\d+) CV/)?.[1])).toBeLessThanOrEqual(15)
    expect(Number(text.match(/(\d+) cc/)?.[1])).toBeLessThanOrEqual(125)
  }
  // Presupuesto imposible: si se amplía el máximo un 10 %, se avisa en
  // pantalla y cada exceso va marcado en su tarjeta.
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', 'Hasta 2.500 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await expect(page.getByText(/ampliado el máximo un 10 %/)).toBeVisible()
  await expect(page.getByText(/Supera tu presupuesto en/)).toBeVisible()
})
