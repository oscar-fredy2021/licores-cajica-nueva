/* Núcleo compartido por la tienda y el panel.
   Los datos se guardan en localStorage del navegador (prototipo).
   Todo el acceso a datos pasa por DB, para poder cambiarlo por una base de datos real (Supabase/Firebase) sin tocar el resto. */
(function () {
  const PFX = 'lc_';
  const read = (k, fb) => { try { const v = localStorage.getItem(PFX + k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } };
  const write = (k, v) => {
    try { localStorage.setItem(PFX + k, JSON.stringify(v)); return true; }
    catch (e) { alert('No hay espacio para guardar. Reduce el tamaño de las fotos o exporta una copia de seguridad.'); return false; }
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // Catálogo inicial versionado: si cambia la versión y nadie ha editado nada desde el panel, se cargan los productos nuevos.
  // Si ya se editó algo (marca "edited"), NUNCA se reemplaza: lo que el administrador guardó se respeta.
  if (read('pver', null) !== LC_DEFAULTS.version) {
    if (!read('edited', false)) { localStorage.removeItem(PFX + 'products'); localStorage.removeItem(PFX + 'seasons'); }
    write('pver', LC_DEFAULTS.version);
  }
  const markEdited = () => write('edited', true);
  const DB = {
    get products() { return read('products', null) || (write('products', clone(LC_DEFAULTS.products)), clone(LC_DEFAULTS.products)); },
    set products(v) { write('products', v); markEdited(); },
    get settings() {
      const s = read('settings', null) || clone(LC_DEFAULTS.settings);
      const d = LC_DEFAULTS.settings;
      s.business = Object.assign({}, d.business, s.business || {});
      s.hero = Object.assign({}, d.hero, s.hero || {});
      s.cats = s.cats && s.cats.length ? s.cats : clone(d.cats);
      return s;
    },
    set settings(v) { write('settings', v); },
    get seasons() { return read('seasons', null) || (write('seasons', clone(LC_DEFAULTS.seasons)), clone(LC_DEFAULTS.seasons)); },
    set seasons(v) { write('seasons', v); markEdited(); },
    get promos() { return read('promos', []); },
    set promos(v) { write('promos', v); },
    get orders() { return read('orders', []); },
    set orders(v) { write('orders', v); },
    get docs() { return read('docs', []); },
    set docs(v) { write('docs', v); },
    get auth() { return read('auth', null); },
    set auth(v) { write('auth', v); },
    nextNo(kind) {
      const c = read('counters', {});
      c[kind] = (c[kind] || 0) + 1;
      write('counters', c);
      const pre = { order: 'PED', cotizacion: 'COT', recibo: 'REC' }[kind] || 'DOC';
      return pre + '-' + String(c[kind]).padStart(4, '0');
    },
    export() {
      const o = {};
      ['products', 'settings', 'seasons', 'orders', 'docs', 'counters', 'auth', 'promos'].forEach(k => o[k] = read(k, null));
      return o;
    },
    import(o) {
      ['products', 'settings', 'seasons', 'orders', 'docs', 'counters', 'auth', 'promos'].forEach(k => { if (o[k] != null) write(k, o[k]); });
      markEdited();
    },
    reset() { Object.keys(localStorage).filter(k => k.startsWith(PFX) && k !== PFX + 'auth' && k !== PFX + 'age').forEach(k => localStorage.removeItem(k)); }
  };

  const fmt = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
  const money = (n) => (n == null || n === '' || isNaN(n)) ? '—' : fmt.format(Number(n));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => (p || 'id') + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const fdate = (iso) => new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' });
  const fdatetime = (iso) => new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  /* Una temporada está activa si está "on", o "auto" y la fecha de hoy cae en su rango (MM-DD, puede cruzar de año). */
  function seasonActive(s, now) {
    if (s.mode === 'on') return true;
    if (s.mode !== 'auto') return false;
    now = now || new Date();
    const md = String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    return s.from <= s.to ? (md >= s.from && md <= s.to) : (md >= s.from || md <= s.to);
  }
  const activeSeasons = () => DB.seasons.filter(s => seasonActive(s));

  /* Imagen de reemplazo cuando un producto no tiene foto. */
  function placeholder(name, catEmoji) {
    // Tarjeta con el nombre del producto (sin textos de "próximamente"), en los colores de la marca.
    const words = String(name || '').split(/\s+/), lines = [''];
    words.forEach(w => { const l = lines[lines.length - 1]; if ((l + ' ' + w).trim().length > 14 && l) lines.push(w); else lines[lines.length - 1] = (l + ' ' + w).trim(); });
    const shown = lines.slice(0, 4), y0 = 190 - (shown.length - 1) * 13;
    const t = shown.map((l, i) => `<text x="150" y="${y0 + i * 28}" font-size="24" font-weight="800" fill="#fff" text-anchor="middle" font-family="Arial Black,Arial,sans-serif">${esc(l)}</text>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0a10"/><stop offset="1" stop-color="#b3101f"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/><text x="150" y="88" font-size="64" text-anchor="middle" dominant-baseline="middle">${catEmoji || '🍺'}</text>${t}</svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  async function sha256(text) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  }

  /* Reduce una foto subida a máx. 640 px (webp) para que quepa en el almacenamiento. */
  function resizeImage(file, max) {
    max = max || 640;
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onerror = rej;
      r.onload = () => {
        const im = new Image();
        im.onerror = rej;
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/webp', 0.82));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  /* Foto de producto al formato de la tienda: cuadrada de 640 px, producto centrado con margen.
     - Con fondo liso y claro (ej.: blanco): separa el producto del fondo y lo pone sobre el degradado gris-beige de las demás fotos, con una sombra suave en el piso.
       Si el producto es transparente/claro y no se logra separar bien, se deja con su fondo (o se desmarca "studio").
     - Con otro fondo liso: recorta el exceso, centra y rellena con el mismo color.
     - Con una escena (sombras, degradados): la acomoda completa dentro del cuadrado.
     - Las fotos con transparencia (PNG) quedan sobre blanco. */
  function fitProductImage(file, size, studio) {
    size = size || 640; studio = studio !== false;
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onerror = rej;
      r.onload = () => {
        const im = new Image();
        im.onerror = rej;
        im.onload = () => {
          const k = Math.min(1, 900 / Math.max(im.width, im.height));
          const w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
          const img = g.getImageData(0, 0, w, h), d = img.data;
          const b = Math.max(2, Math.min(8, Math.floor(Math.min(w, h) / 20)));
          const corner = (x0, y0) => { let a = 0, e = 0, f = 0, n = 0; for (let y = y0; y < y0 + b; y++) for (let x = x0; x < x0 + b; x++) { const i = (y * w + x) * 4; a += d[i]; e += d[i + 1]; f += d[i + 2]; n++; } return [a / n, e / n, f / n]; };
          const cs = [corner(0, 0), corner(w - b, 0), corner(0, h - b), corner(w - b, h - b)];
          const avg = [0, 1, 2].map(i => cs.reduce((s, q) => s + q[i], 0) / 4);
          const uniform = cs.every(q => Math.hypot(q[0] - avg[0], q[1] - avg[1], q[2] - avg[2]) < 22);
          const light = (avg[0] * .299 + avg[1] * .587 + avg[2] * .114) > 205;
          const out = document.createElement('canvas'); out.width = out.height = size;
          const og = out.getContext('2d'); og.imageSmoothingQuality = 'high';
          const done = () => res(out.toDataURL('image/webp', 0.86));
          const tol = 34;

          /* 1) separar el producto del fondo (relleno desde los bordes) */
          if (uniform && light && studio) {
            const N = w * h, bg = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
            const dist = (i) => Math.hypot(d[i] - avg[0], d[i + 1] - avg[1], d[i + 2] - avg[2]);
            const isBg = (i) => { if (dist(i) <= tol) return true; const mn = Math.min(d[i], d[i + 1], d[i + 2]), mx = Math.max(d[i], d[i + 1], d[i + 2]); return mn >= 160 && mx - mn <= 36; };
            const push = (x, y) => { const p = y * w + x; if (!bg[p] && isBg(p * 4)) { bg[p] = 1; q[qt++] = p; } };
            for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
            for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
            while (qh < qt) { const p = q[qh++], x = p % w, y = (p / w) | 0; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
            for (let pass = 0; pass < 2; pass++) {   // quita el halo claro del borde
              const add = [];
              for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
                const p = y * w + x; if (bg[p] || !(bg[p - 1] || bg[p + 1] || bg[p - w] || bg[p + w])) continue;
                const i = p * 4, mn = Math.min(d[i], d[i + 1], d[i + 2]), mx = Math.max(d[i], d[i + 1], d[i + 2]);
                if (mn >= 130 && mx - mn <= 46) add.push(p);
              }
              add.forEach(p => { bg[p] = 1; });
            }
            let x0 = w, y0 = h, x1 = -1, y1 = -1, solid = 0;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              const p = y * w + x, i = p * 4;
              if (bg[p]) { d[i + 3] = 0; continue; }
              const edge = bg[p - 1] || bg[p + 1] || bg[p - w] || bg[p + w];
              d[i + 3] = edge ? Math.round(255 * Math.min(1, Math.max(.25, (dist(i) - tol) / 40))) : 255;
              solid++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            }
            const frac = solid / N;
            if (x1 > x0 && frac > 0.03 && frac < 0.85) {
              g.putImageData(img, 0, 0);
              const cw = x1 - x0 + 1, ch = y1 - y0 + 1, inner = size * 0.84, s = Math.min(inner / cw, inner / ch);
              const dw = Math.round(cw * s), dh = Math.round(ch * s), dx = Math.round((size - dw) / 2), dy = Math.round((size - dh) / 2);
              const gr = og.createRadialGradient(size * .5, size * .4, size * .04, size * .5, size * .5, size * .78);   // fondo gris-beige de estudio
              gr.addColorStop(0, '#f4f2ee'); gr.addColorStop(.55, '#e6e2db'); gr.addColorStop(1, '#d5d0c7');
              og.fillStyle = gr; og.fillRect(0, 0, size, size);
              const sh = og.createRadialGradient(size / 2, dy + dh, 1, size / 2, dy + dh, dw * .5);   // sombra suave en el piso
              sh.addColorStop(0, 'rgba(0,0,0,.30)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
              og.save(); og.translate(0, dy + dh); og.scale(1, .12); og.translate(0, -(dy + dh)); og.fillStyle = sh; og.fillRect(size / 2 - dw * .5, dy + dh - dw * .5, dw, dw); og.restore();
              og.drawImage(c, x0, y0, cw, ch, dx, dy, dw, dh);
              return done();
            }
            g.drawImage(im, 0, 0, w, h);   // no se pudo separar bien: sigue el caso normal
            g.putImageData(g.getImageData(0, 0, w, h), 0, 0);
          }

          /* 2) fondo liso (otro color) o escena */
          const d2 = (() => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; })();
          let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1, trimmed = false;
          if (uniform) {
            const rows = new Uint16Array(h), cols = new Uint16Array(w);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (Math.hypot(d2[i] - avg[0], d2[i + 1] - avg[1], d2[i + 2] - avg[2]) > 38) { rows[y]++; cols[x]++; } }
            const first = (a) => a.findIndex(v => v >= 2), last = (a) => { for (let i = a.length - 1; i >= 0; i--) if (a[i] >= 2) return i; return -1; };
            const ty0 = first(rows), ty1 = last(rows), tx0 = first(cols), tx1 = last(cols);
            if (ty0 >= 0 && tx0 >= 0 && (tx1 - tx0 + 1 < w * 0.97 || ty1 - ty0 + 1 < h * 0.97)) { x0 = tx0; x1 = tx1; y0 = ty0; y1 = ty1; trimmed = true; }
          }
          const cw = x1 - x0 + 1, ch = y1 - y0 + 1, m = trimmed ? 0.08 : 0, inner = size * (1 - 2 * m);
          const s = Math.min(inner / cw, inner / ch), dw = Math.round(cw * s), dh = Math.round(ch * s);
          og.fillStyle = uniform ? `rgb(${avg.map(Math.round).join(',')})` : '#fff';
          og.fillRect(0, 0, size, size);
          og.drawImage(c, x0, y0, cw, ch, Math.round((size - dw) / 2), Math.round((size - dh) / 2), dw, dh);
          done();
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  window.LC = { DB, money, esc, uid, slug, fdate, fdatetime, seasonActive, activeSeasons, placeholder, sha256, resizeImage, fitProductImage, clone };
})();
