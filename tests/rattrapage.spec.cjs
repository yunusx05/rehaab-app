// Lot 59 : jour manqué, réserve, et version 10 min « pas envie ».
const {test,expect}=require('@playwright/test');
const SP=require('../season-plan.js'),BP=require('../basket-pathway.js'),BC=require('../basket-cardio.js'),PT=require('../personal-engine.js');
const {yunus,open,stored,day}=require('./fixtures/yunus.cjs');
test.use({serviceWorkers:'block'}); // pas de mise en cache des vidéos : tests plus rapides
const JEU=day(3),MER=day(2);
const done=(key,date,i=0)=>({id:`s${key}${i}`,date,title:key,source:'pathway',pathwayDay:key,minutes:40,entries:{},exercises:[]});
const items=(s,now)=>SP.weekSchedule(s,now,now).days.flatMap(d=>d.items);
const at=(s,key,now)=>items(s,now).find(x=>x.key===key);
const with_=(s,calendar)=>({...s,calendar});
// Une semaine où seul mercredi est manqué : lundi (A) et la semaine d'avant sont faits.
function base(){const s=yunus({start:day(0)});s.sessions=[done('A',day(0))];return s;}

test('mercredi manqué : jeudi, la séance est en réserve et prend la place du jour',()=>{
  const s=base();
  const r=SP.reserve(s,JEU);
  expect(r).toHaveLength(1);expect(r[0]).toMatchObject({key:'PB',date:MER,origin:'missed'});
  expect(SP.missedStreak(s,JEU)).toBe(1);
  const p=SP.placeReserve(s,'PB',JEU,JEU);expect(p.ok).toBe(true);
  const n=with_(s,p.calendar);
  expect(at(n,'PB',JEU)).toMatchObject({date:JEU,status:'planned'});
  expect(at(n,'PA',JEU)).toMatchObject({date:day(0),status:'done'});
  // Le reste de la semaine ne bouge pas, et il n'y a pas de séance en plus.
  for(const k of ['K4','PC']) expect(at(n,k,JEU).date).toBe(at(s,k,JEU).date);
  expect(SP.reserve(n,JEU)).toEqual([]);
});

test('la séance prévue aujourd’hui glisse au prochain jour libre, sinon elle attend : toujours une par jour',()=>{
  const s=base(),ven=day(4);
  const today=items(s,ven).find(x=>x.date===ven&&x.type!=='warmup');expect(today).toBeTruthy();
  const p=SP.placeReserve(s,'PB',ven,ven);expect(p.ok).toBe(true);expect(p.shifted.map(x=>x.key)).toEqual([today.key]);
  const n=with_(s,p.calendar),perDay=SP.weekSchedule(n,ven,ven).days.map(d=>d.items.filter(x=>!['care','warmup'].includes(x.type)).length);
  expect(Math.max(...perDay)).toBe(1);
  if(p.shifted[0].to) expect(at(n,today.key,ven).date).toBe(p.shifted[0].to);
  else {expect(at(n,today.key,ven)).toBeUndefined();expect(n.calendar.kept.map(k=>k.key)).toContain(today.key);
    // Pas reproposée le jour même, mais dès le lendemain.
    expect(SP.reserve(n,ven).map(x=>x.key)).not.toContain(today.key);expect(SP.reserve(n,day(5)).map(x=>x.key)).toContain(today.key);}
});

test('reporter sans jour libre : gardée en réserve ; annuler ou laisser tomber : non',()=>{
  const s=base(),sam=day(5),k=items(s,sam).find(x=>x.date===sam).key;
  const post=SP.excuse(s,'postpone',sam);expect(post.why).toMatch(/réserve/);
  expect(SP.reserve(with_(s,post.calendar),day(6)).map(x=>x.key)).toContain(k);
  // « Finalement, je peux » la rend à sa place et vide la réserve.
  const back=SP.unexcuse(with_(s,post.calendar),sam);expect(back.kept).toBeUndefined();expect(at(with_(s,back),k,sam).date).toBe(sam);
  const cancel=SP.excuse(s,'cancel',sam);expect(SP.reserve(with_(s,cancel.calendar),day(6)).map(x=>x.key)).not.toContain(k);
  const e=SP.reserve(s,JEU)[0],dropped=with_(s,SP.dropReserve(s,e));expect(SP.reserve(dropped,JEU)).toEqual([]);
});

test('jour de repos ou excusé accepté ; règle de charge cassée signalée',()=>{
  const s=base(),dim=day(6);
  const p=SP.placeReserve(s,'PB',dim,dim);expect(p.ok).toBe(true);expect(p.warning).toBeNull();expect(at(with_(s,p.calendar),'PB',dim).date).toBe(dim);
  // Jambes lourdes manquées lundi, club mardi soir : c'est dit avant de valider.
  const m=yunus({start:day(0)}),mar=day(1),q=SP.placeReserve(m,'PA',mar,mar);expect(q.ok).toBe(true);expect(q.warning).toMatch(/club/i);
  const ex=SP.excuse(s,'postpone',day(4)),z=with_(s,ex.calendar),r=SP.placeReserve(z,'PB',day(4),day(4));
  expect(r.ok).toBe(true);expect(r.calendar.excused).toBeNull();expect(at(with_(z,r.calendar),'PB',day(4)).date).toBe(day(4));
});

test('nouvelle semaine : pas de dette ; lundi, la faire en premier change seulement l’ordre',()=>{
  const s=yunus({start:day(0)}),lun=day(7);s.sessions=[done('A',day(0)),done('B',MER,1)];
  const r=SP.reserve(s,lun).filter(x=>x.origin==='last-week');expect(r.map(x=>x.key)).toContain('PC');
  const before=items(s,lun).filter(x=>x.type!=='warmup').length,p=SP.placeReserve(s,'PC',lun,lun),n=with_(s,p.calendar);
  expect(at(n,'PC',lun).date).toBe(lun);
  expect(items(n,lun).filter(x=>x.type!=='warmup').length+(n.calendar.kept||[]).length).toBe(before);
  expect(SP.reserve(s,day(9)).filter(x=>x.origin==='last-week')).toEqual([]);
});

test('sauvegardes : anciennes intactes, champs abîmés nettoyés',()=>{
  const old=SP.validateCalendar(SP.blankCalendar());for(const k of ['kept','dropped','reserveHidden'])expect(old[k]).toBeUndefined();
  const v=SP.validateCalendar({...SP.blankCalendar(),kept:[{monday:day(0),key:'PB',date:MER},{monday:'x',key:'PB'},null],dropped:[`${day(0)}:PA`,'<b>',3],reserveHidden:'hier'});
  expect(v.kept).toEqual([{monday:day(0),key:'PB',date:MER}]);expect(v.dropped).toEqual([`${day(0)}:PA`]);expect(v.reserveHidden).toBeUndefined();
});

test('version 10 min : tient la rotation, ne compte ni pour l’étape ni pour le niveau cardio',()=>{
  let p=BP.create({startStep:2,now:day(0)});
  p=BP.markCompleted(p,{step:2,week:1,day:'A',sessionId:'a',date:day(0),ratio:1});
  p=BP.markCompleted(p,{step:2,week:1,day:'B',sessionId:'b',date:MER,ratio:1,mini:true});
  expect(BP.weekStatus(p).next).toBe('C');
  const s=yunus(),vol=BP.gate(PT,{...s,pathway:p},p).criteria.find(c=>c.id==='volume');
  expect(vol.detail).toMatch(/^1 \//);expect(vol.detail).toContain('1 séance de 10 min, non comptée');
  const k=(id,mini)=>({id,date:day(0),source:'cardio',cardioKind:'rope',entries:{},exercises:[],...(mini?{mini:true}:{})});
  expect(BC.levelOf({sessions:[k(1),k(2,true)]},'rope',JEU).done).toBe(1);
});

test('accueil : jeudi, la carte propose la séance de mercredi, en un geste',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,base(),{date:JEU});
  const card=page.locator('.reserve-card');
  await expect(card).toContainText('Hier, pas de séance.',{timeout:20000});await expect(card).toContainText('Haut du corps & armure t’attend.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.waitForTimeout(700);await page.screenshot({path:'test-results/rattrapage-390.png'});
  await card.getByRole('button',{name:'La faire aujourd’hui'}).click();
  await expect(page).toHaveURL(/#preview$/);await page.waitForTimeout(400);
  const d=await stored(page);expect(d.draft).toMatchObject({source:'pathway',pathwayDay:'B'});expect(d.draft.mini).toBeUndefined();
  expect(at(d,'PB',JEU).date).toBe(JEU);expect(errors).toEqual([]);
});

test('accueil : garder en réserve range la carte, laisser tomber la retire',async({page})=>{
  await open(page,base(),{date:JEU});
  const card=page.locator('.reserve-card');await expect(card).toBeVisible({timeout:20000});
  await card.getByText('Autres choix').click();await card.getByRole('button',{name:'Garder en réserve'}).click();
  await expect(card).toHaveCount(0);await page.waitForTimeout(400);
  const d=await stored(page);expect(SP.reserve(d,JEU)).toHaveLength(1);expect(d.calendar.reserveHidden).toBe(JEU);
});

test('deux séances manquées de suite : la version 10 min passe devant, 12 min au plus',async({page})=>{
  await open(page,yunus({start:day(0)}),{date:JEU});
  const card=page.locator('.reserve-card');await expect(card).toContainText('+1 en réserve',{timeout:20000});
  await expect(card.locator('.reserve-actions .btn').first()).toHaveText(/Version 10 min/);
  await card.getByRole('button',{name:/Version 10 min/}).click();
  await expect(page).toHaveURL(/#preview$/);await page.waitForTimeout(400);
  const d=(await stored(page)).draft;
  expect(d).toMatchObject({mini:true,source:'pathway',pathwayDay:'B'});
  expect(d.exercises.length).toBeGreaterThanOrEqual(2);expect(d.exercises.length).toBeLessThanOrEqual(3);
  expect(d.estimatedMinutes).toBeLessThanOrEqual(12);expect(Math.max(...d.exercises.map(e=>e.sets))).toBeLessThanOrEqual(2);
});

test('« Pas envie ? » : sous le bouton du jour, et première raison des imprévus ; le cardio aussi est raccourci',async({page})=>{
  const s=base();s.sessions.push(done('B',MER,1));
  await open(page,s,{date:day(4)});
  await expect(page.locator('.reserve-card')).toHaveCount(0);
  await page.goto('/#mishap');await expect(page.locator('.mishap .choice').first()).toContainText('Pas envie',{timeout:20000});
  await page.locator('.mishap .choice').first().click();await expect(page.getByRole('button',{name:'Lancer mes 10 min'})).toBeVisible();
  await page.goto('/#today');await page.getByRole('button',{name:/Pas envie \? 10 min suffisent/}).click();
  await expect(page).toHaveURL(/#preview$/);await page.waitForTimeout(400);
  const d=(await stored(page)).draft;expect(d).toMatchObject({mini:true,source:'cardio'});expect(d.estimatedMinutes).toBeLessThanOrEqual(12);
});

test('planning : une séance manquée se fait aujourd’hui, avec confirmation si une règle casse',async({page})=>{
  await open(page,yunus({start:day(0)}),{date:day(1),route:'calendar'});
  await page.locator(`#day-${day(0)} .calendar-day-toggle`).click();
  await page.locator(`#day-${day(0)}`).getByRole('button',{name:'La faire aujourd’hui'}).click();
  await expect(page.getByRole('alert')).toContainText('La faire quand même');
  await page.getByRole('button',{name:'Oui, aujourd’hui'}).click();await page.waitForTimeout(400);
  expect(at(await stored(page),'PA',day(1)).date).toBe(day(1));
});
