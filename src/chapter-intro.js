/* Presentazione narrativa e scheda operativa restano due momenti distinti. */
var ChapterIntro=(()=>{
  let current=null,currentMission=null;
  const el=id=>document.getElementById(id);
  function open(narrative=current){
    if(!current)return;
    el('chapterTitle').textContent=narrative.title;
    el('chapterPeriod').textContent=narrative.period;
    el('chapterHistory').hidden=!narrative.history;
    el('chapterHistory').textContent=narrative.history||'';
    el('chapterStory').textContent=narrative.story;
    el('briefingModal').hidden=true;el('briefingModal').classList.add('hidden');el('briefingModal').classList.remove('flex');
    el('chapterIntro').hidden=false;el('chapterContinue').focus?.({preventScroll:true});el('chapterIntro').scrollTop=0;
  }
  function close(){
    el('chapterIntro').hidden=true;
    showBriefing();
  }
  function showBriefing(){el('briefingModal').hidden=false;el('briefingModal').classList.remove('hidden');el('briefingModal').classList.add('flex');}
  function start(mission){
    currentMission=mission;
    current=CHAPTERS.find(c=>c.missions.includes(mission.id))||null;
    if(current&&mission.front==='axis'&&current.axisStory)current={...current,story:current.axisStory};
    el('chapterReplay').hidden=!current;
    if(current&&current.firstMission===mission.id){
      // Il prologo e la prima scena condividono una sola schermata.
      if(mission.history)current={...current,history:mission.history,story:mission.story||current.story};
      open();
    }
    else if(current&&mission.story)open({title:mission.title,period:mission.sectorTag||current.period,history:mission.history,story:mission.story});
    else showBriefing();
  }
  function connect(){el('chapterContinue').addEventListener('click',close);el('chapterReplay').addEventListener('click',()=>open());}
  return {start,connect};
})();
