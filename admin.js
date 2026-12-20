'use strict';
/* المدير */
(function () {
  const U = window.UI;
  const { icon, esc, n, pct, api, fmtDate, fmtDateTime, fmtTime, relTime, avatar, donut, barRow, statusBadge, toast } = U;

  async function load(ctx) { return api('/api/admin/stats'); }

  /* ---------------- overview ---------------- */
  async function overview(ctx) {
    const d = await load(ctx);
    const s = d.stats;
    const html = `<div class="stack">
      <div class="row between anim">
        <div><h2 style="font-size:23px">إحصائيات المدرسة</h2>
          <div class="small muted">${esc(ctx.boot.school.name)} · ${esc(ctx.boot.term)}</div></div>
        <div class="row">
          <a class="btn ghost" href="/app/admin/users">${icon('users')} المستخدمون</a>
          <a class="btn" href="/app/admin/timetable">${icon('calendar')} الجداول</a>
        </div>
      </div>

      <div class="grid g4">
        <div class="card kpi anim hover" style="--i:1;--tone:#1f5ae0;--tone-soft:#eaf0ff"><div class="ico">${icon('cap')}</div>
          <div class="val num" data-count="${s.students}">0</div><div class="lbl">طالب في ${n(s.classes)} فصول</div></div>
        <div class="card kpi anim hover" style="--i:2;--tone:#7b4be0;--tone-soft:#f1ecff"><div class="ico">${icon('book')}</div>
          <div class="val num" data-count="${s.teachers}">0</div><div class="lbl">مدرس · ${n(s.subjects)} مواد</div></div>
        <div class="card kpi anim hover" style="--i:3;--tone:#0fb6a4;--tone-soft:#e3faf6"><div class="ico">${icon('check')}</div>
          <div class="val num"><span data-count="${s.attendanceRate}" data-dec="1">0</span>%</div><div class="lbl">حضور المدرسة العام</div></div>
        <div class="card kpi anim hover" style="--i:4;--tone:#f5a524;--tone-soft:#fff5e2"><div class="ico">${icon('chart')}</div>
          <div class="val num"><span data-count="${s.avgPct}" data-dec="1">0</span>%</div><div class="lbl">متوسط درجات المدرسة</div></div>
      </div>

      <div class="grid g2-1">
        <div class="card anim" style="--i:5">
          <div class="card-head"><div><h3>متوسط الدرجات لكل مادة</h3><div class="sub">على مستوى المدرسة كلها</div></div></div>
          <div class="grid g2" style="gap:14px">
            ${s.bySubject.map((x, i) => barRow(x.name, x.pct, x.color, 100, i * 60)).join('')}
          </div>
        </div>
        <div class="card anim center" style="--i:6">
          <div class="card-head"><div><h3>تحصيل المصروفات</h3><div class="sub">${n(d.fees.defaulters)} طالب عليهم متأخرات</div></div></div>
          <div style="display:flex;justify-content:center">${donut(d.fees.collectionPct, { size: 150, stroke: 13, color: '#0fb6a4', label: `<span class="num">${pct(d.fees.collectionPct)}</span>`, sub: 'محصّل' })}</div>
          <div class="mt16">
            <div class="kv"><span>إجمالي المصروفات</span><strong class="num">${n(d.fees.total)} جنيه</strong></div>
            <div class="kv"><span>المحصّل</span><strong class="num" style="color:#0c8a6b">${n(d.fees.paid)} جنيه</strong></div>
            <div class="kv"><span>المتبقي</span><strong class="num" style="color:var(--danger)">${n(d.fees.remaining)} جنيه</strong></div>
          </div>
        </div>
      </div>

      <div class="grid g2-1">
        <div class="card anim" style="--i:7">
          <div class="card-head"><div><h3>الفصول</h3><div class="sub">عدد الطلاب ومتوسط كل فصل</div></div>
            <a class="btn ghost sm" href="/app/admin/classes">إدارة</a></div>
          <div class="stack" style="gap:12px">
            ${s.byClass.map((c) => `<div>
              <div class="row between"><strong style="font-size:13px">${esc(c.name)}</strong>
                <span class="row" style="gap:6px"><span class="badge">${n(c.students)} طالب</span><span class="badge info">متوسط ${pct(c.avgPct)}</span><span class="badge ok">حضور ${pct(c.attendanceRate)}</span></span></div>
              <div class="bar mt6"><i style="width:${c.avgPct}%;background:${c.avgPct >= 80 ? '#0fb6a4' : c.avgPct >= 65 ? '#1f5ae0' : '#f5a524'}"></i></div>
            </div>`).join('')}
          </div>
        </div>
        <div class="card anim" style="--i:8">
          <div class="card-head"><div><h3>دخول أولياء الأمور</h3><div class="sub">${n(d.signIns.total)} تسجيل دخول · ${n(d.signIns.parentsActive)} ولي أمر نشط</div></div>
            <a class="btn ghost sm" href="/app/admin/audit">السجل الكامل</a></div>
          <div class="stack" style="gap:0">
            ${d.signIns.byParent.slice(0, 6).map((p) => `<div class="list-item">
              ${avatar(p.name, 150, 32)}
              <div class="grow"><strong>${esc(p.name)}</strong><span class="small muted">${esc((p.children || []).join('، '))}</span></div>
              <div style="text-align:left"><strong class="num">${n(p.count)}</strong><div class="small muted">${p.lastAt ? relTime(p.lastAt) : '—'}</div></div>
            </div>`).join('')}
          </div>
        </div>
      </div>

      <div class="card anim" style="--i:9">
        <div class="card-head"><div><h3>آخر النشاط</h3><div class="sub">أحدث الأحداث على المنصة</div></div></div>
        <div class="grid g2" style="gap:0 22px">
          ${d.audit.slice(0, 8).map((a) => `<div class="list-item">
            <div class="li-ico" style="background:${a.role === 'admin' ? '#fff5e2' : a.action === 'login' ? '#eaf0ff' : '#f1f4fa'};color:${a.role === 'admin' ? '#a86a00' : '#1f5ae0'}">${icon(a.action === 'login' ? 'lock' : 'edit')}</div>
            <div class="grow"><strong>${esc(a.detail)}</strong><span class="small muted">${esc(a.userName || '')}</span></div>
            <span class="small muted">${relTime(a.at)}</span>
          </div>`).join('')}
        </div>
      </div>
    </div>`;
    return { html };
  }

  /* ---------------- users ---------------- */
  async function users(ctx) {
    const d = await api('/api/admin/users');
    const roles = [['all', 'الكل'], ['student', 'طلاب'], ['teacher', 'مدرسين'], ['parent', 'أولياء أمور'], ['admin', 'إدارة']];
    let filter = 'all';
    const row = (u) => `<tr data-role="${u.role}" data-name="${esc(u.name)}">
      <td><div class="row" style="gap:9px">${avatar(u.name, u.hue, 30)}<div><strong>${esc(u.name)}</strong>
        <div class="small muted">${u.role === 'student' ? esc(u.className || '') : u.role === 'teacher' ? esc(u.subject || '') : u.role === 'parent' ? esc((u.children || []).join('، ')) : 'إدارة المدرسة'}</div></div></div></td>
      <td><span class="badge ${u.role === 'student' ? 'info' : u.role === 'teacher' ? 'violet' : u.role === 'admin' ? 'warn' : ''}">${u.role === 'student' ? 'طالب' : u.role === 'teacher' ? 'مدرس' : u.role === 'admin' ? 'مدير' : 'ولي أمر'}</span></td>
      <td class="small"><span class="num" dir="ltr">${esc(u.phone || u.code || '—')}</span></td>
      <td>${u.active ? '<span class="badge ok">نشط</span>' : '<span class="badge bad">موقوف</span>'}</td>
      <td><button class="btn sm ghost" data-toggle-user="${u.id}" data-active="${u.active ? '0' : '1'}">${u.active ? 'إيقاف' : 'تنشيط'}</button></td>
    </tr>`;

    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">إدارة المستخدمين</h2>
          <div class="small muted">${n(d.users.length)} حساب في المدرسة</div></div>
          <button class="btn" id="add-user">${icon('plus')} مستخدم جديد</button></div>
        <div class="row anim" style="--i:1">
          ${roles.map(([k, l]) => `<button class="chip ${k === 'all' ? 'active' : ''}" data-filter="${k}">${l}</button>`).join('')}
          <input class="input" id="user-search" placeholder="بحث بالاسم..." style="width:240px;margin-inline-start:auto" />
        </div>
        <div class="card pad-0 anim" style="--i:2">
          <div class="tbl-wrap" style="max-height:640px">
            <table class="tbl"><thead><tr><th>الاسم</th><th>الدور</th><th>بيانات</th><th>الحالة</th><th></th></tr></thead>
            <tbody id="user-rows">${d.users.map(row).join('')}</tbody></table>
          </div>
        </div>
      </div>`,
      mount(root) {
        const rows = () => root.querySelectorAll('#user-rows tr');
        const apply = () => {
          const q = root.querySelector('#user-search').value.trim();
          rows().forEach((tr) => {
            const okRole = filter === 'all' || tr.dataset.role === filter;
            const okQ = !q || tr.dataset.name.includes(q);
            tr.style.display = okRole && okQ ? '' : 'none';
          });
        };
        root.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
          filter = b.dataset.filter;
          root.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('active', x === b));
          apply();
        }));
        root.querySelector('#user-search').addEventListener('input', apply);
        root.querySelectorAll('[data-toggle-user]').forEach((b) => b.addEventListener('click', async () => {
          try {
            await api(`/api/admin/users/${b.dataset.toggleUser}`, { method: 'PATCH', body: { active: b.dataset.active === '1' } });
            toast('تم تحديث حالة الحساب', 'ok'); window.__route();
          } catch (e) { toast(e.message, 'err'); }
        }));
        root.querySelector('#add-user').addEventListener('click', () => addUserModal(ctx, d));
      },
    };
  }

  function addUserModal(ctx, d) {
    window.UI.modal({
      title: 'مستخدم جديد',
      body: `<div class="stack" style="gap:12px">
        <div class="form-grid">
          <div class="field"><label>الدور</label><select class="input" id="u-role">
            <option value="student">طالب</option><option value="teacher">مدرس</option><option value="parent">ولي أمر</option><option value="admin">إداري</option>
          </select></div>
          <div class="field"><label>الاسم بالكامل</label><input class="input" id="u-name" placeholder="مثال: أحمد محمود سعيد" /></div>
          <div class="field"><label>رقم الموبايل</label><input class="input" id="u-phone" placeholder="01xxxxxxxxx" /></div>
          <div class="field"><label>البريد الإلكتروني</label><input class="input" id="u-email" placeholder="name@school.edu.eg" /></div>
          <div class="field" id="f-class"><label>الفصل</label><select class="input" id="u-class">${d.classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
          <div class="field" id="f-subject" style="display:none"><label>المادة</label><select class="input" id="u-subject">${d.subjects.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
        </div>
      </div>`,
      footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="u-save">${icon('check')} إضافة الحساب</button>`,
      onMount(m, close) {
        const roleSel = m.querySelector('#u-role');
        const sync = () => {
          m.querySelector('#f-class').style.display = roleSel.value === 'student' ? '' : 'none';
          m.querySelector('#f-subject').style.display = roleSel.value === 'teacher' ? '' : 'none';
        };
        roleSel.addEventListener('change', sync); sync();
        m.querySelector('#u-save').addEventListener('click', async () => {
          const body = {
            role: roleSel.value, name: m.querySelector('#u-name').value.trim(),
            phone: m.querySelector('#u-phone').value.trim(), email: m.querySelector('#u-email').value.trim(),
            classId: m.querySelector('#u-class').value, subjectId: m.querySelector('#u-subject').value,
          };
          try {
            await api('/api/admin/users', { method: 'POST', body });
            toast('تم إضافة الحساب', 'ok'); close(); window.__route();
          } catch (e) { toast(e.message, 'err'); }
        });
      },
    });
  }

  /* ---------------- classes + subjects ---------------- */
  async function classes(ctx) {
    const d = await api('/api/admin/classes');
    const sub = await api('/api/admin/subjects');
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">الفصول والمواد</h2>
          <div class="small muted">${n(d.classes.length)} فصول · ${n(sub.subjects.length)} مواد</div></div>
          <button class="btn" id="add-class">${icon('plus')} فصل جديد</button></div>
        <div class="grid g3">
          ${d.classes.map((c, i) => `<div class="card hover anim" style="--i:${i + 1}">
            <div class="row between"><h3 style="font-size:15.5px">${esc(c.name)}</h3><span class="badge info">${n(c.stats.students)} طالب</span></div>
            <div class="small muted">${esc(c.room)} · المشرف ${esc(c.supervisor)}</div>
            <div class="grid g2 mt10" style="gap:8px">
              <div><div class="small muted">المتوسط</div><strong class="num">${pct(c.stats.avgPct)}</strong></div>
              <div><div class="small muted">الحضور</div><strong class="num">${pct(c.stats.attendanceRate)}</strong></div>
            </div>
            <button class="btn sm ghost mt10" data-edit-class="${c.id}">${icon('edit')} تعديل الفصل</button>
          </div>`).join('')}
        </div>
        <div class="card pad-0 anim" style="--i:8">
          <div class="card-head" style="padding:18px 18px 0"><div><h3>المواد ومدرسيها</h3><div class="sub">اضغط على المادة لتغيير مدرسها</div></div></div>
          <div class="tbl-wrap" style="max-height:420px;padding:0 8px 8px">
            <table class="tbl"><thead><tr><th>المادة</th><th>المدرس</th><th></th></tr></thead>
            <tbody>${sub.subjects.map((s) => `<tr>
              <td><div class="row" style="gap:9px"><span class="subject-dot" style="background:${s.color};width:10px;height:10px"></span><strong>${esc(s.name)}</strong></div></td>
              <td class="small">${esc(s.teacher)}</td>
              <td><button class="btn sm ghost" data-edit-sub="${s.id}">${icon('edit')} تغيير</button></td>
            </tr>`).join('')}</tbody></table>
          </div>
        </div>
      </div>`,
      mount(root) {
        root.querySelector('#add-class').addEventListener('click', () => {
          window.UI.modal({
            title: 'فصل جديد',
            body: `<div class="form-grid">
              <div class="field full"><label>اسم الفصل</label><input class="input" id="c-name" placeholder="مثال: الصف الأول الإعدادي – ج" /></div>
              <div class="field"><label>الصف</label><input class="input num" id="c-grade" type="number" value="1" min="1" max="3" /></div>
              <div class="field"><label>الفصل/الشعبة</label><input class="input" id="c-sec" value="أ" /></div>
              <div class="field full"><label>القاعة</label><input class="input" id="c-room" placeholder="دور أول – ١٠٣" /></div>
            </div>`,
            footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="c-save">إضافة</button>`,
            onMount(m, close) {
              m.querySelector('#c-save').addEventListener('click', async () => {
                try {
                  await api('/api/admin/classes', { method: 'POST', body: {
                    name: m.querySelector('#c-name').value.trim(), grade: Number(m.querySelector('#c-grade').value),
                    section: m.querySelector('#c-sec').value, room: m.querySelector('#c-room').value.trim(),
                  } });
                  toast('تم إضافة الفصل', 'ok'); close(); window.__route();
                } catch (e) { toast(e.message, 'err'); }
              });
            },
          });
        });
        root.querySelectorAll('[data-edit-class]').forEach((b) => b.addEventListener('click', () => {
          const c = d.classes.find((x) => x.id === b.dataset.editClass);
          window.UI.modal({
            title: 'تعديل ' + c.name,
            body: `<div class="form-grid">
              <div class="field full"><label>اسم الفصل</label><input class="input" id="c-name" value="${esc(c.name)}" /></div>
              <div class="field"><label>القاعة</label><input class="input" id="c-room" value="${esc(c.room)}" /></div>
              <div class="field"><label>المشرف</label><select class="input" id="c-sup"><option value="">بدون</option>
                ${d.teachers.map((t) => `<option value="${t.id}" ${c.supervisorId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
            </div>`,
            footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="c-save">حفظ</button>`,
            onMount(m, close) {
              m.querySelector('#c-save').addEventListener('click', async () => {
                try {
                  await api(`/api/admin/classes/${c.id}`, { method: 'PATCH', body: {
                    name: m.querySelector('#c-name').value.trim(), room: m.querySelector('#c-room').value.trim(),
                    supervisorId: m.querySelector('#c-sup').value,
                  } });
                  toast('تم تعديل الفصل', 'ok'); close(); window.__route();
                } catch (e) { toast(e.message, 'err'); }
              });
            },
          });
        }));
        root.querySelectorAll('[data-edit-sub]').forEach((b) => b.addEventListener('click', () => {
          const s = sub.subjects.find((x) => x.id === b.dataset.editSub);
          window.UI.modal({
            title: 'مادة ' + s.name,
            body: `<div class="stack" style="gap:12px">
              <div class="field"><label>اسم المادة</label><input class="input" id="s-name" value="${esc(s.name)}" /></div>
              <div class="field"><label>المدرس</label><select class="input" id="s-teacher">
                ${sub.teachers.map((t) => `<option value="${t.id}" ${s.teacherId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
              </select></div></div>`,
            footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="s-save">حفظ</button>`,
            onMount(m, close) {
              m.querySelector('#s-save').addEventListener('click', async () => {
                try {
                  await api(`/api/admin/subjects/${s.id}`, { method: 'PATCH', body: {
                    name: m.querySelector('#s-name').value.trim(), teacherId: m.querySelector('#s-teacher').value,
                  } });
                  toast('تم تعديل المادة', 'ok'); close(); window.__route();
                } catch (e) { toast(e.message, 'err'); }
              });
            },
          });
        }));
      },
    };
  }

  /* ---------------- timetable ---------------- */
  async function timetable(ctx) {
    const d = await api('/api/admin/timetable');
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">جداول الحصص</h2>
          <div class="small muted">اضغط على أي حصة لتغيير المادة — التغيير بيظهر للطلاب وأولياء الأمور فورًا</div></div>
          <select class="input" id="tt-class" style="width:250px">${d.classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        <div class="card anim" style="--i:2" id="tt-holder">
          ${ttTable(d.grid)}
        </div>
      </div>`,
      mount(root) {
        const wire = (grid) => {
          root.querySelectorAll('[data-cell]').forEach((c) => c.addEventListener('click', () => {
            const [day, period] = c.dataset.cell.split(':').map(Number);
            window.UI.modal({
              title: `الحصة ${period} — ${d.grid[day].name}`,
              body: `<div class="stack" style="gap:8px">
                <p class="small muted">اختار المادة اللي تتحط في الحصة دي.</p>
                ${d.subjects.map((s) => `<button class="option" data-pick="${s.id}">
                  <span class="subject-dot" style="background:${s.color};width:10px;height:10px"></span>
                  <span style="flex:1;text-align:right">${esc(s.name)}</span></button>`).join('')}
              </div>`,
              onMount(m, close) {
                m.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', async () => {
                  try {
                    await api('/api/admin/timetable', { method: 'PATCH', body: { classId: root.querySelector('#tt-class').value, day, period, subjectId: b.dataset.pick } });
                    toast('تم تعديل الحصة', 'ok'); close();
                    const nd = await api(`/api/admin/timetable?classId=${root.querySelector('#tt-class').value}`);
                    d.grid = nd.grid;
                    root.querySelector('#tt-holder').innerHTML = ttTable(nd.grid);
                    wire(nd.grid);
                  } catch (e) { toast(e.message, 'err'); }
                }));
              },
            });
          }));
        };
        wire(d.grid);
        root.querySelector('#tt-class').addEventListener('change', async (e) => {
          const nd = await api(`/api/admin/timetable?classId=${e.target.value}`);
          d.grid = nd.grid;
          root.querySelector('#tt-holder').innerHTML = ttTable(nd.grid);
          wire(nd.grid);
        });
      },
    };
  }

  function ttTable(grid) {
    return `<div class="tbl-wrap" style="max-height:none"><table class="tt">
      <thead><tr><th style="width:70px">الحصة</th>${grid.map((g) => `<th>${g.name}</th>`).join('')}</tr></thead>
      <tbody>${[1, 2, 3, 4, 5, 6, 7].map((p) => `<tr>
        <td><div style="text-align:center;font-size:11.5px;font-weight:800;color:var(--ink-3)">${p}</div></td>
        ${grid.map((g) => {
          const cell = g.periods[p - 1];
          return `<td><button class="tt-slot" data-cell="${g.day}:${p}" style="width:100%;text-align:right;cursor:pointer;border:1px solid ${cell.subject ? '#e6eaf2' : '#eef1f8'}">
            ${cell.subject ? `<span class="s" style="color:${cell.subject.color}">${esc(cell.subject.name)}</span><span class="t">${esc(cell.teacher)}</span>` : '<span class="t">فاضي — اضغط للإضافة</span>'}
          </button></td>`;
        }).join('')}
      </tr>`).join('')}</tbody></table></div>`;
  }

  /* ---------------- exams ---------------- */
  async function exams(ctx) {
    const d = await api('/api/admin/exams');
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">إدارة الامتحانات</h2>
          <div class="small muted">${n(d.exams.length)} امتحان · ${n(d.exams.filter((e) => e.published).length)} منشور · ${n(d.exams.filter((e) => !e.published).length)} مسودة</div></div></div>
        <div class="card pad-0 anim" style="--i:2">
          <div class="tbl-wrap">
            <table class="tbl"><thead><tr><th>الامتحان</th><th>الفصل</th><th>المادة</th><th>الأسئلة</th><th>المدة</th><th>الحالة</th><th></th></tr></thead>
            <tbody>${d.exams.map((e) => `<tr>
              <td><strong>${esc(e.title)}</strong><div class="small muted">${fmtDate(e.opensAt)} إلى ${fmtDate(e.closesAt)}</div></td>
              <td class="small">${esc(e.className)}</td>
              <td><span class="tag-subject" style="background:${e.subject.color}18;color:${e.subject.color}">${esc(e.subject.name)}</span></td>
              <td class="num">${n(e.questionCount)}</td>
              <td class="num">${n(e.durationMin)} د</td>
              <td>${e.published ? '<span class="badge ok">منشور</span>' : '<span class="badge warn">مسودة</span>'}</td>
              <td><div class="row" style="gap:6px">
                <button class="btn sm ghost" data-pub="${e.id}" data-v="${e.published ? '0' : '1'}">${e.published ? 'إلغاء النشر' : 'نشر'}</button>
                <button class="btn sm ghost" data-del="${e.id}">${icon('trash')}</button>
              </div></td>
            </tr>`).join('')}</tbody></table>
          </div>
        </div>
      </div>`,
      mount(root) {
        root.querySelectorAll('[data-pub]').forEach((b) => b.addEventListener('click', async () => {
          try {
            await api(`/api/admin/exams/${b.dataset.pub}`, { method: 'PATCH', body: { published: b.dataset.v === '1' } });
            toast('تم التحديث', 'ok'); window.__route();
          } catch (e) { toast(e.message, 'err'); }
        }));
        root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
          if (!confirm('حذف الامتحان نهائيًا؟')) return;
          try {
            await api(`/api/admin/exams/${b.dataset.del}`, { method: 'DELETE' });
            toast('تم حذف الامتحان', 'ok'); window.__route();
          } catch (e) { toast(e.message, 'err'); }
        }));
      },
    };
  }

  /* ---------------- fees ---------------- */
  async function fees(ctx) {
    const d = await api('/api/admin/fees');
    let filter = 'all';
    const row = (f) => `<tr data-paid="${f.paid ? '1' : '0'}">
      <td><strong>${esc(f.studentName)}</strong><div class="small muted">${esc(f.className)}</div></td>
      <td>${esc(f.label)}</td>
      <td class="num">${n(f.amount)} جنيه</td>
      <td class="small">${fmtDate(f.dueDate)}</td>
      <td>${f.paid ? `<span class="badge ok">مدفوع</span>` : `<span class="badge bad">غير مدفوع</span>`}</td>
      <td><button class="btn sm ${f.paid ? 'ghost' : 'teal'}" data-pay="${f.id}" data-v="${f.paid ? '0' : '1'}">${f.paid ? 'إلغاء السداد' : 'تسجيل سداد'}</button></td>
    </tr>`;
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">المصروفات</h2>
          <div class="small muted">إجمالي ${n(d.summary.total)} جنيه · محصّل ${n(d.summary.paid)} جنيه · متبقي ${n(d.summary.unpaid)} جنيه</div></div>
          <div class="row">${['all', 'unpaid', 'paid'].map((k) => `<button class="chip ${k === 'all' ? 'active' : ''}" data-f="${k}">${k === 'all' ? 'الكل' : k === 'unpaid' ? 'غير مدفوع' : 'مدفوع'}</button>`).join('')}</div>
        </div>
        <div class="card pad-0 anim" style="--i:2">
          <div class="tbl-wrap" style="max-height:640px">
            <table class="tbl"><thead><tr><th>الطالب</th><th>القسط</th><th>المبلغ</th><th>الاستحقاق</th><th>الحالة</th><th></th></tr></thead>
            <tbody id="fee-rows">${d.rows.map(row).join('')}</tbody></table>
          </div>
        </div>
      </div>`,
      mount(root) {
        root.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => {
          filter = b.dataset.f;
          root.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('active', x === b));
          root.querySelectorAll('#fee-rows tr').forEach((tr) => {
            tr.style.display = filter === 'all' || (filter === 'paid' ? tr.dataset.paid === '1' : tr.dataset.paid === '0') ? '' : 'none';
          });
        }));
        root.querySelectorAll('[data-pay]').forEach((b) => b.addEventListener('click', async () => {
          try {
            await api(`/api/admin/fees/${b.dataset.pay}`, { method: 'PATCH', body: { paid: b.dataset.v === '1' } });
            toast('تم تحديث حالة السداد', 'ok'); window.__route();
          } catch (e) { toast(e.message, 'err'); }
        }));
      },
    };
  }

  /* ---------------- audit ---------------- */
  async function audit(ctx) {
    const d = await api('/api/admin/audit?limit=300');
    const s = d.signIns;
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">سجل الدخول والنشاط</h2>
          <div class="small muted">${n(s.total)} تسجيل دخول · ${n(s.byParent.filter((p) => p.count > 0).length)} ولي أمر دخل المنصة</div></div>
          <span class="pill">${icon('shield')} سجل غير قابل للتعديل</span></div>

        <div class="grid g2-1">
          <div class="card pad-0 anim" style="--i:2">
            <div class="card-head" style="padding:18px 18px 0"><div><h3>دخول أولياء الأمور</h3><div class="sub">عدد المرات وآخر دخول لكل حساب</div></div></div>
            <div class="tbl-wrap" style="max-height:460px;padding:0 8px 8px">
              <table class="tbl"><thead><tr><th>ولي الأمر</th><th>الأبناء</th><th>عدد الدخول</th><th>آخر دخول</th></tr></thead>
                <tbody>${s.byParent.slice(0, 30).map((p) => `<tr>
                  <td><div class="row" style="gap:9px">${avatar(p.name, 150, 30)}<strong>${esc(p.name)}</strong></div></td>
                  <td class="small">${esc((p.children || []).join('، ') || '—')}</td>
                  <td><span class="badge ${p.count > 6 ? 'ok' : p.count > 0 ? 'info' : ''}">${n(p.count)} مرة</span></td>
                  <td class="small">${p.lastAt ? fmtDateTime(p.lastAt) : 'لم يدخل بعد'}</td>
                </tr>`).join('')}</tbody>
              </table>
            </div>
          </div>
          <div class="card anim" style="--i:3">
            <div class="card-head"><div><h3>ملخص</h3></div></div>
            <div class="kv"><span>إجمالي تسجيلات الدخول</span><strong class="num">${n(s.total)}</strong></div>
            <div class="kv"><span>أولياء أمور نشطين</span><strong class="num">${n(s.byParent.filter((p) => p.count > 0).length)} من ${n(s.byParent.length)}</strong></div>
            <div class="kv"><span>أكتر ولي أمر دخولًا</span><strong>${esc((s.byParent[0] || {}).name || '—')}</strong></div>
            <div class="divider"></div>
            <div class="small muted">${icon('lock')} كل عملية دخول أو تعديل بتتسجل بالوقت وعنوان الشبكة، ومينفعش تتحذف.</div>
          </div>
        </div>

        <div class="card pad-0 anim" style="--i:4">
          <div class="card-head" style="padding:18px 18px 0"><div><h3>آخر الأحداث</h3><div class="sub">${n(d.total)} حدث مسجّل</div></div></div>
          <div class="tbl-wrap" style="max-height:520px;padding:0 8px 8px">
            <table class="tbl"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الدور</th><th>الحدث</th><th>IP</th></tr></thead>
              <tbody>${d.rows.slice(0, 120).map((a) => `<tr>
                <td class="small">${fmtDateTime(a.at)}</td>
                <td class="small"><strong>${esc(a.userName)}</strong></td>
                <td><span class="badge ${a.role === 'admin' ? 'warn' : a.role === 'teacher' ? 'violet' : a.role === 'student' ? 'info' : ''}">${a.role === 'parent' ? 'ولي أمر' : a.role === 'student' ? 'طالب' : a.role === 'teacher' ? 'مدرس' : 'مدير'}</span></td>
                <td class="small">${esc(a.detail)}</td>
                <td class="small num muted">${esc(a.ip || '—')}</td>
              </tr>`).join('')}</tbody></table>
          </div>
        </div>
      </div>`,
    };
  }

  window.Views = window.Views || {};
  window.Views.admin = { overview, users, classes, timetable, exams, fees, audit };
})();
