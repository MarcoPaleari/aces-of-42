/* Presentazione narrativa e scheda operativa restano due momenti distinti. */
var ChapterIntro=(()=>{
  let current=null,currentMission=null;
  const el=id=>document.getElementById(id);
  function open(narrative=current){
    if(!current)return;
    el('chapterFrontControl').hidden=!currentMission?.axisBriefing;el('chapterFrontSelect').value=currentMission?.front||'allied';
    el('chapterTitle').textContent=narrative.title;
    el('chapterPeriod').textContent=narrative.period;
    el('chapterStory').textContent=narrative.story;
    el('briefingModal').hidden=true;el('briefingModal').classList.add('hidden');el('briefingModal').classList.remove('flex');
    el('chapterIntro').hidden=false;el('chapterContinue').focus?.();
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
    if(current&&current.firstMission===mission.id)open();
    else if(current&&mission.story)open({title:mission.title,period:mission.sectorTag||current.period,story:mission.story});
    else showBriefing();
  }
  function connect(){el('chapterFrontSelect').addEventListener('change',()=>{el('frontSelect').value=el('chapterFrontSelect').value;populateMissionDropdown();initGame();});el('chapterContinue').addEventListener('click',close);el('chapterReplay').addEventListener('click',()=>open());}
  return {start,connect};
})();
