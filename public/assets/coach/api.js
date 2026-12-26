/* Where the data comes from. To move to your real API later, change only this file.
   With server.js: every change is saved to data/*.json.
   On plain hosting: data/*.json is read, and changes stay in this browser. */
const Api = (function () {
  const KEY = 'falcoon-coach-v1';
  let local = null; // set when there is no server
  const fresh = s => { if (!s.page) s.page = Types.blank(); s.auto = Auto.fill(s.auto); return s; };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch (e) {} };
  const getJson = async u => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
  return {
    get saves() { return !local; },
    async load() {
      if (local && !window.COACH_DATA) { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.account) local = fresh(s); } catch (x) {} } // booked in another tab
      if (local) { if (Store.sweep(local, Date.now())) keep(); return local; }
      if (window.COACH_DATA) { local = fresh(window.COACH_DATA); return local; }
      try { return await getJson('api/state'); }
      catch (e) {
        if (this.started) throw e;                       // the server went away: don't switch quietly
        try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.account) return (local = fresh(s)); } catch (x) {}
        const all = await Promise.all(Store.FILES.map(f => getJson('data/' + f + '.json').catch(e => { if (f === 'page') return Types.blank(); if (f === 'auto') return Auto.blank(); throw e; })));
        return (local = Object.fromEntries(Store.FILES.map((f, i) => [f, all[i]])));
      } finally { this.started = true; }
    },
    /* things only the server can do: connect an account, send again, refund a card */
    async ask(what, payload) {
      if (local) throw new Error('This needs the Falcoon server. It can\u2019t be done from this file.');
      const r = await fetch('api/' + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => { throw new Error('Can\u2019t reach the server. Nothing was saved.'); });
      const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.error || 'That didn\u2019t work. Try again.'); return o;
    },
    async can() { try { return local ? {} : await getJson('api/can'); } catch (e) { return {}; } },
    async send(action, payload) {
      if (local) { const o = Store.apply(local, action, payload, Date.now()); local = o.state; keep(); return o; }
      const r = await fetch('api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, payload }) })
        .catch(() => { throw new Error('Can\u2019t reach the server. Nothing was saved.'); });
      const o = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(o.error || 'Couldn\u2019t save. Try again.');
      return o;
    }
  };
})();
