import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync('src/campaign-music.js','utf8');
function setup(saved={}){
  const nodes={},handlers={},frames=[],timers=[];
  const doc={
    getElementById:id=>nodes[id]??={options:[],appendChild(o){this.options.push(o);},addEventListener(k,f){this[k]=f;}},
    createElement:()=>({}),addEventListener:(event,fn)=>handlers[event]=fn
  };
  let audio,time=0;
  class Player{
    constructor(){audio=this;this.paused=true;this.plays=0;}
    addEventListener(k,f){this['on'+k]=f;}
    play(){this.paused=false;this.plays++;return Promise.resolve();}
    pause(){this.paused=true;}
  }
  function tick(ms=1000){time+=ms;frames.splice(0).forEach(f=>f(time));}
  const music=vm.runInNewContext(code+';CampaignMusic',{
    document:doc,localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v},Audio:Player,
    requestAnimationFrame:f=>frames.push(f),performance:{now:()=>time},
    setTimeout:f=>timers.push(f),clearTimeout:()=>{timers.length=0;}
  });
  const control=nodes.musicControl;
  function choose(id){control.value=id;control.change();}
  return {music,audio,control,choose,tick,timers,saved,nodes};
}
const quiet={planes:[],groundUnits:[]},contact={...quiet,lastAirEngagementTurn:2};
test('automatic score stays silent until launch, follows events and never restarts between turns',()=>{
  const {music,audio,tick,control}=setup();
  assert.equal(audio.plays,0);assert.equal(control.value,'auto');
  music.forMission();tick();assert.match(audio.src,/impact-andante/);
  music.turn(quiet);tick();tick();assert.match(audio.src,/impact-prelude/);
  music.radio(true);tick();tick();assert.match(audio.src,/evil-march/);
  music.turn(contact);tick();tick();assert.match(audio.src,/movement-proposition/);
  music.turn(contact);music.radio(true);tick();assert.equal(audio.plays,4);
  music.result(true);tick();tick();assert.match(audio.src,/heroic-age/);
  music.turn(contact);tick();tick();assert.match(audio.src,/movement-proposition/);
  music.result(false);tick();assert.match(audio.src,/mourning-song/);
});
test('radio temporarily quiets music and respects the latest volume',()=>{
  const {music,audio,nodes,tick,timers}=setup();
  music.forMission();tick();const before=audio.volume;music.radio(false);
  assert.ok(audio.volume<before);nodes.musicVolume.value='70';nodes.musicVolume.input();
  timers.pop()();assert.equal(audio.volume,2*before);
});
test('turning music off cancels pending fades and the choice survives reload',()=>{
  const {music,choose,tick,audio,saved}=setup();
  music.forMission();tick();music.turn(quiet);tick(200);choose('off');tick();
  music.result(true);assert.ok(audio.paused);assert.equal(audio.plays,1);
  const next=setup(saved);next.music.forMission();assert.equal(next.audio.plays,0);
});
test('manual tracks and legacy settings remain usable and local',()=>{
  const {music,control,choose,tick,audio}=setup({'aces.music':'2'});
  assert.equal(control.value,'auto');assert.equal(control.options.length,6);
  for(const opt of control.options){
    choose(opt.value);tick();tick();const src=audio.src;
    assert.ok(existsSync(src),src);music.turn(contact);music.result(false);tick();
    assert.equal(audio.src,src);assert.ok(audio.loop);
  }
  const old=setup({'aces.music':'1'});old.music.forMission();assert.match(old.audio.src,/evil-march/);
  choose('shuffle');tick();tick();const first=audio.src;audio.onended();tick();assert.notEqual(first,audio.src);
});

test('immediate contact skips the waiting track and repeated orders do not reset playback',()=>{
  const {music,audio,tick}=setup();
  music.forMission();tick();
  music.turn({planes:[],groundUnits:[{hp:90,maxHp:100}]});tick();tick();
  assert.match(audio.src,/movement-proposition/);
  music.turn(quiet);tick();assert.equal(audio.plays,2);
});
