/* Fuoco concentrato indipendente dalla manovra, con ricarica propria. */
var AbilityState=(()=>{
 function combined(plane,abilities){
  const move=(abilities||[]).find(a=>a.id===plane?.activeAbilityId);
  const fire=(abilities||[]).find(a=>a.id===plane?.fireAbilityId);
  if(!move)return fire||null;if(!fire)return move;
  return {...move,coneMult:(move.coneMult||1)*(fire.coneMult||1),dmgMult:(move.dmgMult||1)*(fire.dmgMult||1)};
 }
 function toggle(plane,ability,abilities){
  if(ability.id==='overdrive'){
   if(plane.fireAbilityId===ability.id){plane.fireAbilityId=null;return true;}
   if((abilities||[]).find(a=>a.id===plane.activeAbilityId)?.noFire)return false;
   plane.fireAbilityId=ability.id;return true;
  }
  if(ability.noFire&&plane.fireAbilityId)return false;
  plane.activeAbilityId=plane.activeAbilityId===ability.id?null:ability.id;return true;
 }
 return {combined,toggle};
})();
