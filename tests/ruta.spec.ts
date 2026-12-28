import { expect, test, type Page } from '@playwright/test'

// Tu plan hasta tu moto, opción C: aviso en la pregunta del carnet, portada limpia.
// Cada caso cubre una regla de carnet que Jose debe poder defender:
// B con más de 3 años, limitable con A2 y escalera A2 -> A.

async function abrirRuta(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar mi test/ }).click()
  await page.getByRole('button', { name: 'Hacer mi plan' }).click()
  await expect(page.getByRole('heading', { name: 'Tu plan hasta tu moto ideal' })).toBeVisible()
}

async function verRuta(page: Page) {
  await page.getByRole('button', { name: 'Hacer mi plan' }).click()
  await expect(page.locator('.ruta-result')).toBeVisible()
}

test('el aviso del plan vive en la pregunta del carnet y la portada queda limpia', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Empezar mi test/ })).toBeVisible()
  await expect(page.getByText('¿Ya tienes una moto en mente?')).toHaveCount(0)
  await abrirRuta(page)
  await page.getByRole('button', { name: 'Volver a la página principal' }).click()
  await page.getByRole('button', { name: /Empezar mi test/ }).click()
  await expect(page.getByText('Paso 1 de 10')).toBeVisible()
})

test('con B de más de 3 años, la X-ADV pasa por 125 hoy y A2 limitada', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Honda X-ADV 750')
  await page.locator('#ruta-edad').fill('30')
  await page.locator('#ruta-carnet').selectOption('B')
  await page.locator('#ruta-anos').fill('5')
  await page.locator('#ruta-provincia').selectOption('Málaga')
  await verRuta(page)

  const resultado = page.locator('.ruta-result')
  await expect(resultado).toContainText('Hoy ya puedes llevar una 125')
  await expect(resultado).toContainText('Sácate el carnet A2')
  await expect(resultado).toContainText('limitada a 47 CV')
  await expect(resultado).toContainText('Coste orientativo del plan en Málaga')
  await expect(resultado).toContainText('Siguiente paso')
})

test('sin carnet y 19 años, la MT-07 va A2 limitada y luego A', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Yamaha MT-07')
  await page.locator('#ruta-edad').fill('19')
  // La opción se lee «Sin carnet», no un «Ninguno» que haya que adivinar.
  await expect(page.locator('#ruta-carnet option[value="ninguno"]')).toHaveText('Sin carnet (empiezo de cero)')
  await expect(page.locator('#ruta-carnet')).toHaveValue('ninguno')
  await expect(page.locator('#ruta-anos-b')).toBeHidden()
  await verRuta(page)

  const resultado = page.locator('.ruta-result')
  await expect(resultado).toContainText('Necesitas el carnet A')
  await expect(resultado).toContainText('Sácate el carnet A2')
  await expect(resultado).toContainText('Sácate el carnet A')
  await expect(resultado).toContainText('Moto puente')
})

test('con A2, la TMAX 560 ya se puede llevar sin limitar', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Yamaha TMAX 560')
  await page.locator('#ruta-edad').fill('25')
  await page.locator('#ruta-carnet').selectOption('A2')
  await verRuta(page)

  await expect(page.locator('.ruta-result')).toContainText('Hoy ya puedes llevarla')
})

test('la provincia es opcional y los costes salen en rangos', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Honda X-ADV 750')
  await page.locator('#ruta-edad').fill('30')
  await page.locator('#ruta-carnet').selectOption('B')
  await page.locator('#ruta-anos').fill('1')
  await verRuta(page)

  const resultado = page.locator('.ruta-result')
  // Con solo 1 año de B todavía no puede llevar una 125.
  await expect(resultado).not.toContainText('Hoy ya puedes llevar una 125')
  await expect(resultado).toContainText('500–900 € orientativo')
  await expect(page.locator('.ruta')).toContainText('sin precio cerrado')
})

test('un modelo fuera del catálogo avisa y no calcula nada', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Moto Inventada 9000')
  await page.locator('#ruta-edad').fill('30')
  await page.getByRole('button', { name: 'Hacer mi plan' }).click()

  await expect(page.locator('.ruta-error')).toBeVisible()
  await expect(page.locator('.ruta-result')).toHaveCount(0)
})

test('el aviso se entiende y se lee en móvil claro y oscuro', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar mi test/ }).click()
  await expect(page.getByRole('button', { name: /Sin carnet/ })).toBeVisible()
  await expect(page.locator('button[data-answer="B"]')).toBeVisible()

  for (const tema of ['light', 'dark']) {
    await page.evaluate((valor) => { document.documentElement.dataset.theme = valor }, tema)
    const aviso = page.locator('.ruta-aviso')
    await expect(aviso).toBeVisible()
    await expect(aviso).toContainText('¿Ya tienes una moto en mente?')
    await expect(aviso).toContainText('Tu plan para llegar a ella')
    await expect(aviso.getByRole('button', { name: 'Hacer mi plan' })).toBeVisible()
    const contraste = await aviso.evaluate((el) => {
      const rgb = (valor: string) => valor.match(/[\d.]+/g)!.map(Number)
      const luminancia = ([r, g, b]: number[]) => {
        const canal = (c: number) => {
          const v = c / 255
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)
      }
      const texto = luminancia(rgb(getComputedStyle(el.querySelector('p')!).color))
      const fondo = luminancia(rgb(getComputedStyle(el).backgroundColor))
      return (Math.max(texto, fondo) + 0.05) / (Math.min(texto, fondo) + 0.05)
    })
    expect(contraste, `contraste en modo ${tema}`).toBeGreaterThanOrEqual(4.5)
  }
})

test('el buscador tolera espacios y guiones y sugiere similares clicables', async ({ page }) => {
  await abrirRuta(page)

  // "t max" con espacio encuentra la TMAX y sugiere la escala Yamaha
  // entera, de menor a mayor cilindrada y con el carnet de cada una.
  await page.locator('#ruta-moto').fill('t max')
  await expect(page.locator('.ruta-sugerencias-titulo')).toContainText('Escala de menor a mayor cilindrada')
  await expect(page.locator('.ruta-sugerencia')).toHaveText([
    'Yamaha NMAX 125 (125 cc, carnet A1)',
    'Yamaha XMAX 125 (125 cc, carnet A1)',
    'Yamaha XMAX 300 (292 cc, carnet A2)',
    'Yamaha TMAX 560 (562 cc, carnet A2)',
  ])

  // Pulsar una sugerencia la deja elegida en el buscador.
  await page.getByRole('button', { name: 'Yamaha XMAX 300' }).click()
  await expect(page.locator('#ruta-moto')).toHaveValue('Yamaha XMAX 300')

  // "x adv" sin guion encuentra la X-ADV y sugiere la escala Honda
  // entera: 125 para empezar, 350 en medio y 750 como meta.
  await page.locator('#ruta-moto').fill('x adv')
  await expect(page.locator('.ruta-sugerencia')).toHaveText([
    'Honda Forza 125 (125 cc, carnet A1)',
    'Honda PCX 125 (125 cc, carnet A1)',
    'Honda SH125i (125 cc, carnet A1)',
    'Honda ADV 350 (330 cc, carnet A2)',
    'Honda Forza 350 (330 cc, carnet A2)',
    'Honda SH350i (330 cc, carnet A2)',
    'Honda Forza 750 (745 cc, carnet A)',
    'Honda X-ADV 750 (745 cc, carnet A)',
  ])
})

test('una búsqueda corta que solo encaja con un modelo calcula igual', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('xadv750')
  await page.locator('#ruta-edad').fill('30')
  await page.locator('#ruta-carnet').selectOption('B')
  await page.locator('#ruta-anos').fill('5')
  await verRuta(page)
  await expect(page.locator('.ruta-result')).toContainText('Tu plan hasta la Honda X-ADV 750')
})

test('portada móvil: botones y cifras sin bajar', async ({ page }) => {
  // Alto tipo Safari en iPhone, con sus barras: todo debe caber sin scroll.
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/')

  for (const boton of [/Empezar mi test/]) {
    const caja = await page.getByRole('button', { name: boton }).boundingBox()
    expect(caja).not.toBeNull()
    expect(caja!.y + caja!.height).toBeLessThanOrEqual(700)
  }
  const chips = page.locator('.hero-chips')
  await expect(chips).toContainText('1.029')
  await expect(chips).toContainText('61 marcas')
  const cajaChips = await chips.boundingBox()
  expect(cajaChips!.y + cajaChips!.height).toBeLessThanOrEqual(700)
  // La foto de portada carga en relativo, sin depender del dominio.
  const fondoFoto = await page.locator('.hero').evaluate((el) => getComputedStyle(el, '::after').backgroundImage)
  expect(fondoFoto).toContain('hero.webp')
  expect(fondoFoto).not.toContain('motoideal.es')
})

test('sin carnet no sigue el test normal: directo a su plan', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar mi test/ }).click()
  await page.getByRole('button', { name: /Sin carnet/ }).click()

  // Nada de paso 2 ni de recomendar una 125 a quien aún no puede
  // llevarla: aterriza en el plan con «Sin carnet» ya elegido.
  await expect(page.getByRole('heading', { name: 'Tu plan hasta tu moto ideal' })).toBeVisible()
  await expect(page.getByText('Paso 2 de 10')).toHaveCount(0)
  await expect(page.locator('#ruta-carnet')).toHaveValue('ninguno')
})

test('pantalla del carnet en móvil: todo sin bajar, claro y oscuro', async ({ page }) => {
  // Alto útil tipo Safari en iPhone con sus barras, como en la captura
  // de Jose: las 5 opciones y el aviso entero dentro de pantalla.
  await page.setViewportSize({ width: 390, height: 650 })
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar mi test/ }).click()
  await expect(page.getByText('Paso 1 de 10')).toBeVisible()

  for (const tema of ['light', 'dark']) {
    await page.evaluate((valor) => { document.documentElement.dataset.theme = valor }, tema)
    for (const selector of ['button[data-answer="Sin carnet"]', 'button[data-answer="A"]', '.ruta-aviso', '#ruta-aviso-btn']) {
      const caja = await page.locator(selector).boundingBox()
      expect(caja, `${selector} en modo ${tema}`).not.toBeNull()
      expect(caja!.y, `${selector} en modo ${tema}`).toBeGreaterThanOrEqual(0)
      expect(caja!.y + caja!.height, `${selector} en modo ${tema}`).toBeLessThanOrEqual(650)
    }
    const sinScroll = await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)
    expect(sinScroll, `sin scroll en modo ${tema}`).toBe(true)
  }
})

test('la TRK 902 Explorer, escrita con E, sugiere y resuelve la Xplorer', async ({ page }) => {
  await abrirRuta(page)

  // En el catálogo es «Xplorer», pero se busca «Explorer»: debe salir
  // en sugerencias y poder pulsarse.
  await page.locator('#ruta-moto').fill('Benelli TRK 902 Explorer')
  await expect(page.getByRole('button', { name: 'Benelli TRK 902 Xplorer' })).toBeVisible()

  // Otro orden de palabras también la encuentra.
  await page.locator('#ruta-moto').fill('902 TRK Benelli')
  await expect(page.getByRole('button', { name: 'Benelli TRK 902 Xplorer' })).toBeVisible()
  await page.locator('#ruta-moto').fill('Benelli TRK 902 Explorer')

  // Y al enviar sin pulsar, también resuelve a ese modelo y calcula.
  await page.locator('#ruta-edad').fill('30')
  await verRuta(page)
  await expect(page.locator('.ruta-result')).toContainText('Tu plan hasta la Benelli TRK 902 Xplorer')
})
