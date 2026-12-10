/* Presentazione narrativa e scheda operativa restano due momenti distinti. */
var ChapterIntro=(()=>{
  let current=null,mission=null,replaying=false;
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
    if(replaying){replaying=false;showBriefing();return;}
    nextMission();
  }
  function showBriefing(){el('briefingModal').hidden=false;el('briefingModal').classList.remove('hidden');el('briefingModal').classList.add('flex');}
  function nextMission(){
    if(current&&mission?.story){el('missionIntroTitle').textContent=mission.title;el('missionIntroStory').textContent=mission.story;el('missionIntro').hidden=false;return;}
    nextLesson();
  }
  function nextLesson(){
    el('missionIntro').hidden=true;
    if(current&&mission?.lesson==='turn'){
      el('lessonIntro').hidden=false;const diagram=el('turnDiagram');if(diagram){diagram.hidden=false;el('lessonDiagram').appendChild(diagram);}return;
    }
    showBriefing();
  }
  function start(mission){
    current=CHAPTERS.find(c=>c.missions.includes(mission.id))||null;
    ChapterIntroMission(mission);
    el('missionContext').hidden=!!current;
    el('chapterReplay').hidden=!current;
    if(current&&current.firstMission===mission.id)open();
    else if(current&&mission.story){el('briefingModal').hidden=true;el('briefingModal').classList.add('hidden');nextMission();}
  }
  function ChapterIntroMission(value){mission=value;replaying=false;el('missionIntro').hidden=true;el('lessonIntro').hidden=true;}
  function connect(){el('chapterContinue').addEventListener('click',close);el('chapterReplay').addEventListener('click',()=>{replaying=true;open();});el('missionIntroContinue').addEventListener('click',nextLesson);el('lessonContinue').addEventListener('click',()=>{el('lessonIntro').hidden=true;showBriefing();});}
  return {start,connect};
})();
