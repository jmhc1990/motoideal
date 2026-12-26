import { Page, expect } from '@playwright/test'

export class MotoIdealPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/?test')
  }

  async start() {
    await this.page.getByRole('button', { name: 'Empezar mi test, 1 minuto' }).click()
  }

  async answer(option: string) {
    if (['Gasolina', 'Eléctrica', 'Me da igual combustible'].includes(option)) {
      await this.page.locator(`button[data-fuel="${option === 'Me da igual combustible' ? 'Me da igual' : option}"]`).click()
      return
    }
    if (option.includes('€')) {
      const nums = option.replace(/\./g, '').match(/\d+/g)?.map(Number) ?? []
      const min = option.startsWith('Hasta') ? 500 : nums[0] ?? 500
      const max = option.startsWith('Más') ? 40000 : nums[nums.length - 1] ?? 40000
      await this.page.locator('#budget-min').fill(String(min))
      await this.page.locator('#budget-max').fill(String(max))
      await this.page.getByRole('button', { name: 'Seguir' }).click()
      return
    }
    await this.page.locator(`button[data-answer="${option}"]`).click()
    await this.page.waitForTimeout(300)
  }

  async completeTest(answers: string[]) {
    await this.goto()
    await this.start()
    for (const option of answers) {
      await this.answer(option)
    }
  }

  async expectHome() {
    await expect(this.page.getByRole('heading', { name: '¿Qué moto se adapta a ti?' })).toBeVisible()
    await expect(this.page.getByText(/Tu moto ideal en 1 minuto/)).toBeVisible()
    await expect(this.page.locator('.hero-chips')).toContainText('1.029')
    await expect(this.page.locator('.hero-chips')).toContainText('61')
  }

  async expectTop3() {
    await expect(this.page.getByRole('heading', { name: /Tu top 3/ })).toBeVisible()
    await expect(this.page.locator('.card')).toHaveCount(3)
  }

  async prices(): Promise<number[]> {
    const texts = await this.page.locator('.card .price').allTextContents()
    return texts.map(t => Number(t.replace(/[^\d]/g, '')))
  }

  async powers(): Promise<number[]> {
    const texts = await this.page.locator('.card').allTextContents()
    return texts.map(t => Number(t.match(/(\d+) CV/)?.[1]))
  }

  async acceptSecondHand() {
    await expect(this.page.getByRole('button', { name: 'Sí, segunda mano' })).toBeVisible()
    await this.page.getByRole('button', { name: 'Sí, segunda mano' }).click()
    await expect(this.page.getByRole('heading', { name: /segunda mano/ })).toBeVisible()
  }

  async expectDealerLinks() { const links = this.page.getByRole('link', { name: /Buscar concesionario oficial/ }); await expect(links).toHaveCount(3); for (const href of await links.evaluateAll(els => els.map(el => el.getAttribute('href') ?? ''))) { expect(href).toContain('https://www.google.com/search?q='); expect(decodeURIComponent(href)).toContain('concesionario oficial') } await expect(this.page.getByRole('link', { name: 'Wallapop' })).toHaveCount(0); await expect(this.page.getByRole('link', { name: 'Coches.net' })).toHaveCount(0); await expect(this.page.getByRole('link', { name: 'Milanuncios' })).toHaveCount(0) } async expectUsedLinks() {
    await expect(this.page.getByRole('link', { name: 'Wallapop' })).toHaveCount(3)
    await expect(this.page.getByRole('link', { name: 'Coches.net' })).toHaveCount(3)
    await expect(this.page.getByRole('link', { name: 'Milanuncios' })).toHaveCount(3)
  }
}
