/* Energia e azioni del solo prototipo Hangar. */
var Energy=(()=>{
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const profile=p=>typeof state!=='undefined'&&state.currentMissionData?.isHangar&&typeof Hangar!=='undefined'
    ?Hangar.data.profiles[p?.planeClass]:null;
  const action=(p,id=p?.hangarActionId)=>{
    const a=profile(p)?.action;
    return a&&a.id===id&&(p.energy??profile(p).hangarEnergy.initial)>=a.cost?a:null;
  };
  function initPlane(p){
    const e=profile(p)?.hangarEnergy;if(!e)return p;
    p.maxEnergy=e.max;p.energy=clamp(e.initial,0,e.max);
    p.hangarSpeed=null;p.hangarTurn=0;p.hangarActionId=null;
    p.hangarAttackThisTurn=false;
    return p;
  }
  function actionOptions(p){const a=profile(p)?.action;return a&&action(p,a.id)?[a]:[];}
  function stats(p,base,id=p?.hangarActionId){
    const a=action(p,id);if(!a)return base;
    const s={...base};
    switch(a.id){
      case 'agile':s.maxTurnAngle*=1.4;break;
      case 'dash':s.minSpeed*=1.18;s.maxSpeed*=1.3;break;
      case 'steady':
        s.damagePerHit*=1.5;
        if(s.weapons)s.weapons=s.weapons.map(w=>({...w,airDamage:(w.airDamage||0)*1.5,groundDamage:(w.groundDamage||0)*1.5}));
        break;
      case 'climb':s.maxSpeed*=1.1;break;
      case 'brace':s.maxTurnAngle*=1.1;break;
      case 'surge':s.minSpeed*=1.18;s.maxSpeed*=1.4;s.maxTurnAngle*=.85;break;
    }
    return s;
  }
  // Angolo richiesto e distanza richiesta sono quelli della rotta puntata.
  function flight(p,desiredTurn,rawDist,stats,id=p?.hangarActionId){
    const e=profile(p)?.hangarEnergy;if(!e)return null;
    const inertia=clamp(e.inertia,0,1),a=action(p,id);
    const previous=Number.isFinite(p.hangarTurn)?p.hangarTurn:0;
    const active=typeof getActiveAbilityObj==='function'?getActiveAbilityObj(p):null;
    const maxTurn=stats.maxTurnAngle*(active?.turnMult||1);
    const blend=inertia*(a?.id==='agile'?.35:1)*.35;
    const angleDiff=clamp(desiredTurn*(1-blend)+previous*blend,-maxTurn,maxTurn);
    const old=Number.isFinite(p.hangarSpeed)?p.hangarSpeed:(stats.minSpeed+stats.maxSpeed)/2;
    const step=(stats.maxSpeed-stats.minSpeed)*clamp(e.acceleration*(a?.id==='dash'?1.35:.7),.15,1.5);
    const energyRatio=clamp((p.energy??e.initial)/e.max,0,1);
    const speedMult=active?.speedMult||1,minSpeed=stats.minSpeed*speedMult;
    const maxSpeed=Math.max(minSpeed,stats.maxSpeed*speedMult*(.75+.25*energyRatio));
    const speed=clamp(clamp(rawDist,old-step,old+step),minSpeed,maxSpeed);
    return {angleDiff,travelDist:speed};
  }
  function exposure(p,plan){
    if(!profile(p)||!plan)return 0;
    const dx=plan.endX-p.x,dy=plan.endY-p.y;
    const lateral=Math.abs(-Math.sin(p.angle)*dx+Math.cos(p.angle)*dy);
    return clamp(lateral/Math.max(1,plan.travelDist||Math.hypot(dx,dy))*.32,0,.28);
  }
  function plan(p,route,id=p?.hangarActionId){
    const e=profile(p)?.hangarEnergy;if(!e||!route)return route;
    const a=action(p,id),turn=norm(route.endAngle-p.angle);
    const baseTurn=typeof PLANE_CLASSES!=='undefined'?PLANE_CLASSES[p.planeClass]?.maxTurnAngle:1.3;
    const fraction=clamp(Math.abs(turn)/Math.max(.01,baseTurn||1.3),0,1);
    const speed=route.travelDist||0,old=Number.isFinite(p.hangarSpeed)?p.hangarSpeed:speed;
    const acceleration=Math.max(0,speed-old)/Math.max(1,speed);
    const cost=(a?.cost||0)+e.turnCost*fraction*fraction+6*acceleration;
    const endEnergy=clamp((p.energy??e.initial)+e.recover*(1-fraction)-cost,0,e.max);
    return {...route,endEnergy,hangarActionId:a?.id||null,hangarSpeed:speed,hangarTurn:turn,hangarExposure:exposure(p,route)};
  }
  function apply(p,route){
    if(!profile(p)||!route||!Number.isFinite(route.endEnergy))return;
    p.energy=route.endEnergy;p.hangarSpeed=route.hangarSpeed;p.hangarTurn=route.hangarTurn;
    p.hangarAttackThisTurn=false;
  }
  function damageMultiplier(p){
    if(!profile(p))return 1;
    const a=action(p,p.plan?.hangarActionId||p.hangarActionId);
    return (1-clamp(p.plan?.hangarExposure||0,0,.28))*(a?.id==='brace'?.55:1);
  }
  function shotMultiplier(p){
    if(p.planeClass!=='bf109'||action(p)?.id!=='climb'||p.hangarAttackThisTurn)return 1;
    p.hangarAttackThisTurn=true;return 1.4;
  }
  return {initPlane,actionOptions,stats,flight,plan,apply,exposure,damageMultiplier,shotMultiplier};
})();
