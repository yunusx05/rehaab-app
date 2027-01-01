// Lot 70 : déplacement. Quelques jours sans matériel : mêmes séances, mêmes jours, plus courtes, au poids du corps ou à l'élastique. Profil inventé.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),JP=require('../player-profile.js'),BP=require('../basket-pathway.js'),SP=require('../season-plan.js');
const TL=require('../training-load.js'),TS=require('../trip-session.js'),RW=require('../rehab-warmup.js');
const {yunus,open,stored,day}=require('./fixtures/yunus.cjs');
test.use({serviceWorkers:'block'});
function joueur(){
  const s=yunus();s.dossier={...s.dossier,answers:{...s.dossier.answers,priorities:['strength','injury','vertical'],measurable:['rim','painfree','firststep'],mainGoal:'athletic'}};
  s.owned=[...s.owned,'kettlebell','legcurl','sliders','landmine','outdoor','rope','miniband'];s.profile.experience='returning';s.profile.impactReady=true;s.profile.barbellSolo=true;
  s.calendar={...s.calendar,courtNear:true,rhythm:[{from:day(0),level:1}],extra:{from:day(0),flush:true,iso:true,wod:true}};
  s.hipProtocol={active:true,startedAt:day(-3),where:'front',side:'right',checks:[{date:day(0),squat:2}],weeks:6,reviews:[]};
  return s;
}
const Real=Date;
function at(date,fn){const now=new Real(`${date}T09:00:00`).getTime();global.Date=class extends Real{constructor(...a){a.length?super(...a):super(now);}static now(){return now;}};try{return fn();}finally{global.Date=Real;}}
const trip=(s,o,now=day(0))=>at(now,()=>{const r=SP.setTrip(s,o,now);expect(r.ok,r.why).toBe(true);return {...s,calendar:r.calendar};});
const week=(s,m=day(0),now=m)=>at(now,()=>SP.weekSchedule(s,m,now));
const where=w=>w.days.flatMap(d=>d.items.filter(x=>x.type!=='warmup').map(x=>`${x.key}@${d.weekday}`)).sort();
const GEARS=[[],['bands'],['miniband'],['bands','miniband']];

test('rien ne bouge : mêmes séances, mêmes jours, seulement plus courtes ; le club manqué n’ajoute rien', ()=>{
  const s=joueur();
  for(const len of [1,3,7,14]) for(let start=0;start<7;start++) for(const club of [false,true]){
    const now=day(start),t=trip(s,{from:now,to:day(start+len-1),minutes:20,gear:[],club},now);
    for(const m of [day(0),day(7),day(14)]){
      const before=week(s,m,now),after=week(t,m,now);
      expect(where(after),`${len} j dès ${start}`).toEqual(where(before));
      expect(SP.violations(t,after)).toEqual([]);
      after.days.forEach((d,i)=>{const on=!!SP.tripOn(t,d.date);expect(!!d.trip).toBe(on);
        expect(d.club.practice).toBe(before.days[i].club.practice&&(!on||club));expect(TL.club(t,d.date).practice).toBe(d.club.practice);
        d.items.forEach(x=>{if(on&&x.status!=='missed'&&x.type!=='warmup')expect(x.minutes).toBeLessThanOrEqual(20);else expect(x.label).toBe(before.days[i].items.find(y=>y.key===x.key).label);});});
    }
  }
});
test('dates : erreurs claires, sauvegarde gardée, retour anticipé, historique conservé', ()=>{
  const s=joueur(),now=day(0);
  expect(SP.setTrip(s,{from:day(3),to:day(1)},now).why).toBe('Le retour est avant le départ.');
  expect(SP.setTrip(s,{from:day(-1),to:day(1)},now).ok).toBe(false);expect(SP.setTrip(s,{from:day(0),to:day(90)},now).ok).toBe(false);expect(SP.setTrip(s,{from:'',to:day(1)},now).ok).toBe(false);
  const t=trip(s,{from:day(1),to:day(5),minutes:30,gear:['bands','bench']});
  expect(t.calendar.trips).toEqual([{from:day(1),to:day(5),minutes:30,gear:['bands']}]);
  expect(SP.validateCalendar(JSON.parse(JSON.stringify(t.calendar))).trips).toEqual(t.calendar.trips);
  expect(PT.validateState(JSON.parse(JSON.stringify(t))).calendar.trips).toEqual(t.calendar.trips);
  // De retour mercredi matin : lundi et mardi restent notés, le reste disparaît.
  expect(SP.endTrip(t,day(3)).trips).toEqual([{from:day(1),to:day(2),minutes:30,gear:['bands']}]);
  expect(SP.endTrip(t,day(0)).trips).toBeUndefined();
  // Prolongé en cours de route : un seul déplacement en cours, le passé n'est pas réécrit.
  const more=trip(t,{from:day(3),to:day(9),minutes:20,gear:[]},day(3));
  expect(more.calendar.trips.map(x=>[x.from,x.to])).toEqual([[day(1),day(2)],[day(3),day(9)]]);
  expect(SP.validateCalendar({trips:[{from:'x',to:day(1)},null,{from:day(2),to:day(1)},{from:day(1),to:day(1),minutes:999,gear:'bands'}]}).trips).toEqual([{from:day(1),to:day(1),minutes:20,gear:[]}]);
});
test('force en déplacement : seulement ce qui est dans la valise, dans la durée, hanche gardée', ()=>{
  for(const gear of GEARS) for(const minutes of [15,20,30]) for(const k of ['A','B','C']){
    const s=trip(joueur(),{from:day(0),to:day(13),minutes,gear}),ok=['bodyweight',...gear];
    const seen=new Set();
    for(let n=0;n<4;n++){
      const p=at(day(0),()=>TS.plan(PT,JP,s,{type:'pathway',day:k},{date:day(0)})),name=`${gear} ${minutes} ${k} ${n}`;
      expect(p.error,name).toBeUndefined();expect(p.estimatedMinutes,name).toBeLessThanOrEqual(minutes+1);
      expect(p.exercises.length,name).toBeGreaterThanOrEqual(3);expect(new Set(p.exercises.map(e=>e.id)).size,name).toBe(p.exercises.length);
      const r=at(day(0),()=>RW.sessionRoutines(PT,JP,s,p,{date:day(0)}));
      [...p.exercises,...r.warmup,...r.cooldown].forEach(e=>{expect(e.needs.every(x=>ok.includes(x)),`${name} ${e.id}`).toBe(true);expect(PT.NEEDS_ROOM).not.toContain(e.id);});
      if(minutes>=20)expect(p.exercises.filter(e=>e.hip).length,name).toBe(2);
      // Le vrai travail : au moins 2 tours, et jamais un simple squat à vide.
      expect(Math.min(...p.exercises.map(e=>e.sets)),name).toBeGreaterThanOrEqual(2);expect(p.exercises.map(e=>e.id)).not.toContain('squat');
      if(gear.includes('bands')&&minutes>=20)expect(p.exercises.some(e=>e.pattern==='pull'),name).toBe(true);
      expect([p.source,p.pathwayDay,p.trip,p.mini]).toEqual(['pathway',k,true,true]);
      seen.add(p.exercises.map(e=>e.id).join());
      s.sessions.push({id:`t${n}`,date:day(-40),trip:true,tripForce:true,source:'pathway',exercises:[],entries:{}});
    }
    expect(seen.size,`${gear} ${minutes} ${k}`).toBeGreaterThanOrEqual(3);
  }
});
test('cardio, WOD, isométrie et décrassage : sans matériel, dans la durée, sans parler du club', ()=>{
  for(const gear of GEARS) for(const minutes of [15,20,30]) for(const item of [{type:'cardio',kind:'run'},{type:'cardio',kind:'court'},{type:'cardio',kind:'rope'},{type:'cardio',kind:'sand'},{type:'cardio',kind:'wod'},{type:'iso'},{type:'flush'}]){
    const s=trip(joueur(),{from:day(0),to:day(3),minutes,gear}),p=at(day(0),()=>TS.plan(PT,JP,s,{...item,phase:'step2'},{date:day(0)})),name=`${gear} ${minutes} ${item.kind||item.type}`;
    expect(p.error,name).toBeUndefined();expect(p.trip).toBe(true);
    p.exercises.forEach(e=>expect(e.needs.every(x=>['bodyweight',...gear].includes(x)),`${name} ${e.id}`).toBe(true));
    expect(p.estimatedMinutes,name).toBeLessThanOrEqual(Math.max(minutes,15)+1);
    expect(p.reasons.join(' '),name).not.toMatch(/club/i);
  }
});
test('douleur : les mouvements qui chargent la zone sortent ; signe inhabituel : pas de séance', ()=>{
  const s=trip(joueur(),{from:day(0),to:day(3),minutes:20,gear:['bands']});
  const sore={id:'k',region:'knee',side:'right',severity:5,active:true,date:day(-1),onset:'new',redFlags:false,note:'',followups:[]};
  const p=at(day(0),()=>TS.plan(PT,JP,{...s,symptoms:[sore]},{type:'pathway',day:'A'},{date:day(0)}));
  expect(p.error).toBeUndefined();expect(p.exercises.some(e=>e.impact)).toBe(false);p.exercises.forEach(e=>expect(JP.tolerates(e,[sore]),e.id).toBe(true));
  expect(at(day(0),()=>TS.plan(PT,JP,{...s,symptoms:[{...sore,redFlags:true}]},{type:'pathway',day:'A'},{date:day(0)})).error).toBeTruthy();
});
test('changement d’étape : la séance est cochée, sans compter pour les tests d’étape', ()=>{
  const s=joueur();s.pathway=BP.markCompleted(s.pathway,{step:2,week:1,day:'A',sessionId:'a',date:day(0),partial:false,mini:true,trip:true});
  s.pathway=BP.markCompleted(s.pathway,{step:2,week:1,day:'B',sessionId:'b',date:day(1),partial:false,mini:true});
  const v=BP.gate(PT,s,s.pathway).criteria.find(c=>c.id==='volume');
  expect(v.detail).toMatch(/^0 \//);expect(v.detail).toContain('1 séance de 10 min, non comptée');expect(v.detail).toContain('1 en déplacement, non comptée');
});

test('écran : régler, lancer, faire la séance, puis retour à la normale', async ({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  // Une séance préparée avant le départ, avec la barre : elle ne doit pas rester.
  const s=joueur();s.draft=at(day(0),()=>BP.sessionPlan(PT,JP,s,s.pathway,'A'));expect(s.draft.exercises.some(e=>e.needs.includes('barbell'))).toBe(true);
  await open(page,s);
  // Une séance prête ne cache pas « Un imprévu ».
  await page.getByRole('button',{name:/Un imprévu \?/}).click({timeout:20000});
  await page.getByRole('button',{name:/Autre empêchement/}).click();
  await page.getByRole('button',{name:/Je pars en déplacement/}).click();
  const go=page.getByRole('button',{name:/Adapter mes séances/});
  await expect(go).toBeDisabled();await expect(page.locator('.trip-form')).toContainText('Il manque ta réponse pour l’élastique.');
  await page.getByRole('button',{name:'5 jours',exact:true}).click();
  await page.getByRole('button',{name:'Le long',exact:true}).click();
  const info=page.locator('.trip-form [role=status]');
  await expect(info).toContainText('2 séances adaptées, le même jour qu’avant.');await expect(info).toContainText('Retour à la normale samedi 26 décembre');
  await expect(page.locator('.trip-form')).toContainText('Tes 3 entraînements de club ?');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/deplacement-form.png`,fullPage:true});
  await go.click();
  const note=page.locator('.trip-note');
  await expect(note).toContainText('En déplacement jusqu’au vendredi 25 décembre : 20 min par séance, avec ton élastique.');
  await expect(page.locator('#today-plan-title')).toHaveText('Corps entier · élastique');
  await expect.poll(async()=>(await stored(page)).draft).toBeNull();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/deplacement-accueil.png`});
  await page.getByRole('button',{name:/Préparer ma séance/}).click();
  await expect.poll(async()=>(await stored(page)).draft?.trip).toBe(true);
  const draft=(await stored(page)).draft;
  expect(draft.exercises.every(e=>e.needs.every(n=>['bodyweight','bands'].includes(n)))).toBe(true);expect(draft.exercises.filter(e=>e.hip).length).toBe(2);
  await expect(page.locator('.visual-preview')).toContainText('Corps entier · élastique');
  if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/deplacement-apercu.png`,fullPage:true});
  // Séance enregistrée : cochée dans la semaine, sans compter pour l'étape.
  await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('rh_personal_v1')),d=window.PersonalTraining.startDraft(s.draft,s);Object.values(d.entries).flat().forEach(r=>{Object.assign(r,{done:true,reps:'8',left:'8',right:'8',seconds:'20',result:'passed'});});
    s.draft={...d,ready:true,warmupDone:true,cooldownDone:true,reviewing:true};localStorage.setItem('rh_personal_v1',JSON.stringify(s));});
  await page.goto('/#session');await page.reload();
  await page.getByRole('button',{name:'Effort 6 sur 10'}).click({timeout:20000});
  await page.getByRole('button',{name:/Enregistrer ma séance/}).click();
  await expect.poll(async()=>(await stored(page)).pathway.completed.map(c=>[c.day,c.mini,c.trip])).toEqual([['A',true,true]]);
  await page.goto('/#today');
  await expect(page.locator('#today-plan-title')).toHaveText('Séance du jour faite.');
  await note.getByRole('button',{name:'Je suis de retour'}).click();
  await expect(note).toBeHidden();
  await expect.poll(async()=>(await stored(page)).calendar.trips).toBeUndefined();
  expect(errors).toEqual([]);
});
test('écran : jour de repos et « Mon programme » mènent au déplacement ; les jours concernés sont marqués', async ({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await open(page,joueur(),{date:day(6)});
  await page.getByRole('button',{name:/Tu pars en déplacement/}).click({timeout:20000});
  await page.getByLabel('Départ').fill(day(7));await expect(page.getByLabel('Dernier jour')).toHaveValue(day(9));
  await page.getByRole('button',{name:'1 semaine'}).click();await page.getByRole('button',{name:'Non',exact:true}).click();
  await expect(page.locator('.trip-form')).toContainText('Avec un élastique long dans la valise');
  await page.getByRole('button',{name:'30 min'}).click();await page.getByRole('button',{name:'J’y vais quand même'}).click();
  await page.getByRole('button',{name:/Adapter mes séances/}).click();
  await expect(page.locator('.trip-note')).toContainText('Déplacement du lundi 28 décembre au dimanche 3 janvier : 30 min par séance, sans matériel.');
  await expect.poll(async()=>(await stored(page)).calendar.trips).toEqual([{from:day(7),to:day(13),minutes:30,gear:[],club:true}]);
  await page.goto('/#calendar/prochaine');
  await expect(page.locator('.calendar-day .trip-badge')).toHaveCount(7);
  await page.locator(`#day-${day(7)}`).click();
  await expect(page.locator(`#day-${day(7)}`)).toContainText('Corps entier · sans matériel');await expect(page.locator(`#day-${day(7)} .day-content li`).first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/deplacement-semaine.png`,fullPage:true});
  await page.getByRole('button',{name:'Modifier'}).click();
  await expect(page.getByRole('button',{name:'30 min'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Annuler ce déplacement'}).click();
  await expect.poll(async()=>(await stored(page)).calendar.trips).toBeUndefined();
  expect(errors).toEqual([]);
});
