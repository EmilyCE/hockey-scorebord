const COLORS = {
  rood: '#dc2626',
  zwart: '#111827',
  geel: '#facc15',
  blauw: '#2563eb',
  groen: '#16a34a',
  roze: '#ec4899'
};

const THEMES = {
  redlions: {
    bg: 'linear-gradient(145deg, #5f0f17 0%, #b91c1c 48%, #1f2937 100%)',
    panel: 'rgba(255,255,255,0.86)',
    text: '#111827',
    overlay: 'RED\nLIONS',
    logo: 'Red Lions.png'
  },
  ducks: {
    bg: 'linear-gradient(145deg, #14532d 0%, #16a34a 48%, #052e16 100%)',
    panel: 'rgba(255,255,255,0.86)',
    text: '#111827',
    overlay: 'WATERLOO\nDUCKS',
    logo: 'DUCK.jpg'
  },
  neutral: {
    bg: 'linear-gradient(145deg, #f8fafc 0%, #ffffff 48%, #e5e7eb 100%)',
    panel: 'rgba(255,255,255,0.92)',
    text: '#111827',
    overlay: 'HOCKEY\nBOARD',
    logo: ''
  }
};

const state = {
  theme: 'redlions',
  teamAName: 'Team A',
  teamBName: 'Team B',
  teamAColor: 'rood',
  teamBColor: 'zwart',
  teamAScore: 0,
  teamBScore: 0,
  teamAPC: 0,
  teamBPC: 0,
  teamABonus: 0,
  teamBBonus: 0,
  pcThreshold: 3,
  horn: true,
  mainDuration: 900,
  mainRemaining: 900,
  mainRunning: false,
  eventDuration: 30,
  eventRemaining: 30,
  eventRunning: false,
  eventLabel: 'Event aftelklok',
  cards: {
    A: { yellowCount: 0, greenCount: 0, yellowDuration: 300, greenDuration: 120, yellowRemaining: 0, greenRemaining: 0 },
    B: { yellowCount: 0, greenCount: 0, yellowDuration: 300, greenDuration: 120, yellowRemaining: 0, greenRemaining: 0 }
  }
};

let mainInterval = null;
let eventInterval = null;
let cardInterval = null;
let presenterWindow = null;

const el = (id) => document.getElementById(id);

function populateColorSelect(selectId, selectedValue) {
  const select = el(selectId);
  select.innerHTML = Object.keys(COLORS)
    .map(key => `<option value="${key}" ${key===selectedValue?'selected':''}>${key.charAt(0).toUpperCase()+key.slice(1)}</option>`)
    .join('');
}

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60).toString().padStart(2, '0');
  const s = (safe % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function saveState() {
  localStorage.setItem('offlineHockeyBoardStatePro', JSON.stringify(state));
}

function loadState() {
  const raw = localStorage.getItem('offlineHockeyBoardStatePro');
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    Object.assign(state, saved);
    state.cards = saved.cards || state.cards;
  } catch (e) {
    console.warn('Kon opgeslagen data niet laden.');
  }
}

function beep(duration = 220, frequency = 880, type = 'square', gainValue = 0.08) {
  if (!state.horn) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  const ctx = new AudioContextClass();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.value = gainValue;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  setTimeout(() => {
    osc.stop();
    ctx.close();
  }, duration);
}

function hornStart() { beep(180, 920, 'square', 0.08); }
function hornEnd() {
  beep(240, 680, 'sawtooth', 0.08);
  setTimeout(() => beep(260, 520, 'sawtooth', 0.08), 280);
}

function applyTheme() {
  const theme = THEMES[state.theme];
  document.documentElement.style.setProperty('--bg', theme.bg);
  document.documentElement.style.setProperty('--panel', theme.panel);
  document.documentElement.style.setProperty('--text', theme.text);
  el('brandOverlay').innerText = theme.overlay;
  const logo = el('bgLogo');
  if (theme.logo) {
    logo.src = theme.logo;
    logo.classList.remove('hidden');
  } else {
    logo.classList.add('hidden');
  }
}

function teamColorStyle(colorKey) {
  const base = COLORS[colorKey] || '#374151';
  return `linear-gradient(145deg, ${base}, color-mix(in srgb, ${base} 68%, black))`;
}

function updateLeader() {
  let txt = 'Gelijk';
  if (state.teamAScore > state.teamBScore) txt = `${state.teamAName} voor`;
  if (state.teamBScore > state.teamAScore) txt = `${state.teamBName} voor`;
  el('leaderText').textContent = txt;
  el('totalPoints').textContent = `${state.teamAScore} - ${state.teamBScore}`;
  el('pcRuleText').textContent = `${state.pcThreshold} PC = +1`;
}

function renderCards() {
  ['A','B'].forEach(team => {
    const c = state.cards[team];
    const prefix = `team${team}`;
    el(`${prefix}YellowCount`).textContent = c.yellowCount;
    el(`${prefix}GreenCount`).textContent = c.greenCount;
    el(`${prefix}YellowTimer`).textContent = formatTime(c.yellowRemaining);
    el(`${prefix}GreenTimer`).textContent = formatTime(c.greenRemaining);
    el(`${prefix}YellowDuration`).value = c.yellowDuration;
    el(`${prefix}GreenDuration`).value = c.greenDuration;
  });
  el('teamACardsTitle').textContent = `${state.teamAName} kaarten`;
  el('teamBCardsTitle').textContent = `${state.teamBName} kaarten`;
}

function render() {
  applyTheme();
  el('themeSelect').value = state.theme;
  el('teamAName').value = state.teamAName;
  el('teamBName').value = state.teamBName;
  el('teamANameDisplay').textContent = state.teamAName;
  el('teamBNameDisplay').textContent = state.teamBName;
  el('teamAScore').textContent = state.teamAScore;
  el('teamBScore').textContent = state.teamBScore;
  el('teamAPC').textContent = state.teamAPC;
  el('teamBPC').textContent = state.teamBPC;
  el('teamABonus').textContent = state.teamABonus;
  el('teamBBonus').textContent = state.teamBBonus;
  el('pcThreshold').value = String(state.pcThreshold);
  el('mainClock').textContent = formatTime(state.mainRemaining);
  el('eventClock').textContent = formatTime(state.eventRemaining);
  el('eventLabelDisplay').textContent = state.eventLabel || 'Event aftelklok';
  el('eventLabelInput').value = state.eventLabel || 'Event aftelklok';
  el('mainMinutes').value = Math.floor(state.mainDuration / 60);
  el('mainSeconds').value = state.mainDuration % 60;
  el('eventMinutes').value = Math.floor(state.eventDuration / 60);
  el('eventSeconds').value = state.eventDuration % 60;
  el('hornToggle').value = state.horn ? 'on' : 'off';
  el('teamACard').style.background = teamColorStyle(state.teamAColor);
  el('teamBCard').style.background = teamColorStyle(state.teamBColor);
  renderCards();
  updateLeader();
  renderPresenter();
  saveState();
}

function addPoints(team, points) {
  if (team === 'A') state.teamAScore += points;
  if (team === 'B') state.teamBScore += points;
  render();
}

function minusPoint(team) {
  if (team === 'A') state.teamAScore = Math.max(0, state.teamAScore - 1);
  if (team === 'B') state.teamBScore = Math.max(0, state.teamBScore - 1);
  render();
}

function addPC(team) {
  if (team === 'A') {
    state.teamAPC += 1;
    if (state.teamAPC >= state.pcThreshold) {
      state.teamAScore += 1;
      state.teamABonus += 1;
      state.teamAPC = 0;
      hornStart();
    }
  }
  if (team === 'B') {
    state.teamBPC += 1;
    if (state.teamBPC >= state.pcThreshold) {
      state.teamBScore += 1;
      state.teamBBonus += 1;
      state.teamBPC = 0;
      hornStart();
    }
  }
  render();
}

function resetPC(team) {
  if (team === 'A') state.teamAPC = 0;
  if (team === 'B') state.teamBPC = 0;
  render();
}

function setupMainFromInputs() {
  const minutes = Math.max(0, parseInt(el('mainMinutes').value || '0', 10));
  const seconds = Math.max(0, Math.min(59, parseInt(el('mainSeconds').value || '0', 10)));
  state.mainDuration = minutes * 60 + seconds;
  state.mainRemaining = state.mainDuration;
  render();
}

function setupEventFromInputs() {
  const minutes = Math.max(0, parseInt(el('eventMinutes').value || '0', 10));
  const seconds = Math.max(0, Math.min(59, parseInt(el('eventSeconds').value || '0', 10)));
  state.eventDuration = minutes * 60 + seconds;
  state.eventRemaining = state.eventDuration;
  render();
}

function startMainTimer() {
  if (state.mainRunning) return;
  if (state.mainRemaining <= 0) setupMainFromInputs();
  state.mainRunning = true;
  hornStart();
  mainInterval = setInterval(() => {
    state.mainRemaining -= 1;
    if (state.mainRemaining <= 0) {
      state.mainRemaining = 0;
      stopMainTimer();
      hornEnd();
    }
    render();
  }, 1000);
  render();
}

function stopMainTimer() {
  state.mainRunning = false;
  clearInterval(mainInterval);
  mainInterval = null;
  render();
}

function resetMainTimer() {
  stopMainTimer();
  setupMainFromInputs();
}

function startEventTimer() {
  if (state.eventRunning) return;
  if (state.eventRemaining <= 0) setupEventFromInputs();
  state.eventRunning = true;
  eventInterval = setInterval(() => {
    state.eventRemaining -= 1;
    if (state.eventRemaining <= 0) {
      state.eventRemaining = 0;
      stopEventTimer();
      hornEnd();
    }
    render();
  }, 1000);
  render();
}

function stopEventTimer() {
  state.eventRunning = false;
  clearInterval(eventInterval);
  eventInterval = null;
  render();
}

function resetEventTimer() {
  stopEventTimer();
  setupEventFromInputs();
}

function addCard(team, type) {
  const c = state.cards[team];
  if (type === 'yellow') {
    c.yellowCount += 1;
    c.yellowRemaining = Math.max(1, Number(c.yellowDuration || 300));
  } else {
    c.greenCount += 1;
    c.greenRemaining = Math.max(1, Number(c.greenDuration || 120));
  }
  hornStart();
  ensureCardTicker();
  render();
}

function resetCards(team) {
  state.cards[team].yellowRemaining = 0;
  state.cards[team].greenRemaining = 0;
  state.cards[team].yellowCount = 0;
  state.cards[team].greenCount = 0;
  render();
}

function ensureCardTicker() {
  if (cardInterval) return;
  cardInterval = setInterval(() => {
    const anyRunning = ['A','B'].some(team => state.cards[team].yellowRemaining > 0 || state.cards[team].greenRemaining > 0);
    if (!anyRunning) return;
    ['A','B'].forEach(team => {
      const c = state.cards[team];
      if (c.yellowRemaining > 0) c.yellowRemaining -= 1;
      if (c.greenRemaining > 0) c.greenRemaining -= 1;
    });
    render();
  }, 1000);
}

function resetScoresOnly() {
  state.teamAScore = 0;
  state.teamBScore = 0;
  state.teamAPC = 0;
  state.teamBPC = 0;
  state.teamABonus = 0;
  state.teamBBonus = 0;
  resetCards('A');
  resetCards('B');
  render();
}

function resetAll() {
  stopMainTimer();
  stopEventTimer();
  resetScoresOnly();
  state.mainRemaining = state.mainDuration;
  state.eventRemaining = state.eventDuration;
  render();
}

function swapTeams() {
  [state.teamAName, state.teamBName] = [state.teamBName, state.teamAName];
  [state.teamAColor, state.teamBColor] = [state.teamBColor, state.teamAColor];
  [state.teamAScore, state.teamBScore] = [state.teamBScore, state.teamAScore];
  [state.teamAPC, state.teamBPC] = [state.teamBPC, state.teamAPC];
  [state.teamABonus, state.teamBBonus] = [state.teamBBonus, state.teamABonus];
  [state.cards.A, state.cards.B] = [state.cards.B, state.cards.A];
  render();
}

function enableFullscreen() {
  const root = document.documentElement;
  if (root.requestFullscreen) root.requestFullscreen();
}

function presenterHtml() {
  const theme = THEMES[state.theme];
  return `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Scorebord Output</title>
<style>
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:#0f172a;color:white;}
.wrap{min-height:100vh;padding:24px;display:grid;grid-template-rows:auto auto 1fr;gap:24px;background:${theme.bg};position:relative;overflow:hidden;}
.main{font-size:min(18vw,180px);font-weight:900;line-height:1;text-align:center;font-variant-numeric:tabular-nums;}
.event{font-size:min(9vw,88px);font-weight:900;text-align:center;font-variant-numeric:tabular-nums;}
.teams{display:grid;grid-template-columns:1fr 1fr;gap:24px;}
.team{border-radius:30px;padding:24px;box-shadow:0 14px 40px rgba(0,0,0,.22);}
.name{text-align:center;font-size:min(4vw,46px);font-weight:900;}
.score{text-align:center;font-size:min(20vw,220px);font-weight:900;line-height:.9;font-variant-numeric:tabular-nums;}
.meta{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px;}
.box{background:rgba(255,255,255,.18);border-radius:22px;padding:18px;text-align:center;min-height:120px;display:flex;align-items:center;justify-content:center;}
.label{font-size:min(1.7vw,18px);text-transform:uppercase;letter-spacing:.06em;opacity:.9;font-weight:700;}
.value{font-size:min(7vw,72px);font-weight:900;line-height:1.05;font-variant-numeric:tabular-nums;}
.cards{display:flex;gap:18px;align-items:center;justify-content:center;font-size:min(4.5vw,48px);font-weight:900;min-height:60px;}
.hidden{display:none !important;}
</style>
</head>
<body>
<div class="wrap">
  <div class="main" id="pMain">${formatTime(state.mainRemaining)}</div>
  <div class="event" id="pEvent">${state.eventLabel || "Event aftelklok"}: ${formatTime(state.eventRemaining)}</div>
  <div class="teams">
    <div class="team" id="pTeamA" style="background:${teamColorStyle(state.teamAColor)}">
      <div class="name" id="pAName">${state.teamAName}</div>
      <div class="score" id="pAScore">${state.teamAScore}</div>
      <div class="meta">
        <div class="box"><div><div class="label">PC</div><div class="value" id="pAPC">${state.teamAPC}</div></div></div>
        <div class="box"><div class="cards" id="pACards"></div></div>
      </div>
    </div>
    <div class="team" id="pTeamB" style="background:${teamColorStyle(state.teamBColor)}">
      <div class="name" id="pBName">${state.teamBName}</div>
      <div class="score" id="pBScore">${state.teamBScore}</div>
      <div class="meta">
        <div class="box"><div><div class="label">PC</div><div class="value" id="pBPC">${state.teamBPC}</div></div></div>
        <div class="box"><div class="cards" id="pBCards"></div></div>
      </div>
    </div>
  </div>
</div>
</body>
</html>`;
}

function activeCardsHtml(team) {
  const cards = [];
  if (state.cards[team].greenRemaining > 0) cards.push(`🟩 ${formatTime(state.cards[team].greenRemaining)}`);
  if (state.cards[team].yellowRemaining > 0) cards.push(`🟨 ${formatTime(state.cards[team].yellowRemaining)}`);
  return cards.join(' ');
}

function openPresenter() {
  presenterWindow = window.open('', 'scoreboard_output_window', 'width=1400,height=900');
  if (!presenterWindow) return;
  presenterWindow.document.open();
  presenterWindow.document.write(presenterHtml());
  presenterWindow.document.close();
  renderPresenter();
}

function renderPresenter() {
  if (!presenterWindow || presenterWindow.closed) return;
  const doc = presenterWindow.document;
  const setText = (id, val) => { const node = doc.getElementById(id); if (node) node.textContent = val; };
  const setHTML = (id, val) => { const node = doc.getElementById(id); if (node) node.innerHTML = val; };
  const setStyle = (id, prop, val) => { const node = doc.getElementById(id); if (node) node.style[prop] = val; };

  setText('pMain', formatTime(state.mainRemaining));
  setText('pEvent', `${state.eventLabel || 'Event aftelklok'}: ${formatTime(state.eventRemaining)}`);
  setText('pAName', state.teamAName);
  setText('pBName', state.teamBName);
  setText('pAScore', state.teamAScore);
  setText('pBScore', state.teamBScore);
  setText('pAPC', state.teamAPC);
  setText('pBPC', state.teamBPC);

  const aCards = activeCardsHtml('A');
  const bCards = activeCardsHtml('B');
  setText('pACards', aCards);
  setText('pBCards', bCards);

  const aBox = doc.getElementById('pACards')?.closest('.box');
  const bBox = doc.getElementById('pBCards')?.closest('.box');
  if (aBox) aBox.classList.toggle('hidden', aCards === '');
  if (bBox) bBox.classList.toggle('hidden', bCards === '');

  setStyle('pTeamA', 'background', teamColorStyle(state.teamAColor));
  setStyle('pTeamB', 'background', teamColorStyle(state.teamBColor));

  const wrap = doc.querySelector('.wrap');
  const currentTheme = THEMES[state.theme];
  if (wrap) wrap.style.background = currentTheme.bg;

}

function bindEvents() {
  el('themeSelect').addEventListener('change', (e) => { state.theme = e.target.value; render(); });
  el('teamAName').addEventListener('input', (e) => { state.teamAName = e.target.value || 'Team A'; render(); });
  el('teamBName').addEventListener('input', (e) => { state.teamBName = e.target.value || 'Team B'; render(); });
  el('teamAColor').addEventListener('change', (e) => { state.teamAColor = e.target.value; render(); });
  el('teamBColor').addEventListener('change', (e) => { state.teamBColor = e.target.value; render(); });
  el('pcThreshold').addEventListener('change', (e) => { state.pcThreshold = Number(e.target.value); render(); });
  el('hornToggle').addEventListener('change', (e) => { state.horn = e.target.value === 'on'; render(); });

  el('mainMinutes').addEventListener('change', setupMainFromInputs);
  el('mainSeconds').addEventListener('change', setupMainFromInputs);
  el('eventMinutes').addEventListener('change', setupEventFromInputs);
  el('eventSeconds').addEventListener('change', setupEventFromInputs);
  el('eventLabelInput').addEventListener('input', (e) => { state.eventLabel = e.target.value || 'Event aftelklok'; render(); });

  el('mainStartBtn').addEventListener('click', startMainTimer);
  el('mainPauseBtn').addEventListener('click', stopMainTimer);
  el('mainResetBtn').addEventListener('click', resetMainTimer);
  el('eventStartBtn').addEventListener('click', startEventTimer);
  el('eventPauseBtn').addEventListener('click', stopEventTimer);
  el('eventResetBtn').addEventListener('click', resetEventTimer);

  el('resetScoresBtn').addEventListener('click', resetScoresOnly);
  el('resetAllBtn').addEventListener('click', resetAll);
  el('swapTeamsBtn').addEventListener('click', swapTeams);
  el('openPresenterBtn').addEventListener('click', openPresenter);
  el('fullscreenBtn').addEventListener('click', enableFullscreen);

  document.querySelectorAll('[data-team]').forEach(btn => {
    btn.addEventListener('click', () => addPoints(btn.dataset.team, Number(btn.dataset.points)));
  });
  document.querySelectorAll('[data-pc-team]').forEach(btn => {
    btn.addEventListener('click', () => addPC(btn.dataset.pcTeam));
  });
  document.querySelectorAll('[data-minus-team]').forEach(btn => {
    btn.addEventListener('click', () => minusPoint(btn.dataset.minusTeam));
  });
  document.querySelectorAll('[data-pc-reset-team]').forEach(btn => {
    btn.addEventListener('click', () => resetPC(btn.dataset.pcResetTeam));
  });

  el('teamAAddYellow').addEventListener('click', () => addCard('A','yellow'));
  el('teamAAddGreen').addEventListener('click', () => addCard('A','green'));
  el('teamBAddYellow').addEventListener('click', () => addCard('B','yellow'));
  el('teamBAddGreen').addEventListener('click', () => addCard('B','green'));
  el('teamAResetCards').addEventListener('click', () => resetCards('A'));
  el('teamBResetCards').addEventListener('click', () => resetCards('B'));

  el('teamAYellowDuration').addEventListener('change', e => { state.cards.A.yellowDuration = Number(e.target.value || 300); saveState(); });
  el('teamAGreenDuration').addEventListener('change', e => { state.cards.A.greenDuration = Number(e.target.value || 120); saveState(); });
  el('teamBYellowDuration').addEventListener('change', e => { state.cards.B.yellowDuration = Number(e.target.value || 300); saveState(); });
  el('teamBGreenDuration').addEventListener('change', e => { state.cards.B.greenDuration = Number(e.target.value || 120); saveState(); });
}

populateColorSelect('teamAColor', state.teamAColor);
populateColorSelect('teamBColor', state.teamBColor);
loadState();
populateColorSelect('teamAColor', state.teamAColor);
populateColorSelect('teamBColor', state.teamBColor);
bindEvents();
ensureCardTicker();
render();
