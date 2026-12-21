const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const PD=require('../player-dossier.js');
const BP=require('../basket-pathway.js');
const SP=require('../season-plan.js');
const SK=require('../basket-skills.js');
const TL=require('../training-load.js');

// Lot 51 : le club compte vraiment. Semaine de Yunus : club mardi, mercredi, jeudi ; dimanche repos ; 3 forces + 1 cardio.
const MONDAY='2026-12-21';
const day=i=>SP.at(MONDAY,i);
function yunus(){
  let s=PT.initialState();s.profile.name='Y';s.profile.onboarded=true;
  s=PD.saveChapter(s,'game',{position:'arriere',club:'yes',practiceDays:[1,2,3],matchDay:'none',season:'in'});
  s=PD.saveChapter(s,'life',{sessions:'4',freeDays:[0,1,2,3,4,5],maxMinutes:'60',places:['home','court','outdoor'],equipment:['dumbbells','barbell','bench','bands']});
  s.owned=['bodyweight','dumbbells','barbell','bench','bands','bike','court','ball','hoop'];
  s.basketProfile={...(s.basketProfile||{}),practiceDays:[1,2,3],matchDay:null};
  s.calendar={...SP.blankCalendar(),week:{6:'off'}};
  s.cardio={perWeek:1,chosen:true};
  s.skills=SK.saveProfile(null,{answers:{},tests:{}});
  s.pathway=BP.create({startStep:2,now:'2026-12-14'});
  s.seasonPlan={start:'2026-12-14'};
  return s;
}
const counted=x=>x.type!=='care'&&x.type!=='warmup';

test('3 jours de club d’affilée : le cardio du vendredi passe sans impact, avec la raison ; dimanche reste au repos', ()=>{
  const s=yunus(),w=SP.weekSchedule(s,MONDAY,MONDAY);
  const fri=w.days[4].items.filter(counted),all=w.days.flatMap(d=>d.items.filter(counted));
  expect(all.filter(x=>x.type==='pathway').length).toBe(3);
  expect(all.filter(x=>x.type==='cardio').length).toBe(1);
  const cardio=all.find(x=>x.type==='cardio');
  expect(cardio.date).toBe(day(4));
  expect(cardio.soft).toBe(true);
  expect(cardio.legs).toBe('light');
  expect(cardio.softWhy).toMatch(/3 jours de club d’affilée/);
  expect(w.days[6].items.length).toBe(0);
  expect(SP.violations(s,w)).toEqual([]);
  // Un seul jour de club la veille : le cardio garde ses impacts.
  const t=yunus();t.basketProfile.practiceDays=[3];t.dossier.answers.practiceDays=[3];
  const c2=SP.weekSchedule(t,MONDAY,MONDAY).days.flatMap(d=>d.items).find(x=>x.type==='cardio');
  expect(c2.soft).toBeFalsy();
});

test('club d’hier : sans réponse rien ne change ; « intense » allège ; « léger » garde la séance', ()=>{
  const s=yunus(),wed=day(2);
  let r=TL.recovery(s,wed);
  expect(r.ask).toBe(day(1));
  expect(r.level).toBe('normal');expect(r.avoidImpact).toBe(false);expect(r.setsFactor).toBe(1);
  s.clubLog=TL.setClubFeel(s,day(1),'hard');
  r=TL.recovery(s,wed);
  expect(r.ask).toBe(null);
  expect(r.level).toBe('reduced');expect(r.avoidImpact).toBe(true);expect(r.setsFactor).toBeLessThan(1);
  expect(r.reasons[0]).toMatch(/Club intense hier/);
  s.clubLog=TL.setClubFeel(s,day(1),'light');
  r=TL.recovery(s,wed);
  expect(r.level).toBe('normal');expect(r.avoidImpact).toBe(false);
  // Une seule réponse par jour : la dernière gagne.
  expect(s.clubLog.filter(x=>x.date===day(1)).length).toBe(1);
  // Lundi (lendemain du dimanche de repos) : aucune question.
  expect(TL.recovery(s,MONDAY).ask).toBe(null);
});

test('alléger une séance : moins de séries, sans sauts, le soin et le minimum restent', ()=>{
  const plan={exercises:[
    {id:'a',name:'Squat',sets:3,rest:90},{id:'b',name:'Sauts sur boîte',sets:3,rest:90,impact:true,kind:'plyo'},
    {id:'c',name:'Soulevé',sets:4,rest:120},{id:'d',name:'Soin genou',sets:2,rest:30,pathwayRole:'soin',impact:true}],
    format:'classic',estimatedMinutes:45,reasons:['Étape 2']};
  const rec={level:'reduced',avoidImpact:true,setsFactor:.7,restFactor:1.2,reasons:['Club intense hier : séance allégée.']};
  const out=TL.lighten(plan,rec,ex=>ex.reduce((n,e)=>n+e.sets*60,0));
  expect(out.exercises.map(e=>e.id)).toEqual(['a','c','d']);
  expect(out.exercises.find(e=>e.id==='a').sets).toBe(2);
  expect(out.exercises.find(e=>e.id==='d').sets).toBe(2);
  expect(out.estimatedMinutes).toBeLessThan(45);
  expect(out.dayAdjust.removed).toEqual(['Sauts sur boîte']);
  expect(out.reasons[0]).toMatch(/Club intense/);
  // Déjà allégée : rien ne change une deuxième fois.
  expect(TL.lighten(out,rec)).toBe(out);
  // Retirer les sauts viderait la séance : on garde les exercices, on baisse seulement le volume.
  const tiny={exercises:[{id:'x',name:'Pogos',sets:3,impact:true},{id:'y',name:'Squat',sets:3}],format:'classic'};
  expect(TL.lighten(tiny,rec).exercises.length).toBe(2);
});

test('la phrase « pourquoi » de l’accueil suit le club', ()=>{
  const s=yunus();
  expect(TL.explain(s,MONDAY,{type:'pathway',legs:'heavy'})).toMatch(/Club demain/);
  expect(TL.explain(s,day(1),{type:'warmup'})).toMatch(/Club ce soir/);
  expect(TL.explain(s,day(4),{type:'cardio',soft:true})).toMatch(/3 jours de club d’affilée/);
  s.clubLog=TL.setClubFeel(s,day(1),'hard');
  expect(TL.explain(s,day(2),{type:'pathway'})).toMatch(/Club intense hier/);
});

test('sauvegarde : le ressenti du club est gardé, nettoyé, et absent des anciennes sauvegardes sans erreur', ()=>{
  const s=yunus();s.clubLog=[{date:day(1),feel:'hard'},{date:'pas une date',feel:'hard'},{date:day(2),feel:'énorme'}];
  const back=PT.importBundle(JSON.stringify(PT.exportBundle(s))).state;
  expect(back.clubLog).toEqual([{date:day(1),feel:'hard'}]);
  const old=yunus();delete old.clubLog;
  expect(PT.validateState(old).clubLog).toEqual([]);
});

test('accueil le mercredi : « Le club d’hier » → Intense : version légère, raison visible, séance allégée dans l’aperçu', async ({page})=>{
  await page.clock.install({time:new Date(`${day(2)}T09:00:00`)});
  const s=yunus();
  await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('rh_personal_v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(s));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#today');
  const feel=page.getByRole('group',{name:'Le club d’hier ?'});
  await expect(feel).toBeVisible({timeout:20000});
  // Sans réponse : séance prévue normale.
  await expect(page.locator('.today-plan-tag').first()).toHaveText(/Aujourd’hui/);
  const normal=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('rh_personal_v1'));return s.clubLog||[];});
  expect(normal).toEqual([]);
  await feel.getByRole('button',{name:'Intense'}).click();
  await expect(feel).toBeHidden();
  await expect(page.locator('.today-plan-tag').first()).toHaveText(/Version légère/);
  await expect(page.locator('.today-plan-why')).toHaveText(/Club intense hier/);
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rh_personal_v1')).clubLog)).toEqual([{date:'2026-12-22',feel:'hard'}]);
  await page.getByRole('button',{name:/Préparer ma séance/}).click();
  await expect(page.locator('.day-adjust')).toContainText(/Club intense hier/);
  await expect.poll(()=>page.evaluate(()=>!!JSON.parse(localStorage.getItem('rh_personal_v1')).draft?.dayAdjust)).toBe(true);
  const draft=await page.evaluate(()=>JSON.parse(localStorage.getItem('rh_personal_v1')).draft);
  expect(draft.exercises.filter(e=>e.pathwayRole!=='soin'&&(e.impact||e.kind==='plyo')).length).toBe(0);
});
