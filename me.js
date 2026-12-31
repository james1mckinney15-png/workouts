// Who this app belongs to: the only code file that differs between the two Dobby apps (drew-scripts/tools/sync-dobby-apps.mjs copies the rest).
// Loaded first. Storage names differ because both apps share this github.io origin.
window.ME = {
  who: 'misty',
  call: 'Miss Misty',
  carry: true,   // link.js / dobby.js: bring the key and talk over from the first builds once
  jobs: false,
  jobsPage: true,   // the Jobs screen for her own jobs; Drew's Dobby answers it through the hand-off
  K: { key: 'mh-dobby-key', since: 'mh-dobby-since', seen: 'mh-dobby-seen', chat: 'mh-dobby-chat', tasks: 'mh-dobby-tasks', recent: 'mh-dobby-greet-recent', projects: 'mh-dobby-projects', jobs: 'mh-dobby-jobs', tell: 'mh-dobby-tell' },
  // guided ask: [key, button, words sent]
  proj: [['meals', 'Meals', 'the meal planner'], ['budget', 'Budget', 'the budget app'], ['health', 'Health', 'my health pages'], ['dobby', 'Dobby', 'my Dobby app'], ['new', 'New idea', 'a new idea of mine']],
  drop: /^Hello, Miss Misty! Dobby is so glad to meet you/,   // old welcome from the PC: the page greets her itself now
  linkText: 'Copy the link Drew sent you, paste it here, and tap Link. You only do this once.',
  linkBox: 'Paste the link Drew sent',
  linkBad: 'That doesn\'t look like the whole link. Copy all of Drew\'s link and paste it again.',
  askAgain: 'That setup link is not complete. Ask Drew to send it again.',
  tabMiss: 'Dobby needs the meal planner link on this phone first. Open the setup link Drew sent once, or paste it here.',
  greet: [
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
  ]
};

// One-off reminder (Drew 2026-12-27): stays at the bottom of the app, on every page, until Done is tapped.
// It lives here because me.js is Misty's only; Done is remembered under a name no update clears.
(function () {
  var KEY = 'mh-remind-kccu';
  if (/[?&]owner=drew(?:&|#|$)/.test(location.search)) return;
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}
  var css = document.createElement('style');
  css.textContent =
    '#mhRemind{position:fixed;left:0;right:0;bottom:0;z-index:24;box-sizing:border-box;display:flex;gap:12px;align-items:center;' +
    'padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px));background:#1b1e2b;color:#e9ebf2;border-top:3px solid #d4a53c;font:15px/1.4 system-ui,sans-serif}' +
    '#mhRemind p{margin:0;flex:1;min-width:0}#mhRemind b{display:block;color:#d4a53c}' +
    '#mhRemind button{flex:0 0 auto;min-width:72px;min-height:48px;border:0;border-radius:12px;background:#d4a53c;color:#1a1405;font:650 16px system-ui,sans-serif}' +
    '#app,#app.dobbymode.elfon{height:calc(var(--vvh,100dvh) / var(--z,1) - var(--mhr,0px))}' +
    '#elfBtn{bottom:calc(16px + var(--safe-b) + var(--mhr,0px))}body:has(.timer) #elfBtn{bottom:calc(76px + var(--safe-b) + var(--mhr,0px))}' +
    '.timer{bottom:calc(12px + var(--safe-b) + var(--mhr,0px))}.toast{bottom:calc(20px + var(--safe-b) + var(--mhr,0px))}' +
    '.tabframe{min-height:calc(100dvh / var(--z,1) - 70px - var(--mhr,0px))}' +
    'body.typing{--mhr:0px}body.typing #mhRemind{display:none}';
  document.head.appendChild(css);
  var box = document.createElement('div'); box.id = 'mhRemind'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Reminder');
  box.innerHTML = '<p><b>Dobby reminds Miss Misty</b>Go into Kimberly Clark and set the weekly $125 loan payments back up.</p><button type="button">Done</button>';
  document.body.appendChild(box);
  var size = function () { if (box.offsetHeight) document.documentElement.style.setProperty('--mhr', box.offsetHeight + 'px'); };
  var watch = window.ResizeObserver ? new ResizeObserver(size) : null;
  if (watch) watch.observe(box);
  size();
  box.querySelector('button').addEventListener('click', function () {
    try { localStorage.setItem(KEY, new Date().toISOString()); } catch (e) {}
    if (watch) watch.disconnect();
    box.remove(); css.remove(); document.documentElement.style.removeProperty('--mhr');
    window.dispatchEvent(new Event('resize'));
  });
})();

// Misty's paper journal comes into her log once (ticket 1043), silently. It waits sealed on the Dobby relay and opens only with this phone's pairing key.
// Her log as it was is kept under workout-app-v1-before-journal; every journal entry's id starts "jr-", so it can all be undone.
(function () {
  var DONE = 'mh-journal-v2', BACK = 'workout-app-v1-before-journal', KEY = 'workout-app-v1';
  if (/[?&]owner=drew(?:&|#|$)/.test(location.search)) return;
  window.addEventListener('load', async function () {
    try {
      var k = localStorage.getItem(window.ME.K.key);
      if (localStorage.getItem(DONE) || !k || !window.DobbyWire || !window.Store) return;
      var w = await DobbyWire.open(k), relay = 'https://script.google.com/macros/s/AKfycbzFafMYpkfeOdRrn2qVI7JB-MuIhx5HUsZ4pAWP3w1j4PA0BQB4un7rxCTuNAW78WCm/exec';
      var res = await fetch(relay + '?drop=journal&key=' + w.relayKey, { cache: 'no-store' });   // the Dobby relay (link.js) holds it
      if (!res.ok) return;
      var m = await DobbyWire.unseal(w, (await res.json()).body || '', 3650 * 864e5);
      if (!m || !Array.isArray(m.logs) || localStorage.getItem(DONE)) return;
      if (localStorage.getItem(BACK) === null) localStorage.setItem(BACK, localStorage.getItem(KEY) || '');   // no room: throws, nothing is touched
      var s = Store.get(), have = {};
      s.logs.forEach(function (l) { have[l.id] = 1; });
      s.logs = s.logs.concat(m.logs.filter(function (l) { return !have[l.id]; }));
      Store.save();
      if ((JSON.parse(localStorage.getItem(KEY) || '{}').logs || []).length !== s.logs.length) return;   // not saved: tried again next open
      localStorage.setItem(DONE, new Date().toISOString());
      if (window.Sync) Sync.push();
      if (/^#\/(hlog|progress)/.test(location.hash)) window.dispatchEvent(new HashChangeEvent('hashchange'));
    } catch (e) {}
  });
})();
