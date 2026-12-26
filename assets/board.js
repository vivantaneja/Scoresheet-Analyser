'use strict';
// The image is the unmodified Basketball Ireland sheet from the first demo.
// Keep its quarter scores and running totals. Use fictional Dublin teams and
// player names for the editable example, and omit personal licence numbers.
window.demoGame = function demoGame() {
  const teamAName = 'Poolbeg Pilots', teamBName = 'Smithfield Swifts';
  const game = {
    sheetVariant:'ireland', competitionName:'Dublin Invitational',
    date:'2025-04-12', place:'Dublin',
    teamAName, teamBName, r3WinningTeamName:teamAName,
    periodScoresTeamA:[2,10,5,2], periodScoresTeamB:[8,1,3,3],
    finalScoreTeamA:19, finalScoreTeamB:15,
    r3FinalScoreTeamA:19, r3FinalScoreTeamB:15,
    r2PeriodScoresTeamA:[2,10,5,2], r2PeriodScoresTeamB:[8,1,3,3],
    teamATimeoutsFirstHalf:0, teamATimeoutsSecondHalf:0,
    teamBTimeoutsFirstHalf:1, teamBTimeoutsSecondHalf:1,
    teamAFoulsPeriod1:2, teamAFoulsPeriod2:2, teamAFoulsPeriod3:4, teamAFoulsPeriod4:3,
    teamBFoulsPeriod1:0, teamBFoulsPeriod2:1, teamBFoulsPeriod3:1, teamBFoulsPeriod4:1,
    playerScoringOverrides:{A:{},B:{}}, runningScoreEvents:[], pointsPerColumn:40
  };
  const rosters = {
    A:[
      [19,'Cian Doyle'], [16,'Nora Fitz','P1'], [12,'Rory Quinn','P1'],
      [14,'Eoin Daly','P1'], [5,'Orla Lawlor'], [10,'Jamie Byrne'],
      [11,'Shay Mahon','P1'], [9,'Finn Kelly'], [13,'Luca Grant','P2 P2 P1 P2'],
      [8,'Leah Osei','P1 P2 P1'], [18,'Sam Reid'], [17,'Ava Carroll']
    ],
    B:[
      [14,'Alex Flynn'], [10,'Niall Duffy','P1 P1'], [12,'Rosa Keane'],
      [17,'Dara O’Neill'], [15,'Oisín White'], [13,'Ella Dunne'],
      [6,'Tara Ryan','P1'], [1,'Ben Nolan'], [11,'Maya Walsh']
    ]
  };
  // Each pair is the running total and the jersey number. The jersey for
  // the Pilots' tenth point looks like 19 and can be corrected in review.
  const scores = {
    A:[[2,19],[4,16],[6,19],[8,19],[10,19],[12,16],[14,12],[17,5],[19,12]],
    B:[[2,1],[4,17],[6,17],[8,12],[9,1],[11,17],[12,1],[13,17],[15,6]]
  };
  for (const team of ['A','B']) {
    const shots = game.playerScoringOverrides[team];
    game['team'+team+'Players'] = rosters[team].map(([kit,playerName,codes='']) => {
      shots[kit] = {p1:0,p2:0,p3:0};
      const player = {kitNo:String(kit),playerName,bipinNo:''};
      const fouls = codes.split(' ');
      for (let i=1;i<=5;i++) player['foul'+i] = fouls[i-1] || '';
      return player;
    });
    let previous = 0;
    for (const [total,kit] of scores[team]) {
      shots[kit]['p'+(total-previous)]++;
      previous = total;
    }
  }
  return game;
};

window.drawBoard = function drawBoard(element, game) {
  if (!element.querySelector('.board-grid')) {
    element.innerHTML = `
      <div class="board-grid">
        <span class="board-name" data-name="A"></span>
        <div class="board-result">
          <small>Final</small>
          <span data-score="A"></span><span class="board-sep">–</span><span data-score="B"></span>
        </div>
        <span class="board-name" data-name="B"></span>
      </div>`;
  }
  for (const id of ['A','B']) {
    const name = String(game['team' + id + 'Name'] || '').trim() || 'Team ' + id;
    const label = element.querySelector('[data-name=' + id + ']');
    label.textContent = name;
    label.title = name;
    const score = element.querySelector('[data-score=' + id + ']');
    score.textContent = game['finalScoreTeam' + id] ?? 0;
    score.classList.toggle('triple', score.textContent.length >= 3);
    score.classList.toggle('long', score.textContent.length > 3);
  }
};
