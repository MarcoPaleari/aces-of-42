import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync('gioco.html','utf8');
const start=html.indexOf('    function finishTurnSimulation()');
const end=html.indexOf('    // --- GESTIONE TELECAMERA',start);
assert.ok(start>=0&&end>start,'Turn completion function exists');
const finish=html.slice(start,end);
function evaluateObjective(type,targetAlive,enemiesAlive,playerAlive=true,pending=[]){
  let result=null;
  const state={planes:[{id:'p',team:'player',alive:playerAlive,angle:0},{id:'e',team:'enemy',alive:enemiesAlive,angle:0}],groundUnits:[{id:'target',alive:targetAlive}],currentObjective:{type,targetId:'target'},turn:1,phase:'simulating',undoStack:[],selectedPlaneId:'p',pendingReinforcements:pending};
  const sandbox={state,Reinforcements:{hasEnemyWave:w=>w.some(x=>x.team==='enemy')},deployReinforcements:()=>false,showGameOverModal:(win)=>{result=win?'victory':'defeat'},updateHUD(){},getPlaneStats:()=>({minSpeed:1,maxSpeed:2}),computeFlightPlan:()=>({}),planEnemyTurns(){},showToast(){},Math};
  vm.runInNewContext(`${finish}\nfinishTurnSimulation();`,sandbox);
  return {result,phase:state.phase};
}
test('destroy-ground mission does not finish while target survives',()=>assert.deepEqual(evaluateObjective('destroy_ground',true,false),{result:null,phase:'planning'}));
test('destroying ground target wins even with enemy aircraft alive',()=>assert.deepEqual(evaluateObjective('destroy_ground',false,true),{result:'victory',phase:'gameover'}));
test('losing a protected ground target causes defeat',()=>assert.deepEqual(evaluateObjective('protect_ground',false,true),{result:'defeat',phase:'gameover'}));
test('eliminating enemy aircraft wins a standard mission',()=>assert.deepEqual(evaluateObjective('eliminate_all',true,false),{result:'victory',phase:'gameover'}));
test('enemy reinforcements prevent premature victory',()=>assert.deepEqual(evaluateObjective('eliminate_all',true,false,true,[{team:'enemy',fleet:[{id:'r'}]}]),{result:null,phase:'planning'}));
test('a boss scheduled to arrive is not treated as destroyed',()=>assert.deepEqual(evaluateObjective('assassinate_boss',true,true,true,[{team:'enemy',fleet:[{id:'target'}]}]),{result:null,phase:'planning'}));
