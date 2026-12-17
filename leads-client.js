/* NōMA website leads, browser side (used by the Partner form, the waitlist and the enquiry forms).
   1. The lead gets an ID and a copy is kept in this browser.
   2. It is sent to /api/lead, which saves it on our own server FIRST and then adds it to the
      Google Sheet (and emails the team). If the sheet is down, the server keeps it and retries.
   3. Only when the server confirms "saved" is the browser copy removed. If the server can't be
      reached, the lead is also sent straight to the sheet, and the copy is re-sent on the
      visitor's next page view. The same ID is used every time, so the sheet never gets a duplicate.
   Call: sendLead({ name, email, phone, ... }) → Promise (rejects only if nothing could be sent). */
(function () {
  var KEY = 'noma-lead-outbox';
  var SCRIPT = 'https://script.google.com/macros/s/AKfycbzESMhQ1vNglbmAJ-1n6ceP4XBpuvlqz-XAkINKVxLD7nWz4gu6zBiscXG0MgGvPn4_/exec';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function keep(d) { var a = load().filter(function (x) { return x.id !== d.id; }); a.push({ id: d.id, t: Date.now(), d: d }); save(a.slice(-20)); }
  function drop(id) { save(load().filter(function (x) { return x.id !== id; })); }
  function newId() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function post(d) {
    return fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), keepalive: true })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok || !j.ok) throw new Error('not saved');
          drop(d.id);
          return j;
        });
      });
  }
  window.sendLead = function (d) {
    d.id = d.id || newId();
    keep(d);
    return post(d).catch(function () {
      return fetch(SCRIPT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
        .then(function () { return { ok: true, direct: true }; });
    });
  };
  function flush() {
    load().forEach(function (x) {
      if (Date.now() - x.t > 30 * 864e5) { drop(x.id); return; }
      post(x.d).catch(function () {});
    });
  }
  if (document.readyState === 'complete') setTimeout(flush, 1500);
  else window.addEventListener('load', function () { setTimeout(flush, 1500); });
})();
