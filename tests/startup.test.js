import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function startGame(){
 const nodes={},noop=()=>{};let next=0;
 function node(id){
  if(nodes[id])return nodes[id];
  return nodes[id]={id,value:id==='frontSelect'?'allied':id==='difficultySelect'?'asso':'',hidden:false,style:{},dataset:{},classList:{add:noop,remove:noop,contains:()=>false,toggle:noop},
   addEventListener(event,callback){this['on'+event]=callback;},appendChild:noop,replaceChildren:noop,setAttribute:noop,focus:noop,
   querySelector(selector){return node(id+selector);},getBoundingClientRect:()=>({width:800,height:600,left:0,top:0}),
   getContext:()=>new Proxy({measureText:()=>({width:20}),canvas:{width:800,height:600}},{get:(obj,key)=>key in obj?obj[key]:noop,set:(obj,key,val)=>(obj[key]=val,true)})};
 }
 const document={getElementById:node,createElement:()=>node('created'+next++),querySelector:selector=>({getBoundingClientRect:()=>selector==='header'?{bottom:60}:{top:context.window.innerHeight-130}}),querySelectorAll:()=>[],addEventListener:noop,body:node('body')};
 const context={console,document,getComputedStyle:()=>({getPropertyValue:()=>''}),window:{addEventListener(event,callback){this['on'+event]=callback},devicePixelRatio:1,innerWidth:800,innerHeight:600},Image:class{},Audio:class{addEventListener(){}},localStorage:{getItem:()=>null,setItem:noop},requestAnimationFrame:noop,setTimeout:noop,performance:{now:()=>0},Math};
 context.window.document=document;vm.createContext(context);
 const html=readFileSync('gioco.html','utf8');for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim())vm.runInContext(match[1],context);
 return {nodes,context};
}
for(const [button,front] of [['chooseAllied','allied'],['chooseAxis','axis']])test(`game starts with ${front} before the window load event`,()=>{
 const {nodes,context}=startGame();assert.equal(typeof nodes[button].onclick,'function');nodes[button].onclick();assert.equal(nodes.frontSelect.value,front);assert.equal(nodes.campaignFrontModal.hidden,true);
 assert.equal(vm.runInContext('state.currentMissionData.front',context),front);assert.equal(nodes.briefingModal.hidden,false);
});
test('a failed initialization can be retried without reloading',()=>{
 const {nodes,context}=startGame();vm.runInContext('this.savedInit=initGame; initGame=()=>{throw new Error("test failure")}',context);
 nodes.chooseAllied.onclick();assert.match(nodes.campaignStartError.textContent,/test failure/);assert.notEqual(nodes.campaignFrontModal?.hidden,true);
 vm.runInContext('initGame=this.savedInit',context);nodes.chooseAllied.onclick();assert.equal(nodes.campaignFrontModal.hidden,true);
});

test('switching missions applies map dimensions and restores the default size',()=>{
 const {nodes,context}=startGame();nodes.chooseAllied.onclick();
 vm.runInContext("initGame(String(CAMPAIGN_MISSIONS.findIndex(m=>m.id==='atto2-ritorno')))",context);
 assert.equal(vm.runInContext('MAP_WIDTH',context),3840);assert.equal(vm.runInContext('MAP_HEIGHT',context),2560);
 vm.runInContext("initGame('procedural')",context);assert.equal(vm.runInContext('MAP_WIDTH',context),2560);assert.equal(vm.runInContext('MAP_HEIGHT',context),1920);
 vm.runInContext("initGame('0')",context);assert.equal(vm.runInContext('MAP_WIDTH',context),2560);assert.equal(vm.runInContext('MAP_HEIGHT',context),1920);
});

for(const front of ['allied','axis']) test(`large mission keeps ${front} aircraft and handle visible on mission change and rotation`,()=>{
 const {nodes,context}=startGame();
 context.window.innerWidth=390;context.window.innerHeight=844;context.window.onresize();
 nodes[front==='allied'?'chooseAllied':'chooseAxis'].onclick();
 const check=()=>{
  const points=vm.runInContext('(()=>{const p=getSelectedPlane();return [worldToScreen(p.x,p.y),worldToScreen(p.plan.endX,p.plan.endY)]})()',context);
  for(const p of points){assert.ok(p.x>=29.99 && p.x<=context.window.innerWidth-29.99,`x=${p.x}`);assert.ok(p.y>=89.99 && p.y<=context.window.innerHeight-159.99,`y=${p.y}`)}
  if(context.window.innerWidth<context.window.innerHeight) assert.ok(points[0].x>=49.99 && points[0].x<=context.window.innerWidth-49.99);
  const radar=vm.runInContext('miniRadarRect()',context);
  for(const p of points) assert.ok(p.x<=radar.x-47.99 || p.x>=radar.x+radar.w+47.99 || p.y<=radar.y-47.99 || p.y>=radar.y+radar.h+47.99,`radar overlap: ${JSON.stringify(p)}`);
 };
 vm.runInContext("initGame(String(CAMPAIGN_MISSIONS.findIndex(m=>m.id==='atto2-fuga')))",context);check();
 context.window.innerWidth=844;context.window.innerHeight=390;context.window.onresize();check();
 context.window.innerWidth=390;context.window.innerHeight=844;context.window.onresize();check();
});
