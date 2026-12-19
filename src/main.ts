import './style.css'
import { bikes, DATA_UPDATED, type Bike } from './bikes'
import { saveAnonymous } from './firebase'

type Answers = Record<string, string>
const questions = [
  { id: 'license', title: '¿Qué carnet tienes?', options: ['B', 'A1', 'A2', 'A'] },
  { id: 'experience', title: '¿Cuánta experiencia tienes?', options: ['Empiezo ahora', '1 a 3 años', 'Más de 3 años'] },
  { id: 'height', title: '¿Cuánto mides?', options: ['Menos de 1,65', '1,65 a 1,75', '1,75 a 1,85', 'Más de 1,85'] },
  { id: 'use', title: '¿Qué uso le vas a dar?', options: ['Ciudad', 'Viajes', 'Campo', 'Carretera', 'Mixto'] },
  { id: 'km', title: '¿Cuántos kilómetros al año?', options: ['Menos de 3.000', '3.000 a 8.000', '8.000 a 15.000', 'Más de 15.000'] },
  { id: 'budget', title: '¿Presupuesto?', options: [] },
  { id: 'condition', title: '¿Nueva o de segunda mano?', options: ['Nueva', 'Segunda mano', 'Me da igual'] },
  { id: 'passenger', title: '¿Irás con acompañante?', options: ['Solo', 'Con acompañante'] },
  { id: 'cc', title: '¿Qué cilindrada prefieres?', options: ['125', '300 a 500', '600 a 900', 'Más de 900', 'Me da igual'] },
  { id: 'luggage', title: '¿Necesitas maletas o baúl?', options: ['Sí', 'No'] },
]
const answers: Answers = {}
let step = 0
let brandFilter = 'Todas'
const app = document.querySelector<HTMLDivElement>('#app')!
const favorites = new Set<string>(JSON.parse(localStorage.getItem('motoideal-favorites') ?? '[]'))
let budgetMin = 500
let budgetMax = 40000
const kmYear: Record<string, number> = { 'Menos de 3.000': 2000, '3.000 a 8.000': 5500, '8.000 a 15.000': 11000, 'Más de 15.000': 18000 }
const maxSeat: Record<string, number> = { 'Menos de 1,65': 80, '1,65 a 1,75': 84, '1,75 a 1,85': 88, 'Más de 1,85': 100 }

function monthlyCost(b: Bike): number {
  const consumption = b.cc <= 125 ? 2.2 : b.cc <= 400 ? 3.4 : b.cc <= 700 ? 4.3 : 5.2
  const fuel = (kmYear[answers.km] / 100) * consumption * 1.65
  const insurance = 180 + b.power * 3.2
  return Math.round((fuel + b.maintenanceYear + insurance) / 12)
}
function reasons(b: Bike): string[] {
  const list: string[] = []
  if (b.seatCm <= maxSeat[answers.height]) list.push(`Asiento de ${b.seatCm} cm, llegas bien al suelo`)
  if (answers.experience === 'Empiezo ahora' && b.power <= 47) list.push('Potencia manejable para empezar')
  if (answers.experience === 'Más de 3 años' && b.power >= 70) list.push('Potencia de sobra para tu experiencia')
  if (b.limitableA2 && answers.license === 'A2') list.push('Limitable para tu A2 y deslimitable después')
  list.push(`Pensada para ${answers.use.toLowerCase()}: ${b.type.toLowerCase()}`)
  return list.slice(0, 3)
}
function warnings(b: Bike): string[] {
  const list: string[] = []
  if (b.seatCm > maxSeat[answers.height]) list.push(`Asiento alto para ti (${b.seatCm} cm), pruébala antes`)
  if (answers.experience === 'Empiezo ahora' && b.power > 47) list.push('Mucha potencia para empezar, respeto al gas')
  if (b.weightKg > 220) list.push(`Pesada en parado (${b.weightKg} kg)`)
  return list
}
function showQuestion() {
  const q = questions[step]
  app.innerHTML = `<main>
    <p class="progress">Paso ${step + 1} de ${questions.length}</p>
    <div class="bar" role="progressbar" aria-valuenow="${step + 1}" aria-valuemax="${questions.length}"><span style="width:${((step + 1) / questions.length) * 100}%"></span></div>
    <h1>${q.title}</h1>
    ${q.id === 'budget' ? `<div class="budget-slider">
      <p class="budget-value">Desde <strong id="budget-min-label">${budgetMin.toLocaleString('es-ES')} €</strong> hasta <strong id="budget-max-label">${budgetMax >= 40000 ? 'sin límite' : budgetMax.toLocaleString('es-ES') + ' €'}</strong></p>
      <label>Desde <input id="budget-min" type="range" min="500" max="40000" step="500" value="${budgetMin}" aria-label="Presupuesto mínimo"></label>
      <label>Hasta <input id="budget-max" type="range" min="1000" max="40000" step="500" value="${budgetMax}" aria-label="Presupuesto máximo"></label>
      <div class="budget-manual">
        <label>Desde € <input id="budget-min-num" type="number" min="500" max="40000" step="100" value="${budgetMin}"></label>
        <label>Hasta € <input id="budget-max-num" type="number" min="1000" max="40000" step="100" value="${budgetMax}"></label>
      </div>
      <button id="budget-next" class="primary">Seguir</button>
    </div>` : `<div class="options">${q.options.map(o => `<button data-answer="${o}">${o}</button>`).join('')}</div>`}
    ${step > 0 ? '<button id="back" class="back">← Atrás</button>' : '' }
  </main>`
  document.querySelector('#back')?.addEventListener('click', () => { step--; showQuestion() })
  const minInput = document.querySelector<HTMLInputElement>('#budget-min')
  const maxInput = document.querySelector<HTMLInputElement>('#budget-max')
  const syncBudget = () => {
    if (!minInput || !maxInput) return
    budgetMin = Math.min(Number(minInput.value), Number(maxInput.value) - 500)
    budgetMax = Math.max(Number(maxInput.value), budgetMin + 500)
    document.querySelector('#budget-min-label')!.textContent = budgetMin.toLocaleString('es-ES') + ' €'
    document.querySelector('#budget-max-label')!.textContent = budgetMax >= 40000 ? 'sin límite' : budgetMax.toLocaleString('es-ES') + ' €'
    const minNum = document.querySelector<HTMLInputElement>('#budget-min-num')
    const maxNum = document.querySelector<HTMLInputElement>('#budget-max-num')
    if (minNum && document.activeElement !== minNum) minNum.value = String(budgetMin)
    if (maxNum && document.activeElement !== maxNum) maxNum.value = String(budgetMax)
  }
  minInput?.addEventListener('input', syncBudget)
  maxInput?.addEventListener('input', syncBudget)
  const minNum = document.querySelector<HTMLInputElement>('#budget-min-num')
  const maxNum = document.querySelector<HTMLInputElement>('#budget-max-num')
  minNum?.addEventListener('input', () => { if (minInput) { minInput.value = minNum.value || '500'; syncBudget() } })
  maxNum?.addEventListener('input', () => { if (maxInput) { maxInput.value = maxNum.value || '40000'; syncBudget() } })
  document.querySelector('#budget-next')?.addEventListener('click', () => { answers.budget = `${budgetMin}-${budgetMax}`; step++; step < questions.length ? showQuestion() : showResult() })
  app.querySelectorAll<HTMLButtonElement>('button[data-answer]').forEach(btn => btn.addEventListener('click', () => {
    btn.blur()
    answers[q.id] = btn.dataset.answer!
    step++
    step < questions.length ? showQuestion() : showResult()
  }))
}
function dealerLink(name: string) { const brand = name.split(' ')[0]; const q = encodeURIComponent(`concesionario oficial ${brand} España`); return `<div class="links"><a href="https://www.google.com/search?q=${q}" target="_blank" rel="noreferrer">Concesionario oficial ${brand}</a></div>` }
function usedLinks(name: string) {
  const q = encodeURIComponent(name)
  return `<div class="links">
    <a target="_blank" rel="noopener" href="https://es.wallapop.com/app/search?keywords=${q}">Wallapop</a>
    <a target="_blank" rel="noopener" href="https://motos.coches.net/segunda-mano/?q=${q}">Coches.net</a>
    <a target="_blank" rel="noopener" href="https://www.milanuncios.com/motos-de-segunda-mano/?q=${q}">Milanuncios</a>
  </div>`
}
// Bonus de popularidad: modelos entre los más vendidos en España (orientativo, revisar cada año con datos ANESDOR)
const popularBonus: Record<string, number> = {
  'Honda PCX 125': 8, 'Honda SH125i': 8, 'Yamaha NMAX 125': 7, 'Honda Forza 125': 7,
  'Yamaha XMAX 300': 7, 'Honda ADV 350': 6, 'Honda Forza 350': 6, 'Yamaha TMAX 560': 6,
  'Honda X-ADV 750': 7, 'Yamaha MT-07': 8, 'Kawasaki Z650': 7, 'Honda NC750X': 6,
  'Yamaha Ténéré 700': 7, 'BMW R 1300 GS': 7, 'Honda CRF1100L Africa Twin': 6,
  'Royal Enfield Himalayan 450': 5, 'Kawasaki Versys 650': 5, 'Yamaha Tracer 7': 5,
}
function scored(secondHand: boolean) {
  const priceOf = (b: Bike) => secondHand ? Math.round(b.price * 0.65) : b.price
  const families: Record<string, string[]> = { Ciudad: ['Scooter', 'Deportiva'], Viajes: ['Trail', 'Custom'], Campo: ['Trail'], Carretera: ['Trail', 'Deportiva', 'Custom'], Mixto: ['Scooter', 'Deportiva', 'Trail', 'Custom'] }
  const useKey: Record<string, 'ciudad' | 'viaje' | 'campo'> = { Ciudad: 'ciudad', Viajes: 'viaje', Campo: 'campo', Carretera: 'viaje', Mixto: 'viaje' }
  return bikes
    .filter(b => families[answers.use].includes(b.family))
    .filter(b => brandFilter === 'Todas' || b.name.startsWith(brandFilter))
    .filter(b => {
      if (answers.license === 'B' || answers.license === 'A1') return b.power <= 15
      if (answers.license === 'A2') return b.power <= 47 || b.limitableA2
      return true
    })
    .filter(b => priceOf(b) >= budgetMin && (budgetMax >= 40000 || priceOf(b) <= budgetMax))
    .map(b => {
      let score = (answers.use === 'Mixto' ? (b.use.ciudad + b.use.viaje + b.use.campo) / 3 : b.use[useKey[answers.use]]) * 6
      if (answers.experience === 'Empiezo ahora') score += b.power <= 35 ? 25 : b.power <= 47 ? 10 : -25
      if (answers.experience === '1 a 3 años') score += b.power <= 75 ? 20 : 5
      if (answers.experience === 'Más de 3 años') score += b.power >= 70 ? 20 : 10
      score += b.seatCm <= maxSeat[answers.height] ? 15 : -20
      if (answers.passenger === 'Con acompañante') score += ['Trail', 'Custom'].includes(b.family) ? 12 : -8
      if (answers.cc === '125') score += b.cc <= 125 ? 15 : -10
      if (answers.cc === '300 a 500') score += b.cc >= 250 && b.cc <= 550 ? 15 : -10
      if (answers.cc === '600 a 900') score += b.cc >= 550 && b.cc <= 950 ? 15 : -10
      if (answers.cc === 'Más de 900') score += b.cc > 900 ? 15 : -10
      score += popularBonus[b.name] ?? 0
      if (answers.luggage === 'Sí') score += ['Trail', 'Custom', 'Scooter'].includes(b.family) ? 8 : -6
      return { bike: b, price: priceOf(b), score: Math.min(98, Math.max(0, Math.round(score))) }
    })
    .sort((a, b) => b.score - a.score)
}

function financeMonthly(price: number): number {
  const r = 0.079 / 12, n = 48
  return Math.round((price * r) / (1 - Math.pow(1 + r, -n)))
}
function insuranceYear(b: Bike): number { return Math.round(180 + b.power * 3.2) }
function card(b: Bike, i: number, score: number, price: number, secondHand: boolean) {
  const initials = b.name.split(' ').slice(0, 2).map(w => w[0]).join('')
  const fav = favorites.has(b.name)
  return `<article class="card">
    <div class="photo" data-model="${b.name}"><span>${initials}</span></div>
    <div class="rank">${i + 1}</div>
    <h2>${b.name}</h2>
    ${score ? `<div class="score">${score}% de encaje</div>` : ''}
    <div class="price">${price.toLocaleString('es-ES')} €${secondHand ? ' aprox.' : ''}</div>
    <div class="monthly">${monthlyCost(b)} €/mes de uso estimado</div>
    <ul>
      <li>${b.power} CV · ${b.cc} cc</li>
      <li>Asiento ${b.seatCm} cm · ${b.weightKg} kg</li>
    </ul>
    <details class="more-info"><summary>Costes y detalles</summary><ul>
      <li>Mantenimiento ${b.maintenanceYear} €/año</li>
      ${b.limitableA2 ? '<li>Limitable para A2</li>' : ''}
      <li>Financiación orientativa: desde ${financeMonthly(price)} €/mes a 48 meses</li>
      <li>Seguro estimado: ${insuranceYear(b)} €/año</li>
      <li>Revisión cada ${b.cc <= 400 ? '6.000' : '10.000'} km aprox.</li>
      ${b.limitableA2 && answers.license === 'A2' ? '<li>Limitación A2: unos 250 € aprox.</li>' : ''}
      <li>Equipamiento inicial: unos 450 € (casco, guantes, chaqueta)</li>
    </ul></details>
    <div class="reasons">${reasons(b).map(r => `<p>✓ ${r}</p>`).join('')}</div>
    ${warnings(b).map(w => `<p class="warning">⚠ ${w}</p>`).join('')}
    <button class="fav" data-fav="${b.name}" aria-pressed="${fav}">${fav ? '★ Favorita' : '☆ Guardar favorita'}</button>
    <button class="fav" data-vote="${b.name}">¿Te encaja? Votar</button>
    ${secondHand ? usedLinks(b.name) : dealerLink(b.name)}
  </article>`
}
function compareTable(top: ReturnType<typeof scored>) {
  const best = {
    score: Math.max(...top.map(x => x.score)),
    price: Math.min(...top.map(x => x.price)),
    monthly: Math.min(...top.map(x => monthlyCost(x.bike))),
  }
  const cell = (value: string, isBest: boolean) => `<td class="${isBest ? 'best' : ''}">${value}${isBest ? ' <span class="badge">mejor</span>' : ''}</td>`
  const row = (label: string, fn: (x: (typeof top)[number]) => string) => `<tr><th>${label}</th>${top.map(x => `<td>${fn(x)}</td>`).join('')}</tr>`
  return `<section class="compare" aria-label="Comparativa"><h2>Comparativa</h2><div class="table-wrap"><table>
    <tr><th></th>${top.map((x, i) => `<td><span class="rank-chip">${i + 1}</span> <strong>${x.bike.name}</strong></td>`).join('')}</tr>
    <tr><th>Encaje</th>${top.map(x => cell(`<span class="fitbar"><span style="width:${x.score}%"></span></span> ${x.score}%`, x.score === best.score)).join('')}</tr>
    <tr><th>Precio</th>${top.map(x => cell(`${x.price.toLocaleString('es-ES')} €`, x.price === best.price)).join('')}</tr>
    <tr><th>Coste mensual</th>${top.map(x => cell(`${monthlyCost(x.bike)} €/mes`, monthlyCost(x.bike) === best.monthly)).join('')}</tr>
    ${row('Potencia', x => `${x.bike.power} CV`)}
    ${row('Asiento', x => `${x.bike.seatCm} cm`)}
    ${row('Peso', x => `${x.bike.weightKg} kg`)}
    ${row('Mantenimiento', x => `${x.bike.maintenanceYear} €/año`)}
  </table></div></section>`
}
async function loadPhotos() {
  const slots = app.querySelectorAll<HTMLElement>('.photo[data-model]')
  for (const slot of slots) {
    const model = slot.dataset.model!
    try {
      // 1) Título exacto en Wikipedia: la foto es de ese modelo seguro.
      const exact = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(model)}&prop=pageimages&format=json&pithumbsize=640&origin=*`
      let data = await (await fetch(exact)).json()
      let pages = Object.values(data.query?.pages ?? {}) as Array<{ title?: string; thumbnail?: { source: string } }>
      let src = pages.find(pg => pg.title?.toLowerCase() === model.toLowerCase())?.thumbnail?.source
      if (!src) {
        // 2) Búsqueda, solo si el título encontrado contiene el modelo.
        const search = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(model + ' motorcycle')}&gsrlimit=5&prop=pageimages&format=json&pithumbsize=640&origin=*`
        data = await (await fetch(search)).json()
        pages = Object.values(data.query?.pages ?? {}) as Array<{ title?: string; thumbnail?: { source: string } }>
        const key = model.toLowerCase().replace(/[^a-z0-9]/g, '')
        src = pages.find(pg => pg.title && pg.title.toLowerCase().replace(/[^a-z0-9]/g, '').includes(key))?.thumbnail?.source
      }
      slot.innerHTML = src ? `<img src="${src}" alt="${model}" loading="lazy" />` : '<span class="no-photo">Imagen no disponible</span>'
    } catch { slot.innerHTML = '<span class="no-photo">Imagen no disponible</span>' }
  }
}

function bindFavorites(rerender: () => void) {
  app.querySelectorAll<HTMLButtonElement>('[data-vote]').forEach(btn => btn.addEventListener('click', async () => {
    const slug = btn.dataset.vote!.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    try {
      const data = await (await fetch(`https://abacus.jasoncameron.dev/hit/motoideal-votos/${slug}`)).json()
      void saveAnonymous('votes', { model: btn.dataset.vote! })
      btn.textContent = `✓ Votada (${data.value} votos)`
    } catch { btn.textContent = '✓ Votada' }
  }))
  app.querySelectorAll<HTMLButtonElement>('[data-fav]').forEach(btn => btn.addEventListener('click', () => {
    const name = btn.dataset.fav!
    favorites.has(name) ? favorites.delete(name) : favorites.add(name)
    localStorage.setItem('motoideal-favorites', JSON.stringify([...favorites]))
    rerender()
  }))
}
let testSaved = false
function showResult(secondHand = answers.condition === 'Segunda mano', limit = 3) {
  void countTest()
  if (!testSaved) {
    testSaved = true
    const topNames = scored(secondHand).slice(0, 3).map(r => r.bike.name).join(' | ')
    void saveAnonymous('tests', { ...answers, budgetMin, budgetMax, top: topNames })
  }
  const all = scored(secondHand)
  const top = all.slice(0, limit)
  const brands = ['Todas', ...new Set(bikes.map(b => b.name.split(' ')[0]))].sort()
  if (top.length < 3 && !secondHand) {
    app.innerHTML = `<main>
      <h1>Con ese presupuesto, ${top.length === 1 ? 'nueva solo hay 1' : `nuevas solo hay ${top.length}`}</h1>
      <label class="brand-filter">Marca <select id="brand">${brands.map(br => `<option ${br === brandFilter ? 'selected' : ''}>${br}</option>`).join('')}</select></label>
      <div class="cards">${top.map((x, i) => card(x.bike, i, x.score, x.price, false)).join('')}</div>
      <p>¿Quieres que busque también de segunda mano? Ahí seguro que hay más.</p>
      <button id="back" class="back">← Atrás</button>
      <div class="options"><button id="used">Sí, segunda mano</button><button id="new">No, la prefiero estrenar</button></div>
    </main>`
    bindFavorites(() => showResult(secondHand))
    void loadPhotos()
    document.querySelector('#brand')?.addEventListener('change', e => { brandFilter = (e.target as HTMLSelectElement).value; showResult(secondHand) })
    document.querySelector('#back')?.addEventListener('click', () => { step = questions.length - 1; showQuestion() })
    document.querySelector('#used')?.addEventListener('click', () => showResult(true))
    document.querySelector('#new')?.addEventListener('click', () => location.reload())
    return
  }
  const shareUrl = `${location.origin}${location.pathname}?${new URLSearchParams(answers).toString()}`
  const shareText = encodeURIComponent(`Mi top 3 en MotoIdeal: ${top.map(x => x.bike.name).join(', ')}. Haz tu test: ${shareUrl}`)
  app.innerHTML = `<main>
    <h1>Tu top ${top.length}${secondHand ? ' de segunda mano' : ''}</h1>
    <label class="brand-filter">Marca <select id="brand">${brands.map(br => `<option ${br === brandFilter ? 'selected' : ''}>${br}</option>`).join('')}</select></label>
    <div class="cards">${top.map((x, i) => card(x.bike, i, x.score, x.price, secondHand)).join('')}</div>
    ${top.length > 1 ? compareTable(top) : ''}
    <div class="options">
      <a class="button" target="_blank" rel="noopener" href="https://wa.me/?text=${shareText}">Compartir por WhatsApp</a>
      <button id="copy">Copiar enlace de mi resultado</button>
      <button id="image">Descargar imagen de mi top 3</button>
      <a class="button" target="_blank" rel="noopener" href="https://www.google.com/search?q=rutas+en+moto+cerca+de+mi">Rutas en moto cerca de ti</a>
      ${all.length > limit ? '<button id="more">Ver más opciones</button>' : ''}
      <button id="back" class="back">← Atrás</button>
      <button onclick="location.reload()">Repetir</button>
    </div>
    <p class="note">Precios y costes orientativos, revisados el ${DATA_UPDATED}.</p>
    <footer class="note">Creado por José María Holgado Carrasco · Versión beta, en desarrollo</footer>
  </main>`
  bindFavorites(() => showResult(secondHand, limit))
  document.querySelector('#back')?.addEventListener('click', () => { step = questions.length - 1; showQuestion() })
  void loadPhotos()
  document.querySelector('#more')?.addEventListener('click', () => showResult(secondHand, limit + 3))
  document.querySelector('#brand')?.addEventListener('change', e => { brandFilter = (e.target as HTMLSelectElement).value; showResult(secondHand) })
  document.querySelector('#image')?.addEventListener('click', () => {
    const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1350
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 1080, 1350)
    ctx.fillStyle = '#f97316'; ctx.font = '900 90px system-ui'; ctx.fillText('MotoIdeal', 70, 150)
    ctx.fillStyle = '#f8fafc'; ctx.font = '700 54px system-ui'; ctx.fillText('Mi top 3', 70, 260)
    ctx.font = '48px system-ui'
    top.slice(0, 3).forEach((x, i) => ctx.fillText(`${i + 1}. ${x.bike.name} · ${x.score}%`, 70, 400 + i * 110))
    ctx.fillStyle = '#94a3b8'; ctx.font = '36px system-ui'; ctx.fillText('jmhc1990.github.io/motoideal', 70, 1250)
    const a = document.createElement('a'); a.download = 'mi-top3-motoideal.png'; a.href = canvas.toDataURL('image/png'); a.click()
  })
  document.querySelector('#copy')?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(shareUrl)
    document.querySelector('#copy')!.textContent = 'Enlace copiado'
  })
}

const COUNTER_URL = 'https://abacus.jasoncameron.dev'
async function countTest() {
  if (localStorage.getItem('motoideal-counted')) return
  try {
    await fetch(`${COUNTER_URL}/hit/motoideal-es/tests`)
    localStorage.setItem('motoideal-counted', '1')
  } catch { /* el contador nunca debe romper el test */ }
}
async function showCounter() {
  try {
    const r = await fetch(`${COUNTER_URL}/get/motoideal-es/tests`)
    const data = await r.json()
    const total = Number(data.value ?? 0)
    if (total > 50) {
      const el = document.querySelector('#counter')
      if (el) el.textContent = `${total} moteros ya han hecho el test`
    }
  } catch { /* sin contador, la portada sigue igual */ }
}

const params = new URLSearchParams(location.search)
if (questions.every(q => params.get(q.id))) {
  questions.forEach(q => (answers[q.id] = params.get(q.id)!))
  showResult()
} else {
  app.innerHTML = `<main class="home">
    <img class="logo" src="logo.webp" alt="" />
    <h1 class="brand">Moto<span>Ideal</span></h1>
    <p class="claim">Tu moto ideal en 1 minuto</p>
    <p>Deja de mirar anuncios. Empieza por ti.</p>
    <button id="start">Empezar el test</button>
    <p id="counter" class="note"></p>
    <footer class="note">Creado por José María Holgado Carrasco · Versión beta, en desarrollo</footer>
  </main>`
  document.querySelector('#start')?.addEventListener('click', showQuestion)
  void showCounter()
}
