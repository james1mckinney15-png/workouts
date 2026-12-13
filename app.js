// Main page code: menus, lists, exercise pages, body map, Quick select, workout logging, plan, progress, settings.
(function () {
  'use strict';
  var S = window.Store, E = window.Engine;
  var ALL = (window.EK_EXERCISES || []).concat(window.EXTRA_EXERCISES || []);
  var BY = {}; ALL.forEach(function (e) { BY[e.id] = e; });
  var byName = function (a, b) { return a.name.localeCompare(b.name); };
  var WORKOUTS = ALL.filter(function (e) { return e.kind === 'workout'; }).sort(byName);
  var STRETCHES = ALL.filter(function (e) { return e.kind === 'stretch'; }).sort(byName);
  var G = window.BODY_GROUPS, AREAS = window.QUICK_AREAS;
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var EQUIP = { dumbbell: 'Dumbbells', barbell: 'Barbell', machine: 'Machine', cable: 'Cable machine', band: 'Band', plate: 'Weight plate', body: 'Body weight' };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function st() { return S.get(); }
  function units() { return st().settings.units || 'lb'; }
  function today() { return E.isoDay(Date.now()); }
  function fmtW(w, ex) { if (w == null || w === '') return ''; if (ex && ex.load === 'band') return bandName(w); return E.fmt(w, units()) + (ex && ex.equip === 'dumbbell' ? ' each' : ''); }
  function bandName(i) { var b = st().eq.bands || []; return b[i] || ('band ' + (+i + 1)); }
  function gname(g) { return G[g] ? G[g].name : g; }
  function niceDate(d) { var t = new Date(E.toDay(d)); return t.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2600); }
  // Pictures: on the website they are packed into a few big files (GitHub's uploader takes 100 files at a time).
  var Img = window.Img = (function () {
    var P = window.IMG_PACKS, bufs = {}, urls = {};
    function pack(i) {
      if (!bufs[i]) bufs[i] = fetch(P.files[i]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(function (e) { delete bufs[i]; throw e; });
      return bufs[i];
    }
    function url(path) {
      var e = P && P.idx[path];
      if (!e) return Promise.resolve(path);
      if (!urls[path]) urls[path] = pack(e[0]).then(function (b) { return URL.createObjectURL(new Blob([b.slice(e[1], e[1] + e[2])], { type: 'image/png' })); }).catch(function (x) { delete urls[path]; throw x; });
      return urls[path];
    }
    function fill(root) {
      $$('img[data-img]', root).forEach(function (im) {
        var p = im.getAttribute('data-img'); im.removeAttribute('data-img');
        url(p).then(function (u) { im.src = u; }).catch(function () { im.alt = 'Picture not loaded. Check your signal.'; });
      });
    }
    new MutationObserver(function () { fill(document); }).observe(document.documentElement, { childList: true, subtree: true });
    return { url: url, fill: fill };
  })();
  var cleanups = [];
  function onLeave(f) { cleanups.push(f); }

  // ---------- menu ----------
  var MENU = [['today', '📅', 'Today'], ['body', '🧍', 'Body'], ['quick', '⚡', 'Quick select'], ['workouts', '🏋️', 'Workouts A–Z'], ['stretches', '🧘', 'Stretches A–Z'], ['plan', '🗓️', 'My plan'], ['progress', '📈', 'Tracking'], ['settings', '⚙️', 'Settings']];
  function renderRail(active) {
    $('#rail').innerHTML = MENU.map(function (m) { return '<a href="#/' + m[0] + '" class="' + (m[0] === active ? 'on' : '') + '"><span class="i" aria-hidden="true">' + m[1] + '</span>' + m[2] + '</a>'; }).join('');
  }
  function setWidth() { var w = +st().settings.listWidth || 20; document.documentElement.style.setProperty('--list', w + 'vw'); }

  // ---------- list column (left, 20%) ----------
  function setList(html) {
    var app = $('#app');
    app.classList.remove('menu');
    if (html == null) { app.classList.remove('has-list'); $('#list').innerHTML = ''; return; }
    app.classList.add('has-list');
    $('#list').innerHTML = '<div class="lhead"><button type="button" id="menuBtn">☰ Menu</button><input id="lfind" type="search" placeholder="Find" aria-label="Find in list"></div>' + html;
    $('#menuBtn').onclick = function () { app.classList.toggle('menu'); };
    $('#lfind').oninput = function () {
      var q = this.value.trim().toLowerCase();
      $$('#list a[data-n]').forEach(function (a) { a.style.display = !q || a.getAttribute('data-n').indexOf(q) >= 0 ? '' : 'none'; });
      $$('#list .lletter').forEach(function (h) { h.style.display = q ? 'none' : ''; });
    };
    var on = $('#list a.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function listItems(items, base, active, opts) {
    opts = opts || {};
    var out = '', last = '';
    items.forEach(function (e) {
      var L = e.name[0].toUpperCase();
      if (opts.letters !== false && L !== last) { out += '<div class="lletter">' + esc(L) + '</div>'; last = L; }
      out += '<a href="#/' + base + '/' + e.id + '" data-n="' + esc(e.name.toLowerCase()) + '" class="' + (e.id === active ? 'on' : '') + '">' + esc(e.name) + (opts.note ? '<small>' + esc(opts.note(e)) + '</small>' : '') + '</a>';
    });
    return out || '<div class="empty small">None yet.</div>';
  }

  // ---------- exercise page (right side) ----------
  function logsFor(id) { return st().logs.filter(function (l) { return l.ex === id; }).sort(function (a, b) { return E.toDay(a.date) - E.toDay(b.date) || (a.t || 0) - (b.t || 0); }); }
  function planItem(id) { var w = st().plan.workouts; for (var i = 0; i < w.length; i++) for (var j = 0; j < w[i].items.length; j++) if (w[i].items[j].ex === id) return w[i].items[j]; return null; }
  function ctxFor(ex) {
    var pi = planItem(ex.id);
    return { eq: st().eq, units: units(), profile: st().profile, today: today(), sets: (pi && pi.sets) || (ex.kind === 'stretch' ? 2 : 3), range: (pi && pi.range) || ex.reps };
  }
  function rec(ex) { return E.next(ex, logsFor(ex.id), ctxFor(ex)); }
  function tipClass(r) { return r.mode === 'up' ? 'tip up' : (r.mode === 'down' || r.mode === 'back') ? 'tip down' : 'tip'; }
  function equipLine(ex) {
    var k = ex.kind === 'stretch' ? 'Stretch' : 'Strength';
    var what = ex.load === 'time' ? 'timed hold' : ex.load === 'reps' ? 'reps' : ex.load === 'band' ? 'band' : ex.load === 'hold' ? 'hold' : 'weight';
    return k + ' · ' + (EQUIP[ex.equip] || ex.equip) + ' · ' + what + (ex.level === 'advanced' ? ' · advanced' : '');
  }
  function exerciseHTML(ex) {
    var chips = ex.primary.map(function (g) { return '<a class="chip p" href="#/group/' + g + '">' + esc(gname(g)) + '</a>'; }).join('') +
      ex.secondary.map(function (g) { return '<a class="chip" href="#/group/' + g + '">' + esc(gname(g)) + '</a>'; }).join('');
    var r = rec(ex), has = logsFor(ex.id).length;
    var pics = '';
    if (ex.img) pics = '<div class="panels"><figure class="panel"><span class="badge">1</span><img data-img="' + ex.img[0] + '" alt="Start position"><figcaption>Start here.</figcaption></figure><figure class="panel"><span class="badge">2</span><img data-img="' + ex.img[1] + '" alt="Squeeze position"><figcaption>Squeeze here, then return slowly.</figcaption></figure></div>';
    else if (ex.fig) pics = '<div id="figpanels"></div>';
    var steps = (ex.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var tips = (ex.tips || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var logBtn = ex.kind === 'stretch' ? '' : '<a class="btn sec" href="#/log/' + ex.id + '">' + (r.mode === 'test' ? 'Do the strength test' : 'Log it now') + '</a>';
    return '<h1>' + esc(ex.name) + '</h1><div class="muted small">' + esc(equipLine(ex)) + (ex.sides ? ' · each side' : '') + '</div>' +
      '<div class="chips">' + chips + '</div>' +
      (ex.primer ? '<p>' + esc(ex.primer) + '</p>' : '') +
      pics + (pics ? '<button type="button" class="btn sec sm play" id="playBtn">▶ Play the motion</button><div id="animBox" hidden></div>' : '') +
      '<div class="row" style="margin:10px 0"><button type="button" class="btn" id="addPlan">＋ Add to my plan</button>' + logBtn + '</div>' +
      ((has || ex.kind === 'stretch') ? '<div class="' + tipClass(r) + '">' + esc(r.msg) + '</div>' : '') +
      '<h2>How to do it</h2><ol class="steps">' + steps + '</ol>' + (tips ? '<h3>Tips</h3><ul>' + tips + '</ul>' : '') +
      '<p class="safety">Stop if it hurts, and check your form. Move slowly and keep control.</p>' +
      '<p class="credit">' + (ex.src === 'ek' ? 'Pictures and steps: Everkinetic open exercise data (everkinetic.com), CC BY-SA 4.0. Pictures resized for this app.' : 'Drawings and steps made for this app.') + '</p>';
  }
  function mountExercise(ex) {
    if (ex.fig) Figure.renderPanels($('#figpanels'), ex.fig);
    var stop = null;
    var pb = $('#playBtn');
    if (pb) pb.onclick = function () {
      var box = $('#animBox');
      if (stop) { stop(); stop = null; box.hidden = true; pb.textContent = '▶ Play the motion'; return; }
      box.hidden = false; box.className = 'anim'; pb.textContent = '■ Stop';
      if (ex.fig) stop = Figure.animate(box, ex.fig);
      else {
        var i = 0, h = null, off = false; box.innerHTML = '<img alt="">';
        var im = box.firstChild;
        Promise.all([Img.url(ex.img[0]), Img.url(ex.img[1])]).then(function (u) { if (off) return; im.src = u[0]; h = setInterval(function () { i = 1 - i; im.src = u[i]; }, 1000); });
        stop = function () { off = true; clearInterval(h); };
      }
    };
    onLeave(function () { if (stop) stop(); });
    var ap = $('#addPlan'); if (ap) ap.onclick = function () { addToPlanSheet([ex.id]); };
  }

  // ---------- add-to-plan sheet ----------
  function openSheet(html, bind) {
    var sh = $('#sheet'); sh.innerHTML = '<div role="dialog" aria-modal="true">' + html + '</div>'; sh.hidden = false;
    sh.onclick = function (e) { if (e.target === sh) closeSheet(); };
    bind(sh);
  }
  function closeSheet() { var sh = $('#sheet'); sh.hidden = true; sh.innerHTML = ''; }
  function addToPlanSheet(ids) {
    var ws = st().plan.workouts;
    var opts = ws.map(function (w, i) { return '<label class="row" style="padding:6px 0"><input type="radio" name="pw" value="' + w.id + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(w.name) + ' <span class="muted small">(' + w.items.length + ')</span></label>'; }).join('');
    openSheet('<h2 style="margin-top:0">Add ' + (ids.length > 1 ? ids.length + ' moves' : esc(BY[ids[0]].name)) + ' to…</h2>' + opts +
      '<label class="row" style="padding:6px 0"><input type="radio" name="pw" value="new"' + (ws.length ? '' : ' checked') + '> A new workout named <input id="nwname" style="flex:1;min-width:120px;border:1px solid #dde2e7;border-radius:8px;padding:6px" value="Workout ' + (ws.length + 1) + '"></label>' +
      '<div class="row" style="margin-top:10px"><button class="btn" id="okAdd">Add</button><button class="btn sec" id="noAdd">Cancel</button></div>', function (sh) {
      $('#noAdd', sh).onclick = closeSheet;
      $('#nwname', sh).onfocus = function () { $('input[value=new]', sh).checked = true; };
      $('#okAdd', sh).onclick = function () {
        var v = ($('input[name=pw]:checked', sh) || {}).value, w;
        if (v === 'new' || !v) { w = { id: S.uid(), name: ($('#nwname', sh).value || 'Workout').trim(), days: [], items: [] }; st().plan.workouts.push(w); }
        else w = st().plan.workouts.filter(function (x) { return x.id === v; })[0];
        var added = 0;
        ids.forEach(function (id) { if (!w.items.some(function (it) { return it.ex === id; })) { w.items.push({ ex: id, sets: BY[id].kind === 'stretch' ? 2 : 3 }); added++; } });
        if (!st().plan.start) st().plan.start = today();
        S.save(); closeSheet(); toast(added ? 'Added to ' + w.name + '.' : 'Already in ' + w.name + '.');
      };
    });
  }

  // ---------- views ----------
  var V = {};
  function listPage(title, items, base, id, intro) {
    setList(listItems(items, base, id));
    var ex = id && BY[id];
    if (ex) { $('#main').innerHTML = exerciseHTML(ex); mountExercise(ex); }
    else $('#main').innerHTML = '<h1>' + title + '</h1>' + (intro || '') + '<p class="muted">' + items.length + ' in the list. Pick one on the left to see how to do it.</p>';
  }
  V.workouts = function (id) { listPage('Workouts A–Z', WORKOUTS, 'workouts', id, '<p>Strength moves for every part of the body, in alphabetical order.</p>'); };
  V.stretches = function (id) { listPage('Stretches A–Z', STRETCHES, 'stretches', id, '<p>Gentle stretches, in alphabetical order. Ease in, breathe, and never bounce.</p>'); };

  function forGroup(g) {
    var gs = [g].concat((G[g] && G[g].related) || []);
    var w = WORKOUTS.filter(function (e) { return e.primary.some(function (x) { return gs.indexOf(x) >= 0; }) || e.secondary.indexOf(g) >= 0; });
    var s = STRETCHES.filter(function (e) { return e.primary.some(function (x) { return gs.indexOf(x) >= 0; }) || e.secondary.indexOf(g) >= 0; });
    return { w: w, s: s };
  }
  V.group = function (g, id) {
    if (!G[g]) return go('body');
    var f = forGroup(g);
    setList('<div class="lsec">Workouts</div>' + listItems(f.w, 'group/' + g, id, { letters: false }) + '<div class="lsec">Stretches</div>' + listItems(f.s, 'group/' + g, id, { letters: false }));
    var ex = id && BY[id];
    if (ex) { $('#main').innerHTML = '<a class="small" href="#/group/' + g + '">‹ ' + esc(G[g].name) + '</a>' + exerciseHTML(ex); mountExercise(ex); return; }
    var gg = G[g];
    $('#main').innerHTML = '<a class="small" href="#/body">‹ Body</a><h1>' + esc(gg.name) + '</h1><div class="muted small">' + (gg.type === 'tendon' ? 'Tendon' : gg.type === 'connective' ? 'Connective tissue' : 'Muscle') + '</div><p>' + esc(gg.desc) + '</p>' +
      (gg.related ? '<p class="muted small">The list also includes moves for ' + gg.related.map(gname).join(', ') + ', which work this area.</p>' : '') +
      '<p class="muted">' + f.w.length + ' workouts and ' + f.s.length + ' stretches. Pick one on the left.</p>';
  };

  // Quick select: a well-rounded set for a general area.
  function owned(equip) {
    var q = st().eq;
    if (equip === 'body') return true;
    if (equip === 'dumbbell') return (q.dumbbells || []).length > 0;
    if (equip === 'barbell') return !!(q.barbell && q.barbell.bar);
    if (equip === 'machine' || equip === 'cable') return !!q[equip];
    if (equip === 'band') return (q.bands || []).length > 0;
    if (equip === 'plate') return (q.plates || []).length > 0;
    return false;
  }
  function areaFit(a, e) { return !a.zone || e.primary.indexOf('abs') < 0 || !e.zone || e.zone === a.zone; }
  function areaPicks(a) {
    var used = {}, picks = [];
    function score(e, g) { return (e.primary.indexOf(g) >= 0 ? 4 : 0) + (owned(e.equip) ? 3 : 0) + (e.level !== 'advanced' ? 1 : 0) + (e.src === 'own' ? 1 : 0) + (a.zone && e.zone === a.zone ? 2 : 0) - (/circle|rotation|roll/i.test(e.name) ? 2 : 0) - (/stability ball|exercise ball|smith/i.test(e.name) ? 1 : 0) - 3 * e.primary.filter(function (x) { return a.groups.indexOf(x) < 0; }).length; }
    a.groups.forEach(function (g, gi) {
      var n = gi === 0 ? 3 : (a.groups.length > 3 ? 1 : 2);
      var c = WORKOUTS.filter(function (e) { return !used[e.id] && e.primary.indexOf(g) >= 0 && areaFit(a, e); })
        .sort(function (x, y) { return score(y, g) - score(x, g) || byName(x, y); }).slice(0, n);
      c.forEach(function (e) { used[e.id] = 1; picks.push(e); });
    });
    var sts = STRETCHES.filter(function (e) { return e.primary.some(function (g) { return a.groups.indexOf(g) >= 0; }); }).slice(0, 3);
    if (!sts.length) sts = STRETCHES.filter(function (e) { return e.secondary.some(function (g) { return a.groups.indexOf(g) >= 0; }); }).slice(0, 2);
    return { w: picks, s: sts };
  }
  V.area = function (aid, id) {
    var a = AREAS.filter(function (x) { return x.id === aid; })[0]; if (!a) return go('quick');
    var p = areaPicks(a);
    var more = WORKOUTS.filter(function (e) { return p.w.indexOf(e) < 0 && e.primary.some(function (g) { return a.groups.indexOf(g) >= 0; }) && areaFit(a, e); });
    setList('<div class="lsec">Suggested</div>' + listItems(p.w.concat(p.s), 'area/' + aid, id, { letters: false }) + '<div class="lsec">More A–Z</div>' + listItems(more, 'area/' + aid, id, { letters: false }));
    var ex = id && BY[id];
    if (ex) { $('#main').innerHTML = '<a class="small" href="#/area/' + aid + '">‹ ' + esc(a.name) + '</a>' + exerciseHTML(ex); mountExercise(ex); return; }
    function row(e) { return '<div class="card exrow">' + (e.img ? '<img data-img="' + e.img[1] + '" alt="">' : '') + '<div><a href="#/area/' + aid + '/' + e.id + '"><b>' + esc(e.name) + '</b></a><div class="muted small">' + esc(e.primary.map(gname).join(', ')) + ' · ' + esc(EQUIP[e.equip]) + (owned(e.equip) ? '' : ' (not in your equipment list)') + '</div></div></div>'; }
    $('#main').innerHTML = '<a class="small" href="#/quick">‹ Quick select</a><h1>' + esc(a.name) + '</h1><p>A well-rounded mix for this area: ' + esc(a.groups.map(gname).join(', ')) + '.</p>' +
      '<button class="btn" id="addAll">＋ Add all to my plan</button><h2>Workouts</h2>' + p.w.map(row).join('') + '<h2>Stretches</h2>' + (p.s.map(row).join('') || '<p class="muted">None for this area.</p>');
    $('#addAll').onclick = function () { addToPlanSheet(p.w.concat(p.s).map(function (e) { return e.id; })); };
  };

  // Body map (front, back, 3D) and Quick select share one page.
  var AREA_COL = { 'upper-abs': '#e8553e', 'lower-abs': '#f08a5d', sides: '#f4b942', chest: '#5aa469', back: '#2f6fb0', shoulders: '#8e6cc0', arms: '#d1495b', hips: '#3aa6a0', legs: '#6b8e23' };
  function areaOf(g, upper) {
    if (g === 'abs') return upper ? 'upper-abs' : 'lower-abs';
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id !== 'upper-abs' && AREAS[i].id !== 'lower-abs' && AREAS[i].groups.indexOf(g) >= 0) return AREAS[i].id;
    if (g === 'hip-flexors') return 'hips';
    return null;
  }
  var bodyState = { side: 'front', sel: null };
  function mapSVG(side, quick) {
    var m = window.BODY_MAP[side], sil = '', shapes = '', defs = '';
    m.shapes.forEach(function (s) { sil += '<polygon class="sil" points="' + s.p + '"/>'; });
    if (quick) defs = '<defs><clipPath id="cu"><rect x="0" y="0" width="1000" height="800"/></clipPath><clipPath id="cl"><rect x="0" y="800" width="1000" height="1400"/></clipPath></defs>';
    m.shapes.forEach(function (s) {
      if (!s.g) { shapes += '<polygon class="head" points="' + s.p + '"/>'; return; }
      if (quick) {
        if (s.g === 'abs') ['cu', 'cl'].forEach(function (c) { var a = areaOf('abs', c === 'cu'); shapes += '<polygon class="m" data-a="' + a + '" clip-path="url(#' + c + ')" style="fill:' + AREA_COL[a] + '" points="' + s.p + '"><title>' + esc(areaName(a)) + '</title></polygon>'; });
        else { var a = areaOf(s.g); shapes += '<polygon class="m" data-a="' + a + '" style="fill:' + (AREA_COL[a] || '#ccc') + '" points="' + s.p + '"><title>' + esc(areaName(a)) + '</title></polygon>'; }
      } else shapes += '<polygon class="m' + (G[s.g] && G[s.g].type !== 'muscle' ? ' t' : '') + '" data-g="' + s.g + '" points="' + s.p + '"><title>' + esc(gname(s.g)) + '</title></polygon>';
    });
    return '<svg class="map-svg" viewBox="' + m.vb + '" role="img" aria-label="' + side + ' of body">' + defs + '<g>' + sil + '</g>' + shapes + '</svg>';
  }
  function areaName(a) { var x = AREAS.filter(function (y) { return y.id === a; })[0]; return x ? x.name : ''; }
  function groupCard(g) {
    var gg = G[g], f = forGroup(g);
    return '<div class="card desc"><b>' + esc(gg.name) + '</b> <span class="muted small">' + (gg.type === 'tendon' ? 'Tendon' : gg.type === 'connective' ? 'Connective tissue' : 'Muscle') + '</span><p class="small">' + esc(gg.desc) + '</p>' +
      '<a class="btn" href="#/group/' + g + '">Show workouts/stretches (' + (f.w.length + f.s.length) + ')</a></div>';
  }
  function areaCard(a) {
    var x = AREAS.filter(function (y) { return y.id === a; })[0];
    return '<div class="card"><b>' + esc(x.name) + '</b><p class="small muted">' + esc(x.groups.map(gname).join(', ')) + '</p><a class="btn" href="#/area/' + a + '">Show a well-rounded list</a></div>';
  }
  V.body = function (quick) {
    setList(null);
    var sd = bodyState.side;
    var main = $('#main');
    main.innerHTML = '<div class="row" style="justify-content:space-between"><button class="btn ' + (quick ? '' : 'sec') + ' sm" id="qs">⚡ Quick select' + (quick ? ' (on)' : '') + '</button>' +
      '<div class="seg" role="tablist"><button data-s="front" class="' + (sd === 'front' ? 'on' : '') + '">Front</button><button data-s="back" class="' + (sd === 'back' ? 'on' : '') + '">Back</button><button data-s="3d" class="' + (sd === '3d' ? 'on' : '') + '">3D</button></div></div>' +
      '<p class="muted small">' + (quick ? 'Tap an area for a ready-made mix of workouts and stretches.' : 'Tap a muscle or tendon to learn what it does.') + '</p>' +
      '<div class="map-wrap" id="mapBox"></div><div id="info"></div>' +
      (quick ? '<div class="chips">' + AREAS.map(function (a) { return '<a class="chip" style="border-color:' + AREA_COL[a.id] + '" href="#/area/' + a.id + '">' + esc(a.name) + '</a>'; }).join('') + '</div>' : '');
    $('#qs').onclick = function () { go(quick ? 'body' : 'quick'); };
    $$('.seg button', main).forEach(function (b) { b.onclick = function () { bodyState.side = b.getAttribute('data-s'); V.body(quick); }; });
    var box = $('#mapBox');
    function pick(g) {
      bodyState.sel = g;
      $$('.m', box).forEach(function (p) { var pg = p.getAttribute('data-g'); p.classList.toggle('hit', pg === g); p.classList.toggle('rel', !!(g && G[g].related && G[g].related.indexOf(pg) >= 0)); });
      $('#info').innerHTML = g ? groupCard(g) : '';
    }
    function pickArea(a) {
      $$('.m', box).forEach(function (p) { p.style.opacity = !a || p.getAttribute('data-a') === a ? '1' : '.35'; });
      $('#info').innerHTML = a ? areaCard(a) : '';
    }
    if (sd === '3d') {
      if (window.Body3D && Body3D.supported()) {
        box.innerHTML = '<canvas id="c3d"></canvas><p class="muted small">Drag to turn, pinch or use the wheel to zoom, tap a part to select it.</p>';
        var stop3 = Body3D.mount($('#c3d'), { quick: quick, areaOf: areaOf, colors: AREA_COL, onPick: function (g, upper) { if (quick) pickArea(g ? areaOf(g, upper) : null); else { $('#info').innerHTML = g ? groupCard(g) : ''; bodyState.sel = g; } } , selected: quick ? null : bodyState.sel });
        onLeave(stop3);
      } else box.innerHTML = '<p class="muted">The 3D view needs WebGL, which this browser has turned off. The front and back maps work the same way.</p>';
      if (!quick && bodyState.sel && G[bodyState.sel]) $('#info').innerHTML = groupCard(bodyState.sel);
      return;
    }
    box.innerHTML = mapSVG(sd, quick);
    box.onclick = function (e) {
      var p = e.target.closest('.m'); if (!p) return;
      if (quick) pickArea(p.getAttribute('data-a')); else pick(p.getAttribute('data-g'));
    };
    if (!quick && bodyState.sel) pick(bodyState.sel);
  };
  V.quick = function () { V.body(true); };

  // ---------- logging ----------
  function draftKey(k) { return 'wk-draft-' + k; }
  function loadDraft(k) { try { return JSON.parse(localStorage.getItem(draftKey(k)) || 'null'); } catch (e) { return null; } }
  function saveDraft(k, d) { try { localStorage.setItem(draftKey(k), JSON.stringify(d)); } catch (e) {} }
  function exCard(ex, i, setsN, forceTest, draft) {
    var r = forceTest ? E.next(ex, [], ctxFor(ex)) : rec(ex);
    var test = r.mode === 'test';
    var n = test ? 1 : (r.sets || setsN || 3);
    var hdr = '<div class="row" style="justify-content:space-between"><a href="#/' + (ex.kind === 'stretch' ? 'stretches' : 'workouts') + '/' + ex.id + '"><b>' + esc(ex.name) + '</b></a><span class="muted small">' + esc(EQUIP[ex.equip]) + '</span></div>';
    if (ex.load === 'hold') {
      var dd = draft && draft[ex.id] && draft[ex.id].done;
      return '<div class="card" data-ex="' + ex.id + '" data-kind="hold">' + hdr + '<div class="tip">' + esc(r.msg) + '</div><label class="row"><input type="checkbox" class="hdone"' + (dd ? ' checked' : '') + '> Done</label></div>';
    }
    var unitW = ex.load === 'weight', unitR = ex.load === 'time' ? 'Seconds' : 'Reps';
    var rows = '';
    for (var s = 0; s < n; s++) {
      var dv = draft && draft[ex.id] && draft[ex.id].sets && draft[ex.id].sets[s] || {};
      var wv = dv.w != null ? dv.w : (r.weight != null ? r.weight : '');
      var wcell = '';
      if (unitW) wcell = '<td><input inputmode="decimal" class="w" value="' + esc(wv) + '" aria-label="Weight"></td>';
      else if (ex.load === 'band') wcell = '<td><select class="w" aria-label="Band">' + (st().eq.bands.length ? st().eq.bands : ['Light', 'Medium', 'Heavy']).map(function (b, bi) { return '<option value="' + bi + '"' + (+wv === bi ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></td>';
      rows += '<tr class="' + (dv.d ? 'done-set' : '') + '"><td>' + (test ? 'Test' : s + 1) + '</td>' + wcell + '<td><input inputmode="numeric" class="r" value="' + esc(dv.r != null ? dv.r : '') + '" placeholder="' + esc(r.target != null ? r.target : (test ? 'max' : '')) + '" aria-label="' + unitR + '"></td><td><input type="checkbox" class="d"' + (dv.d ? ' checked' : '') + ' aria-label="Set done"></td></tr>';
    }
    var head = '<tr><th>Set</th>' + (unitW ? '<th>' + units() + (ex.equip === 'dumbbell' ? ' each' : '') + '</th>' : ex.load === 'band' ? '<th>Band</th>' : '') + '<th>' + unitR + '</th><th>✓</th></tr>';
    return '<div class="card" data-ex="' + ex.id + '" data-test="' + (test ? 1 : 0) + '" data-rest="' + (ex.compound ? 120 : 75) + '">' + hdr +
      '<div class="' + tipClass(r) + '">' + esc(r.msg) + (r.assumed ? ' (I assumed ' + (units() === 'kg' ? '2.5 kg' : '5 lb') + ' steps. Add your equipment in Settings for exact jumps.)' : '') + '</div>' +
      '<table class="sets">' + head + rows + '</table>' + (test ? '' : '<button class="btn sec sm addset" type="button">＋ Set</button>') + '</div>';
  }
  function collect(main) {
    var out = {};
    $$('.card[data-ex]', main).forEach(function (c) {
      var id = c.getAttribute('data-ex');
      if (c.getAttribute('data-kind') === 'hold') { out[id] = { done: $('.hdone', c).checked }; return; }
      out[id] = { test: c.getAttribute('data-test') === '1', sets: $$('tr', c).slice(1).map(function (tr) { var w = $('.w', tr), r = $('.r', tr); return { w: w ? w.value : null, r: r.value, d: $('.d', tr).checked }; }) };
    });
    return out;
  }
  var timer = null;
  function startRest(sec) {
    stopRest();
    var end = Date.now() + sec * 1000, el = document.createElement('div');
    el.className = 'timer'; document.body.appendChild(el);
    function tick() { var left = Math.max(0, Math.round((end - Date.now()) / 1000)); el.innerHTML = 'Rest ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') + ' <button type="button">+30</button><button type="button">✕</button>'; var b = el.querySelectorAll('button'); b[0].onclick = function () { end += 30000; tick(); }; b[1].onclick = stopRest; if (!left) { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); el.innerHTML = 'Rest done <button type="button">✕</button>'; el.querySelector('button').onclick = stopRest; clearInterval(timer.h); } }
    timer = { el: el, h: setInterval(tick, 1000) }; tick();
  }
  function stopRest() { if (timer) { clearInterval(timer.h); timer.el.remove(); timer = null; } }
  function sessionPage(title, ids, key, opts) {
    opts = opts || {};
    var draft = loadDraft(key) || {};
    if (draft.date && draft.date !== today()) draft = {};
    var main = $('#main');
    main.innerHTML = '<h1>' + esc(title) + '</h1><p class="muted small">' + niceDate(today()) + '. Fill in what you actually did. Your entries are kept if you leave this page.</p>' +
      ids.map(function (id, i) { return BY[id] ? exCard(BY[id], i, opts.sets && opts.sets[id], opts.test, draft.v) : ''; }).join('') +
      '<p class="safety">Stop if it hurts, and check your form.</p><div class="row"><button class="btn" id="saveW">Save workout</button><button class="btn sec" id="clrW">Clear</button></div>';
    function persist() { saveDraft(key, { date: today(), v: collect(main) }); }
    main.oninput = persist;
    main.onchange = function (e) {
      if (e.target.classList.contains('d')) { var tr = e.target.closest('tr'); tr.classList.toggle('done-set', e.target.checked); if (e.target.checked) { var r = $('.r', tr); if (!r.value && r.placeholder && r.placeholder !== 'max') r.value = r.placeholder; var c = e.target.closest('.card'); var rest = +c.getAttribute('data-rest'); if (rest) startRest(rest); } }
      persist();
    };
    main.onclick = function (e) {
      if (e.target.classList.contains('addset')) { var t = e.target.previousElementSibling, last = t.rows[t.rows.length - 1], cl = last.cloneNode(true); cl.classList.remove('done-set'); $('.d', cl).checked = false; $('.r', cl).value = ''; cl.cells[0].textContent = t.rows.length; t.tBodies[0].appendChild(cl); persist(); }
    };
    $('#clrW').onclick = function () { if (confirm('Clear what you typed on this page?')) { localStorage.removeItem(draftKey(key)); route(); } };
    $('#saveW').onclick = function () {
      var v = collect(main), n = 0, bad = '';
      Object.keys(v).forEach(function (id) {
        var ex = BY[id], d = v[id], sets;
        if (d.done != null) { if (d.done) { st().logs.push({ id: S.uid(), ex: id, date: today(), sets: [{ w: 0, r: 1 }], t: Date.now() }); n++; } return; }
        sets = d.sets.filter(function (s) { return String(s.r).trim() !== ''; }).map(function (s) { return { w: ex.load === 'weight' || ex.load === 'band' ? parseFloat(s.w) || 0 : 0, r: parseFloat(s.r) || 0 }; }).filter(function (s) { return s.r > 0; });
        if (!sets.length) return;
        if (ex.load === 'weight' && sets.some(function (s) { return !(s.w > 0); })) { bad = ex.name; return; }
        st().logs.push({ id: S.uid(), ex: id, date: today(), sets: sets, test: !!d.test, t: Date.now() }); n++;
      });
      if (bad) { alert('Please enter the weight you used for ' + bad + '.'); return; }
      if (!n) { toast('Nothing to save yet. Enter your reps first.'); return; }
      S.save(); localStorage.removeItem(draftKey(key)); stopRest();
      if (window.Sync) Sync.push();
      toast('Saved ' + n + (n === 1 ? ' exercise.' : ' exercises.'));
      go('progress');
    };
  }
  V.log = function (id, test) { var ex = BY[id]; if (!ex) return go('workouts'); setList(null); sessionPage(ex.name, [id], 'ex-' + id, { test: test === 'test' }); };
  V['do'] = function (wid) {
    var w = st().plan.workouts.filter(function (x) { return x.id === wid; })[0]; if (!w) return go('today');
    setList(null);
    var sets = {}; w.items.forEach(function (it) { sets[it.ex] = it.sets; });
    sessionPage(w.name, w.items.map(function (it) { return it.ex; }), 'w-' + wid, { sets: sets });
  };

  // ---------- today ----------
  V.today = function () {
    setList(null);
    var s = st(), main = $('#main');
    if (!s.settings.welcomed) return welcome();
    var dow = new Date().getDay(), ws = s.plan.workouts;
    var todays = ws.filter(function (w) { return (w.days || []).indexOf(dow) >= 0; });
    var lastDone = s.logs.length ? s.logs[s.logs.length - 1].date : null;
    var html = '<h1>Today</h1><p class="muted">' + niceDate(today()) + (lastDone ? ' · last workout ' + niceDate(lastDone) : '') + '</p>';
    if (!ws.length) html += '<div class="card"><b>No workouts in your plan yet.</b><p>Start with <a href="#/quick">Quick select</a> for a ready-made mix, or pick moves from the <a href="#/body">body map</a> or the A–Z lists, then tap “Add to my plan”.</p></div>';
    else {
      if (todays.length) html += todays.map(function (w) { return '<div class="card"><b>' + esc(w.name) + '</b> <span class="muted small">' + w.items.length + ' moves</span><div class="small muted">' + esc(w.items.map(function (it) { return BY[it.ex] ? BY[it.ex].name : ''; }).join(', ')) + '</div><a class="btn" style="margin-top:8px;display:inline-block;text-decoration:none" href="#/do/' + w.id + '">Start</a></div>'; }).join('');
      else html += '<div class="card">Nothing is scheduled for today. Rest is part of getting stronger.</div>';
      var others = ws.filter(function (w) { return todays.indexOf(w) < 0; });
      if (others.length) html += '<h2>Other workouts</h2>' + others.map(function (w) { return '<div class="card row" style="justify-content:space-between"><span><b>' + esc(w.name) + '</b> <span class="muted small">' + ((w.days || []).length ? w.days.map(function (d) { return DAYS[d]; }).join(', ') : 'no days set') + '</span></span><a class="btn sec sm" href="#/do/' + w.id + '">Start</a></div>'; }).join('');
    }
    html += '<p class="safety">Stop if it hurts, and check your form. If you have a health condition or an injury, check with your doctor before starting.</p>';
    main.innerHTML = html;
  };
  function welcome() {
    var p = st().profile;
    $('#main').innerHTML = '<h1>Welcome</h1><p>This app keeps track of your workouts and works out how much weight to use next time, so you don\'t have to. Everything stays on this phone unless you turn on the Google Sheet copy in Settings.</p>' +
      '<p class="safety">Stop if it hurts, and check your form. If you have a health condition or an injury, check with your doctor before starting.</p>' +
      '<h2>A few quick questions (optional)</h2><p class="muted small">Used only to suggest a light weight for your first strength test of each exercise. Your own test results take over after that.</p>' +
      '<div class="grid2"><label class="field">Body weight<input id="pw" inputmode="decimal" value="' + esc(p.weight) + '"></label><label class="field">Units<select id="pu"><option value="lb">lb</option><option value="kg"' + (units() === 'kg' ? ' selected' : '') + '>kg</option></select></label>' +
      '<label class="field">Height<input id="ph" placeholder="e.g. 5\'6&quot;" value="' + esc(p.height) + '"></label><label class="field">Age<input id="pa" inputmode="numeric" value="' + esc(p.age) + '"></label></div>' +
      '<label class="field">Lifting experience<select id="px"><option value="new">New to lifting</option><option value="some" selected>Some</option><option value="regular">Lift regularly</option></select></label>' +
      '<label class="field">Dumbbells you have (comma list)<input id="pd" placeholder="5, 8, 10, 12, 15, 20" value="' + esc((st().eq.dumbbells || []).join(', ')) + '"></label>' +
      '<p class="muted small">You can add a barbell, machines, bands and more in Settings later.</p><div class="row"><button class="btn" id="wgo">Start</button><button class="btn sec" id="wskip">Skip</button></div>';
    $('#px').value = p.experience || 'some';
    $('#wgo').onclick = function () {
      Object.assign(p, { weight: $('#pw').value.trim(), height: $('#ph').value.trim(), age: $('#pa').value.trim(), experience: $('#px').value });
      st().settings.units = $('#pu').value; st().eq.dumbbells = nums($('#pd').value); st().settings.welcomed = true; S.save(); route();
    };
    $('#wskip').onclick = function () { st().settings.welcomed = true; S.save(); route(); };
  }
  function nums(s) { return String(s || '').split(/[,;\s]+/).map(parseFloat).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; }); }

  // ---------- plan ----------
  V.plan = function () {
    setList(null);
    var p = st().plan, main = $('#main');
    var html = '<h1>My plan</h1><p class="muted small">Make one or more workouts and pick the days you do them. The tracker uses the days to plan how fast to add weight.</p>' +
      '<label class="field" style="max-width:220px">Start date<input type="date" id="pstart" value="' + esc(p.start || '') + '"></label>';
    if (!p.workouts.length) html += '<div class="card">No workouts yet. Add moves from <a href="#/quick">Quick select</a>, the <a href="#/body">body map</a> or the <a href="#/workouts">A–Z lists</a>.</div>';
    p.workouts.forEach(function (w, wi) {
      html += '<div class="card" data-w="' + wi + '"><input class="wname" value="' + esc(w.name) + '" style="font-weight:700;font-size:17px;border:0;border-bottom:1px dashed #ccd;width:100%;padding:4px 0" aria-label="Workout name">' +
        '<div class="chips">' + DAYS.map(function (d, di) { return '<button type="button" class="chip day' + ((w.days || []).indexOf(di) >= 0 ? ' on' : '') + '" data-d="' + di + '">' + d + '</button>'; }).join('') + '</div>' +
        w.items.map(function (it, ii) { var ex = BY[it.ex]; if (!ex) return ''; return '<div class="row" style="border-top:1px solid #eef0f2;padding:6px 0" data-i="' + ii + '"><a style="flex:1;min-width:140px" href="#/' + (ex.kind === 'stretch' ? 'stretches' : 'workouts') + '/' + ex.id + '">' + esc(ex.name) + '</a><span class="row small">Sets <button class="btn sec sm" data-act="minus">−</button><b>' + it.sets + '</b><button class="btn sec sm" data-act="plus">＋</button></span><button class="btn sec sm" data-act="up" aria-label="Move up">↑</button><button class="btn sec sm" data-act="down" aria-label="Move down">↓</button><button class="btn warn sm" data-act="rm" aria-label="Remove">✕</button></div>'; }).join('') +
        '<div class="row" style="margin-top:8px"><a class="btn sm" href="#/do/' + w.id + '">Start</a><button class="btn warn sm" data-act="delw">Delete workout</button></div></div>';
    });
    html += '<button class="btn sec" id="neww">＋ New empty workout</button>';
    main.innerHTML = html;
    $('#pstart').onchange = function () { p.start = this.value; S.save(); };
    $('#neww').onclick = function () { p.workouts.push({ id: S.uid(), name: 'Workout ' + (p.workouts.length + 1), days: [], items: [] }); S.save(); V.plan(); };
    $$('.wname', main).forEach(function (inp) { inp.onchange = function () { p.workouts[+inp.closest('[data-w]').getAttribute('data-w')].name = inp.value.trim() || 'Workout'; S.save(); }; });
    main.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var card = b.closest('[data-w]'); if (!card) return;
      var w = p.workouts[+card.getAttribute('data-w')];
      if (b.classList.contains('day')) { var d = +b.getAttribute('data-d'), k = w.days.indexOf(d); if (k >= 0) w.days.splice(k, 1); else w.days.push(d); w.days.sort(); S.save(); V.plan(); return; }
      var act = b.getAttribute('data-act'), row = b.closest('[data-i]'), i = row ? +row.getAttribute('data-i') : -1;
      if (act === 'minus') w.items[i].sets = Math.max(1, w.items[i].sets - 1);
      else if (act === 'plus') w.items[i].sets = Math.min(8, w.items[i].sets + 1);
      else if (act === 'up' && i > 0) w.items.splice(i - 1, 0, w.items.splice(i, 1)[0]);
      else if (act === 'down' && i < w.items.length - 1) w.items.splice(i + 1, 0, w.items.splice(i, 1)[0]);
      else if (act === 'rm') w.items.splice(i, 1);
      else if (act === 'delw') { if (!confirm('Delete the workout "' + w.name + '"? Your logged history stays.')) return; p.workouts.splice(p.workouts.indexOf(w), 1); }
      else return;
      S.save(); V.plan();
    };
  };

  // ---------- tracking ----------
  function perWeek(id) { var n = 0; st().plan.workouts.forEach(function (w) { if (w.items.some(function (it) { return it.ex === id; })) n += (w.days || []).length; }); return n || 2; }
  function chartSVG(ex, logs) {
    var weighted = ex.load === 'weight';
    var pts = logs.map(function (l) { return { x: E.toDay(l.date), y: weighted ? E.bestE1(l) : Math.max.apply(null, l.sets.map(function (s) { return +s.r || 0; })) }; });
    var fc = [];
    if (weighted && pts.length) {
      var f = E.forecast(pts[0].y, logs[0].date, perWeek(ex.id), Math.max(8, Math.ceil(E.daysBetween(logs[0].date, today()) / 7) + 8), ex, ctxFor(ex));
      fc = f.map(function (p) { return { x: E.toDay(p.date), y: p.e1 }; });
    }
    var all = pts.concat(fc); if (!all.length) return '';
    var x0 = Math.min.apply(null, all.map(function (p) { return p.x; })), x1 = Math.max.apply(null, all.map(function (p) { return p.x; })) || x0 + 1;
    var y0 = Math.min.apply(null, all.map(function (p) { return p.y; })) * 0.9, y1 = Math.max.apply(null, all.map(function (p) { return p.y; })) * 1.05 || 1;
    if (x1 === x0) x1 = x0 + 86400000; if (y1 === y0) y1 = y0 + 1;
    var W = 600, H = 240, P = 36;
    var sx = function (x) { return P + (x - x0) / (x1 - x0) * (W - P - 10); }, sy = function (y) { return H - P + 10 - (y - y0) / (y1 - y0) * (H - P - 10); };
    var line = function (a, cls) { return a.length > 1 ? '<polyline fill="none" ' + cls + ' points="' + a.map(function (p) { return sx(p.x).toFixed(1) + ',' + sy(p.y).toFixed(1); }).join(' ') + '"/>' : ''; };
    var ticks = ''; for (var k = 0; k <= 3; k++) { var yv = y0 + (y1 - y0) * k / 3; ticks += '<text x="4" y="' + (sy(yv) + 4).toFixed(1) + '" font-size="19" fill="#5f6b76">' + Math.round(yv) + '</text><line x1="' + P + '" x2="' + (W - 10) + '" y1="' + sy(yv).toFixed(1) + '" y2="' + sy(yv).toFixed(1) + '" stroke="#eef0f2"/>'; }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Progress chart">' + ticks +
      line(fc, 'stroke="#9fb7cf" stroke-width="2" stroke-dasharray="6 5"') + line(pts, 'stroke="#2f6fb0" stroke-width="3"') +
      pts.map(function (p) { return '<circle cx="' + sx(p.x).toFixed(1) + '" cy="' + sy(p.y).toFixed(1) + '" r="4.5" fill="#2f6fb0"/>'; }).join('') +
      '<text x="' + P + '" y="' + (H - 6) + '" font-size="19" fill="#5f6b76">' + esc(niceDate(E.isoDay(x0))) + '</text><text x="' + (W - 10) + '" y="' + (H - 6) + '" font-size="19" fill="#5f6b76" text-anchor="end">' + esc(niceDate(E.isoDay(x1))) + '</text></svg>' +
      '<p class="muted small">' + (weighted ? 'Solid line: your estimated one-rep strength from each session. Dashed line: a rough guide for steady gains at ' + perWeek(ex.id) + ' sessions a week. It is a guide, not a target; everyone gains at their own pace.' : 'Your best set each session.') + '</p>';
  }
  V.progress = function (id) {
    var logged = {}; st().logs.forEach(function (l) { logged[l.ex] = 1; });
    var items = Object.keys(logged).map(function (k) { return BY[k]; }).filter(function (e) { return e && e.kind === 'workout'; }).sort(byName);
    setList(items.length ? listItems(items, 'progress', id, { letters: false }) : '<div class="empty small">Log a workout to see it here.</div>');
    var main = $('#main'), ex = id && BY[id];
    if (!ex) {
      main.innerHTML = '<h1>Tracking</h1><p class="muted">What to do next time, for each exercise you have logged.</p>' + (items.length ? items.map(function (e) {
        var r = rec(e); return '<div class="card"><a href="#/progress/' + e.id + '"><b>' + esc(e.name) + '</b></a><div class="' + tipClass(r) + '">' + esc(r.msg) + '</div></div>'; }).join('') : '<div class="empty">Nothing logged yet. Start a workout from Today, or open any exercise and tap “Log it now”.</div>');
      return;
    }
    var logs = logsFor(id), r = rec(ex), last = logs[logs.length - 1];
    var ot = ex.load === 'weight' ? E.onTrack(logs, perWeek(id), today()) : null;
    main.innerHTML = '<h1>' + esc(ex.name) + '</h1>' +
      '<div class="card"><div class="stat"><small>Next time</small><span class="big">' + (r.weight != null && ex.load !== 'reps' && ex.load !== 'time' ? esc(fmtW(r.weight, ex)) : '') + '</span>' + (r.target ? ' × ' + r.target + (ex.load === 'time' ? ' s' : ' reps') : '') + (r.sets && r.mode !== 'test' ? ', ' + r.sets + ' sets' : '') + '</div>' +
      (last ? '<div class="stat"><small>Last time (' + esc(niceDate(last.date)) + ')</small>' + esc(last.sets.map(function (s) { return (ex.load === 'weight' ? E.fmt(s.w, '') + '×' : ex.load === 'band' ? bandName(s.w) + ' ×' : '') + s.r; }).join(', ')) + '</div>' : '') +
      '<div class="' + tipClass(r) + '">' + esc(r.msg) + '</div><div class="row"><a class="btn" href="#/log/' + id + '">Log it now</a>' + (ex.load === 'weight' ? '<a class="btn sec" href="#/log/' + id + '/test">Retake strength test</a>' : '') + '</div></div>' +
      (ot ? '<div class="tip ' + (ot.ratio >= 0.97 ? 'up' : '') + '">' + (ot.ratio >= 1.03 ? 'You are ahead of the rough guide. Nice work.' : ot.ratio >= 0.97 ? 'You are right on the rough guide.' : 'You are a little behind the rough guide. That is normal; sleep, food and stress all play a part. Keep logging.') + '</div>' : '') +
      chartSVG(ex, logs) +
      '<h2>History</h2>' + logs.slice().reverse().map(function (l) { return '<div class="row small" style="border-bottom:1px solid #eef0f2;padding:6px 0;justify-content:space-between"><span><b>' + esc(niceDate(l.date)) + '</b>' + (l.test ? ' (test)' : '') + ' · ' + esc(l.sets.map(function (s) { return (ex.load === 'weight' ? E.fmt(s.w, '') + '×' : ex.load === 'band' ? bandName(s.w) + ' ×' : '') + s.r; }).join(', ')) + '</span><button class="btn warn sm" data-del="' + l.id + '">Delete</button></div>'; }).join('');
    main.onclick = function (e) { var d = e.target.getAttribute && e.target.getAttribute('data-del'); if (!d) return; if (!confirm('Delete this entry?')) return; st().logs = st().logs.filter(function (l) { return l.id !== d; }); S.save(); if (window.Sync) Sync.push(); V.progress(id); };
  };

  // ---------- settings ----------
  V.settings = function () {
    setList(null);
    var s = st(), q = s.eq, p = s.profile, main = $('#main');
    var plates = (q.barbell && q.barbell.plates || []).map(function (x) { return x.w + 'x' + x.pairs; }).join(', ');
    main.innerHTML = '<h1>Settings</h1>' +
      '<h2>About you</h2><p class="muted small">Only used to suggest a light first test weight.</p><div class="grid2"><label class="field">Body weight<input id="sw" inputmode="decimal" value="' + esc(p.weight) + '"></label><label class="field">Height<input id="sh" value="' + esc(p.height) + '"></label><label class="field">Age<input id="sa" inputmode="numeric" value="' + esc(p.age) + '"></label><label class="field">Experience<select id="sx"><option value="new">New to lifting</option><option value="some">Some</option><option value="regular">Lift regularly</option></select></label></div>' +
      '<label class="field" style="max-width:160px">Units<select id="su"><option value="lb">lb</option><option value="kg">kg</option></select></label>' +
      '<h2>Your equipment</h2><p class="muted small">So the next weight is one you can actually pick up. Leave blank what you don\'t use.</p>' +
      '<label class="field">Dumbbells (comma list)<input id="ed" value="' + esc((q.dumbbells || []).join(', ')) + '" placeholder="5, 8, 10, 12, 15, 20, 25"></label>' +
      '<div class="grid2"><label class="field">Barbell bar weight<input id="ebb" inputmode="decimal" value="' + esc(q.barbell ? q.barbell.bar : '') + '" placeholder="45"></label><label class="field">Plates: weight x pairs<input id="ebp" value="' + esc(plates) + '" placeholder="2.5x1, 5x2, 10x1, 25x1"></label></div>' +
      '<div class="grid2"><label class="field">Machine: lightest<input id="emm" inputmode="decimal" value="' + esc(q.machine ? q.machine.min : '') + '" placeholder="10"></label><label class="field">Machine: step<input id="ems" inputmode="decimal" value="' + esc(q.machine ? q.machine.step : '') + '" placeholder="10"></label>' +
      '<label class="field">Cable: lightest<input id="ecm" inputmode="decimal" value="' + esc(q.cable ? q.cable.min : '') + '" placeholder="5"></label><label class="field">Cable: step<input id="ecs" inputmode="decimal" value="' + esc(q.cable ? q.cable.step : '') + '" placeholder="5"></label></div>' +
      '<label class="field">Single weight plates (comma list)<input id="ep" value="' + esc((q.plates || []).join(', ')) + '" placeholder="10, 25"></label>' +
      '<label class="field">Bands, lightest first (comma list)<input id="eb" value="' + esc((q.bands || []).join(', ')) + '" placeholder="Yellow, Red, Green, Blue"></label>' +
      '<h2>Screen</h2><label class="field" style="max-width:260px">Width of the left list<select id="lw"><option value="20">20% of the screen</option><option value="30">30%</option><option value="40">40%</option></select></label>' +
      '<button class="btn" id="saveS">Save settings</button>' +
      '<h2>Google Sheet copy</h2><div id="syncBox"></div>' +
      '<h2>Backup</h2><p class="muted small">Save a backup file, or load one to move to a new phone.</p><div class="row"><button class="btn sec" id="exp">Save backup file</button><label class="btn sec">Load backup file<input type="file" id="imp" accept=".json,application/json" hidden></label></div>' +
      '<h2>Safety</h2><p class="safety">Stop if it hurts, and check your form. If you have a health condition or an injury, check with your doctor before starting. This app is a general fitness tool and gives no medical advice. The weight suggestions come from simple, fixed rules, not from a coach or a doctor.</p>' +
      '<h2>Credits and licenses</h2><ul class="small">' +
      '<li>Strength exercise pictures and steps: Everkinetic open exercise data by Greg Priday and contributors (everkinetic.com), licensed CC BY-SA 4.0. Pictures were resized and reduced to 16 shades; names lightly cleaned up. Full license notes are in LICENSES.txt.</li>' +
      '<li>Front and back body map outlines: react-body-highlighter by GV79, MIT License (© 2020 GV79). Hip flexor, IT band and rotator cuff shapes were added for this app.</li>' +
      '<li>Stretch and beginner move drawings, their steps, the muscle descriptions, the 3D body and the weight math: made for this app.</li>' +
      (window.Body3D && Body3D.credit ? '<li>' + esc(Body3D.credit) + '</li>' : '') +
      '<li>Strength estimate: the Epley formula (a long-published public formula).</li></ul><p class="small"><a href="LICENSES.txt">Read the full license notes</a></p>' +
      '<h2>Start over</h2><button class="btn warn" id="wipe">Erase everything on this phone</button>';
    $('#sx').value = p.experience || 'some'; $('#su').value = units(); $('#lw').value = String(s.settings.listWidth || 20);
    function numOrNull(v) { var n = parseFloat(v); return n > 0 ? n : null; }
    $('#saveS').onclick = function () {
      Object.assign(p, { weight: $('#sw').value.trim(), height: $('#sh').value.trim(), age: $('#sa').value.trim(), experience: $('#sx').value });
      s.settings.units = $('#su').value; s.settings.listWidth = +$('#lw').value;
      q.dumbbells = nums($('#ed').value); q.plates = nums($('#ep').value);
      q.bands = $('#eb').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      var bar = numOrNull($('#ebb').value);
      q.barbell = bar ? { bar: bar, plates: $('#ebp').value.split(',').map(function (x) { var m = x.trim().match(/^([\d.]+)\s*[x×*]\s*(\d+)$/i) || x.trim().match(/^([\d.]+)$/); return m ? { w: parseFloat(m[1]), pairs: m[2] ? +m[2] : 1 } : null; }).filter(function (x) { return x && x.w > 0; }) } : null;
      var mm = numOrNull($('#emm').value), ms = numOrNull($('#ems').value), cm = numOrNull($('#ecm').value), cs = numOrNull($('#ecs').value);
      q.machine = mm || ms ? { min: mm || ms, step: ms || mm } : null;
      q.cable = cm || cs ? { min: cm || cs, step: cs || cm } : null;
      S.save(); setWidth(); toast('Settings saved.');
    };
    $('#exp').onclick = function () {
      var blob = new Blob([JSON.stringify(st(), null, 1)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'workouts-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    };
    $('#imp').onchange = function () {
      var f = this.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () {
        var o; try { o = JSON.parse(rd.result); } catch (e) { alert('That file is not a backup from this app.'); return; }
        if (!S.validate(o)) { alert('That file is not a backup from this app.'); return; }
        if (!confirm('Replace everything on this phone with this backup (' + o.logs.length + ' entries)?')) return;
        S.replace(o); toast('Backup loaded.'); route();
      }; rd.readAsText(f);
    };
    $('#wipe').onclick = function () { if (confirm('Erase all workouts, plans and settings on this phone? This cannot be undone unless you saved a backup.') && confirm('Are you sure?')) { S.reset(); route(); } };
    if (window.Sync) Sync.renderSettings($('#syncBox')); else $('#syncBox').innerHTML = '<p class="muted small">Not available.</p>';
  };

  // ---------- router ----------
  function go(h) { location.hash = '#/' + h; }
  function route() {
    cleanups.splice(0).forEach(function (f) { try { f(); } catch (e) {} });
    closeSheet(); $('#main').onclick = null; $('#main').oninput = null; $('#main').onchange = null;
    var parts = (location.hash.replace(/^#\/?/, '') || 'today').split('/').map(decodeURIComponent);
    var v = parts[0];
    var railKey = { group: 'body', area: 'quick', log: 'today', 'do': 'today' }[v] || v;
    if (!V[v]) { v = 'today'; railKey = 'today'; parts = ['today']; }
    renderRail(railKey);
    V[v](parts[1], parts[2]);
    $('#main').scrollTop = 0;
  }
  window.addEventListener('hashchange', route);
  setWidth();
  route();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {});
  window.App = { route: route, BY: BY };
})();
