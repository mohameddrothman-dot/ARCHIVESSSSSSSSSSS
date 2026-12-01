/* =========================================================
   logic.js — الإعدادات الثابتة (الأطباء، التشخيص، نوع المعالجة، النسخة التجريبية)
   أي تعديل على القوائم بيصير من هالملف بس.
   ========================================================= */

/* ---------- النسخة التجريبية ----------
   enabled: true  = نسخة تجريبية (ديمو) بحدود
   enabled: false = النسخة الكاملة (للبيع) بدون أي حدود
   بعد أي تعديل كبّر رقم VERSION بملف sw.js */
const DEMO = {
  enabled: true,
  days: 14,          // مدة التجربة بالأيام من أول فتح
  maxPatients: 10,   // أقصى عدد مرضى بالتجربة
  contact: 'للحصول على النسخة الكاملة تواصل مع د. محمد'   // ← حط رقمك هون
};

/* ---------- الأطباء المشرفين (بيترتبوا أبجدياً أوتوماتيكياً) ---------- */
const DOCTORS = [
  'أ. د. محمد يونس حجير',
  'أ. د. محمد يوسف',
  'أ. د. رانيا حداد',
  'أ. د. موفق عجاج',
  'أ. د. كندة سلطان',
  'أ. د. ندى راجع',
  'أ. د. محمد غسان دندشلي'
].map(n => ({ full: n, short: n.replace(/^أ\.\s*د\.\s*/, '') }))
  .sort((a, b) => a.short.localeCompare(b.short, 'ar'))
  /* المعرّف مبني على الاسم (مو الترتيب) لحتى ما يتلخبط إذا انضاف طبيب جديد */
  .map(d => ({ id: 'dr-' + d.short, ...d }));
function doctorById(id) { return DOCTORS.find(d => d.id === id) || null; }

/* ---------- التشخيص (نفس أسلوب برنامج العيادات + الخلل العرضي) ---------- */
const DX = [
  { key: 'skeletal', label: 'الصنف الهيكلي', options: ['أول', 'ثاني', 'ثالث'] },
  { key: 'growth', label: 'نموذج النمو', options: ['عمودي', 'طبيعي', 'أفقي'] },
  { key: 'overbite', label: 'التغطية', options: ['مفتوحة', 'حد لحد', 'ضحلة', 'طبيعية', 'عميقة', 'مغطية'] },
  { key: 'overjet', label: 'البروز', options: ['معكوسة', 'حد لحد', 'طبيعية', 'زائدة'] },
  { key: 'transverse', label: 'الخلل العرضي', options: ['عضة معكوسة أحادية الجانب', 'عضة معكوسة ثنائية الجانب'] }
];

/* ---------- نوع المعالجة (المجموعات) ---------- */
const TX_TYPES = {
  removable: { label: 'جهاز متحرك', short: 'متحرك', color: '#2563eb' },
  functional: { label: 'جهاز وظيفي', short: 'وظيفي', color: '#d97706' },
  fixed: { label: 'جهاز ثابت', short: 'ثابت', color: '#9333ea' }
};

/* رسالة واتساب: {الاسم} {الموعد} {الوقت} بينحطوا أوتوماتيكياً من آخر جلسة */
const DEFAULT_WA_TEMPLATE = 'مرحباً {الاسم}، بذكّرك إنو عندك موعد تقويم يوم {الموعد} الساعة {الوقت}. قسم التقويم';
const OLD_WA_TEMPLATES = ['مرحباً {الاسم}، معك قسم التقويم.'];
const NO_APPT_MSG = 'مرحباً {الاسم}، معك قسم التقويم.';
const MISSED_MSG = 'مرحباً {الاسم}، فاتك موعد التقويم يوم {الموعد}. يرجى التواصل معنا لتحديد موعد جديد. قسم التقويم';

/* أزرار الموعد السريعة وساعات الدوام (لاختيار الوقت بكبسة) */
const QUICK_NEXT = [[7, 'أسبوع'], [14, 'أسبوعين'], [21, '3 أسابيع'], [28, '4 أسابيع'], ['m', 'شهر'], ['m2', 'شهرين']];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];
const MINUTES = ['00', '15', '30', '45'];

/* ---------- أدوات التواريخ (كل التواريخ نصوص بصيغة YYYY-MM-DD) ---------- */
const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function pad2(n) { return String(n).padStart(2, '0'); }
function toDay(s) { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); }
function fromDay(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function addDays(s, n) { return fromDay(toDay(s) + n); }
function diffDays(a, b) { return toDay(a) - toDay(b); } // a - b
function addMonths(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}
/* أول يوم (السبت) بالأسبوع اللي فيه التاريخ */
function weekStart(s) { return addDays(s, -((weekday(s) + 1) % 7)); }
/* "14:30" ← "2:30 بعد الظهر" */
function fmtTime(t) {
  if (!t) return '';
  let [h, m] = t.split(':').map(Number);
  const part = h < 12 ? 'صباحاً' : h < 17 ? 'بعد الظهر' : 'مساءً';
  const h12 = h % 12 || 12;
  return h12 + ':' + pad2(m) + ' ' + part;
}
function hourLabel(h) { return (h % 12 || 12) + (h < 12 ? ' ص' : ' م'); }
function weekday(s) { return new Date(toDay(s) * 864e5).getUTCDay(); }
function fmtDate(s) {
  if (!s) return '—';
  const [y, m, d] = s.split('-');
  return DAY_NAMES[weekday(s)] + ' ' + (+d) + '/' + (+m) + '/' + y;
}
function fmtShort(s) { if (!s) return '—'; const [y, m, d] = s.split('-'); return (+d) + '/' + (+m) + '/' + y; }
function daysTxt(n) {
  n = Math.abs(n);
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومين';
  if (n >= 3 && n <= 10) return n + ' أيام';
  return n + ' يوم';
}
/* مدة بين تاريخين: "سنة و3 أشهر و5 أيام" */
function durationTxt(from, to) {
  if (!from || !to || to < from) return '—';
  const [y1, m1, d1] = from.split('-').map(Number), [y2, m2, d2] = to.split('-').map(Number);
  let months = (y2 - y1) * 12 + (m2 - m1), days = d2 - d1;
  if (days < 0) { months--; days += new Date(Date.UTC(y2, m2 - 1, 0)).getUTCDate(); }
  const y = Math.floor(months / 12), m = months % 12, parts = [];
  if (y) parts.push(y === 1 ? 'سنة' : y === 2 ? 'سنتين' : y + (y <= 10 ? ' سنوات' : ' سنة'));
  if (m) parts.push(m === 1 ? 'شهر' : m === 2 ? 'شهرين' : m + (m <= 10 ? ' أشهر' : ' شهر'));
  if (days || !parts.length) parts.push(days === 0 ? 'أقل من يوم' : daysTxt(days));
  return parts.join(' و');
}

/* ---------- الجلسات ---------- */
function sortSessionsDesc(list) {
  return list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
}

/* الموعد الجاي = الموعد المسجّل بآخر جلسة */
function nextAppointment(sessions) {
  const last = sortSessionsDesc(sessions)[0];
  if (!last || !last.nextDate) return null;
  return { date: last.nextDate, time: last.nextTime || '' };
}
function apptTxt(a) { return a ? fmtDate(a.date) + (a.time ? ' — ' + fmtTime(a.time) : '') : ''; }

/* ---------- سجل نوع المعالجة ----------
   p.txHistory = [{ type, from, to }]  — آخر عنصر هو الحالي (to فاضي) */
function currentTx(p) { const h = p.txHistory || []; return h.length ? h[h.length - 1] : null; }

/* ---------- واتساب ---------- */
function normalizePhone(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('09') && d.length === 10) d = '963' + d.slice(1);
  else if (d.startsWith('9') && d.length === 9) d = '963' + d;
  return d;
}
function isValidSyrianPhone(phone) { return /^09\d{8}$/.test(String(phone || '').replace(/\s/g, '')); }
function waLink(phone, message) {
  const num = normalizePhone(phone);
  if (!num) return null;
  return 'https://wa.me/' + num + (message ? '?text=' + encodeURIComponent(message) : '');
}
function fillTemplate(tpl, name, appt) {
  if (appt && !appt.time) tpl = tpl.replace(/\s*(بال|ال)?ساعة\s*\{الوقت\}/, '');  // موعد بدون وقت: منشيل "الساعة"
  return tpl.split('{الاسم}').join(name)
    .split('{الموعد}').join(appt ? fmtDate(appt.date) : '(حدد الموعد)')
    .split('{الوقت}').join(appt && appt.time ? fmtTime(appt.time) : '(حدد الوقت)');
}

/* ---------- بحث بالاسم (بيتجاهل الهمزات والتشكيل) ---------- */
function normalizeArabic(s) {
  return String(s || '').toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .trim();
}
