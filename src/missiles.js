/* Guida proporzionata, limitata da virata, tempo e distanza. */
var Missiles = (() => {
  const normalize=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function create(shooter,target,config){
    return {x:shooter.x,y:shooter.y,angle:shooter.angle,team:shooter.team,targetId:target.id,config:{...config},age:0,distance:0,alive:true,reason:null};
  }
  function step(m,target,dt){
    if(!m.alive||dt<=0)return false;
    const c=m.config;
    if(m.unguided)target=null;
    else if(!target||!target.alive){if(c.lostTarget==='self_destruct'){m.alive=false;m.reason='lost';return false;}m.unguided=true;target=null;}
    if(target&&c.unreachable&&c.unreachable!=='continue'){
      const remaining=Math.min(c.maxDistance-m.distance,(c.maxLifetime-m.age)*c.speed);
      if(Math.hypot(target.x-m.x,target.y-m.y)>remaining+c.hitRadius){
        if(c.unreachable==='self_destruct'){m.alive=false;m.reason='unreachable';return false;}
        if(c.unreachable==='straight'){m.unguided=true;target=null;}
      }
    }
    const duration=Math.max(0,Math.min(dt,c.maxLifetime-m.age,(c.maxDistance-m.distance)/c.speed));
    if(target){const desired=Math.atan2(target.y-m.y,target.x-m.x);m.angle=normalize(m.angle+clamp(normalize(desired-m.angle),-c.maxTurnRate*duration,c.maxTurnRate*duration));}
    const x0=m.x,y0=m.y,dx=Math.cos(m.angle)*c.speed*duration,dy=Math.sin(m.angle)*c.speed*duration;
    if(target){
      const len=dx*dx+dy*dy,t=len?clamp(((target.x-x0)*dx+(target.y-y0)*dy)/len,0,1):0;
      if(Math.hypot(target.x-(x0+dx*t),target.y-(y0+dy*t))<=c.hitRadius){
        m.x=x0+dx*t;m.y=y0+dy*t;m.age+=duration*t;m.distance+=c.speed*duration*t;m.alive=false;m.reason='hit';return true;
      }
    }
    m.x=x0+dx;m.y=y0+dy;m.age+=duration;m.distance+=c.speed*duration;
    if(m.distance>=c.maxDistance-1e-8){m.alive=false;m.reason='range';}
    else if(m.age>=c.maxLifetime-1e-8){m.alive=false;m.reason='lifetime';}
    return false;
  }
  return {create,step};
})();
