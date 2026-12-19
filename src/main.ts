import './style.css'
import { bikes, DATA_UPDATED } from './bikes'

type Answers = Record<string, string>

const questions = [
  { id: 'license', title: 'Â¿QuÃ© carnet tienes?', options: ['B', 'A1', 'A2', 'A'] },
  { id: 'experience', title: 'Â¿CuÃ¡nta experiencia tienes?', options: ['Empiezo ahora', '1 a 3 aÃ±os', 'MÃ¡s de 3 aÃ±os'] },
  { id: 'height', title: 'Â¿CuÃ¡nto mides?', options: ['Menos de 1,65', '1,65 a 1,75', '1,75 a 1,85', 'MÃ¡s de 1,85'] },
  { id: 'use', title: 'Â¿Para quÃ© la quieres?', options: ['Ciudad', 'Viajes', 'Campo', 'Carretera', 'Curvas'] },
  { id: 'budget', title: 'Â¿Presupuesto?', options: ['Hasta 3.000 â‚¬', '3.000 a 7.000 â‚¬', '7.000 a 12.000 â‚¬', 'MÃ¡s de 12.000 â‚¬'] },
]

const answers: Answers = {}
let step = 0
const app = document.querySelector<HTMLDivElement>('#app')!

function showQuestion() {
  const q = questions[step]
  app.innerHTML = `
    <main>
      <p class="progress">Paso ${step + 1} de ${questions.length}</p>
      <div class="bar"><span style="width:${((step + 1) / questions.length) * 100}%"></span></div>
      <h1>${q.title}</h1>
      <div class="options">
        ${q.options.map(o => `<button data-answer="${o}">${o}</button>`).join('')}
      </div>
    </main>
  `
  app.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      answers[q.id] = btn.dataset.answer!
      step++
      step < questions.length ? showQuestion() : showResult()
    })
  })
}

function usedLinks(name: string) {
  const q = encodeURIComponent(name)
  return `
    <div class="links">
      <a target="_blank" rel="noopener" href="https://es.wallapop.com/app/search?keywords=${q}">Wallapop</a>
      <a target="_blank" rel="noopener" href="https://motos.coches.net/segunda-mano/?q=${q}">Coches.net</a>
      <a target="_blank" rel="noopener" href="https://www.milanuncios.com/motos-de-segunda-mano/?q=${q}">Milanuncios</a>
    </div>
  `
}

function showResult(secondHand = false) {
  const maxBudget: Record<string, number> = {
    'Hasta 3.000 â‚¬': 3000,
    '3.000 a 7.000 â‚¬': 7000,
    '7.000 a 12.000 â‚¬': 12000,
    'MÃ¡s de 12.000 â‚¬': Infinity,
  }
  const budget = maxBudget[answers.budget]
  const priceOf = (b: (typeof bikes)[number]) => secondHand ? Math.round(b.price * 0.65) : b.price

  const families: Record<string, string[]> = {
    Ciudad: ['Scooter', 'Deportiva'],
    Viajes: ['Trail', 'Custom'],
    Campo: ['Trail'],
    Carretera: ['Trail', 'Deportiva', 'Custom'],
    Curvas: ['Deportiva', 'Trail'],
  }
  const useKey: Record<string, 'ciudad' | 'viaje' | 'campo'> = {
    Ciudad: 'ciudad',
    Viajes: 'viaje',
    Campo: 'campo',
    Carretera: 'viaje',
    Curvas: 'viaje',
  }
  const maxSeat: Record<string, number> = {
    'Menos de 1,65': 80,
    '1,65 a 1,75': 84,
    '1,75 a 1,85': 88,
    'MÃ¡s de 1,85': 100,
  }

  const scored = bikes
    .filter(b => families[answers.use].includes(b.family))
    .filter(b => {
      if (answers.license === 'B' || answers.license === 'A1') return b.power <= 15
      if (answers.license === 'A2') return b.power <= 47 || b.limitableA2
      return true
    })
    .filter(b => priceOf(b) <= budget)
    .map(b => {
      let score = b.use[useKey[answers.use]] * 6
      if (answers.experience === 'Empiezo ahora') score += b.power <= 35 ? 25 : b.power <= 47 ? 10 : -25
      if (answers.experience === '1 a 3 aÃ±os') score += b.power <= 75 ? 20 : 5
      if (answers.experience === 'MÃ¡s de 3 aÃ±os') score += b.power >= 70 ? 20 : 10
      score += b.seatCm <= maxSeat[answers.height] ? 15 : -20
      return { bike: b, score: Math.min(98, Math.max(0, Math.round(score))) }
    })
    .sort((a, b) => b.score - a.score)

  const top = scored.slice(0, 3)

  if (top.length < 3 && !secondHand) {
    app.innerHTML = `
      <main>
        <h1>Con ese presupuesto, nuevas solo hay ${top.length}</h1>
        <div class="cards">
          ${top.map(({ bike: b }, i) => card(b, i, 0, priceOf(b), false)).join('')}
        </div>
        <p>Â¿Quieres que busque tambiÃ©n de segunda mano? AhÃ­ seguro que hay mÃ¡s.</p>
        <div class="options">
          <button id="used">SÃ­, segunda mano</button>
          <button id="new">No, la prefiero estrenar</button>
        </div>
      </main>
    `
    document.querySelector('#used')?.addEventListener('click', () => showResult(true))
    document.querySelector('#new')?.addEventListener('click', () => location.reload())
    return
  }

  const shareText = encodeURIComponent(`Mi top 3 en MotoIdeal: ${top.map(({ bike: b }) => b.name).join(', ')}`)

  app.innerHTML = `
    <main>
      <h1>Tu top 3${secondHand ? ' de segunda mano' : ''}</h1>
      <div class="cards">
        ${top.map(({ bike: b, score }, i) => card(b, i, score, priceOf(b), secondHand)).join('')}
      </div>
      <div class="options">
        <a class="button" target="_blank" rel="noopener" href="https://wa.me/?text=${shareText}">Compartir por WhatsApp</a>
        <button onclick="location.reload()">Repetir</button>
      </div>
      <p class="note">Precios orientativos, revisados el ${DATA_UPDATED}.</p>
    </main>
  `
}

function card(b: (typeof bikes)[number], i: number, score: number, price: number, secondHand: boolean) {
  return `
    <article class="card">
      <div class="rank">${i + 1}</div>
      <h2>${b.name}</h2>
      ${score ? `<div class="score">${score}% de encaje</div>` : ''}
      <div class="price">${price.toLocaleString('es-ES')} â‚¬${secondHand ? ' aprox.' : ''}</div>
      <ul>
        <li>${b.power} CV Â· ${b.cc} cc</li>
        <li>Asiento ${b.seatCm} cm Â· ${b.weightKg} kg</li>
        <li>Mantenimiento ${b.maintenanceYear} â‚¬/aÃ±o</li>
        ${b.limitableA2 ? '<li>Limitable para A2</li>' : ''}
      </ul>
      ${usedLinks(b.name)}
    </article>
  `
}

app.innerHTML = `
  <main class="home">
    <h1>MotoIdeal</h1>
    <p class="claim">Tu moto ideal en ${questions.length} pasos</p>
    <p>Deja de mirar anuncios. Empieza por ti.</p>
    <button id="start">Empezar el test</button>
  </main>
`
document.querySelector('#start')?.addEventListener('click', showQuestion)

