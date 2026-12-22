/* Pianificazione di squadra: proiezione tattica approssimata, non simulazione del combattimento. */
const TEAM_SEARCH_CONFIG = {horizon:2, beamWidth:3, maxNodes:36, choicesPerPlane:3, combinations:3};
function planEnemyTurnsTeam(groupIds=null) {
  const allEnemies=state.planes.filter(p=>p.alive&&!p.autonomous&&p.team==='enemy');
  const finale=state.currentObjective?.type==='finale'&&(!state.victoryLocked||state.finaleOptional)?state.currentObjective:null;
  // Nei grandi scontri ogni gruppo pianifica insieme a un massimo di cinque compagni.
  if(finale&&!groupIds&&allEnemies.length>6){
    const count=Math.ceil(allEnemies.length/6);
    const runners=allEnemies.filter(p=>[...(finale.bomberIds||[]),...(finale.missingIds||[])].includes(p.id));
    const sorted=[...allEnemies].sort((a,b)=>a.y-b.y||a.x-b.x||a.id.localeCompare(b.id));
    const seeds=runners.length>=count?runners.slice(0,count):Array.from({length:count},(_,i)=>sorted[Math.floor(i*sorted.length/count)]);
    const groups=seeds.map(p=>[p]);
    for(const p of sorted.filter(p=>!seeds.includes(p))){
      const available=groups.filter(g=>g.length<6);
      const group=available.reduce((best,g)=>{
        const cost=q=>dist(p.x,p.y,q[0].x,q[0].y)+q.length*100;
        return !best||cost(g)<cost(best)?g:best;
      },null);
      group.push(p);
    }
    for(const group of groups)planEnemyTurnsTeam(new Set(group.map(p=>p.id)));
    return;
  }
  const enemies=groupIds?allEnemies.filter(p=>groupIds.has(p.id)):allEnemies;
  const players=state.planes.filter(p=>p.alive&&p.team==='player');
  if(!enemies.length)return;
  if(!players.length&&!state.currentObjective?.shipIds&&!state.currentObjective?.targetId&&!state.currentObjective?.targetIds&&!state.currentObjective?.exit&&!state.currentObjective?.extractSurvivors&&state.currentObjective?.type!=='battery_hunt')return;
  const difficulty=document.getElementById('difficultySelect').value;
  const ace=difficulty==='barone',advanced=ace||difficulty==='asso';
  // Non copiare né leggere ordini, abilità selezionate o bersagli privati del giocatore.
  const canSee=(observer,contact)=>typeof Clouds==='undefined'||Clouds.visible(observer,contact,state);
  const observedBy=new Map(enemies.map(p=>[p.id,new Set(players.filter(q=>canSee(p,q)).map(q=>q.id))]));
  const visible=players.filter(p=>enemies.some(q=>observedBy.get(q.id).has(p.id))).map(({id,team,planeClass,x,y,angle,hp,maxHp,alive,isBoss,released})=>
    ({id,team,planeClass,x,y,angle,hp,maxHp,alive,isBoss,released}));
  const memory=advanced?TacticalAI.observe(state.currentMissionData||state.planes,state.turn??1,visible):null;
  const initial={enemies:enemies.map(p=>({...p,plan:null,abilityCooldowns:{...p.abilityCooldowns}})),players:visible};
  function forecast(p,offset,depth){
    const confidence=(ace ? 1 : advanced ? .6 : 0)*(depth ? .5 : 1);
    return TacticalAI.predict(p,getPlaneStats(p),memory?.tracks.get(p.id),offset,confidence);
  }
  // Verifica due rotte successive senza consumare abilità: ogni curva usa gli
  // stessi limiti, vento, bordo e poligoni usati durante il turno reale.
  function hasTerrainEscape(plane,plan,depth){
    if(plan.boundaryHit!=null||plan.terrainHit!=null)return false;
    if(depth===0)return true;
    const next={...plane,x:plan.endX,y:plan.endY,angle:plan.endAngle,activeAbilityId:null};
    const stats=getPlaneStats(next);
    for(const turn of [0,-.5,.5,-1,1])for(const distance of [stats.minSpeed,stats.maxSpeed]){
      const angle=next.angle+turn*stats.maxTurnAngle;
      const route=computeFlightPlan(next,next.x+Math.cos(angle)*distance,next.y+Math.sin(angle)*distance);
      if(hasTerrainEscape(next,route,depth-1))return true;
    }
    return false;
  }
  // Finché un settore non è stato fotografato, l'attaccante vede solo le due coordinate.
  const hunt=state.currentObjective?.type==='battery_hunt'?state.currentObjective:null;
  const assignments=new Map();
  if(hunt?.attackerTeam==='enemy'){
    const available=enemies.filter(p=>hunt.strikeIds.includes(p.id)&&!p.released);
    const scouts=enemies.filter(p=>!hunt.strikeIds.includes(p.id));
    const sites=hunt.pairs.map(ids=>ids.map(id=>state.groundUnits.find(g=>g.id===id)));
    function assign(planes,points,loaded){
      if(!planes.length||!points.length)return;
      const d=(p,g)=>dist(p.x,p.y,g.x,g.y);
      const best=planes.flatMap(p=>points.map(g=>({p,g}))).sort((a,b)=>d(a.p,a.g)-d(b.p,b.g))[0];
      assignments.set(best.p.id,{site:best.g,loaded});
      planes.splice(planes.indexOf(best.p),1);
    }
    const open=[];
    for(const pair of sites){
      const known=pair[0].scannedAt!=null;
      const points=known?pair.filter(g=>g.alive&&!g.decoy):pair;
      if(!known)assign(scouts,points,false);
      if(points.length){open.push(...points);assign(available,points,true);}
    }
    if(open.length)while(available.length)assign(available,open,true);
  }
  const mission=state.currentObjective;
  const finaleRunners=new Set([...(finale?.bomberIds||[]),...(finale?.missingIds||[])]);
  const finaleGround=finale?(finale.corridorIds||[]).map(id=>state.groundUnits.find(g=>g.id===id)).filter(g=>g?.alive):[];
  const bridges=mission?.type==='bridges'&&!state.victoryLocked?mission:null;
  const bridgeColumn=bridges?state.groundUnits.find(g=>g.id===bridges.targetId):null;
  const bridgeTargets=bridges?[bridges.targetId,...(bridgeColumn?.bridgeCommitted?[bridgeColumn.bridgeCommitted]:(bridges.bridgeIds||[]))]
    .map(id=>state.groundUnits.find(g=>g.id===id&&g.alive&&!g.arrived)).filter(Boolean):[];
  function bridgePosition(g,turns){
    return g.motion&&typeof Act2World!=='undefined'?{...g,...Act2World.project(g,turns)}:g;
  }
  // Distribuisce le pedine con un obiettivo di superficie fra i bersagli ancora presenti.
  const bridgeAssignments=new Map();
  if(bridges?.attackerTeam==='enemy'){
    const bombers=enemies.filter(p=>getPlaneStats(p).bombRadius>0);
    const usage=new Map();
    for(const p of bombers){
      const target=bridgeTargets.reduce((best,g)=>{
        const cost=q=>{
          const at=bridgePosition(q,1);
          return dist(p.x,p.y,at.x,at.y)+(usage.get(q.id)||0)*650;
        };
        return !best||cost(g)<cost(best)?g:best;
      },null);
      if(target){bridgeAssignments.set(p.id,target.id);usage.set(target.id,(usage.get(target.id)||0)+1);}
    }
  }
  const recon=mission?.type==='recon'&&!state.victoryLocked?mission:null;
  // La squadra conosce soltanto le coordinate dei siti e le foto già raccolte.
  const reconPhotos=new Set(state.reconPhotos||[]);
  const reconSites=recon?(recon.siteIds||[]).map(id=>state.groundUnits.find(g=>g.id===id)).filter(Boolean):[];
  const reconReturning=!!recon&&reconSites.some(g=>reconPhotos.has(g.id)&&g.authentic===true);
  function reconGoal(plane){
    if(reconReturning)return recon.exit;
    const remaining=reconSites.filter(g=>!reconPhotos.has(g.id)&&!(plane.reconVisited||[]).includes(g.id));
    const cost=g=>dist(plane.x,plane.y,g.x,g.y)+150*Math.abs(normalizeAngle(Math.atan2(g.y-plane.y,g.x-plane.x)-plane.angle));
    return remaining.reduce((best,g)=>!best||cost(g)<cost(best)?g:best,null);
  }
  function reconContact(plan,point,radius){
    for(let i=0;i<=16;i++){
      const p=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,i/16);
      if(dist(p.x,p.y,point.x,point.y)<=radius)return true;
    }
    return false;
  }
  function reconStraight(plan,angle){
    return typeof Recon!=='undefined'?Recon.straight(plan):Math.abs(normalizeAngle(plan.endAngle-angle))<=.22;
  }
  const raid=mission?.type==='raid'&&!state.victoryLocked;
  const field=raid&&mission.attackerTeam==='player'?state.groundUnits.find(g=>g.id===mission.targetId&&g.alive):null;
  let orders=new Map();
  const coordField=finale?.runnerTeam==='player'?finale.exit:field;
  if(advanced&&(raid||mission?.type==='eliminate_all'||finale?.runnerTeam==='player'||state.victoryLocked)){
    const bomber=p=>getPlaneStats(p).renderClass==='bomber';
    const fighters=enemies.filter(p=>!bomber(p));
    if(fighters.length>1||raid){
      const guards=raid&&mission.attackerTeam==='enemy'?enemies.filter(bomber):[];
      const contacts=visible.map(p=>({...p,bomber:finale?finaleRunners.has(p.id):bomber(p)}));
      orders=TacticalAI.coordinate(fighters,guards,contacts,coordField,memory.previousOrders);
      for(const [id,order] of orders)if(!observedBy.get(id)?.has(order.target))orders.delete(id);
      memory.orders=orders;
    }
  }
  function candidates(enemy, opponents, depth, squad){
    opponents=opponents.filter(p=>observedBy.get(enemy.id)?.has(p.id)&&canSee(enemy,p));
    const base=getPlaneStats({...enemy,activeAbilityId:null,hangarActionId:null});
    const abilities=TacticalAI.abilityOptions(base.abilities||[],enemy.abilityCooldowns,state.enemyAbilityLimits,enemy.planeClass);
    const hangarActions=state.currentMissionData?.isHangar&&typeof Energy!=='undefined'?
      [null,...Energy.actionOptions(enemy).map(a=>a.id)]:[null];
    const objective=state.currentObjective;
    const invasion=objective?.type==='overlord'&&!state.victoryLocked;
    const barges=invasion?state.groundUnits.filter(g=>g.alive&&!g.arrived&&objective.shipIds.includes(g.id)):[];
    const nearestBarge=barges.sort((a,b)=>dist(enemy.x,enemy.y,a.x,a.y)-dist(enemy.x,enemy.y,b.x,b.y))[0];
    const gliders=invasion?opponents.filter(p=>p.planeClass==='horsa'):[];
    const attackLandings=invasion&&objective.attackerTeam==='enemy';
    const ship=invasion?(base.renderClass==='bomber'||enemy.y>MAP_HEIGHT*.55||!gliders.length?nearestBarge:null):objective?.type==='convoy'&&state.groundUnits.find(g=>g.id===objective.targetId&&g.alive&&!g.arrived);
    // Compare both game pieces at the same fraction of each projected turn.
    function shipAt(t){
      if(!ship?.motion)return ship;
      if(ship.motion.waypoints?.length)return {...ship,...Act2World.project(ship,depth+t)};
      const dx=ship.motion.x-ship.x,dy=ship.motion.y-ship.y,d=Math.hypot(dx,dy);
      const f=d ? Math.min(1,ship.motion.speed*(depth+t)/d) : 0;
      return {...ship,x:ship.x+dx*f,y:ship.y+dy*f};
    }
    const convoyTarget=shipAt(1);
    // Ogni volo rivaluta la distanza dagli approdi aperti.
    const crossing=objective?.type==='crossing';
    const ports=crossing?state.groundUnits.filter(g=>g.alive&&objective.targetIds.includes(g.id)):[];
    const returning=!state.victoryLocked&&crossing&&objective.exit&&objective.targetIds.length-ports.length>=objective.required;
    const fleeing=!state.victoryLocked&&!enemy.reachedRendezvous&&objective?.extractSurvivors&&objective.runnerTeam==='enemy'&&objective.runnerIds.includes(enemy.id);
    const priority=fleeing?objective.rendezvous:returning?(enemy.reachedRendezvous?null:objective.exit):state.victoryLocked?null:ports.sort((a,b)=>dist(enemy.x,enemy.y,a.x,a.y)-dist(enemy.x,enemy.y,b.x,b.y))[0];
    const samples=ship&&base.bombRadius>0 ? Array.from({length:13},(_,i)=>shipAt(i/12)) : null;
    // Le tre ipotesi di volo dipendono solo dallo stato pubblico, non dalla manovra in esame.
    const forecasts=[-.3,0,.3].map(offset=>opponents.map(p=>forecast(p,offset,depth)));
    const assignment=assignments.get(enemy.id);
    const finaleRunner=finale?.runnerTeam==='enemy'&&finaleRunners.has(enemy.id);
    const finaleOpener=finaleRunner&&!state.finaleCorridorOpen&&!state.finaleOptional&&
      (finale.bomberIds||[]).includes(enemy.id)&&finaleGround.length?
      [...finaleGround].sort((a,b)=>dist(enemy.x,enemy.y,a.x,a.y)-dist(enemy.x,enemy.y,b.x,b.y))[
        (finale.bomberIds||[]).indexOf(enemy.id)%finaleGround.length]:null;
    const finaleGuard=finale?.runnerTeam==='enemy'&&!finaleRunner?
      state.planes.filter(p=>p.team==='enemy'&&p.alive&&finaleRunners.has(p.id)).reduce((best,p)=>
        !best||dist(enemy.x,enemy.y,p.x,p.y)<dist(enemy.x,enemy.y,best.x,best.y)?p:best,null):null;
    const finaleScreenThreat=finale?.runnerTeam==='enemy'&&!finaleRunner&&!state.finaleCorridorOpen?
      opponents.filter(p=>(finale.interceptIds||[]).includes(p.id)).reduce((best,p)=>
        !best||dist(enemy.x,enemy.y,p.x,p.y)<dist(enemy.x,enemy.y,best.x,best.y)?p:best,null):null;
    const finaleThreat=finale?.runnerTeam==='player'?opponents.filter(p=>finaleRunners.has(p.id))
      .reduce((best,p)=>!best||dist(enemy.x,enemy.y,p.x,p.y)<dist(enemy.x,enemy.y,best.x,best.y)?p:best,null):null;
    const finaleAim=finaleOpener||(finaleRunner?finale.exit:null)||(finaleThreat?{
      x:finaleThreat.x+(finale.exit.x-finaleThreat.x)*.22,
      y:finaleThreat.y+(finale.exit.y-finaleThreat.y)*.22
    }:null);
    const finalePatrol=finale?.runnerTeam==='player'&&!finaleThreat?
      [...finaleGround,finale.exit][[...enemy.id].reduce((n,c)=>n+c.charCodeAt(0),0)%(finaleGround.length+1)]:null;
    const jet=objective?.type==='escape'&&objective.attackerTeam==='player'&&enemy.planeClass==='me262';
    const jetContact=jet?opponents.filter(p=>(objective.bomberIds||[]).includes(p.id))
      .reduce((best,p)=>!best||dist(enemy.x,enemy.y,p.x,p.y)<dist(enemy.x,enemy.y,best.x,best.y)?p:best,null):null;
    // Il jet conserva una rotta di uscita quando il contatto è già alle spalle.
    const jetGoal=jetContact?(()=>{
      const dx=jetContact.x-enemy.x,dy=jetContact.y-enemy.y,d=Math.hypot(dx,dy);
      const forward=dx*Math.cos(enemy.angle)+dy*Math.sin(enemy.angle);
      if(d<700&&forward<0)return {x:enemy.x+Math.cos(enemy.angle)*500,y:enemy.y+Math.sin(enemy.angle)*500};
      const lead=getPlaneStats(jetContact).maxSpeed*.9;
      return {x:jetContact.x+Math.cos(jetContact.angle)*lead,y:jetContact.y+Math.sin(jetContact.angle)*lead};
    })():null;
    const escapeGuard=objective?.type==='escape'&&objective.attackerTeam==='enemy'&&!(objective.bomberIds||[]).includes(enemy.id)?
      squad.filter(p=>(objective.bomberIds||[]).includes(p.id)).reduce((best,p)=>
        !best||dist(enemy.x,enemy.y,p.x,p.y)<dist(enemy.x,enemy.y,best.x,best.y)?p:best,null):null;
    const bridgeTarget=bridgeTargets.find(g=>g.id===bridgeAssignments.get(enemy.id));
    const bridgeEscort=bridges?.attackerTeam==='enemy'&&!bridgeTarget&&!(base.bombRadius>0)?
      squad.filter(p=>bridgeAssignments.has(p.id)).reduce((best,p)=>
        !best||dist(enemy.x,enemy.y,p.x,p.y)<dist(enemy.x,enemy.y,best.x,best.y)?p:best,null):null;
    const bridgeScreen=bridgeEscort?(()=>{
      const s=getPlaneStats(bridgeEscort),d=(s.minSpeed+s.maxSpeed)*.25;
      const side=enemies.indexOf(enemy)%2?1:-1;
      return {x:bridgeEscort.x+Math.cos(bridgeEscort.angle)*d-Math.sin(bridgeEscort.angle)*side*180,
        y:bridgeEscort.y+Math.sin(bridgeEscort.angle)*d+Math.cos(bridgeEscort.angle)*side*180};
    })():null;
    const bridgeAim=bridgeTarget?bridgePosition(bridgeTarget,depth+1):null;
    const bridgeSamples=bridgeTarget?Array.from({length:13},(_,i)=>bridgePosition(bridgeTarget,depth+i/12)):null;
    const bridgeInbound=bridges?.attackerTeam==='player'?opponents.filter(p=>getPlaneStats(p).bombRadius>0):[];
    const reconScout=recon?.attackerTeam==='enemy'&&enemy.id===recon.scoutId;
    const reconEscort=recon?.attackerTeam==='enemy'&&!reconScout?squad.find(p=>p.id===recon.scoutId&&p.alive):null;
    const reconContactPlane=recon?.attackerTeam==='player'?opponents.find(p=>p.id===recon.scoutId):null;
    const reconTarget=reconScout?reconGoal(enemy):null;
    const reconIntercept=reconContactPlane?(()=>{
      const p=reconContactPlane,s=getPlaneStats(p),d=(s.minSpeed+s.maxSpeed)*.7;
      return {x:p.x+Math.cos(p.angle)*d,y:p.y+Math.sin(p.angle)*d};
    })():null;
    const reconStation=reconEscort?(()=>{
      const p=reconEscort,s=getPlaneStats(p),d=(s.minSpeed+s.maxSpeed)*.25;
      const side=squad.filter(q=>q.id!==p.id).findIndex(q=>q.id===enemy.id)%2?1:-1;
      return {x:p.x+Math.cos(p.angle)*d-Math.sin(p.angle)*side*160,
        y:p.y+Math.sin(p.angle)*d+Math.cos(p.angle)*side*160};
    })():null;
    const fighter=advanced&&!assignment&&base.renderClass!=='bomber';
    const halfway=ace&&depth===0?opponents.map((p,i)=>{
      const end=forecasts[1][i];
      return {...p,x:(p.x+end.x)/2,y:(p.y+end.y)/2,angle:(p.angle+end.angle)/2};
    }):null;
    const order=orders.get(enemy.id);
    const contact=order&&forecasts[1].find(p=>p.id===order.target);
    const guard=order?.guard&&squad.find(p=>p.id===order.guard);
    const station=contact&&TacticalAI.station(order,enemy,contact,guard&&forecast(guard,0,depth),coordField,base.gunRange);
    const flank=fighter?memory.flank*(enemies.findIndex(p=>p.id===enemy.id)%2?-1:1):0;
    // Un punto di intercettazione preciso completa il campionamento delle virate.
    const turns=[-1,-.68,-.34,0,.34,.68,1];
    if(fighter&&opponents.length&&base.maxTurnAngle>0){
      const target=station||forecasts[1].reduce((a,b)=>dist(enemy.x,enemy.y,a.x,a.y)<dist(enemy.x,enemy.y,b.x,b.y)?a:b);
      const lead=normalizeAngle(Math.atan2(target.y-enemy.y,target.x-enemy.x)-enemy.angle)/base.maxTurnAngle;
      if(Math.abs(lead)<1&&turns.every(t=>Math.abs(t-lead)>.045))turns.push(lead);
    }
    if(assignment){
      const g=assignment.site;
      const turn=normalizeAngle(Math.atan2(g.y-enemy.y,g.x-enemy.x)-enemy.angle)/base.maxTurnAngle;
      if(Math.abs(turn)<1)turns.push(turn);
    }
    const reconAim=reconTarget||reconStation||reconIntercept||bridgeAim||bridgeScreen||jetGoal||finaleAim||finaleScreenThreat||finalePatrol;
    if(reconAim&&base.maxTurnAngle>0){
      const turn=normalizeAngle(Math.atan2(reconAim.y-enemy.y,reconAim.x-enemy.x)-enemy.angle)/base.maxTurnAngle;
      if(Math.abs(turn)<=1)turns.push(turn);
      if(reconScout&&!reconReturning)for(const delta of [-.2,.2]){
        if(Math.abs(delta/base.maxTurnAngle)<=1)turns.push(delta/base.maxTurnAngle);
      }
    }
    const responseWeapons=opponents.map(p=>Weapons.effective(getPlaneStats({...p,activeAbilityId:null}),p.team,null));
    const options=[];
    for(const id of abilities)for(const actionId of hangarActions){
      const plane={...enemy,activeAbilityId:id,hangarActionId:actionId}, ability=(base.abilities||[]).find(a=>a.id===id)||null;
      const actionBase=getPlaneStats({...plane,activeAbilityId:null});
      const stats=getPlaneStats(plane);
      const weapons=Weapons.effective(stats,enemy.team,ability);
      for(const turn of turns)for(const speed of [.35,1]){
        const angle=enemy.angle+turn*actionBase.maxTurnAngle*(ability?.turnMult||1);
        const distance=actionBase.minSpeed+(actionBase.maxSpeed-actionBase.minSpeed)*speed;
        const plan=computeFlightPlan(plane,enemy.x+Math.cos(angle)*distance,enemy.y+Math.sin(angle)*distance);
        let score=TacticalAI.formationScore(plan,[],MAP_WIDTH,MAP_HEIGHT);
        if(plan.boundaryHit!==null||plan.terrainHit!==null)score-=1000000;
        let mark=null,bearing=0,exposure=0;
        let targetScore=opponents.length?-Infinity:0,shot=false,threat=false;
        const projections=forecasts.map(air=>{
          const own={...enemy,x:plan.endX,y:plan.endY,angle:plan.endAngle,weaponTargets:{...(enemy.weaponTargets||{})}};
          return {air,own,shots:Weapons.select(own,weapons,air,[],hasClearLineOfSight)};
        });
        for(let index=0;index<opponents.length;index++){
          let sum=0;
          for(const {air,own,shots} of projections){
            const projectedPlayer=air[index],{x,y}=projectedPlayer;
            const d=dist(plan.endX,plan.endY,x,y);
            const fired=shots.filter(hit=>hit.target.id===projectedPlayer.id);
            projectedPlayer.weaponTargets={};
            const hostile=Weapons.select(projectedPlayer,responseWeapons[index],[own],[],hasClearLineOfSight);
            let attack=0;
            for(const hit of fired){const w=hit.weapon,origin=hit.origin,aim=Math.abs(normalizeAngle(Math.atan2(y-origin.y,x-origin.x)-plan.endAngle-w.angle));attack+=w.abilityDamage?130-aim*90:65;}
            const risk=hostile.length>0;
            if(advanced){
              // Conta anche il fuoco degli altri avversari e i settori sovrapposti delle torrette.
              for(const hit of hostile)exposure+=Math.min(1.5,hit.weapon.airDamage/2.5);
              const behind=d>0?((plan.endX-x)*Math.cos(projectedPlayer.angle)+(plan.endY-y)*Math.sin(projectedPlayer.angle))/d:0;
              const rear=fighter&&d<base.gunRange*1.6&&!risk?Math.max(0,-behind)*27:0;
              const wounded=attack&&projectedPlayer.hp/projectedPlayer.maxHp<.35?32:0;
              sum+=-d*.09+attack+rear+wounded;
            }else sum+=-d*.09+attack-(risk?70:0);
            shot ||= fired.some(hit=>hit.weapon.abilityDamage); threat ||= risk;
          }
          if(sum/3>targetScore){
            targetScore=sum/3;
            if(fighter){
              const aim=forecasts[1][index];
              mark=aim.id;
              bearing=Math.atan2(plan.endY-aim.y,plan.endX-aim.x);
            }
          }
        }
        if(halfway?.length&&plan.p0&&typeof cubicBezierTangent==='function'){
          const curve=[plan.p0,plan.p1,plan.p2,plan.p3,.5];
          const mid={...enemy,...cubicBezier(...curve),angle:cubicBezierTangent(...curve),weaponTargets:{...enemy.weaponTargets}};
          const shots=Weapons.select(mid,weapons,halfway,[],hasClearLineOfSight);
          if(shots.length){
            score+=Math.min(70,shots.reduce((n,h)=>n+18*h.weapon.airDamage,0));
            shot ||= shots.some(h=>h.weapon.abilityDamage);
          }
          for(const [i,p] of halfway.entries()){
            const incoming=Weapons.select({...p,weaponTargets:{}},responseWeapons[i],[mid],[],hasClearLineOfSight);
            threat ||= incoming.length>0;
            for(const h of incoming)exposure+=Math.min(2,h.weapon.airDamage*.55);
          }
        }
        if(advanced){
          const danger=exposure/forecasts.length;
          const vulnerability=enemy.hp<enemy.maxHp*.4?1.35:1;
          const energyGuard=state.currentMissionData?.isHangar&&typeof Energy!=='undefined'?
            Energy.damageMultiplier({...plane,plan}):1;
          score-=Math.min(2.5,danger)*(ace?108:72)*vulnerability*(ability?.dmgTakenMult??1)*energyGuard;
          // Preferenza stabile per sortita solo tra approcci di valore simile.
          if(!order&&mark&&!shot&&enemies.length>1)score+=flank*turn*(ace?16:10);
        }
        let fireMask=0;
        if(station){
          for(let i=0;i<projections.length;i++){
            if(projections[i].shots.some(hit=>hit.target.id===order.target&&hit.weapon.airDamage>0))fireMask|=1<<i;
          }
          const d=dist(plan.endX,plan.endY,station.x,station.y);
          const alignment=normalizeAngle(Math.atan2(station.y-enemy.y,station.x-enemy.x)-plan.endAngle);
          score-=d*(guard ? .36 : .28);
          if(!shot)score+=Math.cos(alignment)*48;
          if(fireMask)score+=ace?65:45;
        }
        score+=targetScore+TacticalAI.abilityScore(ability,enemy,{shot,threat});
        if(state.currentMissionData?.isHangar&&typeof Energy!=='undefined'){
          const hit=projections.some(p=>p.shots.length>0);
          score+=((plan.endEnergy??enemy.energy)-enemy.energy)*.85;
          if((actionId==='steady'||actionId==='climb')&&hit)score+=42;
          if(actionId==='brace'&&threat)score+=55;
          if((actionId==='dash'||actionId==='surge')&&!shot&&opponents.some(p=>dist(enemy.x,enemy.y,p.x,p.y)>500))score+=20;
        }
        if(reconTarget){
          const d=dist(plan.endX,plan.endY,reconTarget.x,reconTarget.y);
          const heading=Math.atan2(reconTarget.y-plan.endY,reconTarget.x-plan.endX);
          score-=d*2;
          score-=Math.abs(normalizeAngle(heading-plan.endAngle))*130;
          if(reconContact(plan,reconTarget,reconReturning?reconTarget.radius:recon.photoRadius)
            &&(reconReturning||reconStraight(plan,enemy.angle)))score+=2200;
        }
        if(reconStation)score-=Math.max(0,dist(plan.endX,plan.endY,reconStation.x,reconStation.y)-100)*.8;
        if(reconIntercept)score-=dist(plan.endX,plan.endY,reconIntercept.x,reconIntercept.y)*.9;
        if(jetGoal){
          score-=dist(plan.endX,plan.endY,jetGoal.x,jetGoal.y)*.85;
          score-=Math.abs(normalizeAngle(Math.atan2(jetGoal.y-enemy.y,jetGoal.x-enemy.x)-plan.endAngle))*90;
        }
        if(escapeGuard){
          const d=(getPlaneStats(escapeGuard).minSpeed+getPlaneStats(escapeGuard).maxSpeed)*.25;
          const x=escapeGuard.x+Math.cos(escapeGuard.angle)*d,y=escapeGuard.y+Math.sin(escapeGuard.angle)*d;
          score-=Math.max(0,dist(plan.endX,plan.endY,x,y)-220)*.55;
        }
        if(finaleRunner&&finaleAim){
          const d=dist(plan.endX,plan.endY,finaleAim.x,finaleAim.y);
          score-=d*1.35;
          score-=Math.abs(normalizeAngle(Math.atan2(finaleAim.y-enemy.y,finaleAim.x-enemy.x)-plan.endAngle))*100;
          if(finaleOpener&&base.bombRadius>0){
            for(let i=0;i<=12;i++){
              const p=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,i/12);
              if(dist(p.x,p.y,finaleOpener.x,finaleOpener.y)<=base.bombRadius){score+=600;break;}
            }
          }else if(!finaleOpener&&d<=finale.exit.radius)score+=1200;
        }
        if(finaleScreenThreat){
          const d=(getPlaneStats(finaleScreenThreat).minSpeed+getPlaneStats(finaleScreenThreat).maxSpeed)*.25;
          score-=dist(plan.endX,plan.endY,finaleScreenThreat.x+Math.cos(finaleScreenThreat.angle)*d,
            finaleScreenThreat.y+Math.sin(finaleScreenThreat.angle)*d)*.8;
        }else if(finaleGuard){
          const d=(getPlaneStats(finaleGuard).minSpeed+getPlaneStats(finaleGuard).maxSpeed)*.25;
          score-=Math.max(0,dist(plan.endX,plan.endY,finaleGuard.x+Math.cos(finaleGuard.angle)*d,
            finaleGuard.y+Math.sin(finaleGuard.angle)*d)-220)*.7;
        }
        if(finaleThreat&&finaleAim){
          score-=dist(plan.endX,plan.endY,finaleAim.x,finaleAim.y)*.7;
        }
        if(finalePatrol)score-=Math.max(0,dist(plan.endX,plan.endY,finalePatrol.x,finalePatrol.y)-350)*.4;
        if(bridgeTarget){
          const at=bridgePosition(bridgeTarget,depth+1);
          score-=dist(plan.endX,plan.endY,at.x,at.y)*1.3;
          let closest=Infinity;
          for(let i=0;i<=12;i++){
            const p=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,i/12),g=bridgeSamples[i];
            closest=Math.min(closest,dist(p.x,p.y,g.x,g.y));
          }
          if(closest<=base.bombRadius)score+=500;
        }
        if(bridgeScreen)score-=Math.max(0,dist(plan.endX,plan.endY,bridgeScreen.x,bridgeScreen.y)-120)*.7;
        if(bridgeInbound.length){
          const column=state.groundUnits.find(g=>g.id===bridges.targetId);
          if(column){
            const at=bridgePosition(column,depth+1);
            const costs=bridgeInbound.map(p=>{
              const s=getPlaneStats(p),d=(s.minSpeed+s.maxSpeed)*.5;
              return dist(plan.endX,plan.endY,p.x+Math.cos(p.angle)*d,p.y+Math.sin(p.angle)*d)
                +dist(p.x,p.y,at.x,at.y)*.2;
            });
            score-=Math.min(...costs)*.55;
          }
        }
        if(assignment){
          const {site:g,loaded}=assignment;
          const ready=loaded&&g.scannedAt!=null;
          const radius=ready?hunt.dropRadius:hunt.scanRadius;
          const d=dist(plan.endX,plan.endY,g.x,g.y);
          score-=d*(ready?1.8:1);
          for(let i=1;i<=12;i++){
            const point=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,i/12);
            if(dist(point.x,point.y,g.x,g.y)<=radius){
              score+=ready?1800:loaded?0:450;
              break;
            }
          }
        }else if(hunt?.attackerTeam==='player'){
          const loaded=opponents.filter(p=>hunt.strikeIds.includes(p.id)&&!p.released);
          if(loaded.length)score-=Math.min(...loaded.map(p=>dist(plan.endX,plan.endY,p.x+180*Math.cos(p.angle),p.y+180*Math.sin(p.angle))))*.4;
        }
        if(fleeing || (crossing && objective.attackerTeam==='enemy' && priority && (returning||objective.bomberIds.includes(enemy.id)))){
          const d=dist(plan.endX,plan.endY,priority.x,priority.y);
          score-=d*1.5;
          if(returning||fleeing){
            const heading=Math.atan2(priority.y-plan.endY,priority.x-plan.endX);
            score-=Math.abs(normalizeAngle(heading-plan.endAngle))*350;
          }
          for(let i=1;i<=12;i++){
            const p=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,i/12);
            if(dist(p.x,p.y,priority.x,priority.y)<=(returning||fleeing?priority.radius:base.bombRadius)){score+=1600;break;}
          }
        }
        if(crossing && objective.attackerTeam==='player'){
          const flights=returning?opponents:opponents.filter(p=>objective.bomberIds.includes(p.id));
          if(flights.length)score-=Math.min(...flights.map(p=>dist(plan.endX,plan.endY,p.x,p.y)))*.56;
        }
        if(!order&&objective?.interceptRaid&&objective.attackerTeam==='player'){
          const inbound=opponents.filter(p=>objective.bomberIds.includes(p.id));
          const field=state.groundUnits.find(g=>g.id===objective.targetId);
          if(field&&inbound.length){
            // Anticipa i bombardieri sulla rotta verso la pista e privilegia quelli prossimi allo sgancio.
            const cost=inbound.map(p=>{
              const d=dist(p.x,p.y,field.x,field.y);
              const f=Math.min(1,260/Math.max(1,d));
              return dist(plan.endX,plan.endY,p.x+(field.x-p.x)*f,p.y+(field.y-p.y)*f)+d*.4+p.hp;
            });
            score-=Math.min(...cost)*.38;
          }
        }
        if(attackLandings&&!ship&&gliders.length){
          const nearest=Math.min(...gliders.map(p=>dist(plan.endX,plan.endY,p.x-150,p.y)));
          score-=nearest*.52;
        }
        if(invasion&&!attackLandings&&opponents.length){
          const guards=squad.filter(p=>!p.autonomous);
          const north=state.planes.some(p=>p.alive&&p.planeClass==='horsa')&&guards.indexOf(enemy)<Math.ceil(guards.length*.55);
          const threats=opponents.filter(p=>north?p.y<MAP_HEIGHT*.58:p.y>=MAP_HEIGHT*.48);
          if(threats.length)score-=Math.min(...threats.map(p=>dist(plan.endX,plan.endY,p.x,p.y)+(p.planeClass==='ju88'?0:360)))*.45;
        }
        if(convoyTarget){
          const d=dist(plan.endX,plan.endY,convoyTarget.x,convoyTarget.y);
          if(objective.attackerTeam==='enemy'){
            if(base.renderClass!=='bomber')score-=d*.35;
          }else if(ship.team==='enemy')score-=Math.max(0,d-250)*.45;
        }
        if(base.renderClass==='bomber'&&(['protect_ground','protect_targets'].includes(objective?.type)||(['raid','convoy','overlord'].includes(objective?.type)&&objective.attackerTeam==='enemy'))){
          const target=invasion||objective.type==='convoy'?convoyTarget:state.groundUnits.find(g=>g.alive&&g.team==='player'&&g.id===objective.targetId);
          if(target&&target.team==='player'){const d=dist(plan.endX,plan.endY,target.x,target.y),projected={...enemy,x:plan.endX,y:plan.endY,angle:plan.endAngle,weaponTargets:{...(enemy.weaponTargets||{})}};const predicted=opponents.map(p=>{const ps=getPlaneStats({...p,activeAbilityId:null}),d=(ps.minSpeed+ps.maxSpeed)*.5;return {...p,x:p.x+Math.cos(p.angle)*d,y:p.y+Math.sin(p.angle)*d};});
            if(base.bombRadius>0){let closest=Infinity;for(let i=0;i<=12;i++){const p=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,i/12);const point=samples?.[i]||target;closest=Math.min(closest,dist(p.x,p.y,point.x,point.y));}score-=d*.6;if(closest<=base.bombRadius)score+=350;}
            else {score-=d*.12;if(Weapons.select(projected,weapons,predicted,[target],hasClearLineOfSight).some(hit=>hit.kind==='ground'))score+=140;}
          }
        }
        if(objective?.type==='survive'&&objective.defenderTeam==='enemy'&&opponents.length){
          const nearest=Math.min(...opponents.map(p=>dist(plan.endX,plan.endY,p.x,p.y)));
          score+=Math.min(nearest,650)*.45;
          const zone=objective.rendezvous;
          if(zone){
            const turnsLeft=objective.limitTurn-state.turn-depth;
            const distance=dist(plan.endX,plan.endY,zone.x,zone.y);
            score-=Math.max(0,distance-zone.radius-Math.max(0,turnsLeft)*base.maxSpeed*.65)*2;
          }
        }
        if(objective?.type==='escape'&&objective.attackerTeam==='player'&&!jetGoal){
          const transports=opponents.filter(p=>objective.bomberIds.includes(p.id));
          if(transports.length){
            // I caccia veloci puntano davanti alla formazione. I pesanti incidono sul fianco.
            const lead=base.maxSpeed>310?1.65:.75;
            const intercepts=transports.map(p=>{
              const travel=lead*getPlaneStats(p).maxSpeed;
              const x=p.x+Math.cos(p.angle)*travel,y=p.y+Math.sin(p.angle)*travel;
              return dist(plan.endX,plan.endY,x,y)+p.hp*.45+dist(p.x,p.y,objective.exit.x,objective.exit.y)*.18;
            });
            score-=Math.min(...intercepts)*.52;
          }
        }
        if(objective?.type==='escape'&&objective.attackerTeam==='enemy'&&(objective.bomberIds||[]).includes(enemy.id)){
          const exit=objective.exit;
          const pass=state.terrainLayout?.valley?.[objective.bomberIds.indexOf(enemy.id)];
          const goal=pass && enemy.x>pass.x+80 ? pass : exit;
          const d=dist(plan.endX,plan.endY,goal.x,goal.y);
          score-=d*1.1;
          if(objective.transit)score-=Math.abs(normalizeAngle(Math.atan2(goal.y-enemy.y,goal.x-enemy.x)-plan.endAngle))*160;
          if(goal===exit && d<exit.radius)score+=2000;
        }
        if(!objective?.extractSurvivors&&objective?.type==='pursuit'&&objective.runnerTeam==='enemy'&&(objective.runnerIds||[]).includes(enemy.id)&&opponents.length){
          const nearest=Math.min(...opponents.map(p=>dist(plan.endX,plan.endY,p.x,p.y)));score+=Math.min(nearest,900)*.25;if(objective.rendezvous&&!enemy.reachedRendezvous)score-=dist(plan.endX,plan.endY,objective.rendezvous.x,objective.rendezvous.y)*.65;
        }
        if(objective?.type==='pursuit'&&objective.rendezvous?.kind==='meeting'){
          if(objective.runnerTeam==='player'&&(objective.pursuerIds||[]).includes(enemy.id)){
            const runners=opponents.filter(p=>(objective.runnerIds||[]).includes(p.id));
            if(runners.length){const target=runners.reduce((a,b)=>dist(a.x,a.y,objective.rendezvous.x,objective.rendezvous.y)<dist(b.x,b.y,objective.rendezvous.x,objective.rendezvous.y)?a:b);score-=dist(plan.endX,plan.endY,target.x,target.y)*.8;}
          }
          if(objective.runnerTeam==='enemy'&&(objective.reliefIds||[]).includes(enemy.id)){
            const runners=state.planes.filter(p=>p.alive&&(objective.runnerIds||[]).includes(p.id));
            if(runners.length)score-=Math.max(0,Math.min(...runners.map(p=>dist(plan.endX,plan.endY,p.x,p.y)))-250)*.6;
          }
        }
        if(state.portZones.length&&enemy.planeClass==='scout')score-=dist(plan.endX,plan.endY,state.portZones[0].x,state.portZones[0].y)*.14;
        if(difficulty==='cadetto')score+=(Math.random()-.5)*95;
        options.push({plan,id,actionId,score,mark,bearing,pilot:enemy.id,partner:order?.partner,fireMask,shot});
      }
    }
    options.sort((a,b)=>b.score-a.score);
    // Evita che le prime scelte siano quasi identiche e lascia spazio a manovre di squadra.
    const selected=[];
    const deferred=[];
    for(const option of options){
      if(!selected.every(o=>Math.hypot(o.plan.endX-option.plan.endX,o.plan.endY-option.plan.endY)>45||(!ace&&o.id!==option.id)))continue;
      if(depth===0&&state.islands?.length&&!hasTerrainEscape(enemy,option.plan,2)){deferred.push(option);continue;}
      selected.push(option);
      if(selected.length>=TEAM_SEARCH_CONFIG.choicesPerPlane)break;
    }
    // Il campionamento è finito: se non trova un'uscita, conserva comunque la
    // migliore rotta immediatamente praticabile, senza promettere la salvezza.
    if(!selected.length&&deferred.length)selected.push(deferred[0]);
    return selected.length?selected:options.slice(0,1);
  }
  function expand(snapshot,depth,remaining){
    let combinations=[{plans:[],score:0}];
    for(const enemy of snapshot.enemies){
      const options=candidates(enemy,snapshot.players,depth,snapshot.enemies), next=[];
      for(const group of combinations)for(const option of options){
        const companions=group.plans.map(p=>({alive:true,plan:p.plan}));
        const support=option.partner?TacticalAI.pairScore(option,group.plans):ace?TacticalAI.supportScore(option,group.plans):0;
        const spacing=TacticalAI.formationScore(option.plan,companions,MAP_WIDTH,MAP_HEIGHT)
          -TacticalAI.formationScore(option.plan,[],MAP_WIDTH,MAP_HEIGHT);
        next.push({plans:[...group.plans,option],score:group.score+option.score+support+spacing});
      }
      next.sort((a,b)=>b.score-a.score); combinations=next.slice(0,TEAM_SEARCH_CONFIG.combinations);
    }
    // Copertura: premia la presenza vicino a minacce distinte e la scorta ai bombardieri.
    for(const group of combinations){
      for(const player of snapshot.players){
        const eligible=group.plans.filter((c,i)=>observedBy.get(snapshot.enemies[i].id)?.has(player.id)&&canSee(snapshot.enemies[i],player));
        if(eligible.length){const nearest=Math.min(...eligible.map(c=>dist(c.plan.endX,c.plan.endY,player.x,player.y)));group.score+=Math.max(0,40-nearest*.06);}
      }
      snapshot.enemies.forEach((plane,i)=>{
        if(getPlaneStats(plane).renderClass!=='bomber')return;
        const escorts=group.plans.filter((_,j)=>j!==i&&getPlaneStats(snapshot.enemies[j]).renderClass!=='bomber');
        if(escorts.length){const nearest=Math.min(...escorts.map(c=>dist(c.plan.endX,c.plan.endY,group.plans[i].plan.endX,group.plans[i].plan.endY)));group.score+=Math.max(0,30-nearest*.05);}
      });
    }
    combinations.sort((a,b)=>b.score-a.score);
    return combinations.slice(0,remaining).map(group=>({
      plans:group.plans,
      score:group.score,
      state:{enemies:snapshot.enemies.map((p,i)=>{const choice=group.plans[i], cooldowns={...p.abilityCooldowns};for(const id of Object.keys(cooldowns))cooldowns[id]=Math.max(0,cooldowns[id]-1);const ab=(getPlaneStats({...p,activeAbilityId:null}).abilities||[]).find(a=>a.id===choice.id);if(ab)cooldowns[ab.id]=ab.cooldown;
        let visited=p.reconVisited||[];
        if(recon&&!reconReturning&&p.id===recon.scoutId&&recon.attackerTeam==='enemy'&&reconStraight(choice.plan,p.angle)){
          visited=[...visited,...reconSites.filter(g=>!reconPhotos.has(g.id)&&!visited.includes(g.id)&&reconContact(choice.plan,g,recon.photoRadius)).map(g=>g.id)];
        }
        const next={...p,x:choice.plan.endX,y:choice.plan.endY,angle:choice.plan.endAngle,activeAbilityId:null,abilityCooldowns:cooldowns,reconVisited:visited};
        if(state.currentMissionData?.isHangar&&typeof Energy!=='undefined'){
          Energy.apply(next,choice.plan);
        }
        return next;}),
        players:snapshot.players.map(p=>{
          const next=forecast(p,0,depth);
          return {...next,x:Math.max(0,Math.min(MAP_WIDTH,next.x)),y:Math.max(0,Math.min(MAP_HEIGHT,next.y))};
        })}
    }));
  }
  const search=finale?{...TEAM_SEARCH_CONFIG,horizon:1,beamWidth:1,maxNodes:3}:TEAM_SEARCH_CONFIG;
  const result=TacticalAI.searchTeam({initial,...search,expand});
  if(result.plans.length!==enemies.length){planEnemyTurnsLegacy();return;}
  result.plans.forEach((choice,i)=>{enemies[i].plan=choice.plan;enemies[i].activeAbilityId=choice.id;
    if(state.currentMissionData?.isHangar)enemies[i].hangarActionId=choice.actionId;});
}
