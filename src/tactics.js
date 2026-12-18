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
    const next={turn,tracks,previousOrders:memory?.turn===turn-1?memory.orders:undefined,flank:memory?.flank??(Math.random()<.5?-1:1)};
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
  // Le coppie vengono decise una volta per turno, prima di scartare rotte individuali.
  function coordinate(fighters,bombers,contacts,field,previous=new Map()){
    const orders=new Map(),claimed=new Set(),covered=new Set();
    if(!contacts.length)return orders;
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const closest=(list,cost)=>list.reduce((best,p)=>!best||cost(p)<cost(best)?p:best,null);
    const inbound=field?contacts.filter(p=>p.bomber):[];
    for(const lead of fighters){
      if(orders.has(lead.id))continue;
      const last=previous.get(lead.id);
      const wing=closest(fighters.filter(p=>!orders.has(p.id)&&p!==lead&&distance(p,lead)<850),
        p=>distance(p,lead)-(p.id===last?.partner?300:0));
      const pair=wing?[lead,wing]:[lead];
      const center=wing?{x:(lead.x+wing.x)/2,y:(lead.y+wing.y)/2}:lead;
      // Una scorta resta tra il gruppo da proteggere e gli intercettori in avvicinamento.
      const guard=closest(bombers,p=>distance(center,p)+(covered.has(p.id)?500:0));
      if(guard)covered.add(guard.id);
      const threatened=guard?[...pair,guard]:pair;
      const danger=p=>threatened.some(friend=>{
        const d=distance(friend,p);
        return !p.bomber&&d<420&&Math.cos(p.angle)*(friend.x-p.x)+Math.sin(p.angle)*(friend.y-p.y)>d*.78;
      });
      const target=closest(contacts,p=>{
        const urgent=danger(p);
        const raid=inbound.length?(p.bomber?distance(p,field)*.48:1300):0;
        const spread=claimed.has(p.id)&&!urgent?520:0;
        const proximity=guard?distance(guard,p)*.8+distance(center,p)*.2:distance(center,p);
        return proximity+raid+spread-(urgent?950:0)-(last?.target===p.id?140:0)-(p.hp<p.maxHp*.4?100:0);
      });
      claimed.add(target.id);
      const axis=Math.atan2(target.y-center.y,target.x-center.x);
      const side=(lead.y-center.y)*Math.cos(axis)-(lead.x-center.x)*Math.sin(axis)<0?-1:1;
      pair.forEach((p,i)=>orders.set(p.id,{
        partner:pair[1-i]?.id,target:target.id,guard:guard?.id,
        intercept:!!field&&target.bomber,side:wing?(i?-side:side):0,axis
      }));
    }
    return orders;
  }
  function station(order,plane,target,guard,field,range){
    let x=target.x,y=target.y;
    if(order.intercept){
      const d=Math.hypot(field.x-x,field.y-y);
      const ahead=Math.min(1,Math.hypot(plane.x-x,plane.y-y)*.32/Math.max(1,d));
      x+=(field.x-x)*ahead;y+=(field.y-y)*ahead;
    }
    if(guard){
      const d=Math.hypot(x-guard.x,y-guard.y);
      // Se il contatto è lontano, non abbandonare i bombardieri per inseguirlo.
      const screen=Math.min(1,350/Math.max(1,d));
      x=guard.x+(x-guard.x)*screen;y=guard.y+(y-guard.y)*screen;
    }
    const gap=Math.hypot(plane.x-x,plane.y-y);
    const offset=order.side*Math.min(210,Math.max(guard?130:0,(gap-range)*.42));
    return {x:x-Math.sin(order.axis)*offset,y:y+Math.cos(order.axis)*offset};
  }
  function pairScore(option,others){
    if(!option.partner)return 0;
    const wing=others.find(o=>o.pilot===option.partner);
    if(!wing)return 0;
    const a=option.plan,b=wing.plan;
    // Fuoco simultaneo nella stessa ipotesi di volo, non solo due musi verso lo stesso contatto.
    const volley=option.fireMask & wing.fireMask;
    if(volley)return 55+15*((volley&1)+((volley>>1)&1)+((volley>>2)&1));
    if(option.fireMask||wing.fireMask)return 0;
    const gap=Math.hypot(a.endX-b.endX,a.endY-b.endY);
    const heading=Math.cos(a.endAngle-b.endAngle);
    return Math.max(-65,16*heading-Math.abs(gap-300)*.12);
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
  return {observe,predict,coordinate,station,pairScore,supportScore,formationScore,abilityOptions,abilityScore,searchTeam};
})();
