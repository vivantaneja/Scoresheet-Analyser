'use strict';
// Manual transcript of the handwritten FIBA Oceania scan. Review edits stay in this tab.
window.demoGame = function demoGame() {
  const game = {
    sheetVariant:'fiba', competitionName:'U19-D1', gameNumber:'73',
    date:'18 April', time:'19:00', place:'Castlefield Hall',
    referee1:'Daisy Cooper', referee2:'Connor Rhodes', umpire2Name:'Evie Carr',
    assistantScorekeeperName:'Isaac Holland',
    teamAName:'River City Raptors', teamBName:'Shadow Creek Ballers',
    teamACoachName:'Jack Sullivan', teamAAssistantCoachName:'Lily Ward',
    teamBCoachName:'Sophie Chapman', teamBAssistantCoachName:'Nathan Ellis',
    periodScoresTeamA:[10,11,16,24], periodScoresTeamB:[8,11,12,14],
    finalScoreTeamA:61, finalScoreTeamB:45, r3WinningTeamName:'River City Raptors',
    r3FinalScoreTeamA:61, r3FinalScoreTeamB:45,
    r2PeriodScoresTeamA:[10,11,16,24], r2PeriodScoresTeamB:[8,11,12,14],
    teamATimeoutsFirstHalf:2, teamATimeoutsSecondHalf:1,
    teamBTimeoutsFirstHalf:1, teamBTimeoutsSecondHalf:1,
    teamAFoulsPeriod1:2, teamAFoulsPeriod2:4, teamAFoulsPeriod3:1, teamAFoulsPeriod4:4,
    teamBFoulsPeriod1:2, teamBFoulsPeriod2:3, teamBFoulsPeriod3:4, teamBFoulsPeriod4:4,
    playerScoringOverrides:{A:{},B:{}}, runningScoreEvents:[], pointsPerColumn:40
  };
  // The photo has one "Player in" column. It doesn't give quarters played.
  const rosters = {
    A:[
      [4,'Liam Carter','15','P P2 P'], [5,'Emily Dawson','09','P'],
      [6,'Noah Bennett','07','P P1'], [7,'Olivia Hayes','27','P2'],
      [8,'Ethan Walker','19',''], [9,'Charlotte Brooks','10','P P'],
      [10,'Mason Turner','12','P P P'], [11,'Amelia Foster','01','P P2'],
      [12,'Lucas Reed','04',''], [13,'Harper Collins','13','P2'],
      [14,'Henry Prince','21','P2'], [15,'Abigail Morris','23','P']
    ],
    B:[
      [4,'Alexander Hughes','37','P2 P'], [5,'Grace Powell','39',''],
      [6,'Daniel Fisher','34','P2'], [7,'Chloe Simmons','32','P P P'],
      [8,'Samuel Perry','36','P2'], [9,'Ella Richardson','38','P P P'],
      [10,'Benjamin Cox','31','T P'], [11,'Scarlett Howard','33','P2'],
      [12,'Matthew Barnes','35',''], [13,'Caleb Murphy','30','P1 P P P'],
      [14,'Hannah Griffin','47','P P P'], [15,'Owen Wallace','49','P2 P']
    ]
  };
  // Each team has its own column. The increase since its previous entry
  // gives the shot value, without guessing the order between teams.
  const scores = {
    A:[
      [2,6],[3,6],[6,8],[7,4],[8,4],[10,7],
      [13,15],[16,15],[18,8],[19,8],[21,11],
      [24,4],[25,4],[27,7],[29,15],[31,13],[33,6],[34,6],[35,4],[37,7],
      [39,10],[41,10],[44,14],[46,14],[48,13],[49,8],[50,8],[52,11],[55,8],[57,6],[58,6],[61,9]
    ],
    B:[
      [1,9],[3,7],[6,11],[8,13],
      [10,7],[12,7],[14,4],[16,5],[18,6],[19,6],
      [20,15],[21,15],[24,11],[26,11],[28,7],[31,8],
      [33,13],[35,13],[37,6],[40,9],[41,11],[43,10],[45,13]
    ]
  };
  for (const team of ['A','B']) {
    const shots = game.playerScoringOverrides[team];
    game['team'+team+'Players'] = rosters[team].map(([kit,playerName,bipinNo,codes]) => {
      shots[kit] = {p1:0,p2:0,p3:0};
      const player = {kitNo:String(kit),playerName,bipinNo};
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
