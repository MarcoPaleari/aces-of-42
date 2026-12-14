var CampaignMenu=(()=>{
  const el=id=>document.getElementById(id);
  const modal=el('campaignFrontModal'), front=el('frontSelect'), options=el('campaignOptions');
  const missions=CAMPAIGN_MISSIONS.filter(m=>!m.isTestScenario);
  const keyOf=m=>String(CAMPAIGN_MISSIONS.indexOf(m));
  const title=m=>m.title.replace(/^[\dIVX-]+\.\s*/,'');
  const preference='aces.front.v1';
  let started=false, target;
  try { front.value=localStorage.getItem(preference)==='axis'?'axis':'allied'; } catch {}
  el('campaignArt').src=el('chapterOneArt').src;

  // Older saves can have gaps because every mission used to be selectable.
  function progression(){
    const won=m=>MissionRuntime.best(m,'allied')||MissionRuntime.best(m,'axis');
    let last=missions.length-1;
    while(last>=0 && !won(missions[last]))last--;
    const next=missions[last+1] || missions.slice(1).find(m=>!MissionRuntime.best(m));
    return {last,next,available:m=>m && (m.isTestScenario || missions.slice(0,last+2).includes(m))};
  }
  function hasNext(i){
    const m=CAMPAIGN_MISSIONS[i], next=CAMPAIGN_MISSIONS[i+1];
    return !!(m && next && m.isTestScenario===next.isTestScenario && progression().available(next));
  }
  function close(){
    el('helpMusicSlot').appendChild(el('musicPanel'));
    options.open=false;
    modal.close?.();
    modal.hidden=true;
  }
  function back(){
    if(!started)return;
    close();
  }
  function launch(key){
    if(modal.hidden || (key!=='procedural' && !progression().available(CAMPAIGN_MISSIONS[key])))return;
    try {
      initGame(key);
      if(!started) requestAnimationFrame(gameLoop);
      started=true;
      close();
    } catch(error) {
      options.open=false;
      el('campaignStartError').textContent='Impossibile avviare: '+error.message;
    }
  }
  function part(tag,text){
    const node=document.createElement(tag);
    node.textContent=text;
    return node;
  }
  function stars(m){
    const n=MissionRuntime.best(m);
    const node=part('span','★'.repeat(n)+'☆'.repeat(3-n));
    node.className='campaign-stars';
    node.setAttribute('aria-label',n+' stelle su 3');
    return node;
  }
  function draw(){
    const {last,next,available}=progression();
    const [school,...acts]=missions;
    target=next || acts[0] || school;
    el('frontName').textContent=front.value==='axis'?'Asse':'Alleati';
    el('campaignStatus').textContent=!next?'Campagna completata':last<0?'Addestramento · Cieli d’Europa':'Prossima missione';
    el('campaignTarget').textContent=title(target);
    el('campaignPlay').textContent=(!next?'Rigioca dall’inizio':last<0?'Inizia campagna':'Continua campagna')+'  →';
    el('campaignSchool').replaceChildren(title(school)+'  ',stars(school));
    const scores=acts.map(m=>MissionRuntime.best(m));
    el('campaignTotals').textContent=scores.filter(Boolean).length+'/'+acts.length+' vinte  ·  '+scores.reduce((a,b)=>a+b,0)+'/'+acts.length*3+' ★';
    const list=el('campaignActs');
    list.replaceChildren();
    for(const chapter of CHAPTERS){
      const heading=part('h2','');
      heading.appendChild(part('span',chapter.period.split('·')[0]));
      heading.appendChild(part('strong',chapter.title));
      list.appendChild(heading);
      const grid=part('div','');
      grid.className='mission-grid';
      for(const m of acts.filter(m=>chapter.missions.includes(m.id))){
        const button=part('button','');
        button.disabled=!available(m);
        const label=m.title.split('.')[0];
        button.appendChild(part('small',label+(button.disabled?' · Bloccata':m===next?' · Prossima':'')));
        button.appendChild(part('b',title(m)));
        button.appendChild(stars(m));
        if(m===next)button.setAttribute('aria-current','step');
        button.onclick=()=>launch(keyOf(m));
        grid.appendChild(button);
      }
      list.appendChild(grid);
    }
  }
  function open(){
    el('campaignMusicSlot').appendChild(el('musicPanel'));
    el('campaignStartError').textContent='';
    el('campaignBack').hidden=!started;
    el('quickControls').classList.remove('mobile-open');
    el('mobileMenuBtn').setAttribute('aria-expanded','false');
    draw();
    modal.hidden=false;
    if(!modal.open)modal.showModal?.();
    modal.scrollTop=0;
    el('campaignPlay').focus({preventScroll:true});
  }
  front.onchange=()=>{
    try { localStorage.setItem(preference,front.value); } catch {}
    draw();
    options.open=false;
  };
  for(const id of ['openMissions','briefingMissions','introMissions','resultMissions'])el(id).onclick=open;
  el('campaignPlay').onclick=()=>launch(keyOf(target));
  el('campaignSchool').onclick=()=>launch(keyOf(missions[0]));
  el('campaignBack').onclick=back;
  modal.addEventListener('cancel',e=>{e.preventDefault();if(options.open)options.open=false;else back();});
  modal.addEventListener('click',e=>{if(!options.contains(e.target))options.open=false;});
  for(const m of [...CAMPAIGN_MISSIONS.filter(m=>m.isTestScenario),null]){
    const button=part('button',m?m.title:'∞ Settore casuale');
    button.onclick=()=>launch(m?keyOf(m):'procedural');
    el('campaignTrials').appendChild(button);
  }
  return {open,launch,hasNext};
})();
