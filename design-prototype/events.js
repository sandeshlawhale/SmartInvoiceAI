/* Routing and interaction. Nothing here saves, sends or downloads for real. */
const ANCHORS = ['features', 'pricing', 'faq', 'how'];
const route = () => location.hash.slice(1) || 'landing';
function render() {
  const r = route(), a = ANCHORS.includes(r);
  document.body.classList.remove('nav-open');
  $('#root').innerHTML = (P[a ? 'landing' : r] || P.landing)();
  document.title = $('h1').textContent + ' – Smart Invoice AI';
  if (a) setTimeout(() => document.getElementById(r).scrollIntoView());
}
addEventListener('hashchange', () => { if (route() !== 'generator') G = null; if (D.open) D.close(); render(); if (!ANCHORS.includes(route())) scrollTo(0, 0); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => chart($('#c1'), stats().months, route() === 'reports' ? 'bar' : 'line'), 120); });

const proto = t => toast('Prototype only', 'In the app, this ' + t);
const cp = p => ({ ...p, includes: [...p.includes] });
const A = {
  close: () => D.close(), nav: () => document.body.classList.toggle('nav-open'),
  user: () => { const m = $('.menu'); m.hidden = !m.hidden; }, logout: () => location.hash = 'login',
  theme: () => { document.documentElement.classList.toggle('dark'); $$('img[src*=hiw_]').forEach((e, i) => e.src = img(i + 1)); },
  export: () => proto('downloads reports.pdf.'), pdf: () => proto('downloads the invoice PDF.'), print: () => proto('opens the print window.'),
  view: i => dlg(dh('Invoice Preview') + `<div class="db" style="background:hsl(var(--desk));padding:24px"><div style="width:min(560px,100%);margin:0 auto">${sheet(i)}</div></div><div class="df"><button class="btn o" data-act="print">${ic('Printer')}Print Invoice</button><button class="btn p" data-act="pdf">${ic('Download')}Download PDF</button></div>`, 'w'),
  edit: i => { G = { ...i, items: i.items.map(cp) }; location.hash = 'generator'; },
  send: mailDlg, delinv: i => confirmDel('Invoice', () => invoices = invoices.filter(x => x !== i)),
  newcus: () => cusDlg(), editcus: (_, n) => cusDlg(customers[n]), delcus: (_, n) => confirmDel('Customer', () => customers.splice(n, 1)),
  newpro: () => proDlg(), editpro: (_, n) => proDlg(products[n]), delpro: (_, n) => confirmDel('Product', () => products.splice(n, 1)),
  newsel: () => selDlg(), editsel: (_, n) => selDlg(sellers[n]), delsel: (_, n) => confirmDel('Seller', () => sellers.splice(n, 1)),
  setdef: (_, n) => ask('Set default profile', `Set ${esc(sellers[n].businessName)} as your default profile?`, 'Confirm', 0, () => { sellers.forEach((s, i) => s.isDefault = i === n); toast('Success', 'Default profile updated'); }),
  additem: () => { G.items.push({ name: '', description: '', quantity: 1, unit: '', price: 0, gst: 18, hsnCode: '', includes: [] }); drawItems(); $(`#i${G.items.length - 1}name`).focus(); },
  rmitem: (_, n) => { G.items.splice(n, 1); drawItems(); },
  newproitem: (_, n) => proDlg(null, { ...G.items[n], type: 'product' }, p => { Object.assign(G.items[n], cp(p)); drawItems(); }),
  incadd: (_, n) => { const v = $(`#i${n}add`).value.trim(); if (v) G.items[n].includes.push(v); G.items[n].open = 1; drawItems(); $(`#i${n}add`).focus(); },
  incsave: (_, n) => { const p = findP(G.items[n].name); p.includes = [...G.items[n].includes]; drawItems(); toast('Success', 'List saved to ' + p.name); },
  /* Stand-in for the real AI call: understands "2 jeans worth 1500 each for Name" */
  ai: () => {
    const t = G.ai || '', found = [...t.matchAll(/(\d+)\s+([a-z][a-z ]*?)\s+(?:worth\s+|at\s+|of\s+)?₹?\s*(\d+)/gi)];
    if (!found.length) return toast('Nothing to fill', 'Try: Add 2 jeans worth 1500 each for Rohan Gupta');
    found.forEach(m => { const p = findP(m[2]); G.items.push({ description: '', unit: 'pcs', gst: 18, hsnCode: '', ...(p ? cp(p) : { includes: [], name: cap(m[2]) }), quantity: +m[1], price: +m[3] }); });
    const n = t.match(/\bfor\s+([A-Z][\w.]*(?:\s+(?!GSTIN)[A-Z][\w.]*)*)/);
    if (n) { let c = customers.find(x => same(x.name, n[1])); if (!c) customers.push(c = { name: n[1] }); G.buyer = c; }
    regen(); toast('Success', 'Invoice details filled in. Please check them.');
  },
  saveinv: () => {
    if (!G.buyer || !G.items.length) return toast('Almost there', !G.buyer ? 'Select a customer before saving.' : 'Add at least one item before saving.');
    const added = [];
    G.items.forEach(i => { if (i.name.trim() && !findP(i.name)) { products.push({ ...cp(i), type: 'product', category: '' }); added.push(i.name); } });
    if (G.id) invoices = invoices.map(i => i.id === G.id ? G : i); else { G.id = nextId(); invoices.unshift(G); }
    location.hash = 'tracker'; toast('Success', added.length ? 'Invoice saved. Added to Products: ' + added.join(', ') : 'Invoice saved successfully!');
  },
  savemail: () => toast('Settings Saved', 'Your email template settings have been updated.'),
  rmlogo: () => { cz.logoUrl = ''; render(); }, rmsignature: () => { cz.signatureUrl = ''; render(); }
};

function czLive() {
  $('#prev').innerHTML = sheet(demoInv()); $('#savest').textContent = 'Saving changes...';
  clearTimeout(czLive.t); czLive.t = setTimeout(() => { if (route() === 'customize') $('#savest').innerHTML = ic('Check') + 'All changes saved'; }, 600);
}
document.addEventListener('click', e => {
  const t = e.target, up = s => t.closest(s);
  if (up('[data-tab]')) { tab = up('[data-tab]').dataset.tab; redrawTracker(); $(`[data-tab=${tab}]`).focus(); return; }
  if (up('[data-lay] button')) { const b = up('[data-lay] button'); cz[b.parentNode.dataset.lay] = +b.dataset.v; $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)); czLive(); return; }
  if (up('[data-var]')) { const f = document.getElementById(lastF); f.setRangeText('{{' + up('[data-var]').dataset.var + '}}', f.selectionStart, f.selectionEnd, 'end'); f.dispatchEvent(new Event('input', { bubbles: true })); f.focus(); return; }
  if (!up('.user') && $('.menu')) $('.menu').hidden = true;
  if (t === D) return D.close();
  const b = up('[data-act]'); if (!b || !A[b.dataset.act]) return;
  const row = b.closest('[data-id]'), n = b.closest('[data-i]');
  A[b.dataset.act](row && invoices.find(i => i.id === +row.dataset.id), n ? +n.dataset.i : 0);
});
document.addEventListener('focusin', e => { if (['msub', 'mbody', 'msig'].includes(e.target.id)) lastF = e.target.id; });
const idx = t => +t.closest('.item').dataset.i;
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, text = t.type !== 'checkbox' && t.tagName !== 'SELECT';
  if (t.id === 'q') { q = t.value; $('#rows').innerHTML = trows(); }
  else if (d.g && text) { G[d.g] = d.g === 'dVal' ? +t.value : t.value; live(); }
  else if (d.f) { G.items[idx(t)][d.f] = t.type === 'number' ? +t.value : t.value; live(); }
  else if (d.inn) { G.items[idx(t)].includes[d.inn] = t.value; live(); }
  else if (d.c && text) { cz[d.c] = t.value; if (d.c === 'tagline') $('#tgn').textContent = t.value.length + '/40'; if (d.c === 'primaryColor') $('#bch').textContent = t.value; czLive(); }
  else if (d.m) { mail[d.m] = t.value; mprev(); }
  else if (t.id === 'gstin') {
    t.value = t.value.toUpperCase().replace(/\s/g, ''); if (t.value.length < 15) return;
    const s = STATES[t.value.slice(0, 2)];
    if (s) { $('#stt').value = s; if ($('#pan')) $('#pan').value = t.value.slice(2, 12); }
    $('#gsth').textContent = s ? 'State filled in from the GSTIN. The app also looks up the name and address.' : "This doesn't look like a valid GSTIN. Please check it for typing mistakes.";
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if ('st' in d) { invoices.find(i => i.id === +t.closest('[data-id]').dataset.id).status = t.value; redrawTracker(); toast('Success', 'Status updated successfully'); }
  else if (d.g === 'seller' || d.g === 'buyer') {
    const list = d.g === 'seller' ? sellers : customers;
    const set = o => { G[d.g] = o; G.pos = ''; if (d.g === 'seller') G.terms = document.querySelector('[data-g=terms]').value = o?.customField || ''; regen(); };
    if (t.value === 'new') { t.value = list.indexOf(G[d.g]); (d.g === 'seller' ? selDlg : cusDlg)(null, set); } else set(list[t.value] || null);
  }
  else if (d.g && (t.tagName === 'SELECT' || t.type === 'checkbox')) { G[d.g] = t.type === 'checkbox' ? t.checked : t.value; if (d.g === 'pos') keep(() => $('#sup').innerHTML = supply()); live(); }
  else if (d.f === 'name') { const p = findP(t.value); if (p) Object.assign(G.items[idx(t)], cp(p)); setTimeout(drawItems); }
  else if (d.inon || d.inoff) { const i = G.items[idx(t)]; i.open = 1; d.inon ? i.includes.push(d.inon) : i.includes.splice(d.inoff, 1); drawItems(); }
  else if (d.c && t.type === 'checkbox') { cz[d.c] = t.checked; czLive(); }
  else if (d.up && t.files[0]) { const r = new FileReader(); r.onload = () => { cz[d.up] = r.result; render(); }; r.readAsDataURL(t.files[0]); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && 'inadd' in e.target.dataset) { e.preventDefault(); A.incadd(0, idx(e.target)); }
  if (e.key === 'Escape') { document.body.classList.remove('nav-open'); if ($('.menu')) $('.menu').hidden = true; }
});
document.addEventListener('submit', e => { if ('auth' in e.target.dataset) { e.preventDefault(); location.hash = 'dashboard'; } });
render();
