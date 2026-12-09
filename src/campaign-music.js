/* Two original, short procedural themes. Audio starts only after user input. */
(() => {
  const control = document.getElementById('musicControl');
  const volume = document.getElementById('musicVolume');
  const themes = [
    [0,4,7,12,11,7,4,2,0,4,7,9,7,4,2,-1],
    [0,3,7,10,7,3,2,0,-2,2,5,9,7,5,3,2]
  ];
  let context, timer, note=0, track=0;
  function tone(semitone,level,duration){
    const now=context.currentTime, osc=context.createOscillator(), gain=context.createGain();
    osc.type='triangle';osc.frequency.value=220*Math.pow(2,semitone/12);
    const amplitude=Math.max(0.0001,Number(volume.value)/100*level);
    gain.gain.setValueAtTime(0.0001,now);gain.gain.exponentialRampToValueAtTime(amplitude,now+0.05);gain.gain.exponentialRampToValueAtTime(0.0001,now+duration);
    osc.connect(gain);gain.connect(context.destination);osc.start(now);osc.stop(now+duration+0.02);
  }
  function play(){
    if(!context||context.state!=='running')return;
    const melody=themes[track];tone(melody[note%melody.length],0.07,0.42);
    if(note%4===0)tone(melody[note%melody.length]-12,0.035,0.8);
    note++;if(note%melody.length===0&&control.value==='shuffle')track=1-track;
  }
  control.addEventListener('change',()=>{
    clearInterval(timer);timer=null;
    if(control.value==='off')return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){control.value='off';return;}
    if(!context)context=new Audio();
    context.resume();track=control.value==='shuffle'?Math.floor(Math.random()*themes.length):Number(control.value);note=0;
    timer=setInterval(play,450);
  });
})();
