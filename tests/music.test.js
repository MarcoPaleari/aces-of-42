import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync('src/campaign-music.js','utf8');
function setup(saved={}){
  const nodes={},frames=[],timers=[],players=[];
  const doc={
    getElementById:id=>nodes[id]??={options:[],appendChild(o){this.options.push(o);},addEventListener(k,f){this[k]=f;}},
    createElement:()=>({}),addEventListener(){}
  };
  let time=0;
  class Player{
    constructor(){players.push(this);this.paused=true;this.currentTime=0;}
    addEventListener(k,f){this['on'+k]=f;}
    play(){this.paused=false;this.onplaying();return Promise.resolve();}
    pause(){this.paused=true;}
  }
  function tick(ms=2000){time+=ms;frames.splice(0).forEach(f=>f(time));}
  const music=vm.runInNewContext(code+';CampaignMusic',{
    document:doc,localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v},Audio:Player,
    requestAnimationFrame:f=>frames.push(f),performance:{now:()=>time},
    setTimeout:f=>timers.push(f),clearTimeout:()=>{timers.length=0;}
  });
  const control=nodes.musicControl;
  function choose(id){control.value=id;control.change();}
  const state={planes:[{id:'p',team:'player',hp:100,maxHp:100}],groundUnits:[],turn:1};
  function turn(contact=false){
    if(contact)state.lastAirEngagementTurn=state.turn;
    state.turn++;music.turn(state);tick();
  }
  return {music,players,control,choose,tick,timers,saved,nodes,state,turn,current:()=>players.at(-1)};
}
test('launch crossfades from the briefing once, reopening orders preserves the track',()=>{
 const {music,players,tick,current,state}=setup();
 assert.equal(players.length,0);music.forMission();tick();
 const intro=current();assert.match(intro.src,/majestic-hills/);assert.ok(intro.currentTime>1);
 music.launch(state);tick(775);assert.match(current().src,/intrepid/);
 assert.ok(intro.volume>0 && current().volume>0);tick();assert.ok(intro.paused);
 music.launch(state);assert.equal(players.length,2);
});
test('recent exchanges, new critical damage and two quiet turns drive tension',()=>{
 const {music,turn,state,current,nodes,players}=setup();
 music.forMission();music.launch(state);music.radio(true);
 assert.match(current().src,/the-descent/);
 turn(true);assert.match(current().src,/five-armies/);
 const n=players.length;turn(true);turn();assert.equal(players.length,n);
 state.planes[0].hp=30;turn();assert.match(nodes.musicNow.textContent,/Pericolo/);
 turn();assert.match(nodes.musicNow.textContent,/Pericolo/);
 turn();assert.match(current().src,/intrepid/);
 turn();assert.match(current().src,/intrepid/);
});
test('both outcomes have immediate short cues that fade and stop without looping',()=>{
 const {music,tick,current,players}=setup();
 for(const win of [true,false,true,false]){
   music.forMission();tick();music.result(win);tick();
   const a=current(),start=a.currentTime;
   assert.ok(start>0&&!a.loop);const n=players.length,level=a.volume;
   a.currentTime=start+4.8;a.ontimeupdate();assert.ok(a.volume<level);
   a.currentTime=start+5.6;a.ontimeupdate();assert.ok(a.paused);assert.equal(players.length,n);
 }
});
test('radio temporarily quiets music and respects the latest volume',()=>{
 const {music,current,nodes,tick,timers}=setup();music.forMission();tick();
 const before=current().volume;music.radio(false);assert.ok(current().volume<before);
 nodes.musicVolume.value='70';nodes.musicVolume.input();timers.pop()();assert.equal(current().volume,2*before);
});
test('off cancels both players during a fade and survives reload',()=>{
 const {music,choose,tick,players,saved,state}=setup();
 music.forMission();tick();music.launch(state);tick(200);choose('off');tick();
 music.result(true);assert.ok(players.every(a=>a.paused));assert.equal(players.length,2);
 const next=setup(saved);next.music.forMission();assert.equal(next.players.length,0);
});
test('manual selections keep the full local files, including legacy preferences',()=>{
 const {music,control,choose,tick,current}=setup({'aces.music':'2'});
 assert.equal(control.value,'auto');assert.equal(control.options.length,12);
 for(const opt of control.options){
   choose(opt.value);tick();const a=current();assert.ok(existsSync(a.src),a.src);
   music.result(false);tick();assert.equal(current(),a);assert.ok(a.loop);assert.equal(a.currentTime,0);
 }
 const old=setup({'aces.music':'1'});old.music.forMission();assert.match(old.current().src,/evil-march/);
 choose('shuffle');tick();const first=current();first.onended();tick();assert.notEqual(first.src,current().src);
});
test('a long wait alternates excerpts within the mood and reload preserves the rotation',()=>{
 const saved={},x=setup(saved);x.music.forMission();x.tick();
 const a=x.current();a.currentTime=47;a.ontimeupdate();x.tick();
 assert.match(x.current().src,/impact-andante/);assert.ok(a.paused);
 const y=setup(saved);y.music.forMission();assert.match(y.current().src,/majestic-hills/);
});
test('fast changes keep at most two playing layers and obsolete callbacks cannot restart them',()=>{
 const {music,players,tick,state}=setup();music.forMission();tick();music.launch(state);
 music.result(true);tick(100);music.forMission();tick();
 players[0].onended();players[1].ontimeupdate();
 assert.equal(players.filter(a=>!a.paused).length,1);assert.equal(players.length,4);
});

test('contact affects the live turn immediately and only once, including a later escalation',()=>{
 const {music,state,players,nodes,turn}=setup();
 music.forMission();music.launch(state);state.lastAirEngagementTurn=state.turn;
 music.observe(state);assert.match(nodes.musicNow.textContent,/Azione/);
 const n=players.length;music.observe(state);assert.equal(players.length,n);
 state.planes[0].hp=20;music.observe(state);assert.match(nodes.musicNow.textContent,/Pericolo/);
 turn();turn();assert.match(nodes.musicNow.textContent,/Pericolo/);
 turn();assert.match(nodes.musicNow.textContent,/Attesa/);
});
