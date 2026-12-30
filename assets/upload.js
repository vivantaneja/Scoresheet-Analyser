'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const form = $('analyse'), zone = $('dropzone'), picker = $('scoresheet-file');
  const submit = $('submit'), status = $('upload-status'), guide = $('guide');
  let file, previewURL, widget, token, busy = false, pending = 0, verification = false;
  const params = new URLSearchParams(location.search);
  const trial = params.get('demo') === '1';
  const samplePhoto = $('sample-entry').querySelector('img').getAttribute('src');
  const offline = document.documentElement.hasAttribute('data-offline');
  let configured;
  function showPicker() {
    $('sample-entry').hidden = true;
    $('photo-entry').hidden = false;
    if (!offline) configured ??= configure();
  }
  if (trial) {
    document.title = 'Try a sample game · Inkshot';
    document.querySelector('.intro h1').textContent = 'Try your own photo';
    document.querySelector('.intro p').textContent = 'Choose the format on your scoresheet. Your saved game won’t change.';
    document.querySelector('.upload-more a').firstChild.textContent = 'Back to sample photo ';
    form.elements.sheetVariant.value = 'fiba';
    $('sample-entry').hidden = false;
    $('photo-entry').hidden = true;
    if (params.has('pick')) showPicker();
  } else showPicker();
  $('own-photo').onclick = () => picker.click();
  if (offline) {
    document.querySelector('.notice span').textContent = 'Offline preview. Your photo stays in this tab.';
    submit.firstChild.textContent = 'Enter scores manually ';
  }
  function report(message, error = false) {
    status.classList.toggle('error', error);
    status.textContent = message;
  }
  $('guide-link').onclick = () => guide.showModal();
  $('close').onclick = () => guide.close();
  $('use-example').onclick = async () => {
    guide.close();
    if (busy) return;
    const request = ++pending;
    try {
      const image = await fetch(samplePhoto);
      if (!image.ok) throw Error();
      const blob = await image.blob();
      if(request !== pending || busy) return;
      choose(new File([blob], 'Inkshot sample.png', {type:'image/png'}), true);
    } catch { if(request === pending && !busy) report('The example photo did not load. Try the sample game instead.',true); }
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
  function clearPhoto() {
    ++pending;
    file = null;
    picker.value = '';
    submit.disabled = true;
    delete submit.dataset.sample;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = null;
    $('preview').removeAttribute('src');
    $('filename').textContent = '';
    $('ready').hidden = true;
    $('choose').hidden = false;
  }
  $('remove').onclick = () => {
    if (busy) return;
    clearPhoto();
    report('Photo removed. Choose another image when you’re ready.');
    $('choose').focus();
  };
  async function choose(next, example = false) {
    if (busy || !next) return;
    showPicker();
    clearPhoto();
    const current = pending;
    if (!allowed.test(next.type)) {
      report('Choose a JPG, PNG, GIF or WebP image. Export HEIC photos as JPG first.',true);
      return;
    }
    if (next.size > 32*1024*1024) {
      report('Choose a smaller image under 32 MB.',true);
      return;
    }
    report('Checking photo…');
    try {
      await loadImageFromFile(next);
      if (current !== pending) return;
      previewURL = URL.createObjectURL(next);
      $('preview').src = previewURL;
      $('filename').textContent = next.name;
      // Recognise a downloaded copy by content, not filename. The sample has a local transcription.
      const sampleByteLength = 1020626;
      let localSample = example;
      if (!localSample && next.size === sampleByteLength) {
        try {
          const ref = await fetch(samplePhoto);
          const original = await ref.blob();
          if (ref.ok && next.size === original.size) {
            const bytes = new Uint8Array(await next.arrayBuffer());
            const sampleBytes = new Uint8Array(await original.arrayBuffer());
            localSample = bytes.every((v,i) => v === sampleBytes[i]);
          }
        } catch {}
      }
      if (current !== pending) return;
      $('choose').hidden = true;
      $('ready').hidden = false;
      file = next;
      if (localSample) form.elements.sheetVariant.value = 'fiba';
      submit.dataset.sample = localSample ? '1' : '0';
      submit.firstChild.textContent = localSample ? 'Use sample photo ' : offline ? 'Enter scores manually ' : 'Analyse scoresheet ';
      report(localSample ? 'Open the sample transcription without sending a photo.' :
        offline ? 'Use the photo as a reference. Automatic analysis is available in the full app.' :
        trial ? 'Analysis sends this photo to Groq. The result stays separate from your saved game.' :
        'Analysing this photo replaces your last game. Export it first if needed.');
      submit.disabled = false;
      submit.focus({preventScroll:true});
    } catch {
      if (current === pending) {
        clearPhoto();
        report('This file could not be read. Choose another photo.',true);
      }
    }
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
    if (busy) return;
    if (event.dataTransfer.files.length !== 1) {
      clearPhoto();
      $('choose').focus();
      return report('Drop one image at a time.',true);
    }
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
  // Keep each practice draft separate from the original example and the regular game.
  async function openTrial(image, data) {
    const encoded = await new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(image);
    });
    const key = 'scoresheetAnalyser:trial';
    try {
      sessionStorage.setItem(key, JSON.stringify({game:data, image:encoded}));
    } catch {
      report('This tab could not hold the photo. Try a smaller image or enable session storage.',true);
      return;
    }
    location.assign('/review.html?demo=1&photo=1');
  }
  $('sample-entry').ondragover = event => { event.preventDefault(); $('sample-entry').classList.add('drag'); };
  $('sample-entry').ondragleave = event => {
    if (!$('sample-entry').contains(event.relatedTarget)) $('sample-entry').classList.remove('drag');
  };
  $('sample-entry').ondrop = event => {
    $('sample-entry').classList.remove('drag');
    showPicker();
    zone.ondrop(event);
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (!file || busy || submit.disabled) return;
    if (submit.dataset.sample === '1') return location.assign('/review.html?demo=1');
    busy = true;
    const variant = form.elements.sheetVariant.value;
    const lock = yes => {
      form.setAttribute('aria-busy',String(yes));
      for(const element of [submit,$('layouts'),$('change'),$('remove'),$('guide-link')]) element.disabled=yes;
    };
    lock(true);
    let sent = false;
    try {
      if (offline) {
        report('Preparing your photo…');
        return await openTrial(await compressImageForUpload(file), {sheetVariant:variant});
      }
      await configured;
      if(verification && !token) return report('Complete the verification below the photo, then try again.',true);
      report('Preparing photo…');
      const payload = new FormData();
      const image = await compressImageForUpload(file);
      payload.append('scoresheet',image);
      if (trial) payload.append('sample','1');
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
      if (trial) return await openTrial(image, result.data);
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
