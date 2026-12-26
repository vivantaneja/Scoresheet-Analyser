'use strict';
(() => {
  const $ = id => document.getElementById(id);
  // The display stays consistent with a demo edited in this tab.
  const original = window.demoGame();
  let sample = {...original};
  try {
    const saved = JSON.parse(sessionStorage.getItem('scoresheetAnalyser:fiba-oceania-v1'));
    if (['A','B'].every(id => Array.isArray(saved?.['periodScoresTeam'+id]) &&
        saved['periodScoresTeam'+id].length === 4)) sample = saved;
  } catch {}
  // Only the landing page uses fictional Dublin teams. Keep any names the visitor edited.
  if (sample.teamAName === original.teamAName) sample.teamAName = 'Poolbeg Pilots';
  if (sample.teamBName === original.teamBName) sample.teamBName = 'Smithfield Swifts';
  const compact = name => name === 'Poolbeg Pilots' ? 'Poolbeg' :
    name === 'Smithfield Swifts' ? 'Smithfield' : name;
  drawBoard($('game'), sample);
  $('competition').textContent = String(sample.competitionName || '').trim() || 'Basketball';
  $('competition').title = $('competition').textContent;
  for(const id of ['A','B']) {
    const tr = $('summary').insertRow();
    const name = document.createElement('th');
    name.scope='row';
    name.title = sample['team'+id+'Name'] || 'Team '+id;
    name.textContent = compact(name.title);
    tr.append(name);
    for(const points of [...sample['periodScoresTeam'+id],sample['finalScoreTeam'+id]]) {
      const cell = tr.insertCell();
      cell.textContent = points;
      cell.classList.toggle('active', cell.cellIndex === 5);
    }
  }
  // Keep each quarter's points in the table, with the running score above it.
  const buttons = [...document.querySelectorAll('[data-period]')];
  // The chart uses points from the same four quarters, even for an edited sample.
  const chart = $('chart');
  const quarters = ['A','B'].map(id => sample['periodScoresTeam'+id].map(n => Number(n) || 0));
  const peak = Math.max(1, ...quarters.flat());
  const bars = quarters[0].map((_, i) => {
    const group = document.createElement('button');
    group.type = 'button';
    group.setAttribute('aria-label', 'Show score after Q' + (i + 1) + '. Quarter points, ' +
      ['A','B'].map((id, j) => (sample['team'+id+'Name'] || 'Team '+id) + ' ' + quarters[j][i]).join(', '));
    group.setAttribute('aria-pressed', 'false');
    for (const scores of quarters) {
      const bar = document.createElement('span');
      bar.style.setProperty('--points', (scores[i] / peak * 100) + '%');
      const label = document.createElement('span');
      label.textContent = scores[i];
      bar.append(label);
      group.append(bar);
    }
    const quarter = document.createElement('b');
    quarter.textContent = 'Q' + (i+1);
    group.append(quarter);
    chart.append(group);
    return group;
  });
  const legend = document.createElement('div');
  legend.className = 'legend';
  for (const th of $('summary').querySelectorAll('th')) {
    const name = document.createElement('span');
    name.textContent = name.title = th.textContent;
    legend.append(name);
  }
  const final = document.createElement('button');
  final.type = 'button';
  final.textContent = 'Final';
  final.setAttribute('aria-label', 'Show final score');
  final.setAttribute('aria-pressed', 'true');
  bars.push(final);
  legend.append(final);
  chart.append(legend);

  function showChart(visible) {
    chart.hidden = !visible;
    $('summary').closest('table').hidden = visible;
    $('table-view').setAttribute('aria-pressed', !visible);
    $('chart-view').setAttribute('aria-pressed', visible);
  }
  $('table-view').onclick = () => showChart(false);
  $('chart-view').onclick = () => showChart(true);
  function period(index) {
    const display = {...sample};
    if(index < 5) {
      for(const id of ['A','B']){
        display['finalScoreTeam'+id]=sample['periodScoresTeam'+id]
          .slice(0,index).reduce((total,n)=>total + Number(n||0),0);
      }
    }
    for (const group of [buttons,bars]) {
      group.forEach((button,i) => button.setAttribute('aria-pressed', i+1 === index));
    }
    for (const row of $('summary').rows) {
      for (const cell of row.cells) cell.classList.toggle('active', cell.cellIndex === index);
    }
    drawBoard($('game'), display);
    $('game').querySelector('small').textContent=index === 5 ? 'Final' : 'End of Q'+index;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for(const score of $('game').querySelectorAll('[data-score]')) {
        score.animate([{transform:'translateY(4px)',opacity:.55},{transform:'translateY(0)',opacity:1}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    }
  }
  for (const group of [buttons,bars]) group.forEach((button,i)=>{
    button.onclick=()=>period(i+1);
    button.onkeydown=event=>{
      if(event.key!=='ArrowLeft' && event.key!=='ArrowRight')return;
      event.preventDefault();
      const next=group[(i+(event.key==='ArrowRight'?1:4))%5];
      next.focus();
      next.click();
    };
  });
  // Clicking a points cell is equivalent to using its column heading.
  $('summary').onclick = event => {
    const cell = event.target.closest('td');
    if (cell) period(cell.cellIndex);
  };

  // The handwritten and typeset views always show the same sample.
  const sheet = $('slip'), result = $('result');
  for (const row of $('summary').rows) {
    const copy = row.cloneNode(true);
    copy.cells[0].textContent = row.cells[0].title;
    const left = Number(copy.cells[5].textContent);
    const right = Number($('summary').rows[1-row.sectionRowIndex].cells[5].textContent);
    if (left > right) copy.cells[5].classList.add('winner');
    $('ink').append(copy);
  }
  const date = String(sample.date || '');
  $('sheet-date').textContent = date.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3 / $2 / $1');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finishWriting = window.writeScoresheet?.(sheet, reduced);
  function showResult(active) {
    finishWriting?.();
    sheet.hidden = $('reveal').hidden = active;
    result.hidden = !active;
    const target = active ? result : sheet;
    const focusTarget = active ? result : $('reveal');
    focusTarget.focus({preventScroll:true});
    if (!reduced.matches) {
      target.animate([
        {opacity:.45,transform:'translateY(8px) rotate(' + (active ? '-2' : '1') + 'deg)'},
        {opacity:1,transform:getComputedStyle(target).transform}
      ], {duration:340,easing:'cubic-bezier(.16,1,.3,1)'});
    }
    const area = target.closest('.court');
    const bounds = area.getBoundingClientRect();
    if (bounds.bottom > innerHeight || bounds.top < 0) {
      area.scrollIntoView({block:'nearest',behavior:reduced.matches ? 'instant' : 'smooth'});
    }
  }
  $('reveal').onclick = () => showResult(true);
  $('reset').onclick = () => showResult(false);
})();
