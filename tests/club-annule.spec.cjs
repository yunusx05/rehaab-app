const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const SP=require('../season-plan.js');
const TL=require('../training-load.js');
const {MONDAY,day,yunus,open,stored}=require('./fixtures/yunus.cjs');

// Lot 57 : entraînements de club annulés, un jour ou une période. Semaine type : club mardi, mercredi, jeudi.
const real=w=>w.days.flatMap(d=>d.items).filter(x=>!['care','warmup'].includes(x.type));
const cardios=w=>real(w).filter(x=>x.type==='cardio');
const clubDays=w=>w.days.filter(d=>d.club.practice).map(d=>d.weekday);

// Lot 64 : le club en pause n'ajoute plus de cardio, les jours libérés vont à la force.
test('deux semaines sans club : jours libérés, pas de cardio en plus, règles respectées, puis retour à la normale', ()=>{
  const s=yunus(),r=SP.cancelClub(s,MONDAY,day(13),MONDAY);
  expect(r.ok).toBe(true);expect(r.dates.length).toBe(6);expect(r.back).toBe('2027-01-05');
  for(const m of [MONDAY,day(7)]){
    const w=SP.weekSchedule(r.state,m,MONDAY);
    expect(clubDays(w)).toEqual([]);
    expect(cardios(w).length).toBe(1);
    expect(real(w).filter(x=>x.type==='pathway').length).toBe(3);
    expect(w.days.flatMap(d=>d.items).some(x=>x.type==='warmup')).toBe(false);
    expect(SP.violations(r.state,w)).toEqual([]);
    expect(w.days[6].items.length).toBe(0);
  }
  const after=SP.weekSchedule(r.state,day(14),MONDAY);
  expect(clubDays(after)).toEqual([1,2,3]);expect(cardios(after).length).toBe(1);
  // Le calcul de charge voit la même chose que le planning ; les jours de club réglés ne sont pas touchés.
  for(let i=0;i<21;i++)expect(TL.club(r.state,day(i)).practice).toBe(SP.clubOf(r.state,day(i)).practice);
  expect(TL.recovery(r.state,day(2)).ask).toBe(null);
  expect(r.state.basketProfile.practiceDays).toEqual([1,2,3]);
});

test('un seul jour annulé : les autres restent, aucun cardio en plus', ()=>{
  const r=SP.cancelClub(yunus(),day(2),day(2),day(1)),w=SP.weekSchedule(r.state,MONDAY,day(1));
  expect(clubDays(w)).toEqual([1,3]);expect(cardios(w).length).toBe(1);
  expect(SP.violations(r.state,w)).toEqual([]);
});

test('annulation en milieu de semaine : le passé garde ses jours, aucune séance ne tombe sur un jour passé', ()=>{
  for(let n=0;n<7;n++) for(const doneMonday of [true,false]){
    const s=yunus(),now=day(n);
    const mon=SP.weekSchedule(s,MONDAY,MONDAY).days[0].items.find(x=>x.type==='pathway');
    if(doneMonday&&n>0)s.sessions=[{id:'a',date:MONDAY,source:'pathway',pathwayDay:mon.day,exercises:[],entries:{}}];
    const past=w=>w.days.filter(d=>d.date<now).flatMap(d=>d.items).filter(x=>x.type!=='warmup').map(x=>`${x.key}:${x.date}:${x.status}`);
    const before=past(SP.weekSchedule(s,MONDAY,now)),r=SP.cancelClub(s,now,SP.at(now,13),now);
    expect(r.ok).toBe(true);
    expect(past(SP.weekSchedule(r.state,MONDAY,now))).toEqual(before);
    const back=SP.resumeClub(r.state,now),w=SP.weekSchedule(back,MONDAY,now);
    expect(past(w)).toEqual(before);expect(clubDays(w)).toEqual([1,2,3]);expect(SP.clubPause(back,now)).toBe(null);
  }
});

test('reprise anticipée : les entraînements déjà sautés restent annulés dans l’historique', ()=>{
  const r=SP.cancelClub(yunus(),day(1),day(14),day(1)),back=SP.resumeClub(r.state,day(3));
  expect(back.calendar.clubOff).toEqual([{from:day(1),to:day(2)}]);
  expect(SP.clubOf(back,day(1)).practice).toBe(false);expect(SP.clubOf(back,day(3)).practice).toBe(true);
});

test('dates refusées, match gardé, entraînement ajouté après coup, sauvegarde', ()=>{
  const s=yunus();
  expect(SP.cancelClub(s,day(0),day(1),day(2)).ok).toBe(false);
  expect(SP.cancelClub(s,day(3),day(1),MONDAY).ok).toBe(false);
  expect(SP.cancelClub(s,day(4),day(5),MONDAY).why).toMatch(/Aucun entraînement/);
  expect(SP.cancelClub(s,'',day(5),MONDAY).ok).toBe(false);
  s.events=[{id:'m',date:day(5),type:'match',title:'Match'},{id:'c',date:day(4),type:'club',title:'Club'}];
  const r=SP.cancelClub(s,MONDAY,day(6),MONDAY);
  expect(SP.clubOf(r.state,day(5)).match).toBe(true);
  expect(r.state.events.map(e=>e.id)).toEqual(['m']);
  const added={...r.state,events:[...r.state.events,{id:'n',date:day(2),type:'club',title:'Club'}]};
  expect(SP.clubOf(added,day(2)).practice).toBe(true);expect(TL.club(added,day(2)).practice).toBe(true);
  const back=PT.importBundle(JSON.stringify(PT.exportBundle(r.state))).state;
  expect(back.calendar.clubOff).toEqual([{from:MONDAY,to:day(6)}]);
  expect(SP.validateCalendar({clubOff:[{from:'x',to:day(1)},{from:day(3),to:day(1)}]}).clubOff).toBeUndefined();
});

test('écran : Un imprévu → club annulé → 2 semaines, rappel sur l’accueil, puis « Le club reprend »', async ({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,yunus(),{date:day(1)});
  await page.getByRole('button',{name:/Fatigué, douleur ou imprévu/}).click({timeout:20000});
  await page.getByRole('button',{name:/Entraînement de club annulé/}).click();
  await expect(page.getByRole('button',{name:'Aujourd’hui',exact:true}).first()).toBeVisible();
  await page.getByRole('button',{name:'Une période'}).click();
  await page.getByRole('button',{name:'2 semaines'}).click();
  await expect(page.locator('.club-off')).toContainText('6 entraînements annulés');
  if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/club-off.png`});
  await page.getByRole('button',{name:/Adapter mon programme/}).click();
  const note=page.locator('.club-pause-note');
  await expect(note).toContainText('Retour mardi 5 janvier');
  await expect.poll(async()=>(await stored(page)).calendar.clubOff).toEqual([{from:day(1),to:day(14)}]);
  await expect(page.locator('#today-plan-title')).not.toHaveText(/Échauffement avant le club/);
  if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/accueil.png`});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await note.getByRole('button',{name:'Le club reprend'}).click();
  await expect(note).toBeHidden();
  await expect.poll(async()=>(await stored(page)).calendar.clubOff).toBeUndefined();
  expect(errors).toEqual([]);
});

test('écran : un seul jour, ouvert depuis « Ma semaine »', async ({page})=>{
  await open(page,yunus(),{route:'themes'});
  await page.getByRole('button',{name:/Entraînement annulé, un jour ou une période/}).click({timeout:20000});
  await page.getByRole('button',{name:/mercredi 23 décembre/}).click();
  await page.getByRole('button',{name:/Adapter mon programme/}).click();
  await expect.poll(async()=>(await stored(page)).calendar.clubOff).toEqual([{from:day(2),to:day(2)}]);
  await expect(page.locator('.club-pause-note')).toContainText('Pas de club mercredi 23 décembre');
});
