import './style.css'
import { bikes, type Bike } from './bikes'
import { saveAnonymous } from './firebase'
import { analyticsEnabled, initEnvironmentBadge } from './environment'
import { verifiedPhotos } from './photos'
import { buscarModelosRuta, calcularRuta, carnetQueNecesita, costeTotalRuta, resolverModeloRuta, type CarnetActual } from './ruta'

type Answers = Record<string, string>
const questions = [
  { id: 'license', title: '¿Qué carnet tienes?', options: ['Sin carnet', 'B', 'A1', 'A2', 'A'] },
  { id: 'experience', title: '¿Cuánta experiencia tienes?', options: ['Empiezo ahora', '1 a 3 años', 'Más de 3 años'] },
  { id: 'height', title: '¿Cuánto mides?', options: ['Menos de 1,65 m', '1,65 a 1,75 m', '1,75 a 1,85 m', 'Más de 1,85 m'] },
  { id: 'use', title: '¿Qué uso le vas a dar?', options: ['Ciudad', 'Viajes', 'Campo', 'Carretera', 'Mixto'] },
  { id: 'km', title: '¿Cuántos kilómetros al año?', options: ['Menos de 3.000 km', '3.000 a 8.000 km', '8.000 a 15.000 km', 'Más de 15.000 km'] },
  { id: 'budget', title: '¿Presupuesto?', options: [] },
  { id: 'condition', title: '¿Nueva o de segunda mano?', options: ['Nueva', 'Segunda mano', 'Me da igual'] },
  { id: 'passenger', title: '¿Irás con acompañante?', options: ['Solo', 'Con acompañante'] },
  { id: 'cc', title: '¿Qué cilindrada prefieres?', options: ['125 cc', '300 a 500 cc', '600 a 900 cc', 'Más de 900 cc', 'Me da igual'] },
  { id: 'luggage', title: '¿Necesitas maletas o baúl?', options: ['Sí', 'No'] },
]
const answers: Answers = {}
function ccOptions(): string[] { if (answers.license === 'A1' || answers.license === 'B' || answers.license === 'Sin carnet') return ['125 cc', 'Me da igual']; if (answers.license === 'A2') return ['125 cc', '300 a 500 cc', '600 a 900 cc', 'Me da igual']; return ['125 cc', '300 a 500 cc', '600 a 900 cc', 'Más de 900 cc', 'Me da igual'] }
// Jose 2026-12-20: frase corta de una línea dentro de cada opción del test,
// para elegir sin dudar y sin alargar el test con párrafos.
const OPTION_HINTS: Record<string, Record<string, string>> = {
  license: { 'Sin carnet': 'Empiezo de cero.', B: 'Coche con 3 años: solo 125 cc.', A1: 'Solo 125 cc, hasta 15 CV.', A2: 'Hasta 47 CV o limitables.', A: 'Sin límite de potencia.' },
  experience: { 'Empiezo ahora': 'Poca o ninguna experiencia real.', '1 a 3 años': 'Ya ruedo con soltura.', 'Más de 3 años': 'Años y kilómetros a la espalda.' },
  height: { 'Menos de 1,65 m': 'Asiento bajo y moto ligera.', '1,65 a 1,75 m': 'La mayoría de motos te valen.', '1,75 a 1,85 m': 'Sin problema con trail altas.', 'Más de 1,85 m': 'Necesitas espacio para las piernas.' },
  use: { Ciudad: 'Trabajo, recados y aparcar fácil.', Viajes: 'Kilómetros, maletas y pasajero.', Campo: 'Tierra ligera, caminos y aventura.', Carretera: 'Curvas y puerto el fin de semana.', Mixto: 'Ciudad entre semana, ruta el finde.' },
  km: { 'Menos de 3.000 km': 'Uso ocasional, fines de semana.', '3.000 a 8.000 km': 'Uso normal de aficionado.', '8.000 a 15.000 km': 'La moto es parte de tu rutina.', 'Más de 15.000 km': 'Vives sobre la moto.' },
  condition: { Nueva: 'Estrenarla tú, con garantía.', 'Segunda mano': 'Más moto por el mismo dinero.', 'Me da igual': 'Que gane la que mejor encaje.' },
  passenger: { Solo: 'La moto es para ti.', 'Con acompañante': 'Importan asiento y comodidad.' },
  cc: { '125 cc': 'Ligera, económica y fácil de llevar.', '300 a 500 cc': 'Equilibrio para empezar y viajar.', '600 a 900 cc': 'Potencia de sobra para todo.', 'Más de 900 cc': 'Máxima potencia y presencia.', 'Me da igual': 'Que encaje con tu carnet y uso.' },
  luggage: { 'Sí': 'Maletas o baúl para cargar.', 'No': 'Con mochila vas sobrado.' },
  gear: { 'Scooter automática': 'Sin marchas, hueco bajo el asiento.', 'Moto de marchas': 'Cambio manual y tacto de moto.', 'Me da igual': 'Que gane la que mejor encaje.' },
}
let step = 0
let brandFilter = 'Todas'
let styleFilter = 'Todos'
const STYLES = ['Todos', 'Scooter', 'Naked', 'Trail', 'Deportiva', 'Custom', 'Touring', 'Enduro', 'Clásica']
// Marcas con nombre compuesto: sin esto el filtro enseñaba «Royal», «Moto» o «QJ» a secas.
const MULTIWORD_BRANDS = ['Royal Enfield', 'Harley-Davidson', 'Moto Guzzi', 'QJ Motor', 'MV Agusta']
function brandOf(name: string): string { return MULTIWORD_BRANDS.find(brand => name.startsWith(brand)) ?? name.split(' ')[0] }
function styleOf(b: Bike): string {
  const t = b.type.toLowerCase()
  if (t.includes('scooter')) return 'Scooter'
  if (t.includes('trail') || t.includes('crossover') || t.includes('rally')) return 'Trail'
  if (t.includes('enduro') || t.includes('supermotard') || t.includes('motocross') || t.includes('trial') || t.includes('flat track')) return 'Enduro'
  if (t.includes('sport-turismo') || t.includes('touring') || t.includes('tourer') || t.includes('bagger') || t.includes('deportiva viajera')) return 'Touring'
  if (t.includes('custom') || t.includes('cruiser') || t.includes('bobber') || t.includes('chopper')) return 'Custom'
  if (t.includes('naked')) return 'Naked'
  if (t.includes('deportiva') || t.includes('superbike') || t.includes('superdeportiva')) return 'Deportiva'
  if (t.includes('clásica') || t.includes('clasica') || t.includes('scrambler') || t.includes('neo-retro') || t.includes('café racer') || t.includes('cafe racer') || t.includes('retro') || t.includes('mini')) return 'Clásica'
  return b.family
}
// Clasificación por estilo y nota de uso (auditoría 2026-12-22, ok Jose 2026-12-23):
// la familia gruesa dejaba fuera Touring y maxi-scooters en Viajes y colaba
// Custom tranquilas tipo Rebel. Motocross retirado del catálogo (1022 modelos).
function isMaxiScooter(b: Bike): boolean { return styleOf(b) === 'Scooter' && b.cc > 300 }
function isTouringCustom(b: Bike): boolean { return /touring|tourer|bagger|cruiser/.test(b.type.toLowerCase()) }
function eligibleForUse(b: Bike, use: string): boolean {
  const style = styleOf(b); const type = b.type.toLowerCase()
  // Stark Varg EX: enduro homologada de presupuesto alto; solo Campo, para que
  // no contamine Ciudad/Mixto pese a poder enlazar por carretera.
  if (b.name.startsWith('Stark')) return use === 'Campo' && b.use.campo >= 6
  if (use === 'Ciudad') return (['Scooter', 'Naked', 'Custom', 'Clásica', 'Deportiva'].includes(style) || (b.fuel === 'electrica' && style === 'Trail')) && b.use.ciudad >= 6
  if (use === 'Viajes') return b.use.viaje >= 6 && (style === 'Trail' || style === 'Touring' || isTouringCustom(b) || isMaxiScooter(b))
  if (use === 'Campo') return (style === 'Trail' || style === 'Enduro') && b.use.campo >= 6 && !type.includes('supermotard') && !type.includes('scrambler')
  if (use === 'Carretera') return ['Naked', 'Deportiva', 'Trail', 'Touring', 'Custom'].includes(style) || isMaxiScooter(b)
  // Mixto: todo salvo Enduro hard y Motocross (retirado del catálogo).
  return !type.includes('enduro hard') && !type.includes('motocross')
}
function comfortBonus(b: Bike): number {
  const style = styleOf(b)
  if (style === 'Touring' || isTouringCustom(b) || isMaxiScooter(b)) return 12
  if (style === 'Trail' && b.use.viaje >= 7) return 12
  if (style === 'Scooter' || style === 'Custom') return 4
  return -16
}
// Uso y estilo (Jose, 2027-01-02): Carretera no puede puntuar solo con la
// nota de viaje, porque una trail viajera pesada ganaba en curvas. Con pocos
// km, solo y sin maletas, Carretera se lee como curvas de fin de semana y
// mandan las naked ligeras. Con más km, acompañante o maletas manda la
// deportiva con carenado o la sport-turismo, con algo de aerodinámica. La
// trail polivalente encaja en Mixto y la trail viajera pesada en Viajes.
// En Campo manda la trail ligera de unos 300 cc que también enlaza por
// carretera; una enduro pura pierde por mantenimiento y enlace.
function useStyleScore(b: Bike, price: number): number {
  const style = styleOf(b); const type = b.type.toLowerCase()
  if (answers.use === 'Campo') {
    // Eléctrica de campo: manda ligereza y potencia útil; una trail
    // eléctrica viajera pesada no es una moto de campo aunque enlace bien.
    if (b.fuel === 'electrica') {
      return b.use.viaje + (b.weightKg <= 130 ? 18 : b.weightKg <= 170 ? 10 : b.weightKg > 220 ? -40 : 0) + (b.power >= 50 ? 18 : b.power >= 25 ? 8 : 0) + (type.includes('enduro') ? 12 : type.includes('trail ligera') ? 8 : 0) + (b.maintenanceYear <= 430 ? 4 : 0)
    }
    let score = b.use.viaje * 3
    if (b.fuel !== 'electrica') score += b.cc >= 250 && b.cc <= 350 ? 14 : b.cc <= 500 ? 6 : -10
    score += b.weightKg >= 135 && b.weightKg <= 170 ? 12 : b.weightKg <= 190 ? 6 : b.weightKg > 210 ? -14 : 0
    if (b.power >= 25 && b.power <= 40) score += 8
    if (type.includes('trail ligera') || type.includes('rally')) score += 8
    if (style === 'Enduro') score -= 14
    score += price <= 5000 ? 8 : price <= 7000 ? 4 : 0
    score += b.maintenanceYear <= 430 ? 4 : b.maintenanceYear >= 550 ? -8 : 0
    return score
  }
  if (answers.use === 'Mixto') {
    if (style !== 'Trail') return style === 'Touring' ? 4 : style === 'Naked' ? 2 : 0
    // Trail polivalente: carretera y algo de campo. Si el asiento queda
    // justo o alto para la persona, esa ventaja no compensa llegar mal
    // al suelo, sobre todo con una moto pesada en parado.
    if (b.seatCm > maxSeat[answers.height] - 3) return 0
    return 8 + (b.use.viaje >= 9 ? 11 : b.use.viaje >= 7 ? 8 : 0) + (b.use.campo >= 9 ? 13 : b.use.campo >= 6 ? 9 : b.use.campo >= 3 ? 3 : 0) - (b.weightKg > 245 ? 6 : 0)
  }
  if (answers.use === 'Carretera') {
    // La nota base de Carretera es la de viaje: se neutraliza el exceso
    // para que ser buena viajera no gane por sí sola en curvas o carretera.
    const travelExcess = Math.max(0, b.use.viaje - 5) * 4
    const curvas = (answers.km === 'Menos de 3.000 km' || answers.km === '3.000 a 8.000 km') && answers.passenger !== 'Con acompañante' && answers.luggage !== 'Sí'
    if (curvas) {
      const styleScore = style === 'Naked' ? 30 : style === 'Deportiva' ? 14 : style === 'Clásica' ? 4 : style === 'Custom' ? -8 : style === 'Trail' ? -30 : style === 'Touring' ? -32 : -24
      return styleScore - travelExcess + (b.weightKg <= 190 ? 12 : b.weightKg <= 210 ? 6 : b.weightKg > 230 ? -16 : 0) + (b.power >= 70 ? 4 : 0)
    }
    // Carretera solo y sin maletas (Jose, 2027-01-02): en curvas manda la
    // naked, pero en carretera una deportiva R tiene que poder entrar en
    // el Top 3. Sin pasajero ni equipaje su postura no resta, así que suma
    // un extra y no se le castiga la nota de viaje baja.
    const soloRoad = answers.passenger !== 'Con acompañante' && answers.luggage !== 'Sí'
    const styleScore = style === 'Deportiva' ? 34 + (soloRoad ? 8 : 0) : style === 'Touring' ? 26 : style === 'Naked' ? 10 : style === 'Trail' ? -32 : style === 'Custom' ? -16 : -12
    return styleScore - travelExcess + (b.weightKg <= 210 ? 6 : b.weightKg > 235 ? -10 : 0) + (b.use.viaje >= 7 ? 6 : 0)
  }
  if (answers.use === 'Viajes') {
    let score = style === 'Touring' || (style === 'Trail' && b.use.viaje >= 9) ? 6 : 0
    // Viajes a dúo (Jose, 2027-01-02): una trail viajera o touring con
    // nota de viaje 9 o 10 está en la misma banda alta. Ese punto de
    // catálogo no puede valer 6 puntos y esconder una superventas como
    // la DS900X detrás de motos que encajan igual a dúo con maletas:
    // la diferencia 9 frente a 10 se queda en 2 puntos y el desempate
    // de superventas y marca decide entre iguales. La trail viajera
    // suma un extra pequeño a dúo por postura, pasajero y maletas,
    // para que una Versys 1100 pelee con la sport-turismo sin forzar
    // ningún modelo. Los filtros duros no se tocan.
    if (answers.passenger === 'Con acompañante' && b.use.viaje >= 9 && (style === 'Trail' || style === 'Touring')) {
      score -= (b.use.viaje - 9) * 4
      if (style === 'Trail') score += 2
    }
    return score
  }
  return 0
}
const app = document.querySelector<HTMLDivElement>('#app')!
const favorites = new Set<string>(JSON.parse(localStorage.getItem('motoideal-favorites') ?? '[]'))
const voted = new Set<string>(JSON.parse(localStorage.getItem('motoideal-voted') ?? '[]'))
const voteSent = new Set<string>(JSON.parse(localStorage.getItem('motoideal-vote-sent') ?? '[]'))
let compareSort = 'encaje'
let compareOnlyDiff = false
// Desempate (Jose, 2026-12-30 y 2027-01-02): primero manda el encaje y el
// precio no manda solo. Superventas y marca no suman puntos: solo desempatan
// cuando el porcentaje visible coincide y la puntuación sin redondear está
// a menos de 2 puntos. En ese empate cercano manda ser superventas, después
// el grupo de marcas (Voge, Kove, CFMoto y Benelli; QJ Motor detrás aunque
// sea más barata; SWM y Benda en baja prioridad, con SWM delante de Benda),
// el asiento más bajo si no eres alto y el nivel de ventas. Si la diferencia
// real supera esos 2 puntos manda el encaje, también con el porcentaje
// capado a 98: un decimal oculto no gana a una marca conocida en un empate
// cercano, pero el capado tampoco convierte una diferencia clara en empate.
// Así la
// NMAX 125 queda delante de la SH125i por asiento, sin forzar ninguna marca.
// No hay dato fiable de valoración de usuarios por modelo, así que no se
// inventa: como aproximación se usan las ventas y la calidad-precio (CV por
// euro y mantenimiento). La prioridad general de marcas queda al final.
type Ranked={bike:(typeof bikes)[number];score:number;raw:number;popular:number;tieBrand:number;value:number;brand:number}
function rankCompare(a:Ranked,b:Ranked){if(b.score!==a.score)return b.score-a.score;if(Math.abs(b.raw-a.raw)>2)return b.raw-a.raw;return Number(b.popular>0)-Number(a.popular>0)||b.tieBrand-a.tieBrand||(answers.height === 'Menos de 1,65 m' || answers.height === '1,65 a 1,75 m' ? a.bike.seatCm-b.bike.seatCm : 0)||b.popular-a.popular||b.raw-a.raw||b.value-a.value||b.brand-a.brand||a.bike.price-b.bike.price||a.bike.weightKg-b.bike.weightKg||a.bike.maintenanceYear-b.bike.maintenanceYear||a.bike.name.localeCompare(b.bike.name,'es')}
function sortedTop(top: ReturnType<typeof scored>) { const value = (x: (typeof top)[number]) => compareSort === 'precio' ? x.price : compareSort === 'consumo' ? consumption(x.bike) : compareSort === 'potencia' ? -x.bike.power : compareSort === 'asiento' ? x.bike.seatCm : compareSort === 'peso' ? x.bike.weightKg : compareSort === 'mantenimiento' ? x.bike.maintenanceYear : -x.score; return [...top].sort((a, b) => value(a) - value(b) || rankCompare(a, b)) }
let budgetMin = 500
let budgetMax = 40000
const kmYear: Record<string, number> = { 'Menos de 3.000 km': 2000, '3.000 a 8.000 km': 5500, '8.000 a 15.000 km': 11000, 'Más de 15.000 km': 18000 }
const maxSeat: Record<string, number> = { 'Menos de 1,65 m': 80, '1,65 a 1,75 m': 84, '1,75 a 1,85 m': 88, 'Más de 1,85 m': 100 }

function consumption(b: Bike): number {
  if (b.fuel === 'electrica') return 1.5
  return b.cc <= 125 ? 2.2 : b.cc <= 400 ? 3.4 : b.cc <= 700 ? 4.3 : 5.2
}
function reasons(b: Bike): string[] {
  const list: string[] = []
  if (b.seatCm <= maxSeat[answers.height]) list.push(`Asiento de ${b.seatCm} cm, llegas bien al suelo`)
  if (answers.experience === 'Empiezo ahora' && b.power <= 47) list.push('Potencia manejable para empezar')
  if (answers.experience === 'Más de 3 años' && b.power >= 70) list.push('Potencia de sobra para tu experiencia')
  if (b.limitableA2 && answers.license === 'A2') list.push('Limitable para tu A2 y deslimitable después')
  if (b.fuel === 'electrica' && b.rangeKm) list.push(`Eléctrica, autonomía aprox. ${b.rangeKm} km`)
  list.push(`Pensada para ${answers.use.toLowerCase()}: ${b.type.toLowerCase()}`)
  return list.slice(0,3)
}
function warnings(b: Bike): string[] {
  const list: string[] = []
  if (b.seatCm > maxSeat[answers.height]) list.push(`Asiento alto para ti (${b.seatCm} cm), pruébala antes`)
  if (answers.experience === 'Empiezo ahora' && b.power > 47) list.push('Mucha potencia para empezar, respeto al gas')
  if (b.weightKg > 220) list.push(`Pesada en parado (${b.weightKg} kg)`)
  if (b.topSpeedKmh && b.topSpeedKmh <= 45) list.push('Ciclomotor L1e: limitada a 45 km/h, no puede ir por autovía')
  if (b.fuel === 'electrica' && b.power >= 40 && (b.licenseClass === 'A1' || b.licenseClass === 'AM')) list.push(`Homologada para tu carnet, pero con ${b.power} CV de pico: respeto al gas`)
  return list
}
const homeBtn = '<button type="button" class="home-btn" data-go-home aria-label="Volver a la página principal">⌂ Inicio</button>'
function bindHome() { app.querySelectorAll<HTMLButtonElement>('[data-go-home]').forEach(btn => btn.onclick = () => { location.href = location.pathname }) }
const repeatBtn = '<button type="button" data-repeat-test>Repetir</button>'
function bindRepeat() {
  // Sin onclick en el HTML: la CSP lo bloquea y el botón quedaba sin hacer nada.
  // Ir a la raíz, no recargar, para que un enlace compartido no vuelva al resultado.
  app.querySelectorAll<HTMLButtonElement>('[data-repeat-test]').forEach(btn => btn.onclick = () => { location.href = location.pathname })
}
function showQuestion() {
  // Jose 2026-12-22: solo en Ciudad, el paso 10 pregunta scooter o marchas en vez de maletas; el resto de usos no cambia.
  const q = questions[step].id === 'luggage' && answers.use === 'Ciudad'
    ? { id: 'gear', title: '¿Scooter automática o moto de marchas?', options: ['Scooter automática', 'Moto de marchas', 'Me da igual'] }
    : questions[step]
  app.innerHTML = `<main>${homeBtn}
    <p class="progress">Paso ${step + 1} de ${questions.length}</p>
    <div class="bar" role="progressbar" aria-valuenow="${step + 1}" aria-valuemax="${questions.length}"><span style="width:${((step + 1) / questions.length) * 100}%"></span></div>
    <h1>${q.title}</h1>
    ${q.id === 'use' ? `<section class="fuel-block" aria-label="Combustible"><h2 class="fuel-title">¿Gasolina o eléctrica?</h2><p class="fuel-hint">Elige primero el combustible y después el uso.</p><div class="fuel-row" role="group" aria-label="Combustible">${['Gasolina', 'Eléctrica', 'Me da igual'].map(f => `<button type="button" class="style-btn fuel-btn${(answers.fuel ?? 'Gasolina') === f ? ' active' : ''}" data-fuel="${f}" aria-pressed="${(answers.fuel ?? 'Gasolina') === f}"><span class="fuel-check" aria-hidden="true">${(answers.fuel ?? 'Gasolina') === f ? '✓' : ''}</span>${f}</button>`).join('')}</div></section>` : ''}
    ${q.id === 'budget' ? `<div class="budget-slider">
      <p class="budget-value">Desde <strong id="budget-min-label">${budgetMin.toLocaleString('es-ES')} €</strong> hasta <strong id="budget-max-label">${budgetMax >= 40000 ? 'sin límite' : budgetMax.toLocaleString('es-ES') + ' €'}</strong></p>
      <label>Desde <input id="budget-min" type="range" min="500" max="40000" step="500" value="${budgetMin}" aria-label="Presupuesto mínimo"></label>
      <label>Hasta <input id="budget-max" type="range" min="1000" max="40000" step="500" value="${budgetMax}" aria-label="Presupuesto máximo"></label>
      <div class="budget-manual">
        <label>Desde € <input id="budget-min-num" type="number" min="500" max="40000" step="100" value="${budgetMin}"></label>
        <label>Hasta € <input id="budget-max-num" type="number" min="1000" max="40000" step="100" value="${budgetMax}"></label>
      </div>
      <button id="budget-next" class="primary">Seguir</button>
    </div>` : `<div class="options question-options">${(q.id === 'cc' ? ccOptions() : q.options).map(o => `<button data-answer="${o}"><span class="option-title">${o}</span><span class="option-hint">${q.id === 'cc' && o === '600 a 900 cc' && answers.license === 'A2' ? 'Solo aptas para tu A2.' : OPTION_HINTS[q.id]?.[o] ?? ''}</span></button>`).join('')}</div>`}
    ${q.id === 'license' ? `<aside class="ruta-aviso"><p><strong>¿Ya tienes una moto en mente?</strong> Tu plan para llegar a ella.</p><button id="ruta-aviso-btn" type="button">Hacer mi plan</button></aside>` : ''}
    ${step > 0 ? '<button id="back" class="back">← Atrás</button>' : '' }
  </main>`
  bindHome(); document.querySelector('#ruta-aviso-btn')?.addEventListener('click', showRuta); document.querySelector('#back')?.addEventListener('click', () => { step--; showQuestion() })
  app.querySelectorAll<HTMLButtonElement>('[data-fuel]').forEach(btn => btn.addEventListener('click', () => { answers.fuel = btn.dataset.fuel!; app.querySelectorAll<HTMLButtonElement>('[data-fuel]').forEach(b => { const active = b.dataset.fuel === answers.fuel; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); const check = b.querySelector('.fuel-check'); if (check) check.textContent = active ? '✓' : '' }) }))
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
    if (app.querySelector('button[data-answer].pressed')) return
    btn.blur()
    btn.classList.add('pressed')
    btn.setAttribute('aria-pressed', 'true')
    answers[q.id] = btn.dataset.answer!
    if (q.id === 'license') delete answers.cc
    if (q.id === 'use') { delete answers.gear; delete answers.luggage }
    // Sin carnet no sigue el test normal: sin licencia no puede llevar
    // ninguna moto todavía, así que lo útil es su plan, no recomendarle
    // una 125 como si ya pudiera. Directo al plan, con «Sin carnet» ya puesto.
    const sinCarnet = q.id === 'license' && answers.license === 'Sin carnet'
    window.setTimeout(() => {
      if (sinCarnet) { showRuta(); return }
      step++; step < questions.length ? showQuestion() : showResult()
    }, 220)
  }))
}

// Sin foto verificada: silueta aprobada por Jose (naranja/azul, sin piloto), recortada sin etiqueta.
const SIL_FILE: Record<string,string> = { Trail:'trail', Naked:'naked', Scooter:'scooter', Custom:'custom', Deportiva:'deportiva', Touring:'touring', Enduro:'enduro', 'Clásica':'clasica' }
function noPhotoPlaceholder(style: string) {
  const file = SIL_FILE[style] ?? 'naked'
  return `<div class="sil-black" data-style="${style}" role="img" aria-label="Imagen no disponible, ${style}">
    <img class="sil-img" src="/siluetas/${file}.webp" alt="" loading="lazy" />
    <span class="sil-black-label">Imagen no disponible · ${style}</span></div>`
}
function fichaLink(name: string) {
  const q = encodeURIComponent(`site:motofichas.com ${name}`)
  return `<div class="links ficha-link"><a data-event="ficha-fotos" data-model="${name}" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener noreferrer">Ver ficha y fotos</a></div>`
}
function photoHtml(b: Bike) {
  const photo = verifiedPhotos[b.name]
  if (!photo) return `<div class="photo" data-model="${b.name}">${noPhotoPlaceholder(styleOf(b))}</div>`
  return `<div class="photo has-photo bg-${photo.bg ?? 'noche'}" data-model="${b.name}"><img src="${photo.file}" alt="${b.name}" loading="lazy" />
    <details class="photo-credit"><summary aria-label="Crédito de la foto" title="Crédito de la foto">•</summary><a  href="${photo.sourceUrl}" target="_blank" rel="noopener noreferrer">Foto: ${photo.author}${photo.license ? ` · ${photo.license}` : ''}</a></details></div>`
}
const formatPrice = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
function dealerLink(name: string) { const brand = brandOf(name); const q = encodeURIComponent(`concesionario oficial ${brand} España`); return `<div class="links"><a class="dealer-link" data-event="dealer" data-model="${name}" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener noreferrer">Buscar concesionario oficial ${brand} (Google) ↗</a></div>` }
function usedLinks(name: string) {
  const q = encodeURIComponent(name); /* MotoOcasión indexa los modelos con espacios (CB 500 X, Z 650): sin ellos, buscar=CB500X no devuelve resultados. */ const motoOcasionQ = encodeURIComponent(name.replace(/([A-Za-z])(\d{2,})/g, '$1 $2').replace(/(\d{2,})([A-Za-z])/g, '$1 $2'));
  return `<div class="links">
    <a data-event="used-motoocasion" data-model="${name}" target="_blank" rel="noopener noreferrer" href="https://www.moto-ocasion.com/motos-de-ocasion/?buscar=${motoOcasionQ}">MotoOcasión</a>
      <a data-event="used-mundimoto" data-model="${name}" target="_blank" rel="noopener noreferrer" href="https://www.mundimoto.com/es/motos-segunda-mano-ocasion?textFilter=${q}&page=1">MundiMoto</a>
      <a data-event="used-wallapop" data-model="${name}" target="_blank" rel="noopener noreferrer" href="https://es.wallapop.com/app/search?keywords=${q}">Wallapop</a>
    <a data-event="used-cochesnet" data-model="${name}" target="_blank" rel="noopener noreferrer" href="https://motos.coches.net/segunda-mano/?q=${q}">Coches.net</a>
    <a data-event="used-milanuncios" data-model="${name}" target="_blank" rel="noopener noreferrer" href="https://www.milanuncios.com/motos-de-segunda-mano/?q=${q}">Milanuncios</a>
  </div>`
}
// Prioridad de marcas (Jose, 2026-12-22): las de su lista van antes que el resto,
// en dos niveles: solo desempatan entre motos con el mismo encaje, después de
// superventas y de Voge/Kove/CFMoto/Benelli, con QJ Motor detrás. Nunca ganan a un mejor encaje.
// Nivel 1, las que más venden y mejor red en España. Nivel 2, marcas importantes y
// emergentes que están superándose. Fuera de la lista: 0, sin penalizar.
const brandPriority: Record<string, number> = {
  Honda: 4, Yamaha: 4, BMW: 4, Kawasaki: 4, Suzuki: 4,
  KTM: 3, Triumph: 3, Ducati: 3, Aprilia: 3, 'Royal Enfield': 3, 'Harley-Davidson': 3, Indian: 3,
  Benelli: 3, Kymco: 3, SYM: 3, Piaggio: 3, Vespa: 3, Macbor: 3, Rieju: 3, 'Moto Guzzi': 3, Husqvarna: 3,
  Voge: 3, Kove: 3, Zontes: 3, CFMoto: 3, 'QJ Motor': 3, Zero: 3, Talaria: 3, Stark: 3,
};
const brandBonus = (name: string) => brandPriority[brandOf(name)] ?? 0;
// Niveles de desempate de marcas (Jose, 2027-01-02): grupo principal 5,
// QJ Motor 4, marcas conocidas de brandPriority 3, SWM 2 y resto poco
// conocido en España 1, incluida Benda. SWM y Benda quedan por debajo de
// las marcas establecidas, con SWM ligeramente delante de Benda y detrás
// de QJ Motor. Solo desempata: nunca gana a un mejor encaje.
const tieBrandPriority: Record<string, number> = { Voge: 5, Kove: 5, CFMoto: 5, Benelli: 5, 'QJ Motor': 4, SWM: 2, Benda: 1 };
const tieBrandBonus = (name: string) => tieBrandPriority[brandOf(name)] ?? (brandPriority[brandOf(name)] ? 3 : 1);
const popularBonus: Record<string, number> = {
  // Jose: priorizar la Rieju 307 frente a la Voge 300 Rally, similar.
  'Rieju Aventura Rally 307': 8,
  'Voge DS900X': 8, 'Voge DS525X': 7, 'Zontes 368G': 7, 'CFMoto 450MT': 8, 'Kove 800X Pro': 6, 'Kove 800X GT': 6, 'Honda PCX 125': 8, 'Honda SH125i': 8, 'Yamaha NMAX 125': 7, 'Honda Forza 125': 7,
  'Yamaha XMAX 300': 7, 'Honda ADV 350': 6, 'Honda Forza 350': 6, 'Yamaha TMAX 560': 6,
  'Honda X-ADV 750': 7, 'Yamaha MT-07': 8, 'Kawasaki Z650': 7, 'Honda NC750X': 6,
  'Yamaha Ténéré 700': 7, 'BMW R 1300 GS': 7, 'Honda CRF1100L Africa Twin': 6,
  'Stark Varg EX': 10, 'Talaria Komodo L3e': 7, 'Zero XE': 7, 'Zero S': 5,
  'Royal Enfield Himalayan 450': 5, 'Kawasaki Versys 650': 5, 'Yamaha Tracer 7': 5,
}
function scored(secondHand: boolean, budgetLimit = budgetMax) {
  const priceOf = (b: Bike) => secondHand ? (b.secondHandOnly ? b.price : Math.round(b.price * 0.65)) : b.price
  const useKey: Record<string, 'ciudad' | 'viaje' | 'campo'> = { Ciudad: 'ciudad', Viajes: 'viaje', Campo: 'campo', Carretera: 'viaje', Mixto: 'viaje' }
  return bikes
    .filter(b => secondHand || !b.secondHandOnly)
    .filter(b => eligibleForUse(b, answers.use))
    .filter(b => answers.use !== 'Ciudad' || !answers.gear || answers.gear === 'Me da igual' || (answers.gear === 'Scooter automática' ? styleOf(b) === 'Scooter' : styleOf(b) !== 'Scooter'))
    // Jose 2027-01-02: en Mixto polivalente el scooter no encaja salvo que se
    // pida expresamente con el filtro de estilo. En Viajes el maxi-scooter sí
    // sigue siendo una opción viajera válida.
    .filter(b => answers.use !== 'Mixto' || styleFilter === 'Scooter' || answers.gear === 'Scooter automática' || styleOf(b) !== 'Scooter')
    .filter(b => brandFilter === 'Todas' || b.name.startsWith(brandFilter))
    .filter(b => styleFilter === 'Todos' || styleOf(b) === styleFilter)
    .filter(b => {
      const fuel = answers.fuel ?? 'Gasolina'
      if (fuel === 'Eléctrica') return b.fuel === 'electrica'
      if (fuel === 'Gasolina') return b.fuel !== 'electrica'
      return true
    })
    .filter(b => {
      if (b.fuel === 'electrica') {
        if (answers.license === 'B' || answers.license === 'A1' || answers.license === 'Sin carnet') return b.licenseClass === 'AM' || b.licenseClass === 'A1'
        if (answers.license === 'A2') return b.licenseClass !== 'A'
        return true
      }
      if (answers.license === 'B' || answers.license === 'A1' || answers.license === 'Sin carnet') return b.power <= 15 && b.cc <= 125
      if (answers.license === 'A2') return b.power <= 47 || b.limitableA2
      return true
    })
    // El mínimo no excluye una moto más barata que encaja; manda el máximo.
    .filter(b => budgetLimit >= 40000 || priceOf(b) <= budgetLimit)
    .map(b => {
      let score = (answers.use === 'Mixto' ? (b.use.ciudad * 0.4 + b.use.viaje * 0.4 + b.use.campo * 0.2) : b.use[useKey[answers.use]]) * 6
      if (answers.experience === 'Empiezo ahora') score += b.power <= 35 ? 25 : b.power <= 47 ? 10 : -45
      if (answers.experience === '1 a 3 años') score += b.power <= 75 ? 20 : b.power <= 100 ? 5 : -12
      if (answers.experience === 'Más de 3 años') score += b.power >= 70 ? 20 : 10
      const seatLimit = maxSeat[answers.height] + (answers.use === 'Campo' ? 4 : 0)
      // Asiento: bandas suaves, sin salto brusco de -30 que escondía una
      // enduro de campo válida para una persona alta con experiencia.
      // En Viajes con 1,75 m o más (Jose, 2027-01-02) una trail viajera
      // alta tipo KTM Adventure o BMW GS no puede perder 5 puntos por un
      // asiento que esa persona maneja sin problema: dentro del límite
      // suma completo igual que un asiento bajo.
      const tallTravel = answers.use === 'Viajes' && (answers.height === '1,75 a 1,85 m' || answers.height === 'Más de 1,85 m')
      score += b.seatCm <= seatLimit - 4 || (tallTravel && b.seatCm <= seatLimit) ? 15 : b.seatCm <= seatLimit ? 10 : b.seatCm <= seatLimit + 3 ? -12 : -18
      if (answers.passenger === 'Con acompañante') score += comfortBonus(b)
      if (b.fuel !== 'electrica') {
        if (answers.cc === '125 cc') score += b.cc <= 125 ? 15 : -15
        if (answers.cc === '300 a 500 cc') score += b.cc >= 250 && b.cc <= 550 ? 15 : -15
        if (answers.cc?.startsWith('600 a 900 cc')) score += b.cc >= 550 && b.cc <= 950 ? 15 : -15
        if (answers.cc === 'Más de 900 cc') score += b.cc > 900 ? 15 : -15
      }
      score += useStyleScore(b, priceOf(b))
      // Superventas: sin puntos de encaje, solo desempate en rankCompare.
      // Presupuesto mínimo: no excluye, pero alejarse mucho por debajo resta
      // de forma proporcional (máximo 70). Una moto 1 € por debajo apenas
      // pierde; una muy por debajo del rango pedido no se cuela primera.
      // En Campo, una trail ligera capaz por debajo del mínimo apenas pierde:
      // gastar menos en la moto que encaja no es un fallo.
      if (priceOf(b) < budgetMin) {
        const belowMin = Math.min(70, (budgetMin - priceOf(b)) / budgetMin * 180)
        score -= answers.use === 'Campo' && b.fuel !== 'electrica' && b.use.campo >= 9 && b.weightKg <= 175 && priceOf(b) >= budgetMin * 0.65 ? Math.min(4, belowMin) : belowMin
      }
      // Persona baja: el peso penaliza también con experiencia, de forma
      // continua desde 170 kg, con un tramo extra desde 190 kg. Un asiento
      // muy bajo no compensa del todo mover una moto pesada en parado.
      if (answers.height === 'Menos de 1,65 m') score -= Math.max(0, b.weightKg - 170) / 5 + Math.max(0, b.weightKg - 190) / 10
      if ((answers.use === 'Campo' || answers.use === 'Mixto') && b.family === 'Trail') score += b.weightKg <= 160 ? 8 : b.weightKg <= 185 ? 4 : answers.use === 'Mixto' && b.weightKg <= 235 ? 4 : b.weightKg >= 230 ? -6 : 0
      if (answers.luggage === 'Sí') score += comfortBonus(b) >= 4 ? 8 : -14; if (answers.experience === 'Empiezo ahora') score += b.weightKg <= 180 ? 6 : b.weightKg > 215 ? -16 : b.weightKg > 200 ? -9 : 0; if (answers.experience === '1 a 3 años' && b.weightKg > 235) score -= 8; if (answers.passenger === 'Con acompañante' && (answers.use === 'Viajes' || answers.km === 'Más de 15.000 km') && b.power < 35) score -= 14; if (answers.luggage === 'Sí' && answers.use === 'Viajes' && b.power < 25) score -= 10; const kmUseScore = answers.use === 'Ciudad' ? b.use.ciudad : answers.use === 'Campo' ? b.use.campo : b.use.viaje; if (answers.km === 'Más de 15.000 km') score += kmUseScore >= 8 ? 8 : kmUseScore <= 5 ? -10 : 0; if (answers.km === '8.000 a 15.000 km') score += kmUseScore >= 7 ? 4 : kmUseScore <= 4 ? -6 : 0; if (answers.km === 'Menos de 3.000 km' && answers.use === 'Ciudad') score += b.weightKg <= 160 ? 5 : b.weightKg > 210 ? -6 : 0;
      return { bike: b, price: priceOf(b), score: Math.min(98, Math.max(0, Math.round(score))), raw: score, popular: popularBonus[b.name] ?? 0, tieBrand: tieBrandBonus(b.name), value: b.power / priceOf(b) * 1000 - b.maintenanceYear / 200, brand: brandBonus(b.name) }
    })
    .sort(rankCompare)
}


/* CV reales; si es limitable para A2, al lado limitada a 47 CV (ej. TMAX 560). */ function powerLabel(b: Bike): string { return b.limitableA2 ? `${b.power} CV · limitada a 47 CV para A2` : `${b.power} CV` } function insuranceYear(b: Bike): number { return Math.round(180 + b.power * 3.2) }
function card(b: Bike, i: number, score: number, price: number, secondHand: boolean) {
  const fav = favorites.has(b.name)
  return `<article class="card">
    <div class="rank">${i + 1}</div>${photoHtml(b)}
  

    <h2>${b.name}</h2>
    ${b.secondHandOnly ? '<div class="used-only">Solo segunda mano</div>' : ''}
    ${score ? `<div class="score">${score}% de encaje</div>` : ''}
    <div class="price">${formatPrice(price)} €${secondHand ? ' aprox.' : ''}</div>
    <div class="monthly">${b.fuel === 'electrica' ? b.rangeKm ? `Eléctrica · autonomía aprox. ${b.rangeKm} km` : 'Eléctrica · autonomía según ritmo de campo' : `Consumo estimado: ${consumption(b).toFixed(1).replace('.', ',')} l/100 km`}</div>
    <ul>
      <li>${b.fuel === 'electrica' ? `${b.power} CV de pico · eléctrica` : `${powerLabel(b)} · ${b.cc} cc`}</li>
      <li>Asiento ${b.seatCm} cm · ${b.weightKg} kg</li>
    </ul>
    <details class="more-info"><summary>Costes y detalles</summary><ul>
      <li>Mantenimiento ${b.maintenanceYear} €/año</li>
      ${b.limitableA2 ? '<li>Limitable para A2</li>' : ''}
      <li>Seguro estimado: ${insuranceYear(b)} €/año</li>
      <li>Revisión cada ${b.fuel === 'electrica' || b.cc <= 400 ? '6.000' : '10.000'} km aprox.</li>
      ${b.limitableA2 && answers.license === 'A2' ? '<li>Limitación A2: unos 250 € aprox.</li>' : ''}
      <li>Equipamiento inicial: unos 450 € (casco, guantes, chaqueta)</li>
    </ul></details>
    <div class="reasons">${reasons(b).map(r => `<p>✓ ${r}</p>`).join('')}</div>
    ${budgetMax < 40000 && price > budgetMax ? `<p class="warning">⚠ Supera tu presupuesto en ${formatPrice(price - budgetMax)} €</p>` : ''}
    ${warnings(b).map(w => `<p class="warning">⚠ ${w}</p>`).join('')}
    <div class="card-actions"><button class="fav" data-fav="${b.name}" aria-pressed="${fav}">${fav ? '★ Favorita' : '☆ Guardar favorita'}</button>
    <button class="fav vote-btn ${voted.has(b.name) ? 'voted' : ''}" data-vote="${b.name}" aria-pressed="${voted.has(b.name)}">¿Te encaja? ${voted.has(b.name) ? '✓ Votada' : 'Votar'}</button>
    <button type="button" class="fav price-alert ${priceAlerts.has(b.name) ? 'voted' : ''}" data-price-alert="${b.name}" aria-pressed="${priceAlerts.has(b.name)}">${priceAlerts.has(b.name) ? '✓ Siguiendo precio' : 'Seguir precio'}</button>
    </div><p class="note">Se guarda solo en este navegador. No enviamos correos ni avisos automáticos.</p>
    ${fichaLink(b.name)}
    ${secondHand ? usedLinks(b.name) : dealerLink(b.name)}
  <details class="report"><summary>¿Ves un error? Avisar</summary><form class="report-form" data-report-form data-model="${b.name}"><div class="report-types" role="radiogroup" aria-label="Tipo de aviso">${['Foto','Precio','Datos','Otro'].map((t,j)=>`<label><input type="radio" name="report-type-${i}" value="${t.toLowerCase()}" ${j===0?'checked':''}> ${t}</label>`).join('')}</div><label class="report-message">¿Qué está mal? <span>(opcional)</span><textarea name="message" maxlength="200" rows="3" placeholder="¿Qué está mal?"></textarea></label><p class="report-anon">Anónimo: no pedimos tu nombre ni tu correo. No incluyas datos personales en el mensaje.</p><button type="submit">Enviar aviso</button><p class="report-status" role="status" aria-live="polite"></p></form></details></article>`
}

const KITS: Record<string, { benefit: string; items: [string, number][] }> = {
  Ciudad: { benefit: 'Duerme tranquilo en la calle y protégela del sol y la lluvia.', items: [['Antirrobo de disco con alarma', 64.95], ['Funda exterior premium', 34.95]] },
  Viajes: { benefit: 'Sigue ruta si pinchas y llega sin zumbido en los oídos.', items: [['Kit antipinchazos tubeless con mini compresor', 59.95], ['Tapones Alpine MotoSafe Duo', 27.95]] },
  Campo: { benefit: 'Sal del apuro si pinchas y lleva todo seco.', items: [['Kit antipinchazos tubeless con mini compresor', 59.95], ['Bolsa trasera impermeable 20-30 L', 59.95]] },
  Carretera: { benefit: 'Cuida tus oídos en tiradas largas y no te quedes tirado por un pinchazo.', items: [['Tapones Alpine MotoSafe Duo', 27.95], ['Kit antipinchazos tubeless con mini compresor', 59.95]] },
  Mixto: { benefit: 'Seguridad en ciudad y autonomía si pinchas en ruta.', items: [['Antirrobo de disco con alarma', 64.95], ['Kit antipinchazos tubeless con mini compresor', 59.95]] },
}
const eur = (n: number) => n.toFixed(2).replace('.', ',') + ' €'
function kitBlock() {
  const use = answers.use; const kit = KITS[use]; if (!kit) return ''
  const separate = kit.items.reduce((a, [, price]) => a + price, 0); const pack = separate - 5
  const done = localStorage.getItem('motoideal-kit-' + use) === '1'
  return `<section class="kit" aria-label="Lo básico para empezar con tu moto"><h2>Lo básico para empezar con tu moto</h2><p class="kit-benefit">${kit.benefit}</p><ul class="kit-list">${kit.items.map(([name, price]) => `<li><span>✓ ${name}</span><strong>${eur(price)}</strong></li>`).join('')}</ul><p class="kit-price">Pack orientativo: <strong>${eur(pack)}</strong> <span class="kit-save">ahorras 5,00 €</span> <span class="kit-separate">por separado ${eur(separate)}</span></p><button type="button" class="primary kit-btn" data-kit-interest="${use}" aria-pressed="${done}" ${done ? 'disabled' : ''}>${done ? '✓ Interés registrado' : 'Me interesa, avísame'}</button><p class="note">Funcionalidad en fase de prueba. Solo medimos interés de forma anónima.</p></section>`
}


type CompareItem = { rank?: number; name: string; sub?: string; score?: number; price: number; bike: (typeof bikes)[number] }
function compareHtml(items: CompareItem[], withSort: boolean) { items = items.slice(0,3);
  type Row = { label: string; value: (x: CompareItem) => number; format: (x: CompareItem) => string; better: 'min' | 'max' | 'none'; delta: (d: number) => string }
  const num = formatPrice
  const groups: { title: string; rows: Row[] }[] = [
    { title: 'Resumen', rows: [
      ...(items[0]?.score !== undefined ? [{ label: 'Encaje', value: (x: CompareItem) => x.score ?? 0, format: (x: CompareItem) => `<span class="fitbar"><span style="width:${x.score}%"></span></span> ${x.score}%`, better: 'max' as const, delta: (d: number) => `+${d}%` }] : []),
      { label: 'Precio', value: x => x.price, format: x => `${num(x.price)} €`, better: 'min', delta: d => `−${num(d)} €` },
    ] },
    { title: 'Costes', rows: [
      // Consumo solo se marca mejor entre motos del mismo combustible: la
      // autonomía eléctrica y los l/100 km de gasolina no son comparables.
      { label: 'Consumo', value: x => x.bike.fuel === 'electrica' ? (x.bike.rangeKm ?? 0) : consumption(x.bike), format: x => x.bike.fuel === 'electrica' ? x.bike.rangeKm ? `<span class="nowrap">autonomía ${x.bike.rangeKm} km</span>` : '<span class="nowrap">autonomía según ritmo</span>' : `<span class="nowrap">${consumption(x.bike).toFixed(1).replace('.', ',')} l/100 km</span>`, better: items.every(x => x.bike.fuel === 'electrica') ? 'max' : items.some(x => x.bike.fuel === 'electrica') ? 'none' : 'min', delta: d => items.every(x => x.bike.fuel === 'electrica') ? `+${num(d)} km` : `−${d.toFixed(1).replace('.', ',')}` },
      { label: 'Mantenimiento', value: x => x.bike.maintenanceYear, format: x => `${num(x.bike.maintenanceYear)} €/año`, better: 'min', delta: d => `−${num(d)} €` },
    ] },
    { title: 'Ficha técnica', rows: [
      { label: 'Potencia', value: x => x.bike.power, format: x => powerLabel(x.bike), better: 'max', delta: d => `+${d} CV` },
      { label: 'Cilindrada', value: x => x.bike.cc, format: x => x.bike.fuel === 'electrica' ? 'eléctrica' : `${num(x.bike.cc)} cc`, better: 'none', delta: () => '' },
      { label: 'Asiento', value: x => x.bike.seatCm, format: x => `${x.bike.seatCm} cm`, better: 'min', delta: d => `−${d} cm` },
      { label: 'Peso', value: x => x.bike.weightKg, format: x => `${x.bike.weightKg} kg`, better: 'min', delta: d => `−${d} kg` },
    ] },
  ]
  const wins = items.map(() => 0)
  let hiddenRows = 0
  const renderedGroups = groups.map(g => {
    const rows = g.rows.map(r => {
      const vals = items.map(r.value)
      const bestVal = r.better === 'min' ? Math.min(...vals) : Math.max(...vals)
      const worstVal = r.better === 'min' ? Math.max(...vals) : Math.min(...vals)
      const unique = r.better !== 'none' && vals.filter(v => v === bestVal).length === 1 && bestVal !== worstVal
      // El veredicto cuenta todas las filas, también las que Solo diferencias
      // oculta: activar el filtro no debe cambiar quién gana apartados.
      if (unique) wins[vals.indexOf(bestVal)]++
      if (compareOnlyDiff && vals.every(v => v === vals[0])) { hiddenRows++; return '' }
      return `<tr><th scope="row">${r.label}</th>${items.map((x, i) => { const isBest = unique && vals[i] === bestVal; return `<td class="${isBest ? 'best' : ''}">${r.format(x)}${isBest ? `<span class="compare-delta">${r.delta(Math.abs(worstVal - bestVal))}</span>` : ''}</td>` }).join('')}</tr>`
    }).filter(Boolean)
    // Sin cabeceras huérfanas: un grupo sin filas visibles no se pinta.
    return rows.length ? `<tr class="compare-group"><th colspan="${items.length + 1}">${g.title}</th></tr>` + rows.join('') : ''
  }).join('')
  const body = renderedGroups || `<tr class="compare-empty"><td colspan="${items.length + 1}">Coinciden en todo lo comparado. Desactiva Solo diferencias para ver la tabla completa.</td></tr>`
  const total = wins.reduce((a, b) => a + b, 0)
  const sectionLeader = wins.indexOf(Math.max(...wins)); const leader = 0; const sectionNote = sectionLeader === 0 ? '' : `<p class="compare-note">Nota de apartados: ${items[sectionLeader].name} gana más filas de esta tabla (${wins[sectionLeader]}/${total}), pero la ganadora del ranking es ${items[0].name} (nº 1), porque el ranking también pondera tus respuestas y las ventas en España, no solo estos apartados.</p>`
  const verdict = total > 0 && wins.filter(w => w === wins[leader]).length === 1 && wins[leader] >= 2 ? `<p class="compare-verdict"><strong>${items[leader].name}</strong> gana en ${wins[leader]}/${total} apartados</p>` : ''
  const sort = `<div class="compare-controls"><label class="compare-check"><input type="checkbox" data-compare-diff ${compareOnlyDiff ? 'checked' : ''}><span class="compare-check-label">Solo diferencias</span>${compareOnlyDiff && hiddenRows ? `<span class="compare-hidden-note">filas iguales ocultas: ${hiddenRows}</span>` : ''}</label>${withSort ? `<label class="compare-sort">Ordenar por<select data-compare-sort>${[['encaje', 'Encaje'], ['precio', 'Precio'], ['consumo', 'Consumo'], ['potencia', 'Potencia'], ['peso', 'Peso']].map(([v, l]) => `<option value="${v}" ${compareSort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}</div>`
  return `${verdict}${sectionNote}${sort}<div class="table-wrap"><table class="compare-table cols-${items.length}"><colgroup><col class="compare-col-label">${items.map(() => '<col>').join('')}</colgroup><thead><tr><th></th>${items.map((x, i) => `<th scope="col" class="${x.rank === 1 ? 'leader' : ''}" data-rank="${x.rank ?? i + 1}"><span class="rank-chip">${x.rank ?? i + 1}</span> <strong>${x.name}</strong>${x.sub ? `<span class="compare-sub">${x.sub}</span>` : ''}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`
}
function compareTable(top: ReturnType<typeof scored>) {
  const items = sortedTop(top).map(x => ({ rank: top.indexOf(x) + 1, name: x.bike.name, sub: x.bike.secondHandOnly ? 'Solo segunda mano' : undefined, score: x.score, price: x.price, bike: x.bike }))
  return `<section class="compare" aria-label="Comparativa"><div class="compare-head"><h2>Comparativa</h2><button type="button" class="compare-full-btn" data-compare-full aria-label="Ver comparativa en pantalla completa">Pantalla completa</button></div>${compareHtml(items, true)}</section>`
}
function bindFavorites(rerender: () => void) { bindHome()
  app.querySelector<HTMLButtonElement>('[data-kit-interest]')?.addEventListener('click', e => { const btn = e.currentTarget as HTMLButtonElement; const use = btn.dataset.kitInterest!; if (localStorage.getItem('motoideal-kit-' + use) === '1') return; localStorage.setItem('motoideal-kit-' + use, '1'); void saveAnonymous('events', { type: 'kit-interest', model: use, lang: currentLang() }); btn.textContent = '✓ Interés registrado'; btn.setAttribute('aria-pressed', 'true'); btn.disabled = true })
  app.querySelector<HTMLButtonElement>('[data-compare-full]')?.addEventListener('click', () => {
    const section = app.querySelector<HTMLElement>('.compare'); if (!section) return
    const overlay = document.createElement('div'); overlay.className = 'compare-overlay'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-label', 'Comparativa en pantalla completa')
    overlay.innerHTML = `<button type="button" class="compare-close" aria-label="Cerrar pantalla completa">×</button><div class="compare-full">${section.innerHTML}</div>`
    document.body.appendChild(overlay); document.body.style.overflow = 'hidden'
    const close = () => { overlay.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    overlay.querySelector('.compare-close')?.addEventListener('click', close)
    overlay.querySelector<HTMLButtonElement>('[data-compare-full]')?.remove()
    overlay.querySelector('.compare-controls')?.remove()
    overlay.addEventListener('click', e => { if (e.target === overlay) close() })
    document.addEventListener('keydown', onKey)
    overlay.querySelector<HTMLButtonElement>('.compare-close')?.focus()
  })
  app.querySelectorAll<HTMLAnchorElement>('[data-event]').forEach(a => a.addEventListener('click', () => { void saveAnonymous('events', { type: a.dataset.event!, model: a.dataset.model ?? '', lang: currentLang() }) }))
  app.querySelector<HTMLSelectElement>('[data-compare-sort]')?.addEventListener('change', e => { const y = window.scrollY; compareSort = (e.currentTarget as HTMLSelectElement).value; rerender(); window.scrollTo(0, y) })
  app.querySelector<HTMLInputElement>('.compare [data-compare-diff]')?.addEventListener('change', e => { const y = window.scrollY; compareOnlyDiff = (e.currentTarget as HTMLInputElement).checked; rerender(); window.scrollTo(0, y) })
  app.querySelectorAll<HTMLButtonElement>('[data-price-alert]').forEach(btn => btn.onclick = async () => { const name = btn.dataset.priceAlert!; const active = !priceAlerts.has(name); if (active) priceAlerts.add(name); else priceAlerts.delete(name); localStorage.setItem('motoideal-price-alerts', JSON.stringify([...priceAlerts])); btn.classList.toggle('voted', active); btn.setAttribute('aria-pressed', String(active)); btn.textContent = active ? '✓ Siguiendo precio' : 'Seguir precio'; if (active) { void saveAnonymous('events', { type: 'price-alert', model: name, lang: currentLang() }) } })
  document.querySelectorAll<HTMLFormElement>('[data-report-form]').forEach(form => form.addEventListener('submit', async event => { event.preventDefault(); const button = form.querySelector<HTMLButtonElement>('button[type="submit"]'); const status = form.querySelector<HTMLElement>('.report-status'); if (!button || button.disabled) return; const data = new FormData(form); button.disabled = true; status?.classList.remove('error'); if (status) status.textContent = ''; try { if (!analyticsEnabled) { if (status) status.textContent = 'Entorno de pruebas: aviso no enviado, no cuenta.'; return } const sent = await saveAnonymous('reports', { model: form.dataset.model || '', lang: currentLang(), type: String(form.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.value || 'otro'), message: String(data.get('message') || '').trim().slice(0, 200) }); if (!sent) throw new Error('report-not-sent'); if (status) status.textContent = '✓ Aviso enviado, gracias'; form.reset(); button.textContent = 'Enviar otro aviso' } catch { if (status) { status.textContent = 'No se pudo enviar. Inténtalo otra vez.'; status.classList.add('error') } } finally { button.disabled = false } }))
  app.querySelectorAll<HTMLButtonElement>('[data-vote]').forEach(btn => btn.addEventListener('click', async () => {
    const name = btn.dataset.vote!
    const nowVoted = !voted.has(name)
    if (nowVoted) voted.add(name); else voted.delete(name)
    localStorage.setItem('motoideal-voted', JSON.stringify([...voted]))
    btn.classList.toggle('voted', nowVoted)
    btn.setAttribute('aria-pressed', String(nowVoted))
    btn.textContent = nowVoted ? '¿Te encaja? ✓ Votada' : '¿Te encaja? Votar'
    if (!nowVoted || voteSent.has(name)) return
    voteSent.add(name)
    localStorage.setItem('motoideal-vote-sent', JSON.stringify([...voteSent]))
    // El voto se guarda en Firestore; sin contador público de terceros.
    void saveAnonymous('votes', { model: name, lang: currentLang() })
  }))
  app.querySelectorAll<HTMLButtonElement>('[data-fav]').forEach(btn => btn.addEventListener('click', () => {
    const name = btn.dataset.fav!
    const adding = !favorites.has(name); adding ? favorites.add(name) : favorites.delete(name); if (adding) void saveAnonymous('events', { type: 'favorite', model: name, lang: currentLang() })
    localStorage.setItem('motoideal-favorites', JSON.stringify([...favorites]))
    rerender()
  }))
}
let testSaved = false
function showResult(secondHand = answers.condition === 'Segunda mano', limit = 3) {
  // Si con el presupuesto elegido no salen 3 opciones visibles, se amplía
  // primero el máximo un 10 % y se avisa en pantalla. El carnet no se toca
  // nunca y la altura no se flexibiliza antes que el presupuesto.
  const visibleOf = (list: ReturnType<typeof scored>) => list.filter((r, i) => i === 0 || styleFilter !== 'Todos' || brandFilter !== 'Todas' || r.score >= Math.max(50, list[0].score - 22))
  let all = scored(secondHand)
  let budgetExpanded = false
  if (visibleOf(all).length < 3 && budgetMax < 40000) {
    const expanded = scored(secondHand, Math.round(budgetMax * 1.1))
    if (visibleOf(expanded).length > visibleOf(all).length) { all = expanded; budgetExpanded = true }
  }
  const top = visibleOf(all).slice(0, limit)
  if (!testSaved) {
    testSaved = true
    void saveAnonymous('tests', { ...answers, budgetMin, budgetMax, top: top.slice(0, 3).map(r => r.bike.name).join(' | '), lang: currentLang() })
  }
  const budgetNotice = budgetExpanded ? `<p class="note" role="status">Con tu presupuesto salían menos de 3 opciones: hemos ampliado el máximo un 10 % y marcamos en cada tarjeta cuánto se pasa.</p>` : ''
  localStorage.setItem('motoideal-result', JSON.stringify({ answers, secondHand, limit, budgetMin, budgetMax, top: top.map(x => x.bike.name), savedAt: Date.now() }))
  const brands = ['Todas', ...new Set(bikes.map(b => brandOf(b.name)))].sort((a, b) => a === 'Todas' ? -1 : b === 'Todas' ? 1 : a.localeCompare(b, 'es'))
  if (styleFilter !== 'Todos' && all.length === 0) {
    app.innerHTML = `<main>${homeBtn}
      <h1>Sin resultados${secondHand ? ' de segunda mano' : ''}</h1>
      <div class="filters"><label class="brand-filter">Marca <select id="brand">${brands.map(br => `<option ${br === brandFilter ? 'selected' : ''}>${br}</option>`).join('')}</select></label></div><div class="style-row" role="group" aria-label="Estilo">${STYLES.map(st => `<button type="button" class="style-btn${st === styleFilter ? ' active' : ''}" data-style="${st}" aria-pressed="${st === styleFilter}">${st}</button>`).join('')}</div>
      <section class="empty-results" role="status" aria-live="polite">
        <h2>Sin resultados con ese estilo para tu test</h2>
        <p>Prueba con otro estilo o vuelve a Todos para ver tu top 3.</p>
        <button type="button" id="clear-style" class="primary">Volver a Todos</button>
      </section>
      <div class="options result-actions">
        ${repeatBtn}
        <button id="back" class="back">← Atrás</button>
      </div>
      <p class="note">Precios y costes orientativos, actualizados en cada revisión del catálogo.</p>
      <footer class="note">Creado por José María Holgado Carrasco</footer><nav class="legal-links" aria-label="Legal"><a href="mailto:motoideal.online@outlook.com">Contacto</a> · <a href="aviso-legal.html">Aviso legal</a> · <a href="privacidad.html">Privacidad</a> · <a href="cookies.html">Cookies</a></nav>
    </main>`
    bindFavorites(() => showResult(secondHand))
    bindRepeat()
    document.querySelector('#clear-style')?.addEventListener('click', () => { styleFilter = 'Todos'; showResult(secondHand) })
    document.querySelector('#brand')?.addEventListener('change', e => { brandFilter = (e.target as HTMLSelectElement).value; showResult(secondHand) })
    app.querySelectorAll<HTMLButtonElement>('[data-style]').forEach(btn => btn.addEventListener('click', () => { styleFilter = btn.dataset.style!; showResult(secondHand) }))
    document.querySelector('#back')?.addEventListener('click', () => { step = questions.length - 1; showQuestion() })
    return
  }
  if (top.length < 3 && !secondHand) {
    app.innerHTML = `<main>${homeBtn}
      <h1>Con ese presupuesto, ${top.length === 1 ? 'nueva solo hay 1' : `nuevas solo hay ${top.length}`}</h1>
      <div class="filters"><label class="brand-filter">Marca <select id="brand">${brands.map(br => `<option ${br === brandFilter ? 'selected' : ''}>${br}</option>`).join('')}</select></label></div><div class="style-row" role="group" aria-label="Estilo">${STYLES.map(st => `<button type="button" class="style-btn${st === styleFilter ? ' active' : ''}" data-style="${st}" aria-pressed="${st === styleFilter}">${st}</button>`).join('')}</div>
      ${budgetNotice}
      <div class="cards">${top.map((x, i) => card(x.bike, i, x.score, x.price, false)).join('')}</div>
      <p>¿Quieres que busque también de segunda mano? Ahí seguro que hay más.</p>
      <button id="back" class="back">← Atrás</button>
      <div class="options"><button id="used">Sí, segunda mano</button><button id="new">No, la prefiero estrenar</button></div>
    </main>`
    bindFavorites(() => showResult(secondHand))
    document.querySelector('#brand')?.addEventListener('change', e => { brandFilter = (e.target as HTMLSelectElement).value; showResult(secondHand) })
    app.querySelectorAll<HTMLButtonElement>('[data-style]').forEach(btn => btn.addEventListener('click', () => { styleFilter = btn.dataset.style!; showResult(secondHand) }))
    document.querySelector('#back')?.addEventListener('click', () => { step = questions.length - 1; showQuestion() })
    document.querySelector('#used')?.addEventListener('click', () => showResult(true))
    document.querySelector('#new')?.addEventListener('click', () => location.reload())
    return
  }
  const shareUrl = location.origin + location.pathname + String.fromCharCode(63) + new URLSearchParams({ ...answers, lang: currentLang() }).toString()
  const shareMessages: Record<string, [string, string]> = { es: ['Mi top 3 en MotoIdeal', 'Haz tu test'], en: ['My top 3 on MotoIdeal', 'Take your quiz'], fr: ['Mon top 3 sur MotoIdeal', 'Faites votre test'], pt: ['O meu top 3 no MotoIdeal', 'Faça o seu teste'], de: ['Meine Top 3 bei MotoIdeal', 'Mach deinen Test'], it: ['La mia top 3 su MotoIdeal', 'Fai il tuo test'] }
  const shareMessage = shareMessages[currentLang()] ?? shareMessages.es
  const shareText = encodeURIComponent(`${shareMessage[0]}: ${top.map(x => x.bike.name).join(', ')}. ${shareMessage[1]}: ${shareUrl}`)
  app.innerHTML = `<main>${homeBtn}
    <h1>Tu top ${top.length}${secondHand ? ' de segunda mano' : ''}</h1>
    <div class="filters"><label class="brand-filter">Marca <select id="brand">${brands.map(br => `<option ${br === brandFilter ? 'selected' : ''}>${br}</option>`).join('')}</select></label></div><div class="style-row" role="group" aria-label="Estilo">${STYLES.map(st => `<button type="button" class="style-btn${st === styleFilter ? ' active' : ''}" data-style="${st}" aria-pressed="${st === styleFilter}">${st}</button>`).join('')}</div>
    ${budgetNotice}
    <div class="cards">${top.map((x, i) => card(x.bike, i, x.score, x.price, secondHand)).join('')}</div>
    ${top.length > 1 ? compareTable(top) : ''}
    <div class="options result-actions">
      ${all.length > limit ? '<button id="more">Ver más sugerencias</button>' : ''}
      ${repeatBtn}
    </div>
    ${kitBlock()}
    <div class="options">
      <a class="button" data-event="share-whatsapp" data-model="${top[0]?.bike.name ?? ''}" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${shareText}">Compartir por WhatsApp</a>
      <a class="button" target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?q=rutas+en+moto+cerca+de+mi">Rutas en moto cerca de ti</a>
      <button id="back" class="back">← Atrás</button>
    </div>
    <p class="note">Precios y costes orientativos, actualizados en cada revisión del catálogo.</p>
    <footer class="note">Creado por José María Holgado Carrasco</footer><nav class="legal-links" aria-label="Legal"><a href="mailto:motoideal.online@outlook.com">Contacto</a> · <a href="aviso-legal.html">Aviso legal</a> · <a href="privacidad.html">Privacidad</a> · <a href="cookies.html">Cookies</a></nav>
  </main>`
  bindFavorites(() => showResult(secondHand, limit))
  bindRepeat()
  document.querySelector('#back')?.addEventListener('click', () => { step = questions.length - 1; showQuestion() })
  document.querySelector('#more')?.addEventListener('click', () => showResult(secondHand, limit + 3))
  document.querySelector('#brand')?.addEventListener('change', e => { brandFilter = (e.target as HTMLSelectElement).value; showResult(secondHand) })
    app.querySelectorAll<HTMLButtonElement>('[data-style]').forEach(btn => btn.addEventListener('click', () => { styleFilter = btn.dataset.style!; showResult(secondHand) }))
}


const priceAlerts = new Set<string>(JSON.parse(localStorage.getItem('motoideal-price-alerts') ?? '[]'))
const LANGS: Record<string, { flag: string; label: string; title: string; description: string }> = { es: { flag: '🇪🇸', label: 'Español', title: 'MotoIdeal · Tu moto ideal en 1 minuto', description: 'Encuentra tu moto ideal con un test rápido y anónimo.' }, en: { flag: '🇬🇧', label: 'English', title: 'MotoIdeal · Your ideal motorbike in 1 minute', description: 'Find your ideal motorbike with a quick anonymous quiz.' }, fr: { flag: '🇫🇷', label: 'Français', title: 'MotoIdeal · Votre moto idéale en 1 minute', description: 'Trouvez votre moto idéale avec un test rapide et anonyme.' }, pt: { flag: '🇵🇹', label: 'Português', title: 'MotoIdeal · A sua moto ideal em 1 minuto', description: 'Encontre a sua moto ideal com um teste rápido e anónimo.' }, de: { flag: '🇩🇪', label: 'Deutsch', title: 'MotoIdeal · Dein ideales Motorrad in 1 Minute', description: 'Finde dein ideales Motorrad mit einem schnellen anonymen Test.' }, it: { flag: '🇮🇹', label: 'Italiano', title: 'MotoIdeal · La tua moto ideale in 1 minuto', description: 'Trova la tua moto ideale con un test rapido e anonimo.' } }
const I18N: Record<string, string[]> = { '¿Qué moto se adapta a ti?': ['Which motorbike fits you?', 'Quelle moto vous convient ?', 'Que moto se adapta a si?', 'Welches Motorrad passt zu dir?', 'Quale moto fa per te?'], 'según carnet, experiencia, altura, uso y presupuesto': ['based on licence, experience, height, use and budget', 'selon le permis, l’expérience, la taille, l’usage et le budget', 'segundo carta, experiência, altura, uso e orçamento', 'nach Führerschein, Erfahrung, Größe, Nutzung und Budget', 'in base a patente, esperienza, altezza, uso e budget'], 'Tu top 3 de la misma familia, con porcentaje de encaje y consumo estimado': ['Your top 3 from the same family, with fit percentage and estimated consumption', 'Votre top 3 de la même famille, avec pourcentage d’adéquation et consommation estimée', 'O seu top 3 da mesma família, com percentagem de adequação e consumo estimado', 'Deine Top 3 aus derselben Familie, mit Passung in Prozent und geschätztem Verbrauch', 'La tua top 3 della stessa famiglia, con percentuale di compatibilità e consumo stimato'], 'de test': ['quiz', 'de test', 'de teste', 'Test', 'di test'], 'modelos': ['models', 'modèles', 'modelos', 'Modelle', 'modelli'], 'marcas': ['brands', 'marques', 'marcas', 'Marken', 'marche'], 'Top 3 de la': ['Top 3 from the', 'Top 3 de la', 'Top 3 da', 'Top 3 aus der', 'Top 3 della'], 'misma familia': ['same family', 'même famille', 'mesma família', 'gleichen Familie', 'stessa famiglia'], 'Tu moto ideal en 1 minuto': ['Your ideal motorbike in 1 minute', 'Votre moto idéale en 1 minute', 'A sua moto ideal em 1 minuto', 'Dein ideales Motorrad in 1 Minute', 'La tua moto ideale in 1 minuto'], 'Deja de mirar anuncios. Tu moto ideal en 1 minuto, según tu carnet, tu altura y tu bolsillo': ['Stop scrolling adverts. Your ideal motorbike in 1 minute, based on your licence, your height and your budget', 'Arrêtez de regarder les annonces. Votre moto idéale en 1 minute, selon votre permis, votre taille et votre budget', 'Pare de ver anúncios. A sua moto ideal em 1 minuto, segundo a sua carta, a sua altura e o seu orçamento', 'Hör auf, Anzeigen zu durchsuchen. Dein ideales Motorrad in 1 Minute, nach deinem Führerschein, deiner Größe und deinem Budget', 'Smetti di guardare annunci. La tua moto ideale in 1 minuto, in base alla tua patente, alla tua altezza e al tuo budget'], 'Empezar mi test, 1 minuto': ['Start my quiz, 1 minute', 'Commencer mon test, 1 minute', 'Começar o meu teste, 1 minuto', 'Meinen Test starten, 1 Minute', 'Inizia il mio test, 1 minuto'], 'moteros ya han hecho el test': ['riders have already taken the quiz', 'motards ont déjà fait le test', 'motociclistas já fizeram o teste', 'Motorradfahrer haben den Test schon gemacht', 'motociclisti hanno già fatto il test'], 'Buscar un modelo': ['Search a model', 'Rechercher un modèle', 'Procurar um modelo', 'Modell suchen', 'Cerca un modello'], 'Modelo': ['Model', 'Modèle', 'Modelo', 'Modell', 'Modello'], 'Comparar dos motos': ['Compare two motorbikes', 'Comparer deux motos', 'Comparar duas motos', 'Zwei Motorräder vergleichen', 'Confronta due moto'], 'Primera moto': ['First motorbike', 'Première moto', 'Primeira moto', 'Erstes Motorrad', 'Prima moto'], 'Segunda moto': ['Second motorbike', 'Deuxième moto', 'Segunda moto', 'Zweites Motorrad', 'Seconda moto'], 'Comparar': ['Compare', 'Comparer', 'Comparar', 'Vergleichen', 'Confronta'], 'Recuperar último resultado': ['Recover last result', 'Récupérer le dernier résultat', 'Recuperar último resultado', 'Letztes Ergebnis abrufen', 'Recupera ultimo risultato'], 'Sin resultados en el catálogo.': ['No results in the catalogue.', 'Aucun résultat dans le catalogue.', 'Sem resultados no catálogo.', 'Keine Treffer im Katalog.', 'Nessun risultato nel catalogo.'], 'Privacidad: guardamos tus respuestas, votos e interés en kits de forma anónima, sin nombre ni correo, solo para mejorar las recomendaciones.': ['Privacy: we store your answers and votes anonymously, with no name or email, only to improve recommendations.', 'Confidentialité : nous conservons vos réponses et votes de façon anonyme, sans nom ni e-mail, uniquement pour améliorer les recommandations.', 'Privacidade: guardamos as suas respostas e votos de forma anónima, sem nome nem e-mail, apenas para melhorar as recomendações.', 'Datenschutz: Wir speichern deine Antworten und Stimmen anonym, ohne Name oder E-Mail, nur zur Verbesserung der Empfehlungen.', 'Privacy: conserviamo le tue risposte e i voti in modo anonimo, senza nome né e-mail, solo per migliorare i consigli.'], 'Creado por': ['Created by', 'Créé par', 'Criado por', 'Erstellt von', 'Creato da'], 'Paso': ['Step', 'Étape', 'Passo', 'Schritt', 'Passo'], 'Desde': ['From', 'De', 'Desde', 'Von', 'Da'], 'Hasta': ['To', 'À', 'Até', 'Bis', 'A'], 'Enlace copiado': ['Link copied', 'Lien copié', 'Ligação copiada', 'Link kopiert', 'Link copiato'], 'Atrás': ['Back', 'Retour', 'Voltar', 'Zurück', 'Indietro'], 'Siguiente': ['Next', 'Suivant', 'Seguinte', 'Weiter', 'Avanti'], 'Ver resultados': ['See results', 'Voir les résultats', 'Ver resultados', 'Ergebnisse ansehen', 'Vedi risultati'], '¿Qué carnet tienes?': ['Which licence do you have?', 'Quel permis avez-vous ?', 'Que carta tem?', 'Welchen Führerschein hast du?', 'Che patente hai?'], '¿Cuánta experiencia tienes?': ['How much experience do you have?', 'Quelle expérience avez-vous ?', 'Quanta experiência tem?', 'Wie viel Erfahrung hast du?', 'Quanta esperienza hai?'], '¿Cuánto mides?': ['How tall are you?', 'Combien mesurez-vous ?', 'Quanto mede?', 'Wie groß bist du?', 'Quanto sei alto?'], '¿Qué uso le vas a dar?': ['What will you use it for?', 'Quel usage en ferez-vous ?', 'Que uso lhe vai dar?', 'Wofür wirst du es nutzen?', 'Che uso ne farai?'], '¿Cuántos kilómetros al año?': ['How many kilometres a year?', 'Combien de kilomètres par an ?', 'Quantos quilómetros por ano?', 'Wie viele Kilometer pro Jahr?', 'Quanti chilometri all’anno?'], '¿Presupuesto?': ['Budget?', 'Budget ?', 'Orçamento?', 'Budget?', 'Budget?'], '¿Nueva o de segunda mano?': ['New or used?', 'Neuve ou d’occasion ?', 'Nova ou usada?', 'Neu oder gebraucht?', 'Nuova o usata?'], '¿Irás con acompañante?': ['Will you ride with a passenger?', 'Roulerez-vous avec un passager ?', 'Vai andar com acompanhante?', 'Fährst du mit Beifahrer?', 'Andrai con un passeggero?'], '¿Qué cilindrada prefieres?': ['Which engine size do you prefer?', 'Quelle cylindrée préférez-vous ?', 'Que cilindrada prefere?', 'Welchen Hubraum bevorzugst du?', 'Che cilindrata preferisci?'], '¿Necesitas maletas o baúl?': ['Do you need panniers or a top box?', 'Avez-vous besoin de valises ou d’un top-case ?', 'Precisa de malas ou top case?', 'Brauchst du Koffer oder Topcase?', 'Hai bisogno di borse o bauletto?'], 'B (coche)': ['B (car)', 'B (voiture)', 'B (carro)', 'B (Auto)', 'B (auto)'], 'Empiezo ahora': ['Just starting', 'Je débute', 'Estou a começar', 'Ich fange gerade an', 'Sto iniziando ora'], '1 a 3 años': ['1 to 3 years', '1 à 3 ans', '1 a 3 anos', '1 bis 3 Jahre', 'Da 1 a 3 anni'], 'Más de 3 años': ['More than 3 years', 'Plus de 3 ans', 'Mais de 3 anos', 'Mehr als 3 Jahre', 'Più di 3 anni'], 'Ciudad': ['City', 'Ville', 'Cidade', 'Stadt', 'Città'], 'Viajes': ['Trips', 'Voyages', 'Viagens', 'Reisen', 'Viaggi'], 'Campo': ['Off-road', 'Tout-terrain', 'Campo', 'Gelände', 'Fuoristrada'], 'Carretera': ['Road', 'Route', 'Estrada', 'Straße', 'Strada'], 'Mixto': ['Mixed', 'Mixte', 'Misto', 'Gemischt', 'Misto'], 'Nueva': ['New', 'Neuve', 'Nova', 'Neu', 'Nuova'], 'Segunda mano': ['Used', 'Occasion', 'Usada', 'Gebraucht', 'Usata'], 'Solo segunda mano': ['Used only', 'Occasion uniquement', 'Só usada', 'Nur gebraucht', 'Solo usata'], 'Me da igual': ['Either', 'Peu importe', 'Tanto faz', 'Egal', 'Indifferente'], 'Solo': ['Solo', 'Seul', 'Sozinho', 'Alleine', 'Da solo'], 'Con acompañante': ['With a passenger', 'Avec passager', 'Com acompanhante', 'Mit Beifahrer', 'Con passeggero'], 'Sí, segunda mano': ['Yes, used', 'Oui, occasion', 'Sim, usada', 'Ja, gebraucht', 'Sì, usata'], 'No, la prefiero estrenar': ['No, I prefer brand new', 'Non, je la préfère neuve', 'Não, prefiro nova', 'Nein, lieber neu', 'No, la preferisco nuova'], 'Sí': ['Yes', 'Oui', 'Sim', 'Ja', 'Sì'], 'No': ['No', 'Non', 'Não', 'Nein', 'No'], 'Con ese presupuesto, nueva solo hay 1': ['With that budget, there is only 1 new one', 'Avec ce budget, il n’y en a qu’une neuve', 'Com esse orçamento, nova só há 1', 'Mit diesem Budget gibt es nur 1 neue', 'Con quel budget, nuova ce n’è solo 1'], 'Con ese presupuesto, nuevas solo hay': ['With that budget, there are only this many new ones:', 'Avec ce budget, en neuves il n’y en a que', 'Com esse orçamento, novas só há', 'Mit diesem Budget gibt es nur so viele neue:', 'Con quel budget, nuove ce ne sono solo'], '¿Quieres que busque también de segunda mano? Ahí seguro que hay más.': ['Shall I also look at used ones? There will surely be more.', 'Voulez-vous que je cherche aussi en occasion ? Il y en aura sûrement plus.', 'Quer que procure também usadas? Certamente há mais.', 'Soll ich auch gebrauchte suchen? Da gibt es sicher mehr.', 'Vuoi che cerchi anche usate? Sicuramente ce ne sono di più.'], 'Marca': ['Brand', 'Marque', 'Marca', 'Marke', 'Marca'], 'Todas': ['All', 'Toutes', 'Todas', 'Alle', 'Tutte'], 'Estilo': ['Style', 'Style', 'Estilo', 'Stil', 'Stile'], 'Todos': ['All', 'Tous', 'Todos', 'Alle', 'Tutti'], 'Deportiva': ['Sport', 'Sportive', 'Desportiva', 'Sport', 'Sportiva'], 'Clásica': ['Classic', 'Classique', 'Clássica', 'Klassisch', 'Classica'], 'Tu top': ['Your top', 'Votre top', 'O seu top', 'Deine Top', 'La tua top'], 'de segunda mano': ['used', 'd’occasion', 'usadas', 'gebraucht', 'usate'], 'Comparativa': ['Comparison', 'Comparatif', 'Comparativo', 'Vergleich', 'Confronto'], 'Encaje': ['Fit', 'Adéquation', 'Adequação', 'Passung', 'Compatibilità'], 'Precio': ['Price', 'Prix', 'Preço', 'Preis', 'Prezzo'], 'Consumo': ['Consumption', 'Consommation', 'Consumo', 'Verbrauch', 'Consumo'], 'Consumo estimado': ['Estimated consumption', 'Consommation estimée', 'Consumo estimado', 'Geschätzter Verbrauch', 'Consumo stimato'], 'Potencia': ['Power', 'Puissance', 'Potência', 'Leistung', 'Potenza'], 'Asiento': ['Seat', 'Selle', 'Assento', 'Sitz', 'Sella'], 'Peso': ['Weight', 'Poids', 'Peso', 'Gewicht', 'Peso'], 'Mantenimiento': ['Maintenance', 'Entretien', 'Manutenção', 'Wartung', 'Manutenzione'], 'mejor': ['best', 'meilleur', 'melhor', 'beste', 'migliore'], '¿Te encaja? ✓ Votada': ['Does it fit you? ✓ Voted', 'Elle vous convient ? ✓ Votée', 'Serve para si? ✓ Votada', 'Passt sie zu dir? ✓ Gewählt', 'Fa per te? ✓ Votata'], '¿Te encaja? Votar': ['Does it fit you? Vote', 'Elle vous convient ? Voter', 'Serve para si? Votar', 'Passt sie zu dir? Abstimmen', 'Fa per te? Vota'], 'Seguir precio': ['Follow price', 'Suivre le prix', 'Seguir preço', 'Preis verfolgen', 'Segui prezzo'], '✓ Siguiendo precio': ['✓ Following price', '✓ Prix suivi', '✓ A seguir preço', '✓ Preis wird verfolgt', '✓ Prezzo seguito'], 'Buscar concesionario oficial': ['Search for an official dealer', 'Rechercher un concessionnaire officiel', 'Procurar concessionário oficial', 'Offiziellen Händler suchen', 'Cerca concessionario ufficiale'], 'Enviar otro aviso': ['Send another report', 'Envoyer un autre signalement', 'Enviar outro aviso', 'Weitere Meldung senden', 'Invia un’altra segnalazione'], 'No se pudo enviar. Inténtalo otra vez.': ['Could not send. Please try again.', 'Envoi impossible. Réessayez.', 'Não foi possível enviar. Tente outra vez.', 'Senden fehlgeschlagen. Bitte erneut versuchen.', 'Invio non riuscito. Riprova.'], 'Entorno de pruebas: aviso no enviado, no cuenta.': ['Test environment: report not sent, it does not count.', 'Environnement de test : signalement non envoyé, il ne compte pas.', 'Ambiente de teste: aviso não enviado, não conta.', 'Testumgebung: Meldung nicht gesendet, sie zählt nicht.', 'Ambiente di prova: segnalazione non inviata, non conta.'], 'Se guarda solo en este navegador. No enviamos correos ni avisos automáticos.': ['Saved only in this browser. We do not send emails or automatic alerts.', 'Enregistré uniquement dans ce navigateur. Nous n’envoyons ni e-mails ni alertes automatiques.', 'Guardado apenas neste navegador. Não enviamos e-mails nem avisos automáticos.', 'Nur in diesem Browser gespeichert. Wir senden keine E-Mails oder automatischen Alarme.', 'Salvato solo in questo browser. Non inviamo e-mail né avvisi automatici.'], 'Costes y detalles': ['Costs and details', 'Coûts et détails', 'Custos e detalhes', 'Kosten und Details', 'Costi e dettagli'], 'Seguro': ['Insurance', 'Assurance', 'Seguro', 'Versicherung', 'Assicurazione'], 'Revisión': ['Service', 'Révision', 'Revisão', 'Inspektion', 'Tagliando'], 'Equipamiento': ['Equipment', 'Équipement', 'Equipamento', 'Ausrüstung', 'Equipaggiamento'], 'Limitable a A2': ['Can be restricted to A2', 'Bridable en A2', 'Limitável a A2', 'Auf A2 drosselbar', 'Depotenziabile ad A2'], 'Guardar favorita': ['Save favourite', 'Enregistrer en favori', 'Guardar favorita', 'Als Favorit speichern', 'Salva preferita'], 'Favorita': ['Favourite', 'Favori', 'Favorita', 'Favorit', 'Preferita'], 'Compartir por WhatsApp': ['Share on WhatsApp', 'Partager sur WhatsApp', 'Partilhar no WhatsApp', 'Per WhatsApp teilen', 'Condividi su WhatsApp'], 'Copiar enlace de mi resultado': ['Copy my result link', 'Copier le lien de mon résultat', 'Copiar ligação do meu resultado', 'Link zu meinem Ergebnis kopieren', 'Copia link del mio risultato'], 'Descargar imagen de mi top 3': ['Download image of my top 3', 'Télécharger l’image de mon top 3', 'Transferir imagem do meu top 3', 'Bild meiner Top 3 herunterladen', 'Scarica immagine della mia top 3'], 'Rutas en moto cerca de ti': ['Motorbike routes near you', 'Itinéraires moto près de chez vous', 'Rotas de moto perto de si', 'Motorradrouten in deiner Nähe', 'Itinerari in moto vicino a te'], 'Ver más sugerencias': ['See more suggestions', 'Voir plus de suggestions', 'Ver mais sugestões', 'Mehr Vorschläge ansehen', 'Vedi altri suggerimenti'], 'Repetir': ['Start again', 'Recommencer', 'Repetir', 'Wiederholen', 'Ripeti'], 'Precios y costes orientativos, actualizados en cada revisión del catálogo': ['Indicative prices and costs, updated at each catalogue review', 'Prix et coûts indicatifs, mis à jour à chaque révision du catalogue', 'Preços e custos orientativos, atualizados em cada revisão do catálogo', 'Richtpreise und -kosten, bei jeder Katalogprüfung aktualisiert', 'Prezzi e costi indicativi, aggiornati a ogni revisione del catalogo'], 'votos': ['votes', 'votes', 'votos', 'Stimmen', 'voti'], '/año': ['/year', '/an', '/ano', '/Jahr', '/anno'], 'Idioma': ['Language', 'Langue', 'Idioma', 'Sprache', 'Lingua'], 'Solo diferencias': ['Differences only', 'Différences uniquement', 'Só diferenças', 'Nur Unterschiede', 'Solo differenze'], 'Ordenar por': ['Sort by', 'Trier par', 'Ordenar por', 'Sortieren nach', 'Ordina per'], 'Resumen': ['Summary', 'Résumé', 'Resumo', 'Zusammenfassung', 'Riepilogo'], 'Costes': ['Costs', 'Coûts', 'Custos', 'Kosten', 'Costi'], 'Ficha técnica': ['Specifications', 'Fiche technique', 'Ficha técnica', 'Technische Daten', 'Scheda tecnica'], 'Cilindrada': ['Engine size', 'Cylindrée', 'Cilindrada', 'Hubraum', 'Cilindrata'], 'gana en': ['wins', 'gagne', 'vence em', 'gewinnt in', 'vince in'], 'apartados': ['categories', 'catégories', 'categorias', 'Kategorien', 'categorie'], 'Pantalla completa': ['Full screen', 'Plein écran', 'Ecrã inteiro', 'Vollbild', 'Schermo intero'], '¿Gasolina o eléctrica?': ['Petrol or electric?', 'Essence ou électrique ?', 'Gasolina ou elétrica?', 'Benzin oder elektrisch?', 'Benzina o elettrica?'], 'Elige primero el combustible y después el uso.': ['Choose the fuel first, then the use.', 'Choisissez d’abord le carburant, puis l’usage.', 'Escolha primeiro o combustível e depois o uso.', 'Wähle zuerst den Kraftstoff und dann die Nutzung.', 'Scegli prima il carburante e poi l’uso.'], 'filas iguales ocultas:': ['identical rows hidden:', 'lignes identiques masquées :', 'linhas iguais ocultas:', 'gleiche Zeilen ausgeblendet:', 'righe uguali nascoste:'], 'Coinciden en todo lo comparado. Desactiva Solo diferencias para ver la tabla completa.': ['They match in everything compared. Turn off Differences only to see the full table.', 'Elles coïncident sur tout ce qui est comparé. Désactivez Différences uniquement pour voir le tableau complet.', 'Coincidem em tudo o que é comparado. Desative Só diferenças para ver a tabela completa.', 'Sie stimmen in allem Verglichenen überein. Schalte Nur Unterschiede aus, um die ganze Tabelle zu sehen.', 'Coincidono in tutto ciò che è confrontato. Disattiva Solo differenze per vedere la tabella completa.'], 'Contacto': ['Contact', 'Contact', 'Contacto', 'Kontakt', 'Contatto'], 'Aviso legal': ['Legal notice', 'Mentions légales', 'Aviso legal', 'Impressum', 'Avviso legale'], 'Privacidad': ['Privacy', 'Confidentialité', 'Privacidade', 'Datenschutz', 'Privacy'], 'Cookies': ['Cookies', 'Cookies', 'Cookies', 'Cookies', 'Cookie'], }
Object.assign(I18N, {
  'Supera tu presupuesto en': ['Over your budget by', 'Dépasse votre budget de', 'Acima do seu orçamento em', 'Über deinem Budget um', 'Sopra il tuo budget di'],
  'Con tu presupuesto salían menos de 3 opciones: hemos ampliado el máximo un 10 % y marcamos en cada tarjeta cuánto se pasa.': ['Fewer than 3 options fitted your budget: we raised the maximum by 10% and mark on each card how far over it goes.', 'Moins de 3 options tenaient dans votre budget : nous avons relevé le maximum de 10 % et indiquons sur chaque carte le dépassement.', 'Menos de 3 opções cabiam no seu orçamento: aumentámos o máximo em 10 % e marcamos em cada cartão quanto passa.', 'Weniger als 3 Optionen passten in dein Budget: Wir haben das Maximum um 10 % erhöht und markieren auf jeder Karte, wie weit sie darüber liegt.', 'Meno di 3 opzioni rientravano nel tuo budget: abbiamo alzato il massimo del 10% e segniamo su ogni scheda di quanto lo supera.'],
  'Sin resultados con ese estilo para tu test': ['No results in that style for your quiz', 'Aucun résultat dans ce style pour votre test', 'Sem resultados nesse estilo para o seu teste', 'Keine Ergebnisse in diesem Stil für deinen Test', 'Nessun risultato in questo stile per il tuo test'],
  'Prueba con otro estilo o vuelve a Todos para ver tu top 3.': ['Try another style or go back to All to see your top 3.', 'Essayez un autre style ou revenez à Tous pour voir votre top 3.', 'Experimente outro estilo ou volte a Todos para ver o seu top 3.', 'Probiere einen anderen Stil oder gehe zurück zu Alle, um deine Top 3 zu sehen.', 'Prova un altro stile o torna a Tutti per vedere la tua top 3.'],
  'Volver a Todos': ['Back to All', 'Revenir à Tous', 'Voltar a Todos', 'Zurück zu Alle', 'Torna a Tutti'],
})
Object.assign(I18N, {
  'Coche con 3 años: solo 125 cc.': ['Car licence for 3 years: 125 cc only.', 'Voiture depuis 3 ans : 125 cc seulement.', 'Carro há 3 anos: só 125 cc.', 'Auto seit 3 Jahren: nur 125 cc.', 'Auto da 3 anni: soltanto 125 cc.'],
  'Solo 125 cc, hasta 15 CV.': ['125 cc only, up to 15 hp.', '125 cc seulement, jusqu’à 15 ch.', 'Só 125 cc, até 15 cv.', 'Nur 125 cc, bis 15 PS.', 'Soltanto 125 cc, fino a 15 CV.'],
  'Hasta 47 CV o limitables.': ['Up to 47 hp or restrictable.', 'Jusqu’à 47 ch ou bridables.', 'Até 47 cv ou limitáveis.', 'Bis 47 PS oder drosselbar.', 'Fino a 47 CV o depotenziabili.'],
  'Sin límite de potencia.': ['Unlimited power.', 'Puissance sans limite.', 'Sem limite de potência.', 'Ohne Leistungsgrenze.', 'Senza limite di potenza.'],
  'Poca o ninguna experiencia real.': ['Little real experience so far.', 'Peu ou pas d’expérience réelle.', 'Pouca ou nenhuma experiência real.', 'Wenig oder gar keine echte Erfahrung.', 'Poca o nessuna esperienza reale.'],
  'Ya ruedo con soltura.': ['I already ride with confidence.', 'Je roule déjà à l’aise.', 'Já ando com à-vontade.', 'Ich fahre schon sicher.', 'Guido già con disinvoltura.'],
  'Años y kilómetros a la espalda.': ['Years and kilometres behind me.', 'Des années et des kilomètres au compteur.', 'Anos e quilómetros às costas.', 'Jahre und Kilometer im Gepäck.', 'Anni e chilometri alle spalle.'],
  'Asiento bajo y moto ligera.': ['Low seat and a light bike.', 'Selle basse et moto légère.', 'Assento baixo e moto leve.', 'Niedriger Sitz und leichtes Motorrad.', 'Sella bassa e moto leggera.'],
  'La mayoría de motos te valen.': ['Most bikes will suit you.', 'La plupart des motos vous iront.', 'A maioria das motos serve para si.', 'Die meisten Motorräder passen dir.', 'La maggior parte delle moto va bene.'],
  'Sin problema con trail altas.': ['Tall trail bikes are fine.', 'Aucun souci avec les trails hauts.', 'Sem problema com trails altas.', 'Hohe Trail-Motorräder sind kein Problem.', 'Nessun problema con le trail alte.'],
  'Necesitas espacio para las piernas.': ['You need legroom.', 'Il vous faut de la place pour les jambes.', 'Precisa de espaço para as pernas.', 'Du brauchst Beinfreiheit.', 'Ti serve spazio per le gambe.'],
  'Trabajo, recados y aparcar fácil.': ['Work, errands and easy parking.', 'Travail, courses et stationnement facile.', 'Trabalho, recados e estacionar fácil.', 'Arbeit, Besorgungen und leichtes Parken.', 'Lavoro, commissioni e parcheggio facile.'],
  'Kilómetros, maletas y pasajero.': ['Kilometres, luggage and a passenger.', 'Kilomètres, valises et passager.', 'Quilómetros, malas e passageiro.', 'Kilometer, Gepäck und Beifahrer.', 'Chilometri, borse e passeggero.'],
  'Tierra ligera, caminos y aventura.': ['Light dirt, tracks and adventure.', 'Terre légère, chemins et aventure.', 'Terra leve, caminhos e aventura.', 'Leichtes Gelände, Wege und Abenteuer.', 'Terra leggera, sterrati e avventura.'],
  'Curvas y puerto el fin de semana.': ['Twisties and mountain passes at weekends.', 'Virages et cols le week-end.', 'Curvas e serras ao fim de semana.', 'Kurven und Pässe am Wochenende.', 'Curve e passi nel fine settimana.'],
  'Ciudad entre semana, ruta el finde.': ['City on weekdays, rides at weekends.', 'Ville en semaine, balade le week-end.', 'Cidade na semana, passeio no fim de semana.', 'Stadt unter der Woche, Tour am Wochenende.', 'Città in settimana, giro nel weekend.'],
  'Uso ocasional, fines de semana.': ['Occasional use, some weekends.', 'Usage occasionnel, certains week-ends.', 'Uso ocasional, fins de semana.', 'Gelegentliche Nutzung, manche Wochenenden.', 'Uso occasionale, qualche weekend.'],
  'Uso normal de aficionado.': ['Typical enthusiast use.', 'Usage classique de passionné.', 'Uso típico de entusiasta.', 'Übliche Nutzung für Fans.', 'Uso tipico da appassionato.'],
  'La moto es parte de tu rutina.': ['The bike is part of your routine.', 'La moto fait partie de votre routine.', 'A moto faz parte da sua rotina.', 'Das Motorrad gehört zu deinem Alltag.', 'La moto fa parte della tua routine.'],
  'Vives sobre la moto.': ['You live on your bike.', 'Vous vivez sur votre moto.', 'Vive em cima da moto.', 'Du lebst auf dem Motorrad.', 'Vivi in sella alla moto.'],
  'Estrenarla tú, con garantía.': ['Brand new, with warranty.', 'À étrenner, avec garantie.', 'Estreá-la você, com garantia.', 'Neu, mit Garantie.', 'Da inaugurare tu, con garanzia.'],
  'Más moto por el mismo dinero.': ['More bike for the same money.', 'Plus de moto pour le même budget.', 'Mais moto pelo mesmo dinheiro.', 'Mehr Motorrad fürs gleiche Geld.', 'Più moto per gli stessi soldi.'],
  'Que gane la que mejor encaje.': ['Whichever fits best wins.', 'Que la mieux adaptée gagne.', 'Que vença a que melhor se adapta.', 'Es gewinnt, was am besten passt.', 'Vince quella più adatta a te.'],
  'La moto es para ti.': ['The bike is just for you.', 'La moto est pour vous seul.', 'A moto é só para si.', 'Das Motorrad ist nur für dich.', 'La moto è soltanto per te.'],
  'Importan asiento y comodidad.': ['Seat and comfort matter.', 'Selle et confort comptent.', 'Assento e conforto importam.', 'Sitz und Komfort zählen.', 'Contano sella e comodità.'],
  'Ligera, económica y fácil de llevar.': ['Light, cheap and easy to ride.', 'Légère, abordable et facile à conduire.', 'Leve, barata e fácil de conduzir.', 'Leicht, günstig und einfach zu fahren.', 'Leggera, economica e facile da guidare.'],
  'Equilibrio para empezar y viajar.': ['A balance for starting and touring.', 'Équilibre pour débuter et voyager.', 'Equilíbrio para começar e viajar.', 'Balance zum Anfangen und Reisen.', 'Equilibrio per iniziare e viaggiare.'],
  'Potencia de sobra para todo.': ['Plenty of power for everything.', 'Puissance largement suffisante.', 'Potência de sobra para tudo.', 'Mehr als genug Leistung für alles.', 'Potenza più che sufficiente.'],
  'Solo aptas para tu A2.': ['A2-suitable bikes only.', 'Uniquement adaptées à votre A2.', 'Só aptas para a sua A2.', 'Nur für deinen A2 geeignet.', 'Soltanto adatte alla tua A2.'],
  'Máxima potencia y presencia.': ['Maximum power and presence.', 'Puissance et présence maximales.', 'Potência e presença máximas.', 'Maximale Leistung und Präsenz.', 'Massima potenza e presenza.'],
  'Que encaje con tu carnet y uso.': ['Whatever fits your licence and use.', 'Ce qui convient à votre permis et usage.', 'O que se adapta à sua carta e uso.', 'Was zu Führerschein und Nutzung passt.', 'Quella adatta a patente e uso.'],
  'Maletas o baúl para cargar.': ['Panniers or top box for carrying.', 'Valises ou top-case pour charger.', 'Malas ou top case para carregar.', 'Koffer oder Topcase zum Beladen.', 'Borse o bauletto per caricare.'],
  'Con mochila vas sobrado.': ['A backpack is plenty.', 'Un sac à dos suffit largement.', 'Com mochila chega e sobra.', 'Mit Rucksack reicht es locker.', 'Con lo zaino basta e avanza.'],
})

Object.assign(I18N, {
  '¿Scooter automática o moto de marchas?': ['Automatic scooter or geared motorbike?', 'Scooter automatique ou moto à vitesses ?', 'Scooter automática ou moto com mudanças?', 'Automatikroller oder Motorrad mit Schaltung?', 'Scooter automatico o moto con le marce?'],
  'Scooter automática': ['Automatic scooter', 'Scooter automatique', 'Scooter automática', 'Automatikroller', 'Scooter automatico'],
  'Moto de marchas': ['Geared motorbike', 'Moto à vitesses', 'Moto com mudanças', 'Motorrad mit Schaltung', 'Moto con le marce'],
  'Sin marchas, hueco bajo el asiento.': ['No gears, storage under the seat.', 'Sans vitesses, coffre sous la selle.', 'Sem mudanças, arrumação debaixo do assento.', 'Keine Schaltung, Stauraum unter dem Sitz.', 'Senza marce, vano sotto la sella.'],
  'Cambio manual y tacto de moto.': ['Manual gears and a real bike feel.', 'Boîte manuelle et vrai feeling moto.', 'Caixa manual e sensação de moto.', 'Manuelle Schaltung und echtes Motorradgefühl.', 'Cambio manuale e vero feeling da moto.'],
})
// Jose 2026-12-22: en resultados quedaban textos en español al cambiar de idioma
// (encaje, aprox., imagen no disponible, motivos, avisos, ficha, Inicio...).
// Se completa el diccionario con todo el texto visible de tarjetas, comparativa,
// kit y reporte en los 5 idiomas; el español es la clave y no cambia.
Object.assign(I18N, {
  'Inicio': ['Home', 'Accueil', 'Início', 'Start', 'Home'],
  'Volver a la página principal': ['Back to the home page', 'Retour à la page d’accueil', 'Voltar à página inicial', 'Zurück zur Startseite', 'Torna alla pagina principale'],
  'Sin resultados': ['No results', 'Aucun résultat', 'Sem resultados', 'Keine Ergebnisse', 'Nessun risultato'],
  'Imagen no disponible': ['Image not available', 'Image non disponible', 'Imagem não disponível', 'Bild nicht verfügbar', 'Immagine non disponibile'],
  'Crédito de la foto': ['Photo credit', 'Crédit photo', 'Crédito da foto', 'Fotonachweis', 'Credito foto'],
  'Foto:': ['Photo:', 'Photo :', 'Foto:', 'Foto:', 'Foto:'],
  'de encaje': ['fit', 'd’adéquation', 'de adequação', 'Passung', 'di compatibilità'],
  'aprox.': ['approx.', 'environ', 'aprox.', 'ca.', 'circa'],
  'limitada a 47 CV para A2': ['restricted to 47 hp for A2', 'bridée à 47 ch pour A2', 'limitada a 47 cv para A2', 'auf 47 PS für A2 gedrosselt', 'depotenziata a 47 CV per A2'],
  'Limitable para A2': ['Can be restricted for A2', 'Bridable pour A2', 'Limitável para A2', 'Für A2 drosselbar', 'Depotenziabile per A2'],
  'Seguro estimado:': ['Estimated insurance:', 'Assurance estimée :', 'Seguro estimado:', 'Geschätzte Versicherung:', 'Assicurazione stimata:'],
  'Revisión cada': ['Service every', 'Révision tous les', 'Revisão a cada', 'Inspektion alle', 'Tagliando ogni'],
  'Limitación A2: unos 250 € aprox.': ['A2 restriction: about €250 approx.', 'Bridage A2 : environ 250 €', 'Limitação A2: cerca de 250 €', 'A2-Drosselung: ca. 250 €', 'Depotenziamento A2: circa 250 €'],
  'Equipamiento inicial: unos 450 € (casco, guantes, chaqueta)': ['Initial gear: about €450 (helmet, gloves, jacket)', 'Équipement initial : environ 450 € (casque, gants, veste)', 'Equipamento inicial: cerca de 450 € (capacete, luvas, casaco)', 'Erstausrüstung: ca. 450 € (Helm, Handschuhe, Jacke)', 'Equipaggiamento iniziale: circa 450 € (casco, guanti, giacca)'],
  'Asiento de': ['Seat height', 'Hauteur de selle', 'Altura do assento', 'Sitzhöhe', 'Altezza sella'],
  ', llegas bien al suelo': [', you can reach the ground', ', vous touchez bien le sol', ', chega bem ao chão', ', du kommst gut auf den Boden', ', tocchi bene a terra'],
  'Potencia manejable para empezar': ['Manageable power to start with', 'Puissance gérable pour débuter', 'Potência gerível para começar', 'Gut beherrschbare Leistung zum Anfangen', 'Potenza gestibile per iniziare'],
  'Potencia de sobra para tu experiencia': ['Plenty of power for your experience', 'Puissance largement suffisante pour votre expérience', 'Potência de sobra para a sua experiência', 'Mehr als genug Leistung für deine Erfahrung', 'Potenza più che sufficiente per la tua esperienza'],
  'Limitable para tu A2 y deslimitable después': ['Can be restricted for your A2 and derestricted later', 'Bridable pour votre A2 et débridable ensuite', 'Limitável para a sua A2 e deslimitável depois', 'Für deinen A2 drosselbar und später entdrosselbar', 'Depotenziabile per la tua A2 e ripristinabile dopo'],
  'Pensada para': ['Designed for', 'Pensée pour', 'Pensada para', 'Gedacht für', 'Pensata per'],
  'ciudad': ['city', 'la ville', 'cidade', 'Stadt', 'città'],
  'viajes': ['trips', 'les voyages', 'viagens', 'Reisen', 'viaggi'],
  'campo': ['off-road', 'le tout-terrain', 'campo', 'Gelände', 'fuoristrada'],
  'carretera': ['road', 'la route', 'estrada', 'Straße', 'strada'],
  'mixto': ['mixed use', 'un usage mixte', 'uso misto', 'gemischte Nutzung', 'uso misto'],
  'alto para ti': ['high for you', 'haute pour vous', 'alto para si', 'hoch für dich', 'alta per te'],
  ', pruébala antes': [', try it first', ', essayez-la avant', ', experimente-a antes', ', probiere sie vorher aus', ', provala prima'],
  'Mucha potencia para empezar, respeto al gas': ['A lot of power to start with, respect the throttle', 'Beaucoup de puissance pour débuter, respectez les gaz', 'Muita potência para começar, respeite o acelerador', 'Viel Leistung zum Anfangen, respektiere das Gas', 'Tanta potenza per iniziare, rispetta il gas'],
  'Pesada en parado': ['Heavy at a standstill', 'Lourde à l’arrêt', 'Pesada parada', 'Schwer im Stand', 'Pesante da ferma'],
  'Ver ficha y fotos': ['See specs and photos', 'Voir fiche et photos', 'Ver ficha e fotos', 'Daten und Fotos ansehen', 'Vedi scheda e foto'],
  'Concesionario oficial': ['Official dealer', 'Concessionnaire officiel', 'Concessionário oficial', 'Offizieller Händler', 'Concessionario ufficiale'],
  '¿Ves un error? Avisar': ['See an error? Report it', 'Vous voyez une erreur ? Signaler', 'Vê um erro? Avisar', 'Fehler gesehen? Melden', 'Vedi un errore? Segnala'],
  'Tipo de aviso': ['Report type', 'Type de signalement', 'Tipo de aviso', 'Art der Meldung', 'Tipo di segnalazione'],
  'Foto': ['Photo', 'Photo', 'Foto', 'Foto', 'Foto'],
  'Datos': ['Data', 'Données', 'Dados', 'Daten', 'Dati'],
  'Otro': ['Other', 'Autre', 'Outro', 'Sonstiges', 'Altro'],
  '¿Qué está mal?': ['What is wrong?', 'Qu’est-ce qui ne va pas ?', 'O que está mal?', 'Was ist falsch?', 'Cosa c’è di sbagliato?'],
  '(opcional)': ['(optional)', '(optionnel)', '(opcional)', '(optional)', '(facoltativo)'],
  'Anónimo: no pedimos tu nombre ni tu correo. No incluyas datos personales en el mensaje.': ['Anonymous: we do not ask for your name or email.', 'Anonyme : nous ne demandons ni votre nom ni votre e-mail.', 'Anónimo: não pedimos o seu nome nem o seu e-mail.', 'Anonym: Wir fragen weder nach deinem Namen noch nach deiner E-Mail.', 'Anonimo: non chiediamo né il tuo nome né la tua e-mail.'],
  'Enviar aviso': ['Send report', 'Envoyer le signalement', 'Enviar aviso', 'Meldung senden', 'Invia segnalazione'],
  '✓ Aviso enviado, gracias': ['✓ Report sent, thank you', '✓ Signalement envoyé, merci', '✓ Aviso enviado, obrigado', '✓ Meldung gesendet, danke', '✓ Segnalazione inviata, grazie'],
  'Nota de apartados:': ['Category note:', 'Note sur les catégories :', 'Nota de categorias:', 'Hinweis zu den Kategorien:', 'Nota sulle categorie:'],
  'gana más filas de esta tabla': ['wins more rows in this table', 'gagne plus de lignes de ce tableau', 'vence mais linhas desta tabela', 'gewinnt mehr Zeilen dieser Tabelle', 'vince più righe di questa tabella'],
  'pero la ganadora del ranking es': ['but the ranking winner is', 'mais la gagnante du classement est', 'mas a vencedora do ranking é', 'aber die Gewinnerin der Rangliste ist', 'ma la vincitrice della classifica è'],
  '(nº 1), porque el ranking también pondera tus respuestas y las ventas en España, no solo estos apartados.': ['(No. 1), because the ranking also weighs your answers and sales in Spain, not just these categories.', '(nº 1), car le classement pondère aussi vos réponses et les ventes en Espagne, pas seulement ces catégories.', '(n.º 1), porque o ranking também pondera as suas respostas e as vendas em Espanha, não só estas categorias.', '(Nr. 1), weil die Rangliste auch deine Antworten und die Verkäufe in Spanien gewichtet, nicht nur diese Kategorien.', '(n. 1), perché la classifica pondera anche le tue risposte e le vendite in Spagna, non solo queste categorie.'],
  'Ver comparativa en pantalla completa': ['See comparison full screen', 'Voir le comparatif en plein écran', 'Ver comparativo em ecrã inteiro', 'Vergleich im Vollbild ansehen', 'Vedi confronto a schermo intero'],
  'Comparativa en pantalla completa': ['Full-screen comparison', 'Comparatif en plein écran', 'Comparativo em ecrã inteiro', 'Vergleich im Vollbild', 'Confronto a schermo intero'],
  'Cerrar pantalla completa': ['Close full screen', 'Fermer le plein écran', 'Fechar ecrã inteiro', 'Vollbild schließen', 'Chiudi schermo intero'],
  'Lo básico para empezar con tu moto': ['The basics to get started with your bike', 'L’essentiel pour commencer avec votre moto', 'O básico para começar com a sua moto', 'Das Wichtigste für den Start mit deinem Motorrad', 'L’essenziale per iniziare con la tua moto'],
  'Duerme tranquilo en la calle y protégela del sol y la lluvia.': ['Sleep easy on the street and protect it from sun and rain.', 'Dormez tranquille dans la rue et protégez-la du soleil et de la pluie.', 'Durma tranquilo na rua e proteja-a do sol e da chuva.', 'Schlaf ruhig auf der Straße und schütze sie vor Sonne und Regen.', 'Dormi tranquillo in strada e proteggila da sole e pioggia.'],
  'Sigue ruta si pinchas y llega sin zumbido en los oídos.': ['Keep riding if you get a puncture and arrive without ringing ears.', 'Continuez la route en cas de crevaison et arrivez sans bourdonnement aux oreilles.', 'Continue a rota se furar e chegue sem zumbido nos ouvidos.', 'Fahr weiter bei einem Platten und komm ohne Klingeln in den Ohren an.', 'Continua il viaggio se fori e arriva senza fischio nelle orecchie.'],
  'Sal del apuro si pinchas y lleva todo seco.': ['Get out of trouble if you puncture and keep everything dry.', 'Sortez d’affaire en cas de crevaison et gardez tout au sec.', 'Saia do aperto se furar e leve tudo seco.', 'Komm bei einem Platten weiter und halte alles trocken.', 'Esci dai guai se fori e tieni tutto asciutto.'],
  'Cuida tus oídos en tiradas largas y no te quedes tirado por un pinchazo.': ['Protect your ears on long rides and do not get stranded by a puncture.', 'Protégez vos oreilles sur les longs trajets et ne restez pas bloqué par une crevaison.', 'Cuide dos ouvidos em viagens longas e não fique parado por um furo.', 'Schütze deine Ohren auf langen Fahrten und bleib nicht wegen eines Plattens liegen.', 'Proteggi le orecchie nei lunghi viaggi e non restare a piedi per una foratura.'],
  'Seguridad en ciudad y autonomía si pinchas en ruta.': ['Security in the city and self-reliance if you puncture on the road.', 'Sécurité en ville et autonomie en cas de crevaison sur la route.', 'Segurança na cidade e autonomia se furar na estrada.', 'Sicherheit in der Stadt und Hilfe zur Selbsthilfe bei einem Platten unterwegs.', 'Sicurezza in città e autonomia se fori in viaggio.'],
  'Antirrobo de disco con alarma': ['Disc lock with alarm', 'Antivol de disque avec alarme', 'Antirroubo de disco com alarme', 'Bremsscheibenschloss mit Alarm', 'Antifurto a disco con allarme'],
  'Funda exterior premium': ['Premium outdoor cover', 'Housse extérieure premium', 'Capa exterior premium', 'Premium-Außenabdeckung', 'Telo esterno premium'],
  'Kit antipinchazos tubeless con mini compresor': ['Tubeless puncture kit with mini compressor', 'Kit anti-crevaison tubeless avec mini-compresseur', 'Kit antifuro tubeless com mini compressor', 'Tubeless-Pannenset mit Minikompressor', 'Kit antiforatura tubeless con mini compressore'],
  'Tapones Alpine MotoSafe Duo': ['Alpine MotoSafe Duo earplugs', 'Bouchons Alpine MotoSafe Duo', 'Tampões Alpine MotoSafe Duo', 'Alpine MotoSafe Duo Ohrstöpsel', 'Tappi Alpine MotoSafe Duo'],
  'Bolsa trasera impermeable 20-30 L': ['Waterproof rear bag 20-30 L', 'Sac arrière imperméable 20-30 L', 'Mala traseira impermeável 20-30 L', 'Wasserdichte Hecktasche 20-30 L', 'Borsa posteriore impermeabile 20-30 L'],
  'Pack orientativo:': ['Indicative pack:', 'Pack indicatif :', 'Pack orientativo:', 'Richtpaket:', 'Pack indicativo:'],
  'ahorras': ['you save', 'vous économisez', 'poupa', 'du sparst', 'risparmi'],
  'por separado': ['separately', 'séparément', 'em separado', 'einzeln', 'separatamente'],
  'Me interesa, avísame': ['I am interested, let me know', 'Ça m’intéresse, prévenez-moi', 'Interessa-me, avise-me', 'Ich bin interessiert, sag mir Bescheid', 'Mi interessa, avvisami'],
  '✓ Interés registrado': ['✓ Interest registered', '✓ Intérêt enregistré', '✓ Interesse registado', '✓ Interesse registriert', '✓ Interesse registrato'],
  'Funcionalidad en fase de prueba. Solo medimos interés de forma anónima.': ['Feature in testing. We only measure interest anonymously.', 'Fonctionnalité en phase de test. Nous mesurons uniquement l’intérêt de façon anonyme.', 'Funcionalidade em fase de teste. Só medimos interesse de forma anónima.', 'Funktion in der Testphase. Wir messen Interesse nur anonym.', 'Funzionalità in fase di prova. Misuriamo l’interesse solo in modo anonimo.'],
  'Modo claro activado, cambiar a modo oscuro': ['Light mode on, switch to dark mode', 'Mode clair activé, passer au mode sombre', 'Modo claro ativado, mudar para modo escuro', 'Heller Modus an, zum dunklen Modus wechseln', 'Modalità chiara attiva, passa alla modalità scura'],
  'Modo oscuro activado, cambiar a modo claro': ['Dark mode on, switch to light mode', 'Mode sombre activé, passer au mode clair', 'Modo escuro ativado, mudar para modo claro', 'Dunkler Modus an, zum hellen Modus wechseln', 'Modalità scura attiva, passa alla modalità chiara'],
  // Adjetivos del tipo de moto en el motivo «Pensada para...» (b.type en minúsculas)
  'tranquila': ['relaxed', 'tranquille', 'tranquila', 'ruhig', 'tranquilla'],
  'aventurera': ['adventure', 'aventurière', 'aventureira', 'Adventure', 'avventurosa'],
  'ligera': ['light', 'légère', 'leve', 'leicht', 'leggera'],
  'viajera': ['touring', 'voyageuse', 'viajante', 'touring', 'da viaggio'],
  'alta cilindrada': ['large capacity', 'grosse cylindrée', 'alta cilindrada', 'großer Hubraum', 'alta cilindrata'],
  'práctica': ['practical', 'pratique', 'prática', 'praktisch', 'pratica'],
  'asfáltica': ['road-focused', 'routière', 'de estrada', 'straßenorientiert', 'stradale'],
  'clasica': ['classic', 'classique', 'clássica', 'klassisch', 'classica'],
  'clásica': ['classic', 'classique', 'clássica', 'klassisch', 'classica'],
  'clasico': ['classic', 'classique', 'clássico', 'klassisch', 'classico'],
  'deportiva': ['sport', 'sportive', 'desportiva', 'Sport', 'sportiva'],
  'deportivo': ['sport', 'sportif', 'desportivo', 'Sport', 'sportivo'],
  'urbana': ['urban', 'urbaine', 'urbana', 'urban', 'urbana'],
  'urbano': ['urban', 'urbain', 'urbano', 'urban', 'urbano'],
  'automática': ['automatic', 'automatique', 'automática', 'Automatik', 'automatica'],
  'tres ruedas': ['three wheels', 'trois roues', 'três rodas', 'drei Räder', 'tre ruote'],
  'rueda alta': ['large wheels', 'grandes roues', 'roda alta', 'große Räder', 'ruota alta'],
  'tetracilíndrica': ['four-cylinder', 'quatre cylindres', 'tetracilíndrica', 'Vierzylinder', 'quattro cilindri'],
  'superdeportiva': ['supersport', 'supersportive', 'superdesportiva', 'Supersport', 'supersportiva'],
})

// Jose 2026-12-22 (capturas en italiano): fuera de resultados también quedaban
// restos en español en el test: paso X de 10, opciones Menos/Más de y rangos,
// presupuesto «hasta sin límite», botón Seguir y aria de presupuesto.
Object.assign(I18N, {
  'Entorno de pruebas · los datos no cuentan': ['Test environment · data does not count', 'Environnement de test · les données ne comptent pas', 'Ambiente de teste · os dados não contam', 'Testumgebung · Daten zählen nicht', 'Ambiente di prova · i dati non contano'],
  'Menos de 1,65 m': ['Less than 1.65 m', 'Moins de 1,65 m', 'Menos de 1,65 m', 'Weniger als 1,65 m', 'Meno di 1,65 m'],
  '1,65 a 1,75 m': ['1.65 to 1.75 m', '1,65 à 1,75 m', '1,65 a 1,75 m', '1,65 bis 1,75 m', 'Da 1,65 a 1,75 m'],
  '1,75 a 1,85 m': ['1.75 to 1.85 m', '1,75 à 1,85 m', '1,75 a 1,85 m', '1,75 bis 1,85 m', 'Da 1,75 a 1,85 m'],
  'Más de 1,85 m': ['More than 1.85 m', 'Plus de 1,85 m', 'Mais de 1,85 m', 'Mehr als 1,85 m', 'Più di 1,85 m'],
  'Menos de 3.000 km': ['Less than 1,864 mi', 'Moins de 3 000 km', 'Menos de 3.000 km', 'Weniger als 3.000 km', 'Meno di 3.000 km'],
  '3.000 a 8.000 km': ['1,864 to 4,971 mi', '3 000 à 8 000 km', '3.000 a 8.000 km', '3.000 bis 8.000 km', 'Da 3.000 a 8.000 km'],
  '8.000 a 15.000 km': ['4,971 to 9,321 mi', '8 000 à 15 000 km', '8.000 a 15.000 km', '8.000 bis 15.000 km', 'Da 8.000 a 15.000 km'],
  'Más de 15.000 km': ['More than 9,321 mi', 'Plus de 15 000 km', 'Mais de 15.000 km', 'Mehr als 15.000 km', 'Più di 15.000 km'],
  '300 a 500 cc': ['300 to 500 cc', '300 à 500 cc', '300 a 500 cc', '300 bis 500 cc', 'Da 300 a 500 cc'],
  '600 a 900 cc': ['600 to 900 cc', '600 à 900 cc', '600 a 900 cc', '600 bis 900 cc', 'Da 600 a 900 cc'],
  'Más de 900 cc': ['More than 900 cc', 'Plus de 900 cc', 'Mais de 900 cc', 'Mehr als 900 cc', 'Più di 900 cc'],
  'hasta': ['to', 'à', 'até', 'bis', 'fino a'],
  'sin límite': ['no limit', 'sans limite', 'sem limite', 'ohne Grenze', 'senza limite'],
  'Seguir': ['Continue', 'Continuer', 'Seguir', 'Weiter', 'Continua'],
  'Presupuesto mínimo': ['Minimum budget', 'Budget minimum', 'Orçamento mínimo', 'Mindestbudget', 'Budget minimo'],
  'Presupuesto máximo': ['Maximum budget', 'Budget maximum', 'Orçamento máximo', 'Höchstbudget', 'Budget massimo'],
  'Ej.': ['e.g.', 'Ex. :', 'Ex.:', 'z. B.', 'Es.'],
  'sport-turismo': ['sport-touring', 'sport-touring', 'sport-turismo', 'Sporttouring', 'sport-touring'],
  '3 ruedas': ['3 wheels', '3 roues', '3 rodas', '3 Räder', '3 ruote'],
  'Combustible': ['Fuel', 'Carburant', 'Combustível', 'Kraftstoff', 'Carburante'],
  'Gasolina': ['Petrol', 'Essence', 'Gasolina', 'Benzin', 'Benzina'],
  'Eléctrica': ['Electric', 'Électrique', 'Elétrica', 'Elektrisch', 'Elettrica'],
  'eléctrica': ['electric', 'électrique', 'elétrica', 'elektrisch', 'elettrica'],
  'autonomía aprox.': ['approx. range', 'autonomie env.', 'autonomia aprox.', 'ca. Reichweite', 'autonomia circa'],
  'Autonomía aprox.': ['Approx. range', 'Autonomie env.', 'Autonomia aprox.', 'Ca. Reichweite', 'Autonomia circa'],
  'autonomía': ['range', 'autonomie', 'autonomia', 'Reichweite', 'autonomia'],
  'CV de pico': ['peak hp', 'ch en crête', 'cv de pico', 'PS Spitzenleistung', 'CV di picco'],
  'trail ligera': ['light trail', 'trail légère', 'trail ligeira', 'leichte Trail', 'trail leggera'],
  'Ciclomotor L1e: limitada a 45 km/h, no puede ir por autovía': ['L1e moped: limited to 45 km/h, cannot use motorways', 'Cyclomoteur L1e : limité à 45 km/h, interdit sur autoroute', 'Ciclomotor L1e: limitado a 45 km/h, não pode ir em autoestrada', 'L1e-Kleinkraftrad: auf 45 km/h begrenzt, keine Autobahn', 'Ciclomotore L1e: limitato a 45 km/h, niente autostrada'],
  'Homologada para tu carnet, pero con': ['Approved for your licence, but with', 'Homologuée pour votre permis, mais avec', 'Homologada para a sua carta, mas com', 'Für deinen Führerschein zugelassen, aber mit', 'Omologata per la tua patente, ma con'],
  'CV de pico: respeto al gas': ['peak hp: respect the throttle', 'ch en crête : respectez la poignée', 'cv de pico: respeito pelo acelerador', 'PS Spitzenleistung: Respekt am Gasgriff', 'CV di picco: rispetto per il gas'],
  'Precios y costes orientativos, actualizados en cada revisión del catálogo': ['Indicative prices and costs, updated at each catalogue review', 'Prix et coûts indicatifs, mis à jour à chaque révision du catalogue', 'Preços e custos orientativos, atualizados em cada revisão do catálogo', 'Richtpreise und -kosten, bei jeder Katalogprüfung aktualisiert', 'Prezzi e costi indicativi, aggiornati a ogni revisione del catalogo'],
})
for (let i = 1; i <= 10; i++) I18N[`${i} de 10`] = [`${i} of 10`, `${i} sur 10`, `${i} de 10`, `${i} von 10`, `${i} di 10`]
// Traducción en una sola pasada: si se sustituyera clave a clave, una traducción
// ya puesta podría volver a traducirse (ej. «Nota» -> «Nãota» en portugués por «No»).
let i18nPattern: RegExp | null = null
function translateText(text: string, lang: string) { if (lang === 'es') return text; const index = ['en', 'fr', 'pt', 'de', 'it'].indexOf(lang); if (!i18nPattern) i18nPattern = new RegExp(Object.keys(I18N).sort((a, b) => b.length - a.length).map(key => `${/^\p{L}/u.test(key) ? '(?<![\\p{L}])' : ''}${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${/\p{L}$/u.test(key) ? '(?![\\p{L}])' : ''}`).join('|'), 'gu'); let out = text.replace(i18nPattern, match => I18N[match][index]); if (lang === 'en') { out = out.replace(/(\d+),(\d) l\/100 km/g, (_m, a, b) => `${Math.round(235.214 / Number(`${a}.${b}`))} mpg`); out = out.replace(/(\d+) cm/g, (_m, cm) => `${(Number(cm) / 2.54).toFixed(1)} in`); out = out.replace(/(\d[\d.]*) km/g, (_m, km) => `${Math.round(Number(String(km).replaceAll('.', '')) * 0.621371)} mi`) } return out }
function currentLang() { const fromUrl = new URLSearchParams(location.search).get('lang'); if (fromUrl && LANGS[fromUrl]) return fromUrl; const saved = localStorage.getItem('motoideal-lang'); if (saved && LANGS[saved]) return saved; return 'es'; } function initLanguage() { const lang = currentLang(); localStorage.setItem('motoideal-lang', lang); document.documentElement.lang = lang; document.title = LANGS[lang].title; const setMeta = (selector: string, value: string) => { const meta = document.querySelector<HTMLMetaElement>(selector); if (meta) meta.content = value }; setMeta('meta[name="description"]', LANGS[lang].description); setMeta('meta[property="og:title"]', LANGS[lang].title); setMeta('meta[property="og:description"]', LANGS[lang].description); if (!document.querySelector('.lang-picker')) { const picker = document.createElement('div'); picker.className = 'lang-picker'; picker.innerHTML = `<button type="button" class="lang-toggle" aria-label="${translateText('Idioma', lang)}" aria-expanded="false">${LANGS[lang].flag}<span class="lang-code" aria-hidden="true">${lang.toUpperCase()}</span></button><div class="lang-menu" hidden>${Object.entries(LANGS).map(([code, item]) => `<button type="button" data-lang-choice="${code}">${item.flag} <span class="lang-code" aria-hidden="true">${code.toUpperCase()}</span> ${item.label}</button>`).join('')}</div>`; document.body.appendChild(picker); const toggle = picker.querySelector<HTMLButtonElement>('.lang-toggle')!; const menu = picker.querySelector<HTMLElement>('.lang-menu')!; toggle.onclick = () => { menu.hidden = !menu.hidden; toggle.setAttribute('aria-expanded', String(!menu.hidden)) }; picker.querySelectorAll<HTMLButtonElement>('[data-lang-choice]').forEach(btn => btn.onclick = () => { const chosen = btn.dataset.langChoice!; localStorage.setItem('motoideal-lang', chosen); location.href = `${location.pathname}?lang=${chosen}` }) } if (lang === 'es') return; let translating = false; const doneText = new WeakMap<Text, string>(); const doneAttr = new WeakMap<Element, Record<string, string>>(); const translateNode = (root: Node) => { const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const nodes: Text[] = []; while (walker.nextNode()) nodes.push(walker.currentNode as Text); nodes.forEach(node => { if (node.parentElement?.closest('.lang-picker')) return; if (doneText.get(node) === node.textContent) return; const next = translateText(node.textContent ?? '', lang); if (next !== node.textContent) node.textContent = next; doneText.set(node, node.textContent ?? '') }); if (root instanceof Element) root.querySelectorAll('[placeholder], [aria-label], [title]').forEach(el => { if (el.closest('.lang-picker')) return; const seen = doneAttr.get(el) ?? {}; ['placeholder', 'aria-label', 'title'].forEach(attr => { const value = el.getAttribute(attr); if (!value || seen[attr] === value) return; const next = translateText(value, lang); if (next !== value) el.setAttribute(attr, next); seen[attr] = el.getAttribute(attr) ?? '' }); doneAttr.set(el, seen) }) }; let observer: MutationObserver; const run = () => { if (translating) return; translating = true; observer?.disconnect(); translateNode(document.body); translating = false; observer?.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] }) }; observer = new MutationObserver(() => { window.setTimeout(run, 50) }); run() }
function bikeOptions(selected: string) { return bikes.map(b => `<option value="${b.name}" ${b.name === selected ? 'selected' : ''}>${b.name}</option>`).join('') }
function manualCompareHtml(aName: string, bName: string) { const chosen = [bikes.find(b => b.name === aName) ?? bikes[0], bikes.find(b => b.name === bName) ?? bikes[1]]; return compareHtml(chosen.map(b => ({ name: b.name, sub: b.secondHandOnly ? 'Solo segunda mano' : undefined, price: b.price, bike: b })), false) }
function homeTools() { return `<section class="tools"><h2>Buscar un modelo</h2><label>Modelo<input id="model-search" type="search" placeholder="Ej. Honda CB125F"></label><div id="model-results" class="model-results"></div><h2>Comparar dos motos</h2><p class="compare-example-note">Ejemplo: la Honda PCX 125 frente a su rival más comparable, la Yamaha NMAX 125. Cambia cualquiera de las dos y pulsa Comparar.</p><label>Primera moto<select id="compare-a">${bikeOptions('Honda PCX 125')}</select></label><label>Segunda moto<select id="compare-b">${bikeOptions('Yamaha NMAX 125')}</select></label><button type="button" id="manual-compare">Comparar</button><div id="manual-compare-result">${manualCompareHtml('Honda PCX 125', 'Yamaha NMAX 125')}</div>${localStorage.getItem('motoideal-result') ? '<button type="button" id="recover-result">Recuperar último resultado</button>' : ''}</section>` }
function bindHomeTools() { const search = document.querySelector<HTMLInputElement>('#model-search'); const results = document.querySelector<HTMLElement>('#model-results'); const normalise = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); search?.addEventListener('input', () => { const query = normalise(search.value.trim()); if (!results) return; if (!query) { results.innerHTML = ''; return } const found = bikes.filter(b => normalise(b.name).includes(query)).slice(0, 8); results.innerHTML = found.length ? found.map(b => `<button type="button" class="model-result" data-model="${b.name}">${b.name}${b.secondHandOnly ? ' · Solo segunda mano' : ''} · ${formatPrice(b.price)} € · Consumo estimado: ${consumption(b).toFixed(1).replace('.', ',')} l/100 km</button>`).join('') : '<p>Sin resultados en el catálogo.</p>'; results.querySelectorAll<HTMLButtonElement>('[data-model]').forEach(btn => btn.onclick = () => { const select = document.querySelector<HTMLSelectElement>('#compare-a'); if (select) select.value = btn.dataset.model! }) }); document.querySelector('#manual-compare')?.addEventListener('click', () => { const a = document.querySelector<HTMLSelectElement>('#compare-a')?.value ?? ''; const b = document.querySelector<HTMLSelectElement>('#compare-b')?.value ?? ''; const target = document.querySelector<HTMLElement>('#manual-compare-result'); if (!target) return; const render = () => { target.innerHTML = manualCompareHtml(a, b); target.querySelector<HTMLInputElement>('[data-compare-diff]')?.addEventListener('change', e => { compareOnlyDiff = (e.currentTarget as HTMLInputElement).checked; render() }) }; render() }); document.querySelector('#recover-result')?.addEventListener('click', () => { try { const saved = JSON.parse(localStorage.getItem('motoideal-result') ?? 'null'); if (saved?.answers) { Object.assign(answers, saved.answers); if (typeof saved.budgetMin === 'number') budgetMin = saved.budgetMin; if (typeof saved.budgetMax === 'number') budgetMax = saved.budgetMax; showResult(saved.secondHand, saved.limit ?? 3) } } catch {} }) }

// Tu plan hasta tu moto: aviso suave en la pregunta del carnet (opción C),
// la portada queda limpia y el test de 10 preguntas manda. Pocas preguntas, resultado por pasos con
// rangos de coste y un solo siguiente paso. La provincia es opcional y solo
// sirve para afinar el consejo; no se guarda ni se envía a ningún sitio.
const PROVINCIAS = ['A Coruña','Albacete','Alicante','Almería','Asturias','Ávila','Badajoz','Baleares','Barcelona','Burgos','Cáceres','Cádiz','Cantabria','Castellón','Ciudad Real','Córdoba','Cuenca','Girona','Granada','Guadalajara','Guipúzcoa','Huelva','Huesca','Jaén','La Rioja','Las Palmas','León','Lleida','Lugo','Madrid','Málaga','Murcia','Navarra','Ourense','Palencia','Pontevedra','Salamanca','Santa Cruz de Tenerife','Segovia','Sevilla','Soria','Tarragona','Teruel','Toledo','Valencia','Valladolid','Vizcaya','Zamora','Zaragoza','Ceuta','Melilla']
function showRuta() {
  app.innerHTML = `<main>${homeBtn}
    <section class="ruta" aria-label="Tu plan hasta tu moto ideal">
      <h1>Tu plan hasta tu moto ideal</h1>
      <p class="ruta-lead">¿Sin carnet o no sabes si puedes llevarla? Te enseñamos el camino: carnet, moto puente y coste orientativo por pasos.</p>
      <form id="ruta-form" class="ruta-form">
        <label>Tu moto soñada
          <input id="ruta-moto" type="search" placeholder="Ej. X-ADV, TMAX o Forza" autocomplete="off" required>
        </label>
        <div id="ruta-sugerencias" class="ruta-sugerencias" aria-live="polite"></div>
        <label>Tu edad
          <input id="ruta-edad" type="number" min="14" max="99" inputmode="numeric" placeholder="Ej. 19" required>
        </label>
        <label>Carnet que tienes hoy
          <select id="ruta-carnet">
            <option value="ninguno">Sin carnet (empiezo de cero)</option>
            <option value="AM">AM (ciclomotor)</option>
            <option value="A1">A1 (125 cc)</option>
            <option value="A2">A2 (hasta 47 CV)</option>
            <option value="A">A (sin límite)</option>
            <option value="B">B (coche)</option>
          </select>
        </label>
        <label id="ruta-anos-b" hidden>¿Cuántos años llevas con el B?
          <input id="ruta-anos" type="number" min="0" max="60" inputmode="numeric" placeholder="Ej. 5">
        </label>
        <label>Provincia (opcional)
          <select id="ruta-provincia">
            <option value="">Prefiero no decirla</option>
            ${PROVINCIAS.map(p => `<option>${p}</option>`).join('')}
          </select>
        </label>
        <button type="submit" class="primary ruta-submit">Hacer mi plan</button>
        <p class="ruta-error" role="alert" hidden></p>
      </form>
      <div id="ruta-resultado"></div>
      <p class="note">Costes orientativos en España, en rangos y sin precio cerrado: cambian según provincia, autoescuela y suspensos. No guardamos tus respuestas.</p>
    </section>
  </main>`
  bindHome()
  // Buscador tolerante: sin importar espacios ni guiones. Las sugerencias
  // salen en escala, de menor a mayor cilindrada y con el carnet de cada
  // una, para que se vea el camino hasta la moto grande.
  const buscador = document.querySelector<HTMLInputElement>('#ruta-moto')!
  const sugerencias = document.querySelector<HTMLElement>('#ruta-sugerencias')!
  const pintarSugerencias = () => {
    const encontradas = buscarModelosRuta(buscador.value, bikes)
    sugerencias.innerHTML = encontradas.length
      ? `<p class="ruta-sugerencias-titulo">Escala de menor a mayor cilindrada, pulsa tu moto:</p>` +
        encontradas
          .map(m => `<button type="button" class="ruta-sugerencia" data-modelo="${m.name}" aria-label="${m.name}">${m.name} <span>(${m.cc} cc, carnet ${carnetQueNecesita(m)})</span></button>`)
          .join('')
      : ''
    sugerencias.querySelectorAll<HTMLButtonElement>('[data-modelo]').forEach(btn => {
      btn.onclick = () => {
        buscador.value = btn.dataset.modelo!
        sugerencias.innerHTML = ''
        document.querySelector<HTMLInputElement>('#ruta-edad')?.focus()
      }
    })
  }
  buscador.addEventListener('input', pintarSugerencias)
  const carnet = document.querySelector<HTMLSelectElement>('#ruta-carnet')!
  carnet.addEventListener('change', () => {
    document.querySelector<HTMLElement>('#ruta-anos-b')!.hidden = carnet.value !== 'B'
  })
  document.querySelector<HTMLFormElement>('#ruta-form')!.addEventListener('submit', (event) => {
    event.preventDefault()
    const error = document.querySelector<HTMLElement>('.ruta-error')!
    const nombre = buscador.value.trim()
    const moto = resolverModeloRuta(nombre, bikes)
    const edad = Number(document.querySelector<HTMLInputElement>('#ruta-edad')!.value)
    if (!moto) {
      pintarSugerencias()
      error.textContent = 'Elige un modelo de las sugerencias, por ejemplo Honda X-ADV 750.'
      error.hidden = false
      return
    }
    if (!edad || edad < 14 || edad > 99) {
      error.textContent = 'Pon tu edad para calcular desde cuándo puedes sacarte cada carnet.'
      error.hidden = false
      return
    }
    error.hidden = true
    const provincia = document.querySelector<HTMLSelectElement>('#ruta-provincia')!.value
    const ruta = calcularRuta({
      moto,
      edad,
      carnet: carnet.value as CarnetActual,
      anosCarnetB: Number(document.querySelector<HTMLInputElement>('#ruta-anos')!.value) || 0,
      provincia: provincia || undefined,
    }, bikes)
    const [min, max] = costeTotalRuta(ruta)
    const rango = (c: [number, number]) => `${formatPrice(c[0])}–${formatPrice(c[1])} €`
    document.querySelector<HTMLElement>('#ruta-resultado')!.innerHTML = `
      <section class="ruta-result" aria-label="Tu plan">
        <h2>Tu plan hasta la ${moto.name}</h2>
        <p class="ruta-resumen">${ruta.yaPuedes ? 'Buenas noticias: ya estás en el último paso.' : `Necesitas el carnet ${ruta.carnetNecesario}. Este es el camino, paso a paso.`}</p>
        <ol class="ruta-pasos">
          ${ruta.pasos.map(h => `<li><strong>${h.titulo}</strong><span>${h.detalle}</span>${h.coste ? `<em>${rango(h.coste)} orientativo</em>` : ''}</li>`).join('')}
        </ol>
        ${ruta.motoPuente ? `<p class="ruta-puente">Moto puente para empezar: <strong>${ruta.motoPuente.name}</strong> · ${formatPrice(ruta.motoPuente.price)} € aprox.${ruta.motoPuente.name === moto.name ? ' (la tuya, limitada a 47 CV)' : ''}</p>` : ''}
        <p class="ruta-total">Coste orientativo del plan${provincia ? ` en ${provincia}` : ''}: <strong>${rango([min, max])}</strong> sin contar la moto ni el seguro.</p>
        <p class="ruta-siguiente"><strong>Siguiente paso:</strong> ${ruta.siguientePaso}</p>
      </section>`
    document.querySelector('.ruta-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

// Modo claro/oscuro: deslizable sol/luna, recuerda preferencia y, sin
// preferencia guardada, respeta la del sistema. Por defecto, oscuro (paleta).
function initTheme() {
  const saved = localStorage.getItem('motoideal-theme')
  const initial = saved === 'light' || saved === 'dark' ? saved : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
  document.documentElement.dataset.theme = initial
  if (document.querySelector('.theme-toggle')) return
  const btn = document.createElement('button')
  btn.type = 'button'; btn.className = 'theme-toggle'; btn.setAttribute('role', 'switch')
  const paint = () => { const light = document.documentElement.dataset.theme === 'light'; btn.setAttribute('aria-checked', String(light)); btn.setAttribute('aria-label', light ? 'Modo claro activado, cambiar a modo oscuro' : 'Modo oscuro activado, cambiar a modo claro'); btn.innerHTML = `<span class="theme-icon sun" aria-hidden="true">☀</span><span class="theme-knob" aria-hidden="true"></span><span class="theme-icon moon" aria-hidden="true">☾</span>` }
  btn.onclick = () => { const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = next; localStorage.setItem('motoideal-theme', next); paint() }
  paint(); document.body.appendChild(btn)
}
initEnvironmentBadge()
initTheme()
initLanguage()
const params = new URLSearchParams(location.search)
const sharedCity = params.get('use') === 'Ciudad'
if (questions.every(q => params.get(q.id) || (sharedCity && q.id === 'luggage' && params.get('gear')))) {
  questions.forEach(q => { const value = params.get(q.id); if (value) answers[q.id] = value })
  if (params.get('fuel')) answers.fuel = params.get('fuel')!
  const sharedBudget = params.get('budget')?.split('-').map(Number)
  if (sharedBudget?.length === 2 && sharedBudget.every(Number.isFinite)) { budgetMin = sharedBudget[0]; budgetMax = sharedBudget[1] }
  if (sharedCity && params.get('gear')) { answers.gear = params.get('gear')!; delete answers.luggage }
  showResult()
} else {
  const modelCount = String(bikes.length).replace(/\B(?=(\d{3})+(?!\d))/g, currentLang() === 'en' ? ',' : '.')
  const brandCount = new Set(bikes.map(b => brandOf(b.name))).size
  app.innerHTML = `<main class="home">
    <section class="hero">
      <div class="hero-content">
        <img class="logo" src="logo.webp" alt="" />
        <p class="hero-brand">Moto<span>Ideal</span></p>
        <h1 class="hero-title">¿Qué moto se adapta a ti?</h1>
        <p class="hero-lead"><strong>Deja de mirar anuncios. Tu moto ideal en 1 minuto, según tu carnet, tu altura y tu bolsillo.</strong> Tu top 3 de la misma familia, con porcentaje de encaje y consumo estimado.</p>
        <ul class="hero-chips">
          <li><strong>1 min</strong></li>
          <li><strong>${modelCount}</strong> modelos</li>
          <li><strong>${brandCount}</strong> marcas</li>
          
        </ul>
        <button id="start" class="hero-start">Empezar mi test, 1 minuto</button>
      </div>
    </section>
    ${homeTools()}
    <p class="note">Precios y costes orientativos, actualizados en cada revisión del catálogo.</p>
    <footer class="note">Creado por José María Holgado Carrasco</footer><nav class="legal-links" aria-label="Legal"><a href="mailto:motoideal.online@outlook.com">Contacto</a> · <a href="aviso-legal.html">Aviso legal</a> · <a href="privacidad.html">Privacidad</a> · <a href="cookies.html">Cookies</a></nav>
  </main>`
  document.querySelector('#start')?.addEventListener('click', showQuestion)
  bindHomeTools()
}
