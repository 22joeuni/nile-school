'use strict';
/* ولي الأمر */
(function () {
  const U = window.UI;
  const { icon, esc, n, pct, api, fmtDate, fmtDateTime, relTime, dueLabel, avatar, donut, barRow, statusBadge, toast } = U;

  const TONE = { excellent: '#0fb6a4', verygood: '#1f5ae0', good: '#7b4be0', pass: '#f5a524', weak: '#e5484d' };

  async function load(ctx) {
    const ov = await api('/api/parent/overview');
    let activeId = localStorage.getItem('parent-child');
    if (!ov.children.some((c) => c.id === activeId)) activeId = ov.children[0].id;
    const child = await api('/api/parent/child/' + activeId);
    return { ov, child, activeId };
  }

  function childTabs(children, activeId) {
    return `<div class="child-tabs">
      ${children.map((c) => `
        <button class="child-tab ${c.id === activeId ? 'active' : ''}" data-child="${c.id}">
          ${avatar(c.name, 150 + (c.name.length * 7) % 80, 40)}
          <div><strong>${esc(c.name)}</strong><span>${esc(c.className)}</span></div>
          <span class="badge ${c.tone === 'excellent' ? 'ok' : c.tone === 'weak' ? 'bad' : 'info'}" style="margin-inline-start:8px">${esc(c.grade)}</span>
        </button>`).join('')}
    </div>`;
  }

  function wireTabs(root) {
    root.querySelectorAll('[data-child]').forEach((b) => b.addEventListener('click', () => {
      localStorage.setItem('parent-child', b.dataset.child);
      window.__route();
    }));
  }

  function pageHead(child) {
    return `<div class="row between">
      <div>
        <div class="small muted">ملف الطالب · كود ${esc(child.student.code)}</div>
        <h2 style="font-size:22px">${esc(child.student.name)}</h2>
      </div>
      <div class="row">
        <span class="pill">${icon('cap')} ${esc(child.student.className)}</span>
        <span class="pill">${icon('star')} الترتيب ${n(child.student.rank.position)} من ${n(child.student.rank.of)}</span>
      </div>
    </div>`;
  }

  /* ---------------- overview ---------------- */
  async function overview(ctx) {
    const { ov, child, activeId } = await load(ctx);
    const subs = child.subjects;
    const att = child.attendance;
    const hw = child.homework;
    const fees = child.fees;
    const nextHw = hw.filter((h) => h.status === 'pending' || h.status === 'overdue').slice(0, 3);
    const reports = child.reports.slice(0, 3);
    const dayInfo = child.nextSchoolDay || { isToday: true, name: '' };
    const dayRows = dayInfo.isToday ? child.timetable : ((child.week || []).find((w) => w.day === dayInfo.day) || { periods: [] }).periods;

    const html = `<div class="stack">
      <div class="row between anim">
        <div>
          <h2 style="font-size:23px">أهلًا، ${esc(ov.parent.name.replace('أ. ', ''))}</h2>
          <div class="small muted">ده ملخص أداء ${ov.children.length > 1 ? 'أبنائك' : 'ابنك'} النهاردة · ${fmtDate(new Date().toISOString().slice(0, 10), true)}</div>
        </div>
        <div class="child-tabs">${ov.children.map((c) => `
          <button class="child-tab ${c.id === activeId ? 'active' : ''}" data-child="${c.id}">
            ${avatar(c.name, 150 + (c.name.length * 7) % 80, 40)}
            <div><strong>${esc(c.name.split(' ')[0])}</strong><span>${esc(c.className.replace('الصف ', ''))}</span></div>
          </button>`).join('')}</div>
      </div>

      <div class="grid g4">
        <div class="card kpi anim hover" style="--i:1;--tone:${TONE[child.tone]};--tone-soft:${TONE[child.tone]}22">
          <div class="ico">${icon('chart')}</div>
          <div class="val num" data-count="${child.overall}" data-dec="1">0</div>
          <div class="lbl">المعدل العام · ${esc(child.grade)}</div>
          <div class="bar"><i style="width:${child.overall}%;background:${TONE[child.tone]}"></i></div>
        </div>
        <div class="card kpi anim hover" style="--i:2;--tone:#0fb6a4;--tone-soft:#e3faf6">
          <div class="ico">${icon('calendar')}</div>
          <div class="val num"><span data-count="${att.rate}" data-dec="1">0</span>%</div>
          <div class="lbl">نسبة الحضور · ${n(att.absent)} غياب من ${n(att.days)} يوم</div>
          <div class="bar teal"><i style="width:${att.rate}%"></i></div>
        </div>
        <div class="card kpi anim hover" style="--i:3;--tone:#f5a524;--tone-soft:#fff5e2">
          <div class="ico">${icon('clipboard')}</div>
          <div class="val num" data-count="${child.homeworkStats.pending + child.homeworkStats.overdue}">0</div>
          <div class="lbl">واجب محتاج متابعة · ${n(child.homeworkStats.done)} تم تسليمه</div>
          <div class="bar amber"><i style="width:${(child.homeworkStats.done / (child.homeworkStats.total || 1)) * 100}%"></i></div>
        </div>
        <div class="card kpi anim hover" style="--i:4;--tone:${fees.remaining > 0 ? '#e5484d' : '#0fb6a4'};--tone-soft:${fees.remaining > 0 ? '#feecec' : '#e3faf6'}">
          <div class="ico">${icon('wallet')}</div>
          <div class="val num">${n(fees.remaining)} <span style="font-size:14px;color:var(--ink-3)">جنيه</span></div>
          <div class="lbl">متبقي من المصروفات · ${pct(fees.pct)} مدفوع</div>
          <div class="bar ${fees.remaining > 0 ? 'danger' : 'teal'}"><i style="width:${fees.pct}%"></i></div>
        </div>
      </div>

      <div class="grid g2-1">
        <div class="card anim" style="--i:5">
          <div class="card-head">
            <div><h3>المستوى في المواد</h3><div class="sub">نسبة الدرجة من النهاية العظمى لكل مادة</div></div>
            <a class="btn ghost sm" href="/app/parent/grades">كل الدرجات ${icon('arrow')}</a>
          </div>
          <div class="stack" style="gap:13px">
            ${subs.map((s, i) => barRow(s.subject.name, s.pct, s.subject.color, 100, i * 70)).join('')}
          </div>
        </div>
        <div class="card anim" style="--i:6">
          <div class="card-head"><div><h3>آخر تقارير المدرسين</h3><div class="sub">ملاحظات وتقييمات</div></div></div>
          <div class="timeline">
            ${reports.length ? reports.map((r) => `
              <div class="tl-item ${r.type}">
                <div class="tl-head"><strong>${esc(r.title)}</strong>
                  <span class="badge ${r.type === 'behaviour' ? 'warn' : r.type === 'praise' ? 'ok' : 'info'}">${r.type === 'behaviour' ? 'سلوك' : r.type === 'praise' ? 'شكر' : 'أكاديمي'}</span></div>
                <div class="small muted">${esc(r.teacher)} · ${fmtDate(r.date)}</div>
                <p>${esc(r.text.length > 110 ? r.text.slice(0, 110) + '…' : r.text)}</p>
              </div>`).join('') : '<div class="empty small">مفيش تقارير بعد</div>'}
          </div>
        </div>
      </div>

      <div class="grid g2">
        <div class="card anim" style="--i:7">
          <div class="card-head"><div><h3>واجبات محتاجة متابعة</h3><div class="sub">${n(child.homeworkStats.overdue)} متأخر · ${n(child.homeworkStats.pending)} لسه متسلمش</div></div>
            <a class="btn ghost sm" href="/app/parent/homework">الكل</a></div>
          <div class="stack" style="gap:10px">
            ${nextHw.length ? nextHw.map((h) => `
              <div class="hw-card ${h.status}">
                <div class="hw-ico">${icon(h.status === 'overdue' ? 'alert' : 'clipboard')}</div>
                <div style="flex:1">
                  <h4>${esc(h.title)}</h4>
                  <div class="hw-meta"><span>${esc(h.subject.name)}</span><span>${esc(h.teacher)}</span>
                    <span>${h.status === 'overdue' ? `<b style="color:var(--danger)">${dueLabel(h.daysLeft)}</b>` : `التسليم ${fmtDate(h.dueDate)}`}</span></div>
                </div>
                ${statusBadge(h.status)}
              </div>`).join('') : '<div class="empty small">مفيش واجبات مطلوبة</div>'}
          </div>
        </div>
        <div class="card anim" style="--i:8">
          <div class="card-head"><div><h3>جدول ${dayInfo.isToday ? 'النهاردة' : dayInfo.name}</h3><div class="sub">${esc(child.student.className)}${dayInfo.isToday ? '' : ' · المدرسة بدأت الأحد'}</div></div>
            <a class="btn ghost sm" href="/app/parent/attendance">الحضور</a></div>
          <div class="stack" style="gap:0">
            ${dayRows.slice(0, 5).map((t) => `
              <div class="list-item">
                <div class="li-ico" style="background:${t.subject.color}18;color:${t.subject.color}">${icon(t.subject.icon || 'book')}</div>
                <div class="grow"><strong>${esc(t.subject.name)}</strong><span class="small muted">${esc(t.teacher)}</span></div>
                <span class="small num" style="color:var(--ink-3)">${t.time.from} – ${t.time.to}</span>
              </div>`).join('') || '<div class="empty small">إجازة النهاردة</div>'}
          </div>
        </div>
      </div>
    </div>`;

    return { html, mount: (root) => wireTabs(root) };
  }

  /* ---------------- grades ---------------- */
  async function grades(ctx) {
    const { ov, child, activeId } = await load(ctx);
    const html = `<div class="stack">
      ${childTabs(ov.children, activeId)}
      ${pageHead(child)}
      <div class="grid g1-2">
        <div class="card anim center" style="--i:2">
          <div class="card-head"><div><h3>المعدل العام</h3><div class="sub">من كل التقييمات</div></div></div>
          <div style="display:flex;justify-content:center">
            ${donut(child.overall, { size: 168, stroke: 14, color: TONE[child.tone], label: `<span class="num">${child.overall}%</span>`, sub: child.grade })}
          </div>
          <div class="mt16 stack" style="gap:8px">
            ${child.subjects.slice(0, 3).map((s) => `<div class="kv"><span>${esc(s.subject.name)}</span><strong class="num" style="color:${s.subject.color}">${s.score} / ${s.max}</strong></div>`).join('')}
          </div>
        </div>
        <div class="card anim" style="--i:3">
          <div class="card-head"><div><h3>درجات كل مادة</h3><div class="sub">اضغط على المادة لعرض تفاصيل التقييمات</div></div></div>
          <div class="stack" style="gap:6px">
            ${child.subjects.map((s, i) => `
              <details class="subj-detail" ${i === 0 ? 'open' : ''}>
                <summary style="list-style:none;cursor:pointer;display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center;padding:9px 0">
                  <div class="subject-name"><span class="subject-dot" style="background:${s.subject.color}"></span>${esc(s.subject.name)}</div>
                  <div class="row" style="gap:8px"><span class="badge" style="background:${s.subject.color}18;color:${s.subject.color}">${esc(s.grade)}</span>
                    <strong class="num">${s.score} / ${s.max}</strong></div>
                  <div class="bar" style="grid-column:1/-1"><i style="width:${s.pct}%;background:${s.subject.color};--d:${i * 60}ms"></i></div>
                </summary>
                <div style="padding:4px 0 10px 18px">
                  ${s.items.map((it) => `<div class="kv"><span>${esc(it.title)} · ${fmtDate(it.date)}</span><strong class="num">${it.score} / ${it.max}</strong></div>`).join('')}
                </div>
              </details>`).join('')}
          </div>
        </div>
      </div>
      <div class="card anim" style="--i:4">
        <div class="card-head"><div><h3>مقارنة المواد</h3><div class="sub">ترتيب المواد من الأعلى للأقل</div></div></div>
        <div class="grid g2" style="gap:14px">
          ${child.subjects.map((s, i) => barRow(s.subject.name, s.pct, s.subject.color, 100, i * 60)).join('')}
        </div>
      </div>
    </div>`;
    return { html, mount: (r) => wireTabs(r) };
  }

  /* ---------------- attendance ---------------- */
  async function attendance(ctx) {
    const { ov, child, activeId } = await load(ctx);
    const att = child.attendance;
    const recent = child.attendanceCalendar.slice(0, 60).reverse();
    const absences = child.attendanceCalendar.filter((a) => a.status === 'absent').slice(0, 6);
    const lates = child.attendanceCalendar.filter((a) => a.status === 'late').slice(0, 6);
    const html = `<div class="stack">
      ${childTabs(ov.children, activeId)}
      <div class="grid g3">
        <div class="card kpi anim" style="--i:2;--tone:#0fb6a4;--tone-soft:#e3faf6">
          <div class="ico">${icon('check')}</div><div class="val num"><span data-count="${att.rate}" data-dec="1">0</span>%</div>
          <div class="lbl">نسبة الحضور في آخر ${n(att.days)} يوم دراسي</div>
        </div>
        <div class="card kpi anim" style="--i:3;--tone:#e5484d;--tone-soft:#feecec">
          <div class="ico">${icon('x')}</div><div class="val num" data-count="${att.absent}">0</div>
          <div class="lbl">أيام غياب</div>
        </div>
        <div class="card kpi anim" style="--i:4;--tone:#f5a524;--tone-soft:#fff5e2">
          <div class="ico">${icon('clock')}</div><div class="val num" data-count="${att.late}">0</div>
          <div class="lbl">مرات تأخير</div>
        </div>
      </div>
      <div class="grid g2-1">
        <div class="card anim" style="--i:5">
          <div class="card-head"><div><h3>سجل الحضور</h3><div class="sub">آخر ${n(recent.length)} يوم دراسي — كل مربع يوم</div></div>
            <div class="legend"><span><i style="background:#b9ebdf"></i>حاضر</span><span><i style="background:#ffd89b"></i>متأخر</span><span><i style="background:#f8b7b9"></i>غايب</span></div></div>
          <div class="att-grid">
            ${recent.map((r) => `<div class="att-cell ${r.status}" title="${fmtDate(r.date)} — ${r.status === 'present' ? 'حاضر' : r.status === 'late' ? 'متأخر' : 'غايب'}"></div>`).join('')}
          </div>
          <div class="small muted mt16">آخر ${n(recent.length)} يوم دراسي</div>
        </div>
        <div class="stack">
          <div class="card anim" style="--i:6">
            <div class="card-head"><div><h3>أيام الغياب</h3></div></div>
            ${absences.length ? absences.map((a) => `<div class="kv"><span>${fmtDate(a.date, true)}</span><span class="badge bad">غايب</span></div>`).join('') : '<div class="empty small">مفيش غياب — ممتاز</div>'}
          </div>
          <div class="card anim" style="--i:7">
            <div class="card-head"><div><h3>مرات التأخير</h3></div></div>
            ${lates.length ? lates.map((a) => `<div class="kv"><span>${fmtDate(a.date, true)}</span><span class="badge warn">متأخر</span></div>`).join('') : '<div class="empty small">مفيش تأخير</div>'}
          </div>
        </div>
      </div>
    </div>`;
    return { html, mount: (r) => wireTabs(r) };
  }

  /* ---------------- homework ---------------- */
  async function homework(ctx) {
    const { ov, child, activeId } = await load(ctx);
    const hw = child.homework;
    const filter = ctx.section === 'homework' ? null : null;
    const groups = [
      { key: 'overdue', label: 'متأخر', items: hw.filter((h) => h.status === 'overdue') },
      { key: 'pending', label: 'لسه متسلّمش', items: hw.filter((h) => h.status === 'pending') },
      { key: 'submitted', label: 'تم التسليم', items: hw.filter((h) => h.status === 'submitted') },
      { key: 'graded', label: 'مصحح', items: hw.filter((h) => h.status === 'graded') },
    ];
    const html = `<div class="stack">
      ${childTabs(ov.children, activeId)}
      <div class="grid g4">
        ${groups.map((g, i) => `<div class="card kpi anim" style="--i:${i + 2};--tone:${g.key === 'overdue' ? '#e5484d' : g.key === 'pending' ? '#f5a524' : g.key === 'submitted' ? '#1f5ae0' : '#0fb6a4'};--tone-soft:${g.key === 'overdue' ? '#feecec' : g.key === 'pending' ? '#fff5e2' : g.key === 'submitted' ? '#eaf0ff' : '#e3faf6'}">
          <div class="ico">${icon(g.key === 'overdue' ? 'alert' : g.key === 'graded' ? 'check' : 'clipboard')}</div>
          <div class="val num" data-count="${g.items.length}">0</div><div class="lbl">${g.label}</div></div>`).join('')}
      </div>
      <div class="card anim" style="--i:6">
        <div class="card-head"><div><h3>كل الواجبات</h3><div class="sub">مرتبة حسب تاريخ التسليم</div></div></div>
        <div class="stack" style="gap:10px">
          ${hw.length ? hw.map((h) => `
            <div class="hw-card ${h.status}">
              <div class="hw-ico">${icon(h.status === 'graded' ? 'check' : h.status === 'overdue' ? 'alert' : 'clipboard')}</div>
              <div style="flex:1;min-width:0">
                <div class="row between"><h4>${esc(h.title)}</h4>${statusBadge(h.status)}</div>
                <p class="small muted" style="margin-top:2px">${esc(h.description)}</p>
                <div class="hw-meta">
                  <span class="tag-subject" style="background:${h.subject.color}18;color:${h.subject.color}">${esc(h.subject.name)}</span>
                  <span>${esc(h.teacher)}</span>
                  <span>التسليم ${fmtDate(h.dueDate)}</span>
                  ${h.submission && h.submission.score != null ? `<span><b>الدرجة ${h.submission.score}/${h.maxScore}</b></span>` : ''}
                  ${h.status === 'overdue' ? `<span style="color:var(--danger)"><b>${dueLabel(h.daysLeft)}</b></span>` : ''}
                </div>
                ${h.submission && h.submission.file ? `<a class="attach" href="${h.submission.file.url || '/uploads/' + h.submission.file.stored}" target="_blank" rel="noopener">${icon('file')} <bdi>${esc(h.submission.file.name)}</bdi></a>` : ''}
                ${h.submission && h.submission.feedback ? `<div class="small" style="margin-top:6px;background:#f7f9fe;padding:7px 10px;border-radius:9px">ملاحظة المدرس: ${esc(h.submission.feedback)}</div>` : ''}
              </div>
            </div>`).join('') : '<div class="empty">مفيش واجبات</div>'}
        </div>
      </div>
    </div>`;
    return { html, mount: (r) => wireTabs(r) };
  }

  /* ---------------- reports ---------------- */
  async function reports(ctx) {
    const { ov, child, activeId } = await load(ctx);
    const html = `<div class="stack">
      ${childTabs(ov.children, activeId)}
      <div class="grid g2">
        <div class="card anim" style="--i:2">
          <div class="card-head"><div><h3>تقارير المدرسين</h3><div class="sub">${n(child.reports.length)} تقرير</div></div></div>
          <div class="timeline">
            ${child.reports.length ? child.reports.map((r) => `
              <div class="tl-item ${r.type}">
                <div class="tl-head"><strong>${esc(r.title)}</strong>
                  <span class="badge ${r.type === 'behaviour' ? 'warn' : r.type === 'praise' ? 'ok' : 'info'}">${r.type === 'behaviour' ? 'سلوك' : r.type === 'praise' ? 'شكر' : 'أكاديمي'}</span></div>
                <div class="small muted">${esc(r.teacher)} · ${fmtDate(r.date)}</div>
                <p>${esc(r.text)}</p>
              </div>`).join('') : '<div class="empty">مفيش تقارير لسه</div>'}
          </div>
        </div>
        <div class="card anim" style="--i:3">
          <div class="card-head"><div><h3>مدرسين الفصل</h3><div class="sub">للتواصل المباشر</div></div></div>
          <div class="stack" style="gap:0">
            ${child.classTeachers.map((t) => `
              <div class="list-item">
                ${avatar(t.name, 190 + (t.name.length * 5) % 120, 36)}
                <div class="grow"><strong>${esc(t.name)}</strong><span class="small muted">${esc(t.subject)}${t.isSupervisor ? ' · مشرف الفصل' : ''}</span></div>
                <a class="btn ghost sm" href="/app/parent/messages">${icon('message')} رسالة</a>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>`;
    return { html, mount: (r) => wireTabs(r) };
  }

  /* ---------------- fees ---------------- */
  async function fees(ctx) {
    const { ov, child, activeId } = await load(ctx);
    const f = child.fees;
    const html = `<div class="stack">
      ${childTabs(ov.children, activeId)}
      <div class="grid g1-2">
        <div class="card anim center" style="--i:2">
          <div class="card-head"><div><h3>حالة السداد</h3><div class="sub">العام الدراسي ${esc(ctx.boot.term)}</div></div></div>
          <div style="display:flex;justify-content:center">
            ${donut(f.pct, { size: 164, stroke: 14, color: f.remaining ? '#f5a524' : '#0fb6a4', label: `<span class="num">${pct(f.pct)}</span>`, sub: 'مدفوع' })}
          </div>
          <div class="mt16">
            <div class="kv"><span>إجمالي المصروفات</span><strong class="num">${n(f.total)} جنيه</strong></div>
            <div class="kv"><span>المدفوع</span><strong class="num" style="color:#0c8a6b">${n(f.paid)} جنيه</strong></div>
            <div class="kv"><span>المتبقي</span><strong class="num" style="color:${f.remaining ? 'var(--danger)' : '#0c8a6b'}">${n(f.remaining)} جنيه</strong></div>
          </div>
        </div>
        <div class="card anim" style="--i:3">
          <div class="card-head"><div><h3>الأقساط</h3><div class="sub">بيانات السداد لكل قسط</div></div>
            <span class="badge ${f.remaining ? 'warn' : 'ok'}">${f.remaining ? 'فيه متأخرات' : 'مسدد بالكامل'}</span></div>
          <div class="tbl-wrap" style="max-height:none">
          <table class="tbl fees">
            <thead><tr><th>القسط</th><th>المبلغ</th><th>تاريخ الاستحقاق</th><th>الحالة</th></tr></thead>
            <tbody>
              ${f.items.map((x) => `<tr>
                <td><strong>${esc(x.label)}</strong></td>
                <td class="num">${n(x.amount)} جنيه</td>
                <td>${fmtDate(x.dueDate)}</td>
                <td>${x.paid ? `<span class="badge ok">مدفوع ${x.paidAt ? '· ' + fmtDate(x.paidAt) : ''}</span>` : `<span class="badge bad">غير مدفوع</span>`}</td>
              </tr>`).join('')}
            </tbody>
          </table>
          </div>
          <div class="small muted mt16">${icon('lock')} السداد بيتم من خلال إدارة المدرسة أو التحويل البنكي. الأرقام دي للعرض والمتابعة فقط.</div>
        </div>
      </div>
    </div>`;
    return { html, mount: (r) => wireTabs(r) };
  }

  window.Views = window.Views || {};
  window.Views.parent = { overview, grades, attendance, homework, reports, fees, messages: (ctx) => window.MessageView(ctx) };
})();
