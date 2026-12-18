/* Una voce descrive una postazione indipendente, non il numero di canne visibili. */
var Weapons = (() => {
  const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function origin(plane,w){
    const f=w.position?.forward||0,r=w.position?.right||0,c=Math.cos(plane.angle),s=Math.sin(plane.angle);
    return {x:plane.x+f*c-r*s,y:plane.y+f*s+r*c};
  }
  function effective(stats,team,ability){
    let list=stats.weapons;
    if(!Array.isArray(list)){
      list=[{id:'front',position:{forward:0,right:0},angle:0,halfAngle:stats.gunHalfAngle,range:stats.gunRange,airDamage:stats.damagePerHit,groundDamage:stats.damagePerHit*(stats.groundDamageMult||1),retarget:'when_invalid',allowFocus:true,abilityNoFire:true,abilityDamage:true,ambush:true}];
      if(stats.turretRange>0)list.push({id:'turret',position:{forward:0,right:0},angle:0,halfAngle:Math.PI,range:stats.turretRange,airDamage:stats.turretDamage,groundDamage:0,retarget:'when_invalid',allowFocus:true});
    }
    return list.map(item=>{
      const w={...item};
      w.halfAngle=Math.min(Math.PI,w.halfAngle*(w.abilityCone&&ability?.coneMult?ability.coneMult:1));
      w.disabled=!!(w.abilityNoFire&&ability?.noFire);
      const multiplier=w.abilityDamage&&ability?.dmgMult?ability.dmgMult:1;
      w.airDamage=(w.airDamage||0)*multiplier;w.groundDamage=(w.groundDamage||0)*multiplier;
      return w;
    });
  }
  function valid(plane,w,t,kind,clear){
    if(typeof Clouds!=='undefined'&&typeof state!=='undefined'&&!Clouds.visible(plane,t,state))return false;
    if(t.bombOnly||t.unitType==='recon_site'||!plane.alive||w.disabled||!t.alive||t.arrived||t.team===plane.team)return false;
    const damage=kind==='ground'?w.groundDamage:w.airDamage;if(!(damage>0))return false;
    const p=origin(plane,w),dx=t.x-p.x,dy=t.y-p.y,range=kind==='ground'?(w.groundRange??w.range):w.range;
    if(Math.hypot(dx,dy)>range)return false;
    if(w.halfAngle<Math.PI&&Math.abs(norm(Math.atan2(dy,dx)-plane.angle-w.angle))>w.halfAngle)return false;
    return clear(p.x,p.y,t.x,t.y);
  }
  function select(plane,weapons,air,ground,clear){
    if(!plane.alive)return [];
    const locks=plane.weaponTargets||(plane.weaponTargets={}),shots=[],reserved=new Map();
    for(const w of weapons){
      if(w.disabled)continue;
      const entries=[...air.map(target=>({target,kind:'air'})),...ground.map(target=>({target,kind:'ground'}))];
      const usable=e=>valid(plane,w,e.target,e.kind,clear)&&(!reserved.has(e.target.id)||(w.allowFocus!==false&&reserved.get(e.target.id)));
      let chosen=entries.find(e=>e.target.id===locks[w.id]&&usable(e));
      if(!chosen&&locks[w.id]&&w.retarget==='never')continue;
      if(!chosen){
        const p=origin(plane,w);
        chosen=entries.filter(usable).sort((a,b)=>{
          const type=(a.kind==='air'?0:1)-(b.kind==='air'?0:1);if(type)return type;
          const distance=Math.hypot(a.target.x-p.x,a.target.y-p.y)-Math.hypot(b.target.x-p.x,b.target.y-p.y);
          return Math.abs(distance)>1e-9?distance:Number(reserved.has(a.target.id))-Number(reserved.has(b.target.id));
        })[0];
      }
      if(!chosen){if(w.retarget!=='never')delete locks[w.id];continue;}
      locks[w.id]=chosen.target.id;reserved.set(chosen.target.id,w.allowFocus!==false);
      shots.push({weapon:w,target:chosen.target,kind:chosen.kind,origin:origin(plane,w),damage:chosen.kind==='ground'?w.groundDamage:w.airDamage});
    }
    return shots;
  }
  return {origin,effective,valid,select};
})();
