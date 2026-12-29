'use strict';
(() => {
  // The scorekeeper writes a quarter for both teams before moving to the next column.
  // Pen centre lines in writing order. The baseline is 16, x-height about 10.
  const letters = {
    A:[13,'M.7 16 Q2.5 9 6 .8 Q6.7-.6 7.3 1.2 L12.2 15.9 M2.2 10.3 Q6.1 9.2 11.5 9.1'],
    B:[12,'M1.8 1.2 Q1.1 7.2 1.6 15.6 M.6 1.7 C7.7-1.7 15.9 1.4 3 8 C13.9 5.8 13.8 15.3 2.2 16'],
    C:[12,'M11.1 3 C10.5-2 2.4.1 1.1 9 C-.2 16.9 6.7 17.9 11.2 12.8'],
    D:[13,'M1.8 1.2 Q1 8.1 1.6 15.4 M.6 1.8 C12.8-4.6 18 12.8 1.4 16'],
    E:[11,'M10.1 .2 Q5.2.4 1.6 1.3 Q.9 9.6 1.3 15.6 L10.1 14.8 M1.6 8.6 Q4.8 7.6 8.6 7.6'],
    F:[11,'M1.9 1 Q1.1 9.2 1.4 16 M.6 1.5 Q5.5.4 10.2.3 M.8 8.6 Q4.7 7.6 8.5 7.8'],
    G:[13,'M11.3 3 C10.5-2.6 1.6.9 1 10 C.4 19.1 10 16.5 11.6 8.8 L6.9 9.7 M11.5 9.2 L11.9 15.9'],
    H:[13,'M1.5 .4 Q.9 8.2 1.3 16 M11.4-.1 Q10.9 8.1 11.6 15.6 M.7 9.1 Q5.3 7.8 11.9 7.7'],
    I:[7,'M.9 1 L6.1 .4 M3.6 1.4 L3.4 15.4 M.7 15.9 L6.3 15.2'],
    J:[10,'M3 1 L9.3 .3 M7.8 1 Q8.3 10.3 7.1 13.6 C6 17.1 1.6 16.8.7 12.4'],
    K:[12,'M1.3 .5 Q.7 8.2 1.2 15.9 M10.8 .1 Q6.1 6.3 1.3 9.4 M3 8.4 L11.1 15.6'],
    L:[10,'M1.6 .4 Q.8 10.1 1.3 15.3 Q4.9 15.7 9.4 14.7'],
    M:[16,'M.7 16 L2.2 .9 Q2.4-.5 3 1.5 L7.5 12.8 Q10.4 5.9 13.2.4 Q13.8-.7 13.9 1.4 L15.2 15.8'],
    N:[13,'M1.1 16 Q.8 9.1 1.6 .8 Q1.8-.4 2.5 1 L10.8 15.1 Q11.9 16.9 11.6 14.3 L11.4 .1'],
    O:[14,'M7.2 .6 C2.3 1 .1 8 1.3 13 C2.7 19.3 11.8 15.2 12.9 7 C13.7 1.1 10.3-.6 6.1 1'],
    P:[12,'M1.5 1.1 Q1 8 1.4 16 M.6 1.8 C11.8-3.7 16.3 6.4 2.1 9.5'],
    Q:[14,'M7.5 .5 C2.8.5-.2 8 1.3 13 C3.6 19.3 12.8 14.6 12.9 5.7 C13-.1 8.7-.4 6.3.9 M7.9 11.7 L13.4 17.3'],
    R:[12,'M1.7 1.1 Q.9 8.9 1.5 16 M.6 1.8 C11.6-3.6 16.2 5.2 2.3 8.7 Q6.9 13.1 11.3 15.8'],
    S:[12,'M10.9 2.3 C10.4-1.8 1.1.6 1.4 5 C1.7 8.5 11.7 7.3 10.8 11.7 C10.1 15.9 2.2 17.8.7 14'],
    T:[12,'M.6 1.3 Q5.5.3 11.4.4 M6.1 1 Q5.5 9.1 6.1 16'],
    U:[13,'M1.6 .5 C.5 8.7.7 16.4 4.3 16 C8.7 15.8 11.6 7 11.8.3 Q11 10.8 11.9 15.5'],
    V:[12,'M.6 .6 Q2 9.8 4.4 15.5 Q4.8 16.6 5.6 15.1 L11.4 .1'],
    W:[17,'M.7 .7 L2.6 15.2 Q2.8 16.7 3.6 15 L8 3.4 Q9.4 10.9 11.2 15.4 Q11.8 16.7 12.5 14.8 L16.3 .2'],
    X:[12,'M1.1 .7 L11.1 15.7 M11.3 .1 Q5 9.8.7 16'],
    Y:[12,'M.7 .8 Q2.2 5.7 5.6 9 M11.4 .1 L5.6 9 L5.4 16'],
    Z:[12,'M.9 1.3 Q6.5.2 11.1.4 L.8 15.7 Q5.5 14.8 11.2 14.8'],
    a:[9.5,'M7.9 7.1 C5.5 3.7.7 9.4.9 14 C1.2 18.9 6.9 13.5 8 6.2 Q7.1 15.8 8.8 15.4'],
    b:[9.5,'M1.9 .1 Q.6 8.4 1.1 15.4 C2.6 5.8 9.1 3 8.5 9.4 C8.1 13.5 4.2 16.9 1.7 15.4'],
    c:[8,'M7 7.6 C6.4 3.5 1 7.5.9 12.7 C.9 16.7 4.5 16.9 7.4 13.8'],
    d:[10,'M8 7.6 C5 3.1.7 9.9.9 14 C1.2 19.4 8.9 12.5 8.9 0 Q7.6 14 9 15.6'],
    e:[8.5,'M1.1 12.2 C8.7 10 8.2 4 4.3 6.4 C1.2 8.1-.7 15.7 3.6 15.9 Q5.7 16 7.8 13.7'],
    f:[7,'M6.4 1.3 C5.6-1.6 1.9.6 2.2 8 L2.9 19 C3 22 1.4 21.8.7 19.2 M.5 7.9 L6.2 7.2'],
    g:[10,'M8 7.2 C6 3.5.8 9 .9 13.7 C1.1 18.4 6.9 13.9 8.4 6.4 C8.7 15.1 8.3 21.4 3.2 21.2 C1 21-.1 18 9.4 14'],
    h:[10,'M1.8 .1 Q.7 8.2 1.1 15.8 C3.8 6.2 9 2.5 8.2 9.4 Q7.2 16.6 9.3 15.3'],
    i:[3.5,'M1.4 6.5 Q.4 16.5 2.7 15.5 M1.8 1.9 L1.7 2.2'],
    j:[4.5,'M3.1 6.3 C3 13.9 4.4 21.9-.4 21 M3.4 1.9 L3.3 2.2'],
    k:[9,'M1.7 .1 Q.6 10.3 1.2 15.9 M8 5.7 L1.8 11.1 Q4.9 14.1 8.4 15.7'],
    l:[4,'M1.3 10.6 C4.6 5.7 3-3.5 1.7 1.3 C.5 6 .2 18 3.5 15.2'],
    m:[14,'M1.1 6.6 L1 15.6 C2.9 6.6 7.8 1.4 6.5 15.3 C8.3 7 13.3 2.2 12.6 9.4 Q12 15.7 13.4 15.6'],
    n:[10,'M1.2 6.6 L1.1 15.6 C3.7 6.3 9 2.7 8.3 9.6 Q7.7 16.3 9.3 15.5'],
    o:[9,'M5.6 6 C2.7 5.9.2 10.9 1.2 14.1 C2.7 18.4 8.2 14.2 7.9 9.4 Q7.8 5.6 4.7 6.5'],
    p:[9.5,'M1.3 6.2 L1.2 21 M1.3 13.7 C3.2 5 9.7 3.4 8.4 10.2 C7.7 13.6 4.6 16.2 1.9 15.3'],
    q:[9.5,'M8 7 C5.9 3.3.8 9.4.9 13.7 C1 18.5 7 14 8.2 6.2 Q7.5 13.9 8.6 21.1'],
    r:[7.5,'M1.1 6.7 L1.2 15.6 Q2.2 6.6 6.7 6.2'],
    s:[8,'M6.9 7.2 C6.4 4.1 1.2 6.9 1.5 9.1 C1.7 11.1 7.8 10.8 6.9 13.5 C6.3 15.8 2 17 .7 14.5'],
    t:[7,'M3.3 2.2 C2.6 8.6 1.5 19 6.3 14.9 M.6 7.2 L6.4 6.6'],
    u:[10,'M1.4 6.4 C-.7 19.2 4.4 18.9 8.1 6 Q7.2 16.5 9.3 15.2'],
    v:[9,'M.9 6.4 Q1.4 11.5 3 15.3 Q3.4 16.9 4.6 15 L8.3 5.9'],
    w:[13,'M.9 6.3 Q1 11.9 2.2 15.4 Q2.6 16.6 3.6 14.9 L6.6 7.4 Q6.8 12.7 8.2 15.4 Q8.8 16.6 9.8 14.7 L12.3 6'],
    x:[9,'M1 6.4 Q4.2 12.2 8.3 15.8 M7.8 6 L.8 16'],
    y:[9.5,'M1.2 6.3 C.2 18.6 4.7 17.9 8.1 6.1 C8.7 15.5 7.2 22.2 2 21 C-1.2 20.1 2.5 16.6 8.6 14.3'],
    z:[8.5,'M.9 7.1 L7.6 6.2 L.9 15.8 L7.8 14.8']
  };
  const characters = {
    ...letters,
    '0':[11,'M6 1C2 -1 -.2 6 1 12C2 19 10 17 10 7Q10 0 5.5 .4'],
    '1':[7,'M.5 4.6Q3 3.1 5.6 .4Q5.2 8 5.1 16'],
    '2':[11,'M.6 4C2.2 -1 9 -.7 9.4 3C10 7 4 12 .9 15.9Q6.3 15 10.2 15.3'],
    '3':[10,'M.7 1.7Q5 .8 9.2 .6L4 7.2C13 5.2 9 18.4 .9 15.5'],
    '4':[12,'M6 .6Q2.7 6.4 .4 10.7L11.5 10M8.8 5.8L8.5 16.2'],
    '5':[11,'M10 .5Q6 1 2 1L1.1 7.3C11.4 1.2 13.8 17.2 1.2 15.7'],
    '6':[11,'M8.8 .3C2.9 1.3 -2.1 15 4.6 16C10.2 17 13 5.1 5.9 7.3Q3.8 7.8 1.5 10.4'],
    '7':[11,'M.4 1.1L10.5 .5Q6.7 7 3.8 16M3.2 8.1L9.8 7.8'],
    '8':[11,'M6.6 .3C2.1 .3 .4 4.2 5.3 7.5C12 11 10.5 16.2 5.2 16C-.6 16 -1 11 5.3 7.5C11.7 3.8 9.2 .4 6 .5'],
    '9':[11,'M9 3.1C8.5 -2 1.5 .3 1 6Q1.1 12.4 9 5.8Q9.7 10.4 6.8 16.3'],
    '-':[8,'M.6 9.4L7.3 8.8'], '/':[8,'M7 0L.3 16.7'], '.':[3,'M1 15.5l.4 .1'], ' ':[5,'']
  };
  const ns = 'http://www.w3.org/2000/svg';
  const clamp = x => Math.min(1, Math.max(0,x));
  function node(name, attrs) {
    const el = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  }
  function drawWord(cell, index) {
    const text = cell.textContent.trim();
    const glyphs = Array.from(text, c => characters[c]);
    if (!text || text.length > 24 || glyphs.some(g => !g)) return null;
    const art = node('svg', {'aria-hidden':true, class:'pen-script'});
    let x = 5;
    glyphs.forEach(([width, strokes], i) => {
      const offset = Math.sin((index+4)*1.2+i*3)*.52;
      const tilt = -10 + Math.cos(i*2.6+index)*2;
      for (const line of strokes.split(/(?=M)/)) {
        if (!line) continue;
        const d = node('path', {d:line, transform:'translate('+x+' '+offset+') skewX('+tilt+')'});
        art.append(d);
      }
      x += width + 1.6;
    });
    art.setAttribute('viewBox','0 -3 '+(x+1)+' 26');
    const readable = document.createElement('span');
    readable.className = 'pen-value';
    readable.textContent = text;
    cell.replaceChildren(readable,art);
    return art;
  }

  window.writeScoresheet = function writeScoresheet(sheet, reduced) {
    const rows = [...sheet.querySelectorAll('tbody tr')];
    const fields = [sheet.querySelector('#sheet-date'),sheet.querySelector('#competition')];
    for (let i=0;i<=5;i++) for (const row of rows) fields.push(row.cells[i]);
    const words = fields.map(drawWord);
    const high = sheet.querySelector('td.winner');
    if (high) {
      const circle = node('svg', {'aria-hidden':true, class:'pen-ring', viewBox:'0 0 60 38',preserveAspectRatio:'none'});
      circle.append(node('path',{d:'M43 4C25 -1 1 10 3 25C5 42 58 35 57 14C56 4 45 1 32 4'}));
      high.append(circle);
      words.push(circle);
    }
    // Keep the completed vectors as the baseline, including when motion is disabled.
    if (!window.requestAnimationFrame) return () => {};
    let length = 0, intro = 0;
    const lines = [], turns = [];
    words.forEach((word, i) => {
      for (const path of word?.children || []) {
        const size = path.getTotalLength();
        path.style.visibility = 'hidden';
        lines.push({path, start:length, size});
        length += size + 3;
      }
      length += 6;
      if (i === 3) intro = length;
      if (i >= 5 && i <= 11 && i%2 === 1) turns.push(length);
    });
    turns.push(length);
    if (!lines.length) return () => {};
    // A single pen travels the same paths in both directions. Only touch
    // strokes crossed since the previous frame, including a partial stroke.
    let painted = 0;
    function paint(distance) {
      const low = Math.min(painted, distance), high = Math.max(painted, distance);
      for (const {path, start, size} of lines) {
        if (start >= high) break;
        if (start + size <= low) continue;
        const remaining = start + size - distance;
        const partial = remaining > 0 && distance > start;
        path.style.visibility = distance <= start ? 'hidden' : '';
        path.style.strokeDasharray = partial ? size + ' ' + (size+2) : '';
        path.style.strokeDashoffset = partial ? remaining : '';
      }
      painted = distance;
    }

    const scores = length - intro;
    const writingRate = 0.6;
    let entry=0, from=0, to=0, previousY=null, position=0, target=0, speed=0;
    let frame=0, lastFrame=null, settleTimer=0;

    // If drawing cannot sustain 24 fps, leave a readable, static sheet.
    // Ignore isolated stalls when switching tabs or loading the page.
    const frameBudget = 1000 / 24;
    let slowFrames = 0, staticSheet = false;
    function advance(now) {
      frame = 0;
      const elapsed = lastFrame === null ? 0 : now - lastFrame;
      slowFrames = elapsed > frameBudget ? slowFrames + 1 : 0;
      if (slowFrames >= 3) {
        staticSheet = true;
        return showComplete();
      }
      const dt = Math.min(32, elapsed) * writingRate;
      lastFrame = now;
      const delta = target - position;
      const gap = Math.abs(delta);
      // A fast return to the top can traverse the entire sheet in one gesture.
      const lead = delta < 0 ? clamp(gap/scores) : Math.max(0, target - Math.max(position, intro)) / scores;
      const pace = position < intro ? intro/1900 : scores/1100;
      const desired = Math.min(gap/90, pace * (1 + 2.4*lead));
      speed += (desired-speed) * (1-Math.exp(-dt/48));
      const step = speed * dt;
      position = gap < .15 || step >= gap ? target : position + Math.sign(delta)*step;
      paint(position);
      if (position !== target) frame = requestAnimationFrame(advance);
      else {
        lastFrame = null;
        speed = 0;
      }
    }
    function writeTo(distance) {
      if (distance === target) return;
      if ((distance-position)*(target-position) < 0) speed = 0;
      target = distance;
      if (!frame) frame = requestAnimationFrame(advance);
    }
    function follow() {
      if (staticSheet || sheet.hidden || reduced.matches) return;
      const y = Math.max(0, scrollY);
      if (y === previousY) return;
      const backwards = previousY !== null && y < previousY;
      previousY = y;
      clearTimeout(settleTimer);
      // Write the heading on first arrival. Returning to the top clears
      // even the date and team names, ready for the next pass.
      if (to <= 0) return writeTo(length);
      if (y < entry || (backwards && y === 0)) return writeTo(0);
      if (y >= to) return writeTo(length);
      const progress = clamp((y-from)/(to-from));
      const goal = intro + progress*scores;
      // A pause may have finished a column ahead of the scroll position.
      // Don't undo that column until the user actually reverses direction.
      if (backwards ? goal >= target : goal <= target) return;
      writeTo(goal);
      if (progress > 0) {
        const next = turns.findIndex(end => end >= goal);
        const stop = backwards && goal < turns[next] ? (turns[next-1] ?? intro) : turns[next];
        settleTimer = setTimeout(() => writeTo(stop), 105);
      }
    }
    function measure() {
      const box = sheet.getBoundingClientRect();
      const top = box.top + scrollY;
      const limit = document.documentElement.scrollHeight - innerHeight;
      entry = top - innerHeight + 25;
      from = Math.max(0, entry + box.height);
      to = Math.min(limit, Math.max(from+120,top-Math.min(innerHeight*.31,190)));
    }
    function resize() {
      if (staticSheet || sheet.hidden || reduced.matches) return;
      measure();
      if (to <= 0) return showComplete();
      // Mobile toolbars resize the viewport mid-gesture. Keep the last
      // scroll position so resizing alone never changes the pen's direction.
      follow();
    }
    function showComplete() {
      clearTimeout(settleTimer);
      cancelAnimationFrame(frame);
      frame = speed = 0;
      lastFrame = null;
      target = position = length;
      paint(length);
    }
    function syncView() {
      showComplete();
      if (!staticSheet && !sheet.hidden && !reduced.matches) {
        measure();
        previousY = Math.max(0, scrollY);
      }
    }
    window.addEventListener('scroll', follow, {passive:true});
    window.addEventListener('resize', resize);
    reduced.addEventListener('change', syncView);
    if (reduced.matches) showComplete();
    else resize();
    return syncView;
  };
})();
