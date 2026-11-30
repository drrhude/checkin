/**
 * CVC Check-In — Google Apps Script backend
 * Colleyville Chiropractic | CVC Spine
 *
 * All patient data (PHI) lives ONLY in this Google account (Sheets + Drive),
 * which is covered by the practice's Google Workspace BAA. The GitHub pages
 * (checkin.html kiosk + waiting.html) store nothing — they just talk to this script.
 *
 * SETUP (one time — see SETUP.md):
 *   1. Paste this file into a new Apps Script project (script.google.com) while
 *      signed in to the practice Google Workspace account.
 *   2. Run  setup()  once from the editor and approve permissions.
 *   3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 *   4. Run  showKeys()  and copy the Kiosk key / Doctor key + the web-app URL
 *      into the settings (⚙) of checkin.html and waiting.html.
 */

// ───────────────────────────── CLINIC CONFIG ─────────────────────────────
const CLINIC = {
  name: 'Colleyville Chiropractic',
  sub: 'CVC Spine',
  address: '1001 Glade Rd, Suite 120, Colleyville, TX 76034',
  phone: '(817) 420-7696',
  provider: 'Jonathan Urrutia, DC',
  logoUrl: 'https://drrhude.github.io/checkin/cvc-logo-olive.png',
  tz: 'America/Chicago'
};

const PATIENT_HEADERS = ['patientId','firstName','lastName','dob','createdAt','carePrefs','prefsUpdatedAt','prefsUpdatedBy'];
const VISIT_HEADERS = ['visitId','patientId','patientName','checkedInAt','dos','status','room','services','pain','overall','regions','redFlags','oneTap','subjectiveJson','ptSigFileId','visitType','providerJson','completedAt','noteFileId','noteUrl','janeUploaded'];

// ───────────────────────────── SETUP ─────────────────────────────
function setup() {
  const props = PropertiesService.getScriptProperties();
  let rootId = props.getProperty('ROOT_FOLDER_ID');
  let root;
  if (rootId) { root = DriveApp.getFolderById(rootId); }
  else {
    root = DriveApp.createFolder('CVC Check-In (PHI — do not share)');
    props.setProperty('ROOT_FOLDER_ID', root.getId());
  }
  if (!props.getProperty('NOTES_FOLDER_ID')) props.setProperty('NOTES_FOLDER_ID', root.createFolder('Signed Notes').getId());
  if (!props.getProperty('SIG_FOLDER_ID')) props.setProperty('SIG_FOLDER_ID', root.createFolder('Patient Signatures').getId());

  if (!props.getProperty('SHEET_ID')) {
    const ss = SpreadsheetApp.create('CVC Check-In Data (PHI)');
    DriveApp.getFileById(ss.getId()).moveTo(root);
    const p = ss.getSheets()[0]; p.setName('Patients');
    p.getRange(1, 1, 1, PATIENT_HEADERS.length).setValues([PATIENT_HEADERS]).setFontWeight('bold');
    p.getRange('A:Z').setNumberFormat('@'); // keep everything plain text (no date auto-conversion)
    p.setFrozenRows(1);
    const v = ss.insertSheet('Visits');
    v.getRange(1, 1, 1, VISIT_HEADERS.length).setValues([VISIT_HEADERS]).setFontWeight('bold');
    v.getRange('A:Z').setNumberFormat('@');
    v.setFrozenRows(1);
    props.setProperty('SHEET_ID', ss.getId());
  }
  if (!props.getProperty('KIOSK_KEY')) props.setProperty('KIOSK_KEY', 'k-' + Utilities.getUuid().replace(/-/g, '').slice(0, 20));
  if (!props.getProperty('DOCTOR_KEY')) props.setProperty('DOCTOR_KEY', 'd-' + Utilities.getUuid().replace(/-/g, '').slice(0, 24));
  showKeys();
}

function showKeys() {
  const p = PropertiesService.getScriptProperties();
  Logger.log('Kiosk key (iPad, checkin.html):   ' + p.getProperty('KIOSK_KEY'));
  Logger.log('Doctor key (waiting.html only):   ' + p.getProperty('DOCTOR_KEY'));
  Logger.log('Data sheet: https://docs.google.com/spreadsheets/d/' + p.getProperty('SHEET_ID'));
  Logger.log('Signed notes folder: https://drive.google.com/drive/folders/' + p.getProperty('NOTES_FOLDER_ID'));
}

/** Run this if a key ever leaks — then update the ⚙ settings on the iPad/computers. */
function rotateKeys() {
  const p = PropertiesService.getScriptProperties();
  p.deleteProperty('KIOSK_KEY'); p.deleteProperty('DOCTOR_KEY');
  setup();
}

// ───────────────────────────── HTTP ─────────────────────────────
function doGet() {
  return json_({ ok: true, service: 'cvc-checkin', version: 3 });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); }
  catch (err) { return json_({ ok: false, error: 'Bad request' }); }

  const props = PropertiesService.getScriptProperties();
  const kioskKey = props.getProperty('KIOSK_KEY');
  const docKey = props.getProperty('DOCTOR_KEY');
  const isDoc = !!docKey && req.key === docKey;
  const isKiosk = isDoc || (!!kioskKey && req.key === kioskKey);
  if (!isKiosk) return json_({ ok: false, error: 'Not authorized — check the key in ⚙ Settings.' });

  const kioskActions = { ping: () => ({ role: isDoc ? 'doctor' : 'kiosk' }), lookup: lookup_, checkin: checkin_ };
  const docActions = { queue: queue_, setStatus: setStatus_, savePrefs: savePrefs_, complete: complete_, markJane: markJane_, remove: remove_ };

  try {
    if (kioskActions[req.action]) return json_(Object.assign({ ok: true }, kioskActions[req.action](req)));
    if (docActions[req.action]) {
      if (!isDoc) return json_({ ok: false, error: 'Doctor key required.' });
      return json_(Object.assign({ ok: true }, docActions[req.action](req)));
    }
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ───────────────────────────── DATA HELPERS ─────────────────────────────
function ss_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')); }
function sheet_(name) { return ss_().getSheetByName(name); }

function rows_(name) {
  const sh = sheet_(name);
  const vals = sh.getDataRange().getValues();
  const head = vals.shift();
  return vals.map((r, i) => {
    const o = { _row: i + 2 };
    head.forEach((h, j) => o[h] = r[j] instanceof Date ? Utilities.formatDate(r[j], CLINIC.tz, "yyyy-MM-dd'T'HH:mm:ss") : r[j]);
    return o;
  });
}

function setCells_(name, rowNum, obj) {
  const sh = sheet_(name);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  Object.keys(obj).forEach(k => {
    const col = head.indexOf(k);
    if (col > -1) sh.getRange(rowNum, col + 1).setValue(obj[k]);
  });
}

function appendObj_(name, headers, obj) {
  sheet_(name).appendRow(headers.map(h => obj[h] === undefined ? '' : obj[h]));
}

function norm_(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); }
function normDob_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, CLINIC.tz, 'yyyy-MM-dd');
  return String(v || '').trim().slice(0, 10);
}
function now_() { return Utilities.formatDate(new Date(), CLINIC.tz, "yyyy-MM-dd'T'HH:mm:ss"); }
function today_() { return Utilities.formatDate(new Date(), CLINIC.tz, 'yyyy-MM-dd'); }
function parse_(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function clip_(s, n) { return String(s == null ? '' : s).slice(0, n || 500); }

function findPatient_(first, last, dob) {
  const f = norm_(first), l = norm_(last), d = normDob_(dob);
  return rows_('Patients').find(p => norm_(p.firstName) === f && norm_(p.lastName) === l && normDob_(p.dob) === d) || null;
}

function visitsFor_(patientId) {
  return rows_('Visits').filter(v => v.patientId === patientId && v.status !== 'removed')
    .sort((a, b) => String(b.checkedInAt).localeCompare(String(a.checkedInAt)));
}

// ───────────────────────────── KIOSK ACTIONS ─────────────────────────────
/** Patient types first, last, DOB. Exact match only — no browsing other patients. */
function lookup_(req) {
  const p = findPatient_(req.firstName, req.lastName, req.dob);
  if (!p) return { found: false };
  const last = visitsFor_(p.patientId)[0];
  const s = last ? parse_(last.subjectiveJson, {}) : null;
  return {
    found: true,
    patientId: p.patientId,
    firstName: p.firstName,
    carePrefs: p.carePrefs || '',
    last: s ? {
      dos: normDob_(last.dos), services: s.services || [], overall: s.overall || '', pain: s.pain || 0,
      regions: s.regions || [], otherReg: s.otherReg || '', symptoms: s.symptoms || [],
      funcImpact: s.funcImpact || '', rom: s.rom || '', adl: s.adl || '', goals: s.goals || [],
      wlGoalWeight: s.wlGoalWeight || ''
    } : null
  };
}

function checkin_(req) {
  return withLock_(() => {
    const pt = req.patient || {};
    let p = null;
    if (pt.patientId) p = rows_('Patients').find(r => r.patientId === pt.patientId) || null;
    if (!p) p = findPatient_(pt.firstName, pt.lastName, pt.dob);
    if (!p) {
      if (!pt.firstName || !pt.lastName || !pt.dob) throw new Error('First name, last name and date of birth are required.');
      p = {
        patientId: 'P' + Utilities.getUuid().slice(0, 8).toUpperCase(),
        firstName: clip_(pt.firstName, 60).trim(), lastName: clip_(pt.lastName, 60).trim(),
        dob: normDob_(pt.dob), createdAt: now_(),
        carePrefs: clip_(req.carePrefs, 500), prefsUpdatedAt: req.carePrefs ? now_() : '', prefsUpdatedBy: req.carePrefs ? 'patient' : ''
      };
      appendObj_('Patients', PATIENT_HEADERS, p);
    } else if (req.carePrefs != null && clip_(req.carePrefs, 500) !== String(p.carePrefs || '')) {
      setCells_('Patients', p._row, { carePrefs: clip_(req.carePrefs, 500), prefsUpdatedAt: now_(), prefsUpdatedBy: 'patient' });
    }

    // Patient signature → Drive (PNG)
    let sigId = '';
    const sig = String(req.signature || '');
    if (sig.indexOf('data:image/png;base64,') === 0 && sig.length < 800000) {
      const bytes = Utilities.base64Decode(sig.split(',')[1]);
      const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('SIG_FOLDER_ID'));
      sigId = folder.createFile(Utilities.newBlob(bytes, 'image/png', p.lastName + '_' + p.firstName + '_' + today_() + '_sig.png')).getId();
    }

    const s = req.subjective || {};
    s.services = (req.services || []).slice(0, 6);
    const visitId = 'V' + Utilities.getUuid().slice(0, 10).toUpperCase();
    appendObj_('Visits', VISIT_HEADERS, {
      visitId: visitId, patientId: p.patientId, patientName: p.firstName + ' ' + p.lastName,
      checkedInAt: now_(), dos: today_(), status: 'waiting', room: '',
      services: s.services.join(', '), pain: s.pain, overall: s.overall || '',
      regions: (s.regions || []).join(', '), redFlags: s.redFlags || 'No', oneTap: s.isOneTap ? 'Yes' : '',
      subjectiveJson: JSON.stringify(s).slice(0, 45000), ptSigFileId: sigId
    });
    return { visitId: visitId, firstName: p.firstName };
  });
}

// ───────────────────────────── DOCTOR ACTIONS ─────────────────────────────
function queue_() {
  const patients = {};
  rows_('Patients').forEach(p => patients[p.patientId] = p);
  const visits = rows_('Visits').filter(v => v.status !== 'removed');
  const today = today_();
  const cutoff = Utilities.formatDate(new Date(Date.now() - 3 * 86400000), CLINIC.tz, 'yyyy-MM-dd');

  const open = visits.filter(v => (v.status === 'waiting' || v.status === 'in-room') && normDob_(v.dos) >= cutoff);
  const done = visits.filter(v => v.status === 'completed' && String(v.completedAt).slice(0, 10) === today);

  const history = id => visits.filter(v => v.patientId === id && v.status === 'completed')
    .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt))).slice(0, 4)
    .map(v => {
      const pr = parse_(v.providerJson, {});
      return { dos: normDob_(v.dos), visitType: v.visitType, assessment: pr.dx || '', provider: pr, noteUrl: v.noteUrl };
    });

  return {
    now: now_(),
    open: open.sort((a, b) => String(a.checkedInAt).localeCompare(String(b.checkedInAt))).map(v => {
      const p = patients[v.patientId] || {};
      return {
        visitId: v.visitId, patientId: v.patientId, name: v.patientName, firstName: p.firstName || '', lastName: p.lastName || '',
        dob: normDob_(p.dob), checkedInAt: v.checkedInAt, dos: normDob_(v.dos), status: v.status, room: v.room,
        subjective: parse_(v.subjectiveJson, {}), carePrefs: p.carePrefs || '', prefsUpdatedBy: p.prefsUpdatedBy || '',
        visitCount: visits.filter(x => x.patientId === v.patientId && x.status === 'completed').length,
        history: history(v.patientId)
      };
    }),
    done: done.map(v => ({ visitId: v.visitId, name: v.patientName, visitType: v.visitType, completedAt: v.completedAt, noteUrl: v.noteUrl, janeUploaded: v.janeUploaded === 'Yes' }))
  };
}

function visitRow_(visitId) {
  const v = rows_('Visits').find(r => r.visitId === visitId);
  if (!v) throw new Error('Visit not found');
  return v;
}

function setStatus_(req) {
  return withLock_(() => {
    const v = visitRow_(req.visitId);
    const upd = {};
    if (req.status && ['waiting', 'in-room'].indexOf(req.status) > -1) upd.status = req.status;
    if (req.room != null) upd.room = clip_(req.room, 20);
    setCells_('Visits', v._row, upd);
    return {};
  });
}

function remove_(req) {
  return withLock_(() => { setCells_('Visits', visitRow_(req.visitId)._row, { status: 'removed' }); return {}; });
}

function markJane_(req) {
  return withLock_(() => { setCells_('Visits', visitRow_(req.visitId)._row, { janeUploaded: req.value ? 'Yes' : '' }); return {}; });
}

function savePrefs_(req) {
  return withLock_(() => {
    const p = rows_('Patients').find(r => r.patientId === req.patientId);
    if (!p) throw new Error('Patient not found');
    setCells_('Patients', p._row, { carePrefs: clip_(req.carePrefs, 500), prefsUpdatedAt: now_(), prefsUpdatedBy: 'provider' });
    return {};
  });
}

/** Doctor hits "Sign & Complete": build the PDF note server-side, save to Drive, mark complete. */
function complete_(req) {
  return withLock_(() => {
    const v = visitRow_(req.visitId);
    if (v.status === 'completed') throw new Error('This visit is already signed.');
    const p = rows_('Patients').find(r => r.patientId === v.patientId) || {};
    const s = parse_(v.subjectiveJson, {});
    const pr = req.provider || {};
    const signedAt = Utilities.formatDate(new Date(), CLINIC.tz, "MMM d, yyyy 'at' h:mm a");

    if (req.carePrefs != null && clip_(req.carePrefs, 500) !== String(p.carePrefs || '')) {
      setCells_('Patients', p._row, { carePrefs: clip_(req.carePrefs, 500), prefsUpdatedAt: now_(), prefsUpdatedBy: 'provider' });
      p.carePrefs = req.carePrefs;
    }

    const html = buildNoteHtml_(v, p, s, pr, signedAt);
    const fname = [p.lastName, p.firstName, normDob_(v.dos), (pr.visitType || 'Visit').replace(/\s+/g, '')].join('_').replace(/[^\w\-]/g, '') + '.pdf';
    const pdf = Utilities.newBlob(html, 'text/html', 'note.html').getAs('application/pdf').setName(fname);
    const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('NOTES_FOLDER_ID'));
    const file = folder.createFile(pdf);

    setCells_('Visits', v._row, {
      status: 'completed', visitType: pr.visitType || '', providerJson: JSON.stringify(pr).slice(0, 45000),
      completedAt: now_(), noteFileId: file.getId(), noteUrl: file.getUrl()
    });
    return { noteUrl: file.getUrl(), fileName: fname };
  });
}

// ───────────────────────────── NOTE PDF ─────────────────────────────
function esc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function list_(a) { return Array.isArray(a) ? a.filter(Boolean).map(esc_).join(', ') : esc_(a); }

function logoData_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('logo64');
  if (hit) return hit;
  try {
    const b64 = Utilities.base64Encode(UrlFetchApp.fetch(CLINIC.logoUrl).getBlob().getBytes());
    if (b64.length < 95000) cache.put('logo64', b64, 21600);
    return b64;
  } catch (e) { return ''; }
}

function sigData_(fileId) {
  if (!fileId) return '';
  try { return Utilities.base64Encode(DriveApp.getFileById(fileId).getBlob().getBytes()); } catch (e) { return ''; }
}

const SVC_NAMES = { chiro: 'Chiropractic', sw: 'Shockwave', wl: 'Weight Loss', np: 'NeuroPath' };

function subjectiveNarrative_(s) {
  const svcs = (s.services || []).map(k => SVC_NAMES[k] || k).join(' + ') || 'care';
  const clinical = (s.services || []).some(k => k !== 'wl');
  let t = 'Patient presents for ' + svcs + ' visit' + (s.isOneTap ? ' and confirmed no changes since last visit' : '') + '. ';
  if (clinical) {
    const regs = (s.regions || []).length ? s.regions.join(', ') + (s.otherReg ? ' (' + s.otherReg + ')' : '') : 'no specific region';
    const sy = (s.symptoms || []).filter(x => x && x !== 'none');
    t += (s.overall === 'First Visit' ? 'Initial visit. ' : 'Reports feeling ' + (s.overall || '—').toLowerCase() + ' compared to last visit. ') + 'Pain rated ' + (s.pain || 0) + '/10 (NRS) in ' + regs + '. ';
    t += sy.length ? 'Describes ' + sy.join(', ') + '. ' : 'Denies associated symptoms. ';
    if (s.funcImpact) t += 'Functional impact ' + s.funcImpact.toLowerCase() + '; ROM ' + String(s.rom || '—').toLowerCase() + '; ADLs ' + String(s.adl || '—').toLowerCase() + '. ';
    t += s.redFlags === 'Yes' ? 'REPORTS new or worsening numbness, weakness, or bowel/bladder changes. ' : 'Denies new neurological symptoms or bowel/bladder changes. ';
  }
  if ((s.services || []).indexOf('wl') > -1 && !s.isOneTap) {
    t += 'Weight-loss check-in: weight ' + (s.wlWeight ? s.wlWeight + ' lbs' : 'not recorded') + ', goal ' + (s.wlGoalWeight ? s.wlGoalWeight + ' lbs' : 'not set') + ', progress ' + (s.wlProgress || '—') + ', nutrition ' + (s.wlNutrition || '—') + ', exercise ' + (s.wlExercise || '—') + '. ';
  }
  t += s.newInjury === 'Yes' ? 'Reports new injury: ' + (s.injuryTxt || 'unspecified') + '. ' : 'Denies new injury. ';
  t += s.medChg === 'Yes' ? 'Medication change: ' + (s.medTxt || 'unspecified') + '. ' : 'No medication changes. ';
  t += s.newCond === 'Yes' ? 'New condition: ' + (s.condTxt || 'unspecified') + '. ' : 'No new health conditions. ';
  if ((s.goals || []).length) t += 'Goals today: ' + s.goals.join(', ') + '. ';
  if (s.ptNotes) t += 'Patient comment: "' + s.ptNotes + '"';
  return esc_(t);
}

function row_(k, v) { return v ? '<tr><td class="k">' + esc_(k) + '</td><td class="v">' + v + '</td></tr>' : ''; }

function buildNoteHtml_(v, p, s, pr, signedAt) {
  const logo = logoData_();
  const sig = sigData_(v.ptSigFileId);
  const rf = s.redFlags === 'Yes';
  const isExam = pr.visitType === 'New Exam' || pr.visitType === 'Re-Exam';
  const ex = pr.exam || {};

  let objective = '';
  objective += row_('Palpation', list_(pr.palpation));
  objective += row_('Areas', list_(pr.palpationAreas));
  if (isExam) {
    objective += row_('Vitals', esc_([ex.bp ? 'BP ' + ex.bp : '', ex.hr ? 'HR ' + ex.hr : '', ex.ht ? 'Ht ' + ex.ht : '', ex.wt ? 'Wt ' + ex.wt : ''].filter(Boolean).join(' · ')));
    objective += row_('Posture', esc_(ex.posture));
    objective += row_('Cervical ROM', esc_(ex.romC));
    objective += row_('Thoracic ROM', esc_(ex.romT));
    objective += row_('Lumbar ROM', esc_(ex.romL));
    objective += row_('Extremity ROM', esc_(ex.romX));
    const ortho = (ex.ortho || []).filter(o => o.r);
    if (ortho.length) objective += row_('Orthopedic', ortho.map(o => esc_(o.t) + ' <b>' + esc_(o.r) + '</b>' + (o.side ? ' (' + esc_(o.side) + ')' : '')).join('; '));
    objective += row_('Reflexes (DTR)', esc_(ex.dtr));
    objective += row_('Sensation', esc_(ex.derm));
    objective += row_('Motor', esc_(ex.motor));
    objective += row_('Outcome measure', esc_(ex.outcome));
  }
  objective += row_('Other findings', esc_(pr.objectiveNotes));

  const tx = [];
  if ((pr.segments || []).length) tx.push('<b>CMT</b> — ' + list_(pr.segments) + (pr.technique && pr.technique.length ? ' · Technique: ' + list_(pr.technique) : ''));
  if ((pr.extremity || []).length) tx.push('<b>Extremity adjusting</b> — ' + list_(pr.extremity));
  if ((pr.modalities || []).length) tx.push('<b>Therapies</b> — ' + list_(pr.modalities) + (pr.modalityNotes ? ' (' + esc_(pr.modalityNotes) + ')' : ''));
  if ((pr.response || []).length) tx.push('<b>Response</b> — ' + list_(pr.response));

  const css = 'body{font-family:Helvetica,Arial,sans-serif;font-size:10.5px;color:#1c1d19;margin:0;}' +
    '.hd{border-bottom:3px solid #6b6e4f;padding:4px 0 10px;}' +
    '.cn{font-family:Georgia,serif;font-size:19px;color:#3e4032;}' +
    '.ca{font-size:9px;color:#7c7e72;}' +
    '.tag{font-size:8.5px;letter-spacing:2px;text-transform:uppercase;color:#b08d57;font-weight:bold;}' +
    '.pt{background:#eef0e8;padding:8px 10px;margin:10px 0;}' +
    '.pn{font-family:Georgia,serif;font-size:15px;color:#1c1d19;}' +
    '.rf{background:#f6e3df;color:#9e3b2f;font-weight:bold;padding:7px 10px;margin-bottom:8px;}' +
    'h3{font-size:9px;letter-spacing:2px;text-transform:uppercase;color:#6b6e4f;border-bottom:1px solid #dce0d2;padding-bottom:3px;margin:14px 0 6px;}' +
    'table{font-size:10.5px;}table.d{width:100%;border-collapse:collapse;}table.d td{padding:3px 0;vertical-align:top;border-bottom:1px solid #f0f1ea;}' +
    'td.k{width:130px;color:#6a6c57;font-weight:bold;font-size:9.5px;}' +
    '.nar{background:#f7f8f4;border-left:3px solid #a9af98;padding:8px 10px;line-height:1.6;}' +
    '.pref{background:#f5eddf;border-left:3px solid #b08d57;padding:6px 10px;margin-top:6px;}' +
    '.sig{margin-top:6px;font-size:9.5px;color:#4a4c3c;}' +
    '.esig{border-top:1px solid #6b6e4f;margin-top:16px;padding-top:6px;font-size:10px;}';

  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + css + '</style></head><body>' +
    '<table style="width:100%" class="hd"><tr>' +
    '<td style="width:70px">' + (logo ? '<img src="data:image/png;base64,' + logo + '" style="width:62px">' : '') + '</td>' +
    '<td><div class="cn">' + esc_(CLINIC.name) + '</div><div class="ca">' + esc_(CLINIC.sub) + ' · ' + esc_(CLINIC.address) + ' · ' + esc_(CLINIC.phone) + '</div></td>' +
    '<td style="text-align:right"><div class="tag">' + esc_(pr.visitType || 'Visit') + ' Note</div><div style="font-size:13px;font-weight:bold">' + esc_(normDob_(v.dos)) + '</div></td>' +
    '</tr></table>' +
    '<div class="pt"><span class="pn">' + esc_(p.firstName + ' ' + p.lastName) + '</span> &nbsp; DOB ' + esc_(normDob_(p.dob)) +
    ' &nbsp;·&nbsp; Services: ' + esc_((s.services || []).map(k => SVC_NAMES[k] || k).join(', ')) +
    ' &nbsp;·&nbsp; Pain <b>' + esc_(s.pain || 0) + '/10</b>' + (s.isOneTap ? ' &nbsp;·&nbsp; One-tap: no changes' : '') + '</div>' +
    (rf ? '<div class="rf">RED FLAG: patient reports new or worsening neurological symptoms.</div>' : '') +

    '<h3>Subjective</h3><div class="nar">' + subjectiveNarrative_(s) + (pr.subjectiveAddendum ? '<br><b>Provider addendum:</b> ' + esc_(pr.subjectiveAddendum) : '') + '</div>' +
    (p.carePrefs ? '<div class="pref"><b>Patient care preferences:</b> ' + esc_(p.carePrefs) + '</div>' : '') +

    (objective ? '<h3>Objective</h3><table class="d">' + objective + '</table>' : '') +

    '<h3>Assessment</h3><table class="d">' +
    row_('Diagnoses', esc_(pr.dx).replace(/\n/g, '<br>')) +
    row_('Progress', esc_(pr.progress)) +
    row_('Notes', esc_(pr.assessmentNotes)) + '</table>' +

    '<h3>Plan / Treatment Rendered</h3>' + (tx.length ? '<div style="line-height:1.7">' + tx.join('<br>') + '</div>' : '') +
    '<table class="d">' +
    row_('Suggested CPT', esc_(pr.cpt)) +
    row_('Plan', list_(pr.plan)) +
    row_('Frequency', esc_(pr.frequency)) +
    row_('Next visit', esc_(pr.nextVisit)) +
    row_('Provider notes', esc_(pr.providerNotes).replace(/\n/g, '<br>')) + '</table>' +

    '<h3>Patient Attestation</h3><div class="sig">Patient attested to the accuracy of the information provided, acknowledged the Notice of Privacy Practices, and consented to today\'s care' +
    (s.sigTime ? ' on ' + esc_(s.sigTime) : '') + '.</div>' +
    (sig ? '<img src="data:image/png;base64,' + sig + '" style="height:46px;margin-top:4px">' : '') +

    '<div class="esig">Electronically signed by <b>' + esc_(CLINIC.provider) + '</b> on ' + esc_(signedAt) + ' (CT).</div>' +
    '</body></html>';
}
