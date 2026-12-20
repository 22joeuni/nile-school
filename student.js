'use strict';
/* الطالب */
(function () {
  const U = window.UI;
  const { icon, esc, n, pct, api, fmtDate, fmtTime, fmtDateTime, relTime, dueLabel, donut, barRow, statusBadge, toast } = U;
  const TONE = { excellent: '#0fb6a4', verygood: '#1f5ae0', good: '#7b4be0', pass: '#f5a524', weak: '#e5484d' };

  async function load(ctx) { return api('/api/student/overview'); }

  /* ---------------- overview ---------------- */
  async function overview(ctx) {
    const d = await load(ctx);
    const openExams = d.exams.filter((e) => e.state === 'open');
    const upcoming = d.exams.filter((e) => e.state === 'upcoming');
    const nextHw = d.homework.filter((h) => h.status === 'pending' || h.status === 'overdue').slice(0, 4);
    const dayInfo = d.nextSchoolDay || { isToday: true, name: '' };
    const dayRows = dayInfo.isToday ? d.timetable : ((d.week || []).find((w) => w.day === dayInfo.day) || { periods: [] }).periods;
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

    const html = `<div class="stack">
      <div class="row between anim">
        <div>
          <h2 style="font-size:23px">أهلًا ${esc(d.student.name.split(' ')[0])}</h2>
          <div class="small muted">${esc(d.student.className)} · ${fmtDate(new Date().toISOString().slice(0, 10), true)}</div>
        </div>
        <div class="row">
          <span class="pill">${icon('star')} ترتيبك ${n(d.student.rank.position)} من ${n(d.student.rank.of)}</span>
          <a class="btn ghost" href="/app/student/timetable">${icon('calendar')} الجدول الكامل</a>
        </div>
      </div>

      <div class="grid g4">
        <div class="card kpi anim hover" style="--i:1;--tone:${TONE[d.tone]};--tone-soft:${TONE[d.tone]}22">
          <div class="ico">${icon('chart')}</div>
          <div class="val num"><span data-count="${d.overall}" data-dec="1">0</span>%</div>
          <div class="lbl">المعدل العام · ${esc(d.grade)}</div>
          <div class="bar"><i style="width:${d.overall}%;background:${TONE[d.tone]}"></i></div>
        </div>
        <div class="card kpi anim hover" style="--i:2;--tone:#0fb6a4;--tone-soft:#e3faf6">
          <div class="ico">${icon('check')}</div>
          <div class="val num"><span data-count="${d.attendance.rate}" data-dec="1">0</span>%</div>
          <div class="lbl">الحضور · ${n(d.attendance.absent)} غياب</div>
          <div class="bar teal"><i style="width:${d.attendance.rate}%"></i></div>
        </div>
        <div class="card kpi anim hover" style="--i:3;--tone:#f5a524;--tone-soft:#fff5e2">
          <div class="ico">${icon('clipboard')}</div>
          <div class="val num" data-count="${d.homeworkStats.pending + d.homeworkStats.overdue}">0</div>
          <div class="lbl">واجب مطلوب منك</div>
          <div class="bar amber"><i style="width:${(d.homeworkStats.done / (d.homeworkStats.total || 1)) * 100}%"></i></div>
        </div>
        <div class="card kpi anim hover" style="--i:4;--tone:#7b4be0;--tone-soft:#f1ecff">
          <div class="ico">${icon('file')}</div>
          <div class="val num" data-count="${openExams.length}">0</div>
          <div class="lbl">امتحان متاح الآن · ${n(upcoming.length)} قادم</div>
          <div class="bar" style="--c:#7b4be0"><i style="width:${openExams.length ? 100 : 12}%;background:#7b4be0"></i></div>
        </div>
      </div>

      ${openExams.length ? openExams.slice(0, 1).map((e) => `
        <div class="card accent anim" style="--i:5;border-color:#b9cdfb;background:linear-gradient(120deg,#f7faff,#fff)">
          <div class="row between">
            <div class="row" style="gap:14px">
              <div style="width:52px;height:52px;border-radius:16px;background:var(--primary-soft);color:var(--primary);display:grid;place-items:center">${icon('file')}</div>
              <div>
                <div class="badge info">امتحان متاح دلوقتي</div>
                <h3 style="font-size:18px;margin-top:4px">${esc(e.title)}</h3>
                <div class="exam-meta"><span>${esc(e.subject.name)}</span><span>${n(e.questionCount)} أسئلة</span><span>${n(e.durationMin)} دقيقة</span><span>ينتهي ${fmtDate(e.closesAt)}</span></div>
              </div>
            </div>
            <button class="btn" data-start-exam="${e.id}">${icon('play')} ابدأ الامتحان</button>
          </div>
        </div>`).join('') : ''}

      <div class="grid g2-1">
        <div class="card anim" style="--i:6">
          <div class="card-head"><div><h3>واجبات مطلوبة منك</h3><div class="sub">${n(d.homeworkStats.overdue)} متأخر · ${n(d.homeworkStats.pending)} لسه متسلمش</div></div>
            <a class="btn ghost sm" href="/app/student/homework">كل الواجبات</a></div>
          <div class="stack" style="gap:10px">
            ${nextHw.length ? nextHw.map((h) => `
              <div class="hw-card ${h.status}">
                <div class="hw-ico">${icon(h.status === 'overdue' ? 'alert' : 'clipboard')}</div>
                <div style="flex:1;min-width:0">
                  <h4>${esc(h.title)}</h4>
                  <div class="hw-meta">
                    <span class="tag-subject" style="background:${h.subject.color}18;color:${h.subject.color}">${esc(h.subject.name)}</span>
                    <span>${h.status === 'overdue' ? `<b style="color:var(--danger)">${dueLabel(h.daysLeft)}</b>` : `التسليم ${fmtDate(h.dueDate)}`}</span>
                  </div>
                </div>
                <button class="btn sm" data-submit-hw="${h.id}">${icon('upload')} سلّم</button>
              </div>`).join('') : '<div class="empty small">مفيش واجبات مطلوبة — برافو</div>'}
          </div>
        </div>
        <div class="card anim" style="--i:7">
          <div class="card-head"><div><h3>جدول ${dayInfo.isToday ? 'النهاردة' : dayInfo.name}</h3><div class="sub">${dayInfo.isToday ? 'حسب توقيت المدرسة' : 'أول يوم دراسي'}</div></div></div>
          <div class="stack" style="gap:0">
            ${dayRows.map((t) => {
              const [fh, fm] = t.time.from.split(':').map(Number);
              const [th, tm] = t.time.to.split(':').map(Number);
              const start = fh * 60 + fm, end = th * 60 + tm;
              const live = dayInfo.isToday && nowMin >= start && nowMin < end;
              return `<div class="list-item">
                <div class="li-ico" style="background:${t.subject.color}18;color:${t.subject.color}">${icon(t.subject.icon || 'book')}</div>
                <div class="grow"><strong>${esc(t.subject.name)} ${live ? '<span class="badge info" style="margin-inline-start:6px">دلوقتي</span>' : ''}</strong><span class="small muted">${esc(t.teacher)}</span></div>
                <span class="small num" style="color:var(--ink-3)">${t.time.from} – ${t.time.to}</span>
              </div>`;
            }).join('') || '<div class="empty small">إجازة</div>'}
          </div>
        </div>
      </div>

      <div class="card anim" style="--i:8">
        <div class="card-head"><div><h3>آخر الدرجات</h3><div class="sub">أحدث التقييمات في كل المواد</div></div>
          <a class="btn ghost sm" href="/app/student/grades">كل الدرجات</a></div>
        <div class="grid g3" style="gap:12px">
          ${d.subjects.slice(0, 6).map((s) => {
            const last = s.items[s.items.length - 1];
            return `<div style="border:1px solid var(--line);border-radius:14px;padding:12px">
              <div class="row between"><div class="subject-name" style="font-size:12.5px"><span class="subject-dot" style="background:${s.subject.color}"></span>${esc(s.subject.name)}</div>
              <strong class="num" style="color:${s.subject.color}">${last.score}/${last.max}</strong></div>
              <div class="small muted" style="margin-top:2px">${esc(last.title)}</div>
              <div class="bar mt6"><i style="width:${(last.score / last.max) * 100}%;background:${s.subject.color}"></i></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;

    return { html, mount: (root) => { wireHomework(root, ctx); wireExams(root, ctx); } };
  }

  /* ---------------- timetable ---------------- */
  async function timetable(ctx) {
    const d = await load(ctx);
    const todayIdx = new Date().getDay();
    const html = `<div class="stack">
      <div class="row between anim">
        <div><h2 style="font-size:22px">جدول الحصص الأسبوعي</h2><div class="small muted">${esc(d.student.className)} · ${esc(ctx.boot.term)}</div></div>
        <div class="legend"><span><i style="background:var(--primary-soft);border:1px solid #b9cdfb"></i>حصة النهاردة</span></div>
      </div>
      <div class="card pad-0 anim" style="--i:2;padding:14px">
        <table class="tt">
          <thead><tr><th style="width:74px">الحصة</th>${d.week.map((w) => `<th>${w.name}</th>`).join('')}</tr></thead>
          <tbody>
            ${[0, 1, 2, 3, 4, 5, 6].map((p) => `<tr>
              <td><div style="font-size:11.5px;font-weight:800;color:var(--ink-3);text-align:center">${p + 1}<div style="font-weight:600;font-size:9.5px">${d.week[0].periods[p] ? d.week[0].periods[p].time.from : ''}</div></div></td>
              ${d.week.map((w) => {
                const cell = w.periods[p];
                if (!cell) return '<td><div class="tt-slot empty"></div></td>';
                const isToday = w.day === todayIdx;
                return `<td><div class="tt-slot ${isToday ? 'now' : ''}" style="border-inline-start:3px solid ${cell.subject.color}">
                  <span class="s">${esc(cell.subject.name)}</span><span class="t">${esc(cell.teacher)}</span>
                  <span class="t num">${cell.time.from}–${cell.time.to}</span></div></td>`;
              }).join('')}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="grid g3">
        ${d.subjects.slice(0, 6).map((s, i) => `<div class="card anim hover" style="--i:${i + 3}">
          <div class="row between"><div class="subject-name"><span class="subject-dot" style="background:${s.subject.color}"></span>${esc(s.subject.name)}</div>
            <span class="badge" style="background:${s.subject.color}18;color:${s.subject.color}">${esc(s.grade)}</span></div>
          <div class="bar mt10"><i style="width:${s.pct}%;background:${s.subject.color}"></i></div>
          <div class="small muted mt6">${n(s.score)} من ${n(s.max)} درجة</div>
        </div>`).join('')}
      </div>
    </div>`;
    return { html };
  }

  /* ---------------- homework ---------------- */
  async function homework(ctx) {
    const d = await load(ctx);
    const groups = [
      { key: 'todo', label: 'مطلوب منك', items: d.homework.filter((h) => h.status === 'pending' || h.status === 'overdue') },
      { key: 'submitted', label: 'تم تسليمه', items: d.homework.filter((h) => h.status === 'submitted') },
      { key: 'graded', label: 'مصحح', items: d.homework.filter((h) => h.status === 'graded') },
    ];
    const html = `<div class="stack">
      <div class="row between anim">
        <div><h2 style="font-size:22px">واجباتك</h2><div class="small muted">${n(d.homeworkStats.done)} مسلّم من ${n(d.homeworkStats.total)} · ${n(d.homeworkStats.overdue)} متأخر</div></div>
        <div class="row">
          ${groups.map((g) => `<span class="badge ${g.key === 'todo' ? 'warn' : g.key === 'graded' ? 'ok' : 'info'}">${g.label} · ${n(g.items.length)}</span>`).join('')}
        </div>
      </div>
      ${groups.map((g, gi) => g.items.length ? `<div class="card anim" style="--i:${gi + 2}">
        <div class="card-head"><div><h3>${g.label}</h3><div class="sub">${n(g.items.length)} واجب</div></div></div>
        <div class="stack" style="gap:10px">
          ${g.items.map((h) => `<div class="hw-card ${h.status}">
            <div class="hw-ico">${icon(h.status === 'graded' ? 'check' : h.status === 'overdue' ? 'alert' : 'clipboard')}</div>
            <div style="flex:1;min-width:0">
              <div class="row between"><h4>${esc(h.title)}</h4>${statusBadge(h.status)}</div>
              <p class="small muted" style="margin-top:2px">${esc(h.description)}</p>
              <div class="hw-meta">
                <span class="tag-subject" style="background:${h.subject.color}18;color:${h.subject.color}">${esc(h.subject.name)}</span>
                <span>${esc(h.teacher)}</span>
                <span>التسليم ${fmtDate(h.dueDate)}</span>
                ${h.status === 'overdue' ? `<span style="color:var(--danger)"><b>${dueLabel(h.daysLeft)}</b></span>` : ''}
                ${h.submission && h.submission.score != null ? `<span><b>الدرجة ${h.submission.score}/${h.maxScore}</b></span>` : ''}
              </div>
              ${h.submission ? `<div class="small" style="margin-top:8px;background:#f7f9fe;padding:8px 11px;border-radius:10px">
                ${h.submission.text ? `<b>حلك:</b> ${esc(h.submission.text)}` : '<b>حلك:</b> مرفق'}
                ${h.submission.file ? `<a class="attach" href="${h.submission.file.url || '/uploads/' + h.submission.file.stored}" target="_blank" rel="noopener">${icon('file')} <bdi>${esc(h.submission.file.name)}</bdi></a>` : ''}
                ${h.submission.feedback ? `<div style="margin-top:4px;color:#0c8a6b"><b>ملاحظة المدرس:</b> ${esc(h.submission.feedback)}</div>` : ''}
              </div>` : ''}
            </div>
            ${h.status === 'pending' || h.status === 'overdue' ? `<button class="btn sm" data-submit-hw="${h.id}">${icon('upload')} سلّم الواجب</button>` : ''}
          </div>`).join('')}
        </div>
      </div>` : '').join('')}
    </div>`;
    return { html, mount: (root) => wireHomework(root, ctx) };
  }

  function wireHomework(root, ctx) {
    root.querySelectorAll('[data-submit-hw]').forEach((b) => b.addEventListener('click', async () => {
      const hw = (ctx.__lastHomework || []).find((h) => h.id === b.dataset.submitHw);
      openSubmit(b.dataset.submitHw, hw);
    }));
    async function openSubmit(id, hw) {
      const d = await load(ctx);
      const item = d.homework.find((h) => h.id === id);
      window.UI.modal({
        title: 'تسليم الواجب',
        body: `<div class="stack" style="gap:12px">
          <div class="card" style="box-shadow:none;background:#f8fafe">
            <strong>${esc(item.title)}</strong>
            <div class="small muted">${esc(item.subject.name)} · ${esc(item.teacher)} · التسليم ${fmtDate(item.dueDate)}</div>
            <p class="small mt6">${esc(item.description)}</p>
          </div>
          <div class="field"><label>حل الواجب</label>
            <textarea class="input" id="hw-text" placeholder="اكتب حلك هنا...">${item.submission && item.submission.text ? esc(item.submission.text) : ''}</textarea></div>
          <div class="field"><label>مرفق الحل (اختياري)</label>
            <label class="drop" for="hw-file">${icon('upload')} <span>ارفع صورة أو PDF للحل</span></label>
            <input type="file" id="hw-file" accept="image/png,image/jpeg,image/webp,application/pdf" hidden>
            <div class="small muted" id="hw-file-name" style="margin-top:6px">${item.submission && item.submission.file ? `المرفق الحالي: ${esc(item.submission.file.name)}` : 'أقصى حجم 4 ميجا'}</div></div>
          <div class="small muted">${icon('lock')} التسليم بيتسجل باسمك وبيوصل للمدرس فورًا.</div>
        </div>`,
        footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="hw-send">${icon('send')} تسليم</button>`,
        onMount(m, close) {
          let picked = null;
          const input = m.querySelector('#hw-file');
          const nameEl = m.querySelector('#hw-file-name');
          input.addEventListener('change', () => {
            const f = input.files && input.files[0];
            if (!f) { picked = null; return; }
            if (f.size > 4 * 1024 * 1024) { toast('الملف أكبر من 4 ميجا', 'err'); input.value = ''; return; }
            const rd = new FileReader();
            rd.onload = () => {
              picked = { name: f.name, type: f.type, data: rd.result };
              nameEl.innerHTML = `${icon('check')} <bdi>${esc(f.name)}</bdi> · ${(f.size / 1024 / 1024).toFixed(2)} ميجا`;
              nameEl.style.color = 'var(--teal)';
            };
            rd.readAsDataURL(f);
          });
          m.querySelector('#hw-send').addEventListener('click', async () => {
            const text = m.querySelector('#hw-text').value.trim();
            if (text.length < 3 && !picked) return toast('اكتب الحل أو ارفع صورة للحل', 'err');
            const btn = m.querySelector('#hw-send');
            btn.disabled = true;
            try {
              await api(`/api/student/homework/${id}/submit`, { method: 'POST', body: { text, file: picked } });
              toast('تم تسليم الواجب', 'ok');
              close();
              window.__route();
            } catch (e) { toast(e.message, 'err'); btn.disabled = false; }
          });
        },
      });
    }
  }

  /* ---------------- exams ---------------- */
  async function exams(ctx) {
    const d = await load(ctx);
    const open = d.exams.filter((e) => e.state === 'open');
    const upcoming = d.exams.filter((e) => e.state === 'upcoming');
    const done = d.exams.filter((e) => e.state === 'done' || e.state === 'closed');
    const card = (e) => `
      <div class="exam-card ${e.state} anim">
        <div class="row between">
          <div class="row" style="gap:10px">
            <span class="tag-subject" style="background:${e.subject.color}18;color:${e.subject.color}">${esc(e.subject.name)}</span>
            ${statusBadge(e.state)}
          </div>
          <span class="small muted">${n(e.durationMin)} دقيقة</span>
        </div>
        <h4>${esc(e.title)}</h4>
        <div class="exam-meta">
          <span>${icon('file')} ${n(e.questionCount)} سؤال</span>
          <span>${icon('star')} ${n(e.maxScore)} درجة</span>
          <span>${icon('calendar')} ${fmtDate(e.opensAt)} — ${fmtDate(e.closesAt)}</span>
        </div>
        ${e.state === 'done' ? `<div class="row between"><span class="badge ${e.attempt.score / e.maxScore >= 0.5 ? 'ok' : 'bad'}">نتيجتك <span class="num">${n(e.attempt.score)} / ${n(e.maxScore)}</span></span>
          <a class="btn ghost sm" href="/app/student/exam/${e.id}/result">${icon('eye')} راجع إجاباتك</a></div>` : ''}
        ${e.state === 'open' ? `<button class="btn block" data-start-exam="${e.id}">${icon('play')} ابدأ الامتحان</button>` : ''}
        ${e.state === 'upcoming' ? `<div class="small muted">${icon('clock')} يفتح ${fmtDate(e.opensAt)}</div>` : ''}
      </div>`;

    const html = `<div class="stack">
      <div class="row between anim">
        <div><h2 style="font-size:22px">الامتحانات الإلكترونية</h2><div class="small muted">امتحان بمؤقت، وتسليم، ونتيجة فورية بتصحيح تلقائي</div></div>
        <div class="row">${open.length ? `<span class="badge ok">${n(open.length)} متاح الآن</span>` : ''}</div>
      </div>
      ${open.length ? `<div><h3 style="font-size:15px;margin-bottom:10px">متاح الآن</h3><div class="grid g2">${open.map(card).join('')}</div></div>` : ''}
      ${upcoming.length ? `<div><h3 style="font-size:15px;margin-bottom:10px">امتحانات قادمة</h3><div class="grid g2">${upcoming.map(card).join('')}</div></div>` : ''}
      ${done.length ? `<div><h3 style="font-size:15px;margin-bottom:10px">خلصت</h3><div class="grid g2">${done.map(card).join('')}</div></div>` : ''}
      ${!d.exams.length ? '<div class="card"><div class="empty">مفيش امتحانات</div></div>' : ''}
    </div>`;
    return { html, mount: (root) => wireExams(root, ctx) };
  }

  function wireExams(root, ctx) {
    root.querySelectorAll('[data-start-exam]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.startExam;
      window.UI.modal({
        title: 'تأكيد بدء الامتحان',
        body: `<div class="stack" style="gap:10px">
          <p>الامتحان بيبدأ وقته أول ما تضغط «ابدأ»، والمؤقت مش بيقف.</p>
          <div class="card" style="box-shadow:none;background:#fff8e8;border-color:#ffe0a3">
            <div class="small"><b>قبل ما تبدأ:</b></div>
            <ul class="small" style="margin:6px 0 0;padding-inline-start:18px;color:var(--ink-2)">
              <li>كل سؤال له إجابة واحدة صحيحة.</li>
              <li>لو الوقت خلص، الامتحان بيتسلّم تلقائيًا بكل اللي اخترته.</li>
              <li>النتيجة بتظهر فورًا بعد التسليم.</li>
            </ul>
          </div>
        </div>`,
        footer: `<button class="btn ghost" data-close>إلغاء</button><button class="btn" id="go-exam">${icon('play')} ابدأ دلوقتي</button>`,
        onMount(m, close) {
          m.querySelector('#go-exam').addEventListener('click', async () => {
            try {
              await api(`/api/student/exam/${id}/start`, { method: 'POST' });
              close();
              window.__go(`/app/student/exam/${id}`);
            } catch (e) { toast(e.message, 'err'); }
          });
        },
      });
    }));
  }

  /* ---------------- exam runner ---------------- */
  async function exam(ctx) {
    const id = ctx.sub;
    const data = await api(`/api/student/exam/${id}/start`, { method: 'POST' });
    const answers = { ...(data.answers || {}) };
    const endsAt = new Date(data.endsAt).getTime();

    const html = `<div class="exam-shell stack">
      <div class="exam-timer" id="timer">
        <div style="display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.12)">${icon('clock')}</div>
        <div style="flex:1">
          <div style="font-size:12.5px;opacity:.75">${esc(data.exam.subject.name)} · ${esc(data.exam.title)}</div>
          <div class="small" style="opacity:.9" id="timer-note">الوقت المتبقي</div>
        </div>
        <div class="clock" id="clock">--:--</div>
      </div>

      <div class="card anim" style="--i:1;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap">
        <div>
          <strong>${esc(data.exam.title)}</strong>
          <div class="small muted">${esc(data.exam.description || '')}</div>
        </div>
        <div class="row">
          <span class="badge info">${n(data.exam.questions.length)} سؤال</span>
          <span class="badge">${n(data.durationMin)} دقيقة</span>
          <span class="badge" id="answered-badge"><span class="num">0 / ${n(data.exam.questions.length)}</span> تمت الإجابة</span>
        </div>
      </div>

      <div class="stack" style="gap:14px">
        ${data.exam.questions.map((q, i) => `
          <div class="q-card anim" style="--i:${i + 2}" data-q="${q.id}">
            <div class="q-head">
              <div class="q-num">${n(q.n)}</div>
              <div style="flex:1"><div class="q-text">${esc(q.text)}</div>
                <div class="small muted">${n(q.points)} درجات</div></div>
            </div>
            <div class="options">
              ${q.options.map((o, oi) => `<button class="option ${answers[q.id] === oi ? 'sel' : ''}" data-qid="${q.id}" data-opt="${oi}">
                <span class="o-key">${'أبجد'[oi] || oi + 1}</span><span>${esc(o)}</span></button>`).join('')}
            </div>
          </div>`).join('')}
      </div>

      <div class="card anim" style="--i:12;position:sticky;bottom:14px;box-shadow:var(--shadow-md);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div class="small muted">${icon('lock')} إجاباتك بتتسجل لحظة اختيارك</div>
        <button class="btn" id="submit-exam" style="min-width:190px">${icon('send')} تسليم الامتحان</button>
      </div>
    </div>`;

    async function mount(root) {
      const clock = root.querySelector('#clock');
      const timerEl = root.querySelector('#timer');
      const badge = root.querySelector('#answered-badge');
      const total = data.exam.questions.length;

      const updateBadge = () => {
        badge.innerHTML = `<span class="num">${Object.keys(answers).filter((k) => answers[k] !== undefined).length} / ${total}</span> تمت الإجابة`;
      };
      updateBadge();

      root.querySelectorAll('.option').forEach((o) => o.addEventListener('click', () => {
        const qid = o.dataset.qid;
        answers[qid] = Number(o.dataset.opt);
        root.querySelectorAll(`[data-qid="${qid}"]`).forEach((x) => x.classList.toggle('sel', Number(x.dataset.opt) === answers[qid]));
        updateBadge();
      }));

      const tick = () => {
        const left = Math.max(0, endsAt - Date.now());
        const m = Math.floor(left / 60000);
        const s = Math.floor((left % 60000) / 1000);
        clock.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        timerEl.classList.toggle('warn', left < 5 * 60000 && left >= 60000);
        timerEl.classList.toggle('crit', left < 60000);
        if (left <= 0) { clearInterval(iv); doSubmit(true); }
      };
      const iv = setInterval(tick, 1000);
      tick();

      async function doSubmit(auto = false) {
        const res = await api(`/api/student/exam/${id}/submit`, { method: 'POST', body: { answers } });
        clearInterval(iv);
        showResult(root, res, data.exam, auto);
      }

      root.querySelector('#submit-exam').addEventListener('click', () => {
        const answered = Object.keys(answers).length;
        window.UI.modal({
          title: 'تسليم الامتحان',
          body: `<p>جاوبت على <b>${n(answered)}</b> من <b>${n(total)}</b> سؤال. بعد التسليم مش هتقدر تعدّل.</p>`,
          footer: `<button class="btn ghost" data-close>لسه هكمل</button><button class="btn teal" id="confirm-submit">${icon('check')} سلّم وخلاص</button>`,
          onMount(m, close) {
            m.querySelector('#confirm-submit').addEventListener('click', async () => { close(); await doSubmit(false); });
          },
        });
      });
      window.__cleanup = () => clearInterval(iv);
    }
    return { html, mount };
  }

  function showResult(root, res, exam, auto) {
    const pass = res.pct >= 50;
    const color = res.pct >= 80 ? '#0fb6a4' : res.pct >= 50 ? '#1f5ae0' : '#e5484d';
    root.innerHTML = `<div class="exam-shell stack">
      <div class="card anim center" style="--i:1">
        ${auto ? '<div class="badge warn">الوقت خلص — اتسلّم تلقائيًا</div>' : '<div class="badge ok">تم تسليم الامتحان</div>'}
        <div class="score-ring mt16">
          <svg width="168" height="168">
            <circle cx="84" cy="84" r="72" fill="none" stroke="#eef1f8" stroke-width="14"/>
            <circle cx="84" cy="84" r="72" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round"
              stroke-dasharray="${2 * Math.PI * 72}" stroke-dashoffset="${2 * Math.PI * 72}" data-target="${2 * Math.PI * 72 * (1 - res.pct / 100)}"/>
          </svg>
          <div class="inner"><div><strong class="num" style="color:${color}">${n(res.pct)}%</strong><span>${n(res.score)} من ${n(res.maxScore)}</span></div></div>
        </div>
        <h2 style="font-size:22px">${pass ? 'مبروك، نجحت!' : 'محتاج مراجعة'}</h2>
        <p class="muted">${esc(exam.title)} · ${esc(exam.subject.name)}</p>
        <div class="row mt16" style="justify-content:center">
          <a class="btn ghost" href="/app/student/exams">${icon('arrow')} رجوع للامتحانات</a>
          <a class="btn soft" href="/app/student/grades">${icon('chart')} درجاتي</a>
        </div>
      </div>
      <div class="card anim" style="--i:2">
        <div class="card-head"><div><h3>مراجعة الإجابات</h3><div class="sub">الإجابة الصح خضراء، واختيارك الغلط أحمر</div></div></div>
        <div class="stack" style="gap:12px">
          ${res.review.map((q, i) => `<div class="q-card" style="box-shadow:none;background:#fbfcff">
            <div class="q-head"><div class="q-num">${n(i + 1)}</div><div style="flex:1"><div class="q-text">${esc(q.text)}</div></div>
              <span class="badge ${q.isCorrect ? 'ok' : 'bad'}">${q.isCorrect ? q.points : 0} من ${q.points}</span></div>
            <div class="options">
              ${q.options.map((o, oi) => {
                const cls = oi === q.correct ? 'correct' : oi === q.picked ? 'wrong' : '';
                return `<div class="option ${cls}"><span class="o-key">${'أبجد'[oi] || oi + 1}</span><span>${esc(o)}</span>
                  ${oi === q.correct ? `<span style="margin-inline-start:auto">${icon('check')}</span>` : oi === q.picked ? `<span style="margin-inline-start:auto">${icon('x')}</span>` : ''}</div>`;
              }).join('')}
            </div>
          </div>`).join('')}
        </div>
      </div>
    </div>`;
    window.UI.hydrate(root);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function examResult(ctx) {
    const res = await api(`/api/student/exam/${ctx.sub}/result`);
    const container = document.createElement('div');
    const html = `<div class="exam-shell stack" id="res-holder"></div>`;
    return {
      html,
      mount(root) { showResult(root.querySelector('#res-holder'), res, res.exam, false); },
    };
  }

  /* ---------------- grades ---------------- */
  async function grades(ctx) {
    const d = await load(ctx);
    return {
      html: `<div class="stack">
        <div class="row between anim"><div><h2 style="font-size:22px">درجاتك</h2><div class="small muted">${esc(d.student.className)} · ${esc(ctx.boot.term)}</div></div>
          <span class="pill">${icon('star')} الترتيب ${n(d.student.rank.position)} من ${n(d.student.rank.of)}</span></div>
        <div class="grid g1-2">
          <div class="card center anim" style="--i:2">
            <div class="card-head"><div><h3>المعدل العام</h3><div class="sub">${esc(d.grade)}</div></div></div>
            <div style="display:flex;justify-content:center">${donut(d.overall, { size: 168, stroke: 14, color: TONE[d.tone], label: `<span class="num">${d.overall}%</span>`, sub: d.grade })}</div>
            <div class="mt16">
              <div class="kv"><span>إجمالي الدرجات</span><strong class="num">${n(d.subjects.reduce((a, s) => a + s.score, 0))} / ${n(d.subjects.reduce((a, s) => a + s.max, 0))}</strong></div>
              <div class="kv"><span>أعلى مادة</span><strong>${esc(d.subjects[0].subject.name)} · ${d.subjects[0].pct}%</strong></div>
              <div class="kv"><span>أقل مادة</span><strong>${esc(d.subjects[d.subjects.length - 1].subject.name)} · ${d.subjects[d.subjects.length - 1].pct}%</strong></div>
            </div>
          </div>
          <div class="card anim" style="--i:3">
            <div class="card-head"><div><h3>المواد</h3><div class="sub">اضغط على المادة لعرض التقييمات</div></div></div>
            <div class="stack" style="gap:6px">
              ${d.subjects.map((s, i) => `<details ${i === 0 ? 'open' : ''}>
                <summary style="list-style:none;cursor:pointer;display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center;padding:9px 0">
                  <div class="subject-name"><span class="subject-dot" style="background:${s.subject.color}"></span>${esc(s.subject.name)}</div>
                  <div class="row" style="gap:8px"><span class="badge" style="background:${s.subject.color}18;color:${s.subject.color}">${esc(s.grade)}</span><strong class="num">${s.score}/${s.max}</strong></div>
                  <div class="bar" style="grid-column:1/-1"><i style="width:${s.pct}%;background:${s.subject.color};--d:${i * 60}ms"></i></div>
                </summary>
                <div style="padding:4px 0 10px 18px">${s.items.map((it) => `<div class="kv"><span>${esc(it.title)} · ${fmtDate(it.date)}</span><strong class="num">${it.score} / ${it.max}</strong></div>`).join('')}</div>
              </details>`).join('')}
            </div>
          </div>
        </div>
      </div>`,
    };
  }

  /* ---------------- attendance ---------------- */
  async function attendance(ctx) {
    const d = await load(ctx);
    const att = d.attendance;
    const recent = (att.recent || []).slice(0, 60).reverse();
    return {
      html: `<div class="stack">
        <div class="grid g3">
          <div class="card kpi anim" style="--i:1;--tone:#0fb6a4;--tone-soft:#e3faf6"><div class="ico">${icon('check')}</div>
            <div class="val num"><span data-count="${att.rate}" data-dec="1">0</span>%</div><div class="lbl">نسبة الحضور</div></div>
          <div class="card kpi anim" style="--i:2;--tone:#e5484d;--tone-soft:#feecec"><div class="ico">${icon('x')}</div>
            <div class="val num" data-count="${att.absent}">0</div><div class="lbl">أيام غياب</div></div>
          <div class="card kpi anim" style="--i:3;--tone:#f5a524;--tone-soft:#fff5e2"><div class="ico">${icon('clock')}</div>
            <div class="val num" data-count="${att.late}">0</div><div class="lbl">مرات تأخير</div></div>
        </div>
        <div class="card anim" style="--i:4">
          <div class="card-head"><div><h3>سجل الحضور</h3><div class="sub">آخر ${n(recent.length)} يوم دراسي</div></div>
            <div class="legend"><span><i style="background:#b9ebdf"></i>حاضر</span><span><i style="background:#ffd89b"></i>متأخر</span><span><i style="background:#f8b7b9"></i>غايب</span></div></div>
          <div class="att-grid">${recent.map((r) => `<div class="att-cell ${r.status}" title="${fmtDate(r.date)}"></div>`).join('')}</div>
        </div>
      </div>`,
    };
  }

  window.Views = window.Views || {};
  window.Views.student = { overview, timetable, homework, exams, exam, examResult, grades, attendance };
})();
