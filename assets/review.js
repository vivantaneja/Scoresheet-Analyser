'use strict';

function normalizeRunningEventTeam(raw) {
  if (raw == null || raw === '') return '';
  if (typeof raw === 'number') {
    if (raw === 1) return 'A';
    if (raw === 2) return 'B';
  }
  const s = String(raw).trim().toUpperCase();
  if (s === 'A' || s === 'B') return s;
  if (s === '1' || s === 'L1' || s === 'LINE 1' || s === 'LINE1') return 'A';
  if (s === '2' || s === 'L2' || s === 'LINE 2' || s === 'LINE2') return 'B';
  if (s === 'LEFT') return 'A';
  if (s === 'RIGHT') return 'B';
  if (s === 'TEAM A' || s === 'TEAMA' || s === 'TEAM-A' || s === 'TEAM_A') return 'A';
  if (s === 'TEAM B' || s === 'TEAMB' || s === 'TEAM-B' || s === 'TEAM_B') return 'B';
  if (s === 'HOME' || s === 'H') return 'A';
  if (s === 'AWAY' || s === 'VISITOR' || s === 'VISITORS') return 'B';
  const n = parseInt(s, 10);
  if (n === 1) return 'A';
  if (n === 2) return 'B';
  return '';
}

/** Match roster kit "07" to running-score jersey "7" when aggregating player points. */
function jerseyStatKey(j) {
  const t = String(j != null ? j : '').trim();
  if (!t) return '';
  if (/^\d+$/.test(t)) return String(parseInt(t, 10));
  return t;
}

function rosterJerseySet(rosterKitNos) {
  const set = new Set();
  (rosterKitNos || []).forEach((k) => {
    const s = String(k).trim();
    if (!s) return;
    set.add(s);
    if (/^\d+$/.test(s)) set.add(String(parseInt(s, 10)));
  });
  return set;
}

/** Align with server normalizeRunningScoreEvent (numeric type, string "1"|"2"|"3"). */
function normalizeR1EventShotType(typeRaw) {
  if (typeof typeRaw === 'number' && typeRaw >= 1 && typeRaw <= 3) return String(Math.trunc(typeRaw));
  const s = String(typeRaw != null ? typeRaw : '').trim();
  if (s === '1' || s === '2' || s === '3') return s;
  const n = parseInt(s, 10);
  if (!Number.isNaN(n) && n >= 1 && n <= 3) return String(n);
  return '';
}

// Resolve jersey to a roster kit number for the team that scored. Only try misread (e.g. 1/7) if there is no player with that number on that team; then at most one single-digit substitution that matches a roster number.
function resolveJerseyToRoster(jersey, rosterKitNos) {
  const j = String(jersey).trim();
  if (!j) return j;
  const roster = rosterJerseySet(rosterKitNos);
  if (roster.has(j)) return jerseyStatKey(j) || j;
  const jNorm = jerseyStatKey(j);
  if (jNorm && roster.has(jNorm)) return jNorm;
  for (const k of roster) {
    if (/^\d+$/.test(String(k)) && jerseyStatKey(k) === jNorm) return jNorm;
  }
  // Only reinterpret when we cannot find a player with this number on the scoring team.
  const confusables = { '1': ['7'], '7': ['1'], '6': ['8', '0', '5'], '8': ['6', '3'], '0': ['6'], '3': ['8'], '4': ['9'], '9': ['4'], '5': ['6'] };
  const candidates = [];
  for (let i = 0; i < j.length; i++) {
    const alts = confusables[j[i]];
    if (alts) for (let a = 0; a < alts.length; a++) {
      const tryJ = j.slice(0, i) + alts[a] + j.slice(i + 1);
      if (roster.has(tryJ) || roster.has(jerseyStatKey(tryJ))) candidates.push(jerseyStatKey(tryJ) || tryJ);
    }
  }
  const uniq = [...new Set(candidates)];
  if (uniq.length === 1) return uniq[0];
  return jNorm || j;
}


const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
const trial = demo && params.get('photo') === '1';
const storageKey = trial ? 'scoresheetAnalyser:trial' : demo ? 'scoresheetAnalyser:ireland-v1' : 'scoresheetAnalyser:lastExtract';
let trialImage = '';
const teams = ['A', 'B'];
const tabs = [...document.querySelectorAll('.review-tabs button')];
const save = $('confirm-save');
const sync = $('save-to-server');
const defaultNote = $('review-note').textContent;
const csv = $('export');
const num = value => Number.isFinite(Number(value)) ? Math.max(0, Math.trunc(Number(value))) : 0;
const periods = [1, 2, 3, 4];
const fouls = [1, 2, 3, 4, 5];
const clean = value => String(value ?? '').trim();
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const teamName = t => clean(game[`team${t}Name`]) || `Team ${t}`;
const players = t => game[`team${t}Players`];
const finalScore = t => game['finalScoreTeam' + t];
const periodScores = t => game['periodScoresTeam' + t];
const overtime = t => num(game['r2ExtraPeriodPointsTeam' + t]);
const sum = items => items.reduce((s, v) => s + num(v), 0);
const quartersPlayed = p => periods.filter(n => clean(p['playerInQuarter' + n])).join(' ');
const foulCodes = p => fouls.map(n => clean(p['foul' + n])).filter(Boolean).join(' ');
const shotPoints = stats => num(stats.p1) + 2 * num(stats.p2) + 3 * num(stats.p3);
const checkMark = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>';
const warning = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20ZM12 9v5m0 3v.5"/></svg>';
let game;
let edits = 0;
let saved = 0;
let saving = false;
let browserOnly = false;
function setBrowserOnly(local) {
  browserOnly = local;
  sync.hidden = !local;
  $('review-note').textContent = local ? 'This draft stays in this browser until you save it to the server.' : defaultNote;
  save.querySelector('span').textContent = local ? 'Save in browser' : 'Save changes';
}
let cumulative = false;

function status(message, mode = '') {
  $('save-status').textContent = message;
  $('save-status').className = mode;
}

function dirty() {
  edits++;
  if (!saving) status('Unsaved changes', 'pending');
}

function showTab(tab) {
  for (const button of tabs) {
    const selected = button === tab;
    button.setAttribute('aria-selected', selected);
    button.tabIndex = selected ? 0 : -1;
    $(button.getAttribute('aria-controls')).hidden = !selected;
  }
  tab.focus();
}

tabs.forEach((tab, i) => {
  tab.onclick = () => showTab(tab);
  tab.onkeydown = e => {
    const index = {ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length,
      Home: 0, End: tabs.length - 1}[e.key];
    if (index != null) {
      e.preventDefault();
      showTab(tabs[index]);
    }
  };
});

function normalize(input) {
  const d = {...input};
  d.runningScoreEvents = Array.isArray(d.runningScoreEvents) ? d.runningScoreEvents : [];
  d.playerScoringOverrides = {...d.playerScoringOverrides};
  for (const t of teams) {
    d['team' + t + 'Players'] = Array.isArray(d['team' + t + 'Players']) ?
      d['team' + t + 'Players'].map(player => ({...player})) : [];
    d['periodScoresTeam' + t] = periods.map(n => num(input['periodScoresTeam' + t]?.[n - 1]));
    d['finalScoreTeam' + t] = num(input['finalScoreTeam' + t]);
    d.playerScoringOverrides[t] = Object.assign(Object.create(null), d.playerScoringOverrides[t]);
  }
  return d;
}

// Use one aggregation for player inputs, total checks and export. Keep unassigned
// events visible so a missing jersey in the roster doesn't lose those points.
function scoringRows(t) {
  const kits = players(t).map(p => clean(p.kitNo)).filter(Boolean);
  const events = new Map();
  for (const e of game.runningScoreEvents) {
    if (!e || num(e.point) < 1 || num(e.point) > 160 || normalizeRunningEventTeam(e.team) !== t) continue;
    const shot = normalizeR1EventShotType(e.type);
    if (!shot) continue;
    const key = resolveJerseyToRoster(clean(e.jersey) || '?', kits);
    if (!events.has(key)) events.set(key, {p1: 0, p2: 0, p3: 0});
    events.get(key)['p' + shot]++;
  }
  const overrides = game.playerScoringOverrides[t];
  const stats = (key, raw) => overrides[key] ?? overrides[raw] ?? events.get(key) ?? {};
  const rows = players(t).map((player, i) => {
    const jersey = clean(player.kitNo);
    const key = jerseyStatKey(jersey) || '_r' + i;
    return {key, jersey, name: clean(player.playerName), player, shots: stats(key, jersey)};
  });
  const listed = new Set(rows.map(r => r.key));
  for (const key of events.keys()) {
    if (!listed.has(key)) rows.push({key, jersey: key, name: 'Unlisted player', player: {}, shots: stats(key, key)});
  }
  return rows;
}

function scoreInput(id, label, value) {
  return `<input type="number" inputmode="numeric" min="0" required id="${id}" aria-label="${escapeText(label)}" value="${num(value)}">`;
}

function renderScores() {
  const rows = teams.map(t => {
    const suffix = t.toLowerCase();
    const cells = periodScores(t).map((value, i) => {
      const text = cumulative ? sum(periodScores(t).slice(0, i + 1)) :
        scoreInput(`r1-p${i + 1}-${suffix}`, `Team ${t} quarter ${i+1} points`, value);
      return `<td>${text}</td>`;
    });
    const final = cumulative ? finalScore(t) : scoreInput('r1-final-' + suffix, 'Team ' + t + ' final score', finalScore(t));
    return `<tr><th scope="row"><span data-label="${t}">${escapeText(teamName(t))}</span></th>${cells.join('')}<td>${final}</td></tr>`;
  });
  $('quarter-table').innerHTML =
    `<table aria-label="${cumulative ? 'Cumulative' : 'Quarter'} scores"><thead><tr><th>Team</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th><th>Final</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  $('quarter-table').oninput = event => {
    const input = event.target;
    const [, part, team] = input.id.split('-');
    const t = team.toUpperCase();
    if (part === 'final') game['finalScoreTeam' + t] = num(input.value);
    else periodScores(t)[Number(part.slice(1)) - 1] = num(input.value);
    refreshBoard();
    refreshChecks();
  };
}

function refreshBoard() {
  drawBoard($('matchboard'), game);
  document.querySelectorAll('[data-label]').forEach(el => {
    el.textContent = teamName(el.dataset.label);
    el.title = el.textContent;
  });
}

function refreshChecks() {
  const issues = [];
  const hasBox = teams.some(t => num(game['r3FinalScoreTeam' + t]) > 0);
  for (const t of teams) {
    const total = sum(scoringRows(t).map(r => shotPoints(r.shots)));
    const sumQ = sum(periodScores(t)) + overtime(t);
    const listed = players(t).map(p => jerseyStatKey(p.kitNo)).filter(Boolean);
    const final = finalScore(t);
    $('total-' + t).textContent = total;
    const name = teamName('A') === teamName('B') ? `${teamName(t)} (${t})` : teamName(t);
    if (new Set(listed).size !== listed.length) issues.push(`${name} has a duplicate jersey number.`);
    if (total !== final) issues.push(`Player points for ${name} total ${total}, but the final score is ${final}.`);
    if (sumQ !== final) issues.push(`Period scores for ${name} total ${sumQ}, but the final score is ${final}.`);
    if (hasBox && num(game['r3FinalScoreTeam' + t]) !== final) {
      issues.push(`The sheet shows ${num(game['r3FinalScoreTeam' + t])} for ${name} in the final box.`);
    }
  }
  const result = $('check-result');
  const overtimeNote = teams.some(t => overtime(t)) ? ` Includes overtime (${overtime('A')}–${overtime('B')}).` : '';
  result.classList.toggle('attention', !!issues.length);
  const message = issues.length ? issues.join('\n') : teams.some(t => finalScore(t))
      ? 'Period and player totals match the final score.' : 'Enter the quarter scores, final score and player points.';
  result.innerHTML = (issues.length ? warning : checkMark) + '<span>' + escapeText(message + overtimeNote) + '</span>';
  return issues;
}

function renderPoints() {
  $('player-tables').innerHTML = teams.map(t => {
    const rows = scoringRows(t).map(({key, jersey, name, shots}, i) => {
      const title = name || (jersey ? '#' + jersey : 'Player ' + (i + 1));
      const inputs = [1,2,3].map(n =>
        `<td>${scoreInput(`pt-${t}-${i}-${n}`, `Team ${t}, ${title}, ${n}-point shots made`, shots['p' + n])}</td>`).join('');
      return `<tr data-team="${t}" data-key="${escapeText(key)}"><td>${escapeText(jersey || '–')}</td>
        <th scope="row">${escapeText(title)}</th>${inputs}<td class="player-total">${shotPoints(shots)}</td></tr>`;
    });
    return `<div><h2><span data-label="${t}">${escapeText(teamName(t))}</span></h2>
      <table class="points-table" aria-label="Team ${t} player points">
        <thead><tr><th>#</th><th>Player</th><th>1PT</th><th>2PT</th><th>3PT</th><th>PTS</th></tr></thead>
        <tbody>${rows.join('') || '<tr><td colspan="6"><button class="edit-roster" type="button">Add players in Rosters</button></td></tr>'}</tbody>
        <tfoot><tr><th colspan="5">Total points</th><td id="total-${t}"></td></tr></tfoot>
      </table></div>`;
  }).join('');
  document.querySelectorAll('.edit-roster').forEach(button => button.onclick = () => showTab($('teams-tab')));
  $('player-tables').oninput = event => {
    const row = event.target.closest('tr');
    const [p1,p2,p3] = [...row.querySelectorAll('input')].map(field => num(field.value));
    const stats = {p1,p2,p3};
    game.playerScoringOverrides[row.dataset.team][row.dataset.key] = stats;
    row.querySelector('.player-total').textContent = shotPoints(stats);
    refreshChecks();
  };
  refreshChecks();
}


// Re-key only committed edits. While a user types #12, #1 can belong to
// someone else. Blank jerseys use the same row keys as the scoring table.
function changeJersey(t, index, input) {
  const list = players(t);
  const previous = clean(list[index].kitNo);
  const value = clean(input.value);
  const from = jerseyStatKey(previous) || '_r' + index;
  const to = jerseyStatKey(value) || '_r' + index;
  const taken = key => list.some((p, i) => i !== index && jerseyStatKey(p.kitNo) === key);
  const map = game.playerScoringOverrides[t];
  const shots = map[from] ?? map[previous];
  input.setCustomValidity('');
  if (from !== to && taken(to)) input.setCustomValidity('This player needs a different jersey number.');
  else if (value && /^_r\d+$/.test(value)) input.setCustomValidity('Enter a jersey number or leave it blank.');
  else if (from !== to && shots && (map[to] || map[value])) {
    input.setCustomValidity('This number already has edited shots. Check the unlisted player first.');
  }
  if (!input.reportValidity()) return;

  // If an extracted roster itself contained duplicates, leave the shared
  // points with the player who still wears the old jersey.
  if (!taken(from)) {
    if (shots) {
      delete map[from];
      delete map[previous];
      map[to] = shots;
    }
    if (from !== to) {
      for (const event of game.runningScoreEvents) {
        if (event && normalizeRunningEventTeam(event.team) === t && jerseyStatKey(event.jersey) === from) {
          event.jersey = to;
        }
      }
    }
  }
  list[index].kitNo = value;
  renderPoints();
}

function removePlayer(t, index) {
  const list = players(t);
  const [removed] = list.splice(index, 1);
  const jersey = jerseyStatKey(removed.kitNo);
  const map = game.playerScoringOverrides[t];
  if (jersey && !list.some(p => jerseyStatKey(p.kitNo) === jersey)) {
    for (const key of Object.keys(map)) {
      if (jerseyStatKey(key) === jersey) delete map[key];
    }
  }
  for (let n = index; n <= list.length; n++) {
    if (map['_r' + (n + 1)]) map['_r' + n] = map['_r' + (n + 1)];
    else delete map['_r' + n];
  }
  for (const event of game.runningScoreEvents) {
    if (!event || normalizeRunningEventTeam(event.team) !== t) continue;
    const row = /^_r(\d+)$/.exec(event.jersey);
    if (row && Number(row[1]) >= index) {
      event.jersey = Number(row[1]) === index ? '?' : '_r' + (Number(row[1]) - 1);
    }
  }
}

function renderRoster(t) {
  const list = players(t);
  const wrap = $('roster-' + t);
  const rows = list.map((p,i) => {
    const input = (key, label, value, placeholder) =>
      `<td><input type="text" data-field="${key}" aria-label="Team ${t} player ${i+1} ${label}" value="${escapeText(value)}" placeholder="${placeholder}"></td>`;
    return `<tr data-index="${i}">${input('kitNo','jersey',p.kitNo,'No.')}
      ${input('playerName','name',p.playerName,'Name')}${input('bipinNo','BIPIN',p.bipinNo,'PIN')}
      ${input('quarters','quarters',quartersPlayed(p),'1 2 4')}${input('fouls','fouls',foulCodes(p),'P P2')}
      <td><button type="button" class="remove-player" aria-label="Remove team ${t} player ${i+1}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></td></tr>`;
  });
  wrap.innerHTML = `<h2><span data-label="${t}">${escapeText(teamName(t))}</span> <small>${list.length}/12</small></h2>
    <div class="roster-scroll"><table aria-label="Team ${t} roster" class="roster-table">
      <thead><tr><th>#</th><th>Player</th><th>BIPIN</th><th>Quarters</th><th>Fouls</th><th></th></tr></thead>
      <tbody>${rows.join('')}</tbody></table></div>
    <button type="button" class="btn add-player" id="add-team-${t.toLowerCase()}-player" ${list.length >= 12 ? 'disabled' : ''}>Add player</button>`;
  wrap.onchange = event => {
    const input = event.target;
    if (input.dataset.field === 'kitNo') changeJersey(t, Number(input.closest('tr').dataset.index), input);
  };
  wrap.oninput = event => {
    const input = event.target;
    const field = input.dataset.field;
    const index = Number(input.closest('tr').dataset.index);
    const player = list[index];
    if (field === 'kitNo') {
      input.setCustomValidity('');
      return;
    }
    if (field === 'quarters') {
      const q = input.value.toUpperCase().replaceAll('Q','').split(/[\s,]+/);
      for (const n of periods) player['playerInQuarter' + n] = q.includes(String(n)) ? 'X' : '';
    } else if (field === 'fouls') {
      const f = input.value.trim().split(/[\s,]+/);
      for (const n of fouls) player['foul' + n] = f[n-1] || '';
    } else {
      player[field] = input.value;
    }
    if (field === 'playerName') renderPoints();
  };
  wrap.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    const adding = button.classList.contains('add-player');
    if (adding && list.length < 12) list.push({});
    else if (button.classList.contains('remove-player')) {
      const i = Number(button.closest('tr').dataset.index);
      if ((Object.values(list[i]).some(clean) || game.playerScoringOverrides[t]['_r'+i]) &&
          !confirm('Remove this player and their manual point edits? Scoring events remain on the sheet.')) return;
      removePlayer(t, i);
    } else return;
    renderRoster(t);
    renderPoints();
    dirty();
    if (adding) wrap.querySelector('tbody tr:last-child input').focus();
    else wrap.querySelector('.add-player').focus();
  };
}

function renderDetails() {
  function field(id, label, options = {}) {
    const {numeric = false,max,placeholder = ''} = options;
    return `<label>${label}<input type="${numeric ? 'number' : 'text'}" id="${id}" data-detail
      ${numeric ? 'inputmode="numeric" min="0"' : ''} ${max ? 'max="' + max + '"' : ''}
      value="${escapeText(numeric ? num(game[id]) : game[id])}" placeholder="${placeholder}"></label>`;
  }
  $('match-fields').innerHTML = [
    field('competitionName','Competition'), field('gameNumber','Game number'), field('place','Venue'),
    field('date','Date',{placeholder:'YYYY-MM-DD'}), field('time','Time',{placeholder:'HH:MM'}),
    field('referee1','Referee 1'), field('referee2','Referee 2'), field('umpire2Name','Umpire 2')
  ].join('');
  $('team-fields').innerHTML = teams.map(t => {
    const team = 'team' + t;
    return `<div><h2>Team ${t}</h2><div class="fields">
      ${field(team+'Name','Team name')}${field(team+'CoachName','Coach')}
      ${field(team+'AssistantCoachName','Assistant coach')}${field('r2ExtraPeriodPointsTeam'+t,'Overtime points',{numeric:true})}
      </div><h3>Time-outs</h3><div class="fields timeouts">
      ${field(team+'TimeoutsFirstHalf','First half',{numeric:true,max:2})}
      ${field(team+'TimeoutsSecondHalf','Second half',{numeric:true,max:3})}
      ${field(team+'TimeoutsExtraPeriods','Overtime',{numeric:true})}
      </div><h3>Team fouls</h3><div class="fields fouls">
      ${periods.map(q=>field(team+'FoulsPeriod'+q,'Q'+q,{numeric:true,max:4})).join('')}
      </div></div>`;
  }).join('');
  const box = teams.some(t => num(game['r3FinalScoreTeam' + t])) ?
    `Original final box shows ${num(game.r3FinalScoreTeamA)}–${num(game.r3FinalScoreTeamB)}.` :
    'No original final box available for comparison.';
  $('box-note').textContent = box + (game.r3WinningTeamName ? ' Recorded winner is ' + game.r3WinningTeamName + '.' : '');
  $('game').oninput = event => {
    const input = event.target;
    game[input.id] = input.type === 'number' ? num(input.value) : input.value;
    if (input.id.startsWith('r2') || /^team[AB]Name$/.test(input.id)) refreshChecks();
    refreshBoard();
  };
}

function start(input) {
  game = normalize(input);
  document.querySelector('.review-actions').hidden = false;
  renderScores();
  renderDetails();
  $('rosters').innerHTML = '<div id="roster-A"></div><div id="roster-B"></div>';
  teams.forEach(renderRoster);
  renderPoints();
  $('empty-review').hidden = true;
  $('editor').hidden = false;
  refreshBoard();
  save.disabled = csv.disabled = false;
  $('editor').oninput = event => {
    if (event.target.type !== 'radio') dirty();
  };
  document.querySelectorAll('[name="r1-quarter-view"]').forEach(input => input.onchange = () => {
    cumulative = input.value === 'cum';
    renderScores();
  });
}

function useStorage() {
  return demo ? sessionStorage : localStorage;
}

// The API returns a fully populated blank record for a new session.
function hasContent(value) {
  if (value && typeof value === 'object') return Object.values(value).some(hasContent);
  return typeof value === 'string' ? !!value.trim() : !!value;
}

function hasGame(data) {
  return data && Object.keys(data).some(key =>
    !['sheetVariant', 'pointsPerColumn', '__browserOnly'].includes(key) && hasContent(data[key]));
}

async function readServerGame() {
  const response = await fetch('/api/data', {credentials:'same-origin', cache:'no-store'});
  if (!response.ok) throw new Error('Load failed');
  const record = await response.json();
  if (!record || typeof record !== 'object' || Array.isArray(record) || record.error) throw new Error('Invalid game');
  return record;
}

async function load() {
  let cached;
  if (demo || params.get('from') !== 'api') {
    try {
      const record = JSON.parse(useStorage().getItem(storageKey));
      if (trial) {
        if (record?.game && /^data:image\/(jpeg|png|gif|webp);base64,/i.test(record.image)) {
          trialImage = record.image;
          cached = record.game;
        }
      } else if (record && (record.__browserOnly || hasGame(record))) cached = record;
    } catch {}
  }
  if (demo) {
    if (trial && !cached) {
      location.replace('/upload.html?demo=1');
      return;
    }
    document.querySelector('.review-top h1').textContent = trial ? 'Review your photo' : 'Review sample game';
    $('review-note').textContent = trial && document.documentElement.hasAttribute('data-offline') ?
      'Use the photo to enter scores by hand. Edits stay in this tab.' :
      trial ? 'Edits stay in this tab and won’t affect your saved game.' :
      'The scores match the photo. Team and player names are fictional.';
    $('sample-tools').hidden = false;
    const source = $('source-dialog');
    const image = $('source-sheet');
    $('view-sheet').onclick = () => {
      if (!image.hasAttribute('src')) image.src = trial ? trialImage : '/assets/demo-ireland.jpg';
      if (source.open) source.close();
      else if (matchMedia('(min-width:1280px)').matches) source.show();
      else source.showModal();
    };
    $('enlarge').onclick = () => {
      const big = image.classList.toggle('big');
      $('enlarge').setAttribute('aria-pressed',big);
      $('enlarge').textContent = big ? 'Fit photo' : 'Zoom in';
    };
    source.addEventListener('keydown', event => {
      if (event.key === 'Escape') source.close();
    });
    save.querySelector('span').textContent = 'Save sample';
    return start(cached || window.demoGame());
  }
  // Only an unsynced draft takes precedence over the current session's game.
  if (cached?.__browserOnly) {
    setBrowserOnly(true);
    delete cached.__browserOnly;
    return start(cached);
  }
  let record;
  try {
    record = await readServerGame();
  } catch (error) {
    if (!cached) throw error;
    setBrowserOnly(true);
    return start(cached);
  }
  if (hasGame(record) || params.get('from') === 'api') {
    // Refresh an existing cache without replacing a newer upload from another tab.
    if (cached) {
      try {
        if (localStorage.getItem(storageKey) === JSON.stringify(cached)) localStorage.setItem(storageKey, JSON.stringify(record));
      } catch {}
    }
    return start(record);
  }
  const empty = $('empty-review');
  empty.querySelector('h2').textContent = 'No game to review yet';
  empty.querySelector('p').textContent = 'Upload a sheet to see your game here, enter scores by hand or explore a sample.';
  empty.querySelector('div').hidden = false;
  $('manual').onclick = () => start(record);
  if (cached) {
    const restore = $('restore-browser');
    restore.hidden = false;
    restore.onclick = () => { setBrowserOnly(true); start(cached); };
  }
}

function valid() {
  const bad = $('editor').querySelector('input:invalid');
  if (!bad) return true;
  const panel = bad.closest('[role="tabpanel"]');
  if (panel) showTab($(panel.getAttribute('aria-labelledby')));
  bad.reportValidity();
  return false;
}

// Compare game content independently of property order. Never replace an existing
// game during draft recovery without checking what's on the server first.
function gameSignature(data) {
  const record = {sheetVariant:'ireland',pointsPerColumn:40,...normalize(data)};
  // An explicit zero in a player override can cancel points read from the sheet.
  // Ignore empty top-level defaults only, never the contents of an override.
  for (const key of Object.keys(record)) {
    if (key !== 'playerScoringOverrides' && !hasContent(record[key])) delete record[key];
  }
  return JSON.stringify(record, (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value
  );
}

async function saveGame(recover) {
  if (saving || !valid()) return;
  if (refreshChecks().length && !confirm('Some scores need attention. Save these values anyway?')) return;
  saving = save.disabled = sync.disabled = true;
  const snapshot = JSON.stringify(game);
  const version = edits;
  status(recover ? 'Checking server…' : 'Saving…');
  try {
    const attemptServer = !demo && (!browserOnly || recover);
    if (attemptServer) {
      try {
        let needsWrite = true;
        if (recover) {
          const current = await readServerGame();
          needsWrite = gameSignature(current) !== gameSignature(JSON.parse(snapshot));
          if (needsWrite && hasGame(current) &&
              !confirm('A different copy is saved on the server. Replace it with this browser’s game?')) {
            status(saved !== edits ? 'Unsaved changes' : 'Kept in browser', 'pending');
            return;
          }
        }
        if (needsWrite) {
          status('Saving…');
          const response = await fetch('/api/data', {
            method:'PUT', credentials:'same-origin', headers:{'Content-Type':'application/json'}, body:snapshot
          });
          if (!response.ok || !(await response.json()).ok) throw new Error('Save failed');
        }
        if (recover) setBrowserOnly(false);
      } catch {
        setBrowserOnly(true);
      }
    }
    try {
      const stored = trial ? JSON.stringify({game:JSON.parse(snapshot),image:trialImage}) :
        browserOnly ? JSON.stringify({...JSON.parse(snapshot),__browserOnly:true}) : snapshot;
      useStorage().setItem(storageKey, stored);
    } catch {
      if (demo || browserOnly) throw new Error('Browser storage unavailable');
      try { localStorage.removeItem(storageKey); } catch {}
      saved = version;
      status(edits !== saved ? 'Unsaved changes' : 'Saved on server only', 'pending');
      return;
    }
    saved = version;
    if (edits !== saved) status('Unsaved changes', 'pending');
    else if (browserOnly && attemptServer) status('Server save failed. Saved in browser.', 'pending');
    else status(demo ? 'Sample saved' : browserOnly ? 'Saved in browser' : recover ? 'Saved to server' : 'Saved', 'success');
  } catch {
    status(demo ? 'Tab storage unavailable. Export a CSV.' :
      'Save failed. Retry or export CSV.', 'error');
  } finally {
    saving = save.disabled = sync.disabled = false;
  }
}
save.onclick = () => saveGame(false);
sync.onclick = () => saveGame(true);

function csvCell(value) {
  let s = String(value ?? '');
  if (/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(s) || /^[\r\n\t]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g,'""') + '"';
}

csv.onclick = () => {
  if (!valid()) return;
  const rows = [['Competition','Game','Date','Time','Venue','Team','Q1','Q2','Q3','Q4','OT','Final','Jersey','Player','Quarters played','Fouls','1PT','2PT','3PT','Points']];
  for (const t of teams) {
    const results = scoringRows(t);
    const team = [game.competitionName, game.gameNumber, game.date, game.time, game.place,
      teamName(t), ...periodScores(t), overtime(t), finalScore(t)];
    if (!results.length) rows.push([...team,...Array(8).fill('')]);
    for (const {jersey,name,player,shots} of results) {
      rows.push([...team,jersey,name,quartersPlayed(player),foulCodes(player),num(shots.p1),num(shots.p2),num(shots.p3),shotPoints(shots)]);
    }
  }
  const contents = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF' + contents],{type:'text/csv;charset=utf-8'}));
  link.download = demo ? 'sample-game.csv' : 'game-stats.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),1000);
};

window.addEventListener('beforeunload', event => {
  if (saved === edits && !saving) return;
  event.preventDefault();
  event.returnValue = true;
});
load().catch(() => {
  $('editor').hidden = true;
  const empty = $('empty-review');
  empty.hidden = false;
  empty.querySelector('h2').textContent = 'Server storage is unavailable';
  empty.querySelector('p').textContent = 'Retry later to open a saved game, or start a new game in this browser only.';
  $('review-note').textContent = 'Your previous server copy will stay unchanged.';
  empty.querySelector('div').hidden = false;
  $('manual').textContent = 'Enter game in browser';
  $('manual').onclick = () => { setBrowserOnly(true); start({}); };
  save.disabled = csv.disabled = true;
});
