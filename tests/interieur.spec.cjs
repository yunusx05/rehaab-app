// Lot 60 : exercices en extérieur coupés (toujours ou un seul jour). Les séances du planning se font alors à la maison,
// dans 2 m × 2 m, avec un travail équivalent, et comptent comme la séance prévue.
const {test,expect}=require('@playwright/test');
const fs=require('fs'),path=require('path');
const PT=require('../personal-engine.js'),JP=require('../player-profile.js'),SP=require('../season-plan.js'),BC=require('../basket-cardio.js'),BP=require('../basket-pathway.js'),F=require('./fixtures/yunus.cjs');
const OUT=['court','outdoor','sand','hoop'];
const T=PT.dateKey();
function joueur({outside=true,owned=[]}={}){const s=F.yunus();s.owned=[...s.owned,...owned];s.checkIn.equipment=s.owned;s.calendar=SP.setOutside(s,outside);return s;}
const faites=(s,kind,n)=>{s.sessions=Array.from({length:n},(_,i)=>({id:`${kind}${i}`,date:SP.at(T,-3-i),title:'Cardio',minutes:20,source:'cardio',cardioKind:kind,exercises:[],entries:{x:[{done:true,pain:false}]}}));return s;};

test('réglage : dehors par défaut, coupé en général ou pour un seul jour, gardé à l’export',()=>{
  const s=joueur();
  expect(SP.outsideOn(s,T)).toBe(true);expect(SP.validateCalendar(s.calendar).outside).toBeUndefined();
  s.calendar=SP.setPlaceDay(s,T,'in');
  expect(SP.outsideOn(s,T)).toBe(false);expect(SP.outsideOn(s,SP.at(T,1))).toBe(true);
  // Lot 64 : « dehors » est une réponse, gardée comme l'autre.
  s.calendar=SP.setPlaceDay(s,T,'out');expect(s.calendar.placeDays).toEqual({[T]:'out'});
  s.calendar=SP.setOutside(s,false);
  expect(SP.outsideOn(s,SP.at(T,9))).toBe(false);
  s.calendar=SP.setPlaceDay(s,T,'out');expect(SP.outsideOn(s,T)).toBe(true);expect(SP.outsideOn(s,SP.at(T,1))).toBe(false);
  const back=PT.importBundle(JSON.stringify(PT.exportBundle(s))).state;
  expect(back.calendar.outside).toBe(false);expect(back.calendar.placeDays).toEqual({[T]:'out'});
  // Valeurs abîmées : nettoyées, jamais bloquantes.
  expect(SP.validateCalendar({placeDays:{x:'in',[T]:'bof'},outside:'non'})).not.toHaveProperty('placeDays');
});

test('cardio à la maison : rien qui demande le terrain ou de la longueur, même sorte, quatre niveaux',()=>{
  for(const bike of [true,false])for(const kind of ['court','run','sand']){
    const seen=[];
    for(let lv=0;lv<4;lv++){
      const s=faites(joueur({outside:false,owned:['sand']}),kind,lv*2);if(!bike)s.owned=s.owned.filter(x=>x!=='bike');
      const p=BC.plan(PT,JP,s,kind);
      expect(p.error).toBeUndefined();expect(p.cardioKind).toBe(kind);expect(p.source).toBe('cardio');expect(p.cardioLevel).toBe(lv);expect(p.atHome).toBe(true);
      for(const e of p.exercises){expect(PT.fitsHome(e),e.id).toBe(true);expect(PT.allowed(e,s,p.check),e.id).toBe(true);if(e.measure==='seconds')expect(e.seconds).toBeLessThanOrEqual(40);}
      expect(p.estimatedMinutes).toBeGreaterThanOrEqual(12);expect(p.estimatedMinutes).toBeLessThanOrEqual(26);
      seen.push(p.exercises.reduce((n,e)=>n+e.sets*(e.measure==='seconds'?e.seconds:(e.targetMax||8)*3),0));
    }
    // Chaque niveau demande plus de travail que le premier.
    expect(Math.min(...seen.slice(1)),`${kind} ${seen}`).toBeGreaterThan(seen[0]);
  }
  const ids=BC.plan(PT,JP,joueur({outside:false}),'court').exercises.map(e=>e.id);
  expect(ids).toEqual(['home-sprint','home-lateral-run','home-diag-shuffle','drop-squat']);
});

test('sans impact : douleur, consigne, voisins ; et dehors, rien ne change',()=>{
  const s=joueur({outside:false});s.owned=s.owned.filter(x=>x!=='bike');
  const soft=BC.plan(PT,JP,s,'court',{soft:true,softWhy:'Consigne.'});
  expect(soft.exercises.length).toBeGreaterThan(2);expect(soft.exercises.some(e=>e.impact)).toBe(false);expect(soft.reasons).toContain('Consigne.');
  const pain=joueur({outside:false});pain.symptoms=[{id:'k',region:'knee',active:true,severity:4,date:T}];
  const pp=BC.plan(PT,JP,pain,'run');expect(pp.exercises.some(e=>e.impact)).toBe(false);expect(pp.cardioSoft).toBe(true);
  const quiet=joueur({outside:false});quiet.calendar.homeQuiet=true;
  for(const k of ['court','run'])expect(BC.plan(PT,JP,quiet,k).exercises.some(e=>e.impact)).toBe(false);
  expect(BP.sessionPlan(PT,JP,quiet,quiet.pathway,'A').exercises.some(e=>e.impact)).toBe(false);
  expect(BC.plan(PT,JP,joueur(),'court').exercises[0].id).toBe('court-shuttle');
});

test('séances de force : à la maison même si le terrain est à côté, sprints remplacés par des efforts courts',()=>{
  for(let step=1;step<=5;step++)for(const day of BP.stepById(step).days){
    const s=joueur({outside:false});s.calendar.courtNear=true;s.pathway=BP.create({startStep:step});
    const p=BP.sessionPlan(PT,JP,s,s.pathway,day.key);
    expect(p.error).toBeUndefined();expect(p.pathwayDay).toBe(day.key);
    for(const e of p.exercises){expect(PT.fitsHome(e),`${step}${day.key} ${e.id}`).toBe(true);expect(PT.allowed(e,s,p.check),e.id).toBe(true);if(e.id.startsWith('home-'))expect(e.seconds).toBeLessThanOrEqual(30);}
  }
  // Séance à la maison par défaut (terrain loin) : plus de geste minuté tenu 18 minutes d'affilée.
  const d=joueur();d.pathway=BP.create({startStep:4});
  expect(BP.sessionPlan(PT,JP,d,d.pathway,'B').exercises.filter(e=>e.swappedFrom&&e.measure==='seconds').every(e=>e.seconds<=60)).toBe(true);
});

test('« Remplacer » pendant une séance à la maison : jamais le terrain ; la séance coche le cardio prévu',()=>{
  const s=joueur({outside:false}),p=BC.plan(PT,JP,s,'court');
  for(const e of p.exercises)for(const a of PT.alternatives(e,s,p.check,p.exercises.map(x=>x.id)))expect(PT.fitsHome(a),a.id).toBe(true);
  expect(p.check.equipment.some(n=>OUT.includes(n))).toBe(false);
  // Sans club : pas de version sans impact imposée par trois soirs d'affilée.
  s.basketProfile={...s.basketProfile,practiceDays:[]};
  const M='2026-12-21',week=SP.weekSchedule(s,M,M),item=week.days.flatMap(d=>d.items).find(x=>x.type==='cardio');
  expect(item).toMatchObject({kind:'court',place:'home'});
  s.sessions=[{id:'c',date:item.date,title:p.title,minutes:18,source:'cardio',cardioKind:'court',exercises:[],entries:{x:[{done:true}]}}];
  expect(SP.weekSchedule(s,M,M).days.flatMap(d=>d.items).find(x=>x.type==='cardio').status).toBe('done');
  expect(BC.levelOf(s,'court',item.date).done).toBe(1);
});

test('fiches maison : une vidéo, une source créditée, 3 consignes courtes',()=>{
  const win={};new Function('window',fs.readFileSync(path.join(__dirname,'../exercise-media.js'),'utf8')+fs.readFileSync(path.join(__dirname,'../drill-sources.js'),'utf8'))(win);
  const list=PT.catalog.filter(e=>e.id.startsWith('home-'));expect(list.length).toBe(9);
  for(const e of list){const m=win.RehaabMedia[e.id];expect(m?.video,e.id).toBeTruthy();expect(fs.existsSync(path.join(__dirname,'..',m.video))).toBe(true);expect(fs.existsSync(path.join(__dirname,'..',m.poster))).toBe(true);
    expect(win.RehaabSources[e.id]?.[0].url).toContain('youtube.com');expect(e.needs).toEqual(['bodyweight']);}
});

// Semaine de test : cardio (navettes) le vendredi.
const friday=()=>{const s=joueur();const it=SP.weekSchedule(s,F.MONDAY,F.MONDAY).days.flatMap(d=>d.items).find(x=>x.type==='cardio');
  s.basketProfile={...s.basketProfile,practiceDays:[]};const again=SP.weekSchedule(s,F.MONDAY,F.MONDAY).days.flatMap(d=>d.items).find(x=>x.type==='cardio'&&x.kind==='court'&&!x.soft);return {s,date:(again||it).date};};
test('écran : le jour du cardio, l’app demande le lieu ; on peut changer d’avis sur l’accueil et dans l’aperçu',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const {s,date}=friday();
  await F.open(page,s,{date});
  // Une séance manquée attend : le bouton du jour reste discret, et l'aperçu pose la question.
  await page.getByRole('button',{name:/Préparer ma séance/}).click({timeout:20000});
  await page.locator('.place-ask').getByRole('button',{name:'Au terrain'}).click();
  await expect(page.locator('.place-note')).toContainText('Se fait au terrain');
  await page.waitForTimeout(400);expect((await F.stored(page)).calendar.placeDays).toEqual({[date]:'out'});
  await page.goto('/#today');await page.getByRole('button',{name:'Annuler la séance en cours'}).click();await page.getByRole('button',{name:'Oui, annuler la séance'}).click();
  await page.getByRole('button',{name:'Faire à la maison'}).click();
  await expect(page.locator('#today-plan-title')).toHaveText('Cardio maison · appuis et sprints sur place');
  await page.getByRole('button',{name:/Préparer ma séance/}).click();
  await expect(page.locator('.exercise-list')).toContainText('Sprint sur place');
  await expect(page.locator('.exercise-list')).not.toContainText('Navettes');
  await page.screenshot({path:'test-results/interieur-apercu.png'});
  await page.getByRole('button',{name:'Finalement, au terrain'}).click();
  await expect(page.locator('.exercise-list')).toContainText('Navettes sur le terrain');
  await page.waitForTimeout(400);expect((await F.stored(page)).calendar.placeDays).toEqual({[date]:'out'});
  await page.getByRole('button',{name:'Faire à la maison'}).click();
  await expect(page.locator('.exercise-list')).toContainText('Course latérale sur place');
  await page.waitForTimeout(400);expect((await F.stored(page)).draft.cardioKind).toBe('court');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
test('écran « Ma semaine » : couper l’extérieur change le planning',async({page})=>{
  const {s}=friday();await F.open(page,s,{route:'themes'});
  await page.getByText('Où je m’entraîne').click({timeout:20000});
  await page.getByRole('button',{name:'Non, tout à la maison'}).click();
  await page.getByRole('button',{name:'Sans bruit'}).click();
  await page.waitForTimeout(400);const c=(await F.stored(page)).calendar;expect(c.outside).toBe(false);expect(c.homeQuiet).toBe(true);
  await page.getByRole('heading',{name:'Exercices en extérieur'}).scrollIntoViewIfNeeded();
  await page.screenshot({path:'test-results/interieur-reglage.png'});
  await page.getByRole('button',{name:'Ma semaine'}).click();
  await expect(page.locator('.calendar-item',{hasText:/Cardio maison/}).first()).toBeAttached();
  await expect(page.locator('.calendar-week')).not.toContainText('navettes');
});
