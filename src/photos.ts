// Fotos verificadas de MotoIdeal.
// Regla de Jose: foto real solo con permiso o licencia libre verificada
// (uso comercial permitido), 100% ese modelo, entera, sin recortar la moto,
// sobre el fondo uniforme azul noche/naranja de tarjeta.
// Cada entrada debe llevar autor, licencia y página fuente para el crédito.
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
}
