/* Colonna sonora locale. Le preferenze 0 e 1 restano compatibili con le versioni precedenti. */
var CampaignMusic=(()=>{
  const el=id=>document.getElementById(id);
  const control=el('musicControl'),volume=el('musicVolume'),now=el('musicNow');
  // La compensazione di volume è applicata solo durante la riproduzione.
  const tracks=[
    {id:'hills',title:'Majestic Hills',mood:'Riflessione',gain:.93},
    {id:'andante',title:'Impact Andante',mood:'Riflessione',gain:.9},
    {id:'intrepid',title:'Intrepid',mood:'Attesa',gain:1.3},
    {id:'prelude',title:'Impact Prelude',mood:'Attesa',gain:.91},
    {id:'descent',title:'The Descent',mood:'Minaccia',gain:.58},
    {id:'1',title:'Evil March',mood:'Minaccia',gain:.57},
    {id:'armies',title:'Five Armies',mood:'Azione',gain:.4},
    {id:'movement',title:'Movement Proposition',mood:'Azione',gain:.5},
    {id:'fanfare',title:'Fanfare for Space',mood:'Trionfo',gain:.48},
    {id:'0',title:'Heroic Age',mood:'Trionfo',gain:.52},
    {id:'piano',title:'Heartbreaking',mood:'Lutto',gain:2.4},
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
  // Finestre di riproduzione in secondi, solo in modalità automatica.
  const cuts={
    hills:[1.78,48],andante:[5.3,53],intrepid:[9.6,36],prelude:[0,59],
    descent:[.55,36],'1':[7.3,36],armies:[14.2,70],movement:[1.65,50],
    fanfare:[51.05,56.15],'0':[85.25,90.45],piano:[1.24,6.35],mourning:[.91,6.1]
  };
  const peaks={descent:[18.9,51],'1':[28.3,58]};
  const last=new Map(),mission=new Map();
  const key=mood=>'aces.lastMusic.'+mood;
  let stage='Riflessione',playlist=0,active=null,outgoing=null,ducked=false,restoreTimer,fadeGain=1,fadeEpoch=0;
  let contactTurn=0,launched=false,previous=new Map(),quietTurns=0,peakUntil=0;
  function automatic(){
    if(mission.has(stage))return mission.get(stage);
    const pool=tracks.filter(t=>stage==='Pericolo'?peaks[t.id]:t.mood===stage);
    const previous=last.get(stage)??read(key(stage),null);
    const next=pool[(pool.findIndex(t=>t.id===previous)+1)%pool.length];
    return next===active?.track ? pool.find(t=>t!==next)||next : next;
  }
  function mix(){
    for(const layer of [active,outgoing]){
      if(!layer)continue;
      const base=Math.min(1,Number(volume.value)/100*layer.gain);
      layer.audio.volume=base*layer.level*(ducked ? .28 : 1)*fadeGain;
    }
  }
  function stop(layer){
    if(!layer)return;
    layer.finished=true;
    layer.audio.pause();
  }
  function finish(layer){
    if(layer!==active||layer.finished)return;
    stop(layer);
    if(layer.final){now.textContent='';return;}
    if(layer.mode==='auto')mission.delete(stage);
    if(layer.mode==='shuffle')playlist=(playlist+1)%tracks.length;
    select();
  }
  function transition(layer){
    if(layer!==active||layer.finished||layer.started)return;
    layer.started=true;
    if(layer.mode==='auto'){
      mission.set(stage,layer.track);
      last.set(stage,layer.track.id);
      save(key(stage),layer.track.id);
    }
    const start=performance.now(),from=outgoing?.level||0;
    const duration=layer.final?320:outgoing?1550:300;
    function frame(time){
      if(layer!==active||layer.finished)return;
      const t=Math.max(0,Math.min(1,(time-start)/duration));
      if(outgoing)outgoing.level=from*Math.cos(t*Math.PI/2);
      layer.level=Math.sin(t*Math.PI/2);
      mix();
      if(t<1)requestAnimationFrame(frame);
      else {stop(outgoing);outgoing=null;}
    }
    requestAnimationFrame(frame);
  }
  function play(layer){
    layer.retry=false;
    now.textContent=layer.label;
    layer.audio.play()?.catch(()=>{
      if(layer!==active||layer.finished)return;
      layer.retry=true;
      now.textContent='Audio in pausa · Tocca per riprovare';
    });
  }
  function select(){
    const mode=control.value;
    if(mode==='off'){
      stop(active);stop(outgoing);active=outgoing=null;
      now.textContent='Musica disattivata';return;
    }
    const track=mode==='auto'?automatic():mode==='shuffle'?tracks[playlist]:tracks.find(t=>t.id===mode);
    const mood=mode==='auto'?stage:track.mood;
    if(active?.track===track&&active.mode===mode&&active.mood===mood&&!active.finished)return;
    // Un nuovo evento durante la dissolvenza conserva la voce più udibile.
    if(outgoing && outgoing.level>(active?.level||0))stop(active);
    else {stop(outgoing);outgoing=active?.finished?null:active;}
    const audio=new Audio();
    const cut=mode==='auto'?(stage==='Pericolo'?peaks:cuts)[track.id]:null;
    const final=!!cut && (stage==='Trionfo'||stage==='Lutto');
    // Le code orchestrali sono più forti della media dei rispettivi MP3.
    const gain=cut?({fanfare:.29,'0':.39,armies:.48,intrepid:1.55}[track.id]??track.gain):track.gain;
    const layer=active={audio,track,mode,mood,final,level:0,gain,label:track.title+' · '+mood};
    audio.volume=0;
    audio.loop=!cut&&mode!=='shuffle';
    audio.addEventListener('playing',()=>transition(layer));
    audio.addEventListener('ended',()=>finish(layer));
    if(cut)audio.addEventListener('timeupdate',()=>{
      if(layer!==active||layer.finished||!layer.started)return;
      const left=cut[1]-audio.currentTime;
      if(final){
        if(left<=0)finish(layer);
        else if(left<1.1){layer.level=left/1.1;mix();}
      }else if(left<=1.55)finishSegment();
    });
    audio.src='assets/music/'+track.title.toLowerCase().replaceAll(' ','-')+'.mp3';
    if(cut)audio.currentTime=cut[0];
    play(layer);
  }
  function finishSegment(){
    // Mantiene in riproduzione la coda fino a quando il nuovo MP3 è pronto.
    mission.delete(stage);
    select();
  }
  function cue(mood){
    if(stage===mood)return;
    stage=mood;
    if(control.value==='auto')select();
  }
  function forMission(){
    fadeEpoch++;fadeGain=1;launched=false;contactTurn=quietTurns=peakUntil=0;previous.clear();mission.clear();
    stage='Riflessione';
    select();
  }
  const units=s=>[...s.planes,...s.groundUnits];
  function launch(s){
    if(launched)return;
    launched=true;
    previous=new Map(units(s).map(u=>[u.id,u.hp]));
    cue('Attesa');
  }
  function observe(s,turn=s.turn){
    let contact=s.lastAirEngagementTurn===turn&&turn>0,critical=false;
    for(const u of units(s)){
      if(previous.get(u.id)>u.hp){
        contact=true;
        if(u.team==='player'&&u.hp<=u.maxHp*.35)critical=true;
      }
      previous.set(u.id,u.hp);
    }
    if(critical)peakUntil=turn+1;
    if(!contact)return;
    contactTurn=turn;
    cue(turn<=peakUntil?'Pericolo':'Azione');
  }
  function turn(s){
    const ended=s.turn-1;
    observe(s,ended);
    quietTurns=contactTurn===ended?0:quietTurns+1;
    if(quietTurns>=2||stage==='Trionfo')cue('Attesa');
  }
  function radio(alert){
    if(alert&&(stage==='Riflessione'||stage==='Attesa')){
      quietTurns=0;
      cue('Minaccia');
    }
    clearTimeout(restoreTimer);ducked=true;mix();
    restoreTimer=setTimeout(()=>{ducked=false;mix();},950);
  }
  function epilogue(){const start=performance.now(),from=fadeGain,epoch=++fadeEpoch;function frame(t){if(epoch!==fadeEpoch)return;fadeGain=from*Math.max(0,1-(t-start)/1200);mix();if(fadeGain>0)requestAnimationFrame(frame);}requestAnimationFrame(frame);}
  control.addEventListener('change',()=>{save('aces.music',control.value);select();});
  volume.addEventListener('input',()=>{mix();save('aces.musicVolume',volume.value);});
  document.addEventListener('pointerdown',()=>{if(active?.retry)play(active);});
  return {forMission,launch,observe,turn,radio,epilogue,result:won=>cue(won?'Trionfo':'Lutto')};
})();
