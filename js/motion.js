/* REGISTER / Motion 2.0 — separate progressive enhancement.
   No writes to the original print engine or animated separation scene. */
(() => {
  'use strict';
  const root = document.documentElement;
  const preference = matchMedia('(prefers-reduced-motion:no-preference)');
  const sceneGate = matchMedia('(min-width:1024px) and (min-height:700px) and (prefers-reduced-motion:no-preference)');
  const q = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = n => Math.max(0, Math.min(1, n));
  const hero = q('.hero'), lab = q('#lab'), labGrid = q('.lab-grid'), footer = q('.footer-mark');
  const caption = q('.hero-caption');
  const records = new Map(), labelHosts = [];
  let observer, raf = 0, active = false, built = false, captionDone = false, labLocked = false;
  let labVeil, labPaper, labCopy, footerGhosts = [], labHeaderHeight = 0, lastFeed, lastWipe, lastFooter;
  const marker = (name, tag = 'span') => { const el = document.createElement(tag); el.className = name; el.setAttribute('aria-hidden', 'true'); return el; };
  function css(el, props) { for (const [k,v] of Object.entries(props)) el.style.setProperty(k,String(v)); }
  function uniqueClone(el) { const clone = el.cloneNode(true); if (clone.id) clone.removeAttribute('id'); all('[id]',clone).forEach(n => n.removeAttribute('id')); clone.setAttribute('aria-hidden','true'); return clone; }
  function addMarks(mark) {
    if (!mark) return;
    for (const ink of ['c','m']) { const g = marker('ri-mark-ghost','i'); g.dataset.ink = ink; mark.append(g); }
  }
  function labels(host, full = false) {
    if (!host) return;
    const node = full ? null : [...host.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    const label = full ? host.textContent : node?.textContent.trimEnd();
    if (!label) return;
    host.classList.add('ri-ghost-host');
    const ghosts = ['c','m'].map(ink => { const el = marker('ri-label-ghost'); el.dataset.ink = ink; el.textContent = label; host.append(el); return el; });
    labelHosts.push({host,node,ghosts,full});
  }
  function measureLabels() {
    // These are static geometry writes on resize, never frame-by-frame.
    for (const {host,node,ghosts,full} of labelHosts) {
      if (full || !node) continue;
      const range = document.createRange(); range.selectNodeContents(node);
      const r = range.getBoundingClientRect(), h = host.getBoundingClientRect();
      const style = getComputedStyle(host);
      const lh = parseFloat(style.lineHeight) || r.height;
      for (const g of ghosts) css(g,{'--ri-label-left':`${r.left-h.left-host.clientLeft}px`,'--ri-label-top':`${r.top-h.top-host.clientTop+(r.height-lh)/2}px`,'--ri-label-width':`${Math.ceil(r.width)+3}px`,'--ri-label-line':`${lh}px`,'--ri-label-space':'pre'});
    }
  }
  function buttonInk(button) {
    const mask = marker('ri-button-mask'), copy = marker('ri-button-copy');
    for (const child of [...button.childNodes]) copy.append(child.cloneNode(true));
    mask.append(copy); button.append(mask); button.classList.add('ri-button');
  }
  function guide(parent, x, y, w, angle, dx, dy, delay = 0) {
    const el = marker('ri-guide','i'); css(el,{'--gx':x+'%','--gy':y+'%','--gw':w+'%','--angle':angle+'deg','--dx':dx+'px','--dy':dy+'px','--gd':delay+'ms'}); parent.append(el);
  }
  function cross(parent, x, y, dx, dy, delay = 0) {
    const el = marker('ri-cross','i'); css(el,{'--gx':x+'%','--gy':y+'%','--dx':dx+'px','--dy':dy+'px','--gd':delay+'ms'}); parent.append(el);
  }
  function inspection(card, index) {
    const layer = marker('ri-inspection');
    for(let i=0;i<4;i++) layer.append(marker('ri-corner','i'));
    switch(index) {
      case 0: guide(layer,10,50,80,0,-12,0); guide(layer,0,50,100,90,0,12,65); break;
      case 1: guide(layer,10,34,80,0,-18,0); guide(layer,10,66,80,0,18,0,65); break;
      case 2: for(let i=0;i<3;i++) guide(layer,4,35+i*15,92,-24,0,12,i*55); break;
      case 3: guide(layer,5,50,90,-42,-14,10); guide(layer,5,50,90,42,14,-10,65); break;
      case 4: for(let i=0;i<4;i++) cross(layer,[30,70][i%2],i<2?30:70,i%2?7:-7,i<2?-7:7,i*45); break;
      case 5: cross(layer,44,43,-12,-7); cross(layer,56,57,12,7,90); break;
    }
    q('.specimen-image',card).append(layer);
    q('.specimen-meta',card).append(marker('ri-inspect-rule','i'));
    const title=q('h3',card), text=document.createElement('span');text.className='ri-card-title-text';text.append(...title.childNodes);title.append(text);labels(title,true);
  }
  function addDecorations() {
    if(built) return; built = true;
    all('.topbar nav a,.hero-caption a,.closing-grid a').forEach(el => {el.classList.add('ri-nav-link');labels(el);});
    all('.hero .outline-button,.closing .outline-button').forEach(buttonInk);
    all('.topbar .regmark,.intro .chapter .regmark,#archive>.section-line .regmark,.closing>.section-line .regmark').forEach(addMarks);
    all('.specimen',q('#archive')).forEach(inspection);
    labVeil = marker('ri-lab-veil','div'); labPaper = marker('ri-lab-paper','div'); labCopy = marker('ri-lab-copy lab-wrap wrap','div');
    labCopy.append(uniqueClone(q('.lab-wrap>.section-line')),uniqueClone(q('.lab-heading')));
    labPaper.append(labCopy); labVeil.append(labPaper); lab.append(labVeil);
    const original = q('svg',footer);
    for (const ink of ['c','m','y']) { const el = uniqueClone(original); el.classList.add('ri-footer-ghost'); el.dataset.ink = ink; el.setAttribute('focusable','false'); footer.insertBefore(el,original); footerGhosts.push(el); }
  }
  // Wrappers exist only for the short headline animation; the original markup
  // is restored on completion, interruption, focus and preference changes.
  function wrapHeading(rec) {
    const el = rec.el, original = el.innerHTML, before = el.getBoundingClientRect();
    const groups = [[]];
    for (const node of [...el.childNodes]) {
      if(node.nodeType===1 && node.tagName==='BR') groups.push([]);
      else groups[groups.length-1].push(node.cloneNode(true));
    }
    const fragment = document.createDocumentFragment();
    groups.forEach((nodes,i) => {
      const mask = document.createElement('span'), line = document.createElement('span');
      mask.className = 'ri-mask'; line.className = 'ri-line'; line.style.setProperty('--ri-line-delay',i*100+'ms');
      line.append(...nodes); mask.append(line); fragment.append(mask);
    });
    el.replaceChildren(fragment);
    const after = el.getBoundingClientRect();
    if(Math.abs(before.height-after.height)>1.5 || Math.abs(before.width-after.width)>1.5) {
      el.innerHTML = original; el.classList.add('ri-simple-heading'); return;
    }
    rec.original = original;
    const em = q('em',el);
    if(em && em.getClientRects().length===1) {
      em.classList.add('ri-em'); const label = em.textContent;
      for(const ink of ['c','m']) {const ghost=marker('ri-em-ghost');ghost.textContent=label;em.append(ghost);}
    }
  }
  function complete(rec) {
    if (!rec) return;
    clearTimeout(rec.timer); rec.timer = undefined;
    observer?.unobserve(rec.el);
    if(rec.original!==undefined) { rec.el.innerHTML=rec.original; rec.original=undefined; }
    rec.el.classList.remove('ri-wait','ri-play','ri-simple-heading');
    rec.el.style.removeProperty('--ri-delay');
    rec.state='done';
  }
  function play(rec) {
    if(!active || !rec || rec.state!=='waiting') return;
    observer.unobserve(rec.el);
    // Card stagger is per actual responsive row; each card must enter view itself.
    let delay=rec.delay||0;
    if(rec.kind==='card') {
      const grid=rec.el.parentElement, cols=getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length;
      delay=(rec.index%Math.max(1,cols))*120;
    }
    rec.el.style.setProperty('--ri-delay',delay+'ms');
    if(rec.kind==='heading') wrapHeading(rec);
    rec.state='playing'; rec.el.classList.remove('ri-wait'); rec.el.classList.add('ri-play');
    const lifetime = {rule:570,fade:340,rise:480,heading:1040,card:950,static:580}[rec.kind];
    rec.timer=setTimeout(()=>complete(rec),lifetime+delay+50);
  }
  function arm(el,kind,delay=0,index=0) {
    if(!el || records.has(el)) return;
    const rec={el,kind,delay,index,state:'done'}; records.set(el,rec); el.classList.add('ri-'+kind);
    const rect=el.getBoundingClientRect();
    // Never hide anything that has already appeared at startup or a restored scroll position.
    if(rect.top<innerHeight-2 || !rect.width || !rect.height) return;
    rec.state='waiting'; el.classList.add('ri-wait'); observer.observe(el);
  }
  function staticPlates() {
    if(sceneGate.matches) { for(const el of all('.static-plates figure')) {complete(records.get(el));records.delete(el);el.classList.remove('ri-static');} return; }
    all('.static-plates figure').forEach((el,i)=>arm(el,'static',i*60));
  }
  function prepare() {
    observer=new IntersectionObserver(entries=>{for(const entry of entries) if(entry.isIntersecting) play(records.get(entry.target));},{rootMargin:'0px 0px -5% 0px',threshold:.01});
    arm(q('.intro'),'rule'); arm(q('.intro .chapter'),'fade'); arm(q('#intro-title'),'heading'); arm(q('.intro-content>p:not(.note)'),'rise',80); arm(q('.intro-content>.note'),'fade',100);
    arm(q('#archive>.section-line'),'rule'); arm(q('#archive>.section-line>span:first-child'),'fade'); arm(q('#archive>.section-line>span:nth-child(2)'),'fade',80); arm(q('#archive-title'),'heading'); arm(q('.archive-heading p'),'rise',80);
    all('.archive-grid>.specimen').forEach((el,i)=>arm(el,'card',0,i));
    arm(q('.closing>.section-line'),'rule'); arm(q('.closing>.section-line>span:first-child'),'fade'); arm(q('.closing>.section-line>span:nth-child(2)'),'fade',80); arm(q('#closing-title'),'heading'); arm(q('.closing-main>.outline-button'),'rise',80);
    arm(q('.closing-grid'),'rule'); all('.closing-grid>span,.closing-grid>a').forEach((el,i)=>arm(el,'fade',i*60));
    staticPlates();
  }
  function measure() {
    if(!active) return;
    const a=lab.getBoundingClientRect(), g=labGrid.getBoundingClientRect();
    labHeaderHeight=Math.max(0,g.top-a.top);
    labVeil.style.height=labHeaderHeight+'px';
    measureLabels(); lastFeed=lastWipe=lastFooter=undefined; schedule();
  }
  function finishInteractive(target) {
    if(!active || !(target instanceof Element)) return;
    for(const rec of records.values()) if(rec.state!=='done' && rec.el.contains(target)) complete(rec);
    if(target.closest('#lab')) {labLocked=true;schedule();}
  }
  function frame() {
    raf=0; if(!active || document.hidden) return;
    // Read geometry together; then write only the changing decorative layers.
    const vh=innerHeight, hr=hero.getBoundingClientRect(), lr=lab.getBoundingClientRect(), fr=footer.getBoundingClientRect();
    const cr=caption.getBoundingClientRect();
    const heroBusy=root.classList.contains('register-hero-playing')||root.classList.contains('register-hero-pending');
    const mobile=innerWidth<=760;
    const feed=heroBusy?0:-Math.round(clamp(-hr.top/Math.max(1,hr.height*.65))*(mobile?16:32)*100)/100;
    if(feed!==lastFeed) {lastFeed=feed;if(feed){hero.dataset.riFeed='';hero.style.setProperty('--ri-feed',feed+'px');}else{delete hero.dataset.riFeed;hero.style.removeProperty('--ri-feed');}}
    if(!captionDone && !heroBusy && scrollY>20 && cr.top<vh && cr.bottom>0) {captionDone=true;caption.classList.add('ri-caption-play');setTimeout(()=>caption.classList.remove('ri-caption-play'),650);}
    if(lr.top>=vh+30) labLocked=false;
    const range=Math.max(1,Math.min(vh*.6,labHeaderHeight+vh*.08));
    const wipe=labLocked||lr.top<=0||vh-lr.top>=range-1?1:clamp((vh-lr.top)/range);
    if(wipe!==lastWipe) {lastWipe=wipe;const offset=Math.round(wipe*labHeaderHeight*100)/100;labPaper.style.setProperty('--ri-wipe',-offset+'px');labCopy.style.setProperty('--ri-wipe-counter',offset+'px');if(wipe<1&&lr.top<vh&&lr.bottom>0)labVeil.dataset.riActive='';else delete labVeil.dataset.riActive;}
    // The full wordmark must be in register when the page reaches its bottom.
    const footerP=fr.bottom<=vh+1?1:clamp((vh-fr.top)/Math.max(1,Math.min(fr.height,vh*.5)));
    if(footerP!==lastFooter) {
      lastFooter=footerP;const activeFooter=footerP>0&&footerP<1;const motion=activeFooter?1-footerP:0;const opacity=activeFooter?clamp((1-footerP)/.22):0;
      const scale=innerWidth/1440;
      footerGhosts.forEach((el,i)=>{if(activeFooter)el.dataset.riActive='';else delete el.dataset.riActive;const [x,y]=[[-23,-8],[18,10],[-6,20]][i];css(el,{'--ri-footer-x':(x*scale*motion).toFixed(2)+'px','--ri-footer-y':(y*scale*motion).toFixed(2)+'px','--ri-footer-opacity':opacity.toFixed(4)});});
    }
  }
  function schedule(){if(active&&!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
  function onVisibility(){if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else schedule();}
  function onHash(){ if(location.hash==='#lab')labLocked=true;schedule(); }
  function enable(){
    if(active || !preference.matches || !('IntersectionObserver' in window)) return;
    try {addDecorations();active=true;root.classList.add('ri-ready');prepare();measure();onHash();}
    catch(error){disable();console.warn('REGISTER motion enhancement disabled:',error);}
  }
  function disable(){
    active=false;root.classList.remove('ri-ready');observer?.disconnect();
    for(const rec of records.values())complete(rec);records.clear();
    if(raf)cancelAnimationFrame(raf);raf=0;
    delete hero.dataset.riFeed;hero.style.removeProperty('--ri-feed');caption.classList.remove('ri-caption-play');
    if(labVeil)delete labVeil.dataset.riActive;
    footerGhosts.forEach(el=>{delete el.dataset.riActive;el.style.removeProperty('--ri-footer-opacity');});
    lastFeed=lastWipe=lastFooter=undefined;
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',measure,{passive:true});
  document.addEventListener('visibilitychange',onVisibility);
  window.addEventListener('hashchange',onHash);
  document.addEventListener('focusin',e=>finishInteractive(e.target));
  document.addEventListener('pointerdown',e=>finishInteractive(e.target),{passive:true});
  // Re-measure once the original font gate finishes; never restart Phase 1.
  const phaseWatch=new MutationObserver(schedule);phaseWatch.observe(root,{attributes:true,attributeFilter:['class']});
  preference.addEventListener('change',()=>preference.matches?enable():disable());
  sceneGate.addEventListener('change',()=>{if(active){staticPlates();measure();}});
  enable();
})();
