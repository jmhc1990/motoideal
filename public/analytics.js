/*
 * Visitas reales de MotoIdeal con Cloudflare Web Analytics.
 * Sin cookies de seguimiento: solo cuenta visitas de forma agregada.
 *
 * Para que tus propios dispositivos no cuenten como visitas reales,
 * abre una vez https://motoideal.es/?interno=1 en cada uno.
 * Para volver a contar en ese dispositivo: ?interno=0
 */
(function () {
  var INTERNAL_KEY = 'motoIdealInterno'
  // Marca que ya usa la app con ?env=test para excluir un navegador.
  var APP_EXCLUSION_KEY = 'motoideal-analytics-excluded'
  var PRODUCTION_HOSTS = ['motoideal.es', 'www.motoideal.es']

  try {
    var params = new URLSearchParams(location.search)

    if (params.has('interno')) {
      if (params.get('interno') === '1') localStorage.setItem(INTERNAL_KEY, '1')
      if (params.get('interno') === '0') localStorage.removeItem(INTERNAL_KEY)

      // Quitamos el parámetro de la barra de direcciones: ya quedó guardado.
      params.delete('interno')
      var query = params.toString()
      history.replaceState(
        null,
        '',
        location.pathname + (query ? '?' + query : '') + location.hash,
      )
    }

    if (localStorage.getItem(INTERNAL_KEY) === '1') return
    if (localStorage.getItem(APP_EXCLUSION_KEY) === '1') return
  } catch (error) {
    // Si el navegador bloquea el almacenamiento local, se mide igual
    // de forma agregada. Nunca debe romper la web por contar visitas.
  }

  // Solo cuenta el dominio real: local, previews y CI no son visitas.
  if (PRODUCTION_HOSTS.indexOf(location.hostname.toLowerCase()) === -1) return

  var beacon = document.createElement('script')
  beacon.type = 'module'
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  // El token identifica motoideal.es dentro de Cloudflare, no es una clave privada.
  beacon.dataset.cfBeacon = JSON.stringify({
    token: '382ab80571a34c599324e115889f091f',
  })
  document.body.appendChild(beacon)
})()
