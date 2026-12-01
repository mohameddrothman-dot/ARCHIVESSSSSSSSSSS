/* =========================================================
   app.js — واجهة التطبيق (الشاشات والأزرار) — مرضى الأرشيف
   ========================================================= */
const S = {
  patients: [], sessions: [],
  settings: { waTemplate: DEFAULT_WA_TEMPLATE, lastBackup: null, firstUse: null },
  docFilter: '', txFilter: '',
  trial: { on: false, expired: false, daysLeft: 0, tampered: false },
  navCount: 0
};

/* ---------- أيقونات ---------- */
const I = {
  archive: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M17 3l4 4-4 4M21 7H7M7 21l-4-4 4-4M3 17h14"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  wa: '<svg viewBox="0 0 24 24" class="fill"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.3A11.8 11.8 0 0 0 1.8 17.7L.1 24l6.4-1.7A11.8 11.8 0 0 0 23.8 12a11.7 11.7 0 0 0-3.4-8.5z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>'
};

/* ---------- أدوات ---------- */
const $ = sel => document.querySelector(sel);
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
function sessionsOf(pid) { return S.sessions.filter(s => s.patientId === pid); }
function getPatient(id) { return S.patients.find(p => p.id === id); }
function realCount() { return S.patients.filter(p => !p.demo).length; }
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2500);
}
function go(hash) { location.hash = '#/' + hash; }
function goBackOr(hash) { if (S.navCount > 0) history.back(); else location.replace('#/' + hash); }
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

async function load() {
  S.patients = await DB.getAll('patients');
  S.sessions = await DB.getAll('sessions');
  S.settings.waTemplate = await DB.getSetting('waTemplate', DEFAULT_WA_TEMPLATE);
  if (OLD_WA_TEMPLATES.includes(S.settings.waTemplate)) S.settings.waTemplate = DEFAULT_WA_TEMPLATE;
  S.settings.lastBackup = await DB.getSetting('lastBackup', null);
  S.settings.firstUse = await DB.getSetting('firstUse', null);
}

/* =========================================================
   النسخة التجريبية
   - مدة محددة من أول فتح (DEMO.days)، بعدها بيصير التطبيق "قراءة فقط"
   - عدد مرضى محدود (DEMO.maxPatients)
   - ما في تصدير/استيراد نسخ احتياطية (البيانات ما بتنتقل لنسخة تانية)
   - إرجاع ساعة الموبايل لورا بيوقف التجربة
   ========================================================= */
async function checkTrial() {
  const tr = S.trial;
  tr.on = !!DEMO.enabled;
  if (!tr.on) return;
  const t = todayStr();
  // أول استعمال: أقدم تاريخ محفوظ (بقاعدة البيانات أو بالمتصفح)
  const cands = [await DB.getSetting('trialStart', null), lsGet('arch-trial-start')].filter(Boolean).sort();
  const start = cands[0] || t;
  await DB.setSetting('trialStart', start); lsSet('arch-trial-start', start);
  // آخر يوم انفتح فيه التطبيق — إذا اليوم أقدم منه، الساعة انرجعت لورا
  const seen = [await DB.getSetting('trialSeen', null), lsGet('arch-trial-seen')].filter(Boolean).sort().pop() || t;
  tr.tampered = t < seen || t < start;
  const last = t > seen ? t : seen;
  await DB.setSetting('trialSeen', last); lsSet('arch-trial-seen', last);
  const used = diffDays(last, start);
  tr.daysLeft = Math.max(0, DEMO.days - used);
  tr.expired = tr.tampered || tr.daysLeft <= 0;
}
function canEdit() { return !(S.trial.on && S.trial.expired); }
function canAddPatient() { return canEdit() && !(S.trial.on && realCount() >= DEMO.maxPatients); }
/* بيرجّع true إذا العملية ممنوعة (وبيطلّع رسالة) */
function blocked() {
  if (canEdit()) return false;
  alert('انتهت مدة النسخة التجريبية.\nفيك تشوف البيانات بس ما فيك تعدّل.\n\n' + DEMO.contact);
  return true;
}
function trialBanner() {
  const tr = S.trial;
  if (!tr.on) return '';
  if (tr.expired) return '<div class="banner danger">' + I.lock + '<div><b>' + (tr.tampered ? 'تم تغيير تاريخ الجهاز — النسخة التجريبية موقوفة.' : 'انتهت مدة النسخة التجريبية.') +
    '</b> التطبيق صار للقراءة بس.<br>' + esc(DEMO.contact) + '</div></div>';
  const n = realCount();
  return '<div class="banner trial">' + I.lock + '<div><b>نسخة تجريبية</b> — باقي ' + daysTxt(tr.daysLeft) +
    ' · المرضى ' + n + ' من ' + DEMO.maxPatients + '<br><small>' + esc(DEMO.contact) + '</small></div></div>';
}

/* ---------- المواعيد ---------- */
/* الموعد الجاي إذا لسا ما فات */
function upcoming(p) {
  const a = nextAppointment(sessionsOf(p.id));
  return a && a.date >= todayStr() ? a : null;
}
/* موعد فات وما انسجّلت بعده جلسة */
function overdue(p) {
  const a = nextAppointment(sessionsOf(p.id));
  return a && a.date < todayStr() ? a : null;
}
/* زر صغير لتحديد/تعديل الموعد بدون ما تفوت على صفحة المريض */
function apptBtn(p, label, cls) {
  if (!canEdit()) return '';
  return '<button class="mini-btn ' + (cls || '') + '" onclick="event.stopPropagation();App.openAppt(\'' + p.id + '\')">' + label + '</button>';
}

/* ---------- واتساب ---------- */
function waMessage(p) {
  const a = upcoming(p);
  if (a) return fillTemplate(S.settings.waTemplate, p.name, a);
  const o = overdue(p);
  if (o) return fillTemplate(MISSED_MSG, p.name, o);
  return fillTemplate(NO_APPT_MSG, p.name);
}
function waButton(p, big) {
  const link = p.phone ? waLink(p.phone, waMessage(p)) : null;
  if (!link) return big ? '' : '<span class="wa-btn disabled" title="ما في رقم">' + I.wa + '</span>';
  return '<a class="wa-btn' + (big ? ' big' : '') + '" href="' + esc(link) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()" aria-label="واتساب">' +
    I.wa + (big ? '<span>واتساب</span>' : '') + '</a>';
}

/* ---------- عناصر مشتركة ---------- */
function txBadge(type, extra) {
  const t = TX_TYPES[type];
  return t ? '<span class="tx" style="--tx:' + t.color + '">' + esc(extra ? t.label : t.short) + '</span>' : '';
}
function patientRow(p) {
  const d = doctorById(p.doctorId), tx = currentTx(p), sub = [];
  if (tx) sub.push(txBadge(tx.type));
  if (d) sub.push(esc(d.short));
  const a = upcoming(p);
  if (a) sub.push('الموعد: ' + fmtShort(a.date) + (a.time ? ' ' + fmtTime(a.time) : ''));
  if (p.demo) sub.push('<span class="badge muted">مثال</span>');
  const o = overdue(p);
  return '<div class="row" onclick="go(\'patient/' + p.id + '\')">' +
    '<div class="row-main"><div class="row-title">' + esc(p.name) + (o ? ' <span class="badge late">فات موعده</span>' : '') + '</div>' +
    '<div class="row-sub">' + (sub.join(' · ') || '—') + '</div></div>' + waButton(p) + '</div>';
}
function emptyBox(txt) { return '<div class="empty">' + txt + '</div>'; }
function fab() {
  if (!canEdit()) return '';
  return '<button class="fab" onclick="App.newPatient()">' + I.plus + '<span>مريض جديد</span></button>';
}
function backupBanner() {
  if (S.trial.on || !realCount()) return '';
  const ref = S.settings.lastBackup || S.settings.firstUse;
  const days = ref ? diffDays(todayStr(), ref.slice(0, 10)) : 999;
  if (days <= 7) return '';
  const txt = S.settings.lastBackup ? 'آخر نسخة احتياطية من ' + daysTxt(days) : 'لسا ما عملت أي نسخة احتياطية';
  return '<div class="banner warn">' + I.alert + '<div><b>' + txt + '.</b> البيانات موجودة بس على هالموبايل، إذا ضاع بتضيع.</div>' +
    '<button class="btn small" onclick="App.exportBackup()">صدّر الآن</button></div>';
}

/* ---------- الشاشة الرئيسية ---------- */
function viewHome() {
  const all = S.patients;
  const byTx = {}, byDoc = {};
  for (const p of all) {
    const tx = currentTx(p); if (tx) byTx[tx.type] = (byTx[tx.type] || 0) + 1;
    if (p.doctorId) byDoc[p.doctorId] = (byDoc[p.doctorId] || 0) + 1;
  }
  const txCards = Object.entries(TX_TYPES).map(([k, t]) =>
    '<button class="stat" style="--tx:' + t.color + '" onclick="App.openList(\'\',\'' + k + '\')"><b>' + (byTx[k] || 0) + '</b><span>' + t.label + '</span></button>').join('');
  const docRows = DOCTORS.map(d =>
    '<div class="row slim" onclick="App.openList(\'' + esc(d.id) + '\',\'\')"><div class="row-main"><div class="row-title">' + esc(d.full) + '</div></div>' +
    '<span class="count">' + (byDoc[d.id] || 0) + '</span></div>').join('');
  const recent = all.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);
  // المواعيد القادمة (من اليوم لأسبوع)
  const t = todayStr(), until = addDays(t, 7);
  const appts = all.map(p => ({ p, a: upcoming(p) })).filter(x => x.a && x.a.date <= until)
    .sort((x, y) => (x.a.date + x.a.time).localeCompare(y.a.date + y.a.time));
  let apptHtml = '', lastDate = '';
  for (const x of appts) {
    if (x.a.date !== lastDate) {
      lastDate = x.a.date;
      apptHtml += '<div class="day-head">' + fmtDate(x.a.date) + (x.a.date === t ? ' <span class="badge today">اليوم</span>' : '') + '</div>';
    }
    apptHtml += '<div class="row" onclick="go(\'patient/' + x.p.id + '\')"><div class="row-main"><div class="row-title">' + esc(x.p.name) + '</div>' +
      '<div class="row-sub">' + (x.a.time ? apptBtn(x.p, '🕑 ' + fmtTime(x.a.time)) || '<span class="tag">' + fmtTime(x.a.time) + '</span>'
        : apptBtn(x.p, '🕑 حدد الوقت', 'warn') || 'بدون وقت') + '</div></div>' + waButton(x.p) + '</div>';
  }
  // المواعيد اللي فاتت (ما انسجّلت جلسة بعدها) — الأحدث أولاً
  const missed = all.map(p => ({ p, a: overdue(p) })).filter(x => x.a).sort((x, y) => y.a.date.localeCompare(x.a.date));
  const missedHtml = missed.map(x => '<div class="row" onclick="go(\'patient/' + x.p.id + '\')"><div class="row-main"><div class="row-title">' + esc(x.p.name) +
    ' <span class="badge late">فات ' + daysTxt(diffDays(t, x.a.date)) + '</span></div>' +
    '<div class="row-sub">كان موعده ' + fmtDate(x.a.date) + (x.a.time ? ' ' + fmtTime(x.a.time) : '') + '</div>' +
    '<div class="row-sub">' + apptBtn(x.p, '📅 موعد جديد', 'warn') + '</div></div>' + waButton(x.p) + '</div>').join('');
  const nUntimed = appts.filter(x => !x.a.time).length;
  return trialBanner() + backupBanner() +
    (missed.length ? '<div class="banner danger" onclick="document.getElementById(\'missed\').scrollIntoView({behavior:\'smooth\'})" style="cursor:pointer">' + I.alert +
      '<div><b>' + (missed.length === 1 ? 'في مريض فاته موعده' : 'في ' + missed.length + ' مرضى فاتهم موعدهم') + '.</b> تواصل معهم وحدد موعد جديد.</div></div>' : '') +
    (nUntimed ? '<div class="banner warn">' + I.alert + '<div>' + (nUntimed === 1 ? 'في موعد' : 'في ' + nUntimed + ' مواعيد') + ' هالأسبوع بدون وقت — اكبس "حدد الوقت".</div></div>' : '') +
    '<div class="search-box">' + I.search + '<input id="q" type="search" placeholder="ابحث باسم المريض أو رقمه…" oninput="App.search(this.value)" autocomplete="off"></div>' +
    '<div id="qres"></div>' +
    (missed.length ? '<h2 id="missed" class="txt-late">مواعيد فاتت <span class="count late">' + missed.length + '</span></h2><div class="card list">' + missedHtml + '</div>' : '') +
    '<h2>المواعيد القادمة <small>(أسبوع)</small> <span class="count">' + appts.length + '</span></h2>' +
    (apptHtml ? '<div class="card list">' + apptHtml + '</div>' : emptyBox('ما في مواعيد خلال هالأسبوع')) +
    '<h2>نوع المعالجة <span class="count">' + all.length + '</span></h2>' +
    '<div class="stats">' + txCards + '</div>' +
    '<h2>الأطباء المشرفين</h2><div class="card list">' + docRows + '</div>' +
    '<h2>آخر المرضى المضافين</h2>' +
    (recent.length ? '<div class="card list">' + recent.map(patientRow).join('') + '</div>' : emptyBox('ما في مرضى لسا')) +
    fab();
}

/* ---------- قائمة الأرشيف ---------- */
function viewArchive() {
  const g = S.docFilter, f = S.txFilter;
  const arr = S.patients.filter(p => (!g || p.doctorId === g) && (!f || (currentTx(p) || {}).type === f))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const chip = (val, label) => '<button class="chip' + (f === val ? ' on' : '') + '" onclick="App.setTx(\'' + val + '\')">' + label + '</button>';
  const docOpts = '<option value="">كل الأطباء</option>' + DOCTORS.map(d => '<option value="' + esc(d.id) + '"' + (g === d.id ? ' selected' : '') + '>' + esc(d.full) + '</option>').join('');
  return trialBanner() +
    '<select class="filter" onchange="App.setDoc(this.value)">' + docOpts + '</select>' +
    '<div class="chips">' + chip('', 'الكل') + Object.entries(TX_TYPES).map(([k, t]) => chip(k, t.label)).join('') + '</div>' +
    '<p class="hint">' + arr.length + ' مريض</p>' +
    (arr.length ? '<div class="card list">' + arr.map(patientRow).join('') + '</div>' : emptyBox('ما في مرضى هون')) +
    fab();
}

/* ---------- صفحة المريض ---------- */
function viewPatient(id) {
  const p = getPatient(id);
  if (!p) return emptyBox('المريض مو موجود');
  const t = todayStr(), ss = sortSessionsDesc(sessionsOf(id)), d = doctorById(p.doctorId), tx = currentTx(p), ed = canEdit();
  let h = trialBanner() + '<div class="card p-head">' +
    '<div class="p-name">' + esc(p.name) + '</div>' +
    '<div class="p-tags">' + (tx ? txBadge(tx.type, true) : '') + (p.demo ? ' <span class="badge muted">مثال</span>' : '') + '</div>' +
    '<dl>' +
    '<dt>الموبايل</dt><dd>' + (p.phone ? '<a href="tel:' + esc(p.phone) + '" dir="ltr">' + esc(p.phone) + '</a>' : '—') + '</dd>' +
    '<dt>الطبيب المشرف</dt><dd>' + (d ? esc(d.full) : '—') + '</dd>' +
    '<dt>بداية العلاج</dt><dd>' + fmtDate(p.startDate) + (p.startDate ? ' <small>(' + durationTxt(p.startDate, t) + ')</small>' : '') + '</dd>' +
    (p.notes ? '<dt>ملاحظات</dt><dd>' + nl2br(p.notes) + '</dd>' : '') +
    '</dl><div class="btn-row">' + waButton(p, true) +
    (p.phone ? '<a class="btn" href="tel:' + esc(p.phone) + '">' + I.phone + 'اتصال</a>' : '') +
    (ed ? '<button class="btn" onclick="go(\'edit/' + p.id + '\')">' + I.edit + 'تعديل</button>' : '') + '</div></div>';

  // الموعد الجاي
  const na = nextAppointment(ss), late = na && na.date < t;
  h += '<div class="card next-box"><span>الموعد الجاي:</span> <b>' + (na ? apptTxt(na) : 'مو محدد') + '</b>' +
    (late ? ' <span class="badge late">فات</span>' : na && na.date === t ? ' <span class="badge today">اليوم</span>' : '') +
    (ed && ss.length ? '<div class="btn-row"><button class="btn small" onclick="App.openAppt(\'' + p.id + '\')">📅 ' +
      (late ? 'حدد موعد جديد' : na && !na.time ? 'حدد الوقت' : na ? 'تعديل الموعد' : 'حدد موعد') + '</button></div>' : '') + '</div>';

  // التشخيص
  const dxSel = DX.filter(g => p.dx && p.dx[g.key]);
  h += '<div class="card"><h3>التشخيص</h3>' +
    (dxSel.length ? '<ul class="dx-list">' + dxSel.map(g => '<li' + (g.key === 'transverse' ? ' class="wide"' : '') + '><span>' + g.label + '</span><b>' + esc(p.dx[g.key]) + '</b></li>').join('') + '</ul>' : '') +
    (p.diagnosis ? '<p class="text-block">' + nl2br(p.diagnosis) + '</p>' : '') +
    (!dxSel.length && !p.diagnosis ? '<p class="hint">لم يُكتب بعد</p>' : '') + '</div>';

  // الوسائل العلاجية
  h += '<div class="card"><h3>الوسائل العلاجية</h3>' +
    (p.means ? '<p class="text-block">' + nl2br(p.means) + '</p>' : '<p class="hint">لم تُكتب بعد</p>') + '</div>';

  // نوع المعالجة + السجل
  h += viewTxHistory(p, t, ed);

  h += '<h2>سجل الجلسات <span class="count">' + ss.length + '</span></h2>' +
    (ed ? '<button class="btn primary block" onclick="go(\'session/' + p.id + '\')">' + I.plus + 'تسجيل جلسة جديدة</button>' : '');
  h += ss.length ? ss.map(s => sessionCard(p, s, ed)).join('') : emptyBox('ما في جلسات مسجّلة');
  if (ed) h += '<button class="btn danger-outline block mt" onclick="App.deletePatient(\'' + p.id + '\')">' + I.trash + 'حذف المريض</button>';

  // نافذة تغيير نوع المعالجة
  if (ed && tx) h += '<dialog id="txd" class="sheet"><form class="form" onsubmit="App.saveTxChange(event,\'' + p.id + '\')">' +
    '<h3>تغيير نوع المعالجة</h3><p class="hint">الحالي: <b>' + TX_TYPES[tx.type].label + '</b> من ' + fmtShort(tx.from) +
    '. رح ينحفظ بالسجل مع مدّته.</p>' +
    '<div class="lbl">النوع الجديد</div><div class="seg seg-1">' +
    Object.entries(TX_TYPES).filter(([k]) => k !== tx.type).map(([k, v], i) =>
      '<label class="seg-opt"><input type="radio" name="type" value="' + k + '"' + (i === 0 ? ' checked' : '') + '><span>' + v.label + '</span></label>').join('') + '</div>' +
    '<label>تاريخ التغيير<input type="date" name="date" required value="' + t + '"' + (tx.from ? ' min="' + addDays(tx.from, 1) + '"' : '') + '></label>' +
    '<div class="btn-row"><button class="btn primary" type="submit">حفظ</button>' +
    '<button class="btn" type="button" onclick="this.closest(\'dialog\').close()">إلغاء</button></div></form></dialog>';
  return h;
}

function viewTxHistory(p, t, ed) {
  const h = p.txHistory || [];
  if (!h.length) return '<div class="card"><h3>نوع المعالجة</h3><p class="hint">مو محدد.</p>' +
    (ed ? '<button class="btn block" onclick="go(\'edit/' + p.id + '\')">' + I.edit + 'تحديد نوع المعالجة</button>' : '') + '</div>';
  const items = h.map((e, i) => {
    const cur = i === h.length - 1, end = cur ? t : e.to;
    return '<li class="' + (cur ? 'cur' : '') + '" style="--tx:' + TX_TYPES[e.type].color + '">' +
      '<div><b>' + TX_TYPES[e.type].label + '</b>' + (cur ? ' <span class="badge ok">الحالي</span>' : '') + (i === 0 && h.length > 1 ? ' <span class="badge muted">الخيار الأول</span>' : '') + '</div>' +
      '<div class="tl-sub">' + (e.from ? 'من ' + fmtShort(e.from) : 'من بداية العلاج') + (cur ? ' حتى الآن' : ' إلى ' + fmtShort(e.to)) +
      ' — <b>' + (e.from ? durationTxt(e.from, end) : '—') + '</b></div></li>';
  }).join('');
  return '<div class="card"><h3>نوع المعالجة</h3><ol class="timeline">' + items + '</ol>' +
    (ed ? '<div class="btn-row"><button class="btn" onclick="App.openTxChange()">' + I.swap + 'تغيير نوع المعالجة</button>' +
      (h.length > 1 ? '<button class="btn" onclick="App.undoTxChange(\'' + p.id + '\')">' + I.undo + 'تراجع عن آخر تغيير</button>' : '') + '</div>' : '') + '</div>';
}

function sessionCard(p, s, ed) {
  const field = (label, v) => v ? '<div class="s-field"><span>' + label + '</span>' + nl2br(v) + '</div>' : '';
  return '<div class="card session">' +
    '<div class="s-head"><b>' + fmtDate(s.date) + '</b>' + (ed ? '<div class="s-actions">' +
    '<button class="icon-btn" onclick="go(\'session/' + p.id + '/' + s.id + '\')" aria-label="تعديل">' + I.edit + '</button>' +
    '<button class="icon-btn" onclick="App.deleteSession(\'' + s.id + '\')" aria-label="حذف">' + I.trash + '</button></div>' : '') + '</div>' +
    field('العمل المنجز', s.work) + field('المطلوب بالجلسة الجاية', s.nextRequired) + field('ملاحظات', s.notes) +
    (s.nextDate ? '<div class="s-field"><span>الموعد الجاي</span>' + apptTxt({ date: s.nextDate, time: s.nextTime }) + '</div>' : '') +
    '</div>';
}

/* ---------- نموذج المريض ---------- */
function viewPatientForm(id) {
  const isNew = !id;
  const p = id ? getPatient(id) : { name: '', phone: '', doctorId: S.docFilter || '', startDate: todayStr(), notes: '', dx: {}, diagnosis: '', means: '', txHistory: [] };
  if (!p) return emptyBox('المريض مو موجود');
  const tx = currentTx(p), canPickTx = !tx;
  const docOpts = '<option value="" disabled' + (p.doctorId ? '' : ' selected') + '>— اختار الطبيب —</option>' +
    DOCTORS.map(d => '<option value="' + esc(d.id) + '"' + (p.doctorId === d.id ? ' selected' : '') + '>' + esc(d.full) + '</option>').join('');
  const txBtns = Object.entries(TX_TYPES).map(([k, v]) =>
    '<label class="seg-opt"><input type="radio" name="tx" value="' + k + '"' + ((tx ? tx.type : S.txFilter) === k ? ' checked' : '') + '><span>' + v.label + '</span></label>').join('');
  const dx = DX.map(g => '<div class="dx-group"><small>' + g.label + '</small><div class="pills">' +
    g.options.map(o => '<label class="pill"><input type="radio" name="dx_' + g.key + '" value="' + esc(o) + '"' + (p.dx && p.dx[g.key] === o ? ' checked' : '') + '><span>' + esc(o) + '</span></label>').join('') +
    '</div></div>').join('');
  return '<form class="card form" onsubmit="App.savePatient(event,' + (id ? '\'' + id + '\'' : 'null') + ')">' +
    '<label>الاسم *<input name="name" required value="' + esc(p.name) + '"></label>' +
    '<label>رقم الموبايل<input name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx" value="' + esc(p.phone) + '"></label>' +
    '<label>الطبيب المشرف *<select name="doctorId" required>' + docOpts + '</select></label>' +
    '<label>تاريخ بداية العلاج *<input name="startDate" type="date" required value="' + esc(p.startDate) + '"></label>' +
    '<div class="lbl">نوع المعالجة *</div>' +
    (canPickTx ? '<div class="seg seg-3">' + txBtns + '</div>'
      : '<div class="banner info"><div>الحالي: <b>' + TX_TYPES[tx.type].label + '</b>. لتغييره استعمل زر "تغيير نوع المعالجة" بصفحة المريض لينحفظ بالسجل مع المدة.</div></div>') +
    '<div class="dx-field"><div class="lbl">التشخيص</div>' + dx +
    '<textarea name="diagnosis" rows="2" placeholder="ملاحظات تشخيصية إضافية…">' + esc(p.diagnosis) + '</textarea>' +
    '<p class="hint">كبسة تانية على الخيار بتلغيه.</p></div>' +
    '<label>الوسائل العلاجية<textarea name="means" rows="3" placeholder="مثلاً: جهاز Twin Block، توسيع سريع Hyrax، مطاط صنف ثاني…">' + esc(p.means) + '</textarea></label>' +
    '<label>ملاحظات عامة<textarea name="notes" rows="2">' + esc(p.notes) + '</textarea></label>' +
    '<button class="btn primary block" type="submit">حفظ</button></form>';
}

/* ---------- نموذج الجلسة ---------- */
function viewSessionForm(pid, sid) {
  const p = getPatient(pid);
  if (!p) return emptyBox('المريض مو موجود');
  // جلسة جديدة: الوقت الافتراضي = وقت آخر موعد للمريض (غالباً نفس الساعة)
  const lastTime = (nextAppointment(sessionsOf(pid)) || {}).time || '';
  const s = sid ? S.sessions.find(x => x.id === sid) : { date: todayStr(), work: '', nextRequired: '', notes: '', nextDate: '', nextTime: lastTime };
  if (!s) return emptyBox('الجلسة مو موجودة');
  return '<form class="card form" onsubmit="App.saveSession(event,\'' + pid + '\',' + (sid ? '\'' + sid + '\'' : 'null') + ')">' +
    '<div class="form-for">' + esc(p.name) + '</div>' +
    '<label>تاريخ الجلسة<input name="date" type="date" required value="' + esc(s.date) + '" onchange="App.apptUI(true)"></label>' +
    '<label>العمل المنجز<textarea name="work" rows="3">' + esc(s.work) + '</textarea></label>' +
    '<label>المطلوب بالجلسة الجاية<textarea name="nextRequired" rows="2">' + esc(s.nextRequired) + '</textarea></label>' +
    '<label>ملاحظات<textarea name="notes" rows="2">' + esc(s.notes) + '</textarea></label>' +

    '<div class="appt-box"><div class="lbl">الموعد الجاي</div>' + apptPicker(s.nextDate, s.nextTime) + '</div>' +
    '<button class="btn primary block" type="submit">حفظ الجلسة</button></form>';
}

/* أدوات اختيار الموعد (مدة + يوم من الأسبوع + ساعة + دقائق) — بنموذج الجلسة وبنافذة الموعد السريعة */
function apptPicker(nextDate, nextTime, timeFirst) {
  const [hh, mm] = (nextTime || '').split(':');
  const dateHtml = '<div class="quick">' + '<button type="button" class="chip" data-q="0" onclick="App.quickNext(0)">بدون</button>' +
    QUICK_NEXT.map(([q, l]) => '<button type="button" class="chip" data-q="' + q + '" onclick="App.quickNext(\'' + q + '\')">' + l + '</button>').join('') + '</div>' +
    '<div id="wk"></div>' +
    '<label class="small-lbl">أو اختار أي تاريخ<input name="nextDate" type="date" value="' + esc(nextDate || '') + '" onchange="App.apptUI(true)"></label>';
  const timeHtml = '<div class="lbl">الساعة</div><div class="pills" id="hours">' +
    HOURS.map(h => '<button type="button" class="pill-btn" data-h="' + pad2(h) + '" onclick="App.pickHour(\'' + pad2(h) + '\')">' + hourLabel(h) + '</button>').join('') + '</div>' +
    '<div class="lbl">الدقائق</div><div class="pills" id="mins">' +
    MINUTES.map(m => '<button type="button" class="pill-btn" dir="ltr" data-m="' + m + '" onclick="App.pickMin(\'' + m + '\')">:' + m + '</button>').join('') +
    '<button type="button" class="pill-btn ghost" onclick="App.pickHour(\'\')">بدون وقت</button></div>';
  return (timeFirst ? timeHtml + '<div class="lbl">تغيير التاريخ</div>' + dateHtml : dateHtml + timeHtml) +
    '<input type="hidden" name="nextTime" value="' + esc(nextTime || '') + '" data-h="' + esc(hh || '') + '" data-m="' + esc(mm || '') + '">' +
    '<div id="next-label" class="appt-preview"></div>';
}

/* ---------- الإعدادات ---------- */
function viewSettings() {
  const lb = S.settings.lastBackup, tr = S.trial;
  const demoCount = S.patients.filter(p => p.demo).length;
  let h = trialBanner() + '<div class="card form"><h3>رسالة واتساب</h3>' +
    '<p class="hint">استعمل {الاسم} و{الموعد} و{الوقت} وبينحطوا أوتوماتيكياً من آخر جلسة. إذا ما في موعد جاي بتنبعت تحية بس.</p>' +
    '<textarea id="wa-tpl" rows="3">' + esc(S.settings.waTemplate) + '</textarea>' +
    '<div class="btn-row"><button class="btn primary" onclick="App.saveTemplate()">حفظ</button>' +
    '<button class="btn" onclick="App.resetTemplate()">النص الافتراضي</button></div>' +
    '<p class="hint">مثال: ' + esc(fillTemplate(S.settings.waTemplate, 'أحمد', { date: addDays(todayStr(), 21), time: '10:30' })) + '</p></div>';

  if (tr.on) h += '<div class="card form"><h3>النسخ الاحتياطي</h3>' +
    '<p class="hint">' + I.lock.replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-3px"') + ' التصدير والاستيراد متاحين بالنسخة الكاملة بس.</p></div>';
  else h += '<div class="card form"><h3>النسخ الاحتياطي</h3>' +
    '<p>آخر نسخة: <b>' + (lb ? fmtDate(lb.slice(0, 10)) : 'ولا مرة') + '</b></p>' +
    '<p class="hint">بينزل ملف بمجلد التنزيلات (Downloads). ابعتو لحالك على واتساب أو حطّو على Google Drive ليكون بأمان.</p>' +
    '<button class="btn primary block" onclick="App.exportBackup()">تصدير نسخة احتياطية</button>' +
    '<label class="btn block">استيراد نسخة احتياطية<input type="file" accept=".json,application/json" hidden onchange="App.importBackup(this)"></label></div>';

  h += '<div class="card form"><h3>أمثلة توضيحية</h3>' +
    '<p class="hint">' + (demoCount ? 'في ' + demoCount + ' مرضى أمثلة (ما بينحسبوا من العدد).' : 'ما في أمثلة.') + '</p>' +
    (canEdit() ? (demoCount ? '<button class="btn danger-outline block" onclick="App.deleteDemo()">حذف الأمثلة</button>'
      : '<button class="btn block" onclick="App.addDemo()">إضافة أمثلة</button>') : '') + '</div>' +

    '<div class="card form"><h3>عن التطبيق</h3><p class="hint">' + (tr.on ? '<b>نسخة تجريبية.</b> ' : '<b>النسخة الكاملة.</b> ') +
    'كل البيانات محفوظة على هالجهاز بس، وما بتنبعت لأي مكان. ' +
    'عدد المرضى: ' + S.patients.length + ' — عدد الجلسات: ' + S.sessions.length + '</p></div>';
  return h;
}

/* ---------- التنقّل ---------- */
const TITLES = { home: 'أرشيف التقويم', archive: 'مرضى الأرشيف', settings: 'الإعدادات' };

function render() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
  const [view, a, b] = parts;
  let html, title = TITLES[view] || '', tab = view, sub = false;
  // النسخة التجريبية المنتهية: ما في نماذج تعديل
  if (!canEdit() && (view === 'new' || view === 'edit' || view === 'session')) { location.replace('#/' + (a && view !== 'new' ? 'patient/' + a : 'home')); return; }
  switch (view) {
    case 'archive': html = viewArchive(); break;
    case 'settings': html = viewSettings(); sub = true; break;
    case 'patient': { const p = getPatient(a); html = viewPatient(a); title = p ? p.name : ''; tab = 'archive'; sub = true; break; }
    case 'edit': html = viewPatientForm(a); title = 'تعديل المريض'; tab = 'archive'; sub = true; break;
    case 'new': html = viewPatientForm(null); title = 'مريض جديد'; tab = 'archive'; sub = true; break;
    case 'session': html = viewSessionForm(a, b); title = b ? 'تعديل جلسة' : 'جلسة جديدة'; tab = 'archive'; sub = true; break;
    default: html = viewHome(); tab = 'home'; title = TITLES.home;
  }
  $('#title').textContent = title;
  $('#demo-tag').hidden = !S.trial.on;
  $('#back').hidden = !sub;
  $('#main').innerHTML = html;
  document.querySelectorAll('.tabbar a').forEach(el => el.classList.toggle('on', el.dataset.tab === tab));
  if (view === 'new' || view === 'edit') App.bindPills();
  if (view === 'session') App.apptUI(true);
}

/* ---------- الأفعال (الأزرار) ---------- */
const App = {
  search(q) {
    const box = $('#qres'), n = normalizeArabic(q), digits = q.replace(/\D/g, '');
    if (!n) { box.innerHTML = ''; return; }
    const res = S.patients.filter(p => normalizeArabic(p.name).includes(n) || (digits.length >= 3 && String(p.phone || '').replace(/\D/g, '').includes(digits)));
    box.innerHTML = '<div class="card list">' + (res.length ? res.map(patientRow).join('') : '<div class="empty">ما في نتائج</div>') + '</div>';
  },
  openList(doc, tx) { S.docFilter = doc; S.txFilter = tx; go('archive'); },
  setDoc(v) { S.docFilter = v; render(); },
  setTx(v) { S.txFilter = v; render(); },

  newPatient() {
    if (blocked()) return;
    if (!canAddPatient()) return alert('وصلت للحد الأقصى بالنسخة التجريبية (' + DEMO.maxPatients + ' مرضى).\n\n' + DEMO.contact);
    go('new');
  },
  /* كبسة تانية على نفس خيار التشخيص بتلغيه */
  bindPills() {
    document.querySelectorAll('.pill input').forEach(r => {
      r.addEventListener('pointerdown', () => { r.wasChecked = r.checked; });
      r.addEventListener('click', () => { if (r.wasChecked) { r.checked = false; r.wasChecked = false; } });
    });
  },
  async savePatient(e, id) {
    e.preventDefault();
    if (blocked()) return;
    if (!id && !canAddPatient()) return alert('وصلت للحد الأقصى بالنسخة التجريبية.\n\n' + DEMO.contact);
    const f = new FormData(e.target);
    const p = id ? JSON.parse(JSON.stringify(getPatient(id))) : { id: DB.newId(), createdAt: Date.now(), txHistory: [] };
    p.name = (f.get('name') || '').trim();
    p.phone = (f.get('phone') || '').replace(/\s/g, '');
    p.doctorId = f.get('doctorId') || '';
    p.startDate = f.get('startDate') || '';
    p.diagnosis = (f.get('diagnosis') || '').trim();
    p.means = (f.get('means') || '').trim();
    p.notes = (f.get('notes') || '').trim();
    p.dx = {};
    for (const g of DX) { const v = f.get('dx_' + g.key); if (v) p.dx[g.key] = v; }
    if (!p.name) return toast('اكتب اسم المريض');
    if (!p.doctorId) return toast('اختار الطبيب المشرف');
    if (!p.startDate) return toast('حط تاريخ بداية العلاج');
    p.txHistory = p.txHistory || [];
    if (!p.txHistory.length) {
      const tx = f.get('tx');
      if (!tx) return toast('اختار نوع المعالجة');
      p.txHistory = [{ type: tx, from: p.startDate, to: '' }];
    } else {
      // أول نوع معالجة بيبلّش دايماً من بداية العلاج
      if (p.txHistory.length > 1 && p.startDate >= p.txHistory[1].from) return toast('تاريخ البداية لازم يكون قبل أول تغيير بنوع المعالجة (' + fmtShort(p.txHistory[1].from) + ')');
      p.txHistory[0].from = p.startDate;
    }
    if (p.phone && !isValidSyrianPhone(p.phone) && !confirm('رقم الموبايل مو بصيغة 09xxxxxxxx (10 أرقام). بدك تحفظ هيك؟')) return;
    await DB.put('patients', p); await load();
    toast('انحفظ ✓');
    if (id) goBackOr('patient/' + id); else location.replace('#/patient/' + p.id);
  },
  async deletePatient(id) {
    if (blocked()) return;
    const p = getPatient(id);
    if (!confirm('متأكد بدك تحذف "' + p.name + '" مع كل جلساته؟ ما في رجعة.')) return;
    await DB.removePatient(id, sessionsOf(id).map(s => s.id)); await load();
    toast('انحذف'); location.replace('#/archive');
  },

  openTxChange() { if (blocked()) return; $('#txd').showModal(); },
  async saveTxChange(e, pid) {
    e.preventDefault();
    if (blocked()) return;
    const f = e.target, type = f.elements.type.value, date = f.elements.date.value;
    const p = JSON.parse(JSON.stringify(getPatient(pid))), cur = currentTx(p);
    if (!type || !date) return toast('اختار النوع والتاريخ');
    if (cur.from && date <= cur.from) return toast('تاريخ التغيير لازم يكون بعد ' + fmtShort(cur.from));
    cur.to = date;
    p.txHistory.push({ type, from: date, to: '' });
    await DB.put('patients', p); await load();
    $('#txd').close(); toast('انسجّل التغيير ✓'); render();
  },
  async undoTxChange(pid) {
    if (blocked()) return;
    const p = JSON.parse(JSON.stringify(getPatient(pid)));
    if (!p.txHistory || p.txHistory.length < 2) return;
    const last = p.txHistory[p.txHistory.length - 1], prev = p.txHistory[p.txHistory.length - 2];
    if (!confirm('إلغاء آخر تغيير (' + TX_TYPES[last.type].label + ' من ' + fmtShort(last.from) + ') والرجوع لـ ' + TX_TYPES[prev.type].label + '؟')) return;
    p.txHistory.pop(); prev.to = '';
    await DB.put('patients', p); await load(); toast('تم التراجع'); render();
  },

  /* ---------- اختيار الموعد الجاي (تاريخ + يوم من الأسبوع + ساعة) ---------- */
  _f() { return document.querySelector('dialog[open] form') || document.querySelector('form'); },

  /* نافذة سريعة لتحديد/تعديل موعد المريض (من الرئيسية أو صفحة المريض) */
  openAppt(pid) {
    if (blocked()) return;
    const s = sortSessionsDesc(sessionsOf(pid))[0], p = getPatient(pid), t = todayStr();
    if (!s) return toast('سجّل جلسة للمريض أول');
    const missed = s.nextDate && s.nextDate < t;
    const old = $('#apd'); if (old) old.remove();
    const d = document.createElement('dialog');
    d.id = 'apd'; d.className = 'sheet tall';
    d.innerHTML = '<form class="form" data-same="1" onsubmit="App.saveAppt(event,\'' + s.id + '\')">' +
      '<h3>موعد ' + esc(p.name) + '</h3>' +
      (missed ? '<p class="hint txt-late">الموعد القديم (' + fmtDate(s.nextDate) + ') فات. المدة بتنحسب من اليوم.</p>' : '<p class="hint">المدة بتنحسب من اليوم.</p>') +
      '<input type="hidden" name="date" value="' + t + '">' +
      (s.nextDate && !missed ? '<p class="appt-cur">📅 ' + fmtDate(s.nextDate) + '</p>' : '') +
      apptPicker(missed ? '' : s.nextDate, s.nextTime, !!s.nextDate && !missed) +
      '<div class="btn-row"><button class="btn primary" type="submit">حفظ الموعد</button>' +
      '<button class="btn" type="button" onclick="this.closest(\'dialog\').close()">إلغاء</button></div></form>';
    d.addEventListener('close', () => d.remove());
    document.body.appendChild(d);
    d.showModal();
    App.apptUI(true);
  },
  async saveAppt(e, sid) {
    e.preventDefault();
    if (blocked()) return;
    const f = e.target, s = { ...S.sessions.find(x => x.id === sid) };
    s.nextDate = f.elements.nextDate.value || '';
    s.nextTime = s.nextDate ? f.elements.nextTime.value || '' : '';
    if (s.nextDate && s.nextDate < todayStr()) return toast('اختار تاريخ من اليوم ولقدّام');
    if (s.nextDate && !s.nextTime && !confirm('ما حددت الساعة. بدك تحفظ بدون وقت؟')) return;
    await DB.put('sessions', s); await load();
    f.closest('dialog').close();
    toast(s.nextDate ? 'انحفظ الموعد ✓' : 'انلغى الموعد'); render();
  },
  quickNext(q) {
    const f = App._f(), d = f.elements.date.value || todayStr();
    f.elements.nextDate.value = q == 0 ? '' : q === 'm' ? addMonths(d, 1) : q === 'm2' ? addMonths(d, 2) : addDays(d, +q);
    S.wk = null; App.apptUI();
  },
  pickDay(date) { App._f().elements.nextDate.value = date; App.apptUI(); },
  shiftWeek(n) { const f = App._f(); S.wk = addDays(S.wk || weekStart(f.elements.nextDate.value || todayStr()), 7 * n); App.apptUI(); },
  pickHour(h) {
    const inp = App._f().elements.nextTime;
    inp.dataset.h = h; if (!h) inp.dataset.m = ''; else if (!inp.dataset.m) inp.dataset.m = '00';
    App.apptUI();
  },
  pickMin(m) {
    const inp = App._f().elements.nextTime;
    if (!inp.dataset.h) return toast('اختار الساعة أول');
    inp.dataset.m = m; App.apptUI();
  },
  /* بيرسم شريط أيام الأسبوع وبيلوّن الأزرار المختارة */
  apptUI(resetWeek) {
    const f = App._f(); if (!f || !f.elements.nextDate) return;
    if (resetWeek) S.wk = null;
    const sDate = f.elements.date.value || todayStr(), nd = f.elements.nextDate.value, t = todayStr();
    const ti = f.elements.nextTime;
    ti.value = ti.dataset.h ? ti.dataset.h + ':' + (ti.dataset.m || '00') : '';
    // أزرار المدة
    f.querySelectorAll('.quick .chip').forEach(c => {
      const q = c.dataset.q;
      const target = q === '0' ? '' : q === 'm' ? addMonths(sDate, 1) : q === 'm2' ? addMonths(sDate, 2) : addDays(sDate, +q);
      c.classList.toggle('on', target === nd);
    });
    // شريط الأسبوع (سبت ← جمعة)
    const ws = S.wk || weekStart(nd || addDays(sDate, 7));
    S.wk = ws;
    let days = '';
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i), dis = f.dataset.same ? d < sDate : d <= sDate, [, m, dd] = d.split('-');
      days += '<button type="button" class="wk-day' + (d === nd ? ' on' : '') + (weekday(d) === 5 ? ' fri' : '') + '"' + (dis ? ' disabled' : '') +
        ' onclick="App.pickDay(\'' + d + '\')"><span>' + DAY_NAMES[weekday(d)] + '</span><b>' + (+dd) + '/' + (+m) + '</b></button>';
    }
    const weeksAway = Math.round(diffDays(ws, weekStart(sDate)) / 7);
    const same = !!f.dataset.same;
    f.querySelector('#wk').innerHTML = '<div class="wk-head"><button type="button" class="icon-btn" onclick="App.shiftWeek(-1)" aria-label="الأسبوع السابق">' +
      '<svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button><span>' +
      (weeksAway <= 0 ? (same ? 'هالأسبوع' : 'أسبوع الجلسة') : weeksAway === 1 ? 'الأسبوع الجاي' : 'بعد ' + weeksAway + ' أسابيع') + ' <small>(' + fmtShort(ws).replace(/\/\d+$/, '') + ' – ' + fmtShort(addDays(ws, 6)).replace(/\/\d+$/, '') + ')</small></span>' +
      '<button type="button" class="icon-btn" onclick="App.shiftWeek(1)" aria-label="الأسبوع التالي"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button></div>' +
      '<div class="wk-days">' + days + '</div>';
    // الساعة والدقائق
    f.querySelectorAll('#hours .pill-btn[data-h]').forEach(b => b.classList.toggle('on', b.dataset.h === ti.dataset.h));
    f.querySelectorAll('#mins .pill-btn[data-m]').forEach(b => { b.classList.toggle('on', !!ti.dataset.h && b.dataset.m === ti.dataset.m); b.disabled = !ti.dataset.h; });
    // الملخص
    const lab = f.querySelector('#next-label'), gap = diffDays(nd, sDate);
    if (!nd) lab.innerHTML = '<span class="muted">ما في موعد جاي</span>';
    else lab.innerHTML = '📅 <b>' + fmtDate(nd) + '</b>' + (ti.value ? ' — 🕑 <b>' + fmtTime(ti.value) + '</b>' : ' — <span class="txt-late">اختار الساعة</span>') +
      '<div class="muted">' + (same && gap === 0 ? 'اليوم' : 'بعد ' + daysTxt(gap) + (same ? ' من اليوم' : ' من الجلسة')) + (nd < t ? ' — ⚠️ هالتاريخ فات' : '') + '</div>';
  },

  async saveSession(e, pid, sid) {
    e.preventDefault();
    if (blocked()) return;
    const f = new FormData(e.target), old = sid ? S.sessions.find(x => x.id === sid) : null;
    const s = old ? { ...old } : { id: DB.newId(), patientId: pid, createdAt: Date.now() };
    s.date = f.get('date') || todayStr();
    s.work = (f.get('work') || '').trim();
    s.nextRequired = (f.get('nextRequired') || '').trim();
    s.notes = (f.get('notes') || '').trim();
    s.nextDate = f.get('nextDate') || '';
    s.nextTime = s.nextDate ? (f.get('nextTime') || '') : '';
    if (s.nextDate && s.nextDate <= s.date) return toast('الموعد الجاي لازم يكون بعد تاريخ الجلسة');
    if (s.nextDate && !s.nextTime && !confirm('ما حددت ساعة الموعد. بدك تحفظ بدون وقت؟')) return;
    if (getPatient(pid).demo) s.demo = true;
    await DB.put('sessions', s); await load();
    toast('انحفظت الجلسة ✓'); goBackOr('patient/' + pid);
  },
  async deleteSession(sid) {
    if (blocked()) return;
    if (!confirm('حذف هالجلسة؟')) return;
    await DB.remove('sessions', sid); await load(); toast('انحذفت'); render();
  },

  async saveTemplate() {
    const v = $('#wa-tpl').value.trim();
    if (!v) return toast('النص فاضي');
    await DB.setSetting('waTemplate', v); S.settings.waTemplate = v; toast('انحفظ ✓'); render();
  },
  async resetTemplate() {
    await DB.setSetting('waTemplate', DEFAULT_WA_TEMPLATE); S.settings.waTemplate = DEFAULT_WA_TEMPLATE; toast('رجع النص الافتراضي'); render();
  },

  async exportBackup() {
    if (S.trial.on) return alert('التصدير متاح بالنسخة الكاملة بس.\n\n' + DEMO.contact);
    const data = { app: 'ortho-archive', version: 1, exportedAt: new Date().toISOString(),
      patients: S.patients, sessions: S.sessions, settings: { waTemplate: S.settings.waTemplate } };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'archive-backup-' + todayStr() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    const now = new Date().toISOString();
    await DB.setSetting('lastBackup', now); S.settings.lastBackup = now;
    toast('نزلت النسخة الاحتياطية ✓'); render();
  },
  async importBackup(input) {
    if (S.trial.on) { input.value = ''; return alert('الاستيراد متاح بالنسخة الكاملة بس.'); }
    const file = input.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'ortho-archive' || !Array.isArray(data.patients) || !Array.isArray(data.sessions)) throw new Error('bad');
      if (!confirm('الملف فيه ' + data.patients.length + ' مريض و' + data.sessions.length + ' جلسة.\nرح ينحذف كل شي موجود حالياً وينستبدل بمحتوى الملف. متأكد؟')) return;
      await DB.replaceAll(data.patients, data.sessions);
      if (data.settings && data.settings.waTemplate) await DB.setSetting('waTemplate', data.settings.waTemplate);
      await DB.setSetting('lastBackup', new Date().toISOString());
      await load(); toast('رجعت البيانات ✓'); render();
    } catch (err) {
      alert('هالملف مو نسخة احتياطية صالحة من تطبيق الأرشيف.');
    } finally { input.value = ''; }
  },

  async deleteDemo() {
    if (blocked()) return;
    if (!confirm('حذف كل مرضى الأمثلة مع جلساتهم؟')) return;
    for (const p of S.patients.filter(x => x.demo)) await DB.removePatient(p.id, sessionsOf(p.id).map(s => s.id));
    await load(); toast('انحذفت الأمثلة'); render();
  },
  async addDemo() { if (blocked()) return; await seedDemo(); await load(); toast('انضافت الأمثلة'); render(); }
};

/* ---------- أمثلة توضيحية (3 مرضى وهميين) ---------- */
async function seedDemo() {
  const t = todayStr();
  const P = o => ({ id: DB.newId(), createdAt: Date.now(), demo: true, notes: '', diagnosis: '', means: '', dx: {}, ...o });
  const Ss = (pid, o) => ({ id: DB.newId(), patientId: pid, createdAt: Date.now(), demo: true, work: '', nextRequired: '', notes: '', ...o });
  const d = i => DOCTORS[i % DOCTORS.length].id;
  const s1 = addDays(t, -420), s2 = addDays(t, -250), s3 = addDays(t, -60), ch = addDays(s1, 190);
  const a = P({ name: 'سامر الخطيب (مثال)', phone: '0911111111', doctorId: d(0), startDate: s1,
    dx: { skeletal: 'ثاني', growth: 'أفقي', overbite: 'عميقة', overjet: 'زائدة' },
    means: 'Twin Block ثم أجهزة ثابتة MBT 0.022', txHistory: [{ type: 'functional', from: s1, to: ch }, { type: 'fixed', from: ch, to: '' }] });
  const b = P({ name: 'ليلى حداد (مثال)', phone: '0922222222', doctorId: d(3), startDate: s2,
    dx: { skeletal: 'أول', growth: 'طبيعي', overbite: 'طبيعية', overjet: 'طبيعية', transverse: 'عضة معكوسة أحادية الجانب' },
    means: 'صفيحة توسيع علوية مع برغي', txHistory: [{ type: 'removable', from: s2, to: '' }] });
  const c = P({ name: 'كريم نصر (مثال)', phone: '0933333333', doctorId: d(5), startDate: s3,
    dx: { skeletal: 'ثالث', growth: 'عمودي', overbite: 'مفتوحة', overjet: 'معكوسة', transverse: 'عضة معكوسة ثنائية الجانب' },
    diagnosis: 'تضيق فك علوي', means: 'جهاز Hyrax + قناع وجهي', txHistory: [{ type: 'fixed', from: s3, to: '' }] });
  const sessions = [
    Ss(a.id, { date: s1, work: 'تسليم جهاز Twin Block' }),
    Ss(a.id, { date: ch, work: 'إيقاف الجهاز الوظيفي + تركيب الأجهزة الثابتة', nextRequired: 'تبديل السلك' }),
    Ss(a.id, { date: addDays(t, -18), work: 'تبديل السلك', nextRequired: 'تبديل السلك', nextDate: addDays(t, 3), nextTime: '10:30' }),
    Ss(b.id, { date: s2, work: 'تسليم صفيحة التوسيع', nextRequired: 'تفعيل البرغي', nextDate: addDays(t, 1), nextTime: '' }),
    Ss(c.id, { date: s3, work: 'إلصاق Hyrax', notes: 'تفعيل مرتين يومياً', nextDate: addDays(t, -4), nextTime: '09:15' })
  ];
  for (const p of [a, b, c]) await DB.put('patients', p);
  for (const s of sessions) await DB.put('sessions', s);
}

/* ---------- التشغيل ---------- */
async function start() {
  try {
    await load();
    if (!S.settings.firstUse) { const now = new Date().toISOString(); await DB.setSetting('firstUse', now); S.settings.firstUse = now; }
    await checkTrial();
    if (!(await DB.getSetting('demoSeeded', false)) && S.patients.length === 0) { await seedDemo(); await DB.setSetting('demoSeeded', true); await load(); }
  } catch (err) {
    $('#main').innerHTML = '<div class="banner danger">صار خطأ بفتح قاعدة البيانات: ' + esc(err.message) + '</div>';
    return;
  }
  window.addEventListener('hashchange', () => { S.navCount++; render(); window.scrollTo(0, 0); });
  $('#back').onclick = () => goBackOr('home');
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  // إعادة الفحص والرسم عند فتح التطبيق بيوم جديد
  let lastDay = todayStr();
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden && todayStr() !== lastDay) { lastDay = todayStr(); await checkTrial(); render(); }
  });
}

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
start();
