/* Colonna sonora locale. Le preferenze 0 e 1 restano compatibili con le versioni precedenti. */
var CampaignMusic=(()=>{
  const el=id=>document.getElementById(id);
  const control=el('musicControl'),volume=el('musicVolume'),now=el('musicNow');
  // La compensazione di volume è applicata solo durante la riproduzione.
  const tracks=[
    {id:'prelude',title:'Impact Prelude',mood:'Attesa',gain:.91},
    {id:'andante',title:'Impact Andante',mood:'Riflessione',gain:.9},
    {id:'1',title:'Evil March',mood:'Minaccia',gain:.57},
    {id:'movement',title:'Movement Proposition',mood:'Azione',gain:.5},
    {id:'0',title:'Heroic Age',mood:'Trionfo',gain:.52},
    {id:'mourning',title:'Mourning Song',mood:'Lutto',gain:1}
  ];
  for(const t of tracks){
    t.label=t.title+' · '+t.mood;
    const opt=document.createElement('option');
    opt.value=t.id;opt.textContent=t.label;control.appendChild(opt);
  }
  const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
  const save=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
  const initial=read('aces.music','auto');
  control.value=['off','shuffle',...tracks.map(t=>t.id)].includes(initial)?initial:'auto';
  volume.value=read('aces.musicVolume','35');
  const audio=new Audio();
  audio.preload='none';
  let current=null,stage='andante',playlist=0,level=1,ducked=false,restoreTimer,revision=0,retry=false;
  function mix(){
    audio.volume=Math.max(0,Math.min(1,Number(volume.value)/100*level*(current?.gain??1)*(ducked ? .28 : 1)));
  }
  function fade(to,duration,token,done){
    const from=level,start=performance.now();
    function frame(time){
      if(token!==revision)return;
      const t=Math.max(0,Math.min(1,(time-start)/duration));
      level=from+(to-from)*t;
      mix();
      if(t<1)requestAnimationFrame(frame);
      else done?.();
    }
    requestAnimationFrame(frame);
  }
  function play(){
    retry=false;
    const token=revision;
    audio.play()?.catch(()=>{
      if(token!==revision)return;
      retry=true;
      now.textContent='Audio in pausa · Tocca per riprovare';
    });
    now.textContent=current.label;
  }
  function select(){
    const mode=control.value;
    const token=++revision;
    if(mode==='off'){
      retry=false;audio.pause();now.textContent='Musica disattivata';return;
    }
    const next=mode==='shuffle'?tracks[playlist]:tracks.find(t=>t.id===(mode==='auto'?stage:mode));
    audio.loop=mode!=='shuffle';
    function start(){
      if(current!==next){
        current=next;
        audio.src='assets/music/'+next.title.toLowerCase().replaceAll(' ','-')+'.mp3';
      }
      level=0;mix();play();fade(1,950,token);
    }
    if(!current||audio.paused||audio.ended||retry)start();
    else if(current!==next)fade(0,550,token,start);
    else fade(1,350,token);
  }
  function cue(id){
    if(stage===id)return;
    stage=id;
    if(control.value==='auto')select();
  }
  function forMission(){
    stage='andante';
    select();
  }
  function turn(s){
    // Valuta solo a turno concluso. Il replay e gli ordini non riavviano il brano.
    if(stage==='movement')return;
    if(s.lastAirEngagementTurn>0 || [...s.planes,...s.groundUnits].some(u=>u.hp<u.maxHp))cue('movement');
    else if(stage!=='1')cue('prelude');
  }
  function radio(alert){
    if(alert && (stage==='andante'||stage==='prelude'))cue('1');
    clearTimeout(restoreTimer);
    ducked=true;mix();
    restoreTimer=setTimeout(()=>{ducked=false;mix();},950);
  }
  control.addEventListener('change',()=>{save('aces.music',control.value);select();});
  volume.addEventListener('input',()=>{mix();save('aces.musicVolume',volume.value);});
  audio.addEventListener('ended',()=>{
    if(control.value!=='shuffle')return;
    playlist=(playlist+1)%tracks.length;
    select();
  });
  document.addEventListener('pointerdown',()=>{if(retry)play();});
  return {forMission,turn,radio,result:won=>cue(won?'0':'mourning')};
})();
