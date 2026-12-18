/* Turno a passi fissi: le dipendenze iniettate operano sullo stesso stato. */
const TurnSimulation = (() => {
  const steps = 60;
  function advance(state, fromStep, toStep, deps) {
    const {duration, cubicBezier, cubicBezierTangent, dist, random, emit,
      worldStep, missileStep, bombStep, combatStep, afterStep = () => {}} = deps;
    for (let s = fromStep + 1; s <= Math.min(steps, toStep); s++) {
      const t = s / steps;
        const scout=state.currentObjective?.type==='recon'?state.planes.find(p=>p.id===state.currentObjective.scoutId):null;
        const scoutPrevious=scout?{x:scout.x,y:scout.y}:null;
        state.planes.forEach(p => {
          if (!p.alive || !p.plan) return;
          const terrainT = p.plan.terrainHit?.t ?? null;
          const hit = p.plan.boundaryHit === null ? terrainT : (terrainT === null ? p.plan.boundaryHit : Math.min(p.plan.boundaryHit, terrainT));
          const pos = cubicBezier(p.plan.p0, p.plan.p1, p.plan.p2, p.plan.p3, hit !== null && t >= hit ? hit : t);
          if (hit !== null && t >= hit) {
            p.x = pos.x; p.y = pos.y; p.hp = 0; p.alive = false;
            emit({type:'impact', x:p.x, y:p.y});
            const label = terrainT !== null && terrainT <= hit ? ' · IMPATTO SUL RILIEVO' : ' · FUORI MAPPA';
            emit({type:'text', x:p.x, y:p.y - 24, text:p.name + label, color:'#f87171'});
            return;
          }
          const ang = cubicBezierTangent(p.plan.p0, p.plan.p1, p.plan.p2, p.plan.p3, t);
          p.x = pos.x;
          p.y = pos.y;
          p.angle = ang;

          // Controllo obiettivo secondario: ricognizione nemica nella zona radio del porto
          if (p.team === 'enemy' && !state.portIntelLeaked && state.portZones.length > 0) {
            for (const pz of state.portZones) {
              if (dist(p.x, p.y, pz.x, pz.y) <= pz.radius) {
                state.portIntelLeaked = true;
                emit({type:'text', x:p.x, y:p.y - 34, text:'📡 SEGNALE RADIO NEMICO DAL PORTO!', color:'#fb7185'});
                emit({type:'toast', text:'⚠️ Un aereo nemico ha violato il perimetro radio del porto!'});
              }
            }
          }

          if (p.hp <= p.maxHp * 0.5 && s % 4 === 0) {
            state.particles.push({
              x: p.x - Math.cos(p.angle) * 18,
              y: p.y - Math.sin(p.angle) * 18,
              vx: (random() - 0.5) * 18,
              vy: (random() - 0.5) * 18,
              radius: 4 + random() * 5,
              life: 0.9,
              maxLife: 0.9,
              color: p.hp < p.maxHp * 0.25 ? 'rgba(30, 30, 30, 0.65)' : 'rgba(130, 130, 130, 0.45)'
            });
          }
        });

        if(scout)Recon.step(state,scoutPrevious,emit);
        worldStep(duration / steps, 1 / steps);
        missileStep(duration / steps);
        bombStep();
        if (s % 3 === 0) {
          combatStep();
        }
      // Punto di acquisizione per il replay, prima della conclusione del turno.
      afterStep(state, s);
    }
  }
  return {steps, advance};
})();
