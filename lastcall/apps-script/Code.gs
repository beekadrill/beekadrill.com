/* Last Call bill reminders: the server.  © 2026 Beekadrill. All rights reserved.

   For each device that turns reminders on, this keeps exactly three things:
     t  the device's notification address (a random ID from Google's Firebase)
     h  a fingerprint (SHA-256) of a random key the device made, so only that device can change or delete its entry
     n  the next time to send, rounded to the hour (0 = nothing coming up)
   plus s, the day it last checked in, so devices nobody uses are deleted after 60 days.

   No bill names, amounts, due dates, counts, time zones, names or emails ever reach it.
   Every hour it sends an EMPTY wake-up to each device whose time has come, then forgets that time.
   The device writes the alert itself from the bills saved on it, and reports its next time.
   Entries live in this script's private storage (Script Properties), not in Drive. Nothing is logged.
   Setup steps: README.md in this folder. */

var MAX_DEVICES = 1500;      // Script Properties holds about 500 KB; each device uses about 250 bytes
var STALE_DAYS = 60;         // delete devices that haven't checked in for this many days
var MAX_AHEAD_DAYS = 400;    // refuse send times further ahead than this
var HOUR = 3600000, DAY = 86400000;
var ID_RE = /^[A-Za-z0-9_-]{22}$/, SEC_RE = /^[A-Za-z0-9_-]{43}$/, TOK_RE = /^[A-Za-z0-9_:\-]{20,400}$/;
var BAD = { ok: false, err: 'bad' };

function doGet() { return out_({ ok: true }); }

function doPost(e) {
  var res;
  try {
    var txt = (e && e.postData && e.postData.contents) || '';
    res = txt.length > 1500 ? BAD : handle_(JSON.parse(txt));
  } catch (x) { res = BAD; }
  return out_(res);
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }
function day_() { return Math.floor(Date.now() / DAY); }
function fp_(sec) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sec, Utilities.Charset.UTF_8)); }

// Simple rate limits, kept in the script's short-lived cache
function allow_(name, max, seconds) {
  var c = CacheService.getScriptCache(), k = 'rl_' + name, n = +(c.get(k) || 0);
  if (n >= max) return false;
  c.put(k, String(n + 1), seconds);
  return true;
}

function count_(P) { return P.getKeys().filter(function (k) { return k.indexOf('d_') === 0; }).length; }

// Requests from the app: {a:'set'|'del'|'test', id, sec, tok?, at?}
function handle_(r) {
  if (!r || typeof r !== 'object') return BAD;
  var a = r.a, id = String(r.id || ''), sec = String(r.sec || '');
  if (['set', 'del', 'test'].indexOf(a) < 0 || !ID_RE.test(id) || !SEC_RE.test(sec)) return BAD;
  if (!allow_('all', 300, 60) || !allow_('d' + id, 30, 600)) return { ok: false, err: 'slow' };
  if (a === 'test' && !allow_('t' + id, 3, 3600)) return { ok: false, err: 'slow' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, err: 'busy' };
  var P = props_(), k = 'd_' + id, d;
  try {
    var raw = P.getProperty(k), h = fp_(sec);
    try { d = raw ? JSON.parse(raw) : null; } catch (x) { d = null; }
    if (d && d.h !== h) return { ok: false, err: 'key' };
    if (a === 'del') { if (d) P.deleteProperty(k); return { ok: true }; }
    if (!d) {
      if (!r.tok) return { ok: false, err: 'new' };      // unknown device: the app re-sends with its address
      if (count_(P) >= MAX_DEVICES) return { ok: false, err: 'full' };
      d = { h: h };
    }
    if (r.tok !== undefined) { var t = String(r.tok); if (!TOK_RE.test(t)) return BAD; d.t = t; }
    if (r.at !== undefined) {
      var at = Number(r.at), now = Date.now();
      if (at !== 0 && !(at % HOUR === 0 && at > now - HOUR && at < now + MAX_AHEAD_DAYS * DAY)) return BAD;
      d.n = at;
    }
    if (!d.t) return { ok: false, err: 'new' };
    d.s = day_();
    P.setProperty(k, JSON.stringify(d));
  } finally { lock.releaseLock(); }
  if (a === 'test') {
    var res = send_([d.t], 'test')[0];
    if (res === 'gone') forget_(id, d.t);
    return res === 'ok' ? { ok: true } : { ok: false, err: res === 'gone' ? 'new' : 'send' };
  }
  return { ok: true };
}

// Runs every hour (see setup). Sends wake-ups that are due and deletes old devices.
function tick() {
  if (!props_().getProperty('FCM_SA')) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  var P = props_(), due = [], now = Date.now(), today = day_();
  try {
    var all = P.getProperties();
    Object.keys(all).forEach(function (k) {
      if (k.indexOf('d_') !== 0) return;
      var d; try { d = JSON.parse(all[k]); } catch (x) { P.deleteProperty(k); return; }
      if (!d.t || today - (d.s || 0) > STALE_DAYS) { P.deleteProperty(k); return; }
      if (d.n && d.n <= now) { due.push({ id: k.slice(2), t: d.t, n: d.n }); d.n = 0; P.setProperty(k, JSON.stringify(d)); }
    });
  } finally { lock.releaseLock(); }
  for (var i = 0; i < due.length; i += 100) {
    var part = due.slice(i, i + 100), res = send_(part.map(function (x) { return x.t; }), 'due');
    part.forEach(function (x, j) { if (res[j] === 'gone') forget_(x.id, x.t); else if (res[j] === 'retry') retry_(x); });
  }
}

// The device is gone (app removed, notifications blocked): delete its entry
function forget_(id, tok) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) return;
  try {
    var P = props_(), raw = P.getProperty('d_' + id), d = raw && JSON.parse(raw);
    if (d && d.t === tok) P.deleteProperty('d_' + id);
  } catch (x) {} finally { lock.releaseLock(); }
}

// Google was busy: try again next hour, unless the reminder is already more than 6 hours late
function retry_(x) {
  if (Date.now() - x.n > 6 * HOUR) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) return;
  try {
    var P = props_(), raw = P.getProperty('d_' + x.id), d = raw && JSON.parse(raw);
    if (d && d.t === x.t && !d.n) { d.n = x.n; P.setProperty('d_' + x.id, JSON.stringify(d)); }
  } catch (e) {} finally { lock.releaseLock(); }
}

// Sends an empty wake-up to each address. Returns 'ok' | 'gone' | 'retry' | 'fail' for each.
function send_(toks, kind) {
  var auth;
  try { auth = fcmAuth_(); } catch (x) { return toks.map(function () { return 'retry'; }); }
  var url = 'https://fcm.googleapis.com/v1/projects/' + auth.project + '/messages:send';
  var reqs = toks.map(function (t) {
    return { url: url, method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + auth.at },
      payload: JSON.stringify({ message: { token: t, webpush: { headers: { TTL: kind === 'test' ? '600' : '43200', Urgency: 'high' }, data: { k: kind } } } }) };
  });
  var res;
  try { res = UrlFetchApp.fetchAll(reqs); } catch (x) { return toks.map(function () { return 'retry'; }); }
  return res.map(function (r) {
    var c = r.getResponseCode();
    if (c === 200) return 'ok';
    if (c === 404) return 'gone';
    if (c === 400 || c === 403) return /UNREGISTERED|registration token|SENDER_ID_MISMATCH/i.test(r.getContentText()) ? 'gone' : 'fail';
    if (c === 401) { CacheService.getScriptCache().remove('fcm_at'); return 'retry'; }
    if (c === 429 || c >= 500) return 'retry';
    return 'fail';
  });
}

// A short-lived sign-in for Firebase, made from the service-account key in Script Properties (FCM_SA)
function fcmAuth_() {
  var c = CacheService.getScriptCache(), hit = c.get('fcm_at');
  if (hit) return JSON.parse(hit);
  var sa = JSON.parse(props_().getProperty('FCM_SA')), now = Math.floor(Date.now() / 1000);
  var enc = function (o) { return Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, ''); };
  var head = enc({ alg: 'RS256', typ: 'JWT' }), body = enc({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(head + '.' + body, sa.private_key)).replace(/=+$/, '');
  var res = JSON.parse(UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + body + '.' + sig } }).getContentText());
  var out = { at: res.access_token, project: sa.project_id };
  c.put('fcm_at', JSON.stringify(out), 3000);
  return out;
}

/* ---------- for you, run from the editor ---------- */

// Run once after pasting this code: starts the hourly sender.
function setup() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'tick'; });
  if (!has) ScriptApp.newTrigger('tick').timeBased().everyHours(1).create();
}

// Stops reminders for everyone and deletes every device entry.
function eraseEverything() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  var P = props_();
  P.getKeys().forEach(function (k) { if (k.indexOf('d_') === 0) P.deleteProperty(k); });
}
