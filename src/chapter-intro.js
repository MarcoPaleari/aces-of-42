/* Presentazione narrativa e scheda operativa restano due momenti distinti. */
var ChapterIntro=(()=>{
  let current=null;
  const seen=new Set();
  const el=id=>document.getElementById(id);
  function open(){
    if(!current)return;
    el('chapterTitle').textContent=current.title;
    el('chapterPeriod').textContent=current.period;
    el('chapterStory').textContent=current.story;
    el('briefingModal').hidden=true;el('briefingModal').classList.add('hidden');el('briefingModal').classList.remove('flex');
    el('chapterIntro').hidden=false;el('chapterContinue').focus?.();
  }
  function close(){
    el('chapterIntro').hidden=true;
    showBriefing();
  }
  function showBriefing(){el('briefingModal').hidden=false;el('briefingModal').classList.remove('hidden');el('briefingModal').classList.add('flex');}
  function start(mission){
    current=CHAPTERS.find(c=>c.missions.includes(mission.id))||null;
    el('chapterReplay').hidden=!current;
    if(current&&current.firstMission===mission.id&&!seen.has(current.id)){seen.add(current.id);open();}
    else showBriefing();
  }
  function connect(){el('chapterContinue').addEventListener('click',close);el('chapterReplay').addEventListener('click',open);}
  return {start,connect};
})();
