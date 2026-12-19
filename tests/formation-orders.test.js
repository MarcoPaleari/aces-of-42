import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
test('group orders use visible positions and skip autonomous aircraft',()=>{
 const handlers={}; const el={hidden:false,innerHTML:'',style:{},addEventListener:(n,f)=>handlers[n]=f,querySelector:()=>({value:'enemy'})};
 const player=(id,x,autonomous=false)=>({id,name:id,team:'player',alive:true,x,y:0,angle:0,autonomous});
 const a=player('a',0), b=player('b',20), auto=player('auto',40,true);
 const enemy={id:'enemy',name:'Enemy',team:'enemy',alive:true,x:500,y:0,angle:0,get plan(){throw Error('private enemy plan');}};
 const state={planes:[a,b,auto,enemy],phase:'planning',currentMissionKey:'12',currentMissionData:{},selectedPlaneId:'a'};
 const ctx={state,pushGroupSnapshot:()=>{},document:{getElementById:()=>el},computeFlightPlan:(p,x,y)=>({endX:x,endY:y})};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/formation-orders.js','utf8'),ctx);
 const f=ctx.FormationOrders;f.connect();f.init();f.refresh();assert(!el.innerHTML.includes('data-plane="auto"'));
 for(const id of ['a','b'])handlers.change({target:{dataset:{plane:id},checked:true}});
 handlers.click({target:{dataset:{action:'follow'}}});a.plan={endX:100,endY:20};assert.equal(f.follow(a),true);assert.equal(b.plan.endX,120);assert.equal(auto.plan,undefined);
 handlers.click({target:{dataset:{action:'pincer'}}});assert.equal(a.customPlanned,true);assert.equal(b.customPlanned,true);
});


test('group controls and event handlers are disabled for IV-1',()=>{
 const h={},el={hidden:false,innerHTML:'',addEventListener:(n,f)=>h[n]=f,querySelector:()=>({value:'e'})};
 const a={id:'a',team:'player',alive:true},b={id:'b',team:'player',alive:true},state={planes:[a,b],phase:'planning',currentMissionKey:'16',currentMissionData:{},currentObjective:{type:'overlord'},selectedPlaneId:'a'};
 const ctx={state,document:{getElementById:()=>el},computeFlightPlan:()=>{throw Error('disabled');}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/formation-orders.js','utf8'),ctx);
 const f=ctx.FormationOrders;f.connect();f.refresh();assert.equal(el.hidden,true);h.change({target:{dataset:{plane:'a'},checked:true}});h.click({target:{dataset:{action:'toggle'}}});assert.equal(f.follow(a),false);assert.equal(f.snapshot(a),false);assert.equal(a.plan,undefined);
});
