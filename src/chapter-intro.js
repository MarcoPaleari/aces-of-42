/* Presentazione narrativa e scheda operativa restano due momenti distinti. */
var ChapterIntro=(()=>{
  let current=null,mission=null,replaying=false,lessons=[];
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
    if(lessons.length){
      const lesson=lessons.shift();el('lessonTitle').textContent=lesson.title;el('lessonStory').textContent=lesson.body;
      el('lessonIntro').hidden=false;const diagram=el('turnDiagram');if(diagram){diagram.hidden=lesson.diagram!=='turn';el('lessonDiagram').appendChild(diagram);}return;
    }
    el('lessonIntro').hidden=true;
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
  function ChapterIntroMission(value){mission=value;replaying=false;el('missionIntro').hidden=true;el('lessonIntro').hidden=true;lessons=current?(value.lessons||((value.lesson==='turn')?[{title:'Virata stretta',body:'Stringe la traiettoria, ma riduce la velocità. Tocca la freccia curva accanto alla destinazione per attivarla; toccala di nuovo per annullarla.',diagram:'turn'}]:[])).slice():[];}
  function connect(){el('chapterContinue').addEventListener('click',close);el('chapterReplay').addEventListener('click',()=>{replaying=true;open();});el('missionIntroContinue').addEventListener('click',nextLesson);el('lessonContinue').addEventListener('click',nextLesson);}
  return {start,connect};
})();
