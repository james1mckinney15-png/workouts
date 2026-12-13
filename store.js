// Saves everything on the phone (localStorage). Optional copy to her own Google Sheet (see sync.js).
(function () {
  'use strict';
  var KEY = 'workout-app-v1';
  function blank() {
    return {
      v: 1,
      profile: { name: '', weight: '', height: '', age: '', experience: 'some' },
      settings: { units: 'lb', listWidth: 20, welcomed: false, syncUrl: '', syncKey: '' },
      eq: { dumbbells: [], barbell: null, machine: null, cable: null, plates: [], bands: [] },
      plan: { start: '', workouts: [] },   // workouts: [{id, name, days:[0..6], items:[{ex, sets, range}]}]
      logs: [],                            // [{id, ex, date, sets:[{w, r}], test, note, t}]
      updated: 0
    };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || typeof s !== 'object') return blank();
      var b = blank();
      ['profile', 'settings', 'eq', 'plan'].forEach(function (k) { b[k] = Object.assign(b[k], s[k] || {}); });
      b.logs = Array.isArray(s.logs) ? s.logs : [];
      b.updated = s.updated || 0;
      return b;
    } catch (e) { return blank(); }
  }
  var state = load();
  var listeners = [];
  function save() {
    state.updated = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alertOnce('Could not save on this phone. Storage may be full.'); }
    listeners.forEach(function (f) { try { f(state); } catch (e) {} });
  }
  var warned = false;
  function alertOnce(m) { if (!warned) { warned = true; window.alert(m); } }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  // Check an imported backup before it replaces anything.
  function validate(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.logs) || !o.plan || !o.settings) return false;
    return o.logs.every(function (l) { return l && typeof l.ex === 'string' && typeof l.date === 'string' && Array.isArray(l.sets); });
  }
  function replace(o) {
    if (!validate(o)) return false;
    var b = blank();
    ['profile', 'settings', 'eq', 'plan'].forEach(function (k) { b[k] = Object.assign(b[k], o[k] || {}); });
    b.logs = o.logs;
    state = b; save(); return true;
  }
  window.Store = {
    get: function () { return state; },
    save: save, uid: uid, replace: replace, validate: validate, blank: blank,
    onChange: function (f) { listeners.push(f); },
    reset: function () { state = blank(); save(); }
  };
})();
