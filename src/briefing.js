/* Scheda operativa: le ondate non sono sommate alle forze iniziali. */
var MissionBriefing=(()=>{
  function summarize(m){
    function group(fleet,hidden){
      const counts=new Map();for(const p of fleet||[])counts.set(p.planeClass,(counts.get(p.planeClass)||0)+1);
      return [...counts].map(([type,count])=>({type,count:hidden?null:count}));
    }
    return {allies:group(m.playerFleet,false),enemies:m.enemyTypesHidden?[{type:null,count:null}]:group(m.enemyFleet,!!m.enemyNumbersHidden)};
  }
  function render(m,catalog,container,header){
    header.textContent='FORZE IN CAMPO';container.replaceChildren();
    const data=summarize(m);
    for(const [side,label,list] of [['player','ALLEATI',data.allies],['enemy','NEMICI AVVISTATI',data.enemies]]){
      const section=document.createElement('section');section.className='briefing-force '+side;
      const title=document.createElement('h3');title.textContent=label;section.appendChild(title);
      for(const entry of list){
        const row=document.createElement('div');row.className='briefing-force-row';
        const cls=entry.type&&catalog[entry.type],renderClass=cls?.renderClass||entry.type;
        const icon=document.createElement('span');icon.className='briefing-force-icon';icon.setAttribute('aria-hidden','true');
        const body=renderClass==='bomber'||renderClass==='scout'?'M23 2l3 13 12 5v4l-12-2v10l5 4v3l-8-3-8 3v-3l5-4V22L8 24v-4l12-5z':'M23 2l3 14 13 5v4l-13-3v10l5 4v3l-8-3-8 3v-3l5-4V22L7 25v-4l13-5z';
        const silhouette=`<svg viewBox="0 0 46 42"><path d="${body}"/></svg>`;
        icon.innerHTML=entry.type?silhouette.repeat(entry.count===null?1:Math.min(entry.count,4)):'?';row.appendChild(icon);
        const details=document.createElement('div');const name=document.createElement('strong');
        name.textContent=!entry.type?'Tipo non identificato':side==='player'?(cls?.fullTitle||entry.type):(cls?.enemyTitle||cls?.enemyLabel||entry.type);
        details.appendChild(name);const quantity=document.createElement('span');quantity.className='briefing-quantity';quantity.textContent=entry.count===null?' · numero sconosciuto':` · ${entry.count} ${entry.count===1?'velivolo':'velivoli'}`;details.appendChild(quantity);
        const info=document.createElement('p');info.textContent=!entry.type?'Nessun dato disponibile.':side==='player'?(cls?.roleHint||''):(cls?.enemyIntel||'');details.appendChild(info);
        row.appendChild(details);section.appendChild(row);
      }
      container.appendChild(section);
    }
  }
  return {summarize,render};
})();
