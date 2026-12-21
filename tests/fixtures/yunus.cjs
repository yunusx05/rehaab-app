// Profil de test proche de celui de Yunus (décembre 2026) : club mardi, mercredi, jeudi ; dimanche repos ;
// 3 forces + 1 cardio ; étape 2 du parcours. Ce n'est PAS son vrai profil (celui-ci reste sur son téléphone).
const PT=require('../../personal-engine.js');
const PD=require('../../player-dossier.js');
const BP=require('../../basket-pathway.js');
const SP=require('../../season-plan.js');
const SK=require('../../basket-skills.js');
const MONDAY='2026-12-21';
const day=i=>SP.at(MONDAY,i);
function yunus({start='2026-12-14'}={}){
  let s=PT.initialState();s.profile.name='Y';s.profile.onboarded=true;
  s=PD.saveChapter(s,'game',{position:'arriere',club:'yes',practiceDays:[1,2,3],matchDay:'none',season:'in'});
  s=PD.saveChapter(s,'life',{sessions:'4',freeDays:[0,1,2,3,4,5],maxMinutes:'60',places:['home','court','outdoor'],equipment:['dumbbells','barbell','bench','bands']});
  s.owned=['bodyweight','dumbbells','barbell','bench','bands','bike','court','ball','hoop'];
  s.basketProfile={...(s.basketProfile||{}),practiceDays:[1,2,3],matchDay:null};
  s.calendar={...SP.blankCalendar(),week:{6:'off'}};
  s.cardio={perWeek:1,chosen:true};
  s.skills=SK.saveProfile(null,{answers:{},tests:{}});
  s.pathway=BP.create({startStep:2,now:start});
  s.seasonPlan={start};
  return s;
}
// Ouvre l'app à une date et une heure fixes, avec ce profil (une seule fois par onglet : un rechargement garde les changements).
async function open(page,state,{date=MONDAY,hour='09:00:00',route='today',width=390,height=844}={}){
  await page.clock.install({time:new Date(`${date}T${hour}`)});
  await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('rh_personal_v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(state));
  await page.setViewportSize({width,height});
  await page.goto(`/#${route}`);
}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('rh_personal_v1')));
module.exports={MONDAY,day,yunus,open,stored};
