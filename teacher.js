'use strict';
/* المدرس */
(function () {
  const U = window.UI;
  const { icon, esc, n, pct, api, fmtDate, fmtDateTime, relTime, dueLabel, avatar, donut, barRow, statusBadge, toast } = U;

  async function load(ctx) { return api('/api/teacher/overview'); }

  /* ---------------- overview ---------------- */
  async function overview(ctx) {
    const d = await load(ctx);
    const t = d.teacher;
    const html = `<div class="stack">
      <div class="row between anim">
        <div>
          <h2 style="font-size:23px">أهلًا ${esc(t.name.replace('أ. ', ''))}</h2>
          <div class="small muted">${esc(t.subject.name)} · ${t.supervisorOf ? 'مشرف ' + esc(t.supervisorOf) : 'مدرس المادة'} · ${fmtDate(new Date().toISOString().slice(0, 10), true)}</div>
        </div>
        <div class="row">
          <button class="btn" id="new-hw">${icon('plus')} واجب جديد</button>
          <a class="btn ghost" href="/app/teacher/exams">${icon('file')} امتحان جديد</a>
        </div>
      </div>

      <div class="grid g4">
        <div class="card kpi anim hover" style="--i:1;--tone:#7b4be0;--tone-soft:#f1ecff"><div class="ico">${icon('users')}</div>
          <div class="val num" data-count="${d.stats.students}">0</div><div class="lbl">طالب في ${n(d.stats.classes)} فصول</div></div>
        <div class="card kpi anim hover" style="--i:2;--tone:#f5a524;--tone-soft:#fff5e2"><div class="ico">${icon('clipboard')}</div>
          <div class="val num" data-count="${d.stats.pendingGrading}">0</div><div class="lbl">تسليم مستني تصحيح</div></div>
        <div class="card kpi anim hover" style="--i:3;--tone:#1f5ae0;--tone-soft:#eaf0ff"><div class="ico">${icon('chart')}</div>
          <div class="val num"><span data-count="${d.stats.avgPct}" data-dec="1">0</span>%</div><div class="lbl">متوسط درجات فصولك</div></div>
        <div class="card kpi anim hover" style="--i:4;--tone:#0fb6a4;--tone-soft:#e3faf6"><div class="ico">${icon('check')}</div>
          <div class="val num"><span data-count="${d.stats.attendanceRate}" data-dec="1">0</span>%</div><div class="lbl">نسبة حضور الطلاب</div></div>
      </div>

      <div class="grid g2-1">
        <div class="card anim" style="--i:5">
          <div class="card-head"><div><h3>فصولي</h3><div class="sub">اضغط على الفصل لعرض الطلاب والواجبات</div></div>
            <a class="btn ghost sm" href="/app/teacher/classes">الكل</a></div>
          <div class="grid g2" style="gap:12px">
            ${d.classes.map((c, i) => `<a class="card hover" href="/app/teacher/class/${c.id}" style="--i:${i};padding:16px;box-shadow:none;border-color:#eef1f8">
              <div class="row between"><strong style="font-size:14px">${esc(c.name)}</strong>
                ${c.isSupervisor ? '<span class="badge violet">مشرف</span>' : ''}</div>
              <div class="small muted">${n(c.students)} طالب · ${esc(c.room)}</div>
              <div class="bar mt10"><i style="width:${c.avgPct}%;background:${c.avgPct >= 80 ? '#0fb6a4' : c.avgPct >= 65 ? '#1f5ae0' : '#f5a524'}"></i></div>
              <div class="row between mt6"><span class="small muted">متوسط ${pct(c.avgPct)}</span>
                <span class="small muted">${c.pendingGrading ? `<b style="color:#a86a00">${n(c.pendingGrading)} للتصحيح</b>` : 'مفيش تصحيح'}</span></div>
            </a>`).join('')}
          </div>
        </div>
        <div class="card anim" style="--i:6">
          <div class="card-head"><div><h3>مستني تصحيح</h3><div class="sub">${n(d.pending.length)} تسليم</div></div></div>
          <div class="stack" style="gap:0">
            ${d.pending.length ? d.pending.slice(0, 6).map((p) => `<div class="list-item">
              ${avatar(p.student, 210, 34)}
              <div class="grow"><strong>${esc(p.student)}</strong><span class="small muted">${esc(p.homework)} · ${relTime(p.submittedAt)}</span></div>
              <button class="btn sm soft" data-grade="${p.id}" data-max="10">صحح</button>
            </div>`).join('') : '<div class="empty small">مفيش تسليمات مستنية</div>'}
          </div>
        </div>
      </div>

      <div class="grid g2">
        <div class="card anim" style="--i:7">
          <div class="card-head"><div><h3>واجباتي الأخيرة</h3><div class="sub">نسبة التسليم في كل واجب</div></div>
            <a class="btn ghost sm" href="/app/teacher/homework">الكل</a></div>
          <div class="stack" style="gap:10px">
            ${d.myHomework.slice(0, 4).map((h) => `<a class="hw-card" href="/app/teacher/homework/${h.id}">
              <div class="hw-ico">${icon('clipboard')}</div>
              <div style="flex:1;min-width:0">
                <h4>${esc(h.title)}</h4>
                <div class="hw-meta"><span>${esc(h.className)}</span><span>التسليم ${fmtDate(h.dueDate)}</span></div>
                <div class="bar mt6"><i style="width:${(h.submitted / (h.classSize || 1)) * 100}%;background:#1f5ae0"></i></div>
                <div class="small muted mt6">${n(h.submitted)} من ${n(h.classSize)} سلّموا · ${n(h.graded)} مصحح</div>
              </div>
              ${icon('arrow')}
            </a>`).join('') || '<div class="empty small">مفيش واجبات — ابدأ بواجب جديد</div>'}
          </div>
        </div>
        <div class="card anim" style="--i:8">
          <div class="card-head"><div><h3>امتحاناتي</h3><div class="sub">حالة كل امتحان</div></div>
            <a class="btn ghost sm" href="/app/teacher/exams">إدارة</a></div>
          <div class="stack" style="gap:0">
            ${d.exams.slice(0, 5).map((e) => `<div class="list-item">
              <div class="li-ico" style="background:${e.published ? '#eaf0ff' : '#fff5e2'};color:${e.published ? '#1f5ae0' : '#a86a00'}">${icon('file')}</div>
              <div class="grow"><strong>${esc(e.title)}</strong><span class="small muted">${esc(e.className)} · ${n(e.questionCount)} سؤال · ${n(e.durationMin)} دقيقة</span></div>
              ${e.published ? `<span class="badge ok">منشور</span>` : `<span class="badge warn">مسودة</span>`}
            </div>`).join('') || '<div class="empty small">مفيش امتحانات</div>'}
          </div>
        </div>
      </div>
    </div>`;

    return {
      html,
      mount(root) {
        root.querySelector('#new-hw').addEventListener('click', () => newHomeworkModal(ctx));
        root.querySelectorAll('[data-grade]').forEach((b) => b.addEventListener('click', () => gradeModal(b.dataset.grade, 10)));
      },
    };
  }

  /* ---------------- classes ---------------- */
  async function classes(ctx) {
    const d = await load(ctx);
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">فصولي</h2><div class="small muted">${n(d.stats.classes)} فصول · ${n(d.stats.students)} طالب</div></div>
          <button class="btn" id="mark-att">${icon('check')} تحضير النهاردة</button></div>
        <div class="grid g3">
          ${d.classes.map((c, i) => `<a class="card hover anim" href="/app/teacher/class/${c.id}" style="--i:${i + 1}">
            <div class="row between"><h3 style="font-size:16px">${esc(c.name)}</h3>${c.isSupervisor ? '<span class="badge violet">مشرف</span>' : ''}</div>
            <div class="small muted">${esc(c.room)} · ${n(c.students)} طالب</div>
            <div class="grid g2 mt16" style="gap:10px">
              <div><div class="small muted">المتوسط</div><div class="stat-big" style="font-size:20px">${pct(c.avgPct)}</div></div>
              <div><div class="small muted">الحضور</div><div class="stat-big" style="font-size:20px">${pct(c.attendanceRate)}</div></div>
            </div>
            <div class="bar mt10"><i style="width:${c.avgPct}%;background:#7b4be0"></i></div>
            <div class="row between mt10"><span class="small muted">${n(c.myHomework)} واجب</span>
              <span class="small muted">${c.pendingGrading ? `<b style="color:#a86a00">${n(c.pendingGrading)} للتصحيح</b>` : 'مفيش تصحيح'}</span></div>
          </a>`).join('')}
        </div>
      </div>`,
      mount(root) { root.querySelector('#mark-att').addEventListener('click', () => window.__go(`/app/teacher/attendance`)); },
    };
  }

  /* ---------------- class detail ---------------- */
  async function classDetail(ctx) {
    const c = await api(`/api/teacher/class/${ctx.sub}`);
    const html = `<div class="stack">
      <div class="row between anim">
        <div><a class="small muted" href="/app/teacher/classes">${icon('arrow')} كل الفصول</a>
          <h2 style="font-size:22px">${esc(c.klass.name)}</h2>
          <div class="small muted">${esc(c.klass.room)} · مشرف الفصل ${esc(c.klass.supervisor)}</div></div>
        <div class="row"><span class="pill">${icon('users')} ${n(c.stats.students)} طالب</span>
          <span class="pill">${icon('chart')} متوسط ${pct(c.stats.avgPct)}</span>
          <button class="btn" id="cls-hw">${icon('plus')} واجب للفصل</button></div>
      </div>
      <div class="grid g2-1">
        <div class="card anim" style="--i:2">
          <div class="card-head"><div><h3>الطلاب</h3><div class="sub">اضغط على الطالب لإدخال درجة أو كتابة تقرير</div></div></div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>الطالب</th><th>المتوسط</th><th>الحضور</th><th>واجبات</th><th></th></tr></thead>
              <tbody>${c.students.map((s) => `<tr>
                <td><div class="row" style="gap:9px">${avatar(s.name, 210, 30)}<div><strong>${esc(s.name)}</strong><div class="small muted">${esc(s.code)}</div></div></div></td>
                <td><span class="badge ${s.avgPct >= 80 ? 'ok' : s.avgPct >= 65 ? 'info' : 'warn'}">${pct(s.avgPct)}</span></td>
                <td class="num">${pct(s.attendanceRate)}</td>
                <td>${s.homeworkPending ? `<span class="badge warn">${n(s.homeworkPending)}</span>` : '<span class="badge ok">0</span>'}</td>
                <td><button class="btn sm ghost" data-act="${s.id}" data-name="${esc(s.name)}">${icon('edit')}</button></td>
              </tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
        <div class="stack">
          <div class="card anim" style="--i:3">
            <div class="card-head"><div><h3>واجبات الفصل</h3></div></div>
            <div class="stack" style="gap:0">
              ${c.homework.slice(0, 6).map((h) => `<a class="list-item" href="/app/teacher/homework/${h.id}">
                <div class="li-ico" style="background:${h.subject.color}18;color:${h.subject.color}">${icon('clipboard')}</div>
                <div class="grow"><strong>${esc(h.title)}</strong><span class="small muted">${fmtDate(h.dueDate)} · ${n(h.submitted)}/${n(h.classSize)} سلّموا</span></div>
                ${icon('arrow')}</a>`).join('') || '<div class="empty small">مفيش واجبات</div>'}
            </div>
          </div>
          <div class="card anim" style="--i:4">
            <div class="card-head"><div><h3>جدول ${c.nextSchoolDay && !c.nextSchoolDay.isToday ? c.nextSchoolDay.name : 'الفصل'}</h3><div class="sub">${c.nextSchoolDay && c.nextSchoolDay.isToday ? 'حسب توقيت المدرسة' : 'أول يوم دراسي'}</div></div></div>
            <div class="stack" style="gap:0">
              ${((c.nextSchoolDay && !c.nextSchoolDay.isToday ? (c.week.find((w) => w.day === c.nextSchoolDay.day) || { periods: [] }).periods : c.timetable) || []).slice(0, 5).map((t) => `<div class="list-item">
                <div class="li-ico" style="background:${t.subject.color}18;color:${t.subject.color}">${icon(t.subject.icon || 'book')}</div>
                <div class="grow"><strong>${esc(t.subject.name)}</strong><span class="small muted">${esc(t.teacher)}</span></div>
                <span class="small num muted">${t.time.from}</span></div>`).join('') || '<div class="empty small">إجازة</div>'}
            </div>
          </div>
        </div>
      </div>
    </div>`;
    return {
      html,
      mount(root) {
        root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => studentActions(ctx, b.dataset.act, b.dataset.name)));
        const btn = root.querySelector('#cls-hw');
        if (btn) btn.addEventListener('click', () => newHomeworkModal(ctx, c.klass.id));
      },
    };
  }

  function studentActions(ctx, studentId, name) {
    window.UI.modal({
      title: name,
      body: `<div class="stack" style="gap:10px">
        <p class="small muted">اختار الإجراء اللي عايزه للطالب ده.</p>
        <button class="btn soft block" data-mode="grade">${icon('chart')} إدخال درجة</button>
        <button class="btn soft block" data-mode="report">${icon('edit')} كتابة تقرير لولي الأمر</button>
        <button class="btn soft block" data-mode="message">${icon('message')} مراسلة ولي الأمر</button>
      </div>`,
      onMount(m, close) {
        m.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
          close();
          if (b.dataset.mode === 'grade') gradeModal(null, 10, studentId);
          if (b.dataset.mode === 'report') reportModal(ctx, studentId);
          if (b.dataset.mode === 'message') window.__go('/app/teacher/messages');
        }));
      },
    });
  }

  /* ---------------- homework list ---------------- */
  async function homework(ctx) {
    const d = await load(ctx);
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">الواجبات</h2><div class="small muted">${n(d.myHomework.length)} واجب · ${n(d.stats.pendingGrading)} تسليم مستني تصحيح</div></div>
          <button class="btn" id="new-hw">${icon('plus')} واجب جديد</button></div>
        <div class="card pad-0 anim" style="--i:2">
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>الواجب</th><th>الفصل</th><th>التسليم</th><th>تسليمات</th><th>مصحح</th><th></th></tr></thead>
              <tbody>
                ${d.myHomework.map((h) => `<tr>
                  <td><strong>${esc(h.title)}</strong></td>
                  <td class="small">${esc(h.className)}</td>
                  <td class="small">${fmtDate(h.dueDate)}</td>
                  <td><div class="row" style="gap:8px"><div class="bar" style="width:80px"><i style="width:${(h.submitted / (h.classSize || 1)) * 100}%"></i></div><span class="num small">${n(h.submitted)}/${n(h.classSize)}</span></div></td>
                  <td><span class="badge ${h.graded === h.submitted ? 'ok' : 'warn'}">${n(h.graded)}</span></td>
                  <td><a class="btn sm ghost" href="/app/teacher/homework/${h.id}">${icon('eye')} تصحيح</a></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>`,
      mount(root) { root.querySelector('#new-hw').addEventListener('click', () => newHomeworkModal(ctx)); },
    };
  }

  /* ---------------- homework detail / grading ---------------- */
  async function homeworkDetail(ctx) {
    const d = await api(`/api/teacher/homework/${ctx.sub}`);
    const hw = d.homework;
    const counts = {
      graded: d.rows.filter((r) => r.status === 'graded').length,
      submitted: d.rows.filter((r) => r.status === 'submitted').length,
      missing: d.rows.filter((r) => r.status === 'missing' || r.status === 'notyet').length,
    };
    return {
      html: `<div class="stack">
        <div class="anim"><a class="small muted" href="/app/teacher/homework">${icon('arrow')} كل الواجبات</a>
          <h2 style="font-size:22px">${esc(hw.title)}</h2>
          <div class="small muted">${esc(hw.className)} · ${esc(hw.subject.name)} · التسليم ${fmtDate(hw.dueDate)} · ${n(hw.maxScore)} درجات</div></div>
        <div class="grid g3">
          <div class="card kpi anim" style="--i:1;--tone:#0fb6a4;--tone-soft:#e3faf6"><div class="ico">${icon('check')}</div>
            <div class="val num">${n(counts.graded)}</div><div class="lbl">مصحح</div></div>
          <div class="card kpi anim" style="--i:2;--tone:#f5a524;--tone-soft:#fff5e2"><div class="ico">${icon('clock')}</div>
            <div class="val num">${n(counts.submitted)}</div><div class="lbl">مستني تصحيح</div></div>
          <div class="card kpi anim" style="--i:3;--tone:#e5484d;--tone-soft:#feecec"><div class="ico">${icon('x')}</div>
            <div class="val num">${n(counts.missing)}</div><div class="lbl">لم يسلّم</div></div>
        </div>
        <div class="card anim" style="--i:4">
          <div class="card-head"><div><h3>تسليمات الطلاب</h3><div class="sub">اضغط «صحح» عشان تحط الدرجة والملاحظة</div></div></div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>الطالب</th><th>الحالة</th><th>وقت التسليم</th><th>الحل</th><th>الدرجة</th><th></th></tr></thead>
              <tbody>${d.rows.map((r) => `<tr>
                <td><div class="row" style="gap:9px">${avatar(r.name, 210, 30)}<strong>${esc(r.name)}</strong></div></td>
                <td>${statusBadge(r.status === 'notyet' ? 'notyet' : r.status)}</td>
                <td class="small">${r.submittedAt ? fmtDateTime(r.submittedAt) : '—'}</td>
                <td class="small" style="max-width:280px">${r.text ? esc(r.text.slice(0, 90)) : '<span class="muted">—</span>'}${r.file ? `<a class="attach" href="${r.file.url || '/uploads/' + r.file.stored}" target="_blank" rel="noopener">${icon('file')} <bdi>${esc(r.file.name)}</bdi></a>` : ''}</td>
                <td>${r.score != null ? `<strong class="num">${n(r.score)}/${n(hw.maxScore)}</strong>` : '—'}</td>
                <td>${r.submissionId ? `<button class="btn sm ${r.status === 'submitted' ? '' : 'ghost'}" data-g="${r.submissionId}">${r.status === 'graded' ? 'تعديل' : 'صحح'}</button>` : ''}</td>
              </tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
      </div>`,
      mount(root) {
        root.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
          const row = d.rows.find((r) => r.submissionId === b.dataset.g);
          gradeModal(b.dataset.g, hw.maxScore, null, row, () => window.__route());
        }));
      },
    };
  }

  function gradeModal(submissionId, maxScore, studentId, row, after) {
    if (!submissionId) {
      // إدخال درجة مباشر لطالب
      return window.UI.modal({
        title: 'إدخال درجة',
        body: `<div class="stack" style="gap:12px">
          <div class="field"><label>اسم التقييم</label><input class="input" id="g-title" placeholder="مثال: اختبار الوحدة الثالثة" /></div>
          <div class="form-grid">
            <div class="field"><label>الدرجة</label><input class="input num" id="g-score" type="number" min="0" /></div>
            <div class="field"><label>النهاية العظمى</label><input class="input num" id="g-max" type="number" min="1" value="${maxScore}" /></div>
          </div>
        </div>`,
        footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="g-save">حفظ الدرجة</button>`,
        onMount(m, close) {
          m.querySelector('#g-save').addEventListener('click', async () => {
            const title = m.querySelector('#g-title').value.trim();
            const score = Number(m.querySelector('#g-score').value);
            const max = Number(m.querySelector('#g-max').value);
            try {
              await api('/api/teacher/grades', { method: 'POST', body: { studentId, title, score, max } });
              toast('تم حفظ الدرجة', 'ok'); close(); if (after) after(); else window.__route();
            } catch (e) { toast(e.message, 'err'); }
          });
        },
      });
    }
    window.UI.modal({
      title: 'تصحيح التسليم',
      body: `<div class="stack" style="gap:12px">
        ${row ? `<div class="card" style="box-shadow:none;background:#f8fafe">
          <strong>${esc(row.name)}</strong>
          <div class="small muted">${row.submittedAt ? 'سلّم ' + fmtDateTime(row.submittedAt) : 'لم يسلّم'}</div>
          <p class="small mt6">${esc(row.text || '')}</p>
          ${row.file ? (String(row.file.type).startsWith('image/') ? `<a href="${row.file.url || '/uploads/' + row.file.stored}" target="_blank" rel="noopener"><img class="attach-img" src="${row.file.url || '/uploads/' + row.file.stored}" alt="مرفق الحل"></a><div class="small muted" style="margin-top:5px">اضغط على الصورة لفتحها بالحجم الكامل</div>` : `<a class="attach" href="${row.file.url || '/uploads/' + row.file.stored}" target="_blank" rel="noopener">${icon('file')} <bdi>${esc(row.file.name)}</bdi></a>`) : ''}</div>` : ''}
        <div class="form-grid">
          <div class="field"><label>الدرجة من ${n(maxScore)}</label><input class="input num" id="s-score" type="number" min="0" max="${maxScore}" value="${row && row.score != null ? row.score : ''}" /></div>
          <div class="field"><label>ملاحظة للطالب</label><input class="input" id="s-fb" placeholder="ملاحظة قصيرة" value="${row && row.feedback ? esc(row.feedback) : ''}" /></div>
        </div>
      </div>`,
      footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn teal" id="s-save">${icon('check')} حفظ التصحيح</button>`,
      onMount(m, close) {
        m.querySelector('#s-save').addEventListener('click', async () => {
          const score = Number(m.querySelector('#s-score').value);
          const feedback = m.querySelector('#s-fb').value.trim();
          try {
            await api(`/api/teacher/submissions/${submissionId}/grade`, { method: 'POST', body: { score, feedback } });
            toast('تم حفظ التصحيح', 'ok'); close(); if (after) after(); else window.__route();
          } catch (e) { toast(e.message, 'err'); }
        });
      },
    });
  }

  function newHomeworkModal(ctx, presetClass) {
    load(ctx).then((d) => {
      window.UI.modal({
        title: 'واجب جديد',
        body: `<div class="stack" style="gap:12px">
          <div class="form-grid">
            <div class="field"><label>الفصل</label><select class="input" id="hw-class">${d.classes.map((c) => `<option value="${c.id}" ${presetClass === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
            <div class="field"><label>تاريخ التسليم</label><input class="input" id="hw-due" type="date" value="${new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)}" /></div>
          </div>
          <div class="field"><label>عنوان الواجب</label><input class="input" id="hw-title" placeholder="مثال: تمارين على التفاضل — ورقة ٨" /></div>
          <div class="field"><label>التفاصيل</label><textarea class="input" id="hw-desc" placeholder="المطلوب من الطالب..."></textarea></div>
          <div class="field"><label>الدرجة النهائية</label><input class="input num" id="hw-max" type="number" value="10" min="1" /></div>
        </div>`,
        footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="hw-save">${icon('upload')} رفع الواجب</button>`,
        onMount(m, close) {
          m.querySelector('#hw-save').addEventListener('click', async () => {
            const body = {
              classId: m.querySelector('#hw-class').value,
              title: m.querySelector('#hw-title').value.trim(),
              description: m.querySelector('#hw-desc').value.trim(),
              dueDate: m.querySelector('#hw-due').value,
              maxScore: Number(m.querySelector('#hw-max').value),
            };
            try {
              await api('/api/teacher/homework', { method: 'POST', body });
              toast('تم رفع الواجب ووصوله للطلاب', 'ok'); close(); window.__route();
            } catch (e) { toast(e.message, 'err'); }
          });
        },
      });
    });
  }

  /* ---------------- exams ---------------- */
  async function exams(ctx) {
    const d = await load(ctx);
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">الامتحانات</h2><div class="small muted">${n(d.exams.length)} امتحان · ${n(d.exams.filter((e) => e.published).length)} منشور</div></div>
          <button class="btn" id="new-exam">${icon('plus')} بناء امتحان</button></div>
        <div class="grid g2">
          ${d.exams.map((e, i) => `<div class="exam-card ${e.published ? 'open' : ''} anim" style="--i:${i + 2}">
            <div class="row between">
              <div class="row" style="gap:8px"><span class="tag-subject" style="background:${e.subject.color}18;color:${e.subject.color}">${esc(e.subject.name)}</span>
                ${e.published ? '<span class="badge ok">منشور</span>' : '<span class="badge warn">مسودة</span>'}</div>
              <span class="small muted">${n(e.durationMin)} دقيقة</span>
            </div>
            <h4>${esc(e.title)}</h4>
            <div class="exam-meta"><span>${esc(e.className)}</span><span>${n(e.questionCount)} سؤال</span><span>${n(e.maxScore)} درجة</span><span>${fmtDate(e.opensAt)} إلى ${fmtDate(e.closesAt)}</span></div>
            <div class="row between">
              <span class="small muted">${d.exams && e.published ? 'الطلاب شايفينه دلوقتي' : 'مش ظاهر للطلاب'}</span>
              <button class="btn sm ${e.published ? 'ghost' : ''}" data-toggle="${e.id}" data-pub="${e.published ? '0' : '1'}">${e.published ? 'إلغاء النشر' : 'نشر الامتحان'}</button>
            </div>
          </div>`).join('') || '<div class="card"><div class="empty">مفيش امتحانات — ابني أول امتحان</div></div>'}
        </div>
      </div>`,
      mount(root) {
        root.querySelector('#new-exam').addEventListener('click', () => examBuilder(ctx));
        root.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', async () => {
          try {
            await api(`/api/teacher/exams/${b.dataset.toggle}/publish`, { method: 'POST', body: { published: b.dataset.pub === '1' } });
            toast(b.dataset.pub === '1' ? 'تم نشر الامتحان للطلاب' : 'تم إلغاء النشر', 'ok');
            window.__route();
          } catch (e) { toast(e.message, 'err'); }
        }));
      },
    };
  }

  function examBuilder(ctx) {
    load(ctx).then((d) => {
      let qs = [{ text: '', options: ['', '', '', ''], correct: 0, points: 5 }];
      const renderQs = () => qs.map((q, i) => `
        <div class="card" data-qi="${i}" style="box-shadow:none;border-color:#eef1f8;padding:14px">
          <div class="row between"><strong style="font-size:13px">سؤال ${n(i + 1)}</strong>
            ${qs.length > 1 ? `<button class="btn sm ghost" data-del="${i}">${icon('trash')}</button>` : ''}</div>
          <input class="input mt6" data-qt="${i}" placeholder="نص السؤال" value="${esc(q.text)}" />
          <div class="grid g2 mt6" style="gap:8px">
            ${q.options.map((o, oi) => `<label class="option ${q.correct === oi ? 'sel' : ''}" style="cursor:pointer">
              <input type="radio" name="correct-${i}" data-qc="${i}" data-oi="${oi}" ${q.correct === oi ? 'checked' : ''} style="accent-color:#1f5ae0" />
              <input class="input" data-qo="${i}-${oi}" placeholder="اختيار ${'أبجد'[oi]}" value="${esc(o)}" style="border:0;padding:4px 0;background:transparent" />
            </label>`).join('')}
          </div>
          <div class="row mt6"><span class="small muted">درجة السؤال</span>
            <input class="input num" style="width:80px" type="number" data-qp="${i}" value="${q.points}" /></div>
        </div>`).join('');

      window.UI.modal({
        title: 'بناء امتحان جديد',
        wide: true,
        body: `<div class="stack" style="gap:12px">
          <div class="form-grid">
            <div class="field"><label>الفصل</label><select class="input" id="ex-class">${d.classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
            <div class="field"><label>مدة الامتحان (دقيقة)</label><input class="input num" id="ex-dur" type="number" value="20" min="5" /></div>
            <div class="field full"><label>عنوان الامتحان</label><input class="input" id="ex-title" placeholder="مثال: امتحان الوحدة الرابعة" /></div>
            <div class="field"><label>يفتح في</label><input class="input" id="ex-open" type="date" value="${new Date().toISOString().slice(0, 10)}" /></div>
            <div class="field"><label>يقفل في</label><input class="input" id="ex-close" type="date" value="${new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)}" /></div>
            <div class="field full"><label>وصف قصير</label><input class="input" id="ex-desc" placeholder="تعليمات للطلاب" /></div>
          </div>
          <div class="divider"></div>
          <div class="row between"><strong style="font-size:14px">الأسئلة</strong>
            <button class="btn sm soft" id="add-q">${icon('plus')} ضيف سؤال</button></div>
          <div id="qs" class="stack" style="gap:10px">${renderQs()}</div>
          <label class="row small" style="gap:8px;cursor:pointer"><input type="checkbox" id="ex-publish" checked style="accent-color:#1f5ae0" /> انشر الامتحان للطلاب فورًا</label>
        </div>`,
        footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="ex-save">${icon('check')} حفظ الامتحان</button>`,
        onMount(m, close) {
          const sync = () => {
            m.querySelectorAll('[data-qt]').forEach((el) => { qs[Number(el.dataset.qt)].text = el.value; });
            m.querySelectorAll('[data-qo]').forEach((el) => {
              const [i, oi] = el.dataset.qo.split('-').map(Number);
              qs[i].options[oi] = el.value;
            });
            m.querySelectorAll('[data-qp]').forEach((el) => { qs[Number(el.dataset.qp)].points = Number(el.value); });
          };
          const rerender = () => {
            const holder = m.querySelector('#qs');
            holder.innerHTML = renderQs();
            wire();
          };
          const wire = () => {
            m.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { sync(); qs.splice(Number(b.dataset.del), 1); rerender(); }));
            m.querySelectorAll('[data-qc]').forEach((r) => r.addEventListener('change', () => {
              sync();
              const i = Number(r.dataset.qc);
              qs[i].correct = Number(r.dataset.oi);
              rerender();
            }));
          };
          wire();
          m.querySelector('#add-q').addEventListener('click', () => {
            sync();
            qs.push({ text: '', options: ['', '', '', ''], correct: 0, points: 5 });
            rerender();
          });
          m.querySelector('#ex-save').addEventListener('click', async () => {
            sync();
            const body = {
              classId: m.querySelector('#ex-class').value,
              title: m.querySelector('#ex-title').value.trim(),
              description: m.querySelector('#ex-desc').value.trim(),
              durationMin: Number(m.querySelector('#ex-dur').value),
              opensAt: m.querySelector('#ex-open').value,
              closesAt: m.querySelector('#ex-close').value,
              publish: m.querySelector('#ex-publish').checked,
              questions: qs,
            };
            try {
              await api('/api/teacher/exams', { method: 'POST', body });
              toast('تم حفظ الامتحان', 'ok'); close(); window.__route();
            } catch (e) { toast(e.message, 'err'); }
          });
        },
      });
    });
  }

  /* ---------------- grades ---------------- */
  async function grades(ctx) {
    const d = await load(ctx);
    let classId = localStorage.getItem('teacher-grades-class');
    if (!d.classes.some((c) => c.id === classId)) classId = d.classes[0].id;
    const gb = await api('/api/teacher/gradebook?classId=' + classId);
    const clsName = (gb.classes.find((c) => c.id === classId) || {}).name || '';

    const cellHtml = (r, c) => {
      const v = r.scores[c.key];
      const has = typeof v === 'number';
      return `<td><button class="gb-cell ${has ? '' : 'empty'}" data-cell data-sid="${r.id}" data-title="${esc(c.title)}" data-max="${c.max}" data-date="${c.date}" data-score="${has ? v : ''}">${has ? n(v) : '—'}</button></td>`;
    };
    const rowHtml = (r) => `<tr data-row="${r.id}">
      <td class="gb-sticky"><div class="row" style="gap:9px">${avatar(r.name, 210, 30)}<div><strong>${esc(r.name)}</strong><div class="small muted"><span class="num">${esc(r.code)}</span></div></div></div></td>
      ${gb.columns.map((c) => cellHtml(r, c)).join('')}
      <td><span class="badge gb-avg ${r.pct == null ? '' : r.pct >= 80 ? 'ok' : r.pct >= 65 ? 'info' : 'warn'}">${r.pct == null ? '—' : pct(r.pct)}</span></td>
    </tr>`;

    const html = `<div class="stack">
      <div class="row between anim"><div><h2 style="font-size:22px">دفتر الدرجات</h2>
        <div class="small muted">${esc(gb.subject.name)} · اضغط على أي خانة عشان تكتب الدرجة</div></div>
        <div class="row" style="gap:8px">
          <select class="input" id="pick-class" style="width:230px">${gb.classes.map((c) => `<option value="${c.id}" ${c.id === classId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
          <button class="btn" id="add-col">${icon('plus')} تقييم جديد</button>
        </div></div>
      <div class="card pad-0 anim" style="--i:2">
        <div class="tbl-wrap">
          <table class="tbl gb">
            <thead><tr><th class="gb-sticky">الطالب</th>
              ${gb.columns.map((c) => `<th>${esc(c.title)}<div class="small muted">من ${n(c.max)} · ${fmtDate(c.date)}</div></th>`).join('')}
              <th>المتوسط</th></tr></thead>
            <tbody id="gb-body">${gb.rows.map(rowHtml).join('')}</tbody>
            <tfoot><tr><td class="gb-sticky small muted">متوسط الفصل</td>
              ${gb.columns.map((c) => `<td class="small num">${c.avg != null ? n(c.avg) : '—'}<span class="muted"> / ${n(c.max)}</span></td>`).join('')}
              <td></td></tr></tfoot>
          </table>
        </div>
      </div>
      <div class="small muted anim" style="--i:3">${icon('lock')} الدرجة بتتحفظ أول ما تسيب الخانة، وبتظهر للطالب وولي الأمر على طول.</div>
    </div>`;

    return {
      html,
      mount(root) {
        const recalc = (row) => {
          let got = 0, max = 0;
          row.querySelectorAll('[data-cell]').forEach((c) => {
            if (c.dataset.score !== '') { got += Number(c.dataset.score); max += Number(c.dataset.max); }
          });
          const p = max ? Math.round((got / max) * 1000) / 10 : null;
          const badge = row.querySelector('.gb-avg');
          badge.innerHTML = p == null ? '—' : pct(p);
          badge.className = 'badge gb-avg ' + (p == null ? '' : p >= 80 ? 'ok' : p >= 65 ? 'info' : 'warn');
        };
        root.querySelectorAll('[data-cell]').forEach((cellEl) => {
          cellEl.addEventListener('click', () => {
            if (cellEl.querySelector('input')) return;
            const prev = cellEl.dataset.score;
            cellEl.classList.remove('empty');
            cellEl.innerHTML = `<input class="gb-input num" type="number" min="0" max="${cellEl.dataset.max}" value="${prev}" />`;
            const inp = cellEl.querySelector('input');
            inp.focus();
            inp.select();
            let done = false;
            const paint = () => {
              const v = cellEl.dataset.score;
              cellEl.innerHTML = v === '' ? '—' : n(Number(v));
              cellEl.classList.toggle('empty', v === '');
            };
            const finish = async () => {
              if (done) return;
              done = true;
              const val = inp.value.trim();
              if (val === '' || val === prev) { paint(); return; }
              try {
                await api('/api/teacher/gradebook/score', { method: 'POST', body: {
                  classId, studentId: cellEl.dataset.sid, title: cellEl.dataset.title,
                  max: Number(cellEl.dataset.max), date: cellEl.dataset.date, score: Number(val),
                } });
                cellEl.dataset.score = val;
                paint();
                recalc(cellEl.closest('tr'));
                toast('تم حفظ الدرجة', 'ok');
              } catch (e) {
                toast(e.message, 'err');
                paint();
              }
            };
            inp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') { e.preventDefault(); inp.blur(); }
              if (e.key === 'Escape') { done = true; paint(); }
            });
            inp.addEventListener('blur', finish);
          });
        });
        root.querySelector('#pick-class').addEventListener('change', (e) => {
          localStorage.setItem('teacher-grades-class', e.target.value);
          window.__route();
        });
        root.querySelector('#add-col').addEventListener('click', () => {
          window.UI.modal({
            title: 'تقييم جديد للفصل',
            body: `<div class="stack" style="gap:12px">
              <div class="field"><label>اسم التقييم</label><input class="input" id="c-title" placeholder="مثال: اختبار الوحدة الرابعة" /></div>
              <div class="form-grid">
                <div class="field"><label>النهاية العظمى</label><input class="input num" id="c-max" type="number" min="1" max="100" value="20" /></div>
                <div class="field"><label>التاريخ</label><input class="input" id="c-date" type="date" value="${new Date().toISOString().slice(0, 10)}" /></div>
              </div>
              <div class="small muted">${icon('lock')} التقييم بيتضاف كعمود جديد لكل طلاب ${esc(clsName)}.</div>
            </div>`,
            footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="c-save">${icon('check')} إضافة</button>`,
            onMount(m, close) {
              m.querySelector('#c-save').addEventListener('click', async () => {
                try {
                  await api('/api/teacher/gradebook/column', { method: 'POST', body: {
                    classId, title: m.querySelector('#c-title').value.trim(),
                    max: Number(m.querySelector('#c-max').value), date: m.querySelector('#c-date').value,
                  } });
                  toast('تمت إضافة التقييم', 'ok');
                  close();
                  window.__route();
                } catch (e) { toast(e.message, 'err'); }
              });
            },
          });
        });
      },
    };
  }

  /* ---------------- reports ---------------- */
  async function reports(ctx) {
    const d = await load(ctx);
    const cls = await api(`/api/teacher/class/${d.classes[0].id}`);
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">تقارير أولياء الأمور</h2><div class="small muted">تقرير مستوى، ملاحظة سلوكية، أو شكر — بيوصل لولي الأمر فورًا</div></div>
          <button class="btn" id="new-report">${icon('plus')} تقرير جديد</button></div>
        <div class="grid g2">
          <div class="card anim" style="--i:2">
            <div class="card-head"><div><h3>آخر التقارير</h3><div class="sub">${n(d.recentReports.length)} تقرير</div></div></div>
            <div class="timeline">
              ${d.recentReports.map((r) => `<div class="tl-item ${r.type}">
                <div class="tl-head"><strong>${esc(r.student || '—')}</strong>
                  <span class="badge ${r.type === 'behaviour' ? 'warn' : r.type === 'praise' ? 'ok' : 'info'}">${r.type === 'behaviour' ? 'سلوك' : r.type === 'praise' ? 'شكر' : 'أكاديمي'}</span></div>
                <div class="small muted">${fmtDate(r.date)}</div>
                <p>${esc(r.text)}</p></div>`).join('') || '<div class="empty small">مفيش تقارير لسه</div>'}
            </div>
          </div>
          <div class="card anim" style="--i:3">
            <div class="card-head"><div><h3>طلاب ${esc(d.classes[0].name)}</h3><div class="sub">اضغط لكتابة تقرير</div></div></div>
            <div class="tbl-wrap" style="max-height:520px">
              <table class="tbl"><tbody>
                ${cls.students.map((s) => `<tr><td><div class="row" style="gap:9px">${avatar(s.name, 210, 30)}<strong>${esc(s.name)}</strong></div></td>
                  <td><button class="btn sm ghost" data-rep="${s.id}" data-name="${esc(s.name)}">${icon('edit')} تقرير</button></td></tr>`).join('')}
              </tbody></table>
            </div>
          </div>
        </div>
      </div>`,
      mount(root) {
        const wire = () => root.querySelectorAll('[data-rep]').forEach((b) => b.addEventListener('click', () => reportModal(ctx, b.dataset.rep, b.dataset.name)));
        wire();
        root.querySelector('#new-report').addEventListener('click', () => {
          window.UI.modal({
            title: 'تقرير جديد',
            body: `<div class="field"><label>اختار الطالب</label><select class="input" id="rep-student">${cls.students.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>`,
            footer: `<button class="btn" id="rep-go">التالي</button>`,
            onMount(m, close) {
              m.querySelector('#rep-go').addEventListener('click', () => { close(); reportModal(ctx, m.querySelector('#rep-student').value); });
            },
          });
        });
      },
    };
  }

  function reportModal(ctx, studentId, name) {
    window.UI.modal({
      title: 'تقرير لولي أمر' + (name ? ' ' + name : ''),
      body: `<div class="stack" style="gap:12px">
        <div class="field"><label>نوع التقرير</label>
          <select class="input" id="rp-type">
            <option value="academic">تقرير مستوى أكاديمي</option>
            <option value="behaviour">ملاحظة سلوكية</option>
            <option value="praise">شكر وتقدير</option>
          </select></div>
        <div class="field"><label>العنوان</label><input class="input" id="rp-title" placeholder="مثال: تقرير مستوى – الرياضيات" /></div>
        <div class="field"><label>نص التقرير</label><textarea class="input" id="rp-text" placeholder="اكتب ملاحظاتك لولي الأمر..."></textarea></div>
      </div>`,
      footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="rp-save">${icon('send')} إرسال لولي الأمر</button>`,
      onMount(m, close) {
        m.querySelector('#rp-save').addEventListener('click', async () => {
          const body = {
            studentId, type: m.querySelector('#rp-type').value,
            title: m.querySelector('#rp-title').value.trim(), text: m.querySelector('#rp-text').value.trim(),
          };
          try {
            await api('/api/teacher/reports', { method: 'POST', body });
            toast('تم إرسال التقرير لولي الأمر', 'ok'); close(); window.__route();
          } catch (e) { toast(e.message, 'err'); }
        });
      },
    });
  }

  /* ---------------- attendance ---------------- */
  async function attendance(ctx) {
    const d = await load(ctx);
    const today = new Date().toISOString().slice(0, 10);
    const classId = d.classes[0].id;
    const data = await api(`/api/teacher/attendance?classId=${classId}&date=${today}`);
    const marks = {};
    data.students.forEach((s) => { marks[s.id] = s.status || 'present'; });

    const html = `<div class="stack">
      <div class="row between anim">
        <div><h2 style="font-size:22px">تحضير الحصص</h2><div class="small muted">سجّل حضور وغياب الطلاب — بيتحفظ فورًا</div></div>
        <div class="row">
          <select class="input" id="att-class" style="width:230px">${d.classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
          <input class="input" id="att-date" type="date" value="${today}" style="width:170px" />
        </div>
      </div>
      <div class="card anim" style="--i:2">
        <div class="row between" style="margin-bottom:12px">
          <div class="row" id="att-summary"></div>
          <button class="btn teal" id="att-save">${icon('check')} حفظ التحضير</button>
        </div>
        <div class="tbl-wrap" style="max-height:600px">
          <table class="tbl"><thead><tr><th>الطالب</th><th style="width:320px">الحالة</th></tr></thead>
          <tbody id="att-rows">${data.students.map((s) => rowHtml(s)).join('')}</tbody></table>
        </div>
      </div>
    </div>`;

    function rowHtml(s) {
      return `<tr data-sid="${s.id}"><td><div class="row" style="gap:9px">${avatar(s.name, 210, 30)}<strong>${esc(s.name)}</strong></div></td>
        <td><div class="row" style="gap:6px">
          ${[['present', 'حاضر', 'ok'], ['late', 'متأخر', 'warn'], ['absent', 'غايب', 'bad']].map(([k, l, cls]) =>
            `<button class="chip st-${k} ${marks[s.id] === k ? 'active' : ''}" data-set="${s.id}:${k}">${l}</button>`).join('')}
        </div></td></tr>`;
    }

    return {
      html,
      mount(root) {
        const summary = root.querySelector('#att-summary');
        const update = () => {
          const vals = Object.values(marks);
          summary.innerHTML = `<span class="badge ok">${n(vals.filter((v) => v === 'present').length)} حاضر</span>
            <span class="badge warn">${n(vals.filter((v) => v === 'late').length)} متأخر</span>
            <span class="badge bad">${n(vals.filter((v) => v === 'absent').length)} غايب</span>`;
        };
        const tbody = root.querySelector('#att-rows');
        // one delegated listener: re-rendering a row must not stack handlers
        tbody.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-set]');
          if (!b) return;
          const [sid, status] = b.dataset.set.split(':');
          marks[sid] = status;
          const tr = tbody.querySelector(`[data-sid="${sid}"]`);
          if (tr) tr.outerHTML = rowHtml(data.students.find((s) => s.id === sid));
          update();
        });
        update();

        root.querySelector('#att-save').addEventListener('click', async () => {
          const cls = root.querySelector('#att-class').value;
          const date = root.querySelector('#att-date').value;
          try {
            await api('/api/teacher/attendance', { method: 'POST', body: { classId: cls, date, records: marks } });
            toast('تم حفظ التحضير', 'ok');
          } catch (e) { toast(e.message, 'err'); }
        });

        const reload = async () => {
          const cls = root.querySelector('#att-class').value;
          const date = root.querySelector('#att-date').value;
          const res = await api(`/api/teacher/attendance?classId=${cls}&date=${date}`);
          data.students = res.students;
          res.students.forEach((s) => { marks[s.id] = s.status || 'present'; });
          tbody.innerHTML = res.students.map(rowHtml).join('');
          update();
        };
        root.querySelector('#att-class').addEventListener('change', reload);
        root.querySelector('#att-date').addEventListener('change', reload);
      },
    };
  }

  window.Views = window.Views || {};
  window.Views.teacher = {
    overview, classes, classDetail, homework, homeworkDetail, exams, grades, reports, attendance,
    messages: (ctx) => window.MessageView(ctx),
  };
})();
