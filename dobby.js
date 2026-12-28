// Dobby page (home screen of Misty's app, named Dobby): chat with Dobby (the helper on the family PC), OK his plain-words plans, see her jobs and undo her own changes once live. Ordering and OKs outside her apps are Drew's, in his Dobby app.
// Traffic goes through link.js (sealed with wire.js). The key comes from Drew's install link (#/key/<key>) and stays on this phone.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Storage names start with mh- so they never mix with Drew's Dobby app, which shares this github.io origin (same localStorage).
  var CHAT = 'mh-dobby-chat', RECENT = 'mh-dobby-greet-recent', chat = [], tasks = [], tasksAt = 0, waiting = {}, root = null, toast = function () {};
  var openAt = 0, showOld = false, greet = '';
  try { chat = JSON.parse(localStorage.getItem(CHAT) || '[]'); } catch (e) {}
  // Old builds saved a welcome from the PC on every open; those are greetings, not her talks, so they are dropped.
  chat = chat.filter(function (c) { return !(c.w === 'dob' && /^Hello, Miss Misty! Dobby is so glad to meet you/.test(c.x || '')); });
  // An "... is live" note arrives while the old version runs and keeps that version (v). Once a newer version runs
  // (or the note has no v, so it came to an older build), it is old news: drop it. Ticket 2121.
  function oldLive(c) {
    if (!(c && c.w === 'dob' && /\bis (?:now )?live\b/i.test(c.x || ''))) return false;
    var n = function (v) { var x = /(\d+)$/.exec(v || ''); return x ? +x[1] : 0; };
    return !c.v || n(window.APP_VERSION) > n(c.v);
  }
  chat = chat.filter(function (c) { return !oldLive(c); });

  // One greeting per open, picked on this phone. The last 15 she saw are skipped.
  var GREET = [
    'Hello, Miss Misty! Dobby is right here and happy to see you.',
    'Miss Misty is back! Dobby has been waiting by the door.',
    'Good to see you, Miss Misty. What can Dobby do for you today?',
    'Dobby bows low. Welcome back, Miss Misty!',
    'Hello again, Miss Misty! Dobby has his sleeves rolled up and is ready.',
    'Miss Misty! Dobby hoped you would stop by.',
    'Welcome, Miss Misty. Dobby is all ears, both of them.',
    'Dobby is here, Miss Misty. Tell him anything you want in your app.',
    'Hello, Miss Misty! This app is yours, and Dobby can add anything you like to it, not just workouts.',
    'Miss Misty, if you ever wish your app did something more, just tell Dobby. Anything at all.',
    'Dobby can add a page, a list, a button, a reminder... whatever Miss Misty dreams up.',
    'Want a new thing in your app, Miss Misty? Say it in your own words and Dobby will make it.',
    'A recipe list, a water tracker, a page for your notes... Dobby can add it, Miss Misty. Just ask.',
    'Miss Misty need not stick to workouts. Dobby will build her anything she wants in here.',
    'Hello, Miss Misty! Dobby is polishing your app and would love a new job.',
    'Dobby has been tidying up while you were away, Miss Misty.',
    'There she is! Hello, Miss Misty.',
    'Miss Misty has come to see Dobby! Dobby is very pleased.',
    'Dobby is ready and eager, Miss Misty. What shall it be?',
    'A good day to you, Miss Misty. Dobby is at your service.',
    'Hello, Miss Misty! Dobby promises to listen carefully.',
    'Miss Misty, Dobby saved you a seat. What are we making?',
    'Welcome back! Dobby kept everything just the way you left it, Miss Misty.',
    'Dobby waves both hands. Hello, Miss Misty!',
    'Is something bothering you about your app, Miss Misty? Tell Dobby and he will fix it.',
    'If a page is too busy or a button is in the wrong spot, Miss Misty, Dobby can change it.',
    'Miss Misty can ask Dobby for big things or tiny things. Dobby likes both.',
    'Hello, Miss Misty! No job is too small for Dobby.',
    'Dobby is honored you came by, Miss Misty.',
    'Miss Misty! Dobby was just thinking about you.',
    'Hello, Miss Misty. Dobby is here whenever you need him.',
    'Ready when you are, Miss Misty. Dobby is not going anywhere.',
    'Dobby will write your idea back in plain words first, Miss Misty, so you can say yes or change it.',
    'Tell Dobby what you want, Miss Misty, and he will show you the plan before he builds a thing.',
    'Hello, Miss Misty! Dobby is happiest with something to build.',
    'Miss Misty, Dobby can make your app prettier, simpler, or do something new. You pick.',
    'Welcome, Miss Misty! Your app, your rules. Dobby just does the work.',
    'Dobby tips his tea towel to you, Miss Misty.',
    'Back again! Dobby is glad, Miss Misty.',
    'Hello, Miss Misty. Dobby has fresh ideas and fresh energy.',
    'Miss Misty, Dobby is listening. Say it however it comes out.',
    'A new color, a bigger button, a whole new page... Dobby can do it, Miss Misty.',
    'Dobby can add things for the kids or the house too, Miss Misty, right here in your app.',
    'Hello, Miss Misty! Dobby is warmed up and ready to help.',
    'Miss Misty is here, and Dobby could not be happier.',
    'Dobby has been practicing his building, Miss Misty. Give him something to make!',
    'Hello there, Miss Misty. What would make your day easier?',
    'Dobby is standing by, Miss Misty. Just say the word.',
    'Miss Misty, nothing is a silly ask to Dobby. Ask away.',
    'Good to have you back, Miss Misty! Dobby missed you.',
    'Hello, Miss Misty! Shall Dobby add something new today?',
    'Dobby is here, eager as ever, Miss Misty.',
    'Miss Misty, Dobby can track anything you want to keep an eye on. Just tell him what.',
    'Welcome back, Miss Misty. Dobby is ready to make your app a little more yours.',
    'Dobby is delighted, Miss Misty. What can he do?',
    'Hello, Miss Misty! Dobby is quick with small jobs and careful with big ones.',
    'Miss Misty, if you saw something in another app you liked, tell Dobby. He may make one for you.',
    'Dobby would be proud to build something for Miss Misty today.',
    'Hi, Miss Misty! Dobby is all yours.',
    'Miss Misty has arrived! Dobby straightens up and smiles.'
  ];
  function pickGreeting() {
    var seen = []; try { seen = JSON.parse(localStorage.getItem(RECENT) || '[]'); } catch (e) {}
    var pool = []; for (var i = 0; i < GREET.length; i++) if (seen.indexOf(i) < 0) pool.push(i);
    var n = pool[Math.floor(Math.random() * pool.length)];
    seen.push(n); seen = seen.slice(-15);
    try { localStorage.setItem(RECENT, JSON.stringify(seen)); } catch (e) {}
    return GREET[n];
  }
  try { tasks = JSON.parse(localStorage.getItem('mh-dobby-tasks') || '[]'); } catch (e) {}
  function save() { chat = chat.slice(-80); try { localStorage.setItem(CHAT, JSON.stringify(chat)); localStorage.setItem('mh-dobby-tasks', JSON.stringify(tasks)); } catch (e) {} }
  var WORD = { waiting: 'In line', held: 'Waiting for Drew', building: 'Dobby is building it', ready: 'Ready to look over', done: 'Done', live: 'Live', undone: 'Undone', stuck: 'Stuck, Drew is told', refused: 'Not this time' };
  function send(o) { return DobbyLink.send(o).catch(function () { toast('Not sent. Check your signal.'); throw new Error('x'); }); }

  // Chat screen = elf lab scene (elf-lab.js ElfChat): Dobby's reply is a bubble on the elf, her last message in a strip, prompt bar below.
  var ec = null, bubKey = '', WAIT_MS = 300000;
  function br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function app() { return document.getElementById('app'); }
  function onPage() { return root && document.body.contains(root) && app() && app().classList.contains('dobbymode'); }
  function busy() { var n = Date.now(), k; for (k in waiting) if (n - waiting[k] < WAIT_MS) return true; return false; }
  function openTasks() { return tasks.filter(function (t) { return t.s !== 'undone' && t.s !== 'refused'; }).slice(-6); }
  function pending() { var a = []; chat.forEach(function (c, i) { if (c.concept && !c.done) a.push(i); }); return a; }
  function conceptCard(c, i, act) {
    return '<div class="elc-card' + (act ? ' needs' : '') + '"><b>' + esc(c.concept.title) + '</b><div class="small">' + br(c.concept.plain) + '</div>' +
      (c.done ? '<div class="elc-note">' + esc(c.done) + '</div>' : act ? '<button data-yes="' + i + '">Yes, do it</button><button class="sec" data-fix="' + i + '">Change it</button>' : '') + '</div>';
  }
  // Her jobs (Undo on her own changes once live), then earlier talk. Ordering and OKs outside her apps are Drew's (his Dobby app).
  // An idea she has not OK'd yet keeps its Yes / Change buttons in the talk.
  var WORD = { waiting: 'in line', held: 'waits for Drew', building: 'Dobby is building it', ready: 'built, going live', done: 'done', stuck: 'stuck, Drew will look', live: 'live', undone: 'put back', refused: 'not done' };
  function jobsHtml() {
    var a = tasks.slice(-8).reverse(); if (!a.length) return '';
    return '<h3>Your jobs</h3>' + a.map(function (t) {
      return '<div class="elc-card"><b>' + esc(t.title) + '</b> <span class="small">' + esc(WORD[t.s] || t.s) + '</span>' + (t.say ? '<div class="small">' + esc(t.say) + '</div>' : '') +
        ((t.s === 'live' || t.s === 'done') && OPEN[t.to] ? '<button data-open="' + esc(t.to) + '">Open it</button>' : '') +
        (t.undo ? '<button class="sec" data-undo="' + esc(t.id) + '">Undo</button>' : '') + '</div>';
    }).join('');
  }
  // "Open it" on a finished job (ticket 1909 part 2): planner and budget jobs open their tab; app jobs reload the app so the new code shows.
  var OPEN = { planner: '#/meals', budget: '#/budget', health: 'reload', new: 'talk' };
  function openJob(to) {
    var w = OPEN[to];
    if (w === 'talk') return;   // its steps are in the talk below
    if (ec) ec.closeHistory();
    if (w === 'reload') { toast('Dobby is loading the newest app…'); var go = function () { location.reload(); };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).then(go, go); else go(); return; }
    location.hash = w;
  }

  // Guided ask (Drew, Dec 25): Add info or Fix something, then which project, then she types; Dobby spells it back (concept card) and her Yes makes the job box ticket.
  var PROJ = [['meals', 'Meals', 'the meal planner'], ['budget', 'Budget', 'the budget app'], ['health', 'Health', 'my health pages'], ['dobby', 'Dobby', 'my Dobby app'], ['new', 'New idea', 'a new idea of mine']];
  var guide = { step: 0, kind: '', proj: null };
  function myProj() { try { return JSON.parse(localStorage.getItem('mh-dobby-projects') || '[]'); } catch (e) { return []; } }
  function saveProj(a) { try { localStorage.setItem('mh-dobby-projects', JSON.stringify(a.slice(-8))); } catch (e) {} }
  function guideHtml() {
    if (guide.step === 0) return esc(greet) + '<div class="elc-guide"><button data-ga="add">Add info</button><button data-ga="fix">Fix something</button></div><div class="small">Or just type below.</div>';
    if (guide.step === 1) return esc(guide.kind === 'add' ? 'What should Dobby add to, Miss Misty?' : 'What should Dobby fix, Miss Misty?') + '<div class="elc-guide">' +
      PROJ.map(function (p) { return '<button data-p="' + p[0] + '">' + esc(p[1]) + '</button>'; }).join('') +
      myProj().map(function (n, i) { return '<span class="elc-mine"><button data-pm="' + i + '">' + esc(n) + '</button><button class="sec" data-px="' + i + '" aria-label="Stop showing ' + esc(n) + '">✕</button></span>'; }).join('') +
      '</div><button class="sec" data-ga="back">Back</button>';
    return esc('Tell Dobby what you want' + (guide.kind === 'add' ? ' added to ' : ' fixed in ') + guide.proj[1] + ', Miss Misty. Dobby will spell it back before anything is made.') + '<div class="elc-guide"><button class="sec" data-ga="back">Back</button></div>';
  }
  function guided(t) {   // her typed words with the choice in front, so the listener knows the project
    if (guide.step !== 2 || !guide.proj) return t;
    var p = guide.proj, pre = (guide.kind === 'add' ? 'Add info to ' : 'Fix something in ') + p[2] + ': ';
    if (p[0] === 'new') { var nm = t.split(/\s+/).slice(0, 3).join(' ').replace(/[^\w '&-]/g, '').slice(0, 24); var a = myProj(); if (nm && a.indexOf(nm) < 0) { a.push(nm); saveProj(a); } }
    guide = { step: 0, kind: '', proj: null }; if (ec) ec.textarea.placeholder = 'Tell Dobby what you want';
    return pre + t;
  }
  function historyHtml() {
    return jobsHtml() + '<h3>Talk</h3>' + (chat.length ? chat.map(function (c, i) {
      return '<div class="m ' + (c.w === 'me' ? 'me' : 'dob') + '">' + br(c.x) + '</div>' + (c.concept ? conceptCard(c, i, !c.done) : '');
    }).join('') : '<div class="empty">Nothing said yet.</div>');
  }
  function onSend(t0) {
    var t = guided(t0);
    send({ t: 'chat', text: t }).then(function (id) { chat.push({ w: 'me', x: t }); waiting[id] = Date.now(); save(); setTimeout(draw, WAIT_MS + 50); draw(); },
      function () { if (ec && !ec.textarea.value) ec.textarea.value = t; });
  }
  function onCards(e) {
    var g = e.target.closest('[data-ga]'), p = e.target.closest('[data-p]'), pm = e.target.closest('[data-pm]'), px = e.target.closest('[data-px]'), op = e.target.closest('[data-open]');
    if (op) { openJob(op.getAttribute('data-open')); return; }
    if (g) { var k = g.getAttribute('data-ga'); if (k === 'back') guide = { step: Math.max(0, guide.step - 1), kind: guide.step > 1 ? guide.kind : '', proj: null }; else guide = { step: 1, kind: k, proj: null }; bubKey = ''; update(); return; }
    if (p || pm) { guide.proj = p ? PROJ.filter(function (x) { return x[0] === p.getAttribute('data-p'); })[0] : (function (n) { return ['mine', n, 'my ' + n + ' project']; })(myProj()[+pm.getAttribute('data-pm')]); guide.step = 2; bubKey = ''; update();
      if (ec) { ec.textarea.placeholder = 'Tell Dobby about ' + guide.proj[1]; ec.textarea.focus(); } return; }
    if (px) { var a = myProj(); a.splice(+px.getAttribute('data-px'), 1); saveProj(a); bubKey = ''; update(); return; }
    var y = e.target.closest('[data-yes]'), f = e.target.closest('[data-fix]'), u = e.target.closest('[data-undo]');
    if (u) { u.disabled = true; send({ t: 'undo', task: u.getAttribute('data-undo') }).then(function () { toast('Dobby will put it back.'); }, function () { u.disabled = false; }); }
    if (y) { var c = chat[+y.getAttribute('data-yes')]; y.disabled = true; send({ t: 'yes', concept: c.concept.id }).then(function (id) { c.done = 'Sent to Dobby.'; waiting[id] = Date.now(); save(); draw(); }, function () { y.disabled = false; }); }
    if (f) { ec.closeHistory(); ec.textarea.placeholder = 'Tell Dobby what to change'; ec.textarea.focus(); }
  }
  function mountChat() {
    app().classList.add('elfon');
    bubKey = '';
    // Same castle scene as Drew's Dobby app (castle.js, art unchanged); falls back to the elf lab if it didn't load.
    ec = ElfChat.mount(root, { scene: window.CastleLab, placeholder: 'Tell Dobby what you want', enterSends: false, mode: 'idle', onSend: onSend, history: historyHtml });
    ec.root.addEventListener('click', onCards);
  }
  function update() {
    var ot = openTasks(), b = busy();
    var h = new Date().getHours();
    ec.setMode(b ? 'read' : ot.some(function (t) { return t.s === 'building'; }) ? 'build' : (h >= 23 || h < 5) ? 'sleep' : 'idle');
    ec.controls('');   // no requests button in her app
    var lastMe = ''; for (var j = chat.length - 1; j >= 0; j--) if (chat[j].w === 'me') { lastMe = chat[j].x; break; }
    ec.last(lastMe);
    var di = -1; for (var i = chat.length - 1; i >= openAt; i--) if (chat[i].w === 'dob') { di = i; break; }
    var key, html;
    if (b) { key = 'dots'; html = '<span class="elc-dots" aria-label="Dobby is thinking"><i></i><i></i><i></i></span>'; }
    else if (di >= 0) { var c = chat[di]; key = 'm' + di + ':' + (c.done || ''); html = br(c.x) + (c.concept ? conceptCard(c, di, true) : ''); }
    else { key = 'g' + guide.step + (guide.proj ? guide.proj[0] : ''); html = guideHtml(); }
    if (key !== bubKey) { var quiet = bubKey && bubKey.split(':')[0] === key.split(':')[0]; bubKey = key; ec.bubble(html, { quiet: quiet }); }
    ec.refreshHistory();
  }

  function draw() {
    if (!onPage()) return;
    if (DobbyLink.key()) {
      if (!ec || !ec.alive() || !root.contains(ec.root)) mountChat();
      update();
      return;
    }
    if (ec) { ec.destroy(); ec = null; }
    app().classList.remove('elfon');
    {
      root.innerHTML = '<h1>Dobby</h1><div class="card"><p>Dobby is not linked to this phone yet.</p>' +
        '<p>Copy the link Drew sent you, paste it here, and tap Link. You only do this once.</p>' +
        '<label class="field"><textarea id="dpaste" rows="3" placeholder="Paste the link Drew sent"></textarea></label>' +
        '<button class="btn" id="dlink">Link</button><p class="small" id="dmsg"></p></div>';
      root.querySelector('#dlink').onclick = function () {
        var k = findKey(root.querySelector('#dpaste').value);
        if (!k) { root.querySelector('#dmsg').textContent = 'That doesn\'t look like the whole link. Copy all of Drew\'s link and paste it again.'; return; }
        link(k).then(first); justLinked = false; toast('Linked to Dobby.'); draw();
      };
      return;
    }
  }

  DobbyLink.on(function (m) {
    if (m.t === '_up' || m.t === '_down') return;
    if (m.re) delete waiting[m.re];
    // This phone's key belongs to Drew's Dobby app (the listener says so): drop it and show the link box.
    if (m.t === 'wrongkey' && !DobbyLink.mine(m.re)) return;   // an old one replayed from the last 12 h (fresh install): not about this phone
    if (m.t === 'wrongkey') { try { if (localStorage.getItem('mh-dobby-moved') === '1') { localStorage.setItem('mh-dobby-nocarry', localStorage.getItem('mh-dobby-key') || ''); localStorage.removeItem(CHAT); } localStorage.removeItem('mh-dobby-key'); localStorage.removeItem('mh-dobby-since'); localStorage.removeItem('mh-dobby-moved'); } catch (e) {} location.reload(); return; }
    // First answer as Misty after the wk-mh-9 carry-over: bring her old chat along once.
    if (m.t === 'tasks' && localStorage.getItem('mh-dobby-moved') === '1') {
      try { if (!chat.length) chat = JSON.parse(localStorage.getItem('dobby-chat') || '[]').filter(function (c) { return c && c.x && !(c.w === 'dob' && /^Hello, Miss Misty! Dobby is so glad to meet you/.test(c.x)); }); localStorage.setItem('mh-dobby-moved', '2'); } catch (e) {}
    }
    if (m.t === 'reply' && /^Hello, Miss Misty! Dobby is so glad to meet you/.test(m.text || '')) { draw(); return; } // old welcome from the PC: the page greets her itself now
    if (m.t === 'reply' || m.t === 'err' || m.t === 'note') { var nc = { w: 'dob', x: m.text, concept: m.concept || null, v: window.APP_VERSION || '' }; chat.push(nc); }
    // Newest list wins: a fresh install replays 12 h, and an old list can finish unsealing after the new answer.
    if (m.t === 'tasks' && (m._at || 0) >= tasksAt) { tasks = m.list || []; tasksAt = m._at || 0; }
    save(); draw();
  });

  window.DobbyPage = {
    render: function (el, t) {
      root = el; toast = t || toast;
      openAt = chat.length; greet = pickGreeting();
      if (ec) { ec.destroy(); ec = null; }
      if (justLinked) { justLinked = false; toast('Linked to Dobby.'); }
      if (DobbyLink.key() && !DobbyLink.ready()) DobbyLink.start().then(first);
      else first();
      draw();
    }
  };
  function first() {
    if (!DobbyLink.ready()) return;
    send({ t: 'tasks' }).catch(function () {});
  }
  // Linking is forgiving: the key is taken from the address on any page (also when the # was turned into %23),
  // and the not-linked screen takes a pasted link (or text holding it). The key is then removed from the address.
  function findKey(text) {
    var s = String(text || '');
    for (var i = 0; i < 3; i++) { try { var d = decodeURIComponent(s); if (d === s) break; s = d; } catch (e) { break; } }
    var m = s.match(/key\/([A-Za-z0-9_-]{40,})/);
    if (m) return m[1];
    s = s.trim();
    return /^[A-Za-z0-9_-]{40,}$/.test(s) ? s : '';
  }
  var justLinked = false;
  function link(k) { if (k !== DobbyLink.key()) DobbyLink.setKey(k); justLinked = true; return DobbyLink.start(); }
  window.DobbyPage.findKey = findKey;
  var bootKey = findKey(location.href);
  if (bootKey) { link(bootKey); try { history.replaceState(null, '', location.pathname + '#/dobby'); } catch (e) { location.replace('#/dobby'); } }
  else if (DobbyLink.key()) DobbyLink.start();
})();
