/* Helpers, sample data, invoice maths, the invoice sheet and charts. */
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n || 0);
const dt = d => d ? new Intl.DateTimeFormat('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(d)) : '';
const cap = s => s[0].toUpperCase() + s.slice(1);
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh' };
const STATE_OPTS = Object.keys(STATES).sort().map(c => [c, STATES[c]]);
const codeOf = n => Object.keys(STATES).find(k => STATES[k] === n);
const STAT = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];
const SI = { draft: 'FilePen', sent: 'Send', paid: 'CheckCircle2', overdue: 'AlertCircle', cancelled: 'X' };
const TODAY = '2026-12-15';

/* ---------- Sample data (invented) ---------- */
let sellers = [
  { businessName: 'Sahyadri Web Studio', gstin: '27ABCDE1234F1Z5', pan: 'ABCDE1234F', phone: '+91 98765 43210', email: 'hello@sahyadri.example', address: '12 MG Road', city: 'Pune', state: 'Maharashtra', pincode: '411001', accountHolder: 'Sahyadri Web Studio', bankName: 'Example Bank', accountNumber: '000123456789', ifscCode: 'EXMP0000123', upiId: 'sahyadri@examplebank', customField: '50% advance. Balance due on delivery.', isDefault: true },
  { businessName: 'Anaya Crafts', gstin: '', pan: 'AAAPC1234D', phone: '+91 90000 11223', email: 'orders@anaya.example', address: '4 Law College Road', city: 'Nagpur', state: 'Maharashtra', pincode: '440001', isDefault: false }];
let customers = [
  { name: 'Rohan Gupta', email: 'rohan@gupta.example', phone: '+91 91234 56780', gstin: '27AAPFU0939F1ZV', address: '45 Business Park, Andheri East', city: 'Mumbai', state: 'Maharashtra', pincode: '400069' },
  { name: 'Meridian Textiles', email: 'accounts@meridian.example', phone: '+91 99887 76655', gstin: '24AAACM5678K1Z3', address: 'Ring Road Market', city: 'Surat', state: 'Gujarat', pincode: '395002' },
  { name: 'Kaveri Foods', email: 'billing@kaveri.example', phone: '+91 98450 12345', gstin: '29AABCK4321L1Z9', address: '8 Residency Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560025' },
  { name: 'Neha Deshmukh', email: 'neha@deshmukh.example', phone: '+91 97654 32109', gstin: '', address: '21 Prabhat Road', city: 'Pune', state: 'Maharashtra', pincode: '411004' }];
let products = [
  { type: 'service', name: 'Business website', description: 'Five pages, responsive, with a contact form', price: 45000, unit: 'project', gst: 18, hsnCode: '998314', category: 'Web', includes: ['Domain for 1 year', '6 months maintenance'] },
  { type: 'service', name: 'Website maintenance', description: 'Updates, backups and small changes', price: 3500, unit: 'month', gst: 18, hsnCode: '998313', category: 'Web', includes: [] },
  { type: 'service', name: 'Logo design', description: 'Three concepts and two revisions', price: 12000, unit: 'project', gst: 18, hsnCode: '998391', category: 'Design', includes: ['Source files'] },
  { type: 'product', name: 'Jeans', description: '', price: 1500, unit: 'pcs', gst: 5, hsnCode: '6203', category: 'Apparel', includes: [] },
  { type: 'product', name: 'Office chair', description: 'Mesh back, adjustable height', price: 6800, unit: 'pcs', gst: 18, hsnCode: '9403', category: 'Furniture', includes: [] }];
const mk = (n, c, date, due, status, emailed, items, x) => ({
  id: n, no: 'INV/26-27/0' + n, seller: sellers[0], buyer: customers[c], date, due, status, emailed,
  items: items.map(([p, q]) => ({ ...products[p], includes: [...products[p].includes], quantity: q })),
  notes: '', terms: sellers[0].customField, dName: '', dDesc: '', dType: 'flat', dVal: 0, pos: '', rc: false, ...x });
let invoices = [
  mk(19, 0, '2026-12-11', '2026-12-26', 'sent', '2026-12-11T11:20', [[0, 1], [1, 3]], { dName: 'Festival Discount', dType: 'percentage', dVal: 10 }),
  mk(18, 3, '2026-12-08', '2026-12-23', 'draft', '', [[2, 1]]),
  mk(17, 1, '2026-12-02', '2026-12-17', 'paid', '2026-12-02T16:05', [[4, 6]]),
  mk(16, 2, '2026-11-21', '2026-12-06', 'overdue', '2026-11-21T10:45', [[0, 1]]),
  mk(15, 0, '2026-11-09', '2026-11-24', 'paid', '2026-11-09T09:30', [[1, 6], [2, 1]]),
  mk(14, 1, '2026-10-18', '2026-11-02', 'paid', '2026-10-18T14:10', [[3, 20], [4, 2]]),
  mk(13, 3, '2026-10-04', '2026-10-19', 'cancelled', '', [[2, 1]]),
  mk(12, 2, '2026-09-15', '2026-09-30', 'paid', '2026-09-15T12:00', [[0, 1], [2, 1]]),
  mk(11, 0, '2026-08-20', '2026-09-04', 'paid', '2026-08-20T17:25', [[4, 4]]),
  mk(10, 1, '2026-07-12', '2026-07-27', 'paid', '2026-07-12T13:40', [[2, 1], [1, 2]])];
let cz = { logoUrl: '', signatureUrl: '', businessName: 'Sahyadri Web Studio', tagline: 'Websites for growing shops', primaryColor: '#2563eb', headerLayout: 1, footerLayout: 1, showLogo: true, showBusinessName: true, showTagline: true, showPhone: true, showEmail: true, showWebsite: true, showAddress: true, showThankYou: true, showNotes: true, showWebsiteFooter: true, showSocialLinks: true, showPoweredBy: true, thankYouMessage: 'Thank you for your business!', notes: 'Delivered work is covered by the agreed terms.', website: 'www.sahyadri.example', socialLinks: '@sahyadriweb' };
let mail = { subject: 'Invoice {{invoiceNumber}} from {{businessName}}', body: 'Hello {{customerName}},\n\nPlease find attached invoice {{invoiceNumber}}, dated {{invoiceDate}}, for {{totalAmount}}.\nPayment is due by {{dueDate}}.\n\nThank you for working with {{businessName}}.', reviewLink: '', signature: 'Sahyadri Web Studio\n+91 98765 43210' };

/* ---------- Maths: the same GST rules as the app ---------- */
function calc(v) {
  const sc = (v.seller?.gstin || '').slice(0, 2), reg = !!sc;
  const pos = v.pos || (v.buyer?.gstin || '').slice(0, 2) || codeOf(v.buyer?.state) || sc;
  const sub = v.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const disc = Math.min(sub, v.dVal > 0 ? (v.dType === 'flat' ? +v.dVal : sub * v.dVal / 100) : 0);
  const gst = reg && !v.rc && sub ? v.items.reduce((s, i) => s + i.price * i.quantity * i.gst / 100, 0) * (sub - disc) / sub : 0;
  return { reg, pos, intra: pos === sc, sub, disc, gst, total: sub - disc + gst };
}
/* White or dark text, whichever is readable on the brand colour */
function onColor(h) {
  const c = [1, 3, 5].map(i => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
  return 1.05 / (.2126 * c[0] + .7152 * c[1] + .0722 * c[2] + .05) >= 4.5 ? '#fff' : '#0f172a';
}

/* ---------- Invoice sheet ---------- */
function sheet(v, c = cz) {
  const k = calc(v), s = v.seller || {}, b = v.buyer || {}, P = c.primaryColor, on = onColor(P);
  const p = (t, cl = '') => t ? `<p class="${cl}">${esc(t)}</p>` : '';
  const place = o => [o.city, o.state].filter(Boolean).join(', ') + (o.pincode ? ' - ' + o.pincode : '');
  const initials = c.businessName.split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
  const logo = c.showLogo && c.headerLayout !== 2 ? (c.logoUrl ? `<img class="lg" src="${c.logoUrl}" alt="Logo">` : `<div class="lm" style="background:${P};color:${on}">${esc(initials)}</div>`) : '';
  const rates = [...new Set(v.items.map(i => +i.gst).filter(Boolean))], rl = d => rates.length === 1 ? ` (${rates[0] / d}%)` : '';
  const tax = !k.reg || v.rc ? [] : k.intra ? [['CGST' + rl(2), k.gst / 2], ['SGST' + rl(2), k.gst / 2]] : [['IGST' + rl(1), k.gst]];
  const pay = [['Account name', s.accountHolder], ['Bank', s.bankName], ['Account no.', s.accountNumber], ['IFSC', s.ifscCode], ['UPI', s.upiId]].filter(x => x[1]);
  const tl = (a, n, cl = '') => `<div class="tl ${cl}"><span>${a}</span><span>${n}</span></div>`;
  const thanks = c.showThankYou ? `<b>${esc(c.thankYouMessage)}</b>` : '<span></span>';
  const web = c.showWebsiteFooter ? `<b>${esc(c.website)}</b>` : '';
  const note = c.showNotes && c.notes ? `<p class="g"><b>Note:</b> ${esc(c.notes)}</p>` : '';
  return `<div class="pw"><article class="sheet" aria-label="Invoice ${esc(v.no)}">
  <div class="sh"><div class="id ${c.headerLayout === 3 ? 'col' : ''}">${logo}<div>${c.showBusinessName ? `<h2>${esc(c.businessName)}</h2>` : ''}${c.showTagline ? p(c.tagline, 'g') : ''}</div></div>
    <div class="r nw"><div class="ti" style="color:${on === '#fff' ? P : '#0f172a'}">${k.reg ? 'Tax Invoice' : 'Invoice'}</div>${p('#' + v.no, 'b')}${v.date ? p('Date: ' + dt(v.date), 'g') : ''}${v.due ? p('Due: ' + dt(v.due), 'g') : ''}</div></div>
  <div class="pp"><div><h4>Bill to</h4>${b.name ? p(b.name, 'b') : p('Select a customer', 'g')}${p(b.address)}${p(place(b))}${b.gstin ? p('GSTIN: ' + b.gstin) : ''}${b.phone ? p('Ph: ' + b.phone) : ''}${p(b.email)}${b.shippingAddress ? p('Deliver to: ' + b.shippingAddress) : ''}${k.reg ? p(`Place of supply: ${STATES[k.pos]} (${k.pos})`) + p('Reverse charge: ' + (v.rc ? 'Yes' : 'No')) : ''}</div>
    <div class="r"><h4>From</h4>${c.showBusinessName ? p(s.businessName, 'b') : ''}${c.showAddress ? p(s.address) + p(place(s)) : ''}${s.gstin ? p('GSTIN: ' + s.gstin) : s.pan ? p('PAN: ' + s.pan) : ''}${c.showPhone && s.phone ? p('Ph: ' + s.phone) : ''}${c.showEmail ? p(s.email) : ''}${c.showWebsite ? p(c.website) : ''}</div></div>
  <table><thead><tr style="background:${P};color:${on}"><th>Description</th><th class="r">Qty</th><th class="r">Price</th>${k.reg ? '<th class="r">GST</th>' : ''}<th class="r">Total</th></tr></thead><tbody>
    ${v.items.map(i => `<tr><td>${p(i.name || 'New item', 'b')}${p(i.description, 'g')}${(i.includes || []).filter(Boolean).map(x => p('• ' + x, 'g')).join('')}${i.hsnCode ? p('HSN/SAC: ' + i.hsnCode, 'g') : ''}</td><td class="r">${i.quantity} <span class="g">${esc(i.unit)}</span></td><td class="r">${inr(i.price)}</td>${k.reg ? `<td class="r">${i.gst || 0}%</td>` : ''}<td class="r b">${inr(i.price * i.quantity * (k.reg && !v.rc ? 1 + i.gst / 100 : 1))}</td></tr>`).join('') || '<tr><td colspan="5" class="g">Items you add appear here.</td></tr>'}
    ${k.disc ? `<tr class="rd"><td>${p('Discount: ' + (v.dName || 'Discount'), 'b')}${p(v.dDesc)}</td><td class="r">-</td><td class="r">${v.dType === 'flat' ? 'Flat' : v.dVal + '%'}</td>${k.reg ? '<td class="r">-</td>' : ''}<td class="r b">-${inr(k.disc)}</td></tr>` : ''}</tbody></table>
  <div class="pp"><div class="left">${pay.length ? `<div><h4>Payment details</h4>${pay.map(x => `<p>${x[0]}: <b>${esc(x[1])}</b></p>`).join('')}</div>` : ''}${v.terms ? `<div><h4>Additional details</h4>${p(v.terms)}</div>` : ''}${v.notes ? `<div><h4>Notes</h4>${p(v.notes)}</div>` : ''}</div>
    <div>${tl('Subtotal', inr(k.sub))}${k.disc ? tl('Discount', '-' + inr(k.disc), 'rd') + (k.reg ? tl('Taxable value', inr(k.sub - k.disc)) : '') : ''}${tax.map(x => tl(x[0], inr(x[1]))).join('')}${tl('Grand total', inr(k.total), 'gt')}${v.rc ? p('GST is payable by the customer under reverse charge.', 'g') : ''}
    ${k.reg || c.signatureUrl ? `<div class="sign">${p('For ' + (s.businessName || c.businessName))}${c.signatureUrl ? `<img src="${c.signatureUrl}" alt="Signature">` : '<div style="height:3.4em"></div>'}<p class="g" style="border-top:1px solid #cbd5e1;padding-top:.3em">Authorised Signatory</p></div>` : ''}</div></div>
  <div class="ft"><div style="height:2px;background:${P}"></div>${c.footerLayout === 2 ? `<div>${note}${web}</div>` : `<div class="tl">${thanks}${web}</div>${c.footerLayout === 3 && c.showSocialLinks ? p(c.socialLinks, 'g') : ''}`}${c.showPoweredBy ? '<p class="g" style="text-align:center">Powered by <b>Smart Invoice AI</b></p>' : ''}</div></article></div>`;
}

/* ---------- Form and UI helpers ---------- */
let uid = 0;
function F(label, name, val = '', o = {}) {
  const id = o.id || 'f' + ++uid;
  const a = `id="${id}" name="${name}" ${o.a || ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.req ? 'required' : ''}`;
  const input = o.opts ? `<select class="in" ${a}>${o.opts.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`
    : o.rows ? `<textarea class="in" rows="${o.rows}" ${a}>${esc(val)}</textarea>` : `<input class="in" type="${o.t || 'text'}" value="${esc(val)}" ${a}>`;
  return `<div class="f"><label for="${id}">${label}${o.req ? ' *' : ''}</label>${input}${o.hint ? `<p class="hint">${o.hint}</p>` : ''}</div>`;
}
const ib = (icon, label, act, cl = '', s = 's') => `<button type="button" class="btn g ic ${s} ${cl}" data-act="${act}" aria-label="${esc(label)}" title="${esc(label)}">${ic(icon)}</button>`;
const status = s => `<span class="st ${s}">${ic(SI[s])}${cap(s)}</span>`;
function toast(t, d) {
  $('#toasts').innerHTML = `<div class="toast">${ic(t === 'Success' ? 'CheckCircle2' : 'Info')}<div><p class="b">${esc(t)}</p><p class="mut sm">${esc(d)}</p></div></div>`;
  clearTimeout(toast.t); toast.t = setTimeout(() => $('#toasts').innerHTML = '', 4000);
}
/* Re-draws part of the page without losing keyboard focus */
function keep(fn) {
  const id = document.activeElement?.id; fn();
  if (id && document.activeElement?.id !== id) document.getElementById(id)?.focus();
}

/* ---------- Chart: one series, so the title names it and no legend is needed ---------- */
function chart(el, data, type) {
  if (!el) return;
  const W = el.clientWidth, H = el.clientHeight, L = 52, B = 28, T = 10, R = 12, mx = Math.max(...data.map(d => d.v), 1);
  const raw = mx / 4, m = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(x => x * m).find(x => x >= raw), top = Math.ceil(mx / step) * step;
  const y = v => T + (H - T - B) * (1 - v / top), bw = (W - L - R) / data.length, x = i => L + bw * (i + .5);
  let g = '';
  for (let v = 0; v <= top + 1; v += step) g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 4}" text-anchor="end">₹${v >= 1000 ? v / 1000 + 'k' : v}</text>`;
  const marks = type === 'bar'
    ? data.map((d, i) => { const w = Math.min(44, bw * .5), h = y(0) - y(d.v); return h > 4 ? `<path fill="hsl(var(--primary))" d="M${x(i) - w / 2} ${y(0)}v${4 - h}q0-4 4-4h${w - 8}q4 0 4 4v${h - 4}z"/>` : ''; }).join('')
    : `<path d="M${data.map((d, i) => x(i) + ' ' + y(d.v)).join('L')}" fill="none" stroke="hsl(var(--primary))" stroke-width="2" stroke-linejoin="round"/>` + data.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.v)}" r="4.5" fill="hsl(var(--primary))" stroke="hsl(var(--card))" stroke-width="2"/>`).join('');
  el.innerHTML = `<svg role="img" aria-label="Sales by month: ${data.map(d => d.m + ' ' + inr(d.v)).join(', ')}">${g}${marks}${data.map((d, i) => `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${d.m}</text>`).join('')}</svg><div class="tip" hidden></div>`;
  const t = $('.tip', el);
  el.onmousemove = e => {
    const i = Math.floor((e.clientX - el.getBoundingClientRect().left - L) / bw);
    t.hidden = i < 0 || i >= data.length; if (t.hidden) return;
    t.innerHTML = `<b class="num">${inr(data[i].v)}</b><span class="mut">Sales, ${data[i].m}</span>`;
    t.style.left = Math.min(Math.max(x(i), 60), W - 60) + 'px'; t.style.top = Math.max(y(data[i].v), 60) + 'px';
  };
  el.onmouseleave = () => t.hidden = true;
}
function stats() {
  const a = invoices.filter(i => i.status !== 'cancelled').map(i => ({ ...calc(i), d: i.date })), sum = (l, k) => l.reduce((s, i) => s + i[k], 0);
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => ({ m, v: sum(a.filter(x => +x.d.slice(5, 7) === i + 7), 'total') }));
  return { n: invoices.length, sales: sum(a, 'total'), month: months[5].v, gst: sum(a, 'gst'), months };
}
