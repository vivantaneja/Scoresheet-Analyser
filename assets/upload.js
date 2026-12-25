'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const form = $('analyse'), zone = $('dropzone'), picker = $('scoresheet-file');
  const submit = $('submit'), status = $('upload-status'), guide = $('guide');
  let file, previewURL, widget, token, busy = false, pending = 0, verification = false;
  function report(message, error = false) {
    status.classList.toggle('error', error);
    status.textContent = message;
  }
  // The display stays consistent with a demo edited in this tab.
  let sample = window.demoGame();
  try {
    const saved = JSON.parse(sessionStorage.getItem('scoresheetAnalyser:demo-v1'));
    if(saved?.periodScoresTeamA && saved?.periodScoresTeamB) sample = saved;
  } catch {}
  drawBoard($('game'),sample);
  for(const id of ['A','B']) {
    const tr = $('summary').insertRow();
    const name = document.createElement('th');
    name.scope='row';
    name.textContent=sample['team'+id+'Name'] || 'Team '+id;
    tr.append(name);
    for(const points of [...sample['periodScoresTeam'+id],sample['finalScoreTeam'+id]]) {
      tr.insertCell().textContent = points;
    }
  }
  // Keep each quarter's points in the table, with the running score above it.
  const buttons = [...document.querySelectorAll('[data-period]')];
  function period(index) {
    const display = {...sample};
    if(index < 5) {
      for(const id of ['A','B']){
        display['finalScoreTeam'+id]=sample['periodScoresTeam'+id]
          .slice(0,index).reduce((total,n)=>total + Number(n||0),0);
      }
    }
    buttons.forEach(button=>button.setAttribute('aria-pressed', Number(button.dataset.period)===index));
    drawBoard($('game'),display);
    $('game').querySelector('small').textContent=index === 5 ? 'Final' : 'End of Q'+index;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for(const score of $('game').querySelectorAll('[data-score]')) {
        score.animate([{transform:'translateY(4px)',opacity:.55},{transform:'translateY(0)',opacity:1}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    }
  }
  buttons.forEach((button,i)=>{
    button.onclick=()=>period(i+1);
    button.onkeydown=event=>{
      if(event.key!=='ArrowLeft' && event.key!=='ArrowRight')return;
      event.preventDefault();
      const next=buttons[(i+(event.key==='ArrowRight'?1:4))%5];
      next.focus();
      next.click();
    };
  });
  $('guide-link').onclick = () => guide.showModal();
  $('close').onclick = () => guide.close();
  $('use-example').onclick = async () => {
    guide.close();
    if (busy) return;
    const request = ++pending;
    try {
      const image = await fetch('/assets/demo-scoresheet.png');
      if (!image.ok) throw Error();
      const blob = await image.blob();
      if(request !== pending || busy) return;
      form.elements.sheetVariant.value = 'fiba';
      choose(new File([blob], 'Example FIBA sheet.png', {type:'image/png'}));
    } catch { report('The example photo did not load. Try the sample game instead.',true); }
  };

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      const u = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(u);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(u);
        reject(new Error('Could not read image'));
      };
      img.src = u;
    });
  }
  /**
   * Resize and re-encode as JPEG so uploads fit Vercel (~4.5MB body) and vision API data-URL limits.
   * Skips work when the file is already small enough.
   */
  async function compressImageForUpload(file) {
    if (!file || !/^image\//.test(file.type)) return file;
    var img = await loadImageFromFile(file);
    var w = img.naturalWidth;
    var h = img.naturalHeight;
    // Pixel count affects the model's input budget even for small compressed files.
    var maxEdge = 2048;
    var maxDim = Math.max(w, h);
    var scale = Math.min(1, maxEdge / maxDim, Math.sqrt(2400000 / (w * h)));
    if (file.size < 1.75 * 1024 * 1024 && scale === 1) {
      return file;
    }
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    var targetBytes = 1.85 * 1024 * 1024;
    var q = 0.85;
    var blob = await new Promise(function (res) {
      canvas.toBlob(res, 'image/jpeg', q);
    });
    if (!blob) return file;
    while (blob.size > targetBytes && q > 0.52) {
      q -= 0.05;
      blob = await new Promise(function (res) {
        canvas.toBlob(res, 'image/jpeg', q);
      });
      if (!blob) return file;
    }
    var hardCap = 2.35 * 1024 * 1024;
    var attempts = 0;
    while (blob.size > hardCap && attempts < 5) {
      attempts++;
      w = Math.max(1, Math.round(w * 0.88));
      h = Math.max(1, Math.round(h * 0.88));
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      q = 0.82;
      blob = await new Promise(function (res) {
        canvas.toBlob(res, 'image/jpeg', q);
      });
      if (!blob) break;
    }
    var base = (file.name || 'scoresheet').replace(/\.[^.]+$/, '');
    return new File([blob], base + '.jpg', { type: 'image/jpeg' });
  }


  const allowed = /^image\/(jpeg|png|gif|webp)$/i;
  async function choose(next) {
    if (busy || !next) return;
    const current = ++pending;
    submit.disabled = false;
    if (!allowed.test(next.type)) {
      report('Choose a JPG, PNG, GIF or WebP image. Export HEIC photos as JPG first.',true);
      return;
    }
    if (next.size > 32*1024*1024) {
      report('Choose a smaller image under 32 MB.',true);
      return;
    }
    submit.disabled = true;
    report('Checking photo…');
    try {
      await loadImageFromFile(next);
      if (current !== pending) return;
      if (previewURL) URL.revokeObjectURL(previewURL);
      previewURL = URL.createObjectURL(next);
      $('preview').src = previewURL;
      $('filename').textContent = next.name;
      $('choose').hidden = true;
      $('ready').hidden = false;
      file = next;
      report('Analysing this photo replaces your last game. Export it first if needed.');
      submit.disabled = false;
      submit.focus({preventScroll:true});
    } catch {
      if (current === pending) report('This file could not be read. Choose another photo.',true);
    } finally { if(current === pending) submit.disabled=false; }
  }
  $('choose').onclick = $('change').onclick = () => { if (!busy) picker.click(); };
  picker.onchange = () => { choose(picker.files[0]); picker.value=''; };
  document.addEventListener('paste',event=>{
    const pasted = event.clipboardData?.files?.[0];
    if (pasted && !guide.open && !busy) { event.preventDefault(); choose(pasted); }
  });
  for(const name of ['dragover','drop']) document.addEventListener(name, event => {
    if(event.dataTransfer?.types?.includes('Files')) event.preventDefault();
  });
  zone.ondragover = event => {event.preventDefault(); if(!busy)zone.classList.add('drag');};
  zone.ondragleave = event => {if(!zone.contains(event.relatedTarget)) zone.classList.remove('drag');};
  zone.ondrop = event => {
    event.preventDefault();
    zone.classList.remove('drag');
    if (event.dataTransfer.files.length !== 1) return report('Drop one image at a time.',true);
    choose(event.dataTransfer.files[0]);
  };

  async function configure() {
    try {
      const response = await fetch('/api/config');
      if(!response.ok) throw Error();
      const config = await response.json();
      if(!config.turnstileSiteKey) return;
      verification = true;
      const holder = $('turnstile-wrap');
      holder.hidden=false;
      const script = document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onerror = () => report('Verification could not load. Refresh the page and try again.',true);
      script.onload = () => {
        widget = window.turnstile.render(holder,{
          sitekey:config.turnstileSiteKey,theme:document.documentElement.dataset.theme,size:'flexible',
          callback:value=>{token=value;},
          'expired-callback':()=>{token=null;},
          'error-callback':()=>{token=null;report('Verification failed. Refresh the page to try again.',true);}
        });
      };
      document.head.append(script);
    } catch { report('Could not reach the server. Refresh the page or try the sample game.',true); }
  }
  const configured = configure();
  form.onsubmit = async event => {
    event.preventDefault();
    if (!file || busy || submit.disabled) return;
    busy = true;
    const variant = form.elements.sheetVariant.value;
    const lock = yes => {
      form.setAttribute('aria-busy',String(yes));
      for(const element of [submit,$('layouts'),$('change'),$('guide-link')]) element.disabled=yes;
    };
    lock(true);
    let sent = false;
    try {
      await configured;
      if(verification && !token) return report('Complete the verification below the photo, then try again.',true);
      report('Preparing photo…');
      const payload = new FormData();
      payload.append('scoresheet',await compressImageForUpload(file));
      payload.append('sheetVariant',variant);
      if(token) payload.append('cf-turnstile-response',token);
      report('Reading your scoresheet. Keep this tab open…');
      sent=true;
      const res=await fetch('/api/upload',{method:'POST',body:payload,credentials:'same-origin'});
      const result=(await res.json().catch(()=>null)) || {};
      if(!res.ok || !result.ok || !result.data) {
        const fallback = res.status===413 ? 'The photo is too large. Crop the edges and try again.' :
          res.status===429 ? 'Too many uploads. Please try again later.' :
          'We could not read that scoresheet. Check the layout and try a clearer image.';
        const msg = result.errorCode==='EXTRACTION_AUTH' || result.errorCode==='EXTRACTION_MODEL' ?
          'Photo analysis is temporarily unavailable. You can still enter a game manually or try the sample.' :
          result.error || fallback;
        report(msg,true);
        if (res.status === 503) {
          const link = document.createElement('a');
          link.href='/review.html';link.textContent='Open review';
          status.append(' ',link);
        }
        return;
      }
      let url='/review.html';
      const browserOnly = result.persisted === false;
      try {
        const draft = browserOnly ? {...result.data, __browserOnly:true} : result.data;
        localStorage.setItem('scoresheetAnalyser:lastExtract',JSON.stringify(draft));
      } catch {
        if(browserOnly) {
          report('Neither the server nor this browser could save the game. Download a copy now.',true);
          const link=document.createElement('a');
          link.download='game-draft.json';
          link.href=URL.createObjectURL(new Blob([JSON.stringify(result.data)],{type:'application/json'}));
          link.textContent='Download game data';
          status.append(' ',link);
          return;
        }
        url+='?from=api';
      }
      report('Opening game review…');
      location.assign(url);
    } catch {
      report('The upload could not finish. Check your connection and try again.',true);
    } finally {
      busy=false;
      lock(false);
      if(sent && widget != null) {token=null;window.turnstile.reset(widget);}
    }
  };
})();
