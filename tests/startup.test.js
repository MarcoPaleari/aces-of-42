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
 const document={getElementById:node,createElement:()=>node('created'+next++),querySelectorAll:()=>[],addEventListener:noop,body:node('body')};
 const context={console,document,window:{addEventListener:noop,devicePixelRatio:1,innerWidth:800,innerHeight:600},Image:class{},Audio:class{addEventListener(){}},localStorage:{getItem:()=>null,setItem:noop},requestAnimationFrame:noop,setTimeout:noop,performance:{now:()=>0},Math};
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
