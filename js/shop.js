/* Tienda pública */
(function () {
  const { DB, money, esc, activeSeasons, placeholder } = LC;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const S = DB.settings;
  const B = S.business;
  const catById = Object.fromEntries(S.cats.map(c => [c.id, c]));
  const waLink = (txt) => 'https://wa.me/' + B.whatsapp.replace(/\D/g, '') + (txt ? '?text=' + encodeURIComponent(txt) : '');

  let products = DB.products.filter(p => p.active !== false);
  const seasons = activeSeasons();
  const sel = {};        // opción elegida por producto
  let query = '';
  let cart = JSON.parse(localStorage.getItem('lc_cart') || '[]');
  const saveCart = () => localStorage.setItem('lc_cart', JSON.stringify(cart));

  /* ---------- verificación de edad ---------- */
  if (S.ageGate && localStorage.getItem('lc_age') !== '1') {
    const a = $('#age'); a.hidden = false; document.body.style.overflow = 'hidden';
    $('#ageYes').onclick = () => { localStorage.setItem('lc_age', '1'); a.hidden = true; document.body.style.overflow = ''; };
  }

  /* ---------- datos del negocio ---------- */
  document.title = B.name + ' | ' + B.slogan;
  $('#bizName').textContent = B.name;
  $('#fName').textContent = B.name;
  $('#fSlogan').textContent = B.slogan;
  $('#fTel').textContent = 'Tel. ' + B.phone; $('#fTel').href = 'tel:+57' + B.phone.replace(/\D/g, '');
  $('#fWa').href = waLink('Hola, quiero hacer un pedido.');
  $('#fAddr').textContent = B.address || '';
  $('#fFb').href = B.facebook || '#'; $('#fFb').hidden = !B.facebook;
  $('#fIg').href = B.instagram || '#'; $('#fIg').hidden = !B.instagram;
  $('#fab').href = waLink('Hola, quiero hacer un pedido.');
  $('#callBtn').href = 'tel:+57' + B.phone.replace(/\D/g, '');
  $('#heroWa').href = waLink('Hola, quiero hacer un pedido.');
  $('#heroTitle').innerHTML = esc(S.hero.title).replace(/(Cajicá)/, '<em>$1</em>');
  $('#heroSub').textContent = S.hero.subtitle;

  /* ---------- temporadas ---------- */
  if (seasons.length) {
    const s = seasons[0];
    document.documentElement.style.setProperty('--season', s.color);
    document.documentElement.style.setProperty('--season2', s.color2);
    $('#heroTag').hidden = false; $('#heroTag').textContent = s.tagline || s.name;
    // decoración sobria de la temporada: partículas suaves (sin dibujos) + luces finas en Navidad
    const kind = (seasons.find(x => x.decor !== 'ninguna') || {}).decor || '';
    if (kind && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const col = { nieve: '#ffffff', brillos: s.color2 || '#e0b04a', petalos: '#d9c2f0', brasas: '#ff8a3d' }[kind] || '#ffffff';
      const d = $('#decor'); d.className = 'd-' + kind; d.style.setProperty('--p', col);
      const N = kind === 'petalos' ? 16 : 30;
      for (let i = 0; i < N; i++) {
        const el = document.createElement('i'), sz = kind === 'petalos' ? 7 + Math.random() * 7 : 2 + Math.random() * 4;
        el.style.left = Math.random() * 100 + 'vw';
        el.style.width = sz + 'px'; el.style.height = (kind === 'petalos' ? sz * 1.5 : sz) + 'px';
        el.style.setProperty('--sw', (Math.random() * 120 - 60) + 'px');
        el.style.animationDuration = (kind === 'brasas' ? 7 + Math.random() * 7 : 12 + Math.random() * 14) + 's, ' + (2 + Math.random() * 3) + 's';
        el.style.animationDelay = (-Math.random() * 24) + 's, ' + (-Math.random() * 4) + 's';
        d.appendChild(el);
      }
      if (kind === 'nieve') {   // hilo de luces finas en la parte alta de la portada
        const sw = 4, per = 7, cols = ['#fff1c9', '#ffd27a', '#ff6b6b', '#fff1c9'];
        let path = '', dots = '';
        for (let k = 0; k < sw; k++) {
          const x0 = k * 100, x1 = x0 + 100; path += `M${x0} 4Q${x0 + 50} 40 ${x1} 4`;
          for (let j = 1; j <= per; j++) {
            const u = j / (per + 1), x = (k + u) / sw * 100, y = (1 - u) * (1 - u) * 4 + 2 * (1 - u) * u * 40 + u * u * 4;
            dots += `<b style="left:${x}%;top:${y}px;--c:${cols[(k * per + j) % cols.length]};animation-delay:${-(Math.random() * 3).toFixed(2)}s"></b>`;
          }
        }
        $('#hero').insertAdjacentHTML('afterbegin', `<div class="lights" aria-hidden="true"><svg viewBox="0 0 400 44" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="#ffffff30" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>${dots}</div>`);
      }
    }
  }

  /* ---------- catálogo ---------- */
  const optOf = (p) => p.options[sel[p.id] || 0] || p.options[0];
  const imgOf = (p) => p.img || placeholder(p.name, (catById[p.cat] || {}).emoji);

  const tonoOf = (p) => (window.LC_TONOS || {})[String(p.img || '').split('?')[0].split('/').pop()] || '#e6e2db';
  const CART_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>';
  const addLabel = 'Agregar ' + CART_ICON;

  function card(p) {
    const o = optOf(p);
    const promo = seasons.some(s => (p.seasons || []).includes(s.id)) || (o && o.oldPrice && o.price);
    const opts = `<div class="opts">${p.options.map((x, i) => `<button class="opt ${i === (sel[p.id] || 0) ? 'on' : ''}" data-act="opt" data-id="${p.id}" data-i="${i}">${esc(x.label)}</button>`).join('')}</div>`;
    const priceHtml = o && o.price != null
      ? `<b>${money(o.price)}</b>${o.oldPrice ? `<s>${money(o.oldPrice)}</s>` : ''}`
      : `<span class="ask">Precio próximamente</span>`;
    return `<article class="card" id="card-${p.id}" style="--tono:${tonoOf(p)}">
      <div class="ph">${promo ? '<span class="badge">PROMO</span>' : ''}<img loading="lazy" src="${esc(imgOf(p))}" alt="${esc(p.name)}"></div>
      <div class="body"><h3>${esc(p.name)}</h3>${opts}<div class="buy"><div class="price">${priceHtml}</div><button class="add" data-act="add" data-id="${p.id}">${addLabel}</button></div></div>
    </article>`;
  }

  function matches(p) {
    if (!query) return true;
    const t = (p.name + ' ' + (catById[p.cat] ? catById[p.cat].name : '') + ' ' + p.options.map(o => o.label).join(' ')).toLowerCase();
    return query.toLowerCase().split(/\s+/).every(w => t.includes(w));
  }

  function renderCatalog() {
    let html = '';
    const list = products.filter(matches);
    if (!query && seasons.length) {
      seasons.forEach(s => {
        const ps = list.filter(p => (p.seasons || []).includes(s.id));
        if (ps.length) html += `<section class="cat" id="s-${s.id}"><div class="sechead season"><small>${esc(s.tagline || 'Temporada')}</small><h2>${esc(s.name)}</h2></div><div class="grid">${ps.map(p => card(p)).join('')}</div></section>`;
      });
    }
    if (!query) {
      const f = list.filter(p => p.featured);
      if (f.length) html += `<section class="cat feat" id="s-destacados"><div class="sechead"><small>Los más pedidos</small><h2>Destacados</h2></div><div class="grid">${f.map(p => card(p)).join('')}</div></section>`;
    }
    S.cats.forEach(c => {
      const ps = list.filter(p => p.cat === c.id);
      if (ps.length) html += `<section class="cat" id="c-${c.id}"><div class="sechead"><small>${ps.length} producto${ps.length > 1 ? 's' : ''}</small><h2>${esc(c.name)}</h2></div><div class="grid">${ps.map(p => card(p)).join('')}</div></section>`;
    });
    $('#catalogo').innerHTML = html || '<div class="empty"><h3>No encontramos productos con esa búsqueda</h3><p>Prueba con otra palabra o escríbenos por WhatsApp.</p></div>';
    $$('[data-home]').forEach(e => { e.hidden = !!query; });
    reveal();
  }

  /* cada sección aparece suavemente al llegar a ella */
  let io;
  function reveal() {
    const secs = $$('#catalogo .cat');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (io) io.disconnect();
    io = new IntersectionObserver((es) => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    secs.forEach(s => { s.classList.add('rv'); io.observe(s); });
  }

  function renderChips() {
    let h = '';
    seasons.forEach(s => { if (products.some(p => (p.seasons || []).includes(s.id))) h += `<a class="chip season" href="#s-${s.id}">${esc(s.name)}</a>`; });
    S.cats.forEach(c => { if (products.some(p => p.cat === c.id)) h += `<a class="chip" href="#c-${c.id}">${esc(c.name)}</a>`; });
    $('#chips').innerHTML = h;
  }

  /* ---------- menú de secciones y banner de promociones ---------- */
  const DISCOS = ['#e0b04a', '#c4525a', '#8fbf5a', '#d98a3d', '#d9c13f', '#4d8fd6', '#d6454f'];
  function renderMenu() {
    const known = ['cerveza', 'whisky', 'tequila', 'ron', 'aguardiente', 'ginebra', 'sin-alcohol'];
    $('#catMenu').innerHTML = S.cats.filter(c => products.some(p => p.cat === c.id)).map((c) => {
      const k = known.indexOf(c.id);
      const art = k >= 0 ? `<img src="img/cats/${c.id}.webp" alt="">` : `<em>${esc(c.emoji || '🍾')}</em>`;
      return `<a class="catitem" href="#c-${esc(c.id)}"><span class="disc" style="--disc:${DISCOS[k >= 0 ? k : 0]}">${art}</span>${esc(c.name)}</a>`;
    }).join('');
  }
  const STAR = '<span class="burst" aria-hidden="true"><b>¡Ofertas<br>especiales!</b></span>';
  function renderPromos() {
    const list = DB.promos.filter(x => x.active !== false);
    $('#promos').innerHTML = list.length
      ? list.map(x => `<a class="promo ${x.img ? 'pic' : ''}" href="${esc(waLink('Hola, me interesa la promoción: ' + x.title))}" target="_blank" rel="noopener">${x.img ? `<img src="${esc(x.img)}" alt="">` : ''}<div><small>Promoción</small><h2>${esc(x.title)}</h2>${x.text ? `<p>${esc(x.text)}</p>` : ''}</div>${STAR}</a>`).join('')
      : '<div class="promo soon"><div><h2>Espera muy pronto aquí nuestras promociones</h2></div>' + STAR + '</div>';
  }

  const rerenderCard = (id) => {
    const p = products.find(x => x.id === id); if (!p) return;
    $$('#card-' + id).forEach(e => { e.outerHTML = card(p); });   // el mismo producto puede estar en varias secciones
  };

  $('#catalogo').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.dataset.id, act = b.dataset.act;
    if (act === 'opt') { sel[id] = +b.dataset.i; rerenderCard(id); }
    if (act === 'add') {
      const oi = sel[id] || 0, q = 1;
      const ex = cart.find(c => c.pid === id && c.oi === oi);
      if (ex) ex.qty += q; else cart.push({ pid: id, oi, qty: q });
      saveCart(); renderCart();
      $$('#card-' + id + ' .add').forEach(btn => { btn.textContent = 'Agregado ✓'; btn.classList.add('ok'); setTimeout(() => { if (btn.isConnected) { btn.innerHTML = addLabel; btn.classList.remove('ok'); } }, 1100); });
      $('.cartbtn').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 300);
    }
  });

  let t;
  $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { query = e.target.value.trim(); renderCatalog(); }, 160); });

  /* ---------- carrito ---------- */
  const line = (c) => {
    const p = DB.products.find(x => x.id === c.pid); if (!p) return null;
    const o = p.options[c.oi]; if (!o) return null;
    return { p, o, c, sub: (o.price || 0) * c.qty };
  };
  const lines = () => cart.map(line).filter(Boolean);
  const total = () => lines().reduce((a, l) => a + l.sub, 0);
  const precio = (n) => n == null ? 'Por confirmar' : money(n);
  const totalTxt = () => { const falta = lines().some(l => l.o.price == null), t = total(); return !falta ? money(t) : t ? money(t) + ' + por confirmar' : 'Por confirmar'; };

  function openCart(on) { $('#drawer').classList.toggle('on', on); $('#veil').classList.toggle('on', on); document.body.style.overflow = on ? 'hidden' : ''; }
  $('#openCart').onclick = () => openCart(true);
  $('#closeCart').onclick = $('#veil').onclick = () => openCart(false);

  function renderCart() {
    cart = cart.filter(c => line(c));
    saveCart();
    const L = lines();
    $('#cartN').textContent = L.reduce((a, l) => a + l.c.qty, 0);
    if (!L.length) {
      $('#items').innerHTML = '<div class="empty"><p>Tu pedido está vacío.</p><p class="note">Agrega productos desde el catálogo.</p></div>';
      $('#foot').innerHTML = '';
      return;
    }
    $('#items').innerHTML = L.map(l => `<div class="li">
      <img src="${esc(imgOf(l.p))}" alt="">
      <div><b>${esc(l.p.name)}</b><small>${esc(l.o.label)} · ${precio(l.o.price)}</small>
        <div class="qty"><button data-c="dec" data-k="${l.c.pid}|${l.c.oi}">−</button><span>${l.c.qty}</span><button data-c="inc" data-k="${l.c.pid}|${l.c.oi}">+</button></div>
        <button class="rm" data-c="rm" data-k="${l.c.pid}|${l.c.oi}">Quitar</button></div>
      <div class="sub">${l.o.price == null ? '' : money(l.sub)}</div></div>`).join('');
    const saved = JSON.parse(localStorage.getItem('lc_cust') || '{}');
    $('#foot').innerHTML = `<div class="total"><span>Total</span><span>${totalTxt()}</span></div>
      <div class="form">
        <input id="cName" placeholder="Tu nombre" value="${esc(saved.name || '')}" autocomplete="name">
        <input id="cPhone" placeholder="Tu celular" inputmode="tel" value="${esc(saved.phone || '')}" autocomplete="tel">
        <div class="seg"><label><input type="radio" name="dl" value="Domicilio" ${saved.dl !== 'Recoger en tienda' ? 'checked' : ''}><span>Domicilio</span></label><label><input type="radio" name="dl" value="Recoger en tienda" ${saved.dl === 'Recoger en tienda' ? 'checked' : ''}><span>Recoger en tienda</span></label></div>
        <input id="cAddr" placeholder="Dirección de entrega" value="${esc(saved.addr || '')}" autocomplete="street-address">
        <textarea id="cNotes" placeholder="Notas (opcional)"></textarea>
      </div>
      <button class="btn wa" id="send" style="justify-content:center">Enviar pedido por WhatsApp</button>
      <p class="note">Al enviar se abre WhatsApp con tu pedido listo. Te confirmamos el valor del domicilio y la disponibilidad.</p>`;
  }

  $('#items').addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const [pid, oi] = b.dataset.k.split('|'); const c = cart.find(x => x.pid === pid && x.oi === +oi); if (!c) return;
    if (b.dataset.c === 'inc') c.qty++;
    if (b.dataset.c === 'dec') c.qty = Math.max(1, c.qty - 1);
    if (b.dataset.c === 'rm') cart = cart.filter(x => x !== c);
    renderCart();
  });

  $('#foot').addEventListener('change', (e) => { if (e.target.name === 'dl') $('#cAddr').style.display = e.target.value === 'Domicilio' ? '' : 'none'; });
  $('#foot').addEventListener('click', (e) => {
    if (e.target.id !== 'send') return;
    const name = $('#cName').value.trim(), phone = $('#cPhone').value.trim();
    const dl = ($('input[name=dl]:checked') || {}).value || 'Domicilio';
    const addr = $('#cAddr').value.trim(), notes = $('#cNotes').value.trim();
    if (!name || !phone) { alert('Escribe tu nombre y tu celular para enviar el pedido.'); return; }
    if (dl === 'Domicilio' && !addr) { alert('Escribe la dirección de entrega.'); return; }
    const L = lines();
    const items = L.map(l => ({ pid: l.p.id, name: l.p.name, label: l.o.label, price: l.o.price, qty: l.c.qty }));
    const tot = total(), totalText = totalTxt();
    const order = { id: LC.uid('o'), no: DB.nextNo('order'), date: new Date().toISOString(), customer: { name, phone, address: addr, delivery: dl }, items, notes, status: 'nuevo', total: tot, source: 'web' };
    DB.orders = [order, ...DB.orders];
    localStorage.setItem('lc_cust', JSON.stringify({ name, phone, addr, dl }));
    const msg = ['Hola ' + B.name + ', quiero hacer este pedido (' + order.no + '):', '']
      .concat(items.map(i => `• ${i.qty} x ${i.name} (${i.label})${i.price == null ? '' : ' — ' + money(i.price * i.qty)}`))
      .concat(['', 'Total: ' + totalText, '', 'Nombre: ' + name, 'Celular: ' + phone, 'Entrega: ' + dl + (dl === 'Domicilio' ? ' — ' + addr : ''), notes ? 'Notas: ' + notes : ''].filter(x => x !== ''))
      .join('\n');
    window.open(waLink(msg), '_blank');
    cart = []; renderCart(); openCart(false);
  });

  renderChips(); renderMenu(); renderPromos(); renderCatalog(); renderCart();
})();
