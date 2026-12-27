/* Panel de administración (prototipo: los datos viven en el navegador) */
(function () {
  const { DB, money, esc, uid, slug, fdate, fdatetime, seasonActive, placeholder, sha256, resizeImage, fitProductImage, clone } = LC;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const num = (v) => { const n = parseInt(String(v == null ? '' : v).replace(/[^\d]/g, ''), 10); return isNaN(n) ? null : n; };
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const STATUS = { nuevo: 'Nuevo', confirmado: 'Confirmado', camino: 'En camino', entregado: 'Entregado', cancelado: 'Anulado' };
  const PAYS = ['Efectivo', 'Transferencia', 'Nequi', 'Daviplata', 'Tarjeta', 'Otro'];
  const state = { tab: 'productos', q: '', cat: '', st: '', ost: '', opay: '', dtype: '', view: 'resumen', per: 'dia' };

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  /* ================= acceso ================= */
  /* Usuario de fábrica: no se pide crear clave en cada navegador. Si se cambia en Ajustes, el cambio queda solo en ese navegador. */
  const DEF_AUTH = { user: 'luisfer', hash: '6bc2e508fb6c984b648760158e50d19313e438c89497ea789c28ff409cd5bdca' };
  const auth = () => (DB.auth && DB.auth.user ? DB.auth : DEF_AUTH);
  async function boot() {
    if (sessionStorage.getItem('lc_sess') === '1') return start();
    $('#gate').hidden = false;
    $('#gateForm').onsubmit = async (e) => {
      e.preventDefault();
      const a = auth();
      if ($('#gUser').value.trim().toLowerCase() !== a.user || (await sha256($('#gPass').value)) !== a.hash) return $('#gErr').textContent = 'Usuario o clave incorrectos.';
      sessionStorage.setItem('lc_sess', '1'); $('#gate').hidden = true; start();
    };
  }
  function start() {
    $('#app').hidden = false;
    $$('.side [data-tab]').forEach(b => b.onclick = () => { state.tab = b.dataset.tab; render(); });
    $('#logout').onclick = () => { sessionStorage.removeItem('lc_sess'); location.reload(); };
    render();
  }

  /* ================= modales ================= */
  const modal = $('#modal');
  function openModal(html, wide) { modal.innerHTML = `<div class="m ${wide ? 'wide' : ''}">${html}</div>`; modal.hidden = false; document.body.style.overflow = 'hidden'; return modal.firstElementChild; }
  function closeModal() { modal.hidden = true; modal.innerHTML = ''; document.body.style.overflow = ''; }
  modal.addEventListener('mousedown', (e) => { if (e.target === modal) modal._down = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal && modal._down) closeModal(); modal._down = false; });

  /* ================= render principal ================= */
  function render() {
    $$('.side [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
    const main = $('#main'); main.onclick = main.onchange = null;
    main.innerHTML = { productos: viewProducts, promociones: viewPromos, temporadas: viewSeasons, pedidos: viewOrders, cuentas: viewAccounts, documentos: viewDocs, ajustes: viewSettings }[state.tab]();
    ({ productos: bindProducts, promociones: bindPromos, temporadas: bindSeasons, pedidos: bindOrders, cuentas: bindAccounts, documentos: bindDocs, ajustes: bindSettings }[state.tab])(main);
  }

  /* ================= PRODUCTOS ================= */
  const catName = (id) => (DB.settings.cats.find(c => c.id === id) || { name: id }).name;
  const priceSummary = (p) => p.options.map(o => `${esc(o.label)}: <b>${o.price == null ? 'Consultar' : money(o.price)}</b>`).join('<br>');

  function viewProducts() {
    const cats = DB.settings.cats, all = DB.products;
    const list = all.filter(p =>
      (!state.q || (p.name + ' ' + p.options.map(o => o.label).join(' ')).toLowerCase().includes(state.q.toLowerCase())) &&
      (!state.cat || p.cat === state.cat) && (!state.st || (state.st === 'on' ? p.active !== false : p.active === false)));
    const seasons = DB.seasons;
    return `<div class="head"><h1>Productos</h1><button class="btn pri" data-act="newp">+ Nuevo producto</button></div>
    <div class="stats"><div class="stat"><b>${all.length}</b><span>productos</span></div><div class="stat"><b>${all.filter(p => p.active !== false).length}</b><span>visibles en la tienda</span></div><div class="stat"><b>${all.filter(p => !p.img).length}</b><span>sin foto</span></div></div>
    <div class="toolbar">
      <input id="fq" placeholder="Buscar producto…" value="${esc(state.q)}">
      <select id="fcat"><option value="">Todas las categorías</option>${cats.map(c => `<option value="${c.id}" ${state.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <select id="fst"><option value="">Todos</option><option value="on" ${state.st === 'on' ? 'selected' : ''}>Visibles</option><option value="off" ${state.st === 'off' ? 'selected' : ''}>Ocultos</option></select>
    </div>
    <div class="tw"><table><thead><tr><th></th><th>Producto</th><th>Categoría</th><th>Presentaciones y precios</th><th>Temporadas</th><th>Visible</th><th></th></tr></thead><tbody>
    ${list.map(p => `<tr class="${p.active === false ? 'off' : ''}">
      <td><img class="th" src="${esc(p.img || placeholder(p.name))}" alt=""></td>
      <td><b>${esc(p.name)}</b>${p.featured ? ' <span title="Destacado">⭐</span>' : ''}</td>
      <td>${esc(catName(p.cat))}</td>
      <td class="small">${priceSummary(p)}</td>
      <td>${(p.seasons || []).map(id => { const s = seasons.find(x => x.id === id); return s ? `<span class="pill">${esc(s.name)}</span>` : ''; }).join(' ')}</td>
      <td><label class="sw"><input type="checkbox" data-act="toggle" data-id="${p.id}" ${p.active !== false ? 'checked' : ''}><i></i></label></td>
      <td><div class="acts"><button class="btn out sm" data-act="editp" data-id="${p.id}">Editar</button><button class="btn out sm" data-act="dupp" data-id="${p.id}">Duplicar</button><button class="btn danger sm" data-act="delp" data-id="${p.id}">Borrar</button></div></td></tr>`).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:30px">No hay productos con ese filtro.</td></tr>'}
    </tbody></table></div>`;
  }
  function bindProducts(main) {
    $('#fq').oninput = (e) => { state.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('#fq'); i.focus(); i.setSelectionRange(pos, pos); };
    $('#fcat').onchange = (e) => { state.cat = e.target.value; render(); };
    $('#fst').onchange = (e) => { state.st = e.target.value; render(); };
    main.onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const id = b.dataset.id, act = b.dataset.act;
      if (act === 'newp') editProduct();
      if (act === 'editp') editProduct(id);
      if (act === 'dupp') { const ps = DB.products, p = clone(ps.find(x => x.id === id)); p.id = uid('p'); p.name += ' (copia)'; ps.push(p); DB.products = ps; render(); toast('Producto duplicado'); }
      if (act === 'delp') { const p = DB.products.find(x => x.id === id); if (confirm(`¿Borrar "${p.name}"? Esta acción no se puede deshacer.\n\nSi solo quieres que no se vea en la tienda, usa el interruptor "Visible".`)) { DB.products = DB.products.filter(x => x.id !== id); render(); } }
    };
    main.onchange = (e) => {
      if (e.target.dataset.act === 'toggle') { const ps = DB.products; ps.find(x => x.id === e.target.dataset.id).active = e.target.checked; DB.products = ps; render(); toast(e.target.checked ? 'Producto visible' : 'Producto oculto'); }
    };
  }

  function editProduct(id) {
    const cats = DB.settings.cats, seasons = DB.seasons;
    const p = id ? clone(DB.products.find(x => x.id === id)) : { id: uid('p'), name: '', cat: (state.cat || cats[0].id), desc: '', img: '', options: [{ label: '', price: null, oldPrice: null }], seasons: [], featured: false, active: true };
    const m = openModal(`<h2>${id ? 'Editar producto' : 'Nuevo producto'}<button class="btn out sm" data-x>Cerrar</button></h2>
      <div class="row2"><div class="f"><label>Nombre</label><input id="pe-name" value="${esc(p.name)}"></div>
        <div class="f"><label>Categoría</label><select id="pe-cat">${cats.map(c => `<option value="${c.id}" ${p.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div></div>
      <div class="f"><label>Descripción (opcional)</label><textarea id="pe-desc">${esc(p.desc)}</textarea></div>
      <div class="f"><label>Foto</label><div class="imgbox"><img id="pe-img" src="${esc(p.img || placeholder(p.name))}" alt="">
        <div><input type="file" id="pe-file" accept="image/*"><div class="small muted" style="margin:6px 0">Sube cualquier foto: se pasa sola al formato de la tienda (cuadrada, producto centrado). Con fondo blanco liso queda sobre el mismo fondo gris-beige de las demás fotos.</div><label class="small" style="display:flex;gap:6px;align-items:center;margin:0 0 8px"><input type="checkbox" id="pe-studio" checked> Poner sobre el fondo gris-beige de la tienda</label><button class="btn out sm" data-rmimg>Quitar foto</button></div></div></div>
      <div class="f"><label>Presentaciones y precios</label>
        <div class="small muted" style="margin-bottom:8px">Agrega todas las formas en que vendes este producto y escribe el nombre como quieras. Cada una tiene su propio precio. Deja el precio vacío si quieres que aparezca "Consultar precio". El precio anterior es opcional y se muestra tachado como oferta.</div>
        <div class="optrow h"><span>Nombre de la presentación</span><span>Precio</span><span>Precio anterior</span><span></span></div>
        <div id="pe-opts"></div><button class="btn out sm" data-addopt>+ Agregar presentación</button>
        <div class="small muted" style="margin-top:10px">Atajos (agregan una fila y usted le pone el precio):</div>
        <div class="checks" style="margin-top:6px">${['Unidad', 'Docena', 'Canasta', 'Caja', 'Paca'].map(n => `<button class="btn out sm" data-quick="${n}">+ ${n}</button>`).join('')}</div></div>
      <div class="f"><label>Temporadas en las que aparece como promoción</label><div class="checks">${seasons.map(s => `<label><input type="checkbox" name="pe-s" value="${s.id}" ${(p.seasons || []).includes(s.id) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('')}</div></div>
      <div class="checks" style="margin-bottom:6px"><label><input type="checkbox" id="pe-feat" ${p.featured ? 'checked' : ''}> ⭐ Producto destacado</label><label><input type="checkbox" id="pe-act" ${p.active !== false ? 'checked' : ''}> Visible en la tienda</label></div>
      <div class="mfoot"><button class="btn out" data-x>Cancelar</button><button class="btn pri" data-save>Guardar</button></div>`, true);

    const drawOpts = () => {
      $('#pe-opts', m).innerHTML = p.options.map((o, i) => `<div class="optrow" data-i="${i}">
        <input data-f="label" placeholder="Nombre de la presentación" value="${esc(o.label)}">
        <input data-f="price" inputmode="numeric" placeholder="Precio" value="${o.price == null ? '' : o.price}">
        <input data-f="oldPrice" inputmode="numeric" placeholder="Opcional" value="${o.oldPrice == null ? '' : o.oldPrice}">
        <button class="btn danger sm" data-rmopt="${i}" ${p.options.length < 2 ? 'disabled style="opacity:.3"' : ''}>✕</button></div>`).join('');
    };
    const syncOpts = () => { $$('#pe-opts .optrow', m).forEach(r => { const o = p.options[+r.dataset.i]; o.label = $('[data-f=label]', r).value.trim(); o.price = num($('[data-f=price]', r).value); o.oldPrice = num($('[data-f=oldPrice]', r).value); }); };
    drawOpts();
    m.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) return closeModal();
      if (e.target.closest('[data-addopt]')) { syncOpts(); p.options.push({ label: '', price: null, oldPrice: null }); drawOpts(); $$('#pe-opts [data-f=label]', m).pop().focus(); }
      const qk = e.target.closest('[data-quick]');
      if (qk) { syncOpts(); const empty = p.options.find(o => !o.label && o.price == null); if (empty) empty.label = qk.dataset.quick; else p.options.push({ label: qk.dataset.quick, price: null, oldPrice: null }); drawOpts(); const rows = $$('#pe-opts [data-f=price]', m); (empty ? rows[p.options.indexOf(empty)] : rows.pop()).focus(); }
      const rm = e.target.closest('[data-rmopt]'); if (rm && p.options.length > 1) { syncOpts(); p.options.splice(+rm.dataset.rmopt, 1); drawOpts(); }
      if (e.target.closest('[data-rmimg]')) { p.img = ''; $('#pe-img', m).src = placeholder($('#pe-name', m).value); }
      if (e.target.closest('[data-save]')) {
        syncOpts();
        const name = $('#pe-name', m).value.trim();
        if (!name) return alert('Escribe el nombre del producto.');
        const opts = p.options.filter(o => o.label || o.price != null);
        if (!opts.length) return alert('Agrega al menos una presentación con su nombre.');
        if (opts.some(o => !o.label)) return alert('Cada presentación necesita un nombre.');
        Object.assign(p, { name, cat: $('#pe-cat', m).value, desc: $('#pe-desc', m).value.trim(), options: opts, seasons: $$('[name=pe-s]:checked', m).map(x => x.value), featured: $('#pe-feat', m).checked, active: $('#pe-act', m).checked });
        const ps = DB.products, i = ps.findIndex(x => x.id === p.id);
        if (i >= 0) ps[i] = p; else ps.unshift(p);
        DB.products = ps; closeModal(); render(); toast('Producto guardado');
      }
    });
    let lastFile = null;
    const refit = async () => { if (!lastFile) return; try { p.img = await fitProductImage(lastFile, 640, $('#pe-studio', m).checked); $('#pe-img', m).src = p.img; } catch (er) { alert('No se pudo leer esa imagen.'); } };
    $('#pe-file', m).onchange = (e) => { lastFile = e.target.files[0] || null; refit(); };
    $('#pe-studio', m).onchange = refit;   // si el resultado no gusta, se desmarca y la foto queda con su fondo original
  }

  /* ================= PROMOCIONES (banner de la tienda) ================= */
  function viewPromos() {
    const list = DB.promos;
    return `<div class="head"><h1>Promociones</h1></div>
    <p class="muted" style="margin-bottom:16px">Las promociones visibles reemplazan el banner "Muy pronto" de la tienda. Si no hay ninguna, vuelve a salir ese banner. Mientras no haya base de datos en internet, solo se ven en este navegador.</p>
    <div class="panel"><h2>Nueva promoción</h2>
      <div class="f"><label>Título</label><input id="pr-title" placeholder="Ej.: Canasta de Poker con descuento"></div>
      <div class="f"><label>Texto (opcional)</label><input id="pr-text" placeholder="Ej.: Válido hasta el domingo"></div>
      <div class="f"><label>Imagen (opcional)</label><input type="file" id="pr-file" accept="image/*"></div>
      <button class="btn pri" data-addpromo>Poner promoción</button></div>
    ${list.map(x => `<div class="panel" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      ${x.img ? `<img src="${esc(x.img)}" alt="" style="width:110px;height:70px;object-fit:cover;border-radius:10px">` : ''}
      <div style="flex:1;min-width:180px"><b>${esc(x.title)}</b><div class="small muted">${esc(x.text || '')}</div></div>
      <label class="checks"><input type="checkbox" data-pon="${x.id}" ${x.active !== false ? 'checked' : ''}> Visible</label>
      <button class="btn danger sm" data-pdel="${x.id}">Quitar</button></div>`).join('') || '<p class="muted">No hay promociones: la tienda muestra el banner "Muy pronto".</p>'}`;
  }
  function bindPromos(main) {
    main.onclick = async (e) => {
      if (e.target.closest('[data-addpromo]')) {
        const title = $('#pr-title').value.trim(), text = $('#pr-text').value.trim(), f = $('#pr-file').files[0];
        if (!title) return alert('Escribe el título de la promoción.');
        let img = '';
        if (f) { try { img = await resizeImage(f, 1200); } catch (er) { return alert('No se pudo leer esa imagen.'); } }
        DB.promos = [{ id: uid('pm'), title, text, img, active: true }, ...DB.promos]; render(); toast('Promoción puesta');
      }
      const d = e.target.closest('[data-pdel]');
      if (d && confirm('¿Quitar esta promoción?')) { DB.promos = DB.promos.filter(x => x.id !== d.dataset.pdel); render(); }
    };
    main.onchange = (e) => {
      const id = e.target.dataset.pon; if (!id) return;
      const l = DB.promos; l.find(x => x.id === id).active = e.target.checked; DB.promos = l; toast('Guardado');
    };
  }

  /* ================= TEMPORADAS ================= */
  function mdSel(key, val) {
    const [mm, dd] = (val || '01-01').split('-').map(Number);
    return `<select data-f="${key}-m">${MONTHS.map((n, i) => `<option value="${i + 1}" ${mm === i + 1 ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-f="${key}-d">${Array.from({ length: 31 }, (_, i) => `<option ${dd === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>`;
  }
  function viewSeasons() {
    const ss = DB.seasons, ps = DB.products;
    return `<div class="head"><h1>Temporadas</h1><button class="btn pri" data-act="news">+ Nueva temporada</button></div>
    <p class="muted" style="margin-bottom:16px">Cada temporada cambia los colores de las etiquetas y la decoración de la tienda (nieve, brillos, pétalos o brasas), y muestra sus productos en promoción. Enciéndela o apágala cuando quieras, o prográmala por fechas.</p>
    <div class="seasons">${ss.map(s => {
      const on = seasonActive(s), n = ps.filter(p => (p.seasons || []).includes(s.id)).length;
      return `<div class="season" data-id="${s.id}">
        <div class="top" style="background:linear-gradient(120deg,${esc(s.color)},${esc(s.color2)})"><h3>${esc(s.name)}</h3><span class="state">${on ? '● ACTIVA AHORA' : '○ Inactiva'}</span></div>
        <div class="bd">
          <div class="seg3"><button data-mode="off" class="${s.mode === 'off' ? 'on' : ''}">Apagada</button><button data-mode="on" class="${s.mode === 'on' ? 'on g' : ''}">Encendida</button><button data-mode="auto" class="${s.mode === 'auto' ? 'on g' : ''}">Programada</button></div>
          <div class="f" ${s.mode === 'auto' ? '' : 'hidden'}><label>Se activa solita desde / hasta</label><div class="row2"><div style="display:flex;gap:6px">${mdSel('from', s.from)}</div><div style="display:flex;gap:6px">${mdSel('to', s.to)}</div></div></div>
          <div class="f"><label>Frase de la sección de promociones</label><input data-f="tagline" value="${esc(s.tagline)}"></div>
          <div class="f"><label>Decoración de la tienda</label><select data-f="decor">${[['nieve','Nieve suave y luces (Navidad)'],['brillos','Brillos dorados'],['petalos','Pétalos suaves'],['brasas','Brasas y chispas'],['ninguna','Sin decoración']].map(o => `<option value="${o[0]}" ${(s.decor || 'brillos') === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>
          <div class="row2"><div class="f"><label>Color 1</label><input type="color" data-f="color" value="${esc(s.color)}" style="height:40px;padding:3px"></div><div class="f"><label>Color 2</label><input type="color" data-f="color2" value="${esc(s.color2)}" style="height:40px;padding:3px"></div></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn out sm" data-assign="${s.id}">Productos en promoción (${n})</button><button class="btn danger sm" data-dels="${s.id}">Borrar</button></div>
        </div></div>`;
    }).join('')}</div>`;
  }
  function bindSeasons(main) {
    const upd = (id, fn) => { const ss = DB.seasons; const s = ss.find(x => x.id === id); fn(s); DB.seasons = ss; };
    main.onclick = (e) => {
      const card = e.target.closest('.season');
      if (e.target.closest('[data-act=news]')) {
        const name = prompt('Nombre de la nueva temporada (ej.: Día de la Madre):'); if (!name || !name.trim()) return;
        const ss = DB.seasons; ss.push({ id: slug(name) + '-' + Math.random().toString(36).slice(2, 5), name: name.trim(), mode: 'off', from: '05-01', to: '05-15', color: '#e11d2e', color2: '#e0b04a', decor: 'brillos', banner: name.trim() + ': mira nuestras promociones', tagline: 'Promociones de ' + name.trim() }); DB.seasons = ss; render(); return;
      }
      if (!card) return; const id = card.dataset.id;
      const mb = e.target.closest('[data-mode]'); if (mb) { upd(id, s => s.mode = mb.dataset.mode); render(); toast('Temporada actualizada'); }
      const a = e.target.closest('[data-assign]'); if (a) assignProducts(id);
      const d = e.target.closest('[data-dels]'); if (d && confirm('¿Borrar esta temporada? Los productos no se borran.')) { DB.seasons = DB.seasons.filter(x => x.id !== id); DB.products = DB.products.map(p => (p.seasons = (p.seasons || []).filter(x => x !== id), p)); render(); }
    };
    main.onchange = (e) => {
      const card = e.target.closest('.season'); if (!card || !e.target.dataset.f) return;
      const f = e.target.dataset.f, id = card.dataset.id, pad = (n) => String(n).padStart(2, '0');
      upd(id, s => {
        if (f.endsWith('-m') || f.endsWith('-d')) { const k = f.split('-')[0]; s[k] = pad($(`[data-f=${k}-m]`, card).value) + '-' + pad($(`[data-f=${k}-d]`, card).value); }
        else s[f] = e.target.value;
      });
      toast('Guardado');
      if (f === 'color' || f === 'color2') card.querySelector('.top').style.background = `linear-gradient(120deg,${$('[data-f=color]', card).value},${$('[data-f=color2]', card).value})`;
    };
  }
  function assignProducts(sid) {
    const s = DB.seasons.find(x => x.id === sid);
    const m = openModal(`<h2>Productos en promoción: ${esc(s.name)}<button class="btn out sm" data-x>Listo</button></h2>
      <div class="toolbar"><input id="aq" placeholder="Buscar producto…"></div><div id="alist" style="max-height:55vh;overflow:auto"></div>`);
    const draw = () => {
      const q = $('#aq', m).value.toLowerCase();
      $('#alist', m).innerHTML = DB.products.filter(p => !q || p.name.toLowerCase().includes(q)).map(p => `<label class="checks" style="display:flex;gap:10px;align-items:center;padding:8px 4px;border-bottom:1px solid var(--line);cursor:pointer"><input type="checkbox" data-pid="${p.id}" ${(p.seasons || []).includes(sid) ? 'checked' : ''}><img src="${esc(p.img || placeholder(p.name))}" style="width:36px;height:36px;object-fit:contain;background:#fff;border-radius:8px"><span>${esc(p.name)}</span></label>`).join('');
    };
    draw();
    $('#aq', m).oninput = draw;
    m.addEventListener('change', (e) => { const pid = e.target.dataset.pid; if (!pid) return; const ps = DB.products, p = ps.find(x => x.id === pid); p.seasons = p.seasons || []; if (e.target.checked) { if (!p.seasons.includes(sid)) p.seasons.push(sid); } else p.seasons = p.seasons.filter(x => x !== sid); DB.products = ps; });
    m.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { closeModal(); render(); } });
  }

  /* ================= PEDIDOS ================= */
  const sumItems = (items) => items.reduce((a, i) => a + (i.price || 0) * i.qty, 0);
  function viewOrders() {
    const all = DB.orders, list = all.filter(o => (!state.ost || o.status === state.ost) && (!state.opay || (o.status !== 'cancelado' && payState(o) === state.opay)));
    const ym = (d) => { const t = new Date(d); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); }, month = ym(new Date());
    return `<div class="head"><h1>Pedidos</h1><button class="btn pri" data-act="newo">+ Pedido manual</button></div>
    <div class="stats"><div class="stat"><b>${all.filter(o => o.status === 'nuevo').length}</b><span>pedidos nuevos</span></div><div class="stat"><b>${all.filter(o => o.status === 'entregado' && ym(o.date) === month).length}</b><span>entregados este mes</span></div><div class="stat"><b>${money(all.filter(o => o.status === 'entregado' && ym(o.date) === month).reduce((a, o) => a + o.total, 0))}</b><span>vendido este mes</span></div></div>
    <div class="panel" style="margin-bottom:16px;border-color:#e0b04a55"><b>Nota del prototipo:</b> <span class="muted">los pedidos que hacen los clientes desde la tienda se guardan en este mismo navegador y además llegan por WhatsApp. Cuando se conecte la base de datos en línea, llegarán aquí desde cualquier celular o computador.</span></div>
    <div class="toolbar"><select id="fost"><option value="">Todos los estados</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${state.ost === k ? 'selected' : ''}>${v}</option>`).join('')}</select><select id="fpay"><option value="">Todos los pagos</option>${['Por cobrar', 'Con abono', 'Pagado (cancelado)', 'Sin precios'].map(v => `<option ${state.opay === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="tw"><table><thead><tr><th>N.º</th><th>Fecha</th><th>Cliente</th><th>Entrega</th><th>Total</th><th>Pago</th><th>Entrega / estado</th><th></th></tr></thead><tbody>
    ${list.map(o => `<tr><td><b>${esc(o.no)}</b><div class="small muted">${o.source === 'web' ? 'Tienda web' : 'Manual'}</div></td><td class="small">${fdatetime(o.date)}</td>
      <td>${esc(o.customer.name)}<div class="small muted">${esc(o.customer.phone || '')}</div></td><td class="small">${esc(o.customer.delivery || '')}${o.customer.address ? '<br>' + esc(o.customer.address) : ''}</td>
      <td><b>${money(o.total)}</b></td><td>${o.status === 'cancelado' ? '—' : payCell(o)}</td>
      <td><select data-st="${o.id}" style="background:var(--bg2);border:1px solid var(--line);border-radius:999px;padding:6px 10px">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td><div class="acts"><button class="btn out sm" data-vo="${o.id}">Ver</button><button class="btn out sm" data-eo="${o.id}">Editar</button><button class="btn out sm" data-po="${o.id}">Abono / pago</button><button class="btn out sm" data-mk="cotizacion" data-oid="${o.id}">Cotización</button><button class="btn out sm" data-mk="recibo" data-oid="${o.id}">Recibo</button><button class="btn danger sm" data-do="${o.id}">✕</button></div></td></tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:30px">No hay pedidos.</td></tr>'}
    </tbody></table></div>`;
  }
  function bindOrders(main) {
    $('#fost').onchange = (e) => { state.ost = e.target.value; render(); };
    $('#fpay').onchange = (e) => { state.opay = e.target.value; render(); };
    main.onchange = (e) => { const id = e.target.dataset.st; if (!id) return; const os = DB.orders; os.find(o => o.id === id).status = e.target.value; DB.orders = os; toast('Estado actualizado'); render(); };
    main.onclick = (e) => {
      if (e.target.closest('[data-act=newo]')) return composer('pedido');
      const v = e.target.closest('[data-vo]'); if (v) return viewOrder(v.dataset.vo);
      const eo = e.target.closest('[data-eo]'); if (eo) return composer('pedido', DB.orders.find(o => o.id === eo.dataset.eo), true);
      const po = e.target.closest('[data-po]'); if (po) return payments(po.dataset.po);
      const mk = e.target.closest('[data-mk]'); if (mk) return composer(mk.dataset.mk, DB.orders.find(o => o.id === mk.dataset.oid));
      const d = e.target.closest('[data-do]'); if (d && confirm('¿Borrar este pedido?')) { DB.orders = DB.orders.filter(o => o.id !== d.dataset.do); render(); }
    };
  }
  function viewOrder(id) {
    const o = DB.orders.find(x => x.id === id);
    const m = openModal(`<h2>Pedido ${esc(o.no)}<button class="btn out sm" data-x>Cerrar</button></h2>
      <p><span class="pill ${o.status}">${STATUS[o.status]}</span> <span class="muted small">${fdatetime(o.date)}</span></p>
      <div class="panel" style="margin:12px 0"><b>${esc(o.customer.name)}</b> · ${esc(o.customer.phone || '')}<br><span class="muted">${esc(o.customer.delivery || '')}${o.customer.address ? ' — ' + esc(o.customer.address) : ''}</span>${o.notes ? '<br><i>Notas: ' + esc(o.notes) + '</i>' : ''}</div>
      <div class="tw"><table style="min-width:0"><thead><tr><th>Producto</th><th>Cant.</th><th>Subtotal</th></tr></thead><tbody>${o.items.map(i => `<tr><td>${esc(i.name)}<div class="small muted">${esc(i.label)} · ${i.price == null ? 'Por confirmar' : money(i.price)}</div></td><td>${i.qty}</td><td>${i.price == null ? '—' : money(i.price * i.qty)}</td></tr>`).join('')}</tbody></table></div>
      <p style="text-align:right;margin-top:10px;font-size:1.2rem">${o.discount ? `<span class="muted small">Descuento −${money(o.discount)} · </span>` : ''}<b>Total ${money(o.total)}</b></p>
      <div class="mfoot"><button class="btn out" data-mk="cotizacion">Crear cotización</button><button class="btn pri" data-mk="recibo">Crear recibo</button></div>`);
    m.onclick = (e) => { if (e.target.closest('[data-x]')) closeModal(); const mk = e.target.closest('[data-mk]'); if (mk) composer(mk.dataset.mk, o); };
  }

  /* ================= COMPOSITOR (pedido manual, cotización, recibo) ================= */
  function composer(type, from, editing) {
    const B = DB.settings.business, products = DB.products;
    const d = { type, customer: Object.assign({ name: '', phone: '', address: '', doc: '', delivery: 'Domicilio' }, from ? from.customer : {}), items: from ? clone(from.items) : [{ pid: '', name: '', label: '', price: null, qty: 1 }], discount: from && from.discount ? from.discount : 0, notes: from && from.notes ? from.notes : '', payment: 'Efectivo', validity: 15, orderRef: from ? from.no : '' };
    if (editing) Object.assign(d, { payment: from.payment || d.payment, validity: from.validity || d.validity, orderRef: from.orderRef || '' });
    const title = editing ? 'Editar ' + from.no : { pedido: 'Nuevo pedido', cotizacion: 'Nueva cotización', recibo: 'Nuevo recibo' }[type];
    const m = openModal(`<h2>${title}<button class="btn out sm" data-x>Cerrar</button></h2>
      <div class="row3"><div class="f"><label>Cliente</label><input id="c-name" value="${esc(d.customer.name)}"></div><div class="f"><label>Celular</label><input id="c-phone" value="${esc(d.customer.phone)}"></div><div class="f"><label>NIT / Cédula (opcional)</label><input id="c-doc" value="${esc(d.customer.doc || '')}"></div></div>
      <div class="row2"><div class="f"><label>Dirección</label><input id="c-addr" value="${esc(d.customer.address || '')}"></div>
        ${type === 'pedido' ? `<div class="f"><label>Entrega</label><select id="c-del"><option ${d.customer.delivery === 'Domicilio' ? 'selected' : ''}>Domicilio</option><option ${d.customer.delivery === 'Recoger en tienda' ? 'selected' : ''}>Recoger en tienda</option></select></div>` : type === 'recibo' ? `<div class="f"><label>Forma de pago</label><select id="c-pay">${PAYS.map(p => `<option ${d.payment === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>` : `<div class="f"><label>Validez de la cotización (días)</label><input id="c-val" type="number" min="1" value="${d.validity}"></div>`}</div>
      <div class="f"><label>Productos</label><div id="c-items"></div><div style="display:flex;gap:8px"><button class="btn out sm" data-additem>+ Agregar producto</button></div></div>
      <div class="row2"><div class="f"><label>Descuento (COP)</label><input id="c-disc" inputmode="numeric" value="${d.discount || 0}"></div><div class="f"><label>Notas</label><input id="c-notes" value="${esc(d.notes)}"></div></div>
      <div style="text-align:right;font-size:1.25rem" id="c-total"></div>
      <div class="mfoot"><button class="btn out" data-x>Cancelar</button><button class="btn pri" data-save>${editing ? 'Guardar cambios' : type === 'pedido' ? 'Guardar pedido' : 'Crear ' + (type === 'cotizacion' ? 'cotización' : 'recibo')}</button></div>`, true);

    const prodOptions = (sel) => `<option value="">— Otro (escribir) —</option>` + DB.settings.cats.map(c => { const ps = products.filter(p => p.cat === c.id); return ps.length ? `<optgroup label="${esc(c.name)}">${ps.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
    const calc = () => {
      const sub = sumItems(d.items), disc = Math.min(num($('#c-disc', m)) || 0, sub);
      $('#c-total', m).innerHTML = `Subtotal ${money(sub)}${disc ? ` · Descuento −${money(disc)}` : ''} · <b>Total ${money(sub - disc)}</b>`;
      $$('#c-items .it', m).forEach((r, i) => { $('.sub', r).textContent = money((d.items[i].price || 0) * d.items[i].qty); });
    };
    const draw = () => {
      $('#c-items', m).innerHTML = d.items.map((it, i) => {
        const p = products.find(x => x.id === it.pid);
        const optSel = p ? `<select data-f="opt">${p.options.map((o, k) => `<option value="${k}" ${o.label === it.label ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>` : `<input data-f="label" placeholder="Presentación" value="${esc(it.label)}">`;
        return `<div class="it" data-i="${i}">
          <div>${p ? '' : `<input data-f="name" placeholder="Descripción" value="${esc(it.name)}" style="margin-bottom:4px">`}<select data-f="pid">${prodOptions(it.pid)}</select></div>
          ${optSel}<input data-f="qty" type="number" min="1" value="${it.qty}"><input data-f="price" inputmode="numeric" placeholder="Precio" value="${it.price == null ? '' : it.price}"><b class="sub" style="text-align:right"></b><button class="btn danger sm" data-rmi="${i}">✕</button></div>`;
      }).join('');
      $$('#c-items select,#c-items input', m).forEach(el => { el.style.cssText += ';background:var(--bg2);border:1px solid var(--line);border-radius:10px;padding:8px 10px;color:inherit;width:100%;font:inherit'; });
      calc();
    };
    draw();
    m.addEventListener('input', (e) => {
      const r = e.target.closest('.it');
      if (r) { const it = d.items[+r.dataset.i], f = e.target.dataset.f; if (f === 'qty') it.qty = Math.max(1, num(e.target.value) || 1); if (f === 'price') it.price = num(e.target.value); if (f === 'name') it.name = e.target.value; if (f === 'label') it.label = e.target.value; }
      calc();
    });
    m.addEventListener('change', (e) => {
      const r = e.target.closest('.it'); if (!r) return; const it = d.items[+r.dataset.i], f = e.target.dataset.f;
      if (f === 'pid') { const p = products.find(x => x.id === e.target.value); it.pid = e.target.value; if (p) { it.name = p.name; it.label = p.options[0].label; it.price = p.options[0].price; } else { it.name = ''; it.label = ''; it.price = null; } draw(); }
      if (f === 'opt') { const p = products.find(x => x.id === it.pid), o = p.options[+e.target.value]; it.label = o.label; it.price = o.price; draw(); }
    });
    m.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) return closeModal();
      if (e.target.closest('[data-additem]')) { d.items.push({ pid: '', name: '', label: '', price: null, qty: 1 }); draw(); }
      const rm = e.target.closest('[data-rmi]'); if (rm) { d.items.splice(+rm.dataset.rmi, 1); if (!d.items.length) d.items.push({ pid: '', name: '', label: '', price: null, qty: 1 }); draw(); }
      if (e.target.closest('[data-save]')) {
        const items = d.items.filter(i => i.name);
        const name = $('#c-name', m).value.trim();
        if (!name) return alert('Escribe el nombre del cliente.');
        if (!items.length || items.some(i => i.price == null)) return alert('Agrega al menos un producto y escribe el precio de cada uno.');
        const sub = sumItems(items), disc = Math.min(num($('#c-disc', m).value) || 0, sub);
        const customer = { name, phone: $('#c-phone', m).value.trim(), address: $('#c-addr', m).value.trim(), doc: $('#c-doc', m).value.trim(), delivery: type === 'pedido' ? $('#c-del', m).value : '' };
        const notes = $('#c-notes', m).value.trim();
        if (editing) {
          const cambios = { customer, items, notes, discount: disc, total: sub - disc };
          if (type === 'pedido') {
            if (paidOf(from) > cambios.total) return alert('El nuevo total es menor que lo ya pagado. Quita primero el pago que sobra.');
            updOrder(from.id, o => Object.assign(o, cambios));
          } else {
            const ds = DB.docs; Object.assign(ds.find(x => x.id === from.id), cambios, type === 'recibo' ? { payment: $('#c-pay', m).value } : { validity: num($('#c-val', m).value) || 15 }); DB.docs = ds;
          }
          closeModal(); render(); return toast('Cambios guardados');
        }
        if (type === 'pedido') {
          const o = { id: uid('o'), no: DB.nextNo('order'), date: new Date().toISOString(), customer, items, notes, status: 'nuevo', discount: disc, total: sub - disc, source: 'manual' };
          DB.orders = [o, ...DB.orders]; closeModal(); state.tab = 'pedidos'; render(); toast('Pedido ' + o.no + ' guardado');
        } else {
          const doc = { id: uid('d'), type, no: DB.nextNo(type), date: new Date().toISOString(), customer, items, discount: disc, notes, payment: type === 'recibo' ? $('#c-pay', m).value : '', validity: type === 'cotizacion' ? (num($('#c-val', m).value) || 15) : null, orderRef: d.orderRef, total: sub - disc };
          DB.docs = [doc, ...DB.docs]; closeModal(); state.tab = 'documentos'; render(); showDoc(doc.id);
        }
      }
    });
  }

  /* ================= pagos ================= */
  const paidOf = (o) => (o.payments || []).reduce((a, p) => a + p.amount, 0);
  const unpriced = (o) => o.items.some(i => i.price == null);
  const balanceOf = (o) => Math.max(0, o.total - paidOf(o));
  const payState = (o) => unpriced(o) ? 'Sin precios' : o.total > 0 && paidOf(o) >= o.total ? 'Pagado (cancelado)' : paidOf(o) > 0 ? 'Con abono' : 'Por cobrar';
  const payCell = (o) => `<span class="pill">${payState(o)}</span>${paidOf(o) && balanceOf(o) ? `<div class="small muted">Saldo ${money(balanceOf(o))}</div>` : ''}`;
  const updOrder = (id, fn) => { const os = DB.orders; fn(os.find(o => o.id === id)); DB.orders = os; };

  function payments(id) {
    const o = DB.orders.find(x => x.id === id);
    if (unpriced(o)) return alert('Este pedido tiene productos sin precio. Primero usa "Editar" y escribe los precios.');
    const m = openModal(`<h2>Pagos del pedido ${esc(o.no)}<button class="btn out sm" data-x>Cerrar</button></h2>
      <p><b>${esc(o.customer.name)}</b></p>
      <p>Total ${money(o.total)} · Pagado ${money(paidOf(o))} · <b>Saldo ${money(balanceOf(o))}</b></p>
      <div style="margin:12px 0">${(o.payments || []).map((p, i) => `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span>${fdate(p.date)} · ${esc(p.method)}</span><b>${money(p.amount)}</b><button class="btn danger sm" data-rmpay="${i}">✕</button></div>`).join('') || '<p class="muted">Todavía no hay pagos.</p>'}</div>
      ${balanceOf(o) ? `<div class="row2"><div class="f"><label>Valor (abono o pago total)</label><input id="pg-val" inputmode="numeric" value="${balanceOf(o)}"></div><div class="f"><label>Forma de pago</label><select id="pg-met">${PAYS.map(p => `<option>${p}</option>`).join('')}</select></div></div>
      <div class="mfoot"><button class="btn pri" data-addpay>Registrar pago</button></div>` : '<p><b>Pedido pagado por completo.</b></p>'}`);
    m.onclick = (e) => {
      if (e.target.closest('[data-x]')) { closeModal(); return render(); }
      if (e.target.closest('[data-addpay]')) {
        const v = num($('#pg-val', m).value);
        if (!v || v > balanceOf(o)) return alert('Escribe un valor entre 1 y ' + money(balanceOf(o)) + '.');
        updOrder(id, x => (x.payments = x.payments || []).push({ date: new Date().toISOString(), amount: v, method: $('#pg-met', m).value }));
        render(); payments(id); toast('Pago registrado');
      }
      const r = e.target.closest('[data-rmpay]');
      if (r && confirm('¿Quitar este pago?')) { updOrder(id, x => x.payments.splice(+r.dataset.rmpay, 1)); render(); payments(id); }
    };
  }

  /* ================= CUENTAS Y RESÚMENES ================= */
  /* Ventas = pedidos no anulados + recibos hechos sin pedido (se cuentan como pagados). */
  function movements() {
    const orders = DB.orders.filter(o => o.status !== 'cancelado').map(o => ({ no: o.no, date: o.date, customer: o.customer, total: o.total, payments: o.payments || [], sinPrecio: unpriced(o) }));
    const sueltos = DB.docs.filter(d => d.type === 'recibo' && !d.orderRef).map(d => ({ no: d.no, date: d.date, customer: d.customer, total: d.total, payments: [{ date: d.date, amount: d.total, method: d.payment }] }));
    return orders.concat(sueltos);
  }
  function periodOf(iso, per) {
    const t = new Date(iso), p = (n) => String(n).padStart(2, '0');
    if (per === 'semana') t.setDate(t.getDate() - (t.getDay() + 6) % 7);   // lunes
    const key = per === 'anio' ? String(t.getFullYear()) : per === 'mes' ? t.getFullYear() + '-' + p(t.getMonth() + 1) : t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate());
    const day = t.getDate() + ' de ' + MONTHS[t.getMonth()] + ' ' + t.getFullYear();
    const label = per === 'anio' ? key : per === 'mes' ? MONTHS[t.getMonth()] + ' ' + t.getFullYear() : per === 'semana' ? 'Semana del ' + day : day;
    return { key, label };
  }
  function summary(per) {
    const rows = {};
    const row = (iso) => { const k = periodOf(iso, per); return rows[k.key] || (rows[k.key] = { key: k.key, label: k.label, n: 0, sales: 0, cash: 0, due: 0 }); };
    movements().forEach(v => {
      const r = row(v.date); r.n++; r.sales += v.total; r.due += Math.max(0, v.total - v.payments.reduce((a, p) => a + p.amount, 0));
      v.payments.forEach(p => { row(p.date).cash += p.amount; });
    });
    return Object.values(rows).sort((a, b) => b.key.localeCompare(a.key));
  }
  const clientKey = (c) => (c.phone || '').replace(/\D/g, '') || (c.name || '').trim().toLowerCase();
  function clients() {
    const map = {};
    movements().forEach(v => {
      const k = clientKey(v.customer), c = map[k] || (map[k] = { key: k, name: v.customer.name, phone: v.customer.phone || '', n: 0, sales: 0, paid: 0, list: [] });
      const paid = v.payments.reduce((a, p) => a + p.amount, 0);
      c.n++; c.sales += v.total; c.paid += paid; c.list.push(Object.assign({ paid }, v));
    });
    return Object.values(map).sort((a, b) => (b.sales - b.paid) - (a.sales - a.paid) || b.sales - a.sales);
  }
  function viewAccounts() {
    const all = movements(), sales = all.reduce((a, v) => a + v.total, 0), paid = all.reduce((a, v) => a + v.payments.reduce((x, p) => x + p.amount, 0), 0);
    const sin = all.filter(v => v.sinPrecio).length;
    const table = state.view === 'resumen'
      ? `<div class="toolbar">${[['dia', 'Diario'], ['semana', 'Semanal'], ['mes', 'Mensual'], ['anio', 'Anual']].map(x => `<button class="btn ${state.per === x[0] ? 'pri' : 'out'} sm" data-per="${x[0]}">${x[1]}</button>`).join('')}</div>
        <div class="tw"><table><thead><tr><th>Periodo</th><th>Pedidos</th><th>Vendido</th><th>Dinero recibido</th><th>Por cobrar</th></tr></thead><tbody>${summary(state.per).map(r => `<tr><td><b>${r.label}</b></td><td>${r.n}</td><td>${money(r.sales)}</td><td>${money(r.cash)}</td><td>${money(r.due)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:30px">Aún no hay ventas.</td></tr>'}</tbody></table></div>`
      : `<div class="tw"><table><thead><tr><th>Cliente</th><th>Pedidos</th><th>Comprado</th><th>Pagado</th><th>Debe</th><th></th></tr></thead><tbody>${clients().map(c => `<tr><td><b>${esc(c.name)}</b><div class="small muted">${esc(c.phone)}</div></td><td>${c.n}</td><td>${money(c.sales)}</td><td>${money(c.paid)}</td><td><b>${money(Math.max(0, c.sales - c.paid))}</b></td><td><button class="btn out sm" data-cli="${esc(c.key)}">Ver cuenta</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:30px">Aún no hay clientes.</td></tr>'}</tbody></table></div>`;
    return `<div class="head"><h1>Cuentas y resúmenes</h1></div>
    <div class="stats"><div class="stat"><b>${money(sales)}</b><span>vendido en total</span></div><div class="stat"><b>${money(paid)}</b><span>dinero recibido</span></div><div class="stat"><b>${money(Math.max(0, sales - paid))}</b><span>por cobrar</span></div></div>
    ${sin ? `<p class="muted" style="margin-bottom:12px">Ojo: hay ${sin} pedido(s) con productos sin precio; las cuentas no están completas hasta que los edites.</p>` : ''}
    <div class="toolbar"><button class="btn ${state.view === 'resumen' ? 'pri' : 'out'}" data-view="resumen">Resumen por fechas</button><button class="btn ${state.view === 'clientes' ? 'pri' : 'out'}" data-view="clientes">Cuentas por cliente</button></div>
    ${table}`;
  }
  function bindAccounts(main) {
    main.onclick = (e) => {
      const v = e.target.closest('[data-view]'); if (v) { state.view = v.dataset.view; return render(); }
      const p = e.target.closest('[data-per]'); if (p) { state.per = p.dataset.per; return render(); }
      const b = e.target.closest('[data-cli]'); if (!b) return;
      const c = clients().find(x => x.key === b.dataset.cli);
      const m = openModal(`<h2>Cuenta de ${esc(c.name)}<button class="btn out sm" data-x>Cerrar</button></h2>
        <div class="tw"><table style="min-width:0"><thead><tr><th>N.º</th><th>Fecha</th><th>Total</th><th>Pagado</th><th>Saldo</th></tr></thead><tbody>${c.list.map(v => `<tr><td>${esc(v.no)}</td><td class="small">${fdate(v.date)}</td><td>${v.sinPrecio ? 'Sin precios' : money(v.total)}</td><td>${money(v.paid)}</td><td>${money(Math.max(0, v.total - v.paid))}</td></tr>`).join('')}</tbody></table></div>
        <p style="text-align:right;margin-top:12px;font-size:1.2rem"><b>Debe ${money(Math.max(0, c.sales - c.paid))}</b></p>`, true);
      m.onclick = (ev) => { if (ev.target.closest('[data-x]')) closeModal(); };
    };
  }

  /* ================= DOCUMENTOS ================= */
  function viewDocs() {
    const list = DB.docs.filter(x => !state.dtype || x.type === state.dtype);
    return `<div class="head"><h1>Cotizaciones y recibos</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn out" data-act="newc">+ Cotización</button><button class="btn pri" data-act="newr">+ Recibo</button></div></div>
    <p class="muted" style="margin-bottom:14px">También puedes crearlos desde un pedido, con el botón "Cotización" o "Recibo". Se numeran solos. Para guardarlos como PDF, ábrelos y pulsa "Imprimir / guardar PDF".</p>
    <div class="toolbar"><select id="fdt"><option value="">Todos</option><option value="cotizacion" ${state.dtype === 'cotizacion' ? 'selected' : ''}>Cotizaciones</option><option value="recibo" ${state.dtype === 'recibo' ? 'selected' : ''}>Recibos</option></select></div>
    <div class="tw"><table><thead><tr><th>N.º</th><th>Tipo</th><th>Fecha</th><th>Cliente</th><th>Total</th><th></th></tr></thead><tbody>
    ${list.map(x => `<tr><td><b>${esc(x.no)}</b></td><td><span class="pill">${x.type === 'recibo' ? 'Recibo' : 'Cotización'}</span></td><td class="small">${fdate(x.date)}</td><td>${esc(x.customer.name)}</td><td><b>${money(x.total)}</b></td>
      <td><div class="acts"><button class="btn out sm" data-vd="${x.id}">Ver / imprimir</button><button class="btn out sm" data-ed="${x.id}">Editar</button><button class="btn danger sm" data-dd="${x.id}">✕</button></div></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:30px">Aún no hay documentos.</td></tr>'}
    </tbody></table></div>`;
  }
  function bindDocs(main) {
    $('#fdt').onchange = (e) => { state.dtype = e.target.value; render(); };
    main.onclick = (e) => {
      if (e.target.closest('[data-act=newc]')) return composer('cotizacion');
      if (e.target.closest('[data-act=newr]')) return composer('recibo');
      const v = e.target.closest('[data-vd]'); if (v) return showDoc(v.dataset.vd);
      const ed = e.target.closest('[data-ed]'); if (ed) { const x = DB.docs.find(k => k.id === ed.dataset.ed); return composer(x.type, x, true); }
      const d = e.target.closest('[data-dd]'); if (d && confirm('¿Borrar este documento? Su número no se reutiliza.')) { DB.docs = DB.docs.filter(x => x.id !== d.dataset.dd); render(); }
    };
  }
  function docHtml(d) {
    const B = DB.settings.business, isR = d.type === 'recibo', sub = sumItems(d.items);
    return `<div class="doc">
      <div class="dh"><div class="biz"><img src="img/logo.png" alt=""><div><b style="font-size:1.1rem">${esc(B.name)}</b><br>${B.nit ? 'NIT ' + esc(B.nit) + '<br>' : ''}Tel. ${esc(B.phone)}${B.address ? '<br>' + esc(B.address) : ''}</div></div>
        <div><h1>${isR ? 'RECIBO' : 'COTIZACIÓN'}</h1><div class="meta">N.º ${esc(d.no)}<br>${fdate(d.date)}${d.orderRef ? '<br>Pedido ' + esc(d.orderRef) : ''}</div></div></div>
      <div class="cust"><b>Cliente:</b> ${esc(d.customer.name)}${d.customer.doc ? ' · ' + esc(d.customer.doc) : ''}${d.customer.phone ? '<br><b>Celular:</b> ' + esc(d.customer.phone) : ''}${d.customer.address ? '<br><b>Dirección:</b> ' + esc(d.customer.address) : ''}</div>
      <table><thead><tr><th>Descripción</th><th>Presentación</th><th class="r">Cant.</th><th class="r">Valor unit.</th><th class="r">Subtotal</th></tr></thead><tbody>
      ${d.items.map(i => `<tr><td>${esc(i.name)}</td><td>${esc(i.label)}</td><td class="r">${i.qty}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.price * i.qty)}</td></tr>`).join('')}</tbody></table>
      <div class="tot"><div><span>Subtotal</span><span>${money(sub)}</span></div>${d.discount ? `<div><span>Descuento</span><span>−${money(d.discount)}</span></div>` : ''}<div class="g"><span>TOTAL</span><span>${money(d.total)}</span></div></div>
      ${(() => { const o = isR && d.orderRef && DB.orders.find(x => x.no === d.orderRef); return o ? `<div class="nt"><b>Abonado:</b> ${money(paidOf(o))} · <b>Saldo pendiente:</b> ${money(Math.max(0, d.total - paidOf(o)))}</div>` : ''; })()}
      ${isR ? `<div class="nt"><b>Forma de pago:</b> ${esc(d.payment)}</div>` : `<div class="nt"><b>Validez:</b> ${d.validity} días a partir de la fecha. Precios sujetos a disponibilidad.</div>`}
      ${d.notes ? `<div class="nt"><b>Notas:</b> ${esc(d.notes)}</div>` : ''}
      <div class="nt">${esc(B.docFooter || '')}</div>
      ${isR ? '<div class="sign"><div>Recibí conforme</div><div>' + esc(B.name) + '</div></div>' : ''}
      <div class="nt" style="margin-top:14px;font-size:.75rem;color:#777">Este documento es un ${isR ? 'recibo' : 'comprobante comercial'} y no reemplaza la factura electrónica.</div>
    </div>`;
  }
  function showDoc(id) {
    const d = DB.docs.find(x => x.id === id), v = $('#docView');
    v.innerHTML = `<div class="m wide"><div class="noprint" style="display:flex;gap:8px;justify-content:flex-end;margin-bottom:12px;flex-wrap:wrap"><button class="btn out" data-wa>Enviar por WhatsApp</button><button class="btn pri" data-print>Imprimir / guardar PDF</button><button class="btn out" data-x>Cerrar</button></div>${docHtml(d)}</div>`;
    v.hidden = false; document.body.style.overflow = 'hidden';
    const close = () => { v.hidden = true; v.innerHTML = ''; document.body.style.overflow = ''; };
    v.onclick = (e) => {
      if (e.target === v || e.target.closest('[data-x]')) close();
      if (e.target.closest('[data-print]')) window.print();
      if (e.target.closest('[data-wa]')) {
        const B = DB.settings.business, ph = (d.customer.phone || '').replace(/\D/g, '');
        const to = ph.length === 10 ? '57' + ph : ph;
        const txt = `Hola ${d.customer.name}, te comparto la ${d.type === 'recibo' ? 'constancia de pago' : 'cotización'} ${d.no} de ${B.name}:\n\n` + d.items.map(i => `• ${i.qty} x ${i.name} (${i.label}) — ${money(i.price * i.qty)}`).join('\n') + `\n\nTotal: ${money(d.total)}` + (d.type === 'cotizacion' ? `\nVálida por ${d.validity} días.` : '') + `\n\nGracias por preferirnos.`;
        window.open('https://wa.me/' + to + '?text=' + encodeURIComponent(txt), '_blank');
      }
    };
  }

  /* ================= AJUSTES ================= */
  function viewSettings() {
    const S = DB.settings, B = S.business, H = S.hero, used = (id) => DB.products.filter(p => p.cat === id).length;
    return `<div class="head"><h1>Ajustes</h1></div>
    <div class="panel"><h2>Datos del negocio</h2>
      <div class="row2"><div class="f"><label>Nombre</label><input data-b="name" value="${esc(B.name)}"></div><div class="f"><label>Frase del negocio</label><input data-b="slogan" value="${esc(B.slogan)}"></div></div>
      <div class="row3"><div class="f"><label>Teléfono</label><input data-b="phone" value="${esc(B.phone)}"></div><div class="f"><label>WhatsApp para pedidos (con 57)</label><input data-b="whatsapp" value="${esc(B.whatsapp)}"></div><div class="f"><label>NIT</label><input data-b="nit" value="${esc(B.nit)}"></div></div>
      <div class="f"><label>Dirección</label><input data-b="address" value="${esc(B.address)}"></div>
      <div class="row2"><div class="f"><label>Facebook (enlace)</label><input data-b="facebook" value="${esc(B.facebook)}"></div><div class="f"><label>Instagram (enlace)</label><input data-b="instagram" value="${esc(B.instagram)}"></div></div>
      <div class="f"><label>Mensaje al pie de cotizaciones y recibos</label><input data-b="docFooter" value="${esc(B.docFooter)}"></div></div>
    <div class="panel"><h2>Portada de la tienda</h2>
      <div class="f"><label>Título grande (la palabra "Cajicá" sale resaltada)</label><input data-h="title" value="${esc(H.title)}"></div><div class="f"><label>Texto bajo el título</label><input data-h="subtitle" value="${esc(H.subtitle)}"></div>
+

      <label class="checks"><input type="checkbox" id="ageg" ${S.ageGate ? 'checked' : ''}> Pedir confirmación de mayoría de edad al entrar</label></div>
    <div class="panel"><h2>Categorías</h2><div id="catlist">${S.cats.map((c, i) => `<div class="optrow" style="grid-template-columns:1fr auto auto" data-i="${i}"><input data-c="name" value="${esc(c.name)}"><span class="small muted">${used(c.id)} prod.</span><button class="btn danger sm" data-delc="${i}" ${used(c.id) ? 'disabled style="opacity:.3" title="Tiene productos"' : ''}>✕</button></div>`).join('')}</div>
      <button class="btn out sm" data-addc>+ Nueva categoría</button></div>
    <div class="panel"><h2>Usuario y clave del panel</h2><p class="muted small" style="margin-bottom:10px">Usuario actual: <b>${esc(auth().user)}</b>. La clave está guardada, pero por seguridad no se muestra. Los cambios que hagas aquí quedan solo en este navegador.</p>
      <div class="row2"><div class="f"><label>Usuario</label><input type="text" id="us1" value="${esc(auth().user)}" autocomplete="off" autocapitalize="none"></div><div class="f"><label>Clave actual</label><input type="password" id="pw0" autocomplete="current-password"></div></div>
      <div class="row2"><div class="f"><label>Nueva clave (déjala vacía para no cambiarla)</label><input type="password" id="pw1" autocomplete="new-password"></div><div class="f"><label>Repetir nueva clave</label><input type="password" id="pw2" autocomplete="new-password"></div></div>
      <button class="btn out" data-pw>Guardar usuario y clave</button></div>
    <div class="panel"><h2>Copia de seguridad</h2><p class="muted small" style="margin-bottom:10px">Los datos viven en este navegador. Descarga una copia con frecuencia, y úsala para llevar todo a otro equipo.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn out" data-exp>Descargar copia</button><label class="btn out" style="cursor:pointer">Restaurar copia<input type="file" id="imp" accept=".json" hidden></label><button class="btn danger" data-reset>Volver al catálogo original</button></div></div>`;
  }
  function bindSettings(main) {
    const saveB = () => { const S = DB.settings; $$('[data-b]', main).forEach(i => S.business[i.dataset.b] = i.value.trim()); $$('[data-h]', main).forEach(i => S.hero[i.dataset.h] = i.value.trim()); S.ageGate = $('#ageg').checked; DB.settings = S; };
    main.onchange = (e) => {
      if (e.target.dataset.b || e.target.dataset.h || e.target.id === 'ageg') { saveB(); toast('Guardado'); }
      if (e.target.dataset.c) { const S = DB.settings, r = e.target.closest('[data-i]'), c = S.cats[+r.dataset.i]; c[e.target.dataset.c] = e.target.value.trim(); DB.settings = S; toast('Guardado'); }
      if (e.target.id === 'imp') { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { try { DB.import(JSON.parse(rd.result)); alert('Copia restaurada.'); location.reload(); } catch (er) { alert('Ese archivo no es una copia válida.'); } }; rd.readAsText(f); }
    };
    main.onclick = async (e) => {
      if (e.target.closest('[data-addc]')) { const n = prompt('Nombre de la nueva categoría:'); if (!n || !n.trim()) return; const S = DB.settings; S.cats.push({ id: slug(n) || uid('c'), name: n.trim(), emoji: '🍾' }); DB.settings = S; render(); }
      const dc = e.target.closest('[data-delc]'); if (dc && !dc.disabled && confirm('¿Borrar esta categoría?')) { const S = DB.settings; S.cats.splice(+dc.dataset.delc, 1); DB.settings = S; render(); }
      if (e.target.closest('[data-exp]')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(DB.export())], { type: 'application/json' })); a.download = 'licores-cajica-copia-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); URL.revokeObjectURL(a.href); }
      if (e.target.closest('[data-reset]') && confirm('Se borrarán tus cambios de productos, temporadas, pedidos y documentos, y se volverá al catálogo original. Tu clave se conserva.\n\n¿Continuar?')) { DB.reset(); location.reload(); }
      if (e.target.closest('[data-pw]')) {
        const u = $('#us1').value.trim().toLowerCase(), a = $('#pw0').value, b = $('#pw1').value;
        if ((await sha256(a)) !== auth().hash) return alert('La clave actual no es correcta.');
        if (u.length < 3) return alert('El usuario debe tener al menos 3 caracteres.');
        if (b && b.length < 6) return alert('La nueva clave debe tener al menos 6 caracteres.');
        if (b !== $('#pw2').value) return alert('Las dos claves nuevas no coinciden.');
        DB.auth = { user: u, hash: b ? await sha256(b) : auth().hash }; render(); toast('Usuario y clave guardados');
      }
    };
  }

  boot();
})();
