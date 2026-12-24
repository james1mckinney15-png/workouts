// Dobby page in Misty's Health: chat with Dobby (the helper on the family PC), OK his plain-words plans, see her tasks, put changes live or undo.
// Traffic goes through link.js (sealed with wire.js). The key comes from Drew's install link (#/key/<key>) and stays on this phone.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CHAT = 'dobby-chat', HELLO = 'dobby-hello', chat = [], tasks = [], waiting = {}, root = null, toast = function () {};
  try { chat = JSON.parse(localStorage.getItem(CHAT) || '[]'); } catch (e) {}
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
    var open = tasks.filter(function (t) { return t.s !== 'undone' && t.s !== 'refused'; }).slice(-6);
    var h = '<h1>Dobby</h1>' +
      (open.length ? '<h2>Your requests</h2>' + open.map(function (t) {
        var b = t.s === 'ready' ? '<p class="small">' + esc(t.say) + '</p><button class="btn sm" data-live="' + t.id + '">Put live</button>'
          : t.s === 'live' ? '<button class="btn sm sec" data-undo="' + t.id + '">Undo</button>' : '';
        return '<div class="card' + (t.s === 'ready' ? ' needs' : '') + '"><b>' + esc(t.title) + '</b> <span class="muted small">' + esc(WORD[t.s] || t.s) + '</span>' + (b ? '<div style="margin-top:6px">' + b + '</div>' : '') + '</div>';
      }).join('') : '') +
      '<div id="dlog">' + chat.map(function (c, i) {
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
      var y = e.target.closest('[data-yes]'), f = e.target.closest('[data-fix]'), l = e.target.closest('[data-live]'), u = e.target.closest('[data-undo]');
      if (y) { var c = chat[+y.getAttribute('data-yes')]; y.disabled = true; send({ t: 'yes', concept: c.concept.id }).then(function (id) { c.done = 'Sent to Dobby.'; waiting[id] = Date.now(); save(); draw(); }); }
      if (f) { root.querySelector('#dsay').focus(); root.querySelector('#dsay').placeholder = 'Tell Dobby what to change'; }
      if (l) { l.disabled = true; send({ t: 'live', task: l.getAttribute('data-live') }).then(function (id) { waiting[id] = Date.now(); draw(); }); }
      if (u) { u.disabled = true; send({ t: 'undo', task: u.getAttribute('data-undo') }).then(function (id) { waiting[id] = Date.now(); draw(); }); }
    };
    var lg = root.querySelector('#dlog'); if (lg && lg.lastElementChild) lg.lastElementChild.scrollIntoView({ block: 'end' });
  }

  DobbyLink.on(function (m) {
    if (m.t === '_up' || m.t === '_down') return;
    if (m.re) delete waiting[m.re];
    if (m.t === 'reply' || m.t === 'err' || m.t === 'note') chat.push({ w: 'dob', x: m.text, concept: m.concept || null });
    if (m.t === 'tasks') tasks = m.list || [];
    save(); draw();
  });

  window.DobbyPage = {
    render: function (el, t) {
      root = el; toast = t || toast;
      if (justLinked) { justLinked = false; toast('Linked to Dobby.'); }
      if (DobbyLink.key() && !DobbyLink.ready()) DobbyLink.start().then(first);
      else first();
      draw();
    }
  };
  function first() {
    if (!DobbyLink.ready()) return;
    if (!localStorage.getItem(HELLO)) { localStorage.setItem(HELLO, '1'); send({ t: 'hello' }).then(function (id) { waiting[id] = Date.now(); draw(); }).catch(function () { localStorage.removeItem(HELLO); }); }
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
