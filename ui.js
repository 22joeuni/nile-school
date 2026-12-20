'use strict';
/* UI helpers: icons, formatting, charts, toasts, modals, api client */

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M17 12h.01"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>',
  chart: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  school: '<path d="M3 21h18"/><path d="M5 21V9l7-4 7 4v12"/><path d="M9 21v-6h6v6"/><path d="M10 11h4"/>',
  sigma: '<path d="M18 4H6l6 8-6 8h12"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6L4.5 18a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9V3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18z"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  moon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"/>',
  flag: '<path d="M4 22V4c4-2 8 2 12 0v10c-4 2-8-2-12 0"/>',
  map: '<path d="m9 3-6 3v15l6-3 6 3 6-3V3l-6 3-6-3z"/><path d="M9 3v15M15 6v15"/>',
  arrow: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  edit: '<path d="M11 4H4v16h16v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="m6 3 15 9-15 9V3z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 9 5-5 5 5"/><path d="M12 4v12"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7z"/>',
  money: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  sparkle: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 17l.9 2.1L22 20l-2.1.9L19 23l-.9-2.1L16 20l2.1-.9L19 17z"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z"/>',
  bus: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M3 10h18M7 16v3M17 16v3"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
};

function icon(name, cls = '') {
  const p = ICONS[name] || ICONS.sparkle;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (v, d = 0) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const nb = (v, d = 0) => `<span class="num">${n(v, d)}</span>`;
const pct = (v) => `<span class="num">${Number(v || 0).toFixed(v % 1 === 0 ? 0 : 1)}%</span>`;

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function fmtDate(iso, withDay = false) {
  if (!iso) return '—';
  const d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso);
  if (isNaN(d)) return '—';
  const base = `${n(d.getDate())} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return withDay ? `${AR_DAYS[d.getDay()]} ${base}` : base;
}
function fmtTime(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '—';
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const am = h < 12;
  h = h % 12 || 12;
  return `${h}:${m} ${am ? 'ص' : 'م'}`;
}
function fmtDateTime(iso) { return `${fmtDate(iso)} · ${fmtTime(iso)}`; }
function relTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `منذ ${hrs} ساعة`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return fmtDate(iso);
}
function dueLabel(daysLeft) {
  if (daysLeft < 0) return `متأخر ${Math.abs(daysLeft)} يوم`;
  if (daysLeft === 0) return 'التسليم النهاردة';
  if (daysLeft === 1) return 'بكرة';
  return `فاضل ${daysLeft} يوم`;
}

const ROLE_META = {
  parent: { label: 'ولي الأمر', icon: 'users', color: '#1f5ae0', soft: '#eaf0ff' },
  student: { label: 'الطالب', icon: 'cap', color: '#0fb6a4', soft: '#e3faf6' },
  teacher: { label: 'المدرس', icon: 'book', color: '#7b4be0', soft: '#f1ecff' },
  admin: { label: 'المدير', icon: 'shield', color: '#f5a524', soft: '#fff5e2' },
};

/* ---------- api ---------- */
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'content-type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'حصل خطأ، جرّب تاني');
  return data;
}

/* ---------- toast ---------- */
function toast(msg, kind = '') {
  let host = document.querySelector('.toasts');
  if (!host) { host = document.createElement('div'); host.className = 'toasts'; document.body.appendChild(host); }
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `${icon(kind === 'err' ? 'alert' : kind === 'ok' ? 'check' : 'sparkle')}<span>${esc(msg)}</span>`;
  host.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s, transform .3s'; el.style.opacity = '0'; el.style.transform = 'translateY(10px)'; setTimeout(() => el.remove(), 320); }, 3200);
}

/* ---------- modal ---------- */
function modal({ title, body, wide = false, onMount, footer = '' }) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head">
        <h3>${esc(title)}</h3>
        <button class="icon-btn" data-close>${icon('x')}</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot mt16 row" style="justify-content:flex-end">${footer}</div>` : ''}
    </div>`;
  document.body.appendChild(back);
  const close = () => { back.style.opacity = '0'; setTimeout(() => back.remove(), 180); };
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function onKey(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } });
  if (onMount) onMount(back.querySelector('.modal'), close);
  return close;
}

/* ---------- charts ---------- */
function donut(value, { size = 132, stroke = 12, color = '#1f5ae0', track = '#eef1f8', label = '', sub = '' } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(100, Math.max(0, value)) / 100);
  return `<div class="donut-wrap" style="width:${size}px;height:${size}px;position:relative">
    <svg width="${size}" height="${size}" style="transform:rotate(-90deg)">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c}"
        style="animation:drawDonut 1.1s cubic-bezier(.22,.61,.36,1) forwards;--target:${off}"
        data-target="${off}"/>
    </svg>
    <div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center">
      <div><div class="stat-big" style="font-size:${size > 120 ? 26 : 19}px">${label}</div>
      ${sub ? `<div class="small muted" style="font-size:10.5px">${esc(sub)}</div>` : ''}</div>
    </div>
  </div>`;
}

function barRow(label, value, color = '#1f5ae0', max = 100, delay = 0) {
  const w = Math.max(2, Math.min(100, (value / max) * 100));
  return `<div style="display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center">
    <div class="small" style="font-weight:600">${esc(label)}</div>
    <div class="small num" style="font-weight:800;color:${color}">${pct(value)}</div>
    <div class="bar" style="grid-column:1/-1;--c:${color}"><i style="width:${w}%;background:${color};--d:${delay}ms"></i></div>
  </div>`;
}

function countUp(el) {
  const target = Number(el.dataset.count || 0);
  const dec = Number(el.dataset.dec || 0);
  const dur = 900;
  const t0 = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = (target * eased).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function hydrate(root = document) {
  root.querySelectorAll('[data-count]').forEach(countUp);
  root.querySelectorAll('svg circle[data-target]').forEach((c) => {
    requestAnimationFrame(() => { c.style.strokeDashoffset = c.dataset.target; });
  });
}

function skeletonCards(k = 4) {
  return `<div class="grid g4">${Array.from({ length: k }).map(() => `
    <div class="card"><div class="skel" style="width:42px;height:42px;border-radius:13px"></div>
    <div class="skel mt16" style="height:26px;width:60%"></div>
    <div class="skel mt10" style="height:12px;width:80%"></div></div>`).join('')}</div>`;
}

function avatar(name, hue = 210, size = 38) {
  // "أمنية العشري" should read أع, not أا: drop the definite article on the family name
  const initials = String(name || '؟').replace(/^(أ\.|د\.|م\.)\s*/, '').split(' ').filter(Boolean).slice(0, 2)
    .map((w, i) => (i ? w.replace(/^ال/, '') : w)[0] || '').join('');
  return `<div class="avatar" style="--h:${hue};width:${size}px;height:${size}px;font-size:${Math.round(size / 2.9)}px">${esc(initials)}</div>`;
}

function statusBadge(status) {
  const map = {
    present: ['حاضر', 'ok'], late: ['متأخر', 'warn'], absent: ['غايب', 'bad'],
    submitted: ['تم التسليم', 'info'], graded: ['مصحح', 'ok'], pending: ['لسه', 'warn'],
    overdue: ['متأخر', 'bad'], missing: ['لم يسلّم', 'bad'], notyet: ['لم يسلّم', ''],
    open: ['متاح الآن', 'ok'], upcoming: ['قادم', 'info'], closed: ['انتهى', ''],
    draft: ['مسودة', 'warn'], done: ['تم', 'ok'], unpaid: ['غير مدفوع', 'bad'], paid: ['مدفوع', 'ok'],
  };
  const [label, kind] = map[status] || [status || '—', ''];
  return `<span class="badge ${kind}">${esc(label)}</span>`;
}

window.UI = { icon, esc, n, nb, pct, fmtDate, fmtTime, fmtDateTime, relTime, dueLabel, api, toast, modal, donut, barRow, hydrate, skeletonCards, avatar, statusBadge, ROLE_META, AR_DAYS, AR_MONTHS };
