// Offline comparison of scripted orders. Run after npm run build with Playwright and Chrome.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage();
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve('gioco.html')).href);
  await page.evaluate(()=>CampaignMenu.launch('procedural'));
  const ids=process.argv.slice(2).map(Number);
  for(const id of ids.length?ids:[11,12,13,14,15]){
    for(const front of ['allied','axis'])for(const alternate of [false,true]){
      const rows=await page.evaluate(({id,front,alternate})=>{
        function fly(seed){
          let random=seed;
          Math.random=()=>((random=random*16807%2147483647)/2147483647);
          initGame(String(id),front);
          document.getElementById('chapterIntro').hidden=true;
          document.getElementById('launchMissionBtn').click();
          const objective=state.currentObjective;
          const allied=front==='allied';
          let contact=0;
          const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
          function orders(p){
            const targets=state.planes.filter(q=>q.alive&&q.team==='enemy')
              .sort((a,b)=>distance(a,p)-distance(b,p));
            let t=targets[0];
            const bomber=targets.find(q=>objective.bomberIds?.includes(q.id));
            if(id===11){
              const loaded=objective.strikeIds.includes(p.id)&&!p.released;
              if(!allied&&alternate)t=targets.find(q=>objective.strikeIds.includes(q.id)&&!q.released)||t;
              if(allied&&(loaded||p.planeClass==='mosquito')){
                const sites=state.groundUnits.filter(g=>g.alive&&(g.scannedAt==null||!g.decoy));
                const north=p.id==='p1'||p.id==='p3';
                const pair=objective.pairs[north?0:1];
                const sector=sites.filter(g=>pair.includes(g.id));
                t=sector[alternate?1:0]||sector[0]||sites[0]||t;
              }
            }
            if(id===12){
              if(p.planeClass==='b25'){
                t=state.groundUnits[p.id==='p1'?0:alternate?1:2];
                if(!t.alive)t=objective.exit;
              }else if(!allied&&alternate){
                const lead=targets.find(q=>q.id==='p1')||bomber;
                if(lead)t={x:lead.x+240,y:lead.y};
              }
            }
            if(id===13){
              if(p.planeClass==='ju88')t=state.groundUnits[0];
              else if(alternate&&allied)t=bomber||t;
              else if(alternate&&!allied)t={x:1660,y:1140};
            }
            if(id===14&&alternate&&state.turn<=4){
              t={x:1580,y:p.y<1160?825:1495};
            }
            if(id===15){
              if(p.planeClass==='b24'){
                t=alternate&&p.y<800?{x:2120,y:1320}:objective.exit;
                if(p.hp<=p.maxHp-30&&!p.abilityCooldowns.repair)p.activeAbilityId='repair';
              }else if(!allied&&alternate){
                t=targets.find(q=>q.id==='l1')||targets.find(q=>q.id==='l2')||bomber||{x:1100,y:1100};
              }else if(allied&&state.turn<=5)t={x:1500,y:500};
            }
            if(!t)return;
            if(alternate&&!allied&&id===11&&p.planeClass==='bf109'&&!p.abilityCooldowns.overdrive&&distance(p,t)<560){
              p.fireAbilityId='overdrive';
            }
            let plan=computeFlightPlan(p,t.x,t.y);
            // Reject visible collision warnings for both sets of orders.
            if(plan.boundaryHit!==null||plan.terrainHit!==null){
              const stats=getPlaneStats(p);
              const choices=[];
              for(const offset of [-1,-.65,-.3,0,.3,.65,1])for(const speed of [stats.minSpeed,stats.maxSpeed]){
                const a=p.angle+offset*stats.maxTurnAngle;
                const route=computeFlightPlan(p,p.x+speed*Math.cos(a),p.y+speed*Math.sin(a));
                if(route.terrainHit===null&&route.boundaryHit===null)choices.push(route);
              }
              plan=choices.sort((a,b)=>distance(a.p3,t)-distance(b.p3,t))[0]||plan;
            }
            p.plan=plan;
          }
          for(let turn=0;turn<35&&!state.victoryLocked&&state.phase!=='gameover';turn++){
            if(state.phase!=='planning')throw Error('Unexpected phase '+state.phase);
            for(const p of state.planes)if(p.team==='player'&&p.alive)orders(p);
            startTurnSimulation();
            for(let step=0;step<300&&state.phase==='simulating';step++)stepSimulation(1/60);
            contact ||= state.lastAirEngagementTurn;
            for(let j=0;j<10&&!document.getElementById('radioModal').hidden;j++)document.getElementById('radioContinue').click();
          }
          const result=state.victoryLocked?'W':state.phase==='gameover'?'L':'?';
          return [seed,contact,state.turn,result,state.planes.filter(p=>p.escaped).length];
        }
        return [42,73,125].map(fly);
      },{id,front,alternate});
      console.log(id,front,alternate?'B':'A',JSON.stringify(rows));
    }
  }
} finally { await browser.close(); }
