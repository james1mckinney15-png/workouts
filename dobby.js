// Dobby page (home screen of Misty's app, named Dobby): chat with Dobby (the helper on the family PC), OK his plain-words plans, see her tasks, put changes live or undo.
// Traffic goes through link.js (sealed with wire.js). The key comes from Drew's install link (#/key/<key>) and stays on this phone.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CHAT = 'dobby-chat', RECENT = 'dobby-greet-recent', chat = [], tasks = [], waiting = {}, root = null, toast = function () {};
  var openAt = 0, showOld = false, greet = '';
  try { chat = JSON.parse(localStorage.getItem(CHAT) || '[]'); } catch (e) {}
  // Old builds saved a welcome from the PC on every open; those are greetings, not her talks, so they are dropped.
  chat = chat.filter(function (c) { return !(c.w === 'dob' && /^Hello, Miss Misty! Dobby is so glad to meet you/.test(c.x || '')); });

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
  try { tasks = JSON.parse(localStorage.getItem('dobby-tasks') || '[]'); } catch (e) {}
  function save() { chat = chat.slice(-80); try { localStorage.setItem(CHAT, JSON.stringify(chat)); localStorage.setItem('dobby-tasks', JSON.stringify(tasks)); } catch (e) {} }
  var WORD = { waiting: 'In line', held: 'Waiting for Drew', building: 'Dobby is building it', ready: 'Ready to look over', done: 'Done', live: 'Live', undone: 'Undone', stuck: 'Stuck, Drew is told', refused: 'Not this time' };
  function send(o) { return DobbyLink.send(o).catch(function () { toast('Not sent. Check your signal.'); throw new Error('x'); }); }

  function draw() {
    if (!root || !document.body.contains(root)) return;
    if (!DobbyLink.key()) {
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
    var earlier = chat.slice(0, openAt).filter(function (c) { return !(c.concept && !c.done); });
    var open = tasks.filter(function (t) { return t.s !== 'undone' && t.s !== 'refused'; }).slice(-6);
    var h = '<h1>Dobby</h1>' +
      '<div class="card" id="dhi" style="margin-right:15%">' + esc(greet) + '</div>' +
      (open.length ? '<h2>Your requests</h2>' + open.map(function (t) {
        var b = t.s === 'ready' ? '<p class="small">' + esc(t.say) + '</p><button class="btn sm" data-live="' + t.id + '">Put live</button>'
          : t.s === 'live' ? '<button class="btn sm sec" data-undo="' + t.id + '">Undo</button>' : '';
        return '<div class="card' + (t.s === 'ready' ? ' needs' : '') + '"><b>' + esc(t.title) + '</b> <span class="muted small">' + esc(WORD[t.s] || t.s) + '</span>' + (b ? '<div style="margin-top:6px">' + b + '</div>' : '') + '</div>';
      }).join('') : '') +
      (earlier.length ? '<p class="small"><a href="#/dobby" id="dold">' + (showOld ? 'Hide earlier messages' : 'See earlier messages (' + earlier.length + ')') + '</a></p>' : '') +
      '<div id="dlog">' + chat.map(function (c, i) {
        if (i < openAt && !(showOld || (c.concept && !c.done))) return '';
        var x = '<div class="card" style="' + (c.w === 'me' ? 'margin-left:15%;background:#e7eef6' : 'margin-right:15%') + '">' + esc(c.x).replace(/\n/g, '<br>') + '</div>';
        if (c.concept) x += '<div class="card needs" style="margin-right:15%"><b>' + esc(c.concept.title) + '</b><p class="small">' + esc(c.concept.plain).replace(/\n/g, '<br>') + '</p>' +
          (c.done ? '<p class="muted small">' + esc(c.done) + '</p>' : '<button class="btn sm" data-yes="' + i + '">Yes, do it</button> <button class="btn sm sec" data-fix="' + i + '">Change it</button>') + '</div>';
        return x;
      }).join('') + (Object.keys(waiting).length ? '<div class="card muted" style="margin-right:15%">Dobby is thinking…</div>' : '') + '</div>' +
      '<label class="field"><textarea id="dsay" rows="2" placeholder="Tell Dobby what you want"></textarea></label><button class="btn" id="dgo">Send</button>';
    root.innerHTML = h;
    var say = root.querySelector('#dsay');
    root.querySelector('#dgo').onclick = function () {
      var t = say.value.trim(); if (!t) return; say.value = '';
      send({ t: 'chat', text: t }).then(function (id) { chat.push({ w: 'me', x: t }); waiting[id] = Date.now(); save(); draw(); });
    };
    root.onclick = function (e) {
      if (e.target.closest('#dold')) { e.preventDefault(); showOld = !showOld; draw(); return; }
      var y = e.target.closest('[data-yes]'), f = e.target.closest('[data-fix]'), l = e.target.closest('[data-live]'), u = e.target.closest('[data-undo]');
      if (y) { var c = chat[+y.getAttribute('data-yes')]; y.disabled = true; send({ t: 'yes', concept: c.concept.id }).then(function (id) { c.done = 'Sent to Dobby.'; waiting[id] = Date.now(); save(); draw(); }); }
      if (f) { root.querySelector('#dsay').focus(); root.querySelector('#dsay').placeholder = 'Tell Dobby what to change'; }
      if (l) { l.disabled = true; send({ t: 'live', task: l.getAttribute('data-live') }).then(function (id) { waiting[id] = Date.now(); draw(); }); }
      if (u) { u.disabled = true; send({ t: 'undo', task: u.getAttribute('data-undo') }).then(function (id) { waiting[id] = Date.now(); draw(); }); }
    };
    var lg = root.querySelector('#dlog'); if (lg && lg.lastElementChild && chat.length > openAt) lg.lastElementChild.scrollIntoView({ block: 'end' });
  }

  DobbyLink.on(function (m) {
    if (m.t === '_up' || m.t === '_down') return;
    if (m.re) delete waiting[m.re];
    if (m.t === 'reply' && /^Hello, Miss Misty! Dobby is so glad to meet you/.test(m.text || '')) { draw(); return; } // old welcome from the PC: the page greets her itself now
    if (m.t === 'reply' || m.t === 'err' || m.t === 'note') chat.push({ w: 'dob', x: m.text, concept: m.concept || null });
    if (m.t === 'tasks') tasks = m.list || [];
    save(); draw();
  });

  window.DobbyPage = {
    render: function (el, t) {
      root = el; toast = t || toast;
      openAt = chat.length; showOld = false; greet = pickGreeting();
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
