/* مدرسة النيل — المتصفح بيشغّل نفس منطق السيرفر بدل الـ API */
(function () {
  'use strict';
  var DEFS = {}, CACHE = {};

  function __def(name, fn) { DEFS[name] = fn; }
  function require(name) {
    var k = String(name).replace(/^\.\//, '');
    if (CACHE[k]) return CACHE[k].exports;
    if (SHIMS[k]) return SHIMS[k];
    var def = DEFS[k];
    if (!def) throw new Error('module not found: ' + name);
    var mod = { exports: {} };
    CACHE[k] = mod;
    def(mod, mod.exports, require);
    return mod.exports;
  }

  var TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'application/pdf': '.pdf' };
  var MAX_BYTES = 2 * 1024 * 1024;

  var SHIMS = {
    crypto: {
      randomBytes: function (n) {
        var b = new Uint8Array(n);
        (window.crypto || window.msCrypto).getRandomValues(b);
        var s = '';
        for (var i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, '0');
        return { toString: function () { return s; } };
      },
    },
    runtime: {
      saveUpload: function (opts) {
        var ext = TYPES[opts.type];
        if (!ext) { var e1 = new Error('نوع الملف مش مدعوم — صورة أو PDF بس'); e1.status = 400; throw e1; }
        var data = String(opts.data || '');
        var b64 = data.split(',').pop();
        var bytes = Math.floor(b64.length * 3 / 4);
        if (!bytes) { var e2 = new Error('الملف فاضي'); e2.status = 400; throw e2; }
        if (bytes > MAX_BYTES) { var e3 = new Error('الملف أكبر من 2 ميجا في النسخة التجريبية'); e3.status = 400; throw e3; }
        return { name: String(opts.name || 'حل الواجب').slice(0, 120), type: opts.type, size: bytes, stored: opts.id + ext, url: data };
      },
    },
  };

__def("helpers", function (module, exports, require) {
'use strict';
// Shared read helpers: turn the raw store rows into the shapes the dashboards need.

const PERIODS = [
  { p: 1, from: '08:00', to: '08:45' }, { p: 2, from: '08:50', to: '09:35' },
  { p: 3, from: '09:40', to: '10:25' }, { p: 4, from: '10:45', to: '11:30' },
  { p: 5, from: '11:35', to: '12:20' }, { p: 6, from: '12:25', to: '13:10' },
  { p: 7, from: '13:15', to: '14:00' },
];

const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function todayIso(d = new Date()) {
  const tz = new Date(d.getTime() + 2 * 3600 * 1000); // Africa/Cairo (EET, no DST in 2026)
  return tz.toISOString().slice(0, 10);
}

function dayIndex(dateIso) {
  // 0 = Sunday ... 6 = Saturday
  return new Date(dateIso + 'T09:00:00+02:00').getDay();
}

function schoolDayIndex(dateIso) {
  const d = dayIndex(dateIso);
  if (d === 0) return 0; // الأحد
  if (d >= 1 && d <= 4) return d; // الاثنين..الخميس
  return null; // الجمعة والسبت إجازة
}

function gradeLabel(pct) {
  if (pct >= 90) return { label: 'ممتاز', tone: 'excellent' };
  if (pct >= 80) return { label: 'جيد جدًا', tone: 'verygood' };
  if (pct >= 65) return { label: 'جيد', tone: 'good' };
  if (pct >= 50) return { label: 'مقبول', tone: 'pass' };
  return { label: 'ضعيف', tone: 'weak' };
}

function makeHelpers(db) {
  const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
  const idx = {
    students: byId(db.students), classes: byId(db.classes), subjects: byId(db.subjects),
    teachers: byId(db.teachers), parents: byId(db.parents), users: byId(db.users),
    exams: byId(db.exams), homework: byId(db.homework),
  };

  const className = (id) => (idx.classes[id] || {}).name || '';
  const subject = (id) => idx.subjects[id] || { id, name: '—', color: '#888' };
  const teacher = (id) => idx.teachers[id] || { id, name: '—' };
  const student = (id) => idx.students[id];

  function subjectTotals(studentId) {
    const rows = db.assessments.filter((a) => a.studentId === studentId);
    const bySub = {};
    rows.forEach((a) => {
      const s = bySub[a.subjectId] || (bySub[a.subjectId] = { subjectId: a.subjectId, score: 0, max: 0, items: [] });
      s.score += a.score; s.max += a.max;
      s.items.push({ title: a.title, score: a.score, max: a.max, date: a.date, type: a.type });
    });
    return Object.values(bySub).map((s) => {
      const pct = s.max ? Math.round((s.score / s.max) * 1000) / 10 : 0;
      const g = gradeLabel(pct);
      return { ...s, subject: subject(s.subjectId), pct, grade: g.label, tone: g.tone };
    }).sort((a, b) => b.pct - a.pct);
  }

  function attendanceStats(studentId, days = 60) {
    const rows = db.attendance.filter((a) => a.studentId === studentId).slice(-days);
    const present = rows.filter((r) => r.status === 'present').length;
    const late = rows.filter((r) => r.status === 'late').length;
    const absent = rows.filter((r) => r.status === 'absent').length;
    const rate = rows.length ? Math.round(((present + late) / rows.length) * 1000) / 10 : 100;
    return { days: rows.length, present, late, absent, rate, recent: rows.slice(-60).reverse() };
  }

  function homeworkFor(studentId) {
    const st = idx.students[studentId];
    if (!st) return [];
    const list = db.homework.filter((h) => h.classId === st.classId);
    const today = todayIso();
    return list.map((h) => {
      const sub = db.submissions.find((s) => s.homeworkId === h.id && s.studentId === studentId);
      let status = 'pending';
      if (sub) status = sub.status === 'graded' ? 'graded' : 'submitted';
      else if (h.dueDate < today) status = 'overdue';
      return {
        id: h.id, title: h.title, description: h.description, dueDate: h.dueDate,
        subject: subject(h.subjectId), teacher: teacher(h.teacherId).name, maxScore: h.maxScore,
        status, submission: sub ? { id: sub.id, text: sub.text, submittedAt: sub.submittedAt, score: sub.score, feedback: sub.feedback, status: sub.status, file: sub.file || null } : null,
        daysLeft: Math.round((new Date(h.dueDate + 'T23:59:00+02:00') - new Date(today + 'T00:00:00+02:00')) / 86400000),
      };
    }).sort((a, b) => (a.dueDate < b.dueDate ? 1 : -1));
  }

  function feeSummary(studentId) {
    const rows = db.fees.filter((f) => f.studentId === studentId);
    const total = rows.reduce((s, f) => s + f.amount, 0);
    const paid = rows.reduce((s, f) => s + (f.paid ? f.amount : 0), 0);
    return { items: rows, total, paid, remaining: total - paid, pct: total ? Math.round((paid / total) * 100) : 0 };
  }

  function examState(exam, studentId) {
    const today = todayIso();
    const attempt = studentId ? db.attempts.filter((a) => a.examId === exam.id && a.studentId === studentId).sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0] : null;
    let state = 'closed';
    if (!exam.published) state = 'draft';
    else if (today < exam.opensAt) state = 'upcoming';
    else if (today > exam.closesAt) state = 'closed';
    else state = 'open';
    if (attempt && attempt.submittedAt) state = 'done';
    return {
      ...exam, state, attempt: attempt || null,
      questionCount: (exam.questions || []).length,
      maxScore: (exam.questions || []).reduce((s, q) => s + (q.points || 0), 0),
      subject: subject(exam.subjectId), className: className(exam.classId),
    };
  }

  function todayTimetable(classId, date = todayIso()) {
    const d = schoolDayIndex(date);
    const rows = db.timetable.filter((t) => t.classId === classId && t.day === d).sort((a, b) => a.period - b.period);
    return rows.map((r) => ({
      ...r, subject: subject(r.subjectId), teacher: teacher(r.teacherId).name,
      time: PERIODS[r.period - 1],
    }));
  }

  function weekTimetable(classId) {
    const out = [];
    for (let d = 0; d < 5; d++) {
      const rows = db.timetable.filter((t) => t.classId === classId && t.day === d).sort((a, b) => a.period - b.period);
      out.push({
        day: d, name: DAY_NAMES[d],
        periods: rows.map((r) => ({ ...r, subject: subject(r.subjectId), teacher: teacher(r.teacherId).name, time: PERIODS[r.period - 1] })),
      });
    }
    return out;
  }

  function nextSchoolDay() {
    const today = todayIso();
    const d = schoolDayIndex(today);
    if (d !== null) return { day: d, name: DAY_NAMES[d], isToday: true };
    return { day: 0, name: DAY_NAMES[0], isToday: false };
  }

  function studentSummary(studentId) {
    const st = idx.students[studentId];
    if (!st) return null;
    const subjects = subjectTotals(studentId);
    const overall = subjects.length ? Math.round(subjects.reduce((s, x) => s + x.pct, 0) / subjects.length * 10) / 10 : 0;
    const att = attendanceStats(studentId);
    const hw = homeworkFor(studentId);
    const fees = feeSummary(studentId);
    const g = gradeLabel(overall);
    const reports = db.reports.filter((r) => r.studentId === studentId).sort((a, b) => (a.date < b.date ? 1 : -1))
      .map((r) => ({ ...r, teacher: teacher(r.teacherId).name }));
    return {
      student: {
        id: st.id, name: st.name, code: st.code, classId: st.classId, className: className(st.classId),
        guardianName: st.guardianName, joinedAt: st.joinedAt,
        rank: rankInClass(studentId),
      },
      subjects, overall, grade: g.label, tone: g.tone, attendance: att, homework: hw,
      fees, reports,
      homeworkStats: {
        total: hw.length,
        done: hw.filter((h) => h.status === 'submitted' || h.status === 'graded').length,
        pending: hw.filter((h) => h.status === 'pending').length,
        overdue: hw.filter((h) => h.status === 'overdue').length,
      },
    };
  }

  function rankInClass(studentId) {
    const st = idx.students[studentId];
    if (!st) return null;
    const peers = db.students.filter((s) => s.classId === st.classId).map((s) => {
      const rows = db.assessments.filter((a) => a.studentId === s.id);
      const score = rows.reduce((x, a) => x + a.score, 0);
      const max = rows.reduce((x, a) => x + a.max, 0) || 1;
      return { id: s.id, pct: score / max };
    }).sort((a, b) => b.pct - a.pct);
    const i = peers.findIndex((p) => p.id === studentId);
    return { position: i + 1, of: peers.length };
  }

  function classStats(classId) {
    const studs = db.students.filter((s) => s.classId === classId);
    const ids = new Set(studs.map((s) => s.id));
    const att = db.attendance.filter((a) => ids.has(a.studentId));
    const present = att.filter((a) => a.status === 'present').length;
    const late = att.filter((a) => a.status === 'late').length;
    // الطالب اللي لسه ملهوش درجات مبيتحسبش في متوسط الفصل
    const graded = studs.map((s) => {
      const rows = db.assessments.filter((a) => a.studentId === s.id);
      const mx = rows.reduce((x, a) => x + a.max, 0);
      if (!mx) return null;
      return (rows.reduce((x, a) => x + a.score, 0) / mx) * 100;
    }).filter((v) => v !== null);
    const avg = graded.length ? graded.reduce((a, b) => a + b, 0) / graded.length : 0;
    const hw = db.homework.filter((h) => h.classId === classId);
    const hwIds = new Set(hw.map((h) => h.id));
    const subs = db.submissions.filter((s) => hwIds.has(s.homeworkId));
    const expected = hw.length * studs.length || 1;
    return {
      classId, students: studs.length,
      attendanceRate: att.length ? Math.round(((present + late) / att.length) * 1000) / 10 : 100,
      absenceRate: att.length ? Math.round((att.filter((a) => a.status === 'absent').length / att.length) * 1000) / 10 : 0,
      avgPct: Math.round(avg * 10) / 10,
      homeworkCompletion: Math.round((subs.length / expected) * 1000) / 10,
      pendingGrading: subs.filter((s) => s.status === 'submitted').length,
    };
  }

  function schoolStats() {
    const studs = db.students;
    const att = db.attendance;
    const present = att.filter((a) => a.status === 'present' || a.status === 'late').length;
    const avgPct = studs.length ? studs.reduce((sum, s) => {
      const rows = db.assessments.filter((a) => a.studentId === s.id);
      const sc = rows.reduce((x, a) => x + a.score, 0);
      const mx = rows.reduce((x, a) => x + a.max, 0) || 1;
      return sum + (sc / mx) * 100;
    }, 0) / studs.length : 0;
    const feesTotal = db.fees.reduce((s, f) => s + f.amount, 0);
    const feesPaid = db.fees.reduce((s, f) => s + (f.paid ? f.amount : 0), 0);
    return {
      students: studs.length, teachers: db.teachers.length, parents: db.parents.length,
      classes: db.classes.length, subjects: db.subjects.length,
      attendanceRate: att.length ? Math.round((present / att.length) * 1000) / 10 : 100,
      avgPct: Math.round(avgPct * 10) / 10,
      feesTotal, feesPaid, feesRemaining: feesTotal - feesPaid,
      collectionPct: feesTotal ? Math.round((feesPaid / feesTotal) * 1000) / 10 : 0,
      bySubject: db.subjects.map((sub) => {
        const rows = db.assessments.filter((a) => a.subjectId === sub.id);
        const sc = rows.reduce((x, a) => x + a.score, 0);
        const mx = rows.reduce((x, a) => x + a.max, 0) || 1;
        return { id: sub.id, name: sub.name, color: sub.color, pct: Math.round((sc / mx) * 1000) / 10 };
      }),
      byClass: db.classes.map((c) => {
        const st = classStats(c.id);
        return { id: c.id, name: c.name, students: st.students, avgPct: st.avgPct, attendanceRate: st.attendanceRate };
      }),
    };
  }

  function signInStats() {
    const logins = db.audit.filter((a) => a.action === 'login');
    const byParent = db.parents.map((p) => {
      const mine = logins.filter((l) => l.userId === p.userId).sort((a, b) => (a.at < b.at ? 1 : -1));
      return {
        parentId: p.id, userId: p.userId, name: p.name, children: p.childrenIds.map((c) => (idx.students[c] || {}).name).filter(Boolean),
        count: mine.length, lastAt: mine[0] ? mine[0].at : null, ip: mine[0] ? mine[0].ip : null,
        history: mine.slice(0, 12).map((m) => ({ at: m.at, ip: m.ip })),
      };
    }).sort((a, b) => b.count - a.count);
    return { total: logins.length, byParent };
  }

  return {
    db, idx, subject, teacher, student, className, subjectTotals, attendanceStats,
    homeworkFor, feeSummary, examState, todayTimetable, weekTimetable, nextSchoolDay, studentSummary, rankInClass,
    classStats, schoolStats, signInStats, PERIODS, DAY_NAMES,
  };
}

module.exports = { makeHelpers, todayIso, dayIndex, schoolDayIndex, gradeLabel, PERIODS, DAY_NAMES };

});

__def("seed", function (module, exports, require) {
'use strict';
// Deterministic seed data for the school platform demo.
// Egyptian preparatory school, Hurghada. All ids are stable across rebuilds.

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261219);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const ri = (min, max) => Math.floor(rnd() * (max - min + 1)) + min;

const pad = (n, w = 2) => String(n).padStart(w, '0');
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (base, n) => { const d = new Date(base); d.setDate(d.getDate() + n); return d; };

// Fixed "today" for the seed so every rebuild looks the same; the app uses real today.
const TODAY = new Date('2026-12-19T08:00:00+02:00');

const MALE = ['أحمد', 'محمود', 'عمر', 'يوسف', 'كريم', 'مروان', 'زياد', 'حسن', 'طارق', 'ياسين', 'آدم', 'سيف', 'علي', 'مصطفى', 'خالد', 'إبراهيم', 'مازن', 'حمزة', 'أنس', 'عبد الرحمن', 'نور الدين', 'رامي', 'شريف', 'عمرو', 'فادي'];
const FEMALE = ['مريم', 'سلمى', 'جنى', 'حبيبة', 'نورهان', 'ياسمين', 'ملك', 'فاطمة', 'رنا', 'سارة', 'هنا', 'لينا', 'أمنية', 'رقية', 'ميار', 'شروق', 'إسراء', 'بسنت', 'جمانة', 'دينا', 'نهى', 'ريهام'];
const FAMILY = ['عبد الحميد', 'الشاذلي', 'النجار', 'عبد العزيز', 'سليمان', 'فتحي', 'رشدي', 'الغزالي', 'الشناوي', 'منصور', 'حجازي', 'عبد الله', 'قنديل', 'بدوي', 'زكي', 'العشري', 'طلعت', 'سعيد', 'مرسي', 'الفولي', 'درويش', 'عوض'];

const SUBJECTS = [
  { id: 'sub-ar', name: 'اللغة العربية', nameEn: 'Arabic', color: '#E4572E', icon: 'book' },
  { id: 'sub-en', name: 'اللغة الإنجليزية', nameEn: 'English', color: '#2F6FED', icon: 'globe' },
  { id: 'sub-math', name: 'الرياضيات', nameEn: 'Mathematics', color: '#7B4BE0', icon: 'sigma' },
  { id: 'sub-sci', name: 'العلوم', nameEn: 'Science', color: '#0FA36B', icon: 'flask' },
  { id: 'sub-soc', name: 'الدراسات الاجتماعية', nameEn: 'Social Studies', color: '#C08A00', icon: 'map' },
  { id: 'sub-cs', name: 'الحاسب الآلي', nameEn: 'Computer', color: '#0B7285', icon: 'cpu' },
  { id: 'sub-re', name: 'التربية الدينية', nameEn: 'Religion', color: '#8E5A3C', icon: 'moon' },
  { id: 'sub-fr', name: 'اللغة الفرنسية', nameEn: 'French', color: '#D6336C', icon: 'flag' },
];

const CLASSES = [
  { id: 'cls-1a', name: 'الصف الأول الإعدادي – أ', grade: 1, section: 'أ', room: 'دور أول – 101' },
  { id: 'cls-1b', name: 'الصف الأول الإعدادي – ب', grade: 1, section: 'ب', room: 'دور أول – 102' },
  { id: 'cls-2a', name: 'الصف الثاني الإعدادي – أ', grade: 2, section: 'أ', room: 'دور تاني – 201' },
  { id: 'cls-2b', name: 'الصف الثاني الإعدادي – ب', grade: 2, section: 'ب', room: 'دور تاني – 202' },
  { id: 'cls-3a', name: 'الصف الثالث الإعدادي – أ', grade: 3, section: 'أ', room: 'دور تالت – 301' },
  { id: 'cls-3b', name: 'الصف الثالث الإعدادي – ب', grade: 3, section: 'ب', room: 'دور تالت – 302' },
];

const TEACHERS = [
  { id: 'tch-1', name: 'أ. كريم مصطفى', subjectId: 'sub-math', phone: '0100 214 7788', email: 'karim.mostafa@nile-hrg.edu.eg', supervisorOf: 'cls-3a' },
  { id: 'tch-2', name: 'أ. هدى الشاذلي', subjectId: 'sub-ar', phone: '0111 903 5522', email: 'hoda.shazly@nile-hrg.edu.eg', supervisorOf: 'cls-1a' },
  { id: 'tch-3', name: 'أ. مايكل عاطف', subjectId: 'sub-en', phone: '0122 445 9901', email: 'michael.atef@nile-hrg.edu.eg', supervisorOf: 'cls-3b' },
  { id: 'tch-4', name: 'أ. رانيا فتحي', subjectId: 'sub-sci', phone: '0106 771 3344', email: 'rania.fathy@nile-hrg.edu.eg', supervisorOf: 'cls-2a' },
  { id: 'tch-5', name: 'أ. عمرو الغزالي', subjectId: 'sub-soc', phone: '0114 220 6677', email: 'amr.ghazaly@nile-hrg.edu.eg', supervisorOf: 'cls-2b' },
  { id: 'tch-6', name: 'أ. نهى سليمان', subjectId: 'sub-cs', phone: '0128 330 1155', email: 'noha.soliman@nile-hrg.edu.eg', supervisorOf: 'cls-1b' },
  { id: 'tch-7', name: 'أ. عبد الله مرسي', subjectId: 'sub-re', phone: '0109 664 2288', email: 'abdullah.morsy@nile-hrg.edu.eg', supervisorOf: null },
  { id: 'tch-8', name: 'أ. سيلين جرجس', subjectId: 'sub-fr', phone: '0115 887 4411', email: 'celine.girgis@nile-hrg.edu.eg', supervisorOf: null },
];

const PARENT_DEMO = { id: 'par-1', name: 'أ. سامي عبد الحميد', job: 'مهندس كهرباء', phone: '+20 100 445 2211', email: 'samy.abdelhamid@gmail.com' };
const ADMIN = { id: 'adm-1', name: 'أ. سميرة فؤاد', job: 'مديرة المدرسة', phone: '+20 122 771 0044', email: 'principal@nile-hrg.edu.eg' };

const HW_TITLES = {
  'sub-ar': ['تدريبات على النحو: المفعول به', 'تعبير: رحلة إلى الجبل', 'حفظ قصيدة «العلم»'],
  'sub-en': ['Unit 4 workbook p.52-54', 'Writing: A day I will never forget', 'Vocabulary quiz revision sheet'],
  'sub-math': ['تمارين على التفاضل – ورقة ٧', 'حل مسائل الهندسة التحليلية', 'مراجعة الوحدة الثانية'],
  'sub-sci': ['تقرير عن الجهاز العصبي', 'أسئلة على التفاعلات الكيميائية', 'رسم خلية نباتية'],
  'sub-soc': ['خريطة تضاريس مصر', 'بحث عن قناة السويس', 'أسئلة على ثورة ١٩١٩'],
  'sub-cs': ['برمجة حلقة تكرار في Python', 'تصميم صفحة HTML بسيطة', 'تدريب على المتغيرات'],
  'sub-re': ['حفظ سورة الملك ١-١٠', 'بحث عن أركان الإسلام'],
  'sub-fr': ['Les verbes du premier groupe', 'Compréhension de texte p.31'],
};

const EXAM_Q = {
  math: [
    { text: 'إذا كانت f(x) = 3x² فإن f′(x) تساوي:', options: ['6x', '3x', '6x²', '9x'], correct: 0 },
    { text: 'ميل المماس لمنحنى الدالة y = x² عند x = 2 يساوي:', options: ['2', '4', '8', '1'], correct: 1 },
    { text: 'مشتقة الدالة y = 5x + 7 هي:', options: ['5', '7', '12', '5x'], correct: 0 },
    { text: 'إذا كانت f(x) = x³ – 3x فإن f′(1) تساوي:', options: ['0', '3', '–3', '1'], correct: 0 },
    { text: 'نقطة على المنحنى y = x² – 4x يكون عندها الميل صفرًا هي:', options: ['(2, –4)', '(0, 0)', '(4, 0)', '(1, –3)'], correct: 0 },
    { text: 'مشتقة حاصل ضرب (x²)(x³) بالنسبة لـ x هي:', options: ['5x⁴', '6x⁵', 'x⁵', '2x·3x²'], correct: 0 },
  ],
  sci: [
    { text: 'الجزء المسؤول عن نقل السيالات العصبية من الجسم إلى المخ هو:', options: ['العصبون الحسي', 'العصبون الحركي', 'الخلية الدبقية', 'المشبك'], correct: 0 },
    { text: 'الناقل العصبي يُفرز عند:', options: ['المشبك', 'النواة', 'المحور', 'الغمد المياليني'], correct: 0 },
    { text: 'المخيخ مسؤول بشكل أساسي عن:', options: ['التوازن', 'الذاكرة', 'التنفس', 'الرؤية'], correct: 0 },
    { text: 'عدد أزواج الأعصاب الشوكية في الإنسان:', options: ['31', '12', '24', '10'], correct: 0 },
  ],
};

function buildSeed() {
  const users = [];
  const parents = [];
  const students = [];
  const teachers = [];
  const classes = [];
  const subjects = SUBJECTS.map((s) => ({ ...s }));
  const timetable = [];
  const assessments = [];
  const attendance = [];
  const homework = [];
  const submissions = [];
  const exams = [];
  const attempts = [];
  const reports = [];
  const messages = [];
  const fees = [];
  const audit = [];

  // ---------- admin ----------
  users.push({ id: 'u-adm-1', role: 'admin', name: ADMIN.name, phone: ADMIN.phone, email: ADMIN.email, active: true, hue: 268 });

  // ---------- teachers ----------
  TEACHERS.forEach((t, i) => {
    users.push({ id: 'u-' + t.id, role: 'teacher', name: t.name, phone: t.phone, email: t.email, active: true, hue: 190 + i * 17 });
    teachers.push({
      id: t.id, userId: 'u-' + t.id, name: t.name, subjectId: t.subjectId,
      phone: t.phone, email: t.email, supervisorOf: t.supervisorOf,
      classIds: CLASSES.map((c) => c.id), // كل مدرس مادة بياخد كل الفصول في مادته
    });
  });

  // ---------- classes ----------
  CLASSES.forEach((c) => {
    classes.push({ ...c, supervisorId: (TEACHERS.find((t) => t.supervisorOf === c.id) || {}).id || null });
  });

  // ---------- students + parents ----------
  let sIdx = 0;
  const usedNames = new Set();
  CLASSES.forEach((c) => {
    const count = 18;
    for (let i = 0; i < count; i++) {
      let first, family, full;
      let guard = 0;
      do {
        const female = rnd() < 0.5;
        first = female ? pick(FEMALE) : pick(MALE);
        family = pick(FAMILY);
        full = `${first} ${family}`;
        guard++;
      } while (usedNames.has(full) && guard < 50);
      usedNames.add(full);
      sIdx++;
      const id = 'stu-' + pad(sIdx, 3);
      const ability = 0.45 + rnd() * 0.5; // 0.45 – 0.95
      students.push({
        id, userId: 'u-' + id, name: full, classId: c.id,
        code: '2026' + pad(sIdx, 4), ability,
        parentId: null, // set below for demo parent, else auto parent
        guardianName: null, guardianPhone: null,
        joinedAt: '2026-09-15',
      });
      users.push({ id: 'u-' + id, role: 'student', name: full, phone: null, email: null, active: true, hue: 20 + (sIdx * 37) % 320 });
    }
  });

  // كل طالب ليه ولي أمر (حساب مستقل) — ما عدا ولاد ولي الأمر التجريبي
  const demoChildren = ['stu-001', 'stu-073']; // 1/أ و 3/أ
  const byId = (id) => students.find((s) => s.id === id);
  let pIdx = 0;
  students.forEach((st) => {
    if (demoChildren.includes(st.id)) return;
    pIdx++;
    const family = st.name.split(' ').slice(1).join(' ');
    const father = 'أ. ' + (rnd() < 0.5 ? pick(MALE) : 'محمود') + ' ' + family;
    const id = 'par-' + pad(pIdx + 1, 3);
    parents.push({
      id, userId: 'u-' + id, name: father, job: pick(['محاسب', 'مدرس', 'طبيب', 'مهندس', 'تاجر', 'موظف بنك', 'صاحب ورشة']),
      phone: '+20 1' + ri(0, 2) + ri(0, 9) + ' ' + ri(100, 999) + ' ' + ri(1000, 9999),
      email: null, childrenIds: [st.id],
    });
    users.push({ id: 'u-' + id, role: 'parent', name: father, phone: null, email: null, active: true, hue: 140 + (pIdx * 29) % 200 });
    st.parentId = id;
    st.guardianName = father;
  });

  // ولي الأمر التجريبي
  parents.unshift({
    id: PARENT_DEMO.id, userId: 'u-' + PARENT_DEMO.id, name: PARENT_DEMO.name, job: PARENT_DEMO.job,
    phone: PARENT_DEMO.phone, email: PARENT_DEMO.email, childrenIds: demoChildren.slice(),
  });
  users.push({ id: 'u-' + PARENT_DEMO.id, role: 'parent', name: PARENT_DEMO.name, phone: PARENT_DEMO.phone, email: PARENT_DEMO.email, active: true, hue: 152 });
  demoChildren.forEach((id) => {
    const st = byId(id);
    st.parentId = PARENT_DEMO.id;
    st.guardianName = PARENT_DEMO.name;
    st.guardianPhone = PARENT_DEMO.phone;
  });
  // الطالب التجريبي: يوسف سامي عبد الحميد في 3/أ
  const demoStudent = byId('stu-073');
  demoStudent.name = 'يوسف سامي عبد الحميد';
  users.find((u) => u.id === 'u-stu-073').name = demoStudent.name;
  const demoChild2 = byId('stu-001');
  demoChild2.name = 'مريم سامي عبد الحميد';
  users.find((u) => u.id === 'u-stu-001').name = demoChild2.name;

  // ---------- assessments ----------
  const ASSESS = [
    { key: 'oct', title: 'اختبار أكتوبر', max: 20, date: '2026-10-22' },
    { key: 'cw', title: 'أعمال السنة', max: 10, date: '2026-11-12' },
    { key: 'mid', title: 'امتحان نصف العام', max: 40, date: '2026-12-10' },
  ];
  students.forEach((st) => {
    SUBJECTS.forEach((sub) => {
      ASSESS.forEach((a) => {
        const noise = (rnd() - 0.5) * 0.22;
        const ratio = Math.max(0.3, Math.min(1, st.ability + noise));
        const score = Math.round(a.max * ratio);
        assessments.push({
          id: `as-${st.id}-${sub.id}-${a.key}`, studentId: st.id, subjectId: sub.id,
          title: a.title, type: a.key, score, max: a.max, date: a.date,
          enteredBy: (TEACHERS.find((t) => t.subjectId === sub.id) || {}).id,
        });
      });
    });
  });

  // ---------- attendance (آخر 30 يوم دراسي) ----------
  const days = [];
  for (let d = 59; d >= 0; d--) {
    const day = addDays(TODAY, -d);
    const dow = day.getDay(); // 0 sun .. 6 sat ; المدرسة الأحد–الخميس
    if (dow === 5 || dow === 6) continue;
    days.push(iso(day));
  }
  students.forEach((st) => {
    days.forEach((date) => {
      const r = rnd();
      let status = 'present';
      if (r > 0.955) status = 'absent';
      else if (r > 0.925) status = 'late';
      attendance.push({ id: `att-${st.id}-${date}`, studentId: st.id, date, status, note: '' });
    });
  });

  // ---------- timetable ----------
  const PERIODS = [
    { p: 1, from: '08:00', to: '08:45' }, { p: 2, from: '08:50', to: '09:35' },
    { p: 3, from: '09:40', to: '10:25' }, { p: 4, from: '10:45', to: '11:30' },
    { p: 5, from: '11:35', to: '12:20' }, { p: 6, from: '12:25', to: '13:10' },
    { p: 7, from: '13:15', to: '14:00' },
  ];
  CLASSES.forEach((c, ci) => {
    for (let day = 0; day < 5; day++) {
      const order = SUBJECTS.map((s) => s.id);
      // دوران بسيط حسب اليوم والفصل
      const rot = (ci * 3 + day * 2) % order.length;
      const seq = order.slice(rot).concat(order.slice(0, rot));
      for (let p = 1; p <= 7; p++) {
        const subjectId = seq[(p - 1) % seq.length];
        timetable.push({
          id: `tt-${c.id}-${day}-${p}`, classId: c.id, day, period: p, subjectId,
          teacherId: (TEACHERS.find((t) => t.subjectId === subjectId) || {}).id,
        });
      }
    }
  });

  // ---------- homework ----------
  let hwIdx = 0;
  CLASSES.forEach((c) => {
    SUBJECTS.slice(0, 6).forEach((sub) => {
      const titles = HW_TITLES[sub.id] || ['واجب'];
      const n = 1 + Math.floor(rnd() * 2);
      for (let i = 0; i < n; i++) {
        hwIdx++;
        const offset = ri(-8, 6);
        const due = addDays(TODAY, offset);
        homework.push({
          id: 'hw-' + pad(hwIdx, 3), classId: c.id, subjectId: sub.id,
          teacherId: (TEACHERS.find((t) => t.subjectId === sub.id) || {}).id,
          title: titles[i % titles.length],
          description: 'الرجاء حل التدريبات كاملة في الكشكول ورفع صورة واضحة للحل قبل الموعد المحدد.',
          dueDate: iso(due), createdAt: iso(addDays(due, -6)), maxScore: 10,
        });
      }
    });
  });
  // واجبات الصف 3/أ في الرياضيات قريبة عشان الطالب التجريبي يشوفها
  const hwMath3a = homework.find((h) => h.classId === 'cls-3a' && h.subjectId === 'sub-math');
  if (hwMath3a) { hwMath3a.title = 'تمارين على التفاضل – ورقة ٧'; hwMath3a.dueDate = iso(addDays(TODAY, 2)); }

  // تسليمات
  homework.forEach((hw) => {
    const cls = students.filter((s) => s.classId === hw.classId);
    cls.forEach((st) => {
      const due = new Date(hw.dueDate + 'T23:59:00+02:00');
      const r = rnd();
      if (r < 0.55) {
        const late = due < TODAY && rnd() < 0.3;
        const submittedAt = new Date(due.getTime() - ri(1, 40) * 3600 * 1000);
        const graded = rnd() < 0.6;
        submissions.push({
          id: `sb-${hw.id}-${st.id}`, homeworkId: hw.id, studentId: st.id,
          text: 'تم حل الواجب كامل في الكشكول، وصورة الحل مرفوعة.',
          submittedAt: submittedAt.toISOString(), status: graded ? 'graded' : 'submitted',
          score: graded ? Math.max(3, Math.round(hw.maxScore * (0.55 + rnd() * 0.45))) : null,
          feedback: graded ? pick(['مجهود جيد، راجع المسألة الرابعة.', 'ممتاز، استمر.', 'الحل منظم لكن ينقصه خطوة أخيرة.']) : null,
          gradedAt: graded ? new Date(submittedAt.getTime() + 86400000).toISOString() : null,
        });
      }
    });
  });
  // الطالب التجريبي: واجب مسلّم غير مصحّح، وواجب متأخر
  const mySubs = submissions.filter((s) => s.studentId === 'stu-073');
  const gradedOne = mySubs.find((s) => s.status === 'graded');
  if (gradedOne) { gradedOne.score = 9; gradedOne.feedback = 'حل ممتاز ومنظم، بارك الله فيك.'; }

  // ---------- exams ----------
  exams.push({
    id: 'ex-1', classId: 'cls-3a', subjectId: 'sub-math', teacherId: 'tch-1',
    title: 'امتحان الوحدة الثالثة – التفاضل', description: 'امتحان قصير على قواعد الاشتقاق وميل المماس. ٦ أسئلة اختيار من متعدد.',
    durationMin: 20, published: true, opensAt: iso(addDays(TODAY, -1)), closesAt: iso(addDays(TODAY, 5)),
    createdAt: iso(addDays(TODAY, -3)),
    questions: EXAM_Q.math.map((q, i) => ({ id: 'q1-' + (i + 1), text: q.text, options: q.options, correct: q.correct, points: 5 })),
  });
  exams.push({
    id: 'ex-2', classId: 'cls-3a', subjectId: 'sub-sci', teacherId: 'tch-4',
    title: 'اختبار قصير – الجهاز العصبي', description: 'اختبار على درس الجهاز العصبي من الوحدة الثانية.',
    durationMin: 10, published: true, opensAt: iso(addDays(TODAY, -6)), closesAt: iso(addDays(TODAY, 2)),
    createdAt: iso(addDays(TODAY, -8)),
    questions: EXAM_Q.sci.map((q, i) => ({ id: 'q2-' + (i + 1), text: q.text, options: q.options, correct: q.correct, points: 5 })),
  });
  exams.push({
    id: 'ex-3', classId: 'cls-3a', subjectId: 'sub-ar', teacherId: 'tch-2',
    title: 'امتحان النحو – الممنوع من الصرف', description: 'مسودة لم تُنشر بعد.',
    durationMin: 15, published: false, opensAt: iso(addDays(TODAY, 4)), closesAt: iso(addDays(TODAY, 9)),
    createdAt: iso(addDays(TODAY, -1)),
    questions: [
      { id: 'q3-1', text: 'كلمة «مدارس» ممنوعة من الصرف لأنها:', options: ['صيغة منتهى الجموع', 'علم مؤنث', 'صفة على وزن أفعل', 'اسم أعجمي'], correct: 0, points: 5 },
      { id: 'q3-2', text: '«أحمد» في «سافر أحمدُ» تُعرب:', options: ['فاعل مرفوع بالضمة', 'فاعل مرفوع بالفتحة', 'مبتدأ', 'مفعول به'], correct: 0, points: 5 },
    ],
  });
  exams.push({
    id: 'ex-4', classId: 'cls-1a', subjectId: 'sub-math', teacherId: 'tch-1',
    title: 'اختبار الأعداد النسبية', description: 'اختبار قصير على العمليات على الأعداد النسبية.',
    durationMin: 15, published: true, opensAt: iso(addDays(TODAY, -2)), closesAt: iso(addDays(TODAY, 6)),
    createdAt: iso(addDays(TODAY, -4)),
    questions: [
      { id: 'q4-1', text: 'ناتج (–٣) × (–٤) يساوي:', options: ['١٢', '–١٢', '٧', '–٧'], correct: 0, points: 5 },
      { id: 'q4-2', text: 'العدد النسبي الذي يقع بين ١/٢ و ٣/٤ هو:', options: ['٥/٨', '١/٤', '٧/٨', '١'], correct: 0, points: 5 },
    ],
  });

  // محاولات سابقة: امتحان العلوم لبعض طلبة 3/أ + الطالب التجريبي
  const sciStudents = students.filter((s) => s.classId === 'cls-3a');
  sciStudents.forEach((st) => {
    if (st.id === 'stu-073') {
      attempts.push({
        id: 'at-ex2-stu037', examId: 'ex-2', studentId: st.id,
        startedAt: new Date('2026-12-15T09:10:00+02:00').toISOString(),
        submittedAt: new Date('2026-12-15T09:17:00+02:00').toISOString(),
        answers: { 'q2-1': 0, 'q2-2': 0, 'q2-3': 0, 'q2-4': 1 }, score: 15, maxScore: 20,
      });
      return;
    }
    if (rnd() < 0.8) {
      const correct = ri(1, 4);
      attempts.push({
        id: 'at-ex2-' + st.id, examId: 'ex-2', studentId: st.id,
        startedAt: new Date('2026-12-15T09:05:00+02:00').toISOString(),
        submittedAt: new Date('2026-12-15T09:14:00+02:00').toISOString(),
        answers: {}, score: correct * 5, maxScore: 20,
      });
    }
  });

  // ---------- reports ----------
  reports.push({
    id: 'rp-1', studentId: 'stu-073', teacherId: 'tch-1', type: 'academic',
    title: 'تقرير مستوى – الرياضيات', date: iso(addDays(TODAY, -5)),
    text: 'يوسف من الطلبة المتميزين في الرياضيات، مستواه في التفاضل جيد جدًا ويشارك بفاعلية في الحصة. يحتاج فقط إلى مزيد من التدريب على مسائل ميل المماس.',
  });
  reports.push({
    id: 'rp-2', studentId: 'stu-073', teacherId: 'tch-3', type: 'behaviour',
    title: 'ملاحظة سلوكية', date: iso(addDays(TODAY, -9)),
    text: 'تأخر عن الحصة الأولى مرتين هذا الشهر. تم التنبيه، ونرجو المتابعة من المنزل.',
  });
  reports.push({
    id: 'rp-3', studentId: 'stu-073', teacherId: 'tch-4', type: 'praise',
    title: 'شكر وتقدير', date: iso(addDays(TODAY, -2)),
    text: 'يوسف ساعد زملاءه في تجربة المعمل وشرح لهم خطوات التجربة. سلوك يستحق الشكر.',
  });
  reports.push({
    id: 'rp-4', studentId: 'stu-001', teacherId: 'tch-2', type: 'academic',
    title: 'تقرير مستوى – اللغة العربية', date: iso(addDays(TODAY, -7)),
    text: 'مريم تحسّنت كثيرًا في التعبير الشفهي، وتحتاج إلى تدريب إضافي على الإملاء.',
  });
  // تقارير لبعض الطلبة الآخرين (عشان المدير والمدرس يشوفوا بيانات)
  students.filter((s) => rnd() < 0.18).forEach((st, i) => {
    reports.push({
      id: 'rp-x' + i, studentId: st.id, teacherId: pick(TEACHERS).id, type: pick(['academic', 'behaviour', 'praise']),
      title: pick(['تقرير مستوى شهري', 'ملاحظة سلوكية', 'شكر وتقدير']), date: iso(addDays(TODAY, -ri(1, 25))),
      text: 'متابعة مستوى الطالب خلال الشهر، مع توصيات بالمراجعة المستمرة وحضور الحصص.',
    });
  });

  // ---------- messages ----------
  const T0 = new Date('2026-12-14T19:30:00+02:00');
  const msgSeed = [
    { from: 'u-par-1', to: 'u-tch-1', body: 'مساء الخير أستاذ كريم، عايز أعرف مستوى يوسف في الرياضيات بعد امتحان نصف العام.', at: 0 },
    { from: 'u-tch-1', to: 'u-par-1', body: 'مساء النور يا فندم. يوسف مستواه ممتاز، ٣٦ من ٤٠ في نصف العام. محتاج بس يتابع حل المسائل في ورقة ٧.', at: 40 },
    { from: 'u-par-1', to: 'u-tch-1', body: 'تمام، شكرًا جزيلًا. لو فيه حصص تقوية بعد المدرسة قولّي.', at: 90 },
    { from: 'u-par-1', to: 'u-tch-3', body: 'Good evening Mr. Michael, I wanted to ask about Youssef\'s English writing task.', at: 300 },
    { from: 'u-tch-3', to: 'u-par-1', body: 'Good evening. He did well, but I need the final draft submitted on the portal by Sunday.', at: 420 },
    { from: 'u-par-1', to: 'u-tch-4', body: 'أستاذة رانيا، مريم بتشتكي من صعوبة درس الخلية. ممكن ترشحي لي فيديو أو ملزمة؟', at: 900 },
    { from: 'u-tch-4', to: 'u-par-1', body: 'أكيد، هبعتلها ملزمة مبسطة على المنصة النهاردة، وأي سؤال أنا موجودة.', at: 960 },
  ];
  msgSeed.forEach((m, i) => {
    messages.push({
      id: 'msg-' + (i + 1), fromUserId: m.from, toUserId: m.to, body: m.body,
      at: new Date(T0.getTime() + m.at * 60000).toISOString(), read: true,
    });
  });

  // ---------- fees ----------
  students.forEach((st) => {
    const base = 4500;
    fees.push({ id: `fee-${st.id}-1`, studentId: st.id, label: 'القسط الأول', term: '2026/2027', amount: base, paid: true, paidAt: '2026-09-20', dueDate: '2026-09-20' });
    fees.push({ id: `fee-${st.id}-2`, studentId: st.id, label: 'القسط الثاني', term: '2026/2027', amount: base, paid: true, paidAt: '2026-11-05', dueDate: '2026-11-10' });
    fees.push({ id: `fee-${st.id}-3`, studentId: st.id, label: 'القسط الثالث', term: '2026/2027', amount: 3500, paid: false, paidAt: null, dueDate: '2027-01-15' });
    fees.push({ id: `fee-${st.id}-4`, studentId: st.id, label: 'رسوم الأنشطة والكتب', term: '2026/2027', amount: 850, paid: rnd() < 0.75, paidAt: rnd() < 0.75 ? '2026-09-28' : null, dueDate: '2026-10-01' });
  });

  // ---------- audit (تسجيلات دخول تاريخية + أحداث إدارية) ----------
  let aIdx = 0;
  parents.forEach((p) => {
    const n = ri(0, 11);
    for (let i = 0; i < n; i++) {
      aIdx++;
      const at = new Date(TODAY.getTime() - ri(1, 30) * 86400000 - ri(0, 20) * 3600000);
      audit.push({ id: 'au-' + pad(aIdx, 4), userId: 'u-' + p.id, role: 'parent', action: 'login', detail: 'تسجيل دخول من تطبيق ولي الأمر', at: at.toISOString(), ip: `197.${ri(30, 60)}.${ri(1, 250)}.${ri(2, 250)}` });
    }
  });
  // تسجيلات ولي الأمر التجريبي
  ['2026-12-18T20:14:00+02:00', '2026-12-16T09:02:00+02:00', '2026-12-13T21:40:00+02:00', '2026-12-09T18:25:00+02:00', '2026-12-04T08:10:00+02:00'].forEach((t, i) => {
    aIdx++;
    audit.push({ id: 'au-' + pad(aIdx, 4), userId: 'u-par-1', role: 'parent', action: 'login', detail: 'تسجيل دخول من تطبيق ولي الأمر', at: new Date(t).toISOString(), ip: '197.44.18.' + (12 + i) });
  });
  const adminActs = [
    { action: 'fee.update', detail: 'تعديل قسط الطالب مريم سامي عبد الحميد' },
    { action: 'user.create', detail: 'إضافة حساب مدرس جديد: أ. سيلين جرجس' },
    { action: 'exam.publish', detail: 'نشر امتحان الوحدة الثالثة – التفاضل' },
    { action: 'timetable.update', detail: 'تعديل جدول الصف الثاني الإعدادي – ب (حصة الخميس الرابعة)' },
    { action: 'class.update', detail: 'تحديث فصل الصف الأول الإعدادي – أ' },
  ];
  adminActs.forEach((a, i) => {
    aIdx++;
    audit.push({ id: 'au-' + pad(aIdx, 4), userId: 'u-adm-1', role: 'admin', action: a.action, detail: a.detail, at: new Date(TODAY.getTime() - (i + 1) * 26 * 3600000).toISOString(), ip: '197.44.18.2' });
  });

  audit.sort((a, b) => (a.at < b.at ? 1 : -1));

  return {
    meta: {
      version: 1,
      createdAt: new Date().toISOString(),
      school: {
        name: 'مدرسة النيل الدولية',
        nameEn: 'Nile International School',
        address: 'شارع الأحياء – الغردقة، البحر الأحمر',
        phone: '065 344 7711',
        term: 'الفصل الدراسي الأول 2026/2027',
        academicYear: '2026/2027',
      },
      demo: { parent: 'par-1', student: 'stu-073', teacher: 'tch-1', admin: 'adm-1' },
    },
    users, parents, students, teachers, classes, subjects, timetable,
    assessments, attendance, homework, submissions, exams, attempts,
    reports, messages, fees, audit, sessions: [],
  };
}

module.exports = { buildSeed, PERIODS: [
  { p: 1, from: '08:00', to: '08:45' }, { p: 2, from: '08:50', to: '09:35' },
  { p: 3, from: '09:40', to: '10:25' }, { p: 4, from: '10:45', to: '11:30' },
  { p: 5, from: '11:35', to: '12:20' }, { p: 6, from: '12:25', to: '13:10' },
  { p: 7, from: '13:15', to: '14:00' },
] };

});

__def("api-parent", function (module, exports, require) {
'use strict';
// ولي الأمر
module.exports = function register({ route, store, requireRole, logAudit }) {
  route('GET', '/api/parent/overview', async (ctx) => {
    const s = requireRole(ctx, 'parent');
    const db = store.db;
    const h = ctx.helpers;
    const p = db.parents.find((x) => x.userId === s.userId);
    if (!p) throw new Error('parent not found');
    const children = p.childrenIds.map((id) => {
      const sum = h.studentSummary(id);
      if (!sum) return null;
      return {
        ...sum.student,
        overall: sum.overall, grade: sum.grade, tone: sum.tone,
        attendanceRate: sum.attendance.rate,
        homeworkPending: sum.homeworkStats.pending + sum.homeworkStats.overdue,
        feesRemaining: sum.fees.remaining,
        lastReport: sum.reports[0] || null,
        subjects: sum.subjects.slice(0, 4),
      };
    }).filter(Boolean);
    const unread = db.messages.filter((m) => m.toUserId === s.userId && !m.read).length;
    return { parent: { id: p.id, name: p.name, job: p.job, phone: p.phone, email: p.email }, children, unread };
  });

  route('GET', '/api/parent/child/:id', async (ctx) => {
    const s = requireRole(ctx, 'parent');
    const db = store.db;
    const h = ctx.helpers;
    const p = db.parents.find((x) => x.userId === s.userId);
    if (!p || !p.childrenIds.includes(ctx.params.id)) {
      const e = new Error('الطالب مش تابع لحسابك'); e.status = 403; throw e;
    }
    const sum = h.studentSummary(ctx.params.id);
    if (!sum) { const e = new Error('الطالب غير موجود'); e.status = 404; throw e; }
    const st = db.students.find((x) => x.id === ctx.params.id);
    const classTeachers = db.teachers.filter((t) => t.classIds.includes(st.classId)).map((t) => ({
      id: t.userId, teacherId: t.id, name: t.name,
      subject: (db.subjects.find((x) => x.id === t.subjectId) || {}).name,
      subjectColor: (db.subjects.find((x) => x.id === t.subjectId) || {}).color,
      phone: t.phone, email: t.email, isSupervisor: t.supervisorOf === st.classId,
    }));
    return {
      ...sum,
      classTeachers,
      attendanceCalendar: h.attendanceStats(ctx.params.id, 400).recent,
      timetable: h.todayTimetable(st.classId),
      week: h.weekTimetable(st.classId),
      nextSchoolDay: h.nextSchoolDay(),
    };
  });
};

});

__def("api-student", function (module, exports, require) {
'use strict';
// الطالب
const runtime = require('./runtime');

module.exports = function register({ route, store, requireRole, logAudit }) {
  route('GET', '/api/student/overview', async (ctx) => {
    const s = requireRole(ctx, 'student');
    const db = store.db;
    const h = ctx.helpers;
    const st = db.students.find((x) => x.userId === s.userId);
    if (!st) { const e = new Error('student not found'); e.status = 404; throw e; }
    const sum = h.studentSummary(st.id);
    const exams = db.exams.filter((x) => x.classId === st.classId).map((x) => h.examState(x, st.id))
      .sort((a, b) => (a.opensAt < b.opensAt ? 1 : -1));
    const timetable = h.todayTimetable(st.classId);
    const week = [];
    for (let d = 0; d < 5; d++) {
      const rows = db.timetable.filter((t) => t.classId === st.classId && t.day === d).sort((a, b) => a.period - b.period);
      week.push({
        day: d, name: h.DAY_NAMES[d],
        periods: rows.map((r) => ({
          ...r, subject: h.subject(r.subjectId), teacher: h.teacher(r.teacherId).name,
          time: h.PERIODS[r.period - 1],
        })),
      });
    }
    return {
      ...sum,
      timetable,
      week,
      nextSchoolDay: h.nextSchoolDay(),
      exams,
      today: h.DAY_NAMES[new Date().getDay()],
      notices: db.reports.filter((r) => r.studentId === st.id).slice(0, 3).map((r) => ({ ...r, teacher: h.teacher(r.teacherId).name })),
    };
  });

  // تسليم واجب
  route('POST', '/api/student/homework/:id/submit', async (ctx) => {
    const s = requireRole(ctx, 'student');
    const db = store.db;
    const st = db.students.find((x) => x.userId === s.userId);
    const hw = db.homework.find((x) => x.id === ctx.params.id);
    if (!hw || !st) { const e = new Error('الواجب غير موجود'); e.status = 404; throw e; }
    if (hw.classId !== st.classId) { const e = new Error('الواجب مش لصفك'); e.status = 403; throw e; }
    const text = String(ctx.body.text || '').trim();
    const inFile = ctx.body.file;
    let saved = null;
    if (inFile && inFile.data) {
      saved = runtime.saveUpload({ id: store.id('up'), name: inFile.name, type: inFile.type, data: inFile.data });
    }
    if (text.length < 3 && !saved) { const e = new Error('اكتب حل الواجب أو ارفع صورة للحل'); e.status = 400; throw e; }
    let sub = db.submissions.find((x) => x.homeworkId === hw.id && x.studentId === st.id);
    const now = new Date().toISOString();
    const late = hw.dueDate < new Date(now).toISOString().slice(0, 10);
    if (sub) {
      if (sub.status === 'graded') { const e = new Error('الواجب اتصحح خلاص، مينفعش تعدّل'); e.status = 400; throw e; }
      sub.text = text; sub.submittedAt = now; sub.status = 'submitted'; sub.late = late; sub.file = saved || sub.file || null;
    } else {
      sub = { id: store.id('sb'), homeworkId: hw.id, studentId: st.id, text, submittedAt: now, status: 'submitted', score: null, feedback: null, gradedAt: null, late, file: saved };
      db.submissions.push(sub);
    }
    logAudit(db, s.userId, 'student', 'homework.submit', `تسليم واجب: ${hw.title}`, ctx.ip);
    store.save();
    return { ok: true, submission: sub };
  });

  // بدء امتحان
  route('POST', '/api/student/exam/:id/start', async (ctx) => {
    const s = requireRole(ctx, 'student');
    const db = store.db;
    const h = ctx.helpers;
    const st = db.students.find((x) => x.userId === s.userId);
    const exam = db.exams.find((x) => x.id === ctx.params.id);
    if (!exam || !st) { const e = new Error('الامتحان غير موجود'); e.status = 404; throw e; }
    if (exam.classId !== st.classId) { const e = new Error('الامتحان مش لصفك'); e.status = 403; throw e; }
    const state = h.examState(exam, st.id);
    if (state.state === 'done') { const e = new Error('سلّمت الامتحان قبل كده'); e.status = 400; throw e; }
    if (state.state !== 'open') { const e = new Error('الامتحان مش متاح دلوقتي'); e.status = 400; throw e; }
    let attempt = state.attempt && !state.attempt.submittedAt ? state.attempt : null;
    if (!attempt) {
      const startedAt = new Date();
      attempt = {
        id: store.id('at'), examId: exam.id, studentId: st.id, startedAt: startedAt.toISOString(),
        endsAt: new Date(startedAt.getTime() + exam.durationMin * 60000).toISOString(),
        submittedAt: null, answers: {}, score: null, maxScore: exam.questions.reduce((a, q) => a + q.points, 0),
      };
      db.attempts.push(attempt);
      logAudit(db, s.userId, 'student', 'exam.start', `بدء امتحان: ${exam.title}`, ctx.ip);
      store.save();
    }
    return {
      attemptId: attempt.id, endsAt: attempt.endsAt, durationMin: exam.durationMin,
      exam: {
        id: exam.id, title: exam.title, description: exam.description, className: h.className(exam.classId),
        subject: h.subject(exam.subjectId),
        questions: exam.questions.map((q, i) => ({ id: q.id, n: i + 1, text: q.text, options: q.options, points: q.points })),
      },
      answers: attempt.answers || {},
    };
  });

  // تسليم امتحان + تصحيح تلقائي
  route('POST', '/api/student/exam/:id/submit', async (ctx) => {
    const s = requireRole(ctx, 'student');
    const db = store.db;
    const h = ctx.helpers;
    const st = db.students.find((x) => x.userId === s.userId);
    const exam = db.exams.find((x) => x.id === ctx.params.id);
    if (!exam || !st) { const e = new Error('الامتحان غير موجود'); e.status = 404; throw e; }
    const attempt = db.attempts.filter((a) => a.examId === exam.id && a.studentId === st.id && !a.submittedAt)
      .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0];
    if (!attempt) { const e = new Error('مفيش محاولة مفتوحة للامتحان ده'); e.status = 400; throw e; }
    const answers = ctx.body.answers || {};
    let score = 0;
    const review = exam.questions.map((q) => {
      const picked = answers[q.id];
      const correct = picked === q.correct;
      if (correct) score += q.points;
      return { id: q.id, text: q.text, options: q.options, picked: picked === undefined ? null : picked, correct: q.correct, isCorrect: correct, points: q.points };
    });
    attempt.answers = answers;
    attempt.submittedAt = new Date().toISOString();
    attempt.score = score;
    attempt.maxScore = exam.questions.reduce((a, q) => a + q.points, 0);
    logAudit(db, s.userId, 'student', 'exam.submit', `تسليم امتحان: ${exam.title} — ${score}/${attempt.maxScore}`, ctx.ip);
    store.save();
    return {
      ok: true, score, maxScore: attempt.maxScore,
      pct: Math.round((score / attempt.maxScore) * 100),
      review, submittedAt: attempt.submittedAt,
      exam: { id: exam.id, title: exam.title, subject: h.subject(exam.subjectId) },
    };
  });

  route('GET', '/api/student/exam/:id/result', async (ctx) => {
    const s = requireRole(ctx, 'student');
    const db = store.db;
    const h = ctx.helpers;
    const st = db.students.find((x) => x.userId === s.userId);
    const exam = db.exams.find((x) => x.id === ctx.params.id);
    if (!exam || !st) { const e = new Error('الامتحان غير موجود'); e.status = 404; throw e; }
    const attempt = db.attempts.filter((a) => a.examId === exam.id && a.studentId === st.id && a.submittedAt)
      .sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1))[0];
    if (!attempt) { const e = new Error('مفيش نتيجة'); e.status = 404; throw e; }
    const review = exam.questions.map((q) => ({
      id: q.id, text: q.text, options: q.options,
      picked: attempt.answers[q.id] === undefined ? null : attempt.answers[q.id],
      correct: q.correct, isCorrect: attempt.answers[q.id] === q.correct, points: q.points,
    }));
    return { score: attempt.score, maxScore: attempt.maxScore, pct: Math.round((attempt.score / attempt.maxScore) * 100), review, submittedAt: attempt.submittedAt, exam: { id: exam.id, title: exam.title, subject: h.subject(exam.subjectId) } };
  });
};

});

__def("api-teacher", function (module, exports, require) {
'use strict';
// المدرس
module.exports = function register({ route, store, requireRole, logAudit }) {
  const me = (ctx) => {
    const s = requireRole(ctx, 'teacher');
    const t = store.db.teachers.find((x) => x.userId === s.userId);
    if (!t) { const e = new Error('teacher not found'); e.status = 404; throw e; }
    return { s, t };
  };

  route('GET', '/api/teacher/overview', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const h = ctx.helpers;
    const classes = t.classIds.map((id) => {
      const c = db.classes.find((x) => x.id === id);
      const st = h.classStats(id);
      const hw = db.homework.filter((x) => x.classId === id && x.subjectId === t.subjectId);
      return { id, name: c.name, room: c.room, ...st, myHomework: hw.length, isSupervisor: t.supervisorOf === id };
    });
    const hwIds = new Set(db.homework.filter((x) => x.teacherId === t.id).map((x) => x.id));
    const pending = db.submissions.filter((x) => hwIds.has(x.homeworkId) && x.status === 'submitted');
    const students = db.students.filter((x) => t.classIds.includes(x.classId));
    const exams = db.exams.filter((x) => x.teacherId === t.id).map((x) => h.examState(x));
    const reports = db.reports.filter((r) => r.teacherId === t.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    return {
      teacher: { id: t.id, name: t.name, subject: h.subject(t.subjectId), supervisorOf: t.supervisorOf ? h.className(t.supervisorOf) : null, phone: t.phone, email: t.email },
      classes,
      stats: {
        classes: classes.length,
        students: students.length,
        pendingGrading: pending.length,
        avgPct: classes.length ? Math.round(classes.reduce((a, c) => a + c.avgPct, 0) / classes.length * 10) / 10 : 0,
        attendanceRate: classes.length ? Math.round(classes.reduce((a, c) => a + c.attendanceRate, 0) / classes.length * 10) / 10 : 0,
        reportsWritten: reports.length,
        exams: exams.length,
      },
      pending: pending.slice(0, 12).map((sub) => {
        const hw = db.homework.find((x) => x.id === sub.homeworkId);
        const stu = db.students.find((x) => x.id === sub.studentId);
        return {
          id: sub.id, student: stu ? stu.name : '—', studentId: sub.studentId,
          homework: hw ? hw.title : '—', homeworkId: hw ? hw.id : null,
          className: hw ? h.className(hw.classId) : '', submittedAt: sub.submittedAt,
          text: sub.text,
        };
      }),
      exams,
      recentReports: reports.slice(0, 5).map((r) => ({ ...r, student: (db.students.find((x) => x.id === r.studentId) || {}).name })),
      myHomework: db.homework.filter((x) => x.teacherId === t.id).sort((a, b) => (a.dueDate < b.dueDate ? 1 : -1)).slice(0, 12).map((x) => {
        const subs = db.submissions.filter((sb) => sb.homeworkId === x.id);
        return {
          id: x.id, title: x.title, className: h.className(x.classId), dueDate: x.dueDate,
          submitted: subs.length, graded: subs.filter((sb) => sb.status === 'graded').length,
          classSize: db.students.filter((st) => st.classId === x.classId).length,
        };
      }),
    };
  });

  route('GET', '/api/teacher/class/:id', async (ctx) => {
    const { t } = me(ctx);
    const db = store.db;
    const h = ctx.helpers;
    const classId = ctx.params.id;
    if (!t.classIds.includes(classId)) { const e = new Error('الفصل مش من فصولك'); e.status = 403; throw e; }
    const c = db.classes.find((x) => x.id === classId);
    const today = h.todayIso ? h.todayIso() : new Date().toISOString().slice(0, 10);
    const studs = db.students.filter((x) => x.classId === classId).map((st) => {
      const sum = h.studentSummary(st.id);
      const att = db.attendance.find((a) => a.studentId === st.id && a.date === today);
      return {
        id: st.id, name: st.name, code: st.code,
        avgPct: sum ? sum.overall : 0, grade: sum ? sum.grade : '—',
        attendanceRate: sum ? sum.attendance.rate : 100,
        todayStatus: att ? att.status : null,
        homeworkPending: sum ? sum.homeworkStats.pending + sum.homeworkStats.overdue : 0,
      };
    });
    const hw = db.homework.filter((x) => x.classId === classId).sort((a, b) => (a.dueDate < b.dueDate ? 1 : -1)).map((x) => {
      const subs = db.submissions.filter((sb) => sb.homeworkId === x.id);
      return {
        id: x.id, title: x.title, subject: h.subject(x.subjectId), dueDate: x.dueDate,
        submitted: subs.length, graded: subs.filter((sb) => sb.status === 'graded').length, classSize: studs.length,
      };
    });
    return {
      klass: { id: c.id, name: c.name, room: c.room, supervisor: c.supervisorId ? h.teacher(c.supervisorId).name : '—' },
      stats: h.classStats(classId), students: studs, homework: hw,
      timetable: h.todayTimetable(classId), today,
      week: h.weekTimetable(classId), nextSchoolDay: h.nextSchoolDay(),
    };
  });

  route('GET', '/api/teacher/attendance', async (ctx) => {
    const { t } = me(ctx);
    const db = store.db;
    const classId = String(ctx.query.get('classId') || '');
    const date = String(ctx.query.get('date') || new Date().toISOString().slice(0, 10));
    if (!t.classIds.includes(classId)) { const e = new Error('الفصل مش من فصولك'); e.status = 403; throw e; }
    const studs = db.students.filter((x) => x.classId === classId).map((st) => {
      const rec = db.attendance.find((a) => a.studentId === st.id && a.date === date);
      return { id: st.id, name: st.name, status: rec ? rec.status : null };
    });
    return { classId, date, students: studs };
  });

  route('POST', '/api/teacher/attendance', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const classId = String(ctx.body.classId || '');
    const date = String(ctx.body.date || '');
    const records = ctx.body.records || {};
    if (!t.classIds.includes(classId)) { const e = new Error('الفصل مش من فصولك'); e.status = 403; throw e; }
    if (!date) { const e = new Error('اختار التاريخ'); e.status = 400; throw e; }
    let n = 0;
    Object.entries(records).forEach(([studentId, status]) => {
      const st = db.students.find((x) => x.id === studentId);
      if (!st || st.classId !== classId) return;
      const rec = db.attendance.find((a) => a.studentId === studentId && a.date === date);
      if (rec) { rec.status = status; rec.note = ''; }
      else db.attendance.push({ id: store.id('att'), studentId, date, status, note: '' });
      n++;
    });
    logAudit(db, s.userId, 'teacher', 'attendance.save', `تحضير ${ctx.helpers.className(classId)} — ${date} (${n} طالب)`, ctx.ip);
    store.save();
    return { ok: true, saved: n };
  });

  route('POST', '/api/teacher/homework', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const classId = String(ctx.body.classId || '');
    const title = String(ctx.body.title || '').trim();
    const dueDate = String(ctx.body.dueDate || '');
    if (!t.classIds.includes(classId)) { const e = new Error('الفصل مش من فصولك'); e.status = 403; throw e; }
    if (!title) { const e = new Error('اكتب عنوان الواجب'); e.status = 400; throw e; }
    if (!dueDate) { const e = new Error('حدد تاريخ التسليم'); e.status = 400; throw e; }
    const hw = {
      id: store.id('hw'), classId, subjectId: t.subjectId, teacherId: t.id,
      title, description: String(ctx.body.description || '').trim() || 'بدون تفاصيل إضافية.',
      dueDate, createdAt: new Date().toISOString().slice(0, 10), maxScore: Number(ctx.body.maxScore) || 10,
    };
    db.homework.push(hw);
    logAudit(db, s.userId, 'teacher', 'homework.create', `واجب جديد: ${title} — ${ctx.helpers.className(classId)}`, ctx.ip);
    store.save();
    return { ok: true, homework: hw };
  });

  route('GET', '/api/teacher/homework/:id', async (ctx) => {
    const { t } = me(ctx);
    const db = store.db;
    const h = ctx.helpers;
    const hw = db.homework.find((x) => x.id === ctx.params.id);
    if (!hw) { const e = new Error('الواجب غير موجود'); e.status = 404; throw e; }
    const subs = db.submissions.filter((x) => x.homeworkId === hw.id);
    const studs = db.students.filter((x) => x.classId === hw.classId);
    return {
      homework: { ...hw, subject: h.subject(hw.subjectId), className: h.className(hw.classId) },
      rows: studs.map((st) => {
        const sub = subs.find((x) => x.studentId === st.id);
        return {
          studentId: st.id, name: st.name,
          status: sub ? sub.status : (hw.dueDate < new Date().toISOString().slice(0, 10) ? 'missing' : 'notyet'),
          submissionId: sub ? sub.id : null, submittedAt: sub ? sub.submittedAt : null,
          text: sub ? sub.text : null, score: sub ? sub.score : null, feedback: sub ? sub.feedback : null,
          file: sub ? (sub.file || null) : null,
        };
      }),
    };
  });

  route('POST', '/api/teacher/submissions/:id/grade', async (ctx) => {
    const { s } = me(ctx);
    const db = store.db;
    const sub = db.submissions.find((x) => x.id === ctx.params.id);
    if (!sub) { const e = new Error('التسليم غير موجود'); e.status = 404; throw e; }
    const score = Number(ctx.body.score);
    if (!Number.isFinite(score) || score < 0) { const e = new Error('درجة غير صحيحة'); e.status = 400; throw e; }
    sub.score = score;
    sub.feedback = String(ctx.body.feedback || '').trim();
    sub.status = 'graded';
    sub.gradedAt = new Date().toISOString();
    logAudit(db, s.userId, 'teacher', 'submission.grade', `تصحيح واجب — ${score} درجة`, ctx.ip);
    store.save();
    return { ok: true, submission: sub };
  });

  route('POST', '/api/teacher/grades', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const studentId = String(ctx.body.studentId || '');
    const title = String(ctx.body.title || '').trim();
    const score = Number(ctx.body.score);
    const max = Number(ctx.body.max);
    if (!db.students.find((x) => x.id === studentId)) { const e = new Error('الطالب غير موجود'); e.status = 404; throw e; }
    if (!title) { const e = new Error('اكتب اسم التقييم'); e.status = 400; throw e; }
    if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0 || score < 0 || score > max) { const e = new Error('الدرجة لازم تكون بين صفر والنهاية العظمى'); e.status = 400; throw e; }
    const rec = {
      id: store.id('as'), studentId, subjectId: t.subjectId, title,
      type: 'custom', score, max, date: String(ctx.body.date || new Date().toISOString().slice(0, 10)),
      enteredBy: t.id,
    };
    db.assessments.push(rec);
    logAudit(db, s.userId, 'teacher', 'grade.enter', `إدخال درجة ${title}: ${score}/${max}`, ctx.ip);
    store.save();
    return { ok: true, assessment: rec };
  });

  // ---------- دفتر الدرجات ----------
  function gradeColumns(db, classId, subjectId) {
    const ids = new Set(db.students.filter((x) => x.classId === classId).map((s) => s.id));
    const map = new Map();
    db.assessments
      .filter((a) => ids.has(a.studentId) && a.subjectId === subjectId)
      .forEach((a) => {
        const key = `${a.title}|${a.max}|${a.date}`;
        if (!map.has(key)) map.set(key, { key, title: a.title, max: a.max, date: a.date });
      });
    (db.gradeColumns || [])
      .filter((c) => c.classId === classId && c.subjectId === subjectId)
      .forEach((c) => {
        const key = `${c.title}|${c.max}|${c.date}`;
        if (!map.has(key)) map.set(key, { key, title: c.title, max: c.max, date: c.date });
      });
    return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  }

  route('GET', '/api/teacher/gradebook', async (ctx) => {
    const { t } = me(ctx);
    const db = store.db;
    const h = ctx.helpers;
    const classId = String(ctx.query.get('classId') || t.classIds[0]);
    if (!t.classIds.includes(classId)) { const e = new Error('الفصل ده مش بتاعك'); e.status = 403; throw e; }
    const columns = gradeColumns(db, classId, t.subjectId);
    const studs = db.students.filter((x) => x.classId === classId)
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const rows = studs.map((st) => {
      const mine = db.assessments.filter((a) => a.studentId === st.id && a.subjectId === t.subjectId);
      const scores = {};
      mine.forEach((a) => { scores[`${a.title}|${a.max}|${a.date}`] = a.score; });
      const total = mine.reduce((x, a) => x + a.score, 0);
      const maxTotal = mine.reduce((x, a) => x + a.max, 0);
      return {
        id: st.id, name: st.name, code: st.code, scores, total, maxTotal,
        pct: maxTotal ? Math.round((total / maxTotal) * 1000) / 10 : null,
      };
    });
    const cols = columns.map((c) => {
      const vals = rows.map((r) => r.scores[c.key]).filter((v) => typeof v === 'number');
      return { ...c, entered: vals.length, avg: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null };
    });
    return {
      subject: h.subject(t.subjectId),
      classes: t.classIds.map((id) => ({ id, name: h.className(id) })),
      classId, columns: cols, rows,
    };
  });

  route('POST', '/api/teacher/gradebook/column', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const classId = String(ctx.body.classId || '');
    const title = String(ctx.body.title || '').trim();
    const max = Number(ctx.body.max);
    const date = String(ctx.body.date || new Date().toISOString().slice(0, 10));
    if (!t.classIds.includes(classId)) { const e = new Error('الفصل ده مش بتاعك'); e.status = 403; throw e; }
    if (!title) { const e = new Error('اكتب اسم التقييم'); e.status = 400; throw e; }
    if (!Number.isFinite(max) || max <= 0 || max > 100) { const e = new Error('النهاية العظمى لازم تكون بين 1 و 100'); e.status = 400; throw e; }
    const dup = gradeColumns(db, classId, t.subjectId).some((c) => c.title === title && c.max === max);
    if (dup) { const e = new Error('فيه تقييم بنفس الاسم والنهاية العظمى'); e.status = 400; throw e; }
    db.gradeColumns = db.gradeColumns || [];
    db.gradeColumns.push({ id: store.id('gc'), classId, subjectId: t.subjectId, title, max, date, createdBy: t.id });
    logAudit(db, s.userId, 'teacher', 'grade.column', `تقييم جديد: ${title} من ${max}`, ctx.ip);
    store.save();
    return { ok: true };
  });

  route('POST', '/api/teacher/gradebook/score', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const classId = String(ctx.body.classId || '');
    const studentId = String(ctx.body.studentId || '');
    const title = String(ctx.body.title || '').trim();
    const max = Number(ctx.body.max);
    const date = String(ctx.body.date || new Date().toISOString().slice(0, 10));
    const score = Number(ctx.body.score);
    const st = db.students.find((x) => x.id === studentId);
    if (!st || st.classId !== classId || !t.classIds.includes(classId)) { const e = new Error('الطالب مش في الفصل ده'); e.status = 403; throw e; }
    if (!title) { const e = new Error('اسم التقييم ناقص'); e.status = 400; throw e; }
    if (!Number.isFinite(score) || score < 0 || score > max) { const e = new Error(`الدرجة لازم تكون بين صفر و ${max}`); e.status = 400; throw e; }
    let rec = db.assessments.find((a) => a.studentId === studentId && a.subjectId === t.subjectId && a.title === title && a.max === max);
    if (rec) { rec.score = score; rec.date = date; rec.enteredBy = t.id; }
    else {
      rec = { id: store.id('as'), studentId, subjectId: t.subjectId, title, type: 'custom', score, max, date, enteredBy: t.id };
      db.assessments.push(rec);
    }
    logAudit(db, s.userId, 'teacher', 'grade.enter', `${title} — ${st.name}: ${score}/${max}`, ctx.ip);
    store.save();
    return { ok: true, assessment: rec };
  });

  route('POST', '/api/teacher/reports', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const studentId = String(ctx.body.studentId || '');
    const text = String(ctx.body.text || '').trim();
    const type = ['academic', 'behaviour', 'praise'].includes(ctx.body.type) ? ctx.body.type : 'academic';
    if (!db.students.find((x) => x.id === studentId)) { const e = new Error('الطالب غير موجود'); e.status = 404; throw e; }
    if (text.length < 5) { const e = new Error('اكتب نص التقرير'); e.status = 400; throw e; }
    const rep = {
      id: store.id('rp'), studentId, teacherId: t.id, type,
      title: String(ctx.body.title || '').trim() || { academic: 'تقرير مستوى', behaviour: 'ملاحظة سلوكية', praise: 'شكر وتقدير' }[type],
      date: new Date().toISOString().slice(0, 10), text,
    };
    db.reports.push(rep);
    logAudit(db, s.userId, 'teacher', 'report.create', `تقرير لولي أمر الطالب: ${rep.title}`, ctx.ip);
    store.save();
    return { ok: true, report: rep };
  });

  route('POST', '/api/teacher/exams', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const classId = String(ctx.body.classId || '');
    const title = String(ctx.body.title || '').trim();
    const questions = Array.isArray(ctx.body.questions) ? ctx.body.questions : [];
    if (!t.classIds.includes(classId)) { const e = new Error('الفصل مش من فصولك'); e.status = 403; throw e; }
    if (!title) { const e = new Error('اكتب عنوان الامتحان'); e.status = 400; throw e; }
    if (!questions.length) { const e = new Error('ضيف سؤال واحد على الأقل'); e.status = 400; throw e; }
    const clean = questions.map((q, i) => {
      const options = (q.options || []).map((o) => String(o || '').trim());
      if (!q.text || options.filter(Boolean).length < 2) { const e = new Error(`السؤال ${i + 1} ناقص`); e.status = 400; throw e; }
      return {
        id: store.id('q'), text: String(q.text).trim(), options,
        correct: Number(q.correct) || 0, points: Number(q.points) || 5,
      };
    });
    const exam = {
      id: store.id('ex'), classId, subjectId: t.subjectId, teacherId: t.id, title,
      description: String(ctx.body.description || '').trim(),
      durationMin: Number(ctx.body.durationMin) || 15,
      published: !!ctx.body.publish,
      opensAt: String(ctx.body.opensAt || new Date().toISOString().slice(0, 10)),
      closesAt: String(ctx.body.closesAt || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)),
      createdAt: new Date().toISOString().slice(0, 10),
      questions: clean,
    };
    db.exams.push(exam);
    logAudit(db, s.userId, 'teacher', 'exam.create', `إنشاء امتحان: ${title} (${clean.length} سؤال)`, ctx.ip);
    store.save();
    return { ok: true, exam };
  });

  route('POST', '/api/teacher/exams/:id/publish', async (ctx) => {
    const { s, t } = me(ctx);
    const db = store.db;
    const exam = db.exams.find((x) => x.id === ctx.params.id);
    if (!exam) { const e = new Error('الامتحان غير موجود'); e.status = 404; throw e; }
    if (exam.teacherId !== t.id) { const e = new Error('الامتحان مش بتاعك'); e.status = 403; throw e; }
    exam.published = ctx.body.published === undefined ? !exam.published : !!ctx.body.published;
    logAudit(db, s.userId, 'teacher', 'exam.publish', `${exam.published ? 'نشر' : 'إلغاء نشر'} امتحان: ${exam.title}`, ctx.ip);
    store.save();
    return { ok: true, exam };
  });
};

});

__def("api-admin", function (module, exports, require) {
'use strict';
// المدير
module.exports = function register({ route, store, requireRole, logAudit }) {
  const guard = (ctx) => requireRole(ctx, 'admin');

  route('GET', '/api/admin/stats', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const h = ctx.helpers;
    const stats = h.schoolStats();
    const signIns = h.signInStats();
    const exams = db.exams.map((x) => h.examState(x));
    return {
      stats,
      signIns: {
        total: signIns.total,
        parentsActive: signIns.byParent.filter((p) => p.count > 0).length,
        byParent: signIns.byParent.slice(0, 40),
      },
      exams: {
        total: exams.length, published: exams.filter((x) => x.published).length,
        drafts: exams.filter((x) => !x.published).length,
        list: exams.slice(0, 8),
      },
      fees: {
        total: stats.feesTotal, paid: stats.feesPaid, remaining: stats.feesRemaining,
        collectionPct: stats.collectionPct,
        defaulters: db.students.filter((st) => db.fees.some((f) => f.studentId === st.id && !f.paid)).length,
      },
      audit: db.audit.slice(0, 14).map((a) => ({ ...a, userName: (db.users.find((u) => u.id === a.userId) || {}).name || '—' })),
    };
  });

  route('GET', '/api/admin/audit', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const limit = Math.min(Number(ctx.query.get('limit') || 200), 1000);
    const role = ctx.query.get('role');
    const q = (ctx.query.get('q') || '').trim();
    let rows = db.audit;
    if (role) rows = rows.filter((a) => a.role === role);
    if (q) rows = rows.filter((a) => (a.detail || '').includes(q) || (db.users.find((u) => u.id === a.userId) || {}).name?.includes(q));
    const signIns = ctx.helpers.signInStats();
    return {
      rows: rows.slice(0, limit).map((a) => ({ ...a, userName: (db.users.find((u) => u.id === a.userId) || {}).name || '—' })),
      total: rows.length,
      signIns,
    };
  });

  // ---------------- users ----------------
  route('GET', '/api/admin/users', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const role = ctx.query.get('role');
    const rows = db.users.filter((u) => !role || u.role === role).map((u) => {
      let extra = {};
      if (u.role === 'student') {
        const s = db.students.find((x) => x.userId === u.id);
        if (s) extra = { studentId: s.id, classId: s.classId, className: ctx.helpers.className(s.classId), code: s.code, parentName: (db.parents.find((p) => p.id === s.parentId) || {}).name };
      } else if (u.role === 'teacher') {
        const t = db.teachers.find((x) => x.userId === u.id);
        if (t) extra = { teacherId: t.id, subject: (db.subjects.find((s) => s.id === t.subjectId) || {}).name, supervisorOf: t.supervisorOf ? ctx.helpers.className(t.supervisorOf) : null };
      } else if (u.role === 'parent') {
        const p = db.parents.find((x) => x.userId === u.id);
        if (p) extra = { parentId: p.id, children: p.childrenIds.map((c) => (db.students.find((s) => s.id === c) || {}).name).filter(Boolean) };
      }
      return { id: u.id, name: u.name, role: u.role, phone: u.phone, email: u.email, active: u.active !== false, hue: u.hue, ...extra };
    });
    return { users: rows, classes: db.classes.map((c) => ({ id: c.id, name: c.name })), subjects: db.subjects };
  });

  route('POST', '/api/admin/users', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const role = String(ctx.body.role || '');
    const name = String(ctx.body.name || '').trim();
    if (!['student', 'teacher', 'parent', 'admin'].includes(role)) { const e = new Error('الدور غير صحيح'); e.status = 400; throw e; }
    if (name.length < 3) { const e = new Error('اكتب الاسم بالكامل'); e.status = 400; throw e; }
    const user = { id: store.id('u'), role, name, phone: String(ctx.body.phone || ''), email: String(ctx.body.email || ''), active: true, hue: Math.floor(Math.random() * 360) };
    db.users.push(user);
    if (role === 'student') {
      const classId = String(ctx.body.classId || db.classes[0].id);
      const st = {
        id: store.id('stu'), userId: user.id, name, classId, code: '2026' + String(1000 + db.students.length + 1),
        ability: 0.7, parentId: null, guardianName: String(ctx.body.guardianName || ''), guardianPhone: String(ctx.body.guardianPhone || ''), joinedAt: new Date().toISOString().slice(0, 10),
      };
      db.students.push(st);
      if (ctx.body.parentId) {
        const p = db.parents.find((x) => x.id === ctx.body.parentId);
        if (p) { p.childrenIds.push(st.id); st.parentId = p.id; }
      }
    } else if (role === 'teacher') {
      db.teachers.push({
        id: store.id('tch'), userId: user.id, name, subjectId: String(ctx.body.subjectId || db.subjects[0].id),
        phone: user.phone, email: user.email, supervisorOf: null, classIds: db.classes.map((c) => c.id),
      });
    } else if (role === 'parent') {
      db.parents.push({ id: store.id('par'), userId: user.id, name, job: String(ctx.body.job || ''), phone: user.phone, email: user.email, childrenIds: [] });
    }
    logAudit(db, ctx.session.userId, 'admin', 'user.create', `إضافة حساب ${name} (${role})`, ctx.ip);
    store.save();
    return { ok: true, user };
  });

  route('PATCH', '/api/admin/users/:id', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const u = db.users.find((x) => x.id === ctx.params.id);
    if (!u) { const e = new Error('المستخدم غير موجود'); e.status = 404; throw e; }
    if (ctx.body.name) u.name = String(ctx.body.name).trim();
    if (ctx.body.phone !== undefined) u.phone = String(ctx.body.phone);
    if (ctx.body.email !== undefined) u.email = String(ctx.body.email);
    if (ctx.body.active !== undefined) u.active = !!ctx.body.active;
    // keep denormalised names in sync
    const st = db.students.find((x) => x.userId === u.id);
    if (st && ctx.body.name) st.name = u.name;
    const tc = db.teachers.find((x) => x.userId === u.id);
    if (tc && ctx.body.name) tc.name = u.name;
    const pr = db.parents.find((x) => x.userId === u.id);
    if (pr && ctx.body.name) pr.name = u.name;
    if (st && ctx.body.classId) st.classId = ctx.body.classId;
    logAudit(db, ctx.session.userId, 'admin', 'user.update', `تعديل حساب ${u.name}`, ctx.ip);
    store.save();
    return { ok: true, user: u };
  });

  // ---------------- classes ----------------
  route('GET', '/api/admin/classes', async (ctx) => {
    guard(ctx);
    const db = store.db;
    return {
      classes: db.classes.map((c) => ({
        ...c, supervisor: c.supervisorId ? ctx.helpers.teacher(c.supervisorId).name : '—',
        stats: ctx.helpers.classStats(c.id),
      })),
      teachers: db.teachers.map((t) => ({ id: t.id, name: t.name })),
    };
  });

  route('POST', '/api/admin/classes', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const name = String(ctx.body.name || '').trim();
    if (!name) { const e = new Error('اكتب اسم الفصل'); e.status = 400; throw e; }
    const c = { id: store.id('cls'), name, grade: Number(ctx.body.grade) || 1, section: String(ctx.body.section || 'أ'), room: String(ctx.body.room || ''), supervisorId: ctx.body.supervisorId || null };
    db.classes.push(c);
    logAudit(db, ctx.session.userId, 'admin', 'class.create', `إضافة فصل: ${name}`, ctx.ip);
    store.save();
    return { ok: true, class: c };
  });

  route('PATCH', '/api/admin/classes/:id', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const c = db.classes.find((x) => x.id === ctx.params.id);
    if (!c) { const e = new Error('الفصل غير موجود'); e.status = 404; throw e; }
    ['name', 'room', 'section'].forEach((k) => { if (ctx.body[k] !== undefined) c[k] = String(ctx.body[k]); });
    if (ctx.body.grade !== undefined) c.grade = Number(ctx.body.grade);
    if (ctx.body.supervisorId !== undefined) c.supervisorId = ctx.body.supervisorId || null;
    logAudit(db, ctx.session.userId, 'admin', 'class.update', `تعديل فصل: ${c.name}`, ctx.ip);
    store.save();
    return { ok: true, class: c };
  });

  // ---------------- subjects ----------------
  route('GET', '/api/admin/subjects', async (ctx) => {
    guard(ctx);
    const db = store.db;
    return {
      subjects: db.subjects.map((s) => {
        const t = db.teachers.find((x) => x.subjectId === s.id);
        return { ...s, teacher: t ? t.name : '—', teacherId: t ? t.id : null };
      }),
      teachers: db.teachers.map((t) => ({ id: t.id, name: t.name, subjectId: t.subjectId })),
    };
  });

  route('PATCH', '/api/admin/subjects/:id', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const s = db.subjects.find((x) => x.id === ctx.params.id);
    if (!s) { const e = new Error('المادة غير موجودة'); e.status = 404; throw e; }
    if (ctx.body.name) s.name = String(ctx.body.name);
    if (ctx.body.color) s.color = String(ctx.body.color);
    if (ctx.body.teacherId) {
      const t = db.teachers.find((x) => x.id === ctx.body.teacherId);
      if (t) t.subjectId = s.id;
    }
    logAudit(db, ctx.session.userId, 'admin', 'subject.update', `تعديل مادة: ${s.name}`, ctx.ip);
    store.save();
    return { ok: true, subject: s };
  });

  // ---------------- timetable ----------------
  route('GET', '/api/admin/timetable', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const classId = String(ctx.query.get('classId') || db.classes[0].id);
    const grid = [];
    for (let day = 0; day < 5; day++) {
      const periods = [];
      for (let p = 1; p <= 7; p++) {
        const row = db.timetable.find((t) => t.classId === classId && t.day === day && t.period === p);
        periods.push({
          period: p, subjectId: row ? row.subjectId : null,
          subject: row ? ctx.helpers.subject(row.subjectId) : null,
          teacher: row ? ctx.helpers.teacher(row.teacherId).name : '',
          time: ctx.helpers.PERIODS[p - 1],
        });
      }
      grid.push({ day, name: ctx.helpers.DAY_NAMES[day], periods });
    }
    return { classId, classes: db.classes.map((c) => ({ id: c.id, name: c.name })), grid, subjects: db.subjects };
  });

  route('PATCH', '/api/admin/timetable', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const { classId, day, period, subjectId } = ctx.body;
    const c = db.classes.find((x) => x.id === classId);
    if (!c) { const e = new Error('الفصل غير موجود'); e.status = 404; throw e; }
    const sub = db.subjects.find((x) => x.id === subjectId);
    if (!sub) { const e = new Error('المادة غير موجودة'); e.status = 404; throw e; }
    const teacherId = (db.teachers.find((t) => t.subjectId === sub.id) || {}).id || null;
    let row = db.timetable.find((t) => t.classId === classId && t.day === Number(day) && t.period === Number(period));
    if (row) { row.subjectId = sub.id; row.teacherId = teacherId; }
    else { row = { id: store.id('tt'), classId, day: Number(day), period: Number(period), subjectId: sub.id, teacherId }; db.timetable.push(row); }
    logAudit(db, ctx.session.userId, 'admin', 'timetable.update', `تعديل جدول ${c.name}: ${ctx.helpers.DAY_NAMES[day]} الحصة ${period} → ${sub.name}`, ctx.ip);
    store.save();
    return { ok: true, row };
  });

  // ---------------- exams ----------------
  route('GET', '/api/admin/exams', async (ctx) => {
    guard(ctx);
    const db = store.db;
    return {
      exams: db.exams.map((x) => ctx.helpers.examState(x)),
      classes: db.classes.map((c) => ({ id: c.id, name: c.name })),
    };
  });

  route('PATCH', '/api/admin/exams/:id', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const ex = db.exams.find((x) => x.id === ctx.params.id);
    if (!ex) { const e = new Error('الامتحان غير موجود'); e.status = 404; throw e; }
    if (ctx.body.published !== undefined) ex.published = !!ctx.body.published;
    if (ctx.body.title) ex.title = String(ctx.body.title);
    if (ctx.body.durationMin) ex.durationMin = Number(ctx.body.durationMin);
    if (ctx.body.opensAt) ex.opensAt = String(ctx.body.opensAt);
    if (ctx.body.closesAt) ex.closesAt = String(ctx.body.closesAt);
    logAudit(db, ctx.session.userId, 'admin', 'exam.update', `تعديل امتحان: ${ex.title}`, ctx.ip);
    store.save();
    return { ok: true, exam: ex };
  });

  route('DELETE', '/api/admin/exams/:id', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const i = db.exams.findIndex((x) => x.id === ctx.params.id);
    if (i < 0) { const e = new Error('الامتحان غير موجود'); e.status = 404; throw e; }
    const [ex] = db.exams.splice(i, 1);
    logAudit(db, ctx.session.userId, 'admin', 'exam.delete', `حذف امتحان: ${ex.title}`, ctx.ip);
    store.save();
    return { ok: true };
  });

  // ---------------- fees ----------------
  route('GET', '/api/admin/fees', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const status = ctx.query.get('status');
    const classId = ctx.query.get('classId');
    let rows = db.fees.map((f) => {
      const st = db.students.find((x) => x.id === f.studentId) || {};
      return { ...f, studentName: st.name || '—', classId: st.classId, className: ctx.helpers.className(st.classId) };
    });
    if (classId) rows = rows.filter((r) => r.classId === classId);
    if (status === 'unpaid') rows = rows.filter((r) => !r.paid);
    if (status === 'paid') rows = rows.filter((r) => r.paid);
    return {
      rows: rows.slice(0, 400),
      summary: {
        total: rows.reduce((s, f) => s + f.amount, 0),
        paid: rows.reduce((s, f) => s + (f.paid ? f.amount : 0), 0),
        unpaid: rows.reduce((s, f) => s + (!f.paid ? f.amount : 0), 0),
      },
      classes: db.classes.map((c) => ({ id: c.id, name: c.name })),
    };
  });

  route('PATCH', '/api/admin/fees/:id', async (ctx) => {
    guard(ctx);
    const db = store.db;
    const f = db.fees.find((x) => x.id === ctx.params.id);
    if (!f) { const e = new Error('القسط غير موجود'); e.status = 404; throw e; }
    if (ctx.body.paid !== undefined) { f.paid = !!ctx.body.paid; f.paidAt = f.paid ? new Date().toISOString().slice(0, 10) : null; }
    if (ctx.body.amount !== undefined) f.amount = Number(ctx.body.amount);
    if (ctx.body.dueDate) f.dueDate = String(ctx.body.dueDate);
    logAudit(db, ctx.session.userId, 'admin', 'fee.update', `تعديل ${f.label} — ${f.amount} جنيه`, ctx.ip);
    store.save();
    return { ok: true, fee: f };
  });
};

});

__def("api", function (module, exports, require) {
'use strict';
const { makeHelpers, todayIso } = require('./helpers');
const parentApi = require('./api-parent');
const studentApi = require('./api-student');
const teacherApi = require('./api-teacher');
const adminApi = require('./api-admin');

const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 يوم

function createApi(store) {
  const routes = [];

  function route(method, pattern, handler) {
    const keys = [];
    const rx = new RegExp('^' + pattern.replace(/:[a-zA-Z]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
    routes.push({ method, rx, keys, handler });
  }

  function session(token) {
    const db = store.db;
    const s = (db.sessions || []).find((x) => x.token === token);
    if (!s) return null;
    const user = db.users.find((u) => u.id === s.userId);
    if (!user) return null;
    return { ...s, user };
  }

  function logAudit(db, userId, role, action, detail, ip) {
    db.audit.unshift({
      id: store.id('au'), userId, role, action, detail,
      at: new Date().toISOString(), ip: ip || '',
    });
    if (db.audit.length > 4000) db.audit.length = 4000;
  }

  function requireRole(ctx, ...roles) {
    if (!ctx.session) throw httpError(401, 'محتاج تسجيل الدخول');
    if (roles.length && !roles.includes(ctx.session.role)) throw httpError(403, 'الصفحة دي مش متاحة لدورك');
    return ctx.session;
  }

  // ---------------- auth ----------------
  route('POST', '/api/demo-login', async (ctx) => {
    const db = store.db;
    const role = String(ctx.body.role || '');
    const demoMap = db.meta.demo || {};
    const key = demoMap[role];
    if (!key) throw httpError(400, 'دور غير معروف');
    let user;
    if (role === 'parent') { const p = db.parents.find((x) => x.id === key); user = p && db.users.find((u) => u.id === p.userId); }
    else if (role === 'student') { const s = db.students.find((x) => x.id === key); user = s && db.users.find((u) => u.id === s.userId); }
    else if (role === 'teacher') { const t = db.teachers.find((x) => x.id === key); user = t && db.users.find((u) => u.id === t.userId); }
    else { const a = db.users.find((u) => u.id === 'u-' + key) || db.users.find((u) => u.id === key); user = a; }
    if (!user) throw httpError(404, 'الحساب التجريبي غير موجود');

    const token = require('crypto').randomBytes(24).toString('hex');
    db.sessions = (db.sessions || []).filter((s) => new Date(s.createdAt).getTime() > Date.now() - SESSION_MAX_AGE * 1000);
    db.sessions.push({ token, userId: user.id, role: user.role, createdAt: new Date().toISOString() });
    logAudit(db, user.id, user.role, 'login', role === 'parent' ? 'تسجيل دخول من تطبيق ولي الأمر' : `تسجيل دخول (${roleLabel(user.role)})`, ctx.ip);
    store.save();
    return {
      status: 200,
      body: { ok: true, user: publicUser(db, user), redirect: `/app/${user.role}` },
      setCookie: `sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`,
    };
  });

  route('POST', '/api/logout', async (ctx) => {
    const db = store.db;
    if (ctx.session) {
      db.sessions = (db.sessions || []).filter((s) => s.token !== ctx.session.token);
      store.save();
    }
    return { status: 200, body: { ok: true }, clearCookie: 'sid=; Path=/; Max-Age=0' };
  });

  route('GET', '/api/me', async (ctx) => {
    if (!ctx.session) return { status: 200, body: { user: null } };
    return { status: 200, body: { user: publicUser(store.db, ctx.session.user), profile: profileFor(store.db, ctx.session.user) } };
  });

  route('GET', '/api/bootstrap', async (ctx) => {
    const db = store.db;
    const me = ctx.session ? publicUser(db, ctx.session.user) : null;
    return {
      school: db.meta.school,
      term: db.meta.term,
      today: todayIso(),
      me,
      profile: ctx.session ? profileFor(db, ctx.session.user) : null,
      demoAccounts: demoAccounts(db),
      counts: { students: db.students.length, teachers: db.teachers.length, parents: db.parents.length, classes: db.classes.length },
    };
  });

  // ---------------- shared: messages ----------------
  route('GET', '/api/messages', async (ctx) => {
    const s = requireRole(ctx);
    const db = store.db;
    const mine = db.messages.filter((m) => m.fromUserId === s.userId || m.toUserId === s.userId);
    const threads = {};
    mine.forEach((m) => {
      const otherId = m.fromUserId === s.userId ? m.toUserId : m.fromUserId;
      const t = threads[otherId] || (threads[otherId] = { userId: otherId, messages: [] });
      t.messages.push(m);
    });
    const list = Object.values(threads).map((t) => {
      const other = db.users.find((u) => u.id === t.userId) || { id: t.userId, name: '—', role: 'teacher' };
      const msgs = t.messages.sort((a, b) => (a.at < b.at ? -1 : 1));
      return {
        userId: other.id, name: other.name, role: other.role, hue: other.hue,
        subject: subjectOfUser(db, other.id),
        last: msgs[msgs.length - 1],
        unread: msgs.filter((m) => m.toUserId === s.userId && !m.read).length,
        messages: msgs,
      };
    }).sort((a, b) => (a.last.at < b.last.at ? 1 : -1));
    return { threads: list };
  });

  route('POST', '/api/messages', async (ctx) => {
    const s = requireRole(ctx);
    const db = store.db;
    const to = String(ctx.body.toUserId || '');
    const body = String(ctx.body.body || '').trim();
    if (!to || !body) throw httpError(400, 'الرسالة فاضية');
    const target = db.users.find((u) => u.id === to);
    if (!target) throw httpError(404, 'المستلم غير موجود');
    const msg = { id: store.id('msg'), fromUserId: s.userId, toUserId: to, body, at: new Date().toISOString(), read: false };
    db.messages.push(msg);
    db.messages.filter((m) => m.fromUserId === to && m.toUserId === s.userId).forEach((m) => { m.read = true; });
    logAudit(db, s.userId, s.role, 'message.send', `رسالة إلى ${target.name}`, ctx.ip);
    store.save();
    return { status: 200, body: { ok: true, message: msg } };
  });

  route('POST', '/api/messages/read', async (ctx) => {
    const s = requireRole(ctx);
    const db = store.db;
    const withId = String(ctx.body.userId || '');
    if (!withId) throw httpError(400, 'المحادثة غير محددة');
    let n = 0;
    db.messages.forEach((m) => {
      if (m.fromUserId === withId && m.toUserId === s.userId && !m.read) { m.read = true; n += 1; }
    });
    if (n) store.save();
    return { status: 200, body: { ok: true, marked: n } };
  });

  route('GET', '/api/directory', async (ctx) => {
    const s = requireRole(ctx);
    const db = store.db;
    let users = [];
    if (s.role === 'parent') users = db.teachers.map((t) => ({ id: t.userId, name: t.name, role: 'teacher', subject: (db.subjects.find((x) => x.id === t.subjectId) || {}).name }));
    else if (s.role === 'teacher') {
      users = db.parents.map((p) => ({ id: p.userId, name: p.name, role: 'parent', subject: p.childrenIds.map((c) => (db.students.find((x) => x.id === c) || {}).name).join('، ') }));
    } else if (s.role === 'admin') {
      users = db.users.filter((u) => u.role !== 'admin').map((u) => ({ id: u.id, name: u.name, role: u.role }));
    } else {
      users = db.teachers.map((t) => ({ id: t.userId, name: t.name, role: 'teacher' }));
    }
    return { users };
  });

  route('POST', '/api/demo-reset', async (ctx) => {
    store.reset();
    return { status: 200, body: { ok: true } };
  });

  // mount role modules
  const h = () => makeHelpers(store.db);
  [parentApi, studentApi, teacherApi, adminApi].forEach((mod) => mod({ route, store, requireRole, logAudit, httpError, helpers: h }));

  return {
    session,
    async handle(ctx) {
      for (const r of routes) {
        if (r.method !== ctx.method) continue;
        const m = r.rx.exec(ctx.path);
        if (!m) continue;
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        const c = { ...ctx, params, store, helpers: h() };
        try {
          const res = await r.handler(c);
          if (res === undefined || res === null) return { status: 404, body: { error: 'not found' } };
          if (res && res.body !== undefined) return res;
          return { status: 200, body: res };
        } catch (e) {
          return { status: e.status || 500, body: { error: e.message || 'server error' } };
        }
      }
      return null;
    },
  };
}

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

function roleLabel(role) {
  return { parent: 'ولي أمر', student: 'طالب', teacher: 'مدرس', admin: 'مدير' }[role] || role;
}

function subjectOfUser(db, userId) {
  const t = db.teachers.find((x) => x.userId === userId);
  if (t) return (db.subjects.find((s) => s.id === t.subjectId) || {}).name || 'مدرس';
  const p = db.parents.find((x) => x.userId === userId);
  if (p) return 'ولي أمر';
  return '';
}

function publicUser(db, user) {
  const base = { id: user.id, role: user.role, name: user.name, hue: user.hue || 200 };
  if (user.role === 'parent') {
    const p = db.parents.find((x) => x.userId === user.id);
    if (p) return { ...base, parentId: p.id, children: p.childrenIds, phone: p.phone, email: p.email, job: p.job };
  }
  if (user.role === 'student') {
    const s = db.students.find((x) => x.userId === user.id);
    if (s) return { ...base, studentId: s.id, classId: s.classId, className: (db.classes.find((c) => c.id === s.classId) || {}).name };
  }
  if (user.role === 'teacher') {
    const t = db.teachers.find((x) => x.userId === user.id);
    if (t) return { ...base, teacherId: t.id, subjectId: t.subjectId, subject: (db.subjects.find((s) => s.id === t.subjectId) || {}).name, supervisorOf: t.supervisorOf };
  }
  if (user.role === 'admin') {
    const a = db.parents[0]; // placeholder, admin profile stored on users
    return { ...base, title: 'مديرة المدرسة' };
  }
  return base;
}

function profileFor(db, user) {
  if (user.role === 'student') {
    const s = db.students.find((x) => x.userId === user.id);
    return s ? { studentId: s.id, classId: s.classId, className: (db.classes.find((c) => c.id === s.classId) || {}).name } : {};
  }
  if (user.role === 'parent') {
    const p = db.parents.find((x) => x.userId === user.id);
    return p ? { parentId: p.id, childrenIds: p.childrenIds } : {};
  }
  if (user.role === 'teacher') {
    const t = db.teachers.find((x) => x.userId === user.id);
    return t ? { teacherId: t.id, subjectId: t.subjectId, supervisorOf: t.supervisorOf } : {};
  }
  return {};
}

function demoAccounts(db) {
  const out = [];
  const d = db.meta.demo || {};
  const p = db.parents.find((x) => x.id === d.parent);
  const s = db.students.find((x) => x.id === d.student);
  const t = db.teachers.find((x) => x.id === d.teacher);
  const a = db.users.find((u) => u.id === 'u-' + d.admin) || db.users.find((u) => u.id === d.admin);
  if (p) out.push({ role: 'parent', name: p.name, sub: 'أب لطالبين في المدرسة' });
  if (s) out.push({ role: 'student', name: s.name, sub: 'الصف الثالث الإعدادي – أ' });
  if (t) out.push({ role: 'teacher', name: t.name, sub: 'مدرس الرياضيات ومشرف ٣/أ' });
  if (a) out.push({ role: 'admin', name: a.name, sub: 'مديرة المدرسة' });
  return out;
}

module.exports = { createApi, httpError, roleLabel };

});

  /* ---------- تخزين في المتصفح ---------- */
  var DB_KEY = 'nile-school-db-v1';
  var SID_KEY = 'nile-school-sid';
  var buildSeed = require('seed').buildSeed;
  var db = null;

  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('nile-school', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet(k) {
    return idb().then(function (d) {
      return new Promise(function (res, rej) {
        var q = d.transaction('kv', 'readonly').objectStore('kv').get(k);
        q.onsuccess = function () { res(q.result); };
        q.onerror = function () { rej(q.error); };
      });
    });
  }
  function idbSet(k, v) {
    return idb().then(function (d) {
      return new Promise(function (res, rej) {
        var q = d.transaction('kv', 'readwrite').objectStore('kv').put(v, k);
        q.onsuccess = function () { res(); };
        q.onerror = function () { rej(q.error); };
      });
    });
  }

  var timer = null;
  function write() {
    timer = null;
    idbSet(DB_KEY, db).catch(function () {
      try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {}
    });
  }

  var store = {
    get db() { return db; },
    save: function (now) {
      if (now) { clearTimeout(timer); timer = null; return write(); }
      if (timer) return;
      timer = setTimeout(write, 200);
    },
    reset: function () { db = buildSeed(); write(); return db; },
    id: function (prefix) { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
  };

  var ready = idbGet(DB_KEY).catch(function () { return null; }).then(function (saved) {
    db = saved && saved.users ? saved : buildSeed();
    if (!saved) write();
    return true;
  });

  var api = require('api').createApi(store);

  function token() { try { return localStorage.getItem(SID_KEY); } catch (e) { return null; } }

  window.__ENGINE = {
    ready: ready,
    reset: function () { store.reset(); try { localStorage.removeItem(SID_KEY); } catch (e) {} return true; },
    handle: function (req) {
      return ready.then(function () {
        var session = req.token ? api.session(req.token) : null;
        return api.handle({ method: req.method, path: req.path, query: req.query || new URLSearchParams(), body: req.body || {}, session: session, ip: 'browser' })
          .then(function (res) { return res || { status: 404, body: { error: 'not found' } }; });
      });
    },
  };

  /* ---------- fetch -> engine ---------- */
  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var clean = url.split('?')[0];
    if (clean.indexOf('/api/') !== 0) {
      if (origFetch) return origFetch(input, init);
      return Promise.reject(new Error('offline'));
    }
    var method = (init && init.method) || 'GET';
    var body = {};
    if (init && init.body) { try { body = JSON.parse(init.body); } catch (e) { body = {}; } }
    var query = new URLSearchParams(url.split('?')[1] || '');
    return window.__ENGINE.handle({ method: method, path: clean, query: query, body: body, token: token() }).then(function (res) {
      if (res.setCookie) {
        var m = /sid=([^;]+)/.exec(res.setCookie);
        if (m) { try { localStorage.setItem(SID_KEY, m[1]); } catch (e) {} }
      }
      if (res.clearCookie) { try { localStorage.removeItem(SID_KEY); } catch (e) {} }
      return new Response(JSON.stringify(res.body || {}), {
        status: res.status || 200,
        headers: { 'content-type': 'application/json' },
      });
    });
  };
})();
