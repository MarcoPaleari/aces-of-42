/* Ordini espliciti del giocatore: nessuna previsione delle rotte nemiche. */
var FormationOrders = (() => {
  let selected = new Set(), leaderId = null, following = false, open = false, connected = false;
  const root = () => document.getElementById('formationOrders');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const units = () => state.planes.filter(p => p.alive && p.team === 'player' && !p.autonomous);
  const enabled=()=>state.currentObjective?.type!=='overlord';
  function init(){ selected.clear(); leaderId = null; following = false; open = false; const el=root(); if(el){el.hidden=true;el.innerHTML='';} }
  function refresh(){
    const el=root(); if(!el)return;
    const visible=enabled() && state.phase==='planning' && state.currentMissionKey!=='procedural' && !!state.currentMissionData && !state.currentMissionData.tutorial && units().length>1;
    el.hidden=!visible; if(!visible)return;
    const planes=units(); selected=new Set([...selected].filter(id=>planes.some(p=>p.id===id)));
    if(!selected.has(leaderId)){leaderId=null;following=false;}
    const candidates=state.planes.filter(p=>p.alive && !selected.has(p.id));
    const targets=candidates.map(p=>`<option value="${esc(p.id)}">${esc(p.name||p.id)} · ${p.team==='player'?'amico':'nemico'}</option>`).join('');
    const previous=el.querySelector?.('[data-target]')?.value;
    const leader=planes.find(p=>p.id===state.selectedPlaneId);
    el.innerHTML=`<button type="button" data-action="toggle" aria-expanded="${open}">${open?'Chiudi':following?'In formazione · '+selected.size:'Formazione'}</button>${open?`<section>
      <strong>Seleziona i piloti</strong><div>${planes.map(p=>`<label style="display:inline-flex;align-items:center;min-height:40px;margin-right:10px"><input type="checkbox" data-plane="${esc(p.id)}" ${selected.has(p.id)?'checked':''}> ${esc(p.name||p.id)}</label>`).join('')}</div>
      <button type="button" data-action="follow" aria-pressed="${following}" ${!following&&(!leader||!selected.has(leader.id)||selected.size<2)?'disabled':''}>${following?'Sciogli formazione':'Segui '+esc(leader?.name||'il capo')}</button>
      <div><label>Obiettivo <select data-target>${targets}</select></label></div>
      <div class="tactics">${[['protect','Proteggi'],['intercept','Intercetta'],['pincer','Tenaglia']].map(([a,n])=>`<button type="button" data-action="${a}" ${selected.size<(a==='pincer'?2:1)?'disabled':''}>${n}</button>`).join('')}</div>
      <small>${following?'Traccia la rotta del capo sulla carta.':'Per volare insieme includi il pilota attivo. Gli ordini sul bersaglio valgono un turno.'}</small></section>`:''}`;
    const target=el.querySelector?.('[data-target]');if(target && previous && candidates.some(p=>p.id===previous))target.value=previous;
  }
  function apply(mode,target){
    if(!enabled() || !target || !selected.size || (mode==='protect' ? target.team!=='player' : target.team==='player'))return false;
    const group=units().filter(p=>selected.has(p.id));
    if(typeof pushGroupSnapshot==='function')pushGroupSnapshot(group);
    group.forEach((p,i)=>{const a=target.angle||0, side=mode==='pincer'?(i%2?1:-1):0, spread=mode==='protect'?115*(i-(group.length-1)/2):side*(130+75*Math.floor(i/2));
      const stats=typeof getPlaneStats==='function'?getPlaneStats(target):null;
      const lead=stats?(stats.minSpeed+stats.maxSpeed)/2:0;
      const x=target.x+Math.cos(a)*lead-Math.sin(a)*spread;
      const y=target.y+Math.sin(a)*lead+Math.cos(a)*spread;
      p.plan=computeFlightPlan(p,x,y);p.customPlanned=true;
    }); following=false;return group.length>0;
  }
  function snapshot(leader){
    if(!enabled()||!following||leader.id!==leaderId)return false;
    pushGroupSnapshot(units().filter(p=>selected.has(p.id)));
    return true;
  }
  function follow(leader){
    if(!enabled()||!following||!leader||leader.id!==leaderId||!leader.plan||state.phase!=='planning')return false;
    const members=units().filter(p=>selected.has(p.id)&&p.id!==leader.id);
    members.forEach(p=>{p.plan=computeFlightPlan(p,leader.plan.endX+p.x-leader.x,leader.plan.endY+p.y-leader.y);p.customPlanned=true;});
    return members.length>0;
  }
  function connect(){const el=root();if(!el||connected)return;connected=true;
    el.addEventListener('change',e=>{if(!enabled())return;const id=e.target.dataset.plane;if(id){if(e.target.checked)selected.add(id);else selected.delete(id);refresh();}});
    el.addEventListener('click',e=>{if(!enabled())return;const action=e.target.dataset.action;if(!action)return;
      if(action==='toggle'){open=!open;if(open&&!selected.size&&state.selectedPlaneId)selected.add(state.selectedPlaneId);refresh();return;}
      if(action==='follow'){if(following){following=false;leaderId=null;refresh();return;}const p=units().find(p=>p.id===state.selectedPlaneId);if(p&&selected.has(p.id)&&selected.size>1){leaderId=p.id;following=true;open=false;if(p.plan){snapshot(p);follow(p);}}refresh();return;}
      const target=state.planes.find(p=>p.id===el.querySelector('[data-target]')?.value && p.alive);if(apply(action,target)){open=false;if(typeof updateHUD==='function')updateHUD();}
      else if(typeof showToast==='function')showToast(action==='protect'?'Seleziona un aereo amico da proteggere':'Seleziona un bersaglio nemico');
      refresh();
    });
  }
  return {init,connect,refresh,follow,snapshot};
})();
