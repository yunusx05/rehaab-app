const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const PD=require('../player-dossier.js');
const BP=require('../basket-pathway.js');
const SP=require('../season-plan.js');
const SK=require('../basket-skills.js');

// Lot 46 : la semaine de Yunus (07/12/2026). Club mardi, mercredi, jeudi ; dimanche repos ; 4 séances ; étape 2.
// Une séance par jour, 3 forces + 1 cardio, échauffement avant chaque entraînement de club, bilan sur 4.
const MONDAY='2026-12-07';
function yunus(){
  let s=PT.initialState();s.profile.name='Y';
  s=PD.saveChapter(s,'game',{position:'arriere',club:'yes',practiceDays:[1,2,3],matchDay:'none',season:'in'});
  s=PD.saveChapter(s,'life',{sessions:'4',freeDays:[0,1,2,3,4,5],maxMinutes:'60',places:['home','court','outdoor'],equipment:['dumbbells','barbell','bench','bands']});
  s.basketProfile={...(s.basketProfile||{}),practiceDays:[1,2,3],matchDay:null};
  s.calendar={...SP.blankCalendar(),week:{6:'off'}};
  s.cardio={perWeek:3,chosen:true};
  s.skills=SK.saveProfile(null,{answers:{},tests:{}});
  s.pathway=BP.create({startStep:2,now:'2026-11-30'});
  s.seasonPlan={start:'2026-11-30'};
  return s;
}
const counted=x=>x.type!=='care'&&x.type!=='warmup';

test('semaine claire : une séance par jour, 3 forces + 1 cardio, rien d’autre au planning', ()=>{
  const s=yunus(),w=SP.weekSchedule(s,MONDAY,MONDAY);
  w.days.forEach(d=>expect(d.items.filter(counted).length).toBeLessThanOrEqual(1));
  const all=w.days.flatMap(d=>d.items.filter(counted));
  expect(all.filter(x=>x.type==='pathway').length).toBe(3);
  expect(all.filter(x=>x.type==='cardio').length).toBe(1);
  expect(all.every(x=>['pathway','cardio'].includes(x.type))).toBe(true);
  expect(all.some(x=>x.kind==='wod')).toBe(false);
  expect(w.days[6].items.length).toBe(0); // dimanche : repos
  expect(SP.violations(s,w)).toEqual([]);
});

test('jours de club : jamais de jambes lourdes ni de cardio, une force légère au plus, et l’échauffement avant le club', ()=>{
  const s=yunus(),w=SP.weekSchedule(s,MONDAY,MONDAY);
  [1,2,3].forEach(i=>{
    const d=w.days[i];
    expect(d.club.practice).toBe(true);
    expect(d.items.some(x=>x.legs==='heavy'||x.type==='cardio')).toBe(false);
    const wu=d.items.filter(x=>x.type==='warmup');
    expect(wu.length).toBe(1);
    expect(wu[0].label).toMatch(/Échauffement avant le club/);
  });
  expect(w.days.filter((d,i)=>[1,2,3].includes(i)&&d.items.some(x=>x.type==='pathway')).length).toBe(1);
  // L'échauffement n'est pas une séance : rien de plus sur les jours sans club.
  [0,4,5,6].forEach(i=>expect(w.days[i].items.some(x=>x.type==='warmup')).toBe(false));
});

test('bilan : compté sur 4, jamais sur les échauffements', ()=>{
  const s=yunus(),r=SP.review(s,MONDAY);
  expect(r.planned).toBe(4);
  expect(r.missed.some(l=>/Échauffement/.test(l))).toBe(false);
});

test('2 séances de force voulues : 2 forces + 1 cardio', ()=>{
  const s=yunus();s.dossier.answers.sessions='2';
  const all=SP.weekSchedule(s,MONDAY,MONDAY).days.flatMap(d=>d.items.filter(counted));
  expect(all.filter(x=>x.type==='pathway').length).toBe(2);
  expect(all.filter(x=>x.type==='cardio').length).toBe(1);
});

test('anciens types de journée « Skills » et « Shooting » : lus comme « Auto »', ()=>{
  const s=yunus();s.calendar.week={1:'skills',3:'shooting',5:'both',6:'off'};
  expect(SP.dayMode(s,'2026-12-08')).toBe('auto');
  expect(SP.dayMode(s,'2026-12-10')).toBe('auto');
  expect(SP.dayMode(s,'2026-12-12')).toBe('muscu');
  expect(Object.keys(SP.modesFor(s,MONDAY))).toEqual(['auto','muscu','off']);
});

test('écran « Ma semaine » : cocher mercredi ajoute un jour de club partout', async ({page})=>{
  const s=yunus();s.basketProfile.practiceDays=[1,3];s.dossier.answers.practiceDays=[1,3];s.profile.onboarded=true;
  await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('rh_personal_v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(s));
  await page.goto('/#themes');
  await expect(page.getByRole('heading',{name:'Mon programme.'})).toBeVisible({timeout:20000});
  await page.getByRole('group',{name:'Jours d’entraînement au club'}).getByRole('button',{name:'Mer'}).click();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rh_personal_v1')).basketProfile.practiceDays)).toEqual([1,2,3]);
  const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('rh_personal_v1')));
  expect(data.dossier.answers.practiceDays).toEqual([1,2,3]);
  await expect(page.getByText(/Cette semaine : 3 forces \+ 1 cardio/)).toBeVisible();
});
