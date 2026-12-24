/* Datos iniciales: catálogo sin precios (se cargan cuando llegue la lista actualizada).
   Cada producto tiene "options": las presentaciones con su precio (texto libre, se editan desde el panel).
   price: null  => "Consultar precio". */
(function () {
  const I = (f) => 'img/products/' + f + '?v=2';
  const FEAT = ['aguila-light', 'club-dorada', 'club-roja', 'costena-bacana', 'poker-botella', 'chivas-12', 'jack-daniels', 'old-parr-18'];
  let n = 0;
  /* "Docena" a precio normal: valor de la unidad x 12, redondeado a los $100 más cercanos.
     La unidad sale del precio de la presentación base (ej.: canasta x 30 -> precio / 30). Se omite si la presentación ya es de 12. */
  const dozens = (opts) => {
    const priced = opts.filter(o => o.price != null);
    return priced.map(o => {
      const m = o.label.match(/\bx\s*(\d+)/i), units = m ? +m[1] : 1;
      if (units === 12) return null;
      const size = o.label.replace(/\s*[-–]?\s*(Paca|Canasta|Caja|Botella)\s*x\s*\d+(\s*und)?/i, '').replace(/^(Botella|Litro)\s+(?=\d)/i, '').trim();
      return { label: 'Docena' + (priced.length > 1 && size ? ' · ' + size : ''), price: Math.round(o.price / units * 12 / 100) * 100, oldPrice: null };
    }).filter(Boolean);
  };
  const P = (cat, name, img, options, extra) => {
    const base = options.map(o => ({ label: o[0], price: o[1], oldPrice: o[2] || null }));
    const b = img ? img.replace(/\.\w+$/, '') : '';
    const feat = FEAT.includes(b);   // los destacados se muestran grandes, con la foto recortada sin fondo (img/cut/)
    return Object.assign({ id: 'p' + (++n), name, cat, desc: '', img: img ? I(img) : '', cut: '', options: base.concat(dozens(base)), seasons: [], featured: feat, active: true }, extra || {});
  };

  const products = [
    // ---- Cerveza
    P('cerveza', 'Águila Original Botella 330 cc', 'aguila-botella.webp', [['Canasta x 30 und', null]]),
    P('cerveza', 'Águila Original Lata 330 cc', 'aguila-lata.webp', [['Paca x 24 und', null]]),
    P('cerveza', 'Águila Light Botella 330 cc', 'aguila-light.webp', [['Canasta x 30 und', null]]),
    P('cerveza', 'Budweiser 250 cc no retornable', 'budweiser.jpg', [['Caja x 24 und', null]]),
    P('cerveza', 'Club Colombia Dorada Botella 330 cc', 'club-dorada.webp', [['Canasta x 30 und', null]]),
    P('cerveza', 'Club Colombia Roja Botella 330 cc', 'club-roja.webp', [['Canasta x 30 und', null]]),
    P('cerveza', 'Costeña Bacana Botella 330 cc', 'costena-bacana.webp', [['Canasta x 30 und', null]]),
    P('cerveza', 'Corona Nacional Botella 330 cc no retornable', 'corona.webp', [['Caja x 24 und', null]]),
    P('cerveza', 'Coronita Nacional Botella 210 cc no retornable', 'coronita.webp', [['Caja x 24 und', null]]),
    P('cerveza', 'Poker Original Botella 330 cc', 'poker-botella.webp', [['Canasta x 30 und', null]]),
    P('cerveza', 'Poker Original Lata 330 cc', 'poker-lata.webp', [['Paca x 24 und', null]]),
    P('cerveza', 'Stella Artois Botella 330 cc', 'stella-artois.webp', [['Caja x 24 und', null]]),
    // ---- Whisky
    P('whisky', 'Black & White', 'black-white.webp', [['Litro 1000 ml', null], ['Botella 700 ml', null]]),
    P('whisky', 'Buchanan\u2019s Deluxe 12 Años', 'buchanans-12.webp', [['Botella 750 ml', null]]),
    P('whisky', 'Buchanan\u2019s 18 Años', 'buchanans-18.webp', [['Botella 750 ml', null]]),
    P('whisky', 'Chivas Extra', 'chivas-extra.webp', [['Botella 700 ml', null]]),
    P('whisky', 'Chivas 12 Años', 'chivas-12.webp', [['Botella 700 ml', null]]),
    P('whisky', 'Glenfiddich 12 Años', 'glenfiddich-12.webp', [['Botella 750 ml', null]]),
    P('whisky', 'Glenlivet 12 Años', 'glenlivet-12.webp', [['Botella 700 ml', null]]),
    P('whisky', 'Jack Daniel\u2019s Tennessee', 'jack-daniels.webp', [['Botella 750 ml', null]]),
    P('whisky', 'Jack Daniel\u2019s Fire', 'jack-fire.webp', [['Botella 750 ml', null]]),
    P('whisky', 'Jack Daniel\u2019s Honey', 'jack-honey.webp', [['Botella 750 ml', null]]),
    P('whisky', 'Jameson', 'jameson.webp', [['Botella 700 ml', null]]),
    P('whisky', 'Johnnie Walker Sello Rojo', 'johnnie-walker-rojo.webp', [['Botella 700 ml', null]]),
    P('whisky', 'Old Parr 18 Años', 'old-parr-18.webp', [['Botella 750 ml', null]]),
    P('whisky', 'Something', 'something.webp', [['Botella 1000 ml', null], ['Botella 750 ml', null]]),
    // ---- Tequila
    P('tequila', 'Don Julio 70 \u201CMe quito el sombrero\u201D', 'don-julio-70.webp', [['Botella 700 ml', null]]),
    P('tequila', 'Don Julio Reposado', 'don-julio-reposado.webp', [['Botella 700 ml', null]]),
    P('tequila', 'Don Julio Añejo', 'don-julio-anejo.webp', [['Botella 700 ml', null]]),
    P('tequila', 'Don Julio Blanco', 'don-julio-blanco.webp', [['Botella 700 ml', null]]),
    P('tequila', 'Jimador Reposado', 'jimador-reposado.webp', [['Botella 750 ml', null]]),
    P('tequila', 'Jimador Cristalino', 'jimador-cristalino.webp', [['Botella 750 ml', null]]),
    P('tequila', 'Jimador Blanco', 'jimador-blanco.webp', [['Botella 750 ml', null]]),
    P('tequila', 'José Cuervo Tradicional', 'cuervo-tradicional.webp', [['Botella 750 ml', null]]),
    P('tequila', 'José Cuervo Plata', 'cuervo-plata.webp', [['Botella 750 ml', null]]),
    P('tequila', 'Olmeca Altos Reposado', 'olmeca-altos.webp', [['Botella 700 ml', null]]),
    P('tequila', 'Olmeca Reposado', 'olmeca-reposado.webp', [['Botella 700 ml', null]]),
    P('tequila', 'Olmeca Blanco', 'olmeca-blanco.webp', [['Botella 700 ml', null]]),
    P('tequila', 'Patrón Reposado', 'patron-reposado.webp', [['Botella 700 ml', null]]),
    P('tequila', '1800 Cristalino Añejo', '1800-cristalino.webp', [['Botella 750 ml', null]]),
    // ---- Ron
    P('ron', 'Bacardí Añejo', 'bacardi-anejo.webp', [['Botella 750 ml', null]]),
    P('ron', 'Bacardí Carta Blanca', 'bacardi-carta-blanca.webp', [['Botella 750 ml', null]]),
    P('ron', 'Bacardí Mojito', 'bacardi-mojito.webp', [['Botella 750 ml', null]]),
    P('ron', 'Bacardí Mandarina', 'bacardi-mandarina.webp', [['Botella 750 ml', null]]),
    P('ron', 'Bacardí Limón', 'bacardi-limon.webp', [['Botella 750 ml', null]]),
    P('ron', 'Bacardí Bahamas', 'bacardi-bahamas.webp', [['Botella 750 ml', null]]),
    P('ron', 'Medellín Dorado', 'medellin-dorado.webp', [['Botella 750 ml', null], ['Botella 375 ml', null]]),
    P('ron', 'Santa Fe 12 Años Nido de Cóndores', 'santa-fe-nido.webp', [['Botella 750 ml', null]]),
    P('ron', 'Santa Fe Añejo', 'santa-fe-anejo.webp', [['Botella 750 ml', null], ['Botella 375 ml', null]]),
    P('ron', 'Viejo de Caldas Tradicional', 'viejo-de-caldas.webp', [['Botella 1000 ml', null], ['Botella 750 ml', null]]),
    // ---- Aguardiente
    P('aguardiente', 'Aguardiente Amarillo', 'aguardiente-amarillo.webp', [['Botella 750 ml', null], ['Botella 375 ml', null]]),
    // ---- Ginebra
    P('ginebra', 'Beefeater London', 'beefeater-london.webp', [['Botella 700 ml', null]]),
    P('ginebra', 'Beefeater 24', 'beefeater-24.webp', [['Botella 700 ml', null]]),
    P('ginebra', 'Bombay', 'bombay.webp', [['Botella 700 ml', null]]),
    P('ginebra', 'Tanqueray London Gin', 'tanqueray.webp', [['Botella 700 ml', null]]),
    // ---- Bebidas sin alcohol
    P('sin-alcohol', 'Coca-Cola', 'coca-cola.webp', [['350 ml - Botella x 30', null], ['237 ml - Botella x 30', null], ['500 ml - Paca x 12', null], ['1,5 L - Paca x 12', null], ['250 ml mini - Paca x 12', null], ['3 L - Paca x 6', null]]),
    P('sin-alcohol', 'Coca-Cola Cero', 'coca-cola-cero.webp', [['Paca x 12', null]]),
    P('sin-alcohol', 'Quatro', 'quatro.webp', [['350 ml - Botella x 30', null], ['237 ml - Botella x 30', null], ['1,5 L - Paca x 12', null], ['400 ml - Paca x 12', null]]),
    P('sin-alcohol', 'Sprite', 'sprite.webp', [['350 ml - Botella x 30', null], ['237 ml - Botella x 30', null], ['400 ml - Paca x 12', null]]),
    P('sin-alcohol', 'Agua Cielo 320 ml', 'agua-cielo.webp', [['Paca x 24', null]]),
    P('sin-alcohol', 'Agua Cristal 300 ml', 'agua-cristal.webp', [['Paca x 24', null]]),
    P('sin-alcohol', 'Gatorade 500 ml', 'gatorade.webp', [['Paca x 12', null]]),
    P('sin-alcohol', 'Jugo Hit 500 ml', 'jugo-hit.webp', [['Paca x 12', null]])
  ];

  const settings = {
    business: {
      name: 'Licores Cajicá',
      slogan: 'Depósito de cerveza, licores y bebidas al por mayor en Cajicá',
      phone: '3053613029',
      whatsapp: '573053613029',
      address: '',
      nit: '',
      facebook: 'https://web.facebook.com/licorescajica',
      instagram: 'https://instagram.com/cajica24h/',
      docFooter: 'Gracias por su compra.'
    },
    hero: {
      title: 'Tu depósito de cerveza en Cajicá',
      subtitle: 'Venta al por mayor de cerveza, licores y bebidas. Pide por WhatsApp y lo llevamos a tu local.',
      video: ''
    },
    cats: [
      { id: 'cerveza', name: 'Cerveza', emoji: '🍺' },
      { id: 'whisky', name: 'Whisky', emoji: '🥃' },
      { id: 'tequila', name: 'Tequila', emoji: '🌵' },
      { id: 'ron', name: 'Ron', emoji: '🏴‍☠️' },
      { id: 'aguardiente', name: 'Aguardiente', emoji: '🍶' },
      { id: 'ginebra', name: 'Ginebra', emoji: '🍸' },
      { id: 'sin-alcohol', name: 'Sin alcohol', emoji: '🥤' }
    ],
    ageGate: true
  };

  const seasons = [
    { id: 'navidad', name: 'Navidad', mode: 'on', from: '12-01', to: '01-06', color: '#c1121f', color2: '#1b7f4b', decor: 'nieve', banner: 'Navidad en Licores Cajicá: brinda con nosotros', tagline: 'Combos y promociones de Navidad' },
    { id: 'semana-santa', name: 'Semana Santa', mode: 'off', from: '03-20', to: '04-20', color: '#5b2a86', color2: '#c9a227', decor: 'petalos', banner: 'Semana Santa: pide con anticipación', tagline: 'Para compartir en familia' },
    { id: 'halloween', name: 'Halloween', mode: 'off', from: '10-20', to: '11-01', color: '#e8590c', color2: '#2b1b3d', decor: 'brasas', banner: 'Halloween: noche de brindis', tagline: 'Promociones de Halloween' }
  ];

  /* version del catálogo inicial: súbala cuando cambie la lista de arriba para que los navegadores que ya visitaron el sitio la recarguen */
  window.LC_DEFAULTS = { version: '2026-12-24j', products, settings, seasons };
})();
