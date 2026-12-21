export type AppEnvironment = 'production' | 'test'

const PRODUCTION_HOSTS = new Set(['motoideal.es', 'www.motoideal.es'])
const EXCLUSION_KEY = 'motoideal-analytics-excluded'

function explicitEnvironment(params: URLSearchParams): AppEnvironment | null {
  const env = params.get('env')?.toLowerCase()
  if (env === 'test' || env === 'qa' || env === 'staging') return 'test'
  if (env === 'production' || env === 'prod') return 'production'

  const test = params.get('test')?.toLowerCase()
  if (test === '1' || test === 'true') return 'test'
  if (test === '0' || test === 'false') return 'production'

  const qa = params.get('qa')?.toLowerCase()
  if (qa === '1' || qa === 'true') return 'test'
  if (qa === '0' || qa === 'false') return 'production'

  return null
}

function detectEnvironment(): AppEnvironment {
  const params = new URLSearchParams(window.location.search)
  const explicit = explicitEnvironment(params)

  // Activación/desactivación determinista por navegador:
  // ?env=test deja este navegador excluido; ?env=production lo reactiva.
  if (explicit === 'test') window.localStorage.setItem(EXCLUSION_KEY, '1')
  if (explicit === 'production') window.localStorage.removeItem(EXCLUSION_KEY)

  const buildEnvironment = String(import.meta.env.VITE_MOTOIDEAL_ENV ?? '').toLowerCase()
  if (buildEnvironment === 'test' || import.meta.env.MODE === 'test') return 'test'

  // Automatización (Playwright/CI y navegadores headless): nunca producción.
  if (navigator.webdriver || /HeadlessChrome|Playwright/i.test(navigator.userAgent)) return 'test'

  // Lista blanca cerrada: solo el dominio real puede escribir datos reales.
  // Local, preview, GitHub Pages y cualquier otro host son pruebas.
  if (!PRODUCTION_HOSTS.has(window.location.hostname.toLowerCase())) return 'test'

  if (window.localStorage.getItem(EXCLUSION_KEY) === '1') return 'test'
  return 'production'
}

export const appEnvironment: AppEnvironment = detectEnvironment()
export const isTestEnvironment = appEnvironment === 'test'
export const analyticsEnabled = appEnvironment === 'production'

export function initEnvironmentBadge(): void {
  document.documentElement.dataset.environment = appEnvironment
  if (!isTestEnvironment || document.querySelector('.environment-badge')) return

  const badge = document.createElement('div')
  badge.className = 'environment-badge'
  badge.setAttribute('role', 'status')
  badge.textContent = 'Entorno de pruebas · los datos no cuentan'
  document.body.appendChild(badge)
}
