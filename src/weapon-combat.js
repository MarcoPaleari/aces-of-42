/* Ogni postazione produce al massimo un colpo per intervallo di combattimento. */
var WeaponCombat = (() => {
  function resolve(){
    for(const shooter of state.planes){
      // L'elenco iniziale può contenere aerei appena abbattuti dalla contraerea o da un'altra postazione.
      if(!shooter.alive)continue;
      const stats=getPlaneStats(shooter),ability=getActiveAbilityObj(shooter);
      const stations=Weapons.effective(stats,shooter.team,ability);
      const shots=Weapons.select(shooter,stations,state.planes,state.groundUnits,hasClearLineOfSight);
      for(const shot of shots){
        const target=shot.target,w=shot.weapon;if(!shooter.alive||!target.alive)continue;
        if(shot.kind==='air')state.lastAirEngagementTurn=state.turn;
        const spread=(Math.random()-.5)*(shot.kind==='air'?14:16),a=Math.atan2(target.y-shot.origin.y,target.x-shot.origin.x);
        const hx=target.x+Math.cos(a+Math.PI/2)*spread,hy=target.y+Math.sin(a+Math.PI/2)*spread;
        const key=shooter.id+':'+w.id;
        // Non sovrapporre tracce residue della stessa postazione su bersagli diversi.
        state.tracers=state.tracers.filter(t=>t.weaponKey!==key);
        state.tracers.push({x1:shot.origin.x,y1:shot.origin.y,x2:hx,y2:hy,life:.13,maxLife:.13,weaponKey:key,color:w.abilityNoFire?(shooter.startedInCover?'#34d399':(shooter.team==='player'?'#fde047':'#fb7185')):(shooter.team==='player'?'#38bdf8':'#f43f5e')});
        if(w.abilityNoFire)audio.playGunshot();
        const damage=shot.damage*(shot.kind==='air'&&w.ambush&&shooter.startedInCover?1.35:1)*(shot.kind==='air'&&typeof Energy!=='undefined'?Energy.shotMultiplier(shooter):1);
        if(shot.kind==='air')applyDamage(target,damage,hx,hy);
        else{
          target.hp-=damage;
          if(target.hp<=0&&target.alive){target.hp=0;target.alive=false;triggerExplosion(target.x,target.y);spawnFloatingText(target.x,target.y-26,`${target.name} DISTRUTTO!`,'#fb923c');}
        }
      }
    }
  }
  return {resolve};
})();
