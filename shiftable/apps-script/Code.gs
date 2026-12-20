/**
 * Beekashift backend for Google Apps Script.
 * © 2026 Beekadrill (beekadrill.com). All rights reserved.
 * Licensed only for running your own workplace's Beekashift. Do not copy, modify or redistribute.
 * Keeps one workplace's schedule in a file in the Google Drive of whoever deploys it.
 * Sign-in codes are checked here, on Google's side, and each person only gets what they may see.
 *
 * Setup: Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * Then paste the Web app URL into Beekashift (Settings > Workplace connection).
 */
var DATA_NAME = 'Beekashift data.json';
var BK_FOLDER = 'Beekashift backups';
var KEEP_BACKUPS = 30;
var ARCH_FOLDER = 'Beekashift archive';
var ARCH_DAYS = 364;
var BOARD_FILE = 'Beekashift board.json';
var BOARD_DAYS = 30;                     // team board posts are deleted after 30 days
var BOARD_MAX = 400;                     // weeks older than about 12 months move to a yearly archive file
var SESSION_SECONDS = 6 * 60 * 60;      // sign-ins last 6 hours
var MAX_FAILS = 8, FAIL_WINDOW = 900, LOCK_SECONDS = 300;

function doGet() { return out_({ ok: true, app: 'Beekashift' }); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, err: 'bad_request' }); }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out_({ ok: false, err: 'busy' });
  try { return out_(handle_(req || {})); }
  catch (x) { return out_({ ok: false, err: 'server', msg: String(x && x.message || x) }); }
  finally { lock.releaseLock(); }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- storage ---------- */
function props_() { return PropertiesService.getScriptProperties(); }
function readEnv_() {
  var id = props_().getProperty('dataFileId');
  if (!id) return null;
  try { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString()); } catch (x) { return null; }
}
function writeEnv_(env) {
  var txt = JSON.stringify(env), id = props_().getProperty('dataFileId');
  if (id) { try { DriveApp.getFileById(id).setContent(txt); return; } catch (x) {} }
  var f = DriveApp.createFile(DATA_NAME, txt, 'application/json');
  props_().setProperty('dataFileId', f.getId());
}
function folder_() {
  var id = props_().getProperty('backupFolderId');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) {} }
  var f = DriveApp.createFolder(BK_FOLDER);
  props_().setProperty('backupFolderId', f.getId());
  return f;
}
function meta_(d) {
  var n = 0, w = d.weeks || {};
  Object.keys(w).forEach(function (k) { var s = w[k].shifts || {}; Object.keys(s).forEach(function (q) { n += (s[q] || []).length; }); });
  return (d.emps || []).length + ' staff · ' + n + ' shifts · ' + (d.res || []).length + ' reservations';
}
function backup_(d, reason) {
  var at = Date.now(), id = 'b' + at;
  folder_().createFile(id + '.json', JSON.stringify({ id: id, at: at, reason: reason, meta: meta_(d), data: d }), 'application/json');
  props_().setProperty('lastBackup', String(at));
  var files = [], it = folder_().getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort(function (a, b) { return b.getName() < a.getName() ? -1 : 1; });
  files.slice(KEEP_BACKUPS).forEach(function (f) { f.setTrashed(true); });
}
function listBackups_() {
  var out = [], it = folder_().getFiles();
  while (it.hasNext()) {
    var f = it.next();
    try { var b = JSON.parse(f.getBlob().getDataAsString()); out.push({ id: b.id, at: b.at, reason: b.reason, meta: b.meta }); } catch (x) {}
  }
  return out.sort(function (a, b) { return b.at - a.at; });
}
function getBackup_(id) {
  if (!/^b\d+$/.test(String(id))) return null;
  var it = folder_().getFilesByName(id + '.json');
  return it.hasNext() ? JSON.parse(it.next().getBlob().getDataAsString()) : null;
}

/* ---------- team board: its own file, never in backups, posts kept 30 days ---------- */
function boardRead_() {
  var id = props_().getProperty('boardId');
  if (id) { try { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString()).posts || []; } catch (x) {} }
  return [];
}
function boardWrite_(posts) {
  var txt = JSON.stringify({ posts: posts }), id = props_().getProperty('boardId');
  if (id) { try { DriveApp.getFileById(id).setContent(txt); return; } catch (x) {} }
  props_().setProperty('boardId', DriveApp.createFile(BOARD_FILE, txt, 'application/json').getId());
}
function boardPrune_(posts) {
  var cut = Date.now() - BOARD_DAYS * 864e5;
  return posts.filter(function (p) { return p && p.t >= cut; }).slice(-BOARD_MAX);
}
function cleanMsg_(v) {
  return String(v || '').replace(/(\+?\(?\d[\d\s().-]{6,}\d)/g, '').replace(/\S+@\S+\.\S+/g, '').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 300);
}
function boardAct_(r, s) {
  var posts = boardRead_(), before = posts.length, pr = boardPrune_(posts), changed = pr.length !== before;
  posts = pr;
  if (r.a === 'post') {
    var txt = cleanMsg_(r.text);
    if (!txt) return { ok: false, err: 'invalid', msg: 'Write something first' };
    posts.push({ id: Utilities.getUuid().slice(0, 12), emp: s.id, t: Date.now(), text: txt });
    posts = boardPrune_(posts); changed = true;
  } else if (r.a === 'delpost' || r.a === 'pinpost') {
    var p = posts.filter(function (x) { return x.id === r.id; })[0];
    if (!p) return { ok: true, posts: posts };
    if (r.a === 'delpost') {
      if (!s.mgr && p.emp !== s.id) return { ok: false, err: 'not_allowed' };
      posts = posts.filter(function (x) { return x !== p; });
    } else {
      if (!s.mgr) return { ok: false, err: 'not_allowed' };
      if (r.pin) p.pin = true; else delete p.pin;
    }
    changed = true;
  }
  if (changed) boardWrite_(posts);
  return { ok: true, posts: posts };
}

/* ---------- archive: old weeks move to one file per year, so the live file stays small ---------- */
function archFolder_() {
  var id = props_().getProperty('archFolderId');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) {} }
  var f = DriveApp.createFolder(ARCH_FOLDER);
  props_().setProperty('archFolderId', f.getId());
  return f;
}
function archRead_(year) {
  var id = props_().getProperty('arch_' + year);
  if (id) { try { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString()); } catch (x) {} }
  return { year: year, weeks: {}, off: [], res: [] };
}
function archWrite_(year, a) {
  var txt = JSON.stringify(a), id = props_().getProperty('arch_' + year);
  if (id) { try { DriveApp.getFileById(id).setContent(txt); return; } catch (x) {} }
  var f = archFolder_().createFile(ARCH_FOLDER + ' ' + year + '.json', txt, 'application/json');
  props_().setProperty('arch_' + year, f.getId());
}
function mergeById_(a, b) {
  var out = (a || []).slice(), at = {};
  out.forEach(function (o, i) { if (o && o.id) at[o.id] = i; });
  (b || []).forEach(function (o) { if (o && o.id && at[o.id] !== undefined) out[at[o.id]] = o; else out.push(o); });
  return out;
}
function archCut_(d) { var x = dOf_(wkOf_(today_(), d)); x.setDate(x.getDate() - ARCH_DAYS); return iso_(x); }
function archiveOld_(d) {
  var cut = archCut_(d), out = {}, n = 0;
  function B(y) { return out[y] = out[y] || { weeks: {}, off: [], res: [] }; }
  d.weeks = d.weeks || {};
  if (d.wk && d.wk < cut) {
    d.wk = wkOf_(today_(), d);
    var cw = d.weeks[d.wk] || {};
    d.shifts = cw.shifts || {}; d.posted = cw.posted || {}; d.postedAt = cw.postedAt || ''; d.dirty = !!cw.dirty;
  }
  Object.keys(d.weeks).forEach(function (k) {
    if (k >= cut) return;
    var w = d.weeks[k] || {}; delete d.weeks[k]; n++;
    if (Object.keys(w.shifts || {}).length || Object.keys(w.posted || {}).length) B(k.slice(0, 4)).weeks[k] = { shifts: w.shifts || {}, posted: w.posted || {}, postedAt: w.postedAt || '' };
  });
  ['off', 'res'].forEach(function (f) {
    d[f] = (d[f] || []).filter(function (o) {
      if (!(o && o.date && o.date < cut)) return true;
      n++; B(wkOf_(o.date, d).slice(0, 4))[f].push(o); return false;
    });
  });
  d.open = (d.open || []).filter(function (o) { return !(o && o.date && o.date < cut); });
  Object.keys(out).forEach(function (y) {
    var a = archRead_(y);
    a.weeks = a.weeks || {};
    Object.keys(out[y].weeks).forEach(function (k) { a.weeks[k] = out[y].weeks[k]; });
    a.off = mergeById_(a.off, out[y].off); a.res = mergeById_(a.res, out[y].res); a.year = y; a.at = Date.now();
    archWrite_(y, a);
  });
  return n;
}
function archWeek_(d, wk) {
  var a = archRead_(wk.slice(0, 4)), w = (a.weeks || {})[wk] || {};
  return { shifts: w.shifts || {}, posted: w.posted || {}, postedAt: w.postedAt || '',
    off: (a.off || []).filter(function (o) { return o.date && wkOf_(o.date, d) === wk; }) };
}
function archYears_() {
  var out = [], keys = props_().getKeys ? props_().getKeys() : [];
  keys.forEach(function (k) { if (/^arch_\d{4}$/.test(k)) out.push(k.slice(5)); });
  return out.sort();
}

/* ---------- personal-data guard: employees' first name + last initial; reservation notes are party details only ---------- */
function cleanNote_(v) {
  return String(v || '').replace(/(\+?\(?\d[\d\s().-]{6,}\d)/g, '').replace(/\S+@\S+\.\S+/g, '').replace(/\s{2,}/g, ' ').replace(/[\s,;:-]+$/, '').trim().slice(0, 200);
}
function scrub_(d) {
  var t = today_();
  (d.res || []).forEach(function (r) {
    delete r.name; delete r.phone;
    if (r.note) { r.note = cleanNote_(r.note); if (!r.note || (r.date && r.date < t)) delete r.note; }
  });
  (d.off || []).forEach(function (o) { delete o.note; });
  delete d.tables;
  return d;
}
function valid_(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.emps) || !d.emps.length) return 'Missing staff list';
  if (!d.emps.some(function (e) { return e && e.mgr && /^\d{4}$/.test(String(e.code)); })) return 'Needs at least one manager with a 4-digit code';
  var seen = {};
  for (var i = 0; i < d.emps.length; i++) {
    var c = String(d.emps[i].code || '');
    if (!/^\d{4}$/.test(c)) return 'Every code must be 4 digits';
    if (seen[c]) return 'Two people have the same code';
    seen[c] = 1;
  }
  if (JSON.stringify(d).length > 5000000) return 'Too much data';
  return '';
}

/* ---------- dates (same rules as the app) ---------- */
function dOf_(s) { var p = String(s).split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
function iso_(x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
function ws_(d) { return (d.weekStart === 0 || d.weekStart > 0) ? d.weekStart : 1; }
function pos_(date, d) { return (dOf_(date).getDay() - ws_(d) + 7) % 7; }
function wkOf_(date, d) { var x = dOf_(date); x.setDate(x.getDate() - pos_(date, d)); return iso_(x); }
function today_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function closedOn_(date, d) { return !!((d.closed || [])[pos_(date, d)] || (d.closedDates || []).indexOf(date) >= 0); }

/* ---------- sign-in ---------- */
function cache_() { return CacheService.getScriptCache(); }
function locked_() { var u = +(cache_().get('lockUntil') || 0); return u > Date.now() ? Math.ceil((u - Date.now()) / 1000) : 0; }
function fail_() {
  var c = cache_(), n = +(c.get('fails') || 0) + 1;
  c.put('fails', String(n), FAIL_WINDOW);
  if (n >= MAX_FAILS) { c.put('lockUntil', String(Date.now() + LOCK_SECONDS * 1000), LOCK_SECONDS); c.remove('fails'); }
}
function session_(token, d) {
  if (!token || !/^[0-9a-f-]{36}$/.test(token)) return null;
  var raw = cache_().get('t_' + token);
  if (!raw) return null;
  var s = JSON.parse(raw), e = (d.emps || []).filter(function (x) { return x.id === s.id; })[0];
  if (!e || String(e.code) !== s.code) { cache_().remove('t_' + token); return null; } // removed, or code changed
  return { id: e.id, mgr: !!e.mgr, emp: e };
}

/* ---------- what each person may see ---------- */
function view_(d, s) {
  if (s.mgr) return d;
  var me = s.emp, weeks = {};
  Object.keys(d.weeks || {}).forEach(function (k) { var w = d.weeks[k]; weeks[k] = { shifts: {}, posted: w.posted || {}, postedAt: w.postedAt || '', dirty: false }; });
  var cur = weeks[d.wk] || { posted: {}, postedAt: '' };
  return {
    view: 'staff', wk: d.wk, weekStart: d.weekStart, closed: d.closed || [], closedDates: d.closedDates || [],
    jobs: d.jobs || [], posNames: d.posNames || {}, rules: { dinnerAt: (d.rules || {}).dinnerAt || '3:00', walk: [0, 0, 0, 0, 0, 0, 0], per: 30, min: 0, big: 15 },
    staffing: {}, migRoles: true, migNoRatio: true, weeks: weeks, shifts: {}, posted: cur.posted, postedAt: cur.postedAt, dirty: false,
    emps: d.emps.map(function (e) {
      return e.id === me.id
        ? { id: e.id, name: e.name, roles: e.roles || [], status: e.status, max: e.max, min: e.min || 0, na: e.na || [], naP: e.naP || {}, must: {}, pref: {}, mgr: false, code: '' }
        : { id: e.id, name: e.name, roles: e.roles || [], status: '', max: 0, na: [], naP: {}, mgr: false, code: '' };
    }),
    open: (d.open || []).map(function (o) { return { id: o.id, date: o.date, t: o.t, p: o.p, from: o.from, status: o.status, claim: o.claim === me.id ? o.claim : (o.claim ? 'x' : null), denied: (o.denied || []).indexOf(me.id) >= 0 ? [me.id] : [] }; }),
    off: (d.off || []).filter(function (o) { return o.emp === me.id; }),
    res: [], pickup: []
  };
}

/* ---------- requests ---------- */
function handle_(r) {
  var env = readEnv_();
  if (r.a === 'hello') return { ok: true, hasData: !!env };

  if (r.a === 'init') {
    if (env) return { ok: false, err: 'already_set_up' };
    var d0 = scrub_(r.data || {}), bad0 = valid_(d0);
    if (bad0) return { ok: false, err: 'invalid', msg: bad0 };
    writeEnv_({ ver: 1, mgrVer: 1, savedAt: Date.now(), data: d0 });
    backup_(d0, 'First setup');
    return { ok: true };
  }

  if (!env) return { ok: false, err: 'not_set_up' };
  var d = env.data;

  if (r.a === 'login') {
    var wait = locked_();
    if (wait) return { ok: false, err: 'locked', wait: wait };
    var code = String(r.code || '');
    var e = /^\d{4}$/.test(code) ? d.emps.filter(function (x) { return String(x.code) === code; })[0] : null;
    if (!e) { fail_(); return { ok: false, err: 'no_match', wait: locked_() }; }
    var token = Utilities.getUuid();
    cache_().put('t_' + token, JSON.stringify({ id: e.id, code: String(e.code) }), SESSION_SECONDS);
    var s0 = { id: e.id, mgr: !!e.mgr, emp: e };
    return { ok: true, token: token, me: e.id, mgr: !!e.mgr, ver: env.ver, data: view_(d, s0) };
  }

  var s = session_(r.token, d);
  if (!s) return { ok: false, err: 'signed_out' };
  if (r.a === 'logout') { cache_().remove('t_' + r.token); return { ok: true }; }
  if (r.a === 'get') return { ok: true, me: s.id, mgr: s.mgr, ver: env.ver, data: view_(d, s) };
  if (r.a === 'board' || r.a === 'post' || r.a === 'delpost' || r.a === 'pinpost') return boardAct_(r, s);

  /* manager only */
  if (r.a === 'save' || r.a === 'backups' || r.a === 'backupNow' || r.a === 'restore' || r.a === 'archive') {
    if (!s.mgr) return { ok: false, err: 'not_allowed' };
    if (r.a === 'backups') return { ok: true, backups: listBackups_() };
    if (r.a === 'archive') {
      var aw = String(r.wk || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(aw)) return { ok: false, err: 'invalid', msg: 'Pick a week' };
      return { ok: true, week: archWeek_(d, aw), years: archYears_() };
    }
    if (r.a === 'backupNow') { backup_(d, String(r.reason || 'Made by you').slice(0, 120)); return { ok: true, backups: listBackups_() }; }
    if (r.a === 'restore') {
      var b = getBackup_(r.id);
      if (!b) return { ok: false, err: 'not_found' };
      backup_(d, 'Automatic: before restoring a backup');
      var rd = scrub_(b.data); archiveOld_(rd);
      env = { ver: env.ver + 1, mgrVer: env.ver + 1, savedAt: Date.now(), data: rd };
      writeEnv_(env);
      return { ok: true, ver: env.ver, data: env.data };
    }
    var nd = scrub_(r.data || {}), bad = valid_(nd), base = +r.base;
    if (base !== env.ver) {
      // Another manager saved since this copy was loaded: don't overwrite their work.
      if (base < +(env.mgrVer || 0) || base > env.ver) return { ok: false, err: 'conflict', ver: env.ver, data: d };
      // Only staff requests arrived since then: keep them.
      nd.off = nd.off || []; nd.open = nd.open || [];
      var gone = {}; (d.gone || []).forEach(function (g) { if (g.v > base) gone[g.id] = 1; });
      nd.off = nd.off.filter(function (o) { return !gone[o.id]; });
      nd.open = nd.open.filter(function (o) { return !gone[o.id]; });
      (d.off || []).forEach(function (o) { if ((o.v || 0) > base && !nd.off.some(function (x) { return x.id === o.id; })) nd.off.push(o); });
      (d.open || []).forEach(function (o) {
        var m = nd.open.filter(function (x) { return x.id === o.id; })[0];
        if (!m) { if ((o.v || 0) > base) nd.open.push(o); return; }
        if ((o.cv || 0) > base && m.status !== 'filled') { m.claim = o.claim; m.status = o.status; m.cv = o.cv; }
      });
    }
    if (bad) return { ok: false, err: 'invalid', msg: bad };
    if (!nd.emps.some(function (x) { return x.id === s.id && x.mgr; })) return { ok: false, err: 'invalid', msg: "You can't remove your own manager access" };
    nd.gone = (d.gone || []).slice(-200);
    var moved = archiveOld_(nd);
    env = { ver: env.ver + 1, mgrVer: env.ver + 1, savedAt: Date.now(), data: nd };
    writeEnv_(env);
    if (Date.now() - +(props_().getProperty('lastBackup') || 0) > 20 * 3600 * 1000) backup_(nd, 'Automatic: daily');
    return { ok: true, ver: env.ver, archived: moved > 0 };
  }

  /* staff requests: the server makes the change, so nobody can edit the schedule directly */
  var me = s.id, changed = false, msg = '', nv = env.ver + 1;
  d.off = d.off || []; d.open = d.open || [];
  if (r.a === 'off') {
    var date = String(r.date || ''), per = (r.periods || []).filter(function (p) { return p === 'lunch' || p === 'dinner'; });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today_()) return { ok: false, err: 'invalid', msg: 'Pick today or a later day' };
    if (!per.length) return { ok: false, err: 'invalid', msg: 'Check lunch, dinner or both' };
    if (closedOn_(date, d)) return { ok: false, err: 'invalid', msg: "We're closed that day" };
    var prev = d.off.filter(function (o) { return o.emp === me && o.date === date && o.status !== 'denied'; })[0];
    if (prev && per.some(function (p) { return (prev.periods || ['lunch', 'dinner']).indexOf(p) >= 0; })) return { ok: false, err: 'invalid', msg: 'You already asked for that shift' };
    d.off.push({ id: Utilities.getUuid().slice(0, 8), emp: me, date: date, day: pos_(date, d), wk: wkOf_(date, d), status: 'pending', periods: per, v: nv });
    changed = true;
  } else if (r.a === 'take') {
    var o = d.open.filter(function (x) { return x.id === r.id; })[0];
    if (!o || o.status !== 'open' || o.date < today_()) return { ok: false, err: 'invalid', msg: 'Someone else asked for that shift first' };
    if ((o.denied || []).indexOf(me) >= 0) return { ok: false, err: 'invalid', msg: 'Your manager already said no to this one' };
    if (o.from === me) return { ok: false, err: 'invalid', msg: "That's your own shift" };
    o.claim = me; o.status = 'claimed'; o.cv = nv; changed = true;
  } else if (r.a === 'give') {
    var gd = String(r.date || ''), wk = wkOf_(gd, d), w = (d.weeks || {})[wk] || {}, list = (w.posted || {})[me + '|' + pos_(gd, d)] || [];
    if (!list.some(function (x) { return x.t === r.t && x.p === r.p; })) return { ok: false, err: 'invalid', msg: "That shift isn't on your posted schedule" };
    if (d.open.some(function (x) { return x.from === me && x.date === gd && x.t === r.t && x.p === r.p && x.status !== 'filled'; })) return { ok: false, err: 'invalid', msg: 'Already posted' };
    d.open.push({ id: Utilities.getUuid().slice(0, 8), date: gd, wk: wk, day: pos_(gd, d), t: String(r.t), p: String(r.p), from: me, claim: null, status: 'open', v: nv });
    changed = true;
  } else if (r.a === 'canceloff') {
    var co = d.off.filter(function (x) { return x.id === r.id && x.emp === me; })[0];
    if (!co) return { ok: false, err: 'invalid', msg: 'That request is already gone' };
    if (co.date < today_()) return { ok: false, err: 'invalid', msg: 'That date has passed' };
    d.off = d.off.filter(function (x) { return x !== co; });
    (d.gone = d.gone || []).push({ id: co.id, v: nv }); changed = true;
  } else if (r.a === 'cancelgive') {
    var cg = d.open.filter(function (x) { return x.id === r.id && x.from === me && x.status !== 'filled'; })[0];
    if (!cg) return { ok: false, err: 'invalid', msg: 'That shift was already given away or taken down' };
    d.open = d.open.filter(function (x) { return x !== cg; });
    (d.gone = d.gone || []).push({ id: cg.id, v: nv }); changed = true;
  } else if (r.a === 'unclaim') {
    var uc = d.open.filter(function (x) { return x.id === r.id && x.claim === me && x.status === 'claimed'; })[0];
    if (!uc) return { ok: false, err: 'invalid', msg: 'That request is already decided' };
    uc.claim = null; uc.status = 'open'; uc.cv = nv; changed = true;
  } else return { ok: false, err: 'unknown_action' };
  if (d.gone && d.gone.length > 200) d.gone = d.gone.slice(-200);

  if (changed) { env.ver = nv; env.savedAt = Date.now(); writeEnv_(env); }
  return { ok: true, ver: env.ver, data: view_(d, s), msg: msg };
}
