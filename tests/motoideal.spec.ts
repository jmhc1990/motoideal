import { test, expect } from '@playwright/test'
import { MotoIdealPage } from './pages/MotoIdealPage'

test.use({ locale: 'es-ES' })

test('inicio: tu moto ideal en 1 minuto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.expectHome()
})

test('perfil trail veterano: top 3 completo y dentro de presupuesto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  await motoideal.expectTop3()
  for (const price of await motoideal.prices()) {
    expect(price).toBeLessThanOrEqual(12000)
  }
})

test('carnet B: nunca recomienda motos de más de 15 CV', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75', 'Ciudad', '3.000 a 8.000', '3.000 a 7.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  for (const power of await motoideal.powers()) {
    expect(power).toBeLessThanOrEqual(15)
  }
})

test('presupuesto bajo: pregunta segunda mano en vez de pasarse', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', 'Hasta 2.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  await motoideal.acceptSecondHand()
})

test('cada moto del top 3 nueva tiene enlace a concesionario y no de segunda mano', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75', 'Viajes', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  await motoideal.expectTop3()
  await motoideal.expectDealerLinks() }); test('cada moto del top 3 de segunda mano tiene enlaces de segunda mano', async ({ page }) => { const motoideal = new MotoIdealPage(page); await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75', 'Viajes', '8.000 a 15.000', '7.000 a 12.000 €', 'Segunda mano', 'Solo', '600 a 900', 'Sí']); await motoideal.expectTop3(); await motoideal.expectUsedLinks()
})

test('resultado con comparativa, consumo estimado y motivos', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  await expect(page.getByRole('heading', { name: 'Comparativa' })).toBeVisible()
  await expect(page.getByText(/Consumo estimado: \d,\d l\/100 km/).first()).toBeVisible()
  await expect(page.getByText(/€\/mes/)).toHaveCount(0)
  await expect(page.getByText(/✓/).first()).toBeVisible()
})

test('botón atrás vuelve al paso anterior', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.start()
  await motoideal.answer('A')
  await page.getByRole('button', { name: '← Atrás' }).click()
  await expect(page.getByText('¿Qué carnet tienes?')).toBeVisible()
})

test('segunda mano directa desde el paso 7', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', '7.000 a 12.000 €', 'Segunda mano', 'Solo', '600 a 900', 'Sí'])
  await expect(page.getByRole('heading', { name: /segunda mano/ })).toBeVisible()
})

test('ver más opciones amplía el resultado', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', 'Más de 12.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  await page.getByRole('button', { name: 'Ver más opciones' }).click()
  await expect(page.locator('.card')).toHaveCount(6)
})

test('tarjeta con desplegable de costes y voto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva', 'Con acompañante', '600 a 900', 'Sí'])
  await expect(page.getByText('Costes y detalles').first()).toBeVisible()
  await expect(page.getByRole('button', { name: '¿Te encaja? Votar' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Descargar imagen de mi top 3' })).toHaveCount(0)
})

test('privacidad, buscador, comparativa manual e idiomas', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await expect(page.getByText('Privacidad: guardamos tus respuestas, votos e interés en kits de forma anónima, sin nombre ni correo, solo para mejorar las recomendaciones.')).toBeVisible()
  await page.getByLabel('Modelo').fill('Honda')
  await expect(page.locator('.model-result').first()).toContainText('Honda')
  await page.getByRole('button', { name: 'Comparar', exact: true }).click()
  await expect(page.locator('#manual-compare-result')).toContainText('Consumo')
  await page.getByRole('button', { name: /Idioma|Language/ }).click()
  await page.getByRole('button', { name: /English/ }).click()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(page).toHaveURL(/lang=en/)
})

test('voto interruptor, aviso de precio, informe y comparativa ordenable', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva', 'Con acompañante', '600 a 900', 'Sí'])
  const vote = page.getByRole('button', { name: '¿Te encaja? Votar' }).first()
  await vote.click()
  await expect(page.getByRole('button', { name: /Votada/ }).first()).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /Votada/ }).first().click()
  await expect(page.getByRole('button', { name: '¿Te encaja? Votar' }).first()).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Avisarme si baja el precio' }).first().click()
  await expect(page.getByRole('button', { name: /Interés guardado localmente/ }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Informar de un error' }).first().click()
  await expect(page.getByRole('button', { name: /Aviso anónimo preparado/ }).first()).toBeVisible()
  await page.locator('[data-compare-sort]').selectOption('precio')
  await expect(page.locator('[data-compare-sort]')).toHaveValue('precio')
  await page.locator('.compare [data-compare-diff]').check()
  await expect(page.locator('.compare [data-compare-diff]')).toBeChecked()
  await expect(page.locator('.compare .compare-group').first()).toContainText('Resumen')
  await expect(page.locator('.compare td.best .badge').first()).toContainText('mejor')
  await expect(page.locator('.compare .sort-btn')).toHaveCount(0)
})

test('kit por uso: aparece, precios cuadran, interés sin duplicar y sin scroll lateral', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Viajes', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  await expect(page.getByRole('heading', { name: 'Lo básico para empezar con tu moto' })).toBeVisible()
  await expect(page.locator('.kit')).toContainText('82,90 €')
  await expect(page.locator('.kit')).toContainText('ahorras 5,00 €')
  await expect(page.locator('.kit')).toContainText('Todavía no se vende')
  const btn = page.getByRole('button', { name: 'Me interesa, avísame' })
  await btn.click()
  await expect(page.getByRole('button', { name: '✓ Interés registrado' })).toBeDisabled()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})
test('kit cambia según uso ciudad', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75', 'Ciudad', '3.000 a 8.000', '3.000 a 7.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  await expect(page.locator('.kit')).toContainText('Antirrobo de disco con alarma')
  await expect(page.locator('.kit')).toContainText('94,90 €')
})

test('descatalogados: en segunda mano salen marcados, en nueva y me da igual no', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Viajes', '8.000 a 15.000', 'Más de 12.000 €', 'Segunda mano', 'Con acompañante', 'Más de 900', 'Sí'])
  await page.getByLabel(/Marca/).selectOption('BMW')
  await expect(page.locator('.card .used-only').first()).toHaveText('Solo segunda mano')
  await expect(page.locator('.card h2', { hasText: 'BMW R 1250 GS' }).first()).toBeVisible()
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Viajes', '8.000 a 15.000', 'Más de 12.000 €', 'Nueva', 'Con acompañante', 'Más de 900', 'Sí'])
  await page.getByLabel(/Marca/).selectOption('BMW')
  await expect(page.locator('.card .used-only')).toHaveCount(0)
  await expect(page.locator('.card h2', { hasText: 'BMW R 1250 GS' })).toHaveCount(0)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Viajes', '8.000 a 15.000', 'Más de 12.000 €', 'Me da igual', 'Con acompañante', 'Más de 900', 'Sí'])
  await page.getByLabel(/Marca/).selectOption('BMW')
  await expect(page.locator('.card .used-only')).toHaveCount(0)
})



test('filtro de estilo en resultados, combinado con marca y ver más', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Mixto', '8.000 a 15.000', 'Más de 12.000 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  await expect(page.getByRole('button', { name: 'Enduro', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Enduro', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Enduro', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  await expect(page.locator('.card')).toHaveCount(3)
  await expect(page.locator('.card').first()).toContainText(/enduro|supermotard|motocross|trial/i)
  await page.getByLabel(/Marca/).selectOption('KTM')
  await expect(page.locator('.card h2').first()).toContainText('KTM')
  await expect(page.getByRole('button', { name: 'Enduro', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const more = page.getByRole('button', { name: 'Ver más opciones' })
  if (await more.count()) { await more.click(); expect(await page.locator('.card').count()).toBeGreaterThan(3) }
  await page.getByRole('button', { name: 'Todos', exact: true }).click()
  await expect(page.locator('.card')).toHaveCount(3)
})

test('comparativa móvil: Mantenimiento no se pisa con la primera columna', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Viajes', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900', 'Sí'])
  const measure = () => page.evaluate(() => {
    const btn = [...document.querySelectorAll<HTMLElement>('.compare tbody th, .compare-overlay tbody th')].find(b => /Mantenimiento|Maintenance|Entretien|Manutenção|Wartung|Manutenzione/.test(b.textContent ?? ''))
    if (!btn) return null
    const td = btn.closest('tr')?.querySelector('td')
    if (!td) return null
    const range = document.createRange()
    range.selectNodeContents(btn)
    const text = range.getBoundingClientRect()
    const cell = td.getBoundingClientRect()
    const box = btn.getBoundingClientRect()
    return { textRight: text.right, textLeft: text.left, cellLeft: cell.left, boxRight: box.right, boxLeft: box.left, scrollW: btn.scrollWidth, clientW: btn.clientWidth, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })
  let m = await measure()
  expect(m).not.toBeNull()
  expect(m!.textRight).toBeLessThanOrEqual(m!.cellLeft - 10)
  expect(m!.boxRight).toBeLessThanOrEqual(m!.cellLeft + 1)
  expect(m!.scrollW).toBeLessThanOrEqual(m!.clientW + 1)
  expect(m!.overflow).toBeLessThanOrEqual(1)
  const labels = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.compare tbody th')].filter(el => el.textContent?.trim() && !el.closest('.compare-group')).map(btn => { const td = btn.closest('tr')?.querySelector('td'); const r = document.createRange(); r.selectNodeContents(btn); return { label: btn.textContent?.trim(), textRight: r.getBoundingClientRect().right, cellLeft: td?.getBoundingClientRect().left ?? 0 } }))
  for (const l of labels) expect(l.textRight, l.label).toBeLessThanOrEqual(l.cellLeft + 1)
  await page.getByRole('button', { name: 'Pantalla completa' }).click()
  await expect(page.locator('.compare-overlay')).toBeVisible()
  m = await measure()
  expect(m).not.toBeNull()
  expect(m!.textRight).toBeLessThanOrEqual(m!.cellLeft - 10)
  expect(m!.boxRight).toBeLessThanOrEqual(m!.cellLeft + 1)
  expect(m!.overflow).toBeLessThanOrEqual(1)
})
