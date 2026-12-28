import type { Bike } from './bikes'

// Tu plan hasta tu moto: dado el modelo que quieres y tu punto de partida,
// calcula los hitos de carnet hasta poder llevarlo. Sin registro y sin pedir
// datos sensibles: edad, carnet actual y provincia solo si quieres darla.
// Los costes son rangos orientativos de España, nunca un precio cerrado:
// cambian según la provincia, la autoescuela y los suspensos.

export type CarnetActual = 'ninguno' | 'AM' | 'A1' | 'A2' | 'A' | 'B'
export type CarnetMoto = 'AM' | 'A1' | 'A2' | 'A'

export interface DatosRuta {
  moto: Bike
  edad: number
  carnet: CarnetActual
  /** Antigüedad del B en años; solo importa si carnet es 'B'. */
  anosCarnetB?: number
  provincia?: string
}

export interface Hito {
  titulo: string
  detalle: string
  /** Rango orientativo en euros; null cuando el hito no cuesta dinero. */
  coste: [number, number] | null
}

export interface Ruta {
  carnetNecesario: CarnetMoto
  /** True si hoy ya puedes llevarla, aunque sea limitada. */
  yaPuedes: boolean
  hitos: Hito[]
  /** Moto legal para empezar mientras llega la soñada; null si ya la llevas. */
  motoPuente: Bike | null
  siguientePaso: string
}

// Rangos de mercado España (autoescuela, tasas y reconocimiento incluidos).
const COSTE_CARNET: Record<CarnetMoto, [number, number]> = {
  AM: [250, 450],
  A1: [400, 700],
  A2: [500, 900],
  A: [250, 450], // curso de acceso progresivo, sin examen
}
const COSTE_EQUIPACION: [number, number] = [350, 600]
const COSTE_LIMITACION: [number, number] = [200, 350]

const ORDEN: Record<CarnetMoto, number> = { AM: 0, A1: 1, A2: 2, A: 3 }
const EDAD_MINIMA: Record<CarnetMoto, number> = { AM: 15, A1: 16, A2: 18, A: 20 }

/** Carnet que pide la moto tal y como sale de fábrica, sin limitar. */
export function carnetQueNecesita(moto: Bike): CarnetMoto {
  if (moto.fuel === 'electrica' && moto.licenseClass) return moto.licenseClass
  if (moto.topSpeedKmh && moto.topSpeedKmh <= 45) return 'AM'
  if (moto.cc <= 125 && moto.power <= 15) return 'A1'
  if (moto.power <= 47) return 'A2'
  return 'A'
}

/**
 * Nivel de moto que ya cubre tu carnet. El B con más de 3 años cubre las
 * motos del A1 solo dentro de España; con menos antigüedad, ninguna.
 */
function nivelActual(datos: DatosRuta): number {
  if (datos.carnet === 'ninguno') return -1
  if (datos.carnet === 'B') return (datos.anosCarnetB ?? 0) > 3 ? ORDEN.A1 : -1
  return ORDEN[datos.carnet]
}

function hitoCarnet(carnet: CarnetMoto, edad: number): Hito {
  const minima = EDAD_MINIMA[carnet]
  const espera = edad < minima ? ` Podrás sacártelo a los ${minima} años.` : ''
  const detalle: Record<CarnetMoto, string> = {
    AM: 'Ciclomotores de hasta 45 km/h.',
    A1: 'Motos de hasta 125 cc y 15 CV.',
    A2: 'Motos de hasta 47 CV, o más potentes limitadas a 47 CV.',
    A: 'Sin límite de potencia. Se llega con 2 años de A2 y un curso, sin examen.',
  }
  return {
    titulo: `Sácate el carnet ${carnet}`,
    detalle: detalle[carnet] + espera,
    coste: COSTE_CARNET[carnet],
  }
}

/**
 * Moto puente: una legal para el nivel que tendrás en el primer hito,
 * de la misma familia que la soñada si puede ser, y de las asequibles.
 * Si la soñada es limitable, la puente es ella misma limitada.
 */
function buscarMotoPuente(moto: Bike, catalogo: Bike[], nivel: number): Bike | null {
  if (nivel >= ORDEN.A2 && moto.limitableA2) return moto
  const candidatas = catalogo.filter(
    (b) =>
      !b.secondHandOnly &&
      b.name !== moto.name &&
      ORDEN[carnetQueNecesita(b)] <= nivel &&
      b.power >= 8,
  )
  const mismaFamilia = candidatas.filter((b) => b.family === moto.family)
  const lista = mismaFamilia.length > 0 ? mismaFamilia : candidatas
  // Precio medio bajo: ni la más barata rara ni una premium para empezar.
  return [...lista].sort((a, b) => a.price - b.price)[Math.min(2, lista.length - 1)] ?? null
}

export function calcularRuta(datos: DatosRuta, catalogo: Bike[]): Ruta {
  const { moto, edad } = datos
  const necesario = carnetQueNecesita(moto)
  const nivel = nivelActual(datos)
  const hitos: Hito[] = []

  // Ya la puedes llevar: o tu carnet cubre la moto, o cubre su versión
  // limitada a 47 CV con el A2.
  const limitadaConA2 = necesario === 'A' && moto.limitableA2 && nivel >= ORDEN.A2
  if (nivel >= ORDEN[necesario] || limitadaConA2) {
    hitos.push({
      titulo: limitadaConA2 ? `Hoy puedes llevarla limitada a 47 CV` : 'Hoy ya puedes llevarla',
      detalle: limitadaConA2
        ? `Con tu A2 la ${moto.name} va limitada; al cumplir 2 años de A2, curso del A y a deslimitarla.`
        : `Tu carnet ya cubre la ${moto.name}. Solo te falta equipación y seguro.`,
      coste: null,
    })
    if (limitadaConA2) hitos.push(hitoCarnet('A', edad))
    hitos.push({
      titulo: 'Equipación básica',
      detalle: 'Casco homologado, guantes y chaqueta con protecciones.',
      coste: COSTE_EQUIPACION,
    })
    return {
      carnetNecesario: necesario,
      yaPuedes: true,
      hitos,
      motoPuente: null,
      siguientePaso: limitadaConA2
        ? 'Pide presupuesto de limitación A2 en un taller o concesionario.'
        : 'Pide precio cerrado con seguro y equipación antes de firmar nada.',
    }
  }

  // Hoy: qué puedes llevar ya, si algo.
  if (datos.carnet === 'B' && nivel === ORDEN.A1) {
    hitos.push({
      titulo: 'Hoy ya puedes llevar una 125',
      detalle: 'Con el B de más de 3 años puedes llevar motos del A1 dentro de España.',
      coste: null,
    })
  }

  // Escalera de carnets que faltan, en orden. Al A solo se llega desde el
  // A2, así que si la moto pide A y no tienes A2, el A2 va primero.
  const faltan: CarnetMoto[] = []
  if (necesario === 'A' && nivel < ORDEN.A2) faltan.push('A2')
  if (nivel < ORDEN[necesario]) faltan.push(necesario)
  for (const carnet of faltan) {
    hitos.push(hitoCarnet(carnet, edad))
    // Si el camino pasa por el A2 y la moto es limitable, la disfrutas
    // limitada mientras cumples los 2 años para el A.
    if (carnet === 'A2' && necesario === 'A' && moto.limitableA2) {
      hitos.push({
        titulo: `Con el A2, la ${moto.name} limitada a 47 CV`,
        detalle: 'La misma moto, limitada. Al pasar al A la deslimitas y no cambias de moto.',
        coste: COSTE_LIMITACION,
      })
    }
  }

  hitos.push({
    titulo: `Tu moto: ${moto.name}`,
    detalle:
      necesario === 'A'
        ? 'Con el carnet A la llevas sin limitar, con toda su potencia.'
        : `Con el carnet ${necesario} la llevas tal cual, sin limitar.`,
    coste: null,
  })
  hitos.push({
    titulo: 'Equipación básica',
    detalle: 'Casco homologado, guantes y chaqueta con protecciones.',
    coste: COSTE_EQUIPACION,
  })

  // Puente para el primer nivel que alcances (o el que ya tienes).
  const nivelPuente = Math.max(nivel, faltan.length > 0 ? ORDEN[faltan[0]] : nivel)
  const motoPuente = nivelPuente >= ORDEN.A1 ? buscarMotoPuente(moto, catalogo, nivelPuente) : null

  const primerCarnet = faltan[0]
  return {
    carnetNecesario: necesario,
    yaPuedes: false,
    hitos,
    motoPuente,
    siguientePaso:
      edad < EDAD_MINIMA[primerCarnet]
        ? `Ahorra y prepárate: a los ${EDAD_MINIMA[primerCarnet]} años podrás sacarte el ${primerCarnet}.`
        : `Esta semana: pide precio del carnet ${primerCarnet} en dos autoescuelas${datos.provincia ? ` de ${datos.provincia}` : ''} y compara qué incluye.`,
  }
}

/** Suma de rangos de los hitos con coste, para enseñar el total orientativo. */
export function costeTotalRuta(ruta: Ruta): [number, number] {
  return ruta.hitos.reduce<[number, number]>(
    ([min, max], hito) => (hito.coste ? [min + hito.coste[0], max + hito.coste[1]] : [min, max]),
    [0, 0],
  )
}

/**
 * Buscador de la moto soñada, tolerante a cómo escribe la gente:
 * "x adv", "x-adv", "xadv750" o "t max" encuentran el modelo igual.
 * La clave es comparar sin espacios, guiones ni acentos.
 */
export function claveBusqueda(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    // La Benelli se llama «TRK 902 Xplorer», pero casi todo el mundo la
    // busca como «Explorer»: sin este alias no salía ni en sugerencias.
    .replace(/explorer/g, 'xplorer')
}

// Palabras de la búsqueda, para cuando la frase entera no encaja tal cual:
// otro orden («902 TRK Benelli») o una palabra de más («... Explorer 2025»)
// no deben dejar el buscador en blanco si el modelo está claro.
function palabrasBusqueda(consulta: string): string[] {
  return consulta
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((palabra) => palabra.length >= 2)
    .map((palabra) => (palabra === 'explorer' ? 'xplorer' : palabra))
}

// Modelos que contienen casi todas las palabras buscadas (todas menos una
// como mucho, y al menos dos), del que más encaja al que menos.
function porPalabras(consulta: string, disponibles: Bike[]): { moto: Bike; aciertos: number }[] {
  const palabras = palabrasBusqueda(consulta)
  if (palabras.length < 2) return []
  const minimo = Math.max(2, palabras.length - 1)
  return disponibles
    .map((moto) => ({
      moto,
      aciertos: palabras.filter((palabra) => claveBusqueda(moto.name).includes(palabra)).length,
    }))
    .filter(({ aciertos }) => aciertos >= minimo)
    .sort((a, b) => b.aciertos - a.aciertos || a.moto.cc - b.moto.cc)
}

// Familias que se confunden o se comparan entre sí: si buscas una, sale la
// escala completa de la familia, de menor a mayor cilindrada, para ver el
// camino entero (125 para empezar y la grande como meta).
const FAMILIAS_SIMILARES: string[][] = [
  ['tmax', 'nmax', 'xmax'],
  ['forza', 'xadv', 'adv350', 'pcx125', 'sh125i', 'sh350i'],
]

function familiaDe(claveConsulta: string): string[] | null {
  return FAMILIAS_SIMILARES.find((familia) =>
    familia.some((clave) => claveConsulta.includes(clave)),
  ) ?? null
}

/** Sugerencias en escala: de menor a mayor cilindrada, con su carnet. */
export function buscarModelosRuta(consulta: string, catalogo: Bike[], limite = 8): Bike[] {
  const clave = claveBusqueda(consulta)
  if (clave.length < 2) return []
  const disponibles = catalogo.filter((b) => !b.secondHandOnly)
  const familia = familiaDe(clave)
  const encontradas = familia
    ? disponibles.filter((b) => familia.some((c) => claveBusqueda(b.name).includes(c)))
    : disponibles.filter((b) => claveBusqueda(b.name).includes(clave))
  if (encontradas.length > 0) {
    return encontradas
      .sort((a, b) => a.cc - b.cc || a.name.localeCompare(b.name, 'es'))
      .slice(0, limite)
  }
  // La frase entera no encaja: se sugiere por palabras, mejor encaje primero.
  return porPalabras(consulta, disponibles).slice(0, limite).map(({ moto }) => moto)
}

/**
 * Modelo elegido al enviar: vale el nombre exacto o una búsqueda que solo
 * encaje con un modelo ("xadv" -> Honda X-ADV 750). Si encaja con varios
 * ("forza"), devuelve null y la pantalla pide pulsar una sugerencia.
 */
export function resolverModeloRuta(consulta: string, catalogo: Bike[]): Bike | null {
  const clave = claveBusqueda(consulta)
  if (!clave) return null
  const disponibles = catalogo.filter((b) => !b.secondHandOnly)
  const exacta = disponibles.find((b) => claveBusqueda(b.name) === clave)
  if (exacta) return exacta
  const directas = disponibles.filter((b) => claveBusqueda(b.name).includes(clave))
  if (directas.length === 1) return directas[0]
  if (directas.length > 1) return null
  // Sin encaje directo, por palabras solo se resuelve si un modelo gana
  // claro a los demás; si hay empate, que elija en las sugerencias.
  const porPalabra = porPalabras(consulta, disponibles)
  if (porPalabra.length === 0) return null
  if (porPalabra.length > 1 && porPalabra[0].aciertos === porPalabra[1].aciertos) return null
  return porPalabra[0].moto
}
