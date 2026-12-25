'use strict';
// The sample is fictional and never goes through the upload or match persistence APIs.
window.demoGame = function demoGame() {
  const game = {
    sheetVariant:'ireland',competitionName:'Dublin Invitational',date:'2026-11-21',time:'18:30',
    place:'City Sports Hall',referee1:'A. Blake',referee2:'T. King',
    teamAName:'Northside',teamBName:'Riverside',
    periodScoresTeamA:[18,22,17,21],periodScoresTeamB:[16,18,20,17],
    finalScoreTeamA:78,finalScoreTeamB:71, r3WinningTeamName:'Northside',
    r3FinalScoreTeamA:78,r3FinalScoreTeamB:71, r2PeriodScoresTeamA:[18,22,17,21],r2PeriodScoresTeamB:[16,18,20,17],
    teamATimeoutsFirstHalf:1,teamATimeoutsSecondHalf:2,teamBTimeoutsFirstHalf:2,teamBTimeoutsSecondHalf:3,
    teamAFoulsPeriod1:3,teamAFoulsPeriod2:4,teamAFoulsPeriod3:2,teamAFoulsPeriod4:2,
    teamBFoulsPeriod1:4,teamBFoulsPeriod2:3,teamBFoulsPeriod3:4,teamBFoulsPeriod4:2,
    playerScoringOverrides:{A:{},B:{}},runningScoreEvents:[],pointsPerColumn:40
  };
  const squads={
    A:[[4,'Sam Kelly',2,5,2,2],[7,'Alex Walsh',1,3,3,1],[9,'Dara Lee',3,5,0,2],[12,'Jamie Burke',0,3,2,3],[14,'Jordan Fox',2,4,0,1],[20,'Charlie Moss',0,1,1,2],[25,'Rory Byrne',0,2,0,0]],
    B:[[3,'Finn Ryan',2,3,3,1],[6,'Morgan Doyle',1,4,2,3],[8,'Devon Quinn',2,5,0,2],[11,'Lee Martin',0,4,1,2],[16,'Rowan Ward',1,4,0,3],[18,'Taylor Moore',2,0,1,1],[23,'Kai Hayes',0,1,0,1]]
  };
  for(const id of ['A','B']) {
    game['team'+id+'Players']=squads[id].map(([num,name,p1,p2,p3,fouls],i)=>{
      game.playerScoringOverrides[id][num]={p1,p2,p3};
      const player={kitNo:String(num),playerName:name,bipinNo:''};
      for(let f=1;f<=5;f++) player['foul'+f]=f<=fouls?'P':'';
      for(let q=1;q<=4;q++) player['playerInQuarter'+q]=i<5 || q%2===i%2?'X':'';
      return player;
    });
  }
  return game;
};

function jersey(away) {
  const main=away?'#ff8d43':'#5087ff',shade=away?'#dc581a':'#2055d3',ink=away?'#fff2d7':'#e6f3ff';
  return '<svg aria-hidden="true" viewBox="0 0 80 90" fill="none">'+
    '<path d="M30 5h20l-3 14H32Z" fill="'+shade+'"/>'+
    '<path d="M12 10 29 4Q40 22 51 4l17 6c-1 13 0 22 7 28l-4 44Q40 90 9 82L5 38q9-9 7-28Z" fill="'+main+'"/>'+
    '<path d="m5 38 10-5 5 48-11 1zm70 0-10-5-5 48 11 1zM9 77q31 7 62 0v6q-31 8-62 0z" fill="'+shade+'"/>'+
    '<path d="M28 5Q40 28 52 5M13 10q2 19-7 28m61-28q-2 19 7 28M9 77q31 7 62 0" stroke="'+ink+'" stroke-width="3.2"/>'+
    '<path d="M23 7Q40 36 57 7M18 8q2 23-11 35m55-35q-2 23 11 35" stroke="'+shade+'" stroke-width="1.7"/>'+
    '<path d="m26 36 14-4 14 4M25 65h30" stroke="'+ink+'" stroke-width="2.2"/>'+
    '<path fill="'+ink+'" fill-rule="evenodd" d="'+(away?'M28 40h4v20h-5V46h-3v-4zm10 0h15l2 2v16l-2 2H38l-2-2V42zm3 4v12h9V44z':'M30 40h20v5L40 60h-7l11-15H30z')+'"/></svg>';
}
window.drawBoard = function drawBoard(element,game){
  if(!element) return;
  element.classList.add('game-board');
  if(!element.querySelector('.board-grid')){
    const side=(id)=>'<div class="board-side">'+jersey(id==='B')+'<span class="board-name" data-name="'+id+'"></span></div>';
    element.innerHTML='<div class="board-grid">'+side('A')+'<div class="board-result"><small>Final</small><span data-score="A"></span><span class="board-sep"></span><span data-score="B"></span></div>'+side('B')+'</div>';
  }
  ['A','B'].forEach(id=>{
    element.querySelector('[data-name='+id+']').textContent=game['team'+id+'Name']||'Team '+id;
    element.querySelector('[data-score='+id+']').textContent=game['finalScoreTeam'+id]??0;
  });
};
