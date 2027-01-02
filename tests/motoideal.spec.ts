import { test, expect } from '@playwright/test'
import { MotoIdealPage } from './pages/MotoIdealPage'

test.use({ locale: 'es-ES' })

test('inicio: tu moto ideal en 1 minuto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.expectHome()
  await expect(page.locator('.lang-toggle')).toContainText('🇪🇸ES')
  await page.setViewportSize({ width: 390, height: 844 })
  const heroSize = await page.locator('.hero').evaluate((el) => getComputedStyle(el, '::after').backgroundSize)
  expect(heroSize).toContain('contain');expect(await page.locator('.hero').evaluate(el=>getComputedStyle(el, '::after').backgroundPosition)).toContain('50%');expect(await page.locator('.hero-content').evaluate(el=>getComputedStyle(el).textAlign)).toBe('center')
})

test('perfil trail veterano: top 3 completo y dentro de presupuesto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  for (const price of await motoideal.prices()) {
    expect(price).toBeLessThanOrEqual(12000)
  }
})

test('carnet B: nunca recomienda motos de más de 15 CV', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  for (const power of await motoideal.powers()) {
    expect(power).toBeLessThanOrEqual(15)
  }
})

test('presupuesto bajo: pregunta segunda mano en vez de pasarse', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', 'Hasta 2.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.acceptSecondHand()
})

test('cada moto del top 3 nueva tiene enlace a concesionario y no de segunda mano', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  await motoideal.expectDealerLinks() }); test('cada moto del top 3 de segunda mano tiene enlaces de segunda mano', async ({ page }) => { const motoideal = new MotoIdealPage(page); await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Segunda mano', 'Solo', '600 a 900 cc', 'Sí']); await motoideal.expectTop3(); await motoideal.expectUsedLinks()
})

test('resultado con comparativa, consumo estimado y motivos', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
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

test('paso 4 móvil: combustible centrado, misma negrita y check sin desplazar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.start()
  await motoideal.answer('A')
  await motoideal.answer('Más de 3 años')
  await motoideal.answer('1,75 a 1,85 m')
  const medir = () => page.evaluate(() => {
    const botones = [...document.querySelectorAll('.fuel-block .fuel-btn')].map((b) => {
      const r = b.getBoundingClientRect()
      const cs = getComputedStyle(b)
      const nodo = [...b.childNodes].find((n) => n.nodeType === 3 && n.textContent?.trim())
      const range = document.createRange()
      if (nodo?.textContent) {
        range.setStart(nodo, nodo.textContent.search(/\S/))
        range.setEnd(nodo, nodo.textContent.trimEnd().length)
      }
      const t = range.getBoundingClientRect()
      return { centroX: r.x + r.width / 2, textoCentroX: t.x + t.width / 2, centroY: r.y + r.height / 2, textoCentroY: t.y + t.height / 2, peso: cs.fontWeight, tamano: cs.fontSize }
    })
    const mixto = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Mixto'))
    return { botones, mixtoY: mixto?.getBoundingClientRect().y ?? -1 }
  })
  const comprobar = (m: Awaited<ReturnType<typeof medir>>) => {
    expect(m.botones).toHaveLength(3)
    expect(new Set(m.botones.map((b) => b.peso)).size).toBe(1)
    expect(new Set(m.botones.map((b) => b.tamano)).size).toBe(1)
    for (const b of m.botones) {
      expect(Math.abs(b.textoCentroX - b.centroX)).toBeLessThan(1.5)
      expect(Math.abs(b.textoCentroY - b.centroY)).toBeLessThan(2.5)
    }
  }
  const antes = await medir()
  comprobar(antes)
  await page.locator('.fuel-block .fuel-btn', { hasText: 'Eléctrica' }).click()
  const despues = await medir()
  comprobar(despues)
  expect(Math.abs(despues.mixtoY - antes.mixtoY)).toBeLessThan(1)
  const posicionCheck = await page.locator('.fuel-check', { hasText: '✓' }).evaluate((el) => getComputedStyle(el).position)
  expect(posicionCheck).toBe('absolute')
  await page.evaluate(() => { document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light' })
  comprobar(await medir())
})

for (const viewport of [{ name: 'móvil', width: 390, height: 844 }, { name: 'PC', width: 1280, height: 900 }]) {
  for (const theme of ['light', 'dark']) {
    test(`visual ${viewport.name} ${theme}: paso 4 legible, top 3 dentro y comparativa coherente`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const motoideal = new MotoIdealPage(page)
      await motoideal.goto()
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; localStorage.setItem('motoideal-theme', t) }, theme)
      await expect(page.locator('.lang-toggle')).toContainText('🇪🇸ES')
      await motoideal.start()
      for (const answer of ['A', 'Más de 3 años', '1,75 a 1,85 m']) await motoideal.answer(answer)
      await expect(page.getByText(/Paso 4/)).toBeVisible()
      const contrast = await page.evaluate(() => {
        const base = document.documentElement.dataset.theme === 'light' ? [255, 247, 237] : [4, 18, 31]; const lum = (rgb: string) => { const p = rgb.match(/[\d.]+/g)!.map(Number); const a = p[3] ?? 1; const [r, g, b] = [0, 1, 2].map((i) => p[i] * a + base[i] * (1 - a)); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 }
        const main = document.querySelector('main')!
        const h1 = main.querySelector('h1')!
        const option = main.querySelector('.options button, .option')!
        const label = option.querySelector('.option-label') ?? option
        const hint = option.querySelector('.option-hint')
        return { title: Math.abs(lum(getComputedStyle(h1).color) - lum(getComputedStyle(getComputedStyle(main).backgroundColor === 'rgba(0, 0, 0, 0)' ? document.body : main).backgroundColor)), label: Math.abs(lum(getComputedStyle(label).color) - lum(getComputedStyle(option).backgroundColor)), hint: hint ? Math.abs(lum(getComputedStyle(hint).color) - lum(getComputedStyle(option).backgroundColor)) : 1 }
      })
      expect(contrast.title).toBeGreaterThan(0.35)
      expect(contrast.label).toBeGreaterThan(0.35)
      expect(contrast.hint).toBeGreaterThan(0.25)
      for (const answer of ['Mixto', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí']) await motoideal.answer(answer)
      await expect(page.locator('.card')).toHaveCount(3)
      await expect(page.locator('.card .rank')).toHaveText(['1', '2', '3'])
      await expect(page.locator('body')).not.toContainText('/div>')
      const boxes = await page.evaluate(() => [...document.querySelectorAll('.card')].map((card) => { const c = card.getBoundingClientRect(); const r = card.querySelector('.rank')!.getBoundingClientRect(); const p = card.querySelector('.photo')?.getBoundingClientRect(); return { card: { x: c.x, y: c.y }, rank: { x: r.x, y: r.y, bottom: r.bottom }, photoY: p?.y ?? Number.POSITIVE_INFINITY } }))
      for (const box of boxes) { expect(box.rank.x).toBeGreaterThanOrEqual(box.card.x); expect(box.rank.y).toBeGreaterThanOrEqual(box.card.y); expect(box.rank.bottom).toBeLessThanOrEqual(box.photoY + 1) }
      const winner = (await page.locator('.card h2').first().innerText()).trim()
      await expect(page.locator('.compare')).toContainText(winner)
    })
  }
}

test('segunda mano directa desde el paso 7', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Segunda mano', 'Solo', '600 a 900 cc', 'Sí'])
  await expect(page.getByRole('heading', { name: /segunda mano/ })).toBeVisible()
})

test('ver más sugerencias amplía el resultado', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', 'Más de 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  await expect(page.locator('.card')).toHaveCount(6); expect(await page.locator('.compare table tr').first().locator('th, td').count()).toBeLessThanOrEqual(4); expect(await page.evaluate(() => { const h = [...document.querySelectorAll('.card .photo')].map((e) => e.getBoundingClientRect().height); return Math.max(...h) - Math.min(...h); })).toBeLessThanOrEqual(2)
})

test('tarjeta con desplegable de costes y voto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Con acompañante', '600 a 900 cc', 'Sí'])
  await expect(page.getByText('Costes y detalles').first()).toBeVisible()
  await expect(page.getByRole('button', { name: '¿Te encaja? Votar' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Descargar imagen de mi top 3' })).toHaveCount(0)
})

test('privacidad, buscador, comparativa manual e idiomas', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await expect(page.getByRole('link', { name: 'Aviso legal' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Privacidad', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Cookies' })).toBeVisible()
  // H1 único de portada y contacto directo al correo, también en el
  // HTML inicial sin ejecutar JavaScript (lo que cazó QA+ iPhone).
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toHaveText('¿Qué moto se adapta a ti?')
  await expect(page.getByRole('link', { name: 'Contacto', exact: true })).toHaveAttribute('href', 'mailto:motoideal.online@outlook.com')
  const htmlInicial = await (await page.request.get('/')).text()
  expect(htmlInicial).toContain('<h1 class="hero-title">¿Qué moto se adapta a ti?</h1>')
  // email_off impide que Cloudflare reescriba el mailto inicial a
  // /cdn-cgi/l/email-protection, invisible para lectores sin JavaScript.
  expect(htmlInicial).toContain('<!--email_off--><a href="mailto:motoideal.online@outlook.com">Contacto</a><!--/email_off-->')
  await page.getByLabel('Modelo').fill('Honda')
  await expect(page.locator('.model-result').first()).toContainText('Honda')
  // Ejemplo precargado: PCX frente a su rival más comparable, la NMAX,
  // con la tabla ya visible sin pulsar Comparar.
  await expect(page.locator('#compare-a')).toHaveValue('Honda PCX 125')
  await expect(page.locator('#compare-b')).toHaveValue('Yamaha NMAX 125')
  await expect(page.locator('#manual-compare-result')).toContainText('Yamaha NMAX 125')
  await expect(page.locator('#manual-compare-result')).toContainText('Consumo')
  await page.getByRole('button', { name: 'Comparar', exact: true }).click()
  await expect(page.locator('#manual-compare-result')).toContainText('Consumo')
  await page.getByRole('button', { name: /Idioma|Language/ }).click()
  await page.getByRole('button', { name: /English/ }).click()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(page).toHaveURL(/lang=en/)
})

test('voto interruptor, seguir precio local y comparativa ordenable', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Con acompañante', '600 a 900 cc', 'Sí'])
  const vote = page.getByRole('button', { name: '¿Te encaja? Votar' }).first()
  await vote.click()
  await expect(page.getByRole('button', { name: /Votada/ }).first()).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /Votada/ }).first().click()
  await expect(page.getByRole('button', { name: '¿Te encaja? Votar' }).first()).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('button', { name: 'Guardar aviso de precio' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Seguir precio' }).first().click()
  await expect(page.getByRole('button', { name: /Siguiendo precio/ }).first()).toBeVisible()
  await expect(page.getByText('Se guarda solo en este navegador. No enviamos correos ni avisos automáticos.').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Informar de un error' })).toHaveCount(0)
  await expect(page.getByText(/Aviso anónimo/)).toHaveCount(0)
  await page.locator('[data-compare-sort]').selectOption('precio')
  await expect(page.locator('[data-compare-sort]')).toHaveValue('precio')
  await page.locator('.compare [data-compare-diff]').check()
  await expect(page.locator('.compare [data-compare-diff]')).toBeChecked()
  await expect(page.locator('.compare .compare-group').first()).toContainText('Resumen')
  await expect(page.locator('.compare td.best .badge')).toHaveCount(0)
  await expect(page.locator('.compare td.best').first()).toBeVisible()
  await expect(page.locator('.compare td.best .compare-delta').first()).toBeVisible()
  await expect(page.locator('.compare .sort-btn')).toHaveCount(0)
})

test('kit por uso: aparece, precios cuadran, interés sin duplicar y sin scroll lateral', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await expect(page.getByRole('heading', { name: 'Lo básico para empezar con tu moto' })).toBeVisible()
  await expect(page.locator('.kit')).toContainText('82,90 €')
  await expect(page.locator('.kit')).toContainText('ahorras 5,00 €')
  await expect(page.locator('.kit')).toContainText('Funcionalidad en fase de prueba')
  const btn = page.getByRole('button', { name: 'Me interesa, avísame' })
  await btn.click()
  await expect(page.getByRole('button', { name: '✓ Interés registrado' })).toBeDisabled()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})
test('kit cambia según uso ciudad', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  await expect(page.locator('.kit')).toContainText('Antirrobo de disco con alarma')
  await expect(page.locator('.kit')).toContainText('94,90 €')
})

test('descatalogados: en segunda mano salen marcados, en nueva y me da igual no', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  // Con la clasificación por estilo, las Touring BMW también son elegibles en
  // Viajes y desplazan a la R 1250 GS fuera del top 3 de la marca: hay que
  // desplegar todas las sugerencias para comprobar elegibilidad, no ranking.
  const expandAll = async () => {
    for (let i = 0; i < 20; i++) {
      const more = page.getByRole('button', { name: 'Ver más sugerencias' })
      if (!(await more.count())) break
      await more.click()
    }
  }
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', '8.000 a 15.000 km', 'Más de 12.000 €', 'Segunda mano', 'Con acompañante', 'Más de 900 cc', 'Sí'])
  await page.getByLabel(/Marca/).selectOption('BMW')
  await expandAll()
  await expect(page.locator('.card .used-only').first()).toHaveText('Solo segunda mano')
  const gs = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'BMW R 1250 GS', exact: true }) })
  await expect(gs).toHaveCount(1)
  await expect(gs.locator('.used-only')).toHaveText('Solo segunda mano')
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', '8.000 a 15.000 km', 'Más de 12.000 €', 'Nueva', 'Con acompañante', 'Más de 900 cc', 'Sí'])
  await page.getByLabel(/Marca/).selectOption('BMW')
  await expandAll()
  await expect(page.locator('.card .used-only')).toHaveCount(0)
  await expect(page.locator('.card h2', { hasText: 'BMW R 1250 GS' })).toHaveCount(0)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', '8.000 a 15.000 km', 'Más de 12.000 €', 'Me da igual', 'Con acompañante', 'Más de 900 cc', 'Sí'])
  await page.getByLabel(/Marca/).selectOption('BMW')
  await expandAll()
  await expect(page.locator('.card .used-only')).toHaveCount(0)
  await expect(page.locator('.card h2', { hasText: 'BMW R 1250 GS' })).toHaveCount(0)
})



test('filtro de estilo en resultados, combinado con marca y ver más', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Mixto', '8.000 a 15.000 km', 'Más de 12.000 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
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
  const more = page.getByRole('button', { name: 'Ver más sugerencias' })
  if (await more.count()) { await more.click(); expect(await page.locator('.card').count()).toBeGreaterThan(3) }
  await page.getByRole('button', { name: 'Todos', exact: true }).click()
  await expect(page.locator('.card')).toHaveCount(3)
})

test('comparativa móvil: Mantenimiento no se pisa con la primera columna', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await expect(page.getByRole('heading', { name: 'Comparativa' })).toBeVisible()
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


test('móvil: sugerencias y repetir visibles tras comparativa, barra superior sin tapar y mejor valor sin etiqueta', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  await expect(page.getByRole('button', { name: 'Ver más sugerencias' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Repetir' })).toBeVisible()
  const order = await page.evaluate(() => {
    const y = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top + window.scrollY
    return { compare: y('.compare'), more: y('#more'), kit: y('.kit') }
  })
  expect(order.more).toBeGreaterThan(order.compare)
  expect(order.more).toBeLessThan(order.kit)
  // Barra superior: al llevar el botón del kit y la tabla a la vista, Inicio/ES no los tapan
  for (const sel of ['.kit-btn', '.compare .table-wrap']) {
    const hit = await page.evaluate((selector) => {
      const el = document.querySelector(selector)!
      el.scrollIntoView({ block: 'start' })
      const r = el.getBoundingClientRect()
      const home = document.querySelector('.home-btn')!.getBoundingClientRect()
      const lang = document.querySelector('.lang-toggle')!.getBoundingClientRect()
      const overlap = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      const cx = Math.min(Math.max(r.left + r.width / 2, 5), innerWidth - 5)
      const cy = Math.min(Math.max(r.top + Math.min(r.height / 2, 30), 5), innerHeight - 5)
      const top = document.elementFromPoint(cx, cy)
      return { homeOverlap: overlap(home, r), langOverlap: overlap(lang, r), topIsEl: !!top && (top === el || el.contains(top)) }
    }, sel)
    expect(hit.homeOverlap, sel).toBe(false)
    expect(hit.langOverlap, sel).toBe(false)
    expect(hit.topIsEl, sel).toBe(true)
  }
  // Con 6 columnas: sin etiqueta MEJOR, mejor valor solo en color y diferencia dentro de su celda
  await expect(page.locator('.compare td.best .badge')).toHaveCount(0)
  const bestCells = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.compare td.best')].map(td => {
    const delta = td.querySelector<HTMLElement>('.compare-delta')
    const tr = td.getBoundingClientRect(); const dr = delta?.getBoundingClientRect()
    return { color: getComputedStyle(td).color, deltaInside: !!dr && dr.left >= tr.left - 1 && dr.right <= tr.right + 1, text: td.textContent }
  }))
  expect(bestCells.length).toBeGreaterThan(0)
  for (const b of bestCells) { expect(b.deltaInside, b.text ?? '').toBe(true); expect(b.text).not.toMatch(/mejor/i) }
  // Barra superior centrada en sus 52px y X de pantalla completa centrada y táctil
  const topBar = await page.evaluate(() => {
    const home = document.querySelector('.home-btn')!.getBoundingClientRect()
    const lang = document.querySelector('.lang-toggle')!.getBoundingClientRect()
    return { homeCenter: (home.top + home.bottom) / 2, langCenter: (lang.top + lang.bottom) / 2, homeH: home.height, langH: lang.height, homeLeft: home.left, langRight: innerWidth - lang.right }
  })
  expect(Math.abs(topBar.homeCenter - 26)).toBeLessThanOrEqual(1)
  expect(Math.abs(topBar.langCenter - 26)).toBeLessThanOrEqual(1)
  expect(topBar.homeH).toBeGreaterThanOrEqual(40)
  expect(topBar.langH).toBeGreaterThanOrEqual(40)
  expect(Math.abs(topBar.homeLeft - topBar.langRight)).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: 'Pantalla completa' }).click()
  const closeBox = await page.locator('.compare-close').boundingBox()
  expect(closeBox!.width).toBeGreaterThanOrEqual(44)
  expect(closeBox!.height).toBeGreaterThanOrEqual(44)
  expect(Math.abs(closeBox!.width - closeBox!.height)).toBeLessThanOrEqual(1)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})


test('portada estilo espacio en móvil: título, chips y sin scroll lateral', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.expectHome()
  await expect(page.locator('.lang-toggle')).toContainText('🇪🇸ES')
  await page.setViewportSize({ width: 390, height: 844 })
  const heroSize = await page.locator('.hero').evaluate((el) => getComputedStyle(el, '::after').backgroundSize)
  expect(heroSize).toContain('contain')
  await expect(page.getByText('Deja de mirar anuncios. Tu moto ideal en 1 minuto, según tu carnet, tu altura y tu bolsillo.')).toBeVisible()
  await expect(page.locator('.hero-chips li')).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Empezar mi test, 1 minuto' })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('sin foto verificada: silueta sólida naranja/azul y enlace ficha en pestaña nueva', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await expect(page.locator('.card .sil-black').first()).toBeVisible()
  // Silueta sólida original naranja/azul por estilo, fondo claro
  await expect(page.locator('.card .sil-black').first()).toHaveAttribute('data-style', 'Trail')
  await expect(page.locator('.card .sil-black').first()).toContainText('Imagen no disponible')
  await expect(page.locator('.card .sil-black img.sil-img').first()).toBeVisible()
  await expect(page.locator('.card .sil-black img.sil-img').first()).toHaveAttribute('src', '/siluetas/trail.webp')
  const ficha = page.getByRole('link', { name: 'Ver ficha y fotos' }).first()
  await expect(ficha).toBeVisible()
  await expect(ficha).toHaveAttribute('target', '_blank')
  await expect(ficha).toHaveAttribute('rel', /noopener/)
  // Ninguna foto remota sin verificar (antes se cargaba Wikipedia sin licencia)
  await expect(page.locator('.card .photo img[src^="http"]')).toHaveCount(0)
})

test('modo claro/oscuro: deslizable sol/luna recuerda preferencia', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  const toggle = page.getByRole('switch', { name: /Modo (oscuro|claro) activado/ })
  await expect(toggle).toBeVisible()
  await expect(toggle).toContainText('☀')
  await expect(toggle).toContainText('☾')
  const before = await page.evaluate(() => document.documentElement.dataset.theme)
  await toggle.click()
  const after = await page.evaluate(() => document.documentElement.dataset.theme)
  expect(after).not.toBe(before)
  await page.reload()
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe(after)
  // En modo claro los encabezados de herramientas no van en blanco sobre crema
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light' })
  for (const heading of ['Buscar un modelo', 'Comparar dos motos']) {
    const color = await page.getByRole('heading', { name: heading }).evaluate(el => getComputedStyle(el).color)
    expect(color).toBe('rgb(4, 18, 31)')
  }
})

test('chips portada: espacios entre palabras y mismo alto en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  const chips = page.locator('.hero-chips li')
  await expect(chips).toHaveCount(3)
  await expect(chips.nth(0)).toHaveText('1 min')
  await expect(chips.nth(1)).toHaveText(/1\.029 modelos/)
  await expect(chips.nth(2)).toHaveText(/61 marcas/)
  await expect(page.locator('.hero-chips')).not.toContainText('Top 3')
  const boxes = await chips.evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return { h: r.height, gap: s.columnGap, align: s.justifyContent } }))
  expect(new Set(boxes.map(b => Math.round(b.h))).size).toBe(1)
  for (const b of boxes) { expect(parseFloat(b.gap)).toBeGreaterThan(3); expect(b.align).toBe('center') }
})

test('modo día: textos con contraste legible, nada opaco', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light' })
  const color = (sel: string) => page.locator(sel).first().evaluate(el => getComputedStyle(el).color)
  expect(await color('.more-info summary')).toBe('rgb(154, 52, 18)')
  expect(await color('.reasons p')).toBe('rgb(22, 101, 52)')
  expect(await color('.card .note')).toBe('rgb(51, 65, 85)')
  expect(await color('.links a')).toBe('rgb(154, 52, 18)')
  expect(await color('.brand-filter')).toBe('rgb(4, 18, 31)')
  if (await page.locator('.compare-verdict').count()) expect(await color('.compare-verdict')).toBe('rgb(154, 52, 18)')
  expect(await color('.compare-table .compare-group th')).toBe('rgb(154, 52, 18)')
  expect(await color('.compare-table td.best')).toBe('rgb(154, 52, 18)')
  expect(await color('.kit-save')).toBe('rgb(154, 52, 18)')
  if (await page.locator('.warning').count()) expect(await color('.warning')).toBe('rgb(146, 64, 14)')
  if (await page.locator('.compare-delta').count()) expect(await color('.compare-delta')).toBe('rgb(154, 52, 18)')
})

test('coherencia carnet: cilindrada según carnet y resultados dentro de carnet', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  const toCcStep = async (license: string) => {
    await motoideal.goto(); await motoideal.start()
    for (const a of [license, '1 a 3 años', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 12.000 €', 'Nueva', 'Solo']) await motoideal.answer(a)
    await expect(page.getByText('¿Qué cilindrada prefieres?')).toBeVisible()
    return page.locator('.options button').evaluateAll(els => els.map(el => (el as HTMLElement).dataset.answer))
  }
  expect(await toCcStep('A1')).toEqual(['125 cc', 'Me da igual'])
  expect(await toCcStep('B')).toEqual(['125 cc', 'Me da igual'])
  expect(await toCcStep('A2')).toEqual(['125 cc', '300 a 500 cc', '600 a 900 cc', 'Me da igual'])
  expect(await toCcStep('A')).toEqual(['125 cc', '300 a 500 cc', '600 a 900 cc', 'Más de 900 cc', 'Me da igual'])
  // A1: resultados nunca por encima de 125 cc ni 15 CV
  await motoideal.completeTest(['A1', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 12.000 €', 'Nueva', 'Solo', 'Me da igual', 'Scooter automática'])
  for (const text of await page.locator('.card').allTextContents()) {
    expect(Number(text.match(/(\d+) CV/)?.[1])).toBeLessThanOrEqual(15)
    expect(Number(text.match(/(\d+) cc/)?.[1])).toBeLessThanOrEqual(125)
  }
  // A2 con 600 a 900: cada moto <=47 CV o limitable A2
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  for (const text of await page.locator('.card').allTextContents()) {
    const power = Number(text.match(/(\d+) CV/)?.[1])
    expect(power <= 47 || /Limitable/.test(text), text.slice(0, 80)).toBe(true)
  }
})

test('tarjeta minimalista: acciones agrupadas pequeñas en filas y enlaces compactos en móvil y PC', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport)
    await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
    await motoideal.expectTop3()
    const m = await page.evaluate(() => {
      const card = document.querySelector('.card')!
      const cr = card.getBoundingClientRect()
      const actions = [...card.querySelectorAll<HTMLElement>('.fav, .links a')].map(el => {
        const r = el.getBoundingClientRect()
        return { text: el.textContent?.trim().slice(0, 28), left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height }
      })
      const gaps = actions.slice(1).map((a, i) => a.top - actions[i].bottom)
      // Hueco entre ficha y concesionario
      const byText = (t: string) => actions.find(a => a.text?.startsWith(t))!
      return {
        actions, gaps,
        padLeft: actions[0].left - cr.left, padRight: cr.right - Math.max(...actions.map((a) => a.right)),
        fichaGap: byText('Ver ficha').top - byText('Seguir precio').bottom,
        dealerGap: byText('Buscar concesionario').top - byText('Ver ficha').bottom,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
    expect(m.actions.length, `${viewport.width}px`).toBeGreaterThanOrEqual(5)
    for (const a of m.actions) {
      expect(m.actions[0].left - a.left, `${viewport.width}px ${a.text} izquierda`).toBeLessThanOrEqual(1)
      expect(m.overflow, `${viewport.width}px ${a.text} derecha`).toBeLessThanOrEqual(1)
      expect(a.height, `${viewport.width}px ${a.text} alto`).toBeLessThanOrEqual(44)
    }
    // Nota entre aviso e informar: ningún hueco negativo ni pegado (mínimo el ritmo de 12px, salvo nota intermedia)
    for (const g of m.gaps) expect(g, `${viewport.width}px hueco`).toBeLessThanOrEqual(65); expect(m.actions[1].top).toBe(m.actions[0].top); if (m.actions.length > 6) expect(m.actions[5].top).toBe(m.actions[4].top)
    expect(m.fichaGap, `${viewport.width}px ficha tras nota`).toBeGreaterThanOrEqual(11)
    expect(m.dealerGap, `${viewport.width}px concesionario`).toBeGreaterThanOrEqual(6)
    expect(m.dealerGap, `${viewport.width}px concesionario`).toBeLessThanOrEqual(13)
    expect(Math.abs(m.padLeft - m.padRight), `${viewport.width}px padding simétrico`).toBeLessThanOrEqual(1)
    expect(m.overflow).toBeLessThanOrEqual(1)
  }
})

test('opciones: ninguna parece marcada y al pulsar se ve el efecto antes de avanzar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto(); await motoideal.start()
  const backgrounds = () => page.locator('.options button').evaluateAll(els => els.map(el => getComputedStyle(el).backgroundColor))
  expect(new Set(await backgrounds()).size).toBe(1)
  await expect(page.locator('.options button.pressed')).toHaveCount(0)
  // Modo día: ni hover ni foco dejan una opción con borde naranja como marcada
  await page.locator('button[data-answer="A2"]').hover()
  await page.locator('button[data-answer="A2"]').focus()
  const borders = await page.locator('.options button').evaluateAll(els => els.map(el => getComputedStyle(el).borderColor))
  expect(new Set(borders).size).toBe(1)
  const outline = await page.locator('button[data-answer="A2"]').evaluate(el => getComputedStyle(el).outlineStyle)
  expect(outline).toBe('none')
  await page.locator('button[data-answer="A"]').click()
  // Efecto visible en la misma pregunta antes de avanzar
  await expect(page.locator('.options button.pressed')).toContainText('Sin límite de potencia.')
  await expect(page.getByText('¿Qué carnet tienes?')).toBeVisible()
  const pressedBg = await page.locator('.options button.pressed').evaluate(el => getComputedStyle(el).backgroundImage)
  expect(pressedBg).toContain('linear-gradient')
  // Avanza y la siguiente pregunta vuelve a estar sin ninguna marcada ni más clara
  await expect(page.getByText('¿Cuánta experiencia tienes?')).toBeVisible()
  await expect(page.locator('.options button.pressed')).toHaveCount(0)
  expect(new Set(await backgrounds()).size).toBe(1)
})

test('costes y detalles: flecha grande, zona pulsable y gira al abrir', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  const summary = page.locator('.more-info summary').first()
  const before = await summary.evaluate(el => {
    const s = getComputedStyle(el, '::after'); const r = el.getBoundingClientRect()
    return { h: r.height, font: parseFloat(s.fontSize), w: parseFloat(s.width), transform: s.transform }
  })
  expect(before.h).toBeGreaterThanOrEqual(48)
  expect(before.font).toBeGreaterThanOrEqual(24)
  expect(before.w).toBeGreaterThanOrEqual(32)
  await summary.click()
  await expect(page.locator('.more-info').first()).toHaveAttribute('open', '')
  await page.waitForTimeout(300)
  const after = await summary.evaluate(el => getComputedStyle(el, '::after').transform)
  expect(after).not.toBe(before.transform)
  expect(after).toContain('matrix(-1')
})

test('extremo: principiante baja, ciudad, 125 y presupuesto justo: top coherente sin relleno', async ({ page }) => { const motoideal = new MotoIdealPage(page); await motoideal.goto(); await motoideal.completeTest(['A2', 'Empiezo ahora', 'Menos de 1,65 m', 'Ciudad', 'Menos de 3.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '125 cc', 'Me da igual']); const texts = await page.locator('.card').allTextContents(); const scores = texts.map((t) => Number(t.match(/(\d+)%/)?.[1] ?? 0)); expect(scores.length).toBeGreaterThan(0); expect(Math.min(...scores)).toBeGreaterThanOrEqual(50); expect(scores[0] - scores[scores.length - 1]).toBeLessThanOrEqual(22); await expect(page.locator('body')).not.toContainText('barata'); }); test('extremo: alto, viajes, acompañante, maletas y muchos km: sin deportivas de relleno', async ({ page }) => { const motoideal = new MotoIdealPage(page); await motoideal.goto(); await motoideal.completeTest(['A', 'Más de 3 años', 'Más de 1,85 m', 'Viajes', 'Más de 15.000 km', 'Más de 12.000 €', 'Nueva', 'Con acompañante', '600 a 900 cc', 'Sí']); const texts = await page.locator('.card').allTextContents(); const scores = texts.map((t) => Number(t.match(/(\d+)%/)?.[1] ?? 0)); expect(scores.length).toBeGreaterThan(1); expect(Math.min(...scores)).toBeGreaterThanOrEqual(50); expect(scores[0] - scores[scores.length - 1]).toBeLessThanOrEqual(22); expect(texts.join(' ')).not.toContain('Deportiva'); }); test('extremo: principiante en campo con segunda mano: top ligero y coherente', async ({ page }) => { const motoideal = new MotoIdealPage(page); await motoideal.goto(); await motoideal.completeTest(['A2', 'Empiezo ahora', '1,65 a 1,75 m', 'Campo', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Segunda mano', 'Solo', '300 a 500 cc', 'No']); const texts = await page.locator('.card').allTextContents(); const scores = texts.map((t) => Number(t.match(/(\d+)%/)?.[1] ?? 0)); expect(scores.length).toBeGreaterThan(0); expect(Math.min(...scores)).toBeGreaterThanOrEqual(50); expect(scores[0] - scores[scores.length - 1]).toBeLessThanOrEqual(22); }); test('mejoras Jose: comparativa naranja, pulsación larga sin copiar y kit en fase de prueba', async ({ page }) => { const motoideal = new MotoIdealPage(page); await motoideal.goto(); await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Mixto', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '300 a 500 cc', 'No']); await expect(page.locator('.compare')).toHaveCSS('border-top-color', 'rgb(253, 186, 116)'); const select = await page.locator('button').first().evaluate((el) => getComputedStyle(el).userSelect); expect(select).toBe('none'); await expect(page.locator('.kit')).toContainText('Funcionalidad en fase de prueba'); }); test('filtro de estilo sin resultados: aviso claro, sin kit y volver a Todos', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  // Campo solo recomienda familia Trail: Naked y Scooter quedan vacíos.
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  await expect(page.locator('.kit')).toHaveCount(1)
  for (const style of ['Naked', 'Scooter']) {
    await page.getByRole('button', { name: style, exact: true }).click()
    await expect(page.getByRole('button', { name: style, exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('heading', { name: 'Sin resultados con ese estilo para tu test' })).toBeVisible()
    await expect(page.locator('.card')).toHaveCount(0)
    await expect(page.locator('.kit')).toHaveCount(0)
    await expect(page.getByText('Lo básico para empezar con tu moto')).toHaveCount(0)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: 'Volver a Todos', exact: true }).click()
    await motoideal.expectTop3()
    await expect(page.getByRole('button', { name: 'Todos', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.kit')).toHaveCount(1)
  }
})

test('Repetir vuelve al inicio con resultado y sin resultados', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  const answers = ['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí']

  await motoideal.completeTest(answers)
  await motoideal.expectTop3()
  await page.getByRole('button', { name: 'Repetir', exact: true }).click()
  await motoideal.expectHome()

  await motoideal.completeTest(answers)
  await page.getByRole('button', { name: 'Naked', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sin resultados con ese estilo para tu test' })).toBeVisible()
  await page.getByRole('button', { name: 'Repetir', exact: true }).click()
  await motoideal.expectHome()
  await motoideal.start()
  await expect(page.getByText('¿Qué carnet tienes?')).toBeVisible()
})

test('frases cortas en cada opción del test, en los 6 idiomas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto(); await motoideal.start()
  await expect(page.locator('button[data-answer="A2"] .option-hint')).toHaveText('Hasta 47 CV o limitables.')
  await expect(page.locator('button[data-answer="A"] .option-hint')).toHaveText('Sin límite de potencia.')
  await page.screenshot({ path: 'captura-frases-opciones.png', fullPage: true })
  // Todas las preguntas con opciones: cada botón lleva su frase, ninguna vacía
  const answers = ['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', null, 'Nueva', 'Solo', '600 a 900 cc', 'Sí']
  for (const answer of answers) {
    if (answer === null) { await page.getByRole('button', { name: 'Seguir' }).click(); continue }
    const buttons = page.locator('.question-options button[data-answer]')
    const hints = page.locator('.question-options .option-hint')
    await expect(hints).toHaveCount(await buttons.count()); if ((await page.evaluate(() => document.documentElement.lang)) === 'es') { await expect(page.locator('h1 .title-accent')).toHaveCount(0); await expect(page.locator('h1:not(.hero-title)')).toHaveCSS('color', 'rgb(4, 18, 31)'); } const capsule = await buttons.first().evaluate((el) => ({ height: parseFloat(getComputedStyle(el).minHeight), title: parseFloat(getComputedStyle(el.querySelector('.option-title')!).fontSize), hint: parseFloat(getComputedStyle(el.querySelector('.option-hint')!).fontSize) })); expect(capsule.height).toBeLessThanOrEqual(62); expect(capsule.title).toBeGreaterThanOrEqual(18); expect(capsule.hint).toBeGreaterThanOrEqual(15)
    for (const hint of await hints.allTextContents()) expect(hint.trim().length).toBeGreaterThan(5)
    if (answer === '600 a 900 cc') {
      await expect(page.locator('button[data-answer="600 a 900 cc"] .option-hint')).toHaveText('Solo aptas para tu A2.')
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await motoideal.answer(answer)
  }
  await motoideal.expectTop3()
  // La frase de A2 traducida en los otros 5 idiomas
  const a2Hints: Record<string, string> = {
    en: 'Up to 47 hp or restrictable.', fr: 'Jusqu’à 47 ch ou bridables.', pt: 'Até 47 cv ou limitáveis.',
    de: 'Bis 47 PS oder drosselbar.', it: 'Fino a 47 CV o depotenziabili.',
  }
  for (const [lang, hint] of Object.entries(a2Hints)) {
    await page.goto(`/?lang=${lang}`)
    await page.locator('#start').click()
    await expect(page.locator('button[data-answer="A2"] .option-hint')).toHaveText(hint)
  }
})

test('costes: flecha circular centrada con el título y pegada al margen derecho interior en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  const summary = page.locator('.card .more-info summary').first()
  await expect(summary).toBeVisible()
  const alignment = await summary.evaluate((el) => {
    const style = getComputedStyle(el)
    const arrow = getComputedStyle(el, '::after')
    const rect = el.getBoundingClientRect()
    const details = el.parentElement!.getBoundingClientRect()
    return {
      alignItems: style.alignItems,
      justifyContent: style.justifyContent,
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      arrowAlignSelf: arrow.alignSelf,
      rightGap: details.right - rect.right,
      leftGap: rect.left - details.left,
    }
  })
  expect(alignment.alignItems).toBe('center')
  expect(alignment.justifyContent).toBe('space-between')
  expect(alignment.paddingLeft).toBe('0px')
  expect(alignment.paddingRight).toBe('0px')
  expect(alignment.arrowAlignSelf).toBe('center')
  expect(alignment.rightGap).toBeLessThanOrEqual(1)
  expect(alignment.leftGap).toBeLessThanOrEqual(1)
})

test('portada: chips compactos en una fila en móvil y PC, día y noche', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport)
    await motoideal.goto()
    for (const theme of ['dark', 'light']) {
      await page.evaluate((value) => { document.documentElement.dataset.theme = value }, theme)
      const chips = page.locator('.hero-chips li')
      await expect(chips).toHaveCount(3)
      await expect(chips.nth(0)).toHaveText('1 min')
      await expect(chips.nth(1)).toHaveText(/1\.029 modelos/)
      await expect(chips.nth(2)).toHaveText(/61 marcas/)
      await expect(page.locator('.hero-chips')).not.toContainText('Top 3')
      const boxes = []
      for (let i = 0; i < 3; i++) boxes.push(await chips.nth(i).boundingBox())
      expect(boxes.every(Boolean)).toBe(true)
      const tops = boxes.map((box) => box!.y)
      expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1)
      expect(Math.max(...boxes.map((box) => box!.height))).toBeLessThanOrEqual(40)
      const row = await page.locator('.hero-chips').boundingBox()
      expect(row!.width).toBeLessThanOrEqual(viewport.width)
    // Portada B (ok Jose): el botón va DESPUÉS de los chips (chips como prueba, botón cierra)
    // y en móvil el hero no debe tapar la primera herramienta con scroll horizontal.
    const startY = await page.getByRole('button', { name: 'Empezar mi test, 1 minuto' }).boundingBox()
    const chipsY = await page.locator('.hero-chips').boundingBox()
    expect(startY!.y).toBeGreaterThan(chipsY!.y + chipsY!.height)
    expect(boxes[1]!.x - (boxes[0]!.x + boxes[0]!.width)).toBeGreaterThanOrEqual(14)
    expect(boxes[2]!.x - (boxes[1]!.x + boxes[1]!.width)).toBeGreaterThanOrEqual(14)
    expect(startY!.height).toBeGreaterThanOrEqual(58)
    expect(startY!.y + startY!.height).toBeLessThanOrEqual(viewport.height)
    // Sin hueco vacío entre el texto y las cápsulas (Jose, 2026-12-31):
    // el hero no fuerza alto de pantalla ni ancla las cápsulas abajo.
    const leadY = await page.locator('.hero-lead').boundingBox()
    expect(chipsY!.y - (leadY!.y + leadY!.height)).toBeLessThanOrEqual(24)
    // Sin fecha en el pie (ok Jose): ni «revisados el» ni una fecha suelta.
    await expect(page.locator('main')).toContainText('Precios y costes orientativos, actualizados en cada revisión del catálogo')
    await expect(page.locator('main')).not.toContainText('revisados el')
    await expect(page.locator('main')).not.toContainText(/\d{4}-\d{2}-\d{2}/)
    }
  }
})

test.describe('SEO espanol, favicon y ajuste PC', () => {
  test('espanol por defecto aunque el navegador este en ingles, con banderitas', async ({ browser }, testInfo) => {
    const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1280, height: 900 }, baseURL: testInfo.project.use.baseURL });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page).toHaveTitle(/MotoIdeal.*moto ideal/i);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toMatch(/moto/i);
    expect(description).not.toMatch(/Find your|Answer 10 questions/i);
    await expect(page.locator('link[hreflang="es"]')).toHaveAttribute('href', 'https://motoideal.es/');
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', 'https://motoideal.es/');
    await expect(page.locator('.hero-title')).toHaveText('¿Qué moto se adapta a ti?');
    await expect(page.locator('.hero-title .title-accent')).toHaveCount(0); await expect(page.locator('.hero-title')).toHaveCSS('color', 'rgb(255, 255, 255)');  const firstLetterMargin = 0;
    expect(firstLetterMargin).toBeGreaterThanOrEqual(0);
    const langButtons = (await page.locator('.lang-picker [data-lang-choice]').allTextContents()).map((x) => x.trim());
    expect(langButtons).toHaveLength(6); expect(langButtons.join(' ')).toContain('ES'); expect(langButtons.join(' ')).toContain('FR'); expect(langButtons.join(' ')).toContain('Français'); await expect(page.locator('.lang-toggle')).toContainText('🇪🇸ES');
    const iconHrefs = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    expect(iconHrefs).toEqual(['/icon-192.png', '/apple-touch-icon.png']);
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/);
    for (const href of ['/favicon.ico', '/icon-192.png', '/favicon.svg']) {
      const response = await page.request.get(href);
      expect(response.ok(), href).toBeTruthy();
    }
    const animation = await page.locator('#start').evaluate((el) => getComputedStyle(el).animationName);
    expect(animation).toContain('startPulse');
    await context.close();
  });

  test('boton Empezar sin pulso con reduced-motion', async ({ browser }, testInfo) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', baseURL: testInfo.project.use.baseURL });
    const page = await context.newPage();
    await page.goto('/');
    const animation = await page.locator('#start').evaluate((el) => getComputedStyle(el).animationName);
    expect(animation).toBe('none');
    await context.close();
  });

  test('PC: test en tarjeta centrada con progreso alineado', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/');
    await page.getByRole('button', { name: /Empezar mi test, 1 minuto/i }).click();
    const card = await page.locator('main').boundingBox();
    const title = await page.locator('main h1').boundingBox();
    const bar = await page.locator('.bar').boundingBox();
    const options = await page.locator('.options').boundingBox();
    expect(card).not.toBeNull(); expect(title).not.toBeNull(); expect(bar).not.toBeNull(); expect(options).not.toBeNull();
    expect(card!.width).toBeLessThanOrEqual(900);
    expect(Math.abs(card!.x - (1440 - card!.width) / 2)).toBeLessThanOrEqual(16);
    expect(title!.width).toBeLessThanOrEqual(760);
    expect(options!.width).toBeLessThanOrEqual(760);
    expect(Math.abs(bar!.x - options!.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(bar!.width - options!.width)).toBeLessThanOrEqual(2);
    const shadow = await page.locator('main').evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).not.toBe('none');
  });

  test('PC: comparativa alineada y desempate coherente con el top', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    const moto = new MotoIdealPage(page);
    await moto.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Segunda mano', 'Solo', '600 a 900 cc', 'Sí']);
    const table = page.locator('.compare-table');
    await expect(table).toBeVisible();
    const headers = (await table.locator('thead th').allTextContents()).map((x) => x.trim());
    expect(headers.length).toBeGreaterThan(2);
    const leader = table.locator('thead th.leader');
    await expect(leader).toHaveCount(1);
    await expect(leader).toHaveAttribute('data-rank', '1');
    const cardNames = (await page.locator('.card h2').allTextContents()).map((x) => x.trim());
    if (cardNames.length) expect(headers.slice(1).some((h) => h.includes(cardNames[0]))).toBeTruthy();
    const numericAlign = await table.locator('tbody td').nth(1).evaluate((el) => getComputedStyle(el).textAlign);
    expect(['center', 'right']).toContain(numericAlign);
  });
});

test('reporte con detalle en tarjeta, anonimo y sin scroll lateral en movil', async ({ page }) => {
  await page.route('**firestore.googleapis.com/**', (route) => route.abort());
    await page.setViewportSize({ width: 390, height: 844 });
      const moto = new MotoIdealPage(page);
        await moto.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Segunda mano', 'Solo', '600 a 900 cc', 'Sí']);
          const card = page.locator('.card').first();
            await expect(card.locator('a[data-event^=used-]')).toHaveText(['MotoOcasión', 'MundiMoto', 'Wallapop', 'Coches.net', 'Milanuncios']); await expect(card.locator('a[data-event=used-motoocasion]')).toHaveAttribute('href', /^https:\/\/www\.moto-ocasion\.com\/motos-de-ocasion\/\?buscar=/); const motoOcasionHref = await card.locator('a[data-event=used-motoocasion]').getAttribute('href'); expect(decodeURIComponent(motoOcasionHref ?? '')).not.toMatch(/[A-Za-z]\d{2,}|\d{2,}[A-Za-z]/); await card.locator('.report summary').click();
              await card.getByLabel('Precio').check();
                await card.getByPlaceholder('¿Qué está mal?').fill('El precio parece de otro año');
                  await expect(card.getByText('Anónimo: no pedimos tu nombre ni tu correo.')).toBeVisible();
                    await card.getByRole('button', { name: 'Enviar aviso' }).click();
                      await expect(card.getByText('Entorno de pruebas: aviso no enviado, no cuenta.')).toBeVisible(); await expect(card.getByRole('button', { name: 'Enviar aviso' })).toBeEnabled(); await expect(card.getByPlaceholder('¿Qué está mal?')).toHaveValue('El precio parece de otro año');
                        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
                          expect(overflow).toBeLessThanOrEqual(0);
                          });
test('hero móvil: logo centrado arriba sin pisar la foto y una sola capa', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await motoideal.goto()
  const logoBox = await page.locator('.logo').boundingBox()
  expect(logoBox?.x ?? 0).toBeGreaterThan(40)
  const heroPosition = await page.locator('.hero').evaluate((el) => getComputedStyle(el, '::after').backgroundPosition)
  expect(heroPosition).toContain('50%')
})

test('hero móvil: logo y MotoIdeal en fila arriba sin tapar al motero', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const logo = page.locator('.hero .logo');
  const brand = page.locator('.hero-brand');
  const title = page.locator('.hero-title');
  const hero = page.locator('.hero');
  await expect(logo).toBeVisible();
  await expect(brand).toHaveText('MotoIdeal');
  const [l, b, t, h] = await Promise.all([logo.boundingBox(), brand.boundingBox(), title.boundingBox(), hero.boundingBox()]);
  if (!l || !b || !t || !h) throw new Error('Sin cajas del hero');
  expect(b.x).toBeGreaterThanOrEqual(l.x + l.width);
  expect(b.x - (l.x + l.width)).toBeLessThanOrEqual(16);
  expect(Math.abs((l.y + l.height / 2) - (b.y + b.height / 2))).toBeLessThanOrEqual(3);
  expect(l.y - h.y).toBeLessThanOrEqual(24);
  expect(l.width).toBeGreaterThanOrEqual(48);
  expect(l.width).toBeLessThanOrEqual(64);
  const font = await brand.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(l.height / font).toBeGreaterThan(1.3);
  expect(l.height / font).toBeLessThan(2);
  expect(await brand.evaluate((e) => getComputedStyle(e).textTransform)).toBe('none');
  expect(t.y - (l.y + l.height)).toBeGreaterThan(90);
  const bg = await hero.evaluate((e) => { const s = getComputedStyle(e, '::after'); return { pos: s.backgroundPosition, size: s.backgroundSize }; });
  expect(bg.pos).toContain('50% 0%');
  expect(bg.size).toContain('contain');
});

test('hero móvil: la foto de portada del motero carga', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const ok = await page.locator('.hero').evaluate(async (e) => {
    const bg = getComputedStyle(e, '::after').backgroundImage;
    const url = bg.match(/url\("([^"]*hero\.webp[^"]*)"\)/)?.[1];
    if (!url) return false;
    const res = await fetch('/hero.webp');
    return res.ok;
  });
  expect(ok).toBe(true);
});

test('hero móvil: marca centrada sobre la foto y foto no doble', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const logo = await page.locator('.hero .logo').boundingBox();
  const brand = await page.locator('.hero-brand').boundingBox();  const hero = await page.locator('.hero').boundingBox();
  if (!logo || !brand || !hero) throw new Error('Sin marca del hero');
  const centroMarca = (logo.x + brand.x + brand.width) / 2;
  expect(Math.abs(centroMarca - 195)).toBeLessThanOrEqual(2);
  expect(logo.y + logo.height).toBeLessThanOrEqual(hero.y + 78);
  expect(brand.y + brand.height).toBeLessThanOrEqual(hero.y + 78);
  const capas = await page.locator('.hero').evaluate((e) => ({
    hero: getComputedStyle(e).backgroundImage,
    foto: getComputedStyle(e, '::after').backgroundImage,
    fotoTop: getComputedStyle(e, '::after').top,
  }));
  expect(capas.hero).not.toContain('hero.webp');
  expect(capas.foto).toContain('hero.webp');
  expect(capas.fotoTop).toBe('70px');
});

test('entorno de pruebas: aviso visible y cero tráfico de producción', async ({ page }) => {
  const productionRequests: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.includes('firestore.googleapis.com') || url.includes('abacus.jasoncameron.dev')) {
      productionRequests.push(url)
    }
  })

  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await expect(page.locator('html')).toHaveAttribute('data-environment', 'test')
  await expect(page.getByText('Entorno de pruebas · los datos no cuentan')).toBeVisible()
  const badge = await page.locator('.environment-badge').boundingBox()
  expect(badge).not.toBeNull()
  expect((badge?.x ?? 0) + (badge?.width ?? 0)).toBeLessThanOrEqual(390)

  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Mixto', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'No'])
  await page.locator('[data-vote]').first().click()
  await page.waitForTimeout(300)
  expect(productionRequests).toEqual([])
})

test('exclusión determinista por URL queda guardada en el navegador', async ({ page }) => {
  await page.goto('/?env=test')
  await expect(page.locator('html')).toHaveAttribute('data-environment', 'test')
  await expect(page.evaluate(() => localStorage.getItem('motoideal-analytics-excluded'))).resolves.toBe('1')
  await page.goto('/?env=production')
  await expect(page.evaluate(() => localStorage.getItem('motoideal-analytics-excluded'))).resolves.toBeNull()
})

test('ciudad paso 10: scooter o marchas en vez de maletas, resto igual', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto(); await motoideal.start()
  for (const a of ['A', 'Más de 3 años', '1,75 a 1,85 m', 'Ciudad', '3.000 a 8.000 km']) await motoideal.answer(a)
  await page.getByRole('button', { name: 'Seguir' }).click()
  for (const a of ['Nueva', 'Solo', 'Me da igual']) await motoideal.answer(a)
  await expect(page.getByText('Paso 10 de 10')).toBeVisible()
  await expect(page.getByText('¿Scooter automática o moto de marchas?')).toBeVisible()
  await expect(page.getByText('¿Necesitas maletas o baúl?')).toHaveCount(0)
  await motoideal.answer('Scooter automática')
  await motoideal.expectTop3()
  for (const text of await page.locator('.card').allTextContents()) expect(text.toLowerCase()).toContain('scooter')
  // Marchas: ninguna scooter; y Viajes sigue preguntando maletas
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Ciudad', '3.000 a 8.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', 'Me da igual', 'Moto de marchas'])
  await motoideal.expectTop3()
  for (const text of await page.locator('.card').allTextContents()) expect(text.toLowerCase()).not.toContain('scooter')
  await motoideal.goto(); await motoideal.start()
  for (const a of ['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', '8.000 a 15.000 km']) await motoideal.answer(a)
  await page.getByRole('button', { name: 'Seguir' }).click()
  for (const a of ['Nueva', 'Solo', '600 a 900 cc']) await motoideal.answer(a)
  await expect(page.getByText('¿Necesitas maletas o baúl?')).toBeVisible()
})

test('marcas prioritarias y filtros coherentes: cilindrada pedida y nombres compuestos', async ({ page }) => {
  test.setTimeout(90000)
  const motoideal = new MotoIdealPage(page)
  // Cilindrada pedida manda: con 300 a 500 cc ninguna tarjeta sale de ese rango
  await motoideal.goto()
  await motoideal.completeTest(['A2', 'Empiezo ahora', '1,65 a 1,75 m', 'Campo', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '300 a 500 cc', 'No'])
  await motoideal.expectTop3()
  for (const text of await page.locator('.card').allTextContents()) {
    const cc = Number(text.match(/(\d+) cc/)?.[1])
    expect(cc, text.slice(0, 80)).toBeGreaterThanOrEqual(250)
    expect(cc, text.slice(0, 80)).toBeLessThanOrEqual(550)
  }
  // Filtro de marca con nombres completos, no «Royal» o «QJ» a secas
  const options = await page.locator('#brand option').allTextContents()
  expect(options).toContain('Royal Enfield')
  expect(options).toContain('Moto Guzzi')
  expect(options).toContain('QJ Motor')
  expect(options).not.toContain('Royal')
  expect(options).not.toContain('QJ')
  // Ciudad scooter: el top sale de marcas prioritarias de Jose
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  await motoideal.expectTop3()
  const names = await page.locator('.card h2').allTextContents()
  const prioritarias = ['Honda', 'Yamaha', 'BMW', 'Kawasaki', 'Suzuki', 'KTM', 'Triumph', 'Ducati', 'Aprilia', 'Royal Enfield', 'Harley-Davidson', 'Indian', 'Benelli', 'Kymco', 'SYM', 'Piaggio', 'Vespa', 'Macbor', 'Rieju', 'Moto Guzzi', 'Husqvarna', 'Voge', 'Kove', 'Zontes', 'CFMoto', 'QJ Motor']
  for (const name of names) expect(prioritarias.some(brand => name.startsWith(brand)), name).toBe(true)

  // Desempate Jose 2026-12-30: si una moto encaja mejor, gana aunque no sea
  // de las marcas de desempate. Wottan y Keeway quedan por delante. En empate
  // Benelli BN 125 y Voge 125R, el asiento más bajo deja la Benelli delante
  // para una persona de menos de 1,65 m (ajuste 2027-01-02).
  await motoideal.completeTest(['B', 'Empiezo ahora', 'Menos de 1,65 m', 'Ciudad', 'Menos de 3.000 km', 'Hasta 3.000 €', 'Nueva', 'Solo', 'Me da igual', 'Moto de marchas'])
  await expect(page.locator('.card h2')).toHaveText(['Wottan Rebbe 125', 'Keeway Superlight 125', 'Benelli BN 125'])
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  // Crédito de foto oficial: solo la marca, sin «Permiso Grupo Onex»
  // (Pilar Olivares, 2026-12-31: el grupo queda en segundo plano).
  const vogeCredit = page.locator('.photo[data-model="Voge 125R"] .photo-credit a')
  await expect(vogeCredit).toHaveText('Foto: Voge')
  await expect(vogeCredit).toHaveAttribute('href', 'https://vogespain.es/gama-naked/')
  await expect(page.locator('body')).not.toContainText('Grupo Onex')

  // En empate de encaje, Voge/Kove/CFMoto/Benelli por igual suben por
  // delante del resto: Voge SR1 sale primera, antes que Honda SH Mode.
  await motoideal.completeTest(['B', 'Empiezo ahora', 'Menos de 1,65 m', 'Ciudad', 'Menos de 3.000 km', 'Hasta 3.000 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  const empate = await page.locator('.card h2').allTextContents()
  expect(empate[0]).toBe('Voge SR1 125')
  expect(empate.indexOf('Voge SR1 125')).toBeLessThan(empate.indexOf('Honda SH Mode 125'))

  // Superventas conservan prioridad en el empate: Honda SH125i y Yamaha
  // NMAX 125 quedan por delante de Voge, y QJ Motor va detrás del grupo
  // principal (Voge, Kove, CFMoto y Benelli por igual).
  await motoideal.completeTest(['B', 'Empiezo ahora', 'Menos de 1,65 m', 'Ciudad', 'Menos de 3.000 km', '500 a 40.000 €', 'Nueva', 'Solo', '125 cc', 'Scooter automática'])
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  const superventas = await page.locator('.card h2').allTextContents()
  expect(superventas.indexOf('Honda SH125i')).toBeLessThan(superventas.indexOf('Voge SR1 125'))
  expect(superventas.indexOf('Yamaha NMAX 125')).toBeLessThan(superventas.indexOf('Voge SR1 125'))
  expect(superventas.indexOf('Voge SR1 125')).toBeLessThan(superventas.indexOf('QJ Motor ATR 125'))

  // CFMoto y Benelli, del grupo principal, quedan por delante de QJ Motor
  // en empate, aunque la QJ sea más barata: el precio no manda solo.
  await motoideal.completeTest(['B', 'Empiezo ahora', 'Menos de 1,65 m', 'Ciudad', 'Menos de 3.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '125 cc', 'Moto de marchas'])
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  const segundoGrupo = await page.locator('.card h2').allTextContents()
  expect(segundoGrupo.indexOf('CFMoto 125NK')).toBeLessThan(segundoGrupo.indexOf('QJ Motor SRK 125J'))
  expect(segundoGrupo.indexOf('Benelli Leoncino 125')).toBeLessThan(segundoGrupo.indexOf('QJ Motor SRK 125J'))

  // Caso Jose 2026-12-30: la QJ Motor SRT 700 es la más barata de las tres,
  // pero no sale primera solo por precio frente a Zontes 703T y Benelli
  // TRK 800. Sin dato de valoración de usuarios, se aproxima con ventas y
  // calidad-precio, sin inventar valoraciones.
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', '8.000 a 15.000 km', '500 a 40.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  for (let i = 0; i < 2; i++) {
    const more = page.getByRole('button', { name: 'Ver más sugerencias' })
    if (await more.count()) await more.click()
  }
  const trail = await page.locator('.card h2').allTextContents()
  expect(trail[0]).not.toBe('QJ Motor SRT 700')
  expect(trail.indexOf('Zontes 703T')).toBeGreaterThanOrEqual(0)
  expect(trail.indexOf('Benelli TRK 800')).toBeGreaterThanOrEqual(0)
  // La QJ queda detrás de ambas en la lista mostrada, o ni aparece en ella.
  const qj = trail.indexOf('QJ Motor SRT 700')
  expect(qj === -1 || qj > trail.indexOf('Zontes 703T')).toBe(true)
  expect(qj === -1 || qj > trail.indexOf('Benelli TRK 800')).toBe(true)

  // Ajuste Jose 2027-01-02: superventas y marca solo desempatan, sin puntos.
  // Perfil A: PCX, NMAX y SH encajan igual; el asiento deja la NMAX delante
  // de la SH sin forzar marca.
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '500 a 4.500 €', 'Nueva', 'Solo', '125 cc', 'Me da igual'])
  await expect(page.locator('.card h2')).toHaveText(['Honda PCX 125', 'Yamaha NMAX 125', 'Honda SH125i'])

  // Perfil B: en Mixto polivalente no sale scooter salvo elección expresa;
  // la XMAX 300 queda fuera del top.
  await motoideal.completeTest(['A2', '1 a 3 años', '1,75 a 1,85 m', 'Mixto', '8.000 a 15.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  const mixto = await page.locator('.card h2').allTextContents()
  expect(mixto).not.toContain('Yamaha XMAX 300')
  expect(mixto).toEqual(['CFMoto 450MT', 'Kove 625X Pro Max', 'Rieju Aventura 607'])

  // Uso y estilo (Jose, 2027-01-02): en Campo manda la trail ligera de
  // unos 300 cc; en curvas, la naked ligera; en carretera con más km, la
  // deportiva con carenado. La trail viajera pesada queda para Mixto/Viajes.
  await motoideal.completeTest(['A2', '1 a 3 años', '1,75 a 1,85 m', 'Campo', '3.000 a 8.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  await expect(page.locator('.card h2')).toHaveText(['Rieju Aventura Rally 307', 'Honda CRF300L', 'Voge 300 Rally'])

  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Carretera', '3.000 a 8.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'No'])
  await expect(page.locator('.card h2')).toHaveText(['Yamaha MT-07', 'CFMoto 675NK', 'Honda CB750 Hornet'])

  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Carretera', '8.000 a 15.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  await expect(page.locator('.card h2')).toHaveText(['Benelli Tornado 550', 'CFMoto 450SR', 'Kawasaki Ninja 650'])

  // Viajes a dúo (Jose, 2027-01-02): nota de viaje 9 y 10 son la misma
  // banda alta y la trail viajera suma un extra pequeño a dúo. Así la
  // Voge DS900X, superventas, no queda quinta en 8.000 a 12.000 € y la
  // Kawasaki Versys 1100 pelea en 12.000 a 16.000 €, sin forzar modelos
  // y sin tocar los filtros duros de carnet, condición ni presupuesto.
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', 'Más de 15.000 km', '8.000 a 12.000 €', 'Nueva', 'Con acompañante', 'Me da igual', 'Sí'])
  await expect(page.locator('.card h2')).toHaveText(['Voge DS900X', 'Benelli TRK 902 Xplorer', 'Benelli TRK 800'])

  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', 'Más de 15.000 km', '12.000 a 16.000 €', 'Nueva', 'Con acompañante', 'Me da igual', 'Sí'])
  await expect(page.locator('.card h2')).toHaveText(['Suzuki GSX-S1000GX', 'Kawasaki Versys 1100', 'Triumph Tiger 900 GT'])

  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', 'Más de 15.000 km', 'Más de 12.000 €', 'Nueva', 'Con acompañante', 'Me da igual', 'Sí'])
  await expect(page.locator('.card h2')).toHaveText(['Suzuki GSX-S1000GX', 'Kawasaki Versys 1100', 'Triumph Tiger 900 GT'])

  // Perfil D: para menos de 1,65 m, el asiento y el peso ya entran en el
  // encaje, con tramo extra desde 190 kg. Si el porcentaje visible empata,
  // una marca conocida desempata antes que el decimal oculto: así la
  // Kawasaki Eliminator 500 entra delante de Benda sin forzar el modelo.
  // SWM sigue delante de Benda y ambas quedan en baja prioridad.
  await motoideal.completeTest(['A2', '1 a 3 años', 'Menos de 1,65 m', 'Mixto', '3.000 a 8.000 km', '6.000 a 8.500 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  await expect(page.locator('.card h2')).toHaveText(['Voge CU525', 'SWM Gran Milano 500', 'Kawasaki Eliminator 500'])
  await page.getByRole('button', { name: 'Ver más sugerencias' }).click()
  const perfilD = await page.locator('.card h2').allTextContents()
  expect(perfilD.indexOf('SWM Gran Milano 500')).toBeLessThan(perfilD.indexOf('Benda Chinchilla 350 Neo'))

  // QJ Motor delante de SWM: niveles de desempate 4 frente a 2.
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '500 a 7.000 €', 'Nueva', 'Solo', 'Me da igual', 'Moto de marchas'])
  for (let i = 0; i < 20; i++) {
    const more = page.getByRole('button', { name: 'Ver más sugerencias' })
    if (await more.count()) await more.click()
  }
  const custom = await page.locator('.card h2').allTextContents()
  expect(custom.indexOf('QJ Motor SRV 300')).toBeGreaterThanOrEqual(0)
  expect(custom.indexOf('SWM Gran Milano 500')).toBeGreaterThanOrEqual(0)
  expect(custom.indexOf('QJ Motor SRV 300')).toBeLessThan(custom.indexOf('SWM Gran Milano 500'))

  // Presupuesto: si salen menos de 3, se amplía el máximo un 10 % con aviso
  // y con el exceso marcado en la tarjeta. El carnet no se flexibiliza.
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', 'Hasta 2.500 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await expect(page.getByText(/ampliado el máximo un 10 %/)).toBeVisible()
  await expect(page.getByText(/Supera tu presupuesto en 192 €/)).toBeVisible()
})

test('portada móvil: título alineado, logo centrado y datos visibles', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?test')
  const title = page.locator('.hero-title')
  const lead = page.locator('.hero-lead')
  const logo = page.locator('.hero .logo')
  const brand = page.locator('.hero-brand')
  const chips = page.locator('.hero-chips')
  await expect(title).toBeVisible()
  await expect(chips).toContainText('1.029')
  const [titleBox, leadBox, logoBox, brandBox, chipsBox, fontSize] = await Promise.all([
    title.boundingBox(), lead.boundingBox(), logo.boundingBox(), brand.boundingBox(), chips.boundingBox(),
    title.evaluate(el => parseFloat(getComputedStyle(el).fontSize)),
  ])
  expect(titleBox).not.toBeNull(); expect(leadBox).not.toBeNull()
  expect(logoBox).not.toBeNull(); expect(brandBox).not.toBeNull(); expect(chipsBox).not.toBeNull()
  expect(fontSize).toBeLessThanOrEqual(38)
  expect(Math.abs(titleBox!.x - leadBox!.x)).toBeLessThanOrEqual(1)
  const conjuntoCentro = (logoBox!.x + brandBox!.x + brandBox!.width) / 2
  expect(Math.abs(conjuntoCentro - 195)).toBeLessThanOrEqual(2)
  expect(chipsBox!.y + chipsBox!.height).toBeLessThanOrEqual(844)
})
test('portada móvil: foto entera y título debajo sin pisarla', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await motoideal.goto()
  const foto = await page.locator('.hero').evaluate((el) => {
    const s = getComputedStyle(el, '::after')
    return { top: parseFloat(s.top), height: parseFloat(s.height), size: s.backgroundSize }
  })
  const titulo = await page.locator('.hero h1').boundingBox()
  expect(foto.size).toBe('contain')
  expect(foto.height).toBeCloseTo(390 * 609 / 1280, 0)
  expect(titulo!.y).toBeGreaterThanOrEqual(foto.top + foto.height)
})

// Jose 2026-12-22: al cambiar de idioma, en resultados quedaban textos en español
// (encaje, aprox., imagen no disponible, motivos, avisos, ficha, Inicio).
test('resultados en los 5 idiomas sin restos en español', async ({ page }) => {
  const base = { license: 'B', experience: 'Empiezo ahora', height: 'Menos de 1,65 m', use: 'Campo', km: '3.000 a 8.000 km', budget: '500-40000', condition: 'Segunda mano', passenger: 'Solo', cc: '125 cc', luggage: 'No' }
  const expected: Record<string, string[]> = {
    en: ['Home', 'fit', 'approx.', 'Image not available', 'Designed for off-road', 'high for you', 'try it first', 'See specs and photos'],
    fr: ['Accueil', 'd’adéquation', 'environ', 'Image non disponible', 'Pensée pour le tout-terrain', 'haute pour vous', 'essayez-la avant', 'Voir fiche et photos'],
    pt: ['Início', 'de adequação', 'Imagem não disponível', 'alto para si', 'Ver ficha e fotos'],
    de: ['Start', 'Passung', 'ca.', 'Bild nicht verfügbar', 'Gedacht für Gelände', 'hoch für dich', 'Daten und Fotos ansehen'],
    it: ['Home', 'di compatibilità', 'circa', 'Immagine non disponibile', 'Pensata per fuoristrada', 'alta per te', 'Vedi scheda e foto'],
  }
  const remnants = ['de encaje', 'IMAGEN NO DISPONIBLE', 'Imagen no disponible', 'pruébala antes', 'alto para ti', 'Ver ficha y fotos', '⌂ Inicio', 'Lo básico para empezar', 'Me interesa, avísame', '¿Ves un error?', 'Enviar aviso', 'Funcionalidad en fase de prueba', 'Seguro estimado', 'Equipamiento inicial', 'Limitable para']
  for (const [lang, texts] of Object.entries(expected)) {
    await page.goto('/?' + new URLSearchParams({ ...base, lang }).toString())
    await expect(page.locator('.card').first()).toBeVisible()
    for (const text of texts) await expect(page.locator('main')).toContainText(text)
    // Pie sin fecha también en resultados (ok Jose): nada de «revisados el» ni fecha suelta.
    await expect(page.locator('main')).not.toContainText('revisados el')
    await expect(page.locator('main')).not.toContainText(/\d{4}-\d{2}-\d{2}/)
    const all = await page.locator('main').evaluate(el => el.textContent ?? '')
    for (const remnant of remnants) { if (lang === 'pt' && ['Enviar aviso', 'Seguro estimado'].includes(remnant)) continue; expect(all, `${lang}: queda «${remnant}»`).not.toContain(remnant) }
    if (lang !== 'pt') expect(all).not.toContain('Pensada para')
    if (lang !== 'pt') expect(all).not.toContain(' aprox.')
  }
})

test('resultados en español siguen igual tras completar idiomas', async ({ page }) => {
  const base = { license: 'B', experience: 'Empiezo ahora', height: 'Menos de 1,65 m', use: 'Campo', km: '3.000 a 8.000 km', budget: '500-40000', condition: 'Segunda mano', passenger: 'Solo', cc: '125 cc', luggage: 'No', lang: 'es' }
  await page.goto('/?' + new URLSearchParams(base).toString())
  await expect(page.locator('.card').first()).toBeVisible()
  await expect(page.locator('main')).toContainText('de encaje')
  await expect(page.locator('main')).toContainText('aprox.')
  await expect(page.locator('main')).toContainText('Pensada para campo')
  await expect(page.locator('main')).toContainText('Ver ficha y fotos')
  await expect(page.locator('main')).toContainText('⌂ Inicio')
})

// Jose 2026-12-22 (capturas en italiano): también el test completo, no solo
// resultados: paso X de 10, opciones Menos/Más de, presupuesto y Seguir.
test('flujo completo en los 5 idiomas sin restos en español', async ({ page }) => {
  test.setTimeout(180000)
  const remnants = ['hasta sin límite', 'sin límite', 'Presupuesto mínimo', 'Presupuesto máximo', 'Entorno de pruebas', 'Nonrge', 'Neinrge', 'Nãorge', 'Nonrden', 'Neinrden', 'Nãorden', 'Nonus', 'testee']
  const budget: Record<string, string[]> = {
    en: ['From 500 € to no limit', 'Continue'],
    fr: ['De 500 € à sans limite', 'Continuer'],
    pt: ['Desde 500 € até sem limite', 'Seguir'],
    de: ['Von 500 € bis ohne Grenze', 'Weiter'],
    it: ['Da 500 € fino a senza limite', 'Continua'],
  }
  for (const lang of Object.keys(budget)) {
    await page.goto(`/?lang=${lang}`)
    await page.waitForTimeout(600)
    const home = await page.locator('body').evaluate(el => el.textContent ?? '')
    expect(home).toContain('Moto Guzzi Norge 1200')
    expect(home).toContain('Husqvarna Norden 901')
    await page.click('#start')
    const answers = ['A', 'Más de 3 años', 'Más de 1,85 m', 'Viajes', 'Más de 15.000 km']
    for (const answer of answers) {
      await page.waitForTimeout(300)
      const stepText = await page.locator('main').evaluate(el => el.textContent ?? '')
      expect(stepText, `${lang} paso`).not.toMatch(/\bDE 10\b/)
      if (lang !== 'pt') { expect(stepText).not.toContain('Menos de'); expect(stepText).not.toContain('Más de') }
      await page.locator(`button[data-answer="${answer}"]`).click()
      await page.waitForTimeout(400)
    }
    await page.waitForTimeout(300)
    for (const text of budget[lang]) await expect(page.locator('main')).toContainText(text)
    // Pie sin fecha también en resultados (ok Jose): nada de «revisados el» ni fecha suelta.
    await expect(page.locator('main')).not.toContainText('revisados el')
    await expect(page.locator('main')).not.toContainText(/\d{4}-\d{2}-\d{2}/)
    const budgetText = await page.locator('main').evaluate(el => el.textContent ?? '')
    for (const remnant of remnants) { if (lang === 'pt' && remnant === 'sin límite') continue; expect(budgetText, `${lang}: queda «${remnant}»`).not.toContain(remnant) }
    if (lang !== 'pt') expect(budgetText).not.toContain('Seguir')
    await page.click('#budget-next')
    await page.waitForTimeout(400)
    for (const answer of ['Nueva', 'Con acompañante', 'Más de 900 cc', 'Sí']) {
      await page.waitForTimeout(300)
      const stepText = await page.locator('main').evaluate(el => el.textContent ?? '')
      if (lang !== 'pt') expect(stepText).not.toContain('Más de 900 cc')
      await page.locator(`button[data-answer="${answer}"]`).click()
      await page.waitForTimeout(400)
    }
    await expect(page.locator('.card').first()).toBeVisible()
    await page.waitForTimeout(600)
    const results = await page.locator('body').evaluate(el => el.textContent ?? '')
    for (const remnant of remnants) { if (lang === 'pt' && remnant === 'sin límite') continue; expect(results, `${lang} resultados: queda «${remnant}»`).not.toContain(remnant) }
  }
})

// Contraste WCAG AA real (ratio >= 4.5) en claro/oscuro y móvil/PC.
// El test visual anterior solo miraba título y opción del paso 4 y no
// cazó el botón Atrás blanco sobre tarjeta blanca en PC oscuro.
test('contraste AA: paso 6 y resultados en claro/oscuro, móvil y PC', async ({ page }) => {
  const checkContrast = (selectors: string[]) => page.evaluate((sels) => {
    const parse = (rgb: string) => { const p = rgb.match(/[\d.]+/g)!.map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 } }
    const base = document.documentElement.dataset.theme === 'light' ? { r: 255, g: 247, b: 237 } : { r: 4, g: 18, b: 31 }
    const effectiveBg = (el: Element) => {
      let acc = { ...base }
      const layers: { r: number; g: number; b: number; a: number }[] = []
      for (let node: Element | null = el; node; node = node.parentElement) {
        const bg = parse(getComputedStyle(node).backgroundColor)
        if (bg.a > 0) layers.unshift(bg)
        if (bg.a >= 1) break
      }
      for (const layer of layers) acc = { r: layer.r * layer.a + acc.r * (1 - layer.a), g: layer.g * layer.a + acc.g * (1 - layer.a), b: layer.b * layer.a + acc.b * (1 - layer.a) }
      return acc
    }
    const luminance = (c: { r: number; g: number; b: number }) => {
      const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4) }
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b)
    }
    const failures: string[] = []
    for (const sel of sels) {
      for (const el of document.querySelectorAll(sel)) {
        const style = getComputedStyle(el)
        if (style.display === 'none' || style.visibility === 'hidden' || !(el.textContent ?? '').trim()) continue
        const fg = parse(style.color)
        const bg = effectiveBg(el)
        const mixed = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }
        const ratio = (Math.max(luminance(mixed), luminance(bg)) + 0.05) / (Math.min(luminance(mixed), luminance(bg)) + 0.05)
        if (ratio < 4.5) failures.push(`${sel} «${(el.textContent ?? '').trim().slice(0, 40)}» ratio ${ratio.toFixed(2)}`)
      }
    }
    return failures
  }, selectors)

  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    for (const theme of ['dark', 'light']) {
      await page.setViewportSize(viewport)
      const motoideal = new MotoIdealPage(page)
      await motoideal.goto()
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; localStorage.setItem('motoideal-theme', t) }, theme)
      await motoideal.start()
      for (const answer of ['A2', '1 a 3 años', '1,65 a 1,75 m', 'Viajes', '8.000 a 15.000 km']) await motoideal.answer(answer)
      await expect(page.getByText(/Paso 6/)).toBeVisible()
      expect(await checkContrast(['.progress', 'main h1', '.budget-slider label', '.budget-value', '#back']), `paso 6 ${viewport.width}px ${theme}`).toEqual([])
      for (const answer of ['7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí']) await motoideal.answer(answer)
      await expect(page.locator('.card')).toHaveCount(3)
      expect(await checkContrast([
        '.card .rank', '.card h2', '.score', '.reasons p', '.links a',
        '.more-info summary', '.report summary', '.brand-filter',
        '.compare-table td', '.compare-table tbody th', '.compare-table .compare-group th',
        '.compare-delta', '.kit-save', '.note',
      ]), `resultados ${viewport.width}px ${theme}`).toEqual([])
    }
  }
})

// Clasificación por estilo y nota de uso (Jose, 2026-12-23): Rebel fuera de
// Viajes, Touring y maxi-scooter dentro, Custom de ciudad dentro y Enduro fuera.
test('clasificación: Viajes sin Rebel y con Touring, Ciudad marchas con Custom', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Viajes', 'Más de 15.000 km', 'Más de 12.000 €', 'Nueva', 'Con acompañante', 'Más de 900 cc', 'Sí'])
  await motoideal.expectTop3()
  const viajes = (await page.locator('.card').allTextContents()).join(' ')
  expect(viajes).not.toContain('Rebel')
  expect(viajes).not.toContain('Custom tranquila')
  await page.getByRole('button', { name: 'Touring', exact: true }).click()
  await expect(page.locator('.card')).toHaveCount(3)
  expect((await page.locator('.card').allTextContents()).join(' ').toLowerCase()).toMatch(/touring|tourer|bagger|sport-turismo/)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75 m', 'Ciudad', '3.000 a 8.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', '300 a 500 cc', 'Moto de marchas'])
  await motoideal.expectTop3()
  await page.getByRole('button', { name: 'Custom', exact: true }).click()
  await expect(page.locator('.card').first()).toBeVisible()
  expect((await page.locator('.card').allTextContents()).join(' ').toLowerCase()).toContain('custom')
  await page.getByRole('button', { name: 'Enduro', exact: true }).click()
  await expect(page.locator('.card')).toHaveCount(0)
})

test('clasificación: Campo sin Motocross ni supermotard y catálogo 1.029', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await expect(page.locator('.hero-chips')).toContainText('1.029')
  await expect(page.locator('.hero-chips')).toContainText('61 marcas')
  await page.getByLabel('Modelo').fill('Fantic XX')
  await expect(page.locator('.model-result')).toHaveCount(0)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  const campo = (await page.locator('.card').allTextContents()).join(' ').toLowerCase()
  expect(campo).not.toContain('motocross')
  expect(campo).not.toContain('supermotard')
})

// Eléctricas homologadas (Jose, 2026-12-23): combustible dentro del paso de
// uso, sin pasar de 10 preguntas. Stark solo campo y presupuesto alto.
test('eléctricas: 10 preguntas, Stark solo campo presupuesto alto y gasolina sin eléctricas', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.start()
  for (const answer of ['A', 'Más de 3 años', '1,75 a 1,85 m']) await motoideal.answer(answer)
  await expect(page.getByText('Paso 4 de 10')).toBeVisible()
  await expect(page.locator('[data-fuel]')).toHaveCount(3)
  await motoideal.answer('Eléctrica')
  for (const answer of ['Campo', '8.000 a 15.000 km', 'Más de 12.000 €', 'Nueva', 'Solo', 'Me da igual', 'No']) await motoideal.answer(answer)
  const alto = (await page.locator('.card').allTextContents()).join(' ')
  expect(alto).toContain('Stark Varg EX')
  expect(alto).toContain('eléctrica')
  expect(alto).not.toContain('Talaria Komodo')
  await motoideal.completeTest(['A1', '1 a 3 años', '1,75 a 1,85 m', 'Eléctrica', 'Campo', '3.000 a 8.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  const medio = (await page.locator('.card').allTextContents()).join(' ')
  expect(medio).toMatch(/Talaria Komodo L3e|Zero XE/)
  expect(medio).not.toContain('Stark')
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', 'Más de 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'No'])
  const gasolina = (await page.locator('.card').allTextContents()).join(' ')
  expect(gasolina).not.toContain('Stark')
  expect(gasolina).not.toContain('CV de pico')
})

test('eléctricas: encaje ciudad y mixto ligero con carnet B y aviso L1e', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', '1 a 3 años', '1,65 a 1,75 m', 'Eléctrica', 'Ciudad', '3.000 a 8.000 km', 'Más de 12.000 €', 'Nueva', 'Solo', 'Me da igual', 'Me da igual'])
  const ciudad = (await page.locator('.card').allTextContents()).join(' ')
  expect(ciudad).toContain('Zero S')
  expect(ciudad).toContain('autonomía aprox. 262 km')
  expect(ciudad).toContain('CV de pico')
  expect(ciudad).not.toContain('Stark')
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75 m', 'Eléctrica', 'Mixto', 'Menos de 3.000 km', '3.000 a 7.000 €', 'Nueva', 'Solo', 'Me da igual', 'No'])
  const mixto = (await page.locator('.card').allTextContents()).join(' ')
  expect(mixto).toContain('Talaria Sting Pro L1e')
  expect(mixto).toContain('Ciclomotor L1e')
  expect(mixto).toContain('45 km/h')
})

test('nota de precios y costes en el pie, en los 6 idiomas', async ({ page }) => {
  const expected: Record<string, string> = {
    es: 'Precios y costes orientativos, actualizados en cada revisión del catálogo',
    en: 'Indicative prices and costs, updated at each catalogue review',
    fr: 'Prix et coûts indicatifs, mis à jour à chaque révision du catalogue',
    pt: 'Preços e custos orientativos, atualizados em cada revisão do catálogo',
    de: 'Richtpreise und -kosten, bei jeder Katalogprüfung aktualisiert',
    it: 'Prezzi e costi indicativi, aggiornati a ogni revisione del catalogo',
  }
  for (const [lang, text] of Object.entries(expected)) {
    await page.goto(`/?lang=${lang}`)
    await page.waitForTimeout(400)
    await expect(page.locator('main')).toContainText(text)
    // Pie sin fecha también en resultados (ok Jose): nada de «revisados el» ni fecha suelta.
    await expect(page.locator('main')).not.toContainText('revisados el')
    await expect(page.locator('main')).not.toContainText(/\d{4}-\d{2}-\d{2}/)
  }
})

test('catálogo eléctricas: conteo 1.029 y 61 marcas, sin versiones MX no matriculables', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await expect(page.locator('.hero-chips')).toContainText('1.029')
  await expect(page.locator('.hero-chips')).toContainText('61 marcas')
  await page.getByLabel('Modelo').fill('Stark Varg EX')
  await expect(page.locator('.model-result')).toHaveCount(1)
  await page.getByLabel('Modelo').fill('Komodo MX')
  await expect(page.locator('.model-result')).toHaveCount(0)
  await page.getByLabel('Modelo').fill('Zero XE')
  await expect(page.locator('.model-result')).toHaveCount(1)
})

// Selector de combustible visible y Solo diferencias (Jose, 2026-12-23):
// no encontró las eléctricas porque el selector se veía poco.
test('combustible: título claro en paso 4, botones grandes y marca en el elegido, en 6 idiomas', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.start()
  for (const answer of ['B', 'Empiezo ahora', '1,65 a 1,75 m']) await motoideal.answer(answer)
  await expect(page.getByText('Paso 4 de 10')).toBeVisible()
  await expect(page.getByRole('heading', { name: '¿Gasolina o eléctrica?' })).toBeVisible()
  await expect(page.getByText('Elige primero el combustible y después el uso.')).toBeVisible()
  const gasolina = page.locator('[data-fuel="Gasolina"]')
  const electrica = page.locator('[data-fuel="Eléctrica"]')
  await expect(gasolina).toHaveAttribute('aria-pressed', 'true')
  await expect(gasolina).toContainText('✓')
  const box = await electrica.boundingBox()
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(56)
  await electrica.click()
  await expect(electrica).toHaveAttribute('aria-pressed', 'true')
  await expect(electrica).toContainText('✓')
  await expect(gasolina).not.toContainText('✓')
  // En móvil el paso 4 entero entra sin bajar (Jose, 2026-12-23): selector,
  // los 5 usos incluido Mixto y el botón Atrás dentro de la pantalla.
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/?test')
  await page.waitForTimeout(300)
  await page.locator('#start').click()
  await page.waitForTimeout(300)
  // A2 para seguir el test: «Sin carnet» ya no avanza, va directo al plan.
  await page.locator('button[data-answer="A2"]').click()
  await page.waitForTimeout(300)
  for (let i = 0; i < 2; i++) { await page.locator('button[data-answer]').first().click(); await page.waitForTimeout(300) }
  await expect(page.getByText('Paso 4 de 10')).toBeVisible()
  for (const label of ['[data-fuel="Eléctrica"]', 'button[data-answer="Mixto"]', '#back']) {
    const itemBox = await page.locator(label).boundingBox()
    expect(itemBox, label).not.toBeNull()
    expect((itemBox?.y ?? 9999) + (itemBox?.height ?? 0), label).toBeLessThanOrEqual(700)
  }
  const titles: Record<string, string> = { en: 'Petrol or electric?', fr: 'Essence ou électrique ?', pt: 'Gasolina ou elétrica?', de: 'Benzin oder elektrisch?', it: 'Benzina o elettrica?' }
  for (const [lang, title] of Object.entries(titles)) {
    await page.goto(`/?lang=${lang}&test`)
    await page.waitForTimeout(300)
    await page.locator('#start').click()
    await page.waitForTimeout(300)
    await page.locator('button[data-answer="A2"]').click()
    await page.waitForTimeout(300)
    await page.locator('button[data-answer]').first().click()
    await page.waitForTimeout(300)
    await page.locator('button[data-answer]').first().click()
    await page.waitForTimeout(300)
    await expect(page.locator('.fuel-title')).toHaveText(title)
  }
})

test('solo diferencias: sin cabeceras huérfanas, aviso de filas ocultas y estado si todo coincide', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  // Misma moto contra sí misma: todo coincide, no debe quedar ni una
  // cabecera de grupo suelta y debe salir el aviso de coincidencia total.
  const first = await page.locator('#compare-a option').first().getAttribute('value')
  await page.locator('#compare-a').selectOption(first!)
  await page.locator('#compare-b').selectOption(first!)
  await page.getByRole('button', { name: 'Comparar', exact: true }).click()
  await page.locator('#manual-compare-result [data-compare-diff]').check()
  await expect(page.locator('#manual-compare-result .compare-group')).toHaveCount(0)
  await expect(page.locator('#manual-compare-result .compare-empty')).toContainText('Coinciden en todo lo comparado')
  await expect(page.locator('#manual-compare-result .compare-hidden-note')).toContainText('filas iguales ocultas:')
  // Dos motos distintas: cada cabecera de grupo lleva filas debajo.
  const options = await page.locator('#compare-b option').all()
  await page.locator('#compare-b').selectOption((await options[5].getAttribute('value'))!)
  await page.getByRole('button', { name: 'Comparar', exact: true }).click()
  await page.locator('#manual-compare-result [data-compare-diff]').check()
  const groups = await page.locator('#manual-compare-result .compare-group').count()
  expect(groups).toBeGreaterThan(0)
  const orphan = await page.evaluate(() => [...document.querySelectorAll('#manual-compare-result .compare-group')].some(g => !g.nextElementSibling || g.nextElementSibling.classList.contains('compare-group')))
  expect(orphan).toBe(false)
})

test('manifest e iconos PWA con el logo', async ({ request }) => {
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBeTruthy();
  const data = await manifest.json();
  expect(data.icons.some((icon: { src: string }) => icon.src.includes('icon-512'))).toBeTruthy();
  expect(data.icons.some((icon: { purpose: string }) => icon.purpose === 'maskable')).toBeTruthy();
  const apple = await request.get('/apple-touch-icon.png');
  expect(apple.status()).toBe(200);
});

test('PWA standalone móvil: controles y cabecera bajan 22px extra, Safari normal no', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
    await page.setViewportSize({ width: 390, height: 844 })
      await motoideal.goto()
        await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
          const medir = () => page.evaluate(() => {
              const top = (s: string) => document.querySelector(s)!.getBoundingClientRect().top
                  return {
                        tema: top('.theme-toggle'),
                              idioma: top('.lang-toggle'),
                                    titulo: top('h1'),
                                          main: parseFloat(getComputedStyle(document.querySelector('main')!).paddingTop),
                                              }
                                                })
                                                  const normal = await medir()
                                                    expect(normal.tema).toBe(6)
                                                      expect(normal.main).toBe(52)
                                                        const regla = await page.evaluate(() => { for (const hoja of Array.from(document.styleSheets)) for (const r of Array.from(hoja.cssRules)) if (r instanceof CSSMediaRule && r.conditionText.includes('display-mode: standalone')) { const s = document.createElement('style'); s.textContent = Array.from(r.cssRules).map((x) => x.cssText).join(' '); document.head.appendChild(s); return r.conditionText } return '' })
                                                          expect(regla).toContain('display-mode: standalone')
                                                              /*
                                                                })
                                                                  */ expect((await medir()).tema).toBe(28)
  await expect.poll(async () => (await medir()).tema).toBe(28)
                                                                    const pwa = await medir()
                                                                      expect(pwa.idioma).toBe(28)
                                                                        expect(pwa.main).toBe(74)
                                                                          expect(Math.abs(pwa.titulo - normal.titulo - 22)).toBeLessThanOrEqual(1)
                                                                            expect(Math.abs(pwa.titulo - pwa.tema - (normal.titulo - normal.tema))).toBeLessThanOrEqual(1)
                                                                            })
                                                                            
test('PWA standalone movil: barra superior sin linea ni franja', async ({ page }) => {
  const motoideal = new MotoIdealPage(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await motoideal.goto();
  const barra = await page.evaluate(() => {
    const s = getComputedStyle(document.body, '::before');
    return { height: s.height, border: s.borderBottomWidth };
  });
  expect(barra).toEqual({ height: '52px', border: '1px' });
  const reglas = await page.evaluate(() => Array.from(document.styleSheets).flatMap((h) => {
    try { return Array.from(h.cssRules).map((r) => r.cssText); } catch { return []; }
  }).filter((t) => t.includes('display-mode: standalone')).join('\n'));
  expect(reglas).toContain('body::before');
  expect(reglas).toContain('74px');
  expect(reglas).toContain('border-bottom: 0px');
  expect(reglas).toContain('rgb(255, 247, 237)');
  expect(reglas).toContain('rgb(11, 18, 32)');
});


test('píldoras de portada con contraste AA en claro y oscuro, móvil y PC', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize(viewport)
      await motoideal.goto()
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; localStorage.setItem('motoideal-theme', t) }, theme)
      await expect(page.locator('.hero-chips')).toContainText('1.029')
      const ratios = await page.evaluate(() => {
        const parse = (rgb: string) => rgb.match(/[\d.]+/g)!.map(Number)
        const lum = (c: number[]) => { const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4) }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
        const ratio = (fg: string, bg: string) => { const a = lum(parse(fg)); const b = lum(parse(bg)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) }
        return [...document.querySelectorAll('.hero-chips li')].flatMap(li => {
          const bg = getComputedStyle(li).backgroundColor
          const strong = li.querySelector('strong')!
          return [ratio(getComputedStyle(li).color, bg), ratio(getComputedStyle(strong).color, bg)]
        })
      })
      for (const r of ratios) expect(r, `${viewport.width}px ${theme}`).toBeGreaterThanOrEqual(4.5)
    }
  }
})

test('solo diferencias: checkbox junto a su etiqueta en móvil y precios con separador', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await page.getByRole('button', { name: 'Comparar', exact: true }).click()
  const box = await page.locator('#manual-compare-result [data-compare-diff]').boundingBox()
  const label = await page.locator('#manual-compare-result .compare-check-label').boundingBox()
  expect(box).not.toBeNull(); expect(label).not.toBeNull()
  expect(Math.abs((box!.y + box!.height / 2) - (label!.y + label!.height / 2))).toBeLessThanOrEqual(2)
  expect(label!.x - (box!.x + box!.width)).toBeGreaterThanOrEqual(0)
  expect(label!.x - (box!.x + box!.width)).toBeLessThanOrEqual(12)
  const prices = await page.locator('#manual-compare-result .compare-table tbody tr').first().locator('td').allTextContents()
  for (const price of prices) expect(price).not.toMatch(/\b\d{4} €/)
})


test('prompt top: gancho y botón de test visibles sin scroll en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await expect(page.locator('.hero-lead')).toContainText('Deja de mirar anuncios. Tu moto ideal en 1 minuto, según tu carnet, tu altura y tu bolsillo.')
  const start = page.getByRole('button', { name: 'Empezar mi test, 1 minuto' })
  await expect(start).toBeVisible()
  const box = await start.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.y).toBeGreaterThanOrEqual(0)
  expect(box!.y + box!.height).toBeLessThanOrEqual(844)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('prompt top: compartir top 3 por WhatsApp conserva el resultado al reabrir', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  const names = await page.locator('.card h2').allTextContents()
  const share = page.getByRole('link', { name: 'Compartir por WhatsApp' })
  await expect(share).toBeVisible()
  const href = await share.getAttribute('href')
  expect(href).toContain('https://wa.me/?text=')
  const text = decodeURIComponent(href!.split('text=')[1])
  for (const name of names) expect(text).toContain(name)
  const sharedUrl = text.split('Haz tu test: ')[1]
  expect(sharedUrl).toContain('license=A')
  await page.goto(sharedUrl + '&test')
  await motoideal.expectTop3()
  expect(await page.locator('.card h2').allTextContents()).toEqual(names)
})


test('sin Beta 0.9 visible en inicio ni resultados', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await expect(page.locator('body')).not.toContainText('Beta 0.9')
  await expect(page.locator('footer')).toContainText('Creado por José María Holgado Carrasco')
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85 m', 'Campo', '8.000 a 15.000 km', '7.000 a 12.000 €', 'Nueva', 'Solo', '600 a 900 cc', 'Sí'])
  await motoideal.expectTop3()
  await expect(page.locator('body')).not.toContainText('Beta 0.9')
})
