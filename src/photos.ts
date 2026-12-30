// Fotos verificadas de MotoIdeal.
// Regla de Jose: foto real solo con permiso o licencia libre verificada
// (uso comercial permitido), 100% ese modelo, entera, sin recortar la moto,
// sobre el fondo uniforme azul noche/naranja de tarjeta.
// Cada entrada debe llevar autor, licencia y página fuente para el crédito.
// 2026-12-30: Zontes, Voge y ZXMOTO con permiso expreso de Grupo Onex
// (Pilar Olivares, 2026-12-30), fotos de sus webs oficiales, sin modificar
// salvo tamaño, crédito visible en el puntito y enlace a la web oficial.
// Los archivos viven en public/bikes/ (webp).
export type VerifiedPhoto = {
  file: string
  author: string
  license: string
  sourceUrl: string
  // Fondo de la paleta que contrasta con el color dominante de la moto:
  // moto negra -> 'claro', moto naranja -> 'noche', resto -> 'noche'.
  bg?: 'noche' | 'claro' | 'naranja-suave'
}

export const verifiedPhotos: Record<string, VerifiedPhoto> = {
  'Yamaha NMAX 125': { file: 'bikes/yamaha-nmax-125.webp', author: 'AVMOTO', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Yamaha_NMAX_125_2025.jpg', bg: 'noche' },
  'Yamaha MT-07': { file: 'bikes/yamaha-mt-07.webp', author: 'Chanokchon', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2025_Yamaha_MT-07_Y-AMT.jpg', bg: 'noche' },
  'Yamaha Ténéré 700': { file: 'bikes/yamaha-tenere-700.webp', author: 'Chanokchon', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2025_Yamaha_T%C3%A9n%C3%A9r%C3%A9_700.jpg', bg: 'noche' },
  'Honda X-ADV 750': { file: 'bikes/honda-x-adv-750.webp', author: 'Chanokchon', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2025_Honda_X-ADV_750.jpg', bg: 'noche' },
  'Yamaha TMAX 560': { file: 'bikes/yamaha-tmax-560.webp', author: 'Corvettec6r', license: 'CC BY 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2025_Yamaha_TMAX_560.jpg', bg: 'claro' },
  'Honda CRF300L': { file: 'bikes/honda-crf300l.webp', author: 'Chanokchon', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2024_Honda_CRF300L.jpg', bg: 'noche' },
  'Royal Enfield Himalayan 450': { file: 'bikes/royal-enfield-himalayan-450.webp', author: 'Rouv1505', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Royal-Enfield-Himalayan-450.jpg', bg: 'noche' },
  'Honda CRF1100L Africa Twin': { file: 'bikes/honda-crf1100l-africa-twin.webp', author: 'Chanokchon', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2025_Honda_CRF1100L_Africa_Twin_DCT.jpg', bg: 'noche' },
  'Kawasaki Versys 650': { file: 'bikes/kawasaki-versys-650.webp', author: 'AVMOTO', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kawasaki_Versys_650_2025.jpg', bg: 'noche' },
  'Suzuki V-Strom 650': { file: 'bikes/suzuki-v-strom-650.webp', author: 'Anubis85 KH', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Suzuki_V-Strom_650_XT_MY2018.jpg', bg: 'noche' },
  'Yamaha MT-09': { file: 'bikes/yamaha-mt-09.webp', author: 'Chanokchon', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2024_Yamaha_MT-09.jpg', bg: 'claro' },
  'BMW F 900 GS': { file: 'bikes/bmw-f-900-gs.webp', author: 'Wikisympathisant', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:BMW_F900_GS_left_2024-06.jpg', bg: 'noche' },
  'Ducati Monster': { file: 'bikes/ducati-monster.webp', author: 'AnotherLocalAuthor', license: 'CC0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Monster%2B_937_a.jpg', bg: 'noche' },
  'Triumph Bonneville T120': { file: 'bikes/triumph-bonneville-t120.webp', author: 'Vauxford', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2021_Triumph_Bonneville_T120.jpg', bg: 'noche' },
  'Harley-Davidson Nightster': { file: 'bikes/harley-davidson-nightster.webp', author: 'Chris Woodrich', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Harley-Davidson_Nightster_parked_at_Hogs_for_Hospice,_Leamington,_Ontario,_2025-08-02.jpg', bg: 'claro' },
  'Honda Forza 350': { file: 'bikes/honda-forza-350.webp', author: 'Chanokchon', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:2024_Honda_Forza_350_Roadsync_Type.jpg', bg: 'claro' },
  'Rieju Aventura Rally 307': { file: 'bikes/rieju-rally-307.webp', author: 'Rieju', license: 'Permiso de Vanessa', sourceUrl: 'https://rieju.com', bg: 'noche' },
  'Rieju Marathon 125': { file: 'bikes/rieju-marathon-125.webp', author: 'Rieju', license: 'Permiso de Vanessa', sourceUrl: 'https://rieju.com', bg: 'noche' },
  'Zontes 125 G1': { file: 'bikes/zontes-125-g1.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 125M': { file: 'bikes/zontes-125m.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 125U': { file: 'bikes/zontes-125u.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 350R': { file: 'bikes/zontes-350r.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 350S': { file: 'bikes/zontes-350s.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 350T': { file: 'bikes/zontes-350t.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 350V': { file: 'bikes/zontes-350v.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 350X': { file: 'bikes/zontes-350x.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 368D': { file: 'bikes/zontes-368d.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 368E': { file: 'bikes/zontes-368e.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 368G': { file: 'bikes/zontes-368g.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 368M': { file: 'bikes/zontes-368m.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 703F': { file: 'bikes/zontes-703f.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/modelo/703f/', bg: 'noche' },
  'Zontes 703R': { file: 'bikes/zontes-703r.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 703RR': { file: 'bikes/zontes-703rr.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Zontes 703T': { file: 'bikes/zontes-703t.webp', author: 'Zontes', license: 'Permiso Grupo Onex', sourceUrl: 'https://zontesmotos.es/gama/', bg: 'noche' },
  'Voge 125R': { file: 'bikes/voge-125r.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/gama-naked/', bg: 'noche' },
  'Voge 300 Rally': { file: 'bikes/voge-300-rally.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/gama-adventure/', bg: 'noche' },
  'Voge 350AC': { file: 'bikes/voge-350ac.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/oportunidades/', bg: 'noche' },
  'Voge 525R': { file: 'bikes/voge-525r.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/oportunidades/', bg: 'noche' },
  'Voge 625R': { file: 'bikes/voge-625r.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/gama-naked/', bg: 'noche' },
  'Voge DS525X': { file: 'bikes/voge-ds525x.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/modelos/525dsx/', bg: 'noche' },
  'Voge DS625X': { file: 'bikes/voge-ds625x.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/modelos/625dsx/', bg: 'noche' },
  'Voge DS800 Rally': { file: 'bikes/voge-ds800-rally.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/modelos/ds800-rally/', bg: 'noche' },
  'Voge DS900X': { file: 'bikes/voge-ds900x.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/modelos/900dsx/', bg: 'noche' },
  'Voge SR1 125': { file: 'bikes/voge-sr1-125.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/gama-scooters/', bg: 'noche' },
  'Voge SR3': { file: 'bikes/voge-sr3.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/gama-scooters/', bg: 'noche' },
  'Voge SR4 Max': { file: 'bikes/voge-sr4-max.webp', author: 'Voge', license: 'Permiso Grupo Onex', sourceUrl: 'https://vogespain.es/oportunidades/', bg: 'noche' },
  'ZXMoto 500F': { file: 'bikes/zxmoto-500f.webp', author: 'ZXMOTO', license: 'Permiso Grupo Onex', sourceUrl: 'https://zxmoto.es/modelo/500f/', bg: 'noche' },
  'ZXMoto 500RR': { file: 'bikes/zxmoto-500rr.webp', author: 'ZXMOTO', license: 'Permiso Grupo Onex', sourceUrl: 'https://zxmoto.es/modelo/500rr/', bg: 'noche' },
  'ZXMoto 820RR': { file: 'bikes/zxmoto-820rr.webp', author: 'ZXMOTO', license: 'Permiso Grupo Onex', sourceUrl: 'https://zxmoto.es/modelo/820rr/', bg: 'noche' },
}
