/* MP3 locali: l'audio parte solo dopo un gesto dell'utente, anche su iOS. */
var CampaignMusic=(() => {
  const control=document.getElementById('musicControl'), volume=document.getElementById('musicVolume');
  const tracks=['assets/music/heroic-age.mp3','assets/music/evil-march.mp3'];
  const audio=new Audio(); audio.preload='none';
  let track=-1, started=false, restoreTimer, ducked=false;
  const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
  const save=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
  const initial=read('aces.music','shuffle');
  control.value=['off','0','1','shuffle'].includes(initial)?initial:'shuffle';
  volume.value=read('aces.musicVolume','35');
  function setVolume(){audio.volume=Math.max(0,Math.min(1,Number(volume.value)/100*(ducked ? .28 : 1)));}
  function play(next=false){
    if(control.value==='off'){audio.pause();return;}
    const automatic=control.value==='shuffle';
    const chosen=automatic
      ? (track<0 ? Math.floor(Math.random()*tracks.length) : next ? (track+1)%tracks.length : track)
      : Number(control.value);
    audio.loop=!automatic;
    if(chosen!==track){track=chosen;audio.src=tracks[track];}
    setVolume();
    const promise=audio.play();if(promise?.catch)promise.catch(()=>{});
  }
  control.addEventListener('change',()=>{save('aces.music',control.value);started=true;play();});
  volume.addEventListener('input',()=>{setVolume();save('aces.musicVolume',volume.value);});
  audio.addEventListener('ended',()=>{if(control.value==='shuffle')play(true);else if(control.value!=='off'){audio.currentTime=0;play();}});
  document.addEventListener('pointerdown',event=>{
    if(started||event.target.closest('#musicControl, #musicVolume, #campaignFrontModal'))return;
    started=true;play();
  },{once:false});
  function forMission(){
    started=true;
    play();
  }
  function radio(){
    clearTimeout(restoreTimer);
    ducked=true;setVolume();
    restoreTimer=setTimeout(()=>{ducked=false;setVolume();},950);
  }
  return {forMission,radio};
})();
