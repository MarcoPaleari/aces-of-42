/* Valutazione delle posizioni di squadra per i piani nemici. */
var TacticalAI = (() => {
  // Solo posizioni effettivamente raggiunte. Ripianificare lo stesso turno non aggiunge osservazioni.
  const flights=new WeakMap();
  function observe(mission,turn,players){
    let memory=flights.get(mission);
    if(memory?.turn===turn)return memory;
    const tracks=new Map();
    for(const p of players){
      const prev=memory?.turn===turn-1?memory.tracks.get(p.id):null;
      const delta=prev?p.angle-prev.angle:0;
      const bend=Math.atan2(Math.sin(delta),Math.cos(delta));
      const repeated=prev&&bend*prev.bend>0&&Math.abs(prev.bend)>.1;
      tracks.set(p.id,{x:p.x,y:p.y,angle:p.angle,bend,
        drift:Math.max(-.7,Math.min(.7,bend*(repeated ? .72 : .25))),
        travel:prev?Math.hypot(p.x-prev.x,p.y-prev.y):null});
    }
    const next={turn,tracks,flank:memory?.flank??(Math.random()<.5?-1:1)};
    flights.set(mission,next);
    return next;
  }
  function predict(p,stats,track,offset,confidence){
    const cruise=(stats.minSpeed+stats.maxSpeed)/2;
    const observed=Math.max(stats.minSpeed,Math.min(stats.maxSpeed,track?.travel??cruise));
    const distance=cruise+(observed-cruise)*confidence;
    const angle=p.angle+Math.max(-stats.maxTurnAngle,Math.min(stats.maxTurnAngle,
      offset*stats.maxTurnAngle+(track?.drift||0)*confidence));
    return {...p,x:p.x+Math.cos(angle)*distance,y:p.y+Math.sin(angle)*distance,angle,weaponTargets:{}};
  }
  function supportScore(option,others){
    if(!option.mark)return 0;
    const partners=others.filter(o=>o.mark===option.mark);
    if(!partners.length)return 0;
    // Un secondo caccia sul fianco può chiudere la fuga. Evita la fila dietro un unico bersaglio.
    if(partners.length>=2)return -52;
    const separation=Math.cos(option.bearing-partners[0].bearing);
    return separation>.88?-28:separation<.45?32:8;
  }
  function formationScore(plan, companions, width=2560, height=1920) {
    let score=0;
    const edge=Math.min(plan.endX,plan.endY,width-plan.endX,height-plan.endY);
    if(edge<320)score-=Math.max(0,320-edge)*1.25;
    if(edge<500){
      const towardCenter=Math.cos(plan.endAngle)*(width/2-plan.endX)+Math.sin(plan.endAngle)*(height/2-plan.endY);
      if(towardCenter<0)score-=(500-edge)*0.45;
    }
    for(const ally of companions){
      if(!ally.alive||!ally.plan)continue;
      const gap=Math.hypot(plan.endX-ally.plan.endX,plan.endY-ally.plan.endY);
      // I gregari cercano posizioni diverse, mantenendo però una distanza utile.
      if(gap<180)score-=(180-gap)*0.8;
      else if(gap<600)score+=18;
    }
    return score;
  }
  function abilityOptions(abilities,cooldowns,limits,planeClass){
    const allowed=limits && Object.hasOwn(limits,planeClass) ? limits[planeClass] : null;
    return [null,...abilities.filter(ab=>!(cooldowns[ab.id]>0)&&(!allowed||allowed.includes(ab.id))).map(ab=>ab.id)];
  }
  function abilityScore(ab,enemy,{shot,threat}){
    if(!ab)return 0;
    let score=-10;
    if(ab.id==='gas'&&threat)score+=35;
    if(ab.id==='repair')score+=Math.min(30,Math.max(0,enemy.maxHp-enemy.hp))*2.5;
    if(ab.dmgTakenMult<1&&threat)score+=(1-ab.dmgTakenMult)*65;
    if(ab.dmgMult>1&&shot)score+=(ab.dmgMult-1)*100;
    if(ab.noFire&&shot)score-=95;
    return score;
  }
  // Il budget conta i nodi accettati dalla ricerca, non il costo del generatore.
  function searchTeam({initial,horizon=2,beamWidth=3,maxNodes=90,expand}){
    horizon=Math.max(1,Math.floor(horizon)); beamWidth=Math.max(1,Math.floor(beamWidth)); maxNodes=Math.max(1,Math.floor(maxNodes));
    let beam=[{state:initial,score:0,plans:null}], nodes=0, completed=beam;
    for(let depth=0;depth<horizon&&nodes<maxNodes;depth++){
      const next=[];
      for(const entry of beam){
        const options=expand(entry.state,depth,Math.max(0,maxNodes-nodes));
        for(const option of options){
          if(nodes>=maxNodes)break;
          nodes++;
          next.push({state:option.state,score:entry.score+option.score*Math.pow(.8,depth),plans:entry.plans||option.plans});
        }
        if(nodes>=maxNodes)break;
      }
      if(!next.length)break;
      next.sort((a,b)=>b.score-a.score); beam=next.slice(0,beamWidth); completed=beam;
    }
    return {plans:completed[0].plans||[],score:completed[0].score,nodes};
  }
  return {observe,predict,supportScore,formationScore,abilityOptions,abilityScore,searchTeam};
})();
