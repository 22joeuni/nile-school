/* App shell, routing, landing page */
(function(){
'use strict';

const { icon, esc, api, toast, ROLE_META, hydrate } = window.UI;

const NAV = {
  parent: [
    { sec: 'overview', label: 'نظرة عامة', icon: 'home' },
    { sec: 'grades', label: 'الدرجات', icon: 'chart' },
    { sec: 'attendance', label: 'الحضور', icon: 'calendar' },
    { sec: 'homework', label: 'الواجبات', icon: 'clipboard' },
    { sec: 'reports', label: 'تقارير المدرسين', icon: 'file' },
    { sec: 'fees', label: 'المصروفات', icon: 'wallet' },
    { sec: 'messages', label: 'الرسائل', icon: 'message' },
  ],
  student: [
    { sec: 'overview', label: 'الرئيسية', icon: 'home' },
    { sec: 'timetable', label: 'الجدول', icon: 'calendar' },
    { sec: 'homework', label: 'الواجبات', icon: 'clipboard' },
    { sec: 'exams', label: 'الامتحانات', icon: 'file' },
    { sec: 'grades', label: 'الدرجات', icon: 'chart' },
    { sec: 'attendance', label: 'الحضور', icon: 'check' },
  ],
  teacher: [
    { sec: 'overview', label: 'الرئيسية', icon: 'home' },
    { sec: 'classes', label: 'فصولي', icon: 'users' },
    { sec: 'homework', label: 'الواجبات', icon: 'clipboard' },
    { sec: 'exams', label: 'الامتحانات', icon: 'file' },
    { sec: 'grades', label: 'الدرجات', icon: 'chart' },
    { sec: 'reports', label: 'التقارير', icon: 'edit' },
    { sec: 'attendance', label: 'التحضير', icon: 'check' },
    { sec: 'messages', label: 'الرسائل', icon: 'message' },
  ],
  admin: [
    { sec: 'overview', label: 'الرئيسية', icon: 'home' },
    { sec: 'users', label: 'المستخدمون', icon: 'users' },
    { sec: 'classes', label: 'الفصول والمواد', icon: 'school' },
    { sec: 'timetable', label: 'الجداول', icon: 'calendar' },
    { sec: 'exams', label: 'الامتحانات', icon: 'file' },
    { sec: 'fees', label: 'المصروفات', icon: 'wallet' },
    { sec: 'audit', label: 'سجل الدخول', icon: 'shield' },
  ],
};

const state = { boot: null, user: null, profile: null };

/* ---------------- landing ---------------- */
const ROLE_CARDS = [
  {
    role: 'parent', title: 'ولي الأمر', icon: 'users',
    desc: 'متابعة الأبناء من مكان واحد: الدرجات، الحضور، الواجبات، وتقارير المدرسين.',
    points: ['درجات كل مادة وحضور شهري', 'الواجبات والتقارير السلوكية', 'التواصل مع المدرسين والمصروفات'],
  },
  {
    role: 'student', title: 'الطالب', icon: 'cap',
    desc: 'يومك الدراسي كامل: الجدول، الواجبات، والامتحانات الإلكترونية بالتصحيح الفوري.',
    points: ['جدول اليوم والواجبات المطلوبة', 'امتحانات بمؤقت ونتيجة فورية', 'درجاتك وحضورك لحظة بلحظة'],
  },
  {
    role: 'teacher', title: 'المدرس', icon: 'book',
    desc: 'إدارة فصلك: واجبات ومواعيد، تصحيح، بناء امتحانات، وتقارير لأولياء الأمور.',
    points: ['رفع الواجبات وتصحيح التسليمات', 'بناء امتحان وتحديد موعده', 'إدخال الدرجات والتحضير'],
  },
  {
    role: 'admin', title: 'المدير', icon: 'shield',
    desc: 'إدارة المدرسة بالكامل: الحسابات، الجداول، الامتحانات، المصروفات، وإحصائيات شاملة.',
    points: ['تعديل أي بيانات في المدرسة', 'إحصائيات المدرسة والمصروفات', 'سجل دخول أولياء الأمور'],
  },
];

function renderLanding(root) {
  const meta = ROLE_META;
  root.innerHTML = `
  <div class="landing">
    <div class="landing-inner">
      <div class="landing-top">
        <div class="brand">
          <div class="brand-mark">${icon('school')}</div>
          <div class="brand-text">
            <strong>مدرسة النيل الدولية</strong>
            <span>NILE INTERNATIONAL SCHOOL · الغردقة</span>
          </div>
        </div>
        <div class="pill"><span class="dot"></span> نظام إدارة المدرسة · ${esc(state.boot.term || '')}</div>
      </div>

      <div class="hero anim">
        <div class="hero-copy">
          <span class="eyebrow">${icon('sparkle')} منصة واحدة لكل أطراف العملية التعليمية</span>
          <h1>مدرستك كلها في <em>مكان واحد</em>.<br/>لكل دور شاشته ولوحته.</h1>
          <p>منصة متكاملة تجمع ولي الأمر والطالب والمدرس والمدير على نفس البيانات الحقيقية: الدرجات، الحضور، الواجبات، الامتحانات الإلكترونية، المصروفات، والتقارير. جرّب أي دور بضغطة واحدة.</p>
          <div class="stat-strip">
            <div><strong class="num">${state.boot.counts.students}</strong><span>طالب مسجّل</span></div>
            <div><strong class="num">${state.boot.counts.teachers}</strong><span>مدرس</span></div>
            <div><strong class="num">${state.boot.counts.classes}</strong><span>فصل دراسي</span></div>
            <div><strong class="num">${state.boot.counts.parents}</strong><span>حساب ولي أمر</span></div>
          </div>
        </div>
        <div class="hero-visual">
          <div class="shot shot-main">
            <div class="shot-bar"><i></i><i></i><i></i><span>لوحة ولي الأمر</span></div>
            <img src="hero-parent.jpg" alt="لوحة ولي الأمر" />
          </div>
          <div class="shot shot-side">
            <div class="shot-bar"><i></i><i></i><i></i><span>لوحة الطالب</span></div>
            <img src="hero-student.jpg" alt="لوحة الطالب" loading="lazy" />
          </div>
        </div>
      </div>

      <div class="roles">
        ${ROLE_CARDS.map((c, i) => {
          const m = meta[c.role];
          return `<div class="role-card anim" style="--i:${i + 2};--tone:${m.color};--tone-soft:${m.soft}">
            <div class="role-ico">${icon(c.icon)}</div>
            <h3>${c.title}</h3>
            <p>${c.desc}</p>
            <ul>${c.points.map((p) => `<li>${p}</li>`).join('')}</ul>
            <button class="btn" style="background:${m.color};box-shadow:0 6px 16px ${m.color}44" data-login="${c.role}">${icon('arrow')} دخول تجريبي</button>
          </div>`;
        }).join('')}
      </div>

      <div class="landing-foot anim" style="--i:7">
        <span>${icon('lock')} بيانات تجريبية واقعية · كل التغييرات بتتحفظ على السيرفر</span>
        <span class="sep"></span>
        <span>اضغط على أي دور وابدأ فورًا من غير كلمة سر</span>
        <span class="sep"></span>
        <button class="btn ghost sm" id="reset-demo">${icon('refresh')} إعادة ضبط البيانات التجريبية</button>
      </div>
    </div>
  </div>`;

  root.querySelectorAll('[data-login]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      const r = await api('/api/demo-login', { method: 'POST', body: { role: b.dataset.login } });
      state.user = r.user;
      go(r.redirect);
    } catch (e) { toast(e.message, 'err'); b.disabled = false; }
  }));
  const reset = root.querySelector('#reset-demo');
  if (reset) reset.addEventListener('click', async () => {
    if (!confirm('هيتم رجوع كل البيانات للحالة الأصلية. متأكد؟')) return;
    await api('/api/demo-reset', { method: 'POST' });
    toast('تمت إعادة ضبط البيانات التجريبية', 'ok');
    location.reload();
  });
  hydrate(root);
}

/* ---------------- shell ---------------- */
function roleLabel(role) { return (ROLE_META[role] || {}).label || role; }

function renderShell() {
  const user = state.user;
  const role = user.role;
  const nav = NAV[role] || [];
  const m = ROLE_META[role];
  const app = document.createElement('div');
  app.className = 'app';
  app.innerHTML = `
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">${icon('school')}</div>
        <div class="brand-text"><strong>مدرسة النيل الدولية</strong><span>لوحة ${roleLabel(role)}</span></div>
      </div>
      <nav class="nav" id="nav">
        <div class="nav-label">القائمة الرئيسية</div>
        ${nav.map((item) => `<a href="/app/${role}/${item.sec}" data-sec="${item.sec}">${icon(item.icon)}<span>${item.label}</span></a>`).join('')}
      </nav>
      <div class="side-foot">
        <a class="side-user" href="/app/${role}" style="cursor:default">
          ${window.UI.avatar(user.name, user.hue || 210)}
          <div class="meta"><strong>${esc(user.name)}</strong><span>${esc(roleLabel(role))}${user.className ? ' · ' + esc(user.className.replace('الصف ', '')) : ''}</span></div>
        </a>
        <button class="btn ghost sm block mt10" id="logout">${icon('logout')} خروج</button>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <div class="titles"><h1 id="page-title">—</h1><div class="sub" id="page-sub">${esc(state.boot.school.name)} · ${esc(state.boot.term)}</div></div>
        <div class="spacer"></div>
        <div class="actions">
          <div class="role-switch" id="role-switch">
            <button class="role-switch-btn" id="rs-btn">
              <span style="width:26px;height:26px;border-radius:9px;display:grid;place-items:center;background:${m.soft};color:${m.color}">${icon(m.icon)}</span>
              <span style="display:flex;align-items:center;gap:6px">${roleLabel(role)}<span style="color:#9aa7bc">${icon('arrow')}</span></span>
            </button>
          </div>
          <button class="icon-btn" id="bell" title="الإشعارات">${icon('bell')}</button>
        </div>
      </header>
      <div class="view" id="view"></div>
    </div>`;
  return app;
}

function mountShell() {
  const app = renderShell();
  document.body.innerHTML = '';
  document.body.appendChild(app);

  document.querySelector('#logout').addEventListener('click', async () => {
    await api('/api/logout', { method: 'POST' });
    state.user = null; state.profile = null;
    go('/');
  });

  const rs = document.querySelector('#rs-btn');
  rs.addEventListener('click', (e) => {
    e.stopPropagation();
    if (document.querySelector('.menu')) { document.querySelector('.menu').remove(); return; }
    const menu = document.createElement('div');
    menu.className = 'menu';
    menu.innerHTML = ['parent', 'student', 'teacher', 'admin'].map((r) => {
      const mm = ROLE_META[r];
      return `<button data-role="${r}"><span class="mi" style="background:${mm.soft};color:${mm.color}">${icon(mm.icon)}</span>
        <span style="flex:1"><strong style="display:block;font-size:13px">${mm.label}</strong><span class="mi-note">دخول تجريبي فوري</span></span>
        ${r === state.user.role ? '<span class="badge info">الحالي</span>' : ''}</button>`;
    }).join('') + '<hr/><button data-role="__home"><span class="mi" style="background:#f1f4fa;color:#3d4c63">' + icon('home') + '</span><span style="flex:1;font-weight:700">الصفحة الرئيسية</span></button>';
    document.querySelector('.role-switch').appendChild(menu);
    menu.querySelectorAll('[data-role]').forEach((b) => b.addEventListener('click', async () => {
      menu.remove();
      const r = b.dataset.role;
      if (r === '__home') return go('/');
      const res = await api('/api/demo-login', { method: 'POST', body: { role: r } });
      state.user = res.user;
      go(res.redirect);
      toast(`اتحوّلت لواجهة ${ROLE_META[r].label}`, 'ok');
    }));
    setTimeout(() => document.addEventListener('click', () => menu.remove(), { once: true }), 0);
  });

  document.querySelector('#bell').addEventListener('click', async () => {
    const list = await api('/api/messages').catch(() => ({ threads: [] }));
    const items = list.threads.slice(0, 5);
    window.UI.modal({
      title: 'الإشعارات والرسائل',
      body: items.length ? `<div class="list">${items.map((t) => `<div class="list-item">
          <div class="li-ico" style="background:var(--primary-soft);color:var(--primary)">${icon('message')}</div>
          <div class="grow"><strong>${esc(t.name)}</strong><span class="small muted">${esc(t.last.body.slice(0, 70))}</span></div>
          <span class="small muted">${window.UI.relTime(t.last.at)}</span></div>`).join('')}</div>`
        : `<div class="empty"><div class="e-ico">${icon('bell')}</div>مفيش إشعارات جديدة</div>`,
    });
  });
}

/* ---------------- router ---------------- */
const HASH_ROUTER = !!window.__STATIC_ROUTER;

function go(path, replace = false) {
  if (HASH_ROUTER) {
    const url = '#' + path;
    if (replace) location.replace(url); else location.hash = url;
  } else if (replace) history.replaceState({}, '', path); else history.pushState({}, '', path);
  route();
}

async function route() {
  const path = HASH_ROUTER ? (location.hash.slice(1) || '/') : location.pathname;
  const parts = path.split('/').filter(Boolean);

  if (parts[0] !== 'app' || !state.user) {
    if (!state.boot) return;
    renderLanding(document.body);
    return;
  }

  const role = parts[1];
  const section = parts[2] || 'overview';
  const sub = parts[3] || null;
  const tail = parts[4] || null;

  if (role !== state.user.role) {
    // الدور اللي في الرابط مختلف عن الجلسة → ادخل الدور ده مباشرة
    const r = await api('/api/demo-login', { method: 'POST', body: { role } }).catch(() => null);
    if (r) { state.user = r.user; return go(`/app/${role}/${section}`); }
  }

  if (!document.querySelector('.app')) mountShell();
  const view = document.querySelector('#view');
  const nav = NAV[role] || [];
  const item = nav.find((x) => x.sec === section) || nav[0];

  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.sec === item.sec));
  document.querySelector('#page-title').textContent = item.label;
  const titles = {
    parent: { overview: 'لوحة ولي الأمر', grades: 'درجات الأبناء', attendance: 'الحضور والغياب', homework: 'الواجبات والمتابعة', reports: 'تقارير المدرسين', fees: 'المصروفات والأقساط', messages: 'الرسائل مع المدرسين' },
    student: { overview: 'يومك الدراسي', timetable: 'جدول الحصص', homework: 'واجباتك', exams: 'الامتحانات الإلكترونية', grades: 'درجاتك', attendance: 'حضورك' },
    teacher: { overview: 'لوحة المدرس', classes: 'فصولي وطلابي', homework: 'الواجبات والتصحيح', exams: 'الامتحانات', grades: 'إدخال الدرجات', reports: 'تقارير أولياء الأمور', attendance: 'تحضير الحصص', messages: 'الرسائل مع أولياء الأمور' },
    admin: { overview: 'لوحة المدير', users: 'إدارة المستخدمين', classes: 'الفصول والمواد', timetable: 'جداول الحصص', exams: 'إدارة الامتحانات', fees: 'المصروفات', audit: 'سجل الدخول والنشاط' },
  };
  document.querySelector('#page-title').textContent =
    section === 'exam' ? (tail === 'result' ? 'نتيجة الامتحان' : 'امتحان إلكتروني')
    : section === 'class' ? 'فصل دراسي'
    : section === 'homework' && sub ? 'تصحيح الواجب'
    : item.label;

  const Views = window.Views && window.Views[role];
  let viewName = section;
  if (section === 'exam' && tail === 'result') viewName = 'examResult';
  else if (section === 'homework' && sub) viewName = 'homeworkDetail';
  else if (section === 'class' && sub) viewName = 'classDetail';
  const fn = Views && (Views[viewName] || Views.overview);
  if (!fn) { view.innerHTML = `<div class="empty">الصفحة مش موجودة</div>`; return; }

  if (window.__cleanup) { try { window.__cleanup(); } catch (e) {} window.__cleanup = null; }
  view.innerHTML = `<div class="stack">${window.UI.skeletonCards(4)}</div>`;
  try {
    const out = await fn({ role, section, sub, user: state.user, boot: state.boot });
    view.innerHTML = out.html;
    hydrate(view);
    if (out.mount) await out.mount(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="card"><div class="empty"><div class="e-ico">${icon('alert')}</div>${esc(e.message)}</div></div>`;
  }
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/"]');
  if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});
window.addEventListener(HASH_ROUTER ? 'hashchange' : 'popstate', route);
window.__route = route;
window.__go = go;

async function boot() {
  try {
    const b = await api('/api/bootstrap');
    state.boot = b;
    state.user = b.me;
    state.profile = b.profile;
  } catch (e) {
    document.body.innerHTML = `<div class="empty" style="padding-top:80px">تعذّر تحميل المنصة: ${esc(e.message)}</div>`;
    return;
  }
  route();
}

boot();
})();
