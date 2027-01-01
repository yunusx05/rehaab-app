// Lots 68 et 69 : semaine complète (décrassage, isométrie, WOD), charges selon l'effort, barre sans rack, « Mon programme ». Profil inventé.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),JP=require('../player-profile.js'),BP=require('../basket-pathway.js'),SP=require('../season-plan.js');
const BC=require('../basket-core.js'),RW=require('../rehab-warmup.js'),CAR=require('../basket-cardio.js'),TL=require('../training-load.js'),HP=require('../hip-protocol.js');
const {yunus,open,stored,day}=require('./fixtures/yunus.cjs');
test.use({serviceWorkers:'block'});
function joueur({extra=true,hip=true}={}){
  const s=yunus();s.dossier={...s.dossier,answers:{...s.dossier.answers,priorities:['strength','injury','vertical'],measurable:['rim','painfree','firststep'],mainGoal:'athletic'}};
  s.owned=[...s.owned,'kettlebell','legcurl','sliders','landmine','outdoor','rope'];s.profile.experience='returning';s.profile.impactReady=true;s.profile.barbellSolo=true;
  s.calendar={...s.calendar,courtNear:true,rhythm:[{from:day(0),level:1}],...(extra?{extra:{from:day(0),flush:true,iso:true,wod:true}}:{})};
  if(hip)s.hipProtocol={active:true,startedAt:day(-3),where:'front',side:'right',checks:[{date:day(0),squat:2}],weeks:6,reviews:[]};
  return s;
}
const Real=Date;
function at(date,fn){const now=new Real(`${date}T09:00:00`).getTime();global.Date=class extends Real{constructor(...a){a.length?super(...a):super(now);}static now(){return now;}};try{return fn();}finally{global.Date=Real;}}
const week=(s,m=day(0),now=m)=>at(now,()=>SP.weekSchedule(s,m,now));
const keys=w=>w.days.map(d=>d.items.filter(x=>x.type!=='warmup').map(x=>x.kind||x.type).join('+'));
const plan=(s,k,d=day(0))=>at(d,()=>BP.sessionPlan(PT,JP,s,s.pathway,k));
const cat=id=>PT.catalog.find(e=>e.id===id);

test('semaine de club : force, décrassage, isométrie, rien, force, WOD, repos',()=>{
  expect(keys(week(joueur()))).toEqual(['pathway','flush','iso','','pathway','wod','']);
  expect(keys(week(joueur({extra:false})))).toEqual(['pathway','','','','','pathway','']);
  // Elle commence un lundi : la semaine d'avant ne change pas.
  const s=joueur({extra:false});s.calendar=at(day(4),()=>SP.setExtra(s,{},day(4)));
  expect(s.calendar.extra.from).toBe(day(7));expect(keys(week(s,day(0),day(4))).join()).not.toMatch(/flush|iso|wod/);expect(keys(week(s,day(7),day(4)))).toContain('wod');
  // Chaque séance se coupe à part, et la sauvegarde garde le réglage.
  const t=joueur();t.calendar=SP.setExtra(t,{wod:false},day(0));expect(keys(week(t)).join()).not.toContain('wod');
  expect(SP.validateCalendar(JSON.parse(JSON.stringify(t.calendar))).extra).toEqual({from:day(0),flush:true,iso:true,wod:false});
});
test('séances courtes : jamais manquées, jamais en réserve, jamais dans le compte de la semaine',()=>{
  const s=joueur(),w=week(s,day(0),day(6)),small=w.days.flatMap(d=>d.items).filter(x=>x.small);
  expect(small.map(x=>x.status)).toEqual(['skipped','skipped']);
  expect(at(day(6),()=>SP.reserve(s,day(6))).some(e=>['D1','I1'].includes(e.key))).toBe(false);
  expect(at(day(7),()=>SP.review(s,day(0))).planned).toBe(3);
  const r=at(day(1),()=>SP.excuse(s,'postpone',day(1)));expect(r.ok).toBe(true);expect(keys(week({...s,calendar:r.calendar},day(0),day(1))).join()).not.toContain('flush');
});
test('force : travail sur une jambe gardé, mollets et fentes pendant les repos, 47 min au plus',()=>{
  for(const k of ['A','B']) for(const d of [day(0),day(14)]){
    const p=plan(joueur(),k,d);expect(p.error).toBeUndefined();
    expect(p.exercises.filter(e=>e.pathwayRole==='unilatéral').length,k).toBe(1);expect(p.exercises.filter(e=>e.hip).length,k).toBe(2);
    expect(p.estimatedMinutes,k).toBeLessThanOrEqual(47);expect(p.exercises.filter(e=>e.pair).length%2,k).toBe(0);
  }
  const a=plan(joueur(),'A');expect(a.exercises.some(e=>e.primer&&e.pattern==='jump')).toBe(true);expect(a.exercises.find(e=>e.pattern==='squat').id).toBe('bb-squat');
});
test('paires : les séries alternent, sans en perdre, et le temps compté baisse',()=>{
  const e=(id,sets,pair)=>({id,sets,rest:60,measure:'reps',targetMax:8,...(pair?{pair}:{})});
  const list=[e('a',3,'x'),e('b',2,'x'),e('c',2)],s=PT.schedule(list,'classic');
  expect(s.map(x=>x.id+x.set).join(' ')).toBe('a0 b0 a1 b1 a2 c0 c1');expect(s[0].rest).toBe(15);expect(s[4].rest).toBe(60);
  expect(PT.estimateSeconds(list,'classic')).toBe(PT.estimateSeconds([e('a',3),e('b',2),e('c',2)],'classic')-90);
});
test('isométrie : au moins trois positions tenues, sans rack ni terrain, durée annoncée juste, un cran toutes les 2 séances',()=>{
  const s=joueur();let last=0;
  for(let n=0;n<8;n++){
    const d=day(2+7*n),p=at(d,()=>BC.isoSession(PT,JP,s,{date:d})),it=week(s,day(7*n)).days[2].items.find(x=>x.type==='iso');
    const holds=p.exercises.filter(e=>e.pathwayRole==='isométrie');expect(holds.length).toBe(3);expect(p.exercises.filter(e=>e.coreBlock).length).toBe(2);
    expect(p.exercises.some(e=>e.needsSafety||/bloqu/i.test(e.name)||(e.needs||[]).some(x=>['court','outdoor'].includes(x)))).toBe(false);
    expect(Math.abs(p.estimatedMinutes-it.minutes),`séance ${n+1}`).toBeLessThanOrEqual(4);
    expect(BC.isoLevel(s)).toBe(Math.min(3,Math.floor(n/2)));expect(holds[0].seconds).toBeGreaterThanOrEqual(Math.min(30,last));last=holds[0].seconds;
    s.sessions.push({id:`i${n}`,date:d,source:'core',weekItem:'iso',nextDay:'same',minutes:17,exercises:p.exercises,entries:{}});
  }
});
test('routine hanche du jour : dans la séance courte, donc plus dans l’échauffement du soir',()=>{
  const s=joueur(),d=day(1),p=at(d,()=>RW.flushPlan(PT,JP,s,{date:d}));
  expect(p.exercises.filter(e=>e.hip).length).toBeGreaterThanOrEqual(3);expect(p.estimatedMinutes).toBeLessThanOrEqual(14);
  const before=at(d,()=>RW.warmupPlan(PT,JP,s,'practice',{date:d}));expect(before.exercises.some(e=>e.hip)).toBe(true);
  s.sessions.push({id:'f',date:d,source:'recovery',weekItem:'flush',title:'Décrassage',minutes:13,exercises:p.exercises,entries:Object.fromEntries(p.exercises.map(e=>[e.id,[{done:true,pain:false}]]))});
  const after=at(d,()=>RW.warmupPlan(PT,JP,s,'practice',{date:d}));expect(after.exercises.some(e=>e.hip)).toBe(false);expect(after.estimatedMinutes).toBeLessThanOrEqual(14);
});
test('WOD : corps entier, 30 min au plus, trois formats',()=>{
  const s=joueur(),seen=new Set();
  for(let n=0;n<9;n++){const d=day(5+7*n),p=at(d,()=>CAR.wodPlan(PT,JP,s,{now:d,minutes:25}));expect(p.error).toBeUndefined();expect(p.estimatedMinutes).toBeLessThanOrEqual(30);expect(p.exercises.length).toBeGreaterThanOrEqual(4);seen.add(p.format);}
  expect([...seen].sort()).toEqual(['amrap','emom','hiit']);
});

const NOW=day(4),check=d=>({...d.checkIn,equipment:d.owned,guided:2,date:NOW});
const rx=id=>({...cat(id),sets:3,targetMin:8,targetMax:8,format:'classic'});
const did=(id,kg,effort,x={})=>({id:`${id}${kg}`,date:day(0),completedAt:`${day(0)}T10:00:00Z`,title:'x',source:'pathway',format:'classic',minutes:45,effort,partial:false,nextDay:'same',exercises:[rx(id)],entries:{[id]:PT.newRows(rx(id)).map(r=>({...r,done:true,reps:'8',left:'8',right:'8',weight:String(kg),result:'passed'}))},...x});
const ask=(s,id)=>PT.loadAdvice(rx(id),s,check(s),NOW);
test('charges : l’effort noté décide du saut',()=>{
  const with_=(...a)=>{const s=joueur();s.sessions=[did(...a)];return s;};
  expect(ask(with_('deadlift',45,5),'deadlift')).toMatchObject({action:'increase',value:50});
  expect(ask(with_('deadlift',45,6),'deadlift')).toMatchObject({action:'increase',value:47.5});
  expect(ask(with_('deadlift',45,7),'deadlift')).toMatchObject({action:'hold',value:45});
  expect(ask(with_('db-press',25,4),'db-press')).toMatchObject({action:'increase',value:27.5});
  // Une série d'abdos sautée ailleurs ne bloque plus rien ; une douleur ou un lendemain « pire », si.
  expect(ask(with_('deadlift',45,6,{partial:true}),'deadlift').action).toBe('increase');
  expect(ask(with_('deadlift',45,5,{nextDay:'worse'}),'deadlift').action).toBe('hold');
});
test('barre sans rack : ouverte à sa demande, départ calculé, haltères de retour en un réglage',()=>{
  const s=joueur();s.sessions=[did('db-squat',20,5),did('db-press',25,6)];const ok=(st,id)=>PT.allowed(cat(id),st,check(st),PT.context(st,check(st),NOW));
  for(const id of ['bb-squat','front-squat','bb-press','close-grip-press']) expect(ok(s,id),id).toBe(true);
  // Une barre bloquée contre des sécurités demande toujours un rack.
  expect(ok(s,'iso-push-split')).toBe(false);
  expect(ask(s,'bb-squat')).toMatchObject({action:'start',value:40});expect(ask(s,'bb-press')).toMatchObject({action:'start',value:45});
  expect(PT.alternatives(cat('bb-press'),s,check(s))[0].id).toBe('db-press');expect(PT.alternatives(cat('bb-squat'),s,check(s))[0].id).toBe('db-squat');
  s.profile.barbellSolo=false;expect(ok(s,'bb-press')).toBe(false);const ids=plan(s,'A',NOW).exercises.map(e=>e.id);expect(ids).toContain('db-squat');expect(ids).toContain('db-press');
});
test('accueil : ni « pic de charge » ni « objectif atteint » ne remplacent une séance prévue',()=>{
  const s=joueur();s.profile.weeklyTarget=2;
  s.sessions=[['a',-40],['b',0],['c',1],['d',2],['e',3]].map(([id,i])=>({id,date:day(i),title:'x',source:'pathway',format:'classic',minutes:60,effort:7,exercises:[],entries:{},nextDay:'same'}));
  expect(at(NOW,()=>PT.trainingLoad(s,NOW).zone)).toBe('spike');expect(at(NOW,()=>PT.todayPlan(s,NOW)).kind).toBe('train');
  expect(PT.context(s,check(s),NOW).low).toBe(false);
  // Dix jours sans séance dans l'app, mais du club : pas « à l'arrêt ».
  const t=joueur();t.sessions=[{...s.sessions[0],date:day(-20)}];expect(PT.context(t,check(t),NOW).returning).toBe(false);
  t.calendar.clubOff=[{from:day(-30),to:day(30)}];expect(PT.context(t,check(t),NOW).returning).toBe(true);
});

const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
test('écran : un appui active la semaine, et « Mon programme » montre tout',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const s=joueur({extra:false});s.profile.barbellSolo=false;s.dossier.answers.priorities=['injury','vertical','speed'];s.dossier.answers.measurable=['dunk','painfree'];
  await open(page,s,{date:day(4)});
  const card=page.locator('.new-week');await expect(card).toContainText('WOD',{timeout:20000});await expect(card).toContainText('Le dunk est décoché');
  await card.getByRole('button',{name:/Activer/}).click();await expect(page.getByRole('heading',{name:'Semaine prochaine'})).toBeVisible();
  await page.waitForTimeout(400);const d=await stored(page);
  expect(d.calendar.extra).toEqual({from:day(7),flush:true,iso:true,wod:true});expect(d.dossier.answers.priorities).toEqual(['strength','injury','vertical']);expect(d.dossier.answers.measurable).toEqual(['painfree']);expect(d.profile.barbellSolo).toBe(true);
  // Le contenu affiché est celui de la séance de ce jour-là.
  await expect(page.locator(`#day-${day(7)} .day-content`)).toContainText('Squat · barre');
  await page.getByRole('button',{name:new RegExp(`Ouvrir mercredi`)}).click();await expect(page.locator(`#day-${day(9)} .day-content li`)).toHaveCount(5);expect(await fits(page)).toBe(true);
  await page.getByRole('button',{name:'Réglages'}).click();await expect(page.getByRole('heading',{name:/Dès lundi : 2 forces \+ 1 WOD \+ 2 courtes/})).toBeVisible();
  await page.getByRole('button',{name:'Aux haltères'}).click();await page.getByRole('button',{name:'WOD',exact:true}).click();await page.waitForTimeout(400);
  const t=await stored(page);expect(t.profile.barbellSolo).toBe(false);expect(t.calendar.extra.wod).toBe(false);
  await page.getByRole('button',{name:'Mon étape'}).click();await expect(page.locator('.criteria-list li')).toHaveCount(6);expect(await fits(page)).toBe(true);
  await page.goto('/#today');await expect(page.locator('.new-week')).toHaveCount(0);expect(errors).toEqual([]);
});
test('écran : chaque jour de la semaine, l’accueil montre la bonne séance',async({page})=>{
  test.setTimeout(60000);
  for(const [i,title] of [[1,'Décrassage'],[2,'Isométrie & gainage'],[5,'WOD · corps entier']]){
    const c=await page.context().browser().newContext({viewport:{width:390,height:844},locale:'fr-FR',serviceWorkers:'block',baseURL:test.info().project.use.baseURL}),p=await c.newPage();
    await open(p,joueur(),{date:day(i)});await expect(p.locator('#today-plan-title')).toHaveText(title,{timeout:20000});
    await p.locator('.today-plan button.btn').first().click();await expect(p).toHaveURL(/#preview/);await expect(p.locator('.plan-meta')).toBeVisible();await c.close();
  }
});
test('séance : « Remplacer » est à un appui, les haltères en premier',async({page})=>{
  const s=joueur(),p=plan(s,'A');s.preferences={...s.preferences,voice:false};s.draft=at(day(0),()=>PT.startDraft({...p,warmupSeconds:60},s));Object.assign(s.draft,{ready:true,warmupDone:true,timer:null,cursor:2});s.draft.entries[s.draft.exercises[0].id].forEach(r=>Object.assign(r,{done:true,reps:'4',result:'passed'}));
  await open(page,s,{route:'session'});await expect(page.locator('.live-heading h1')).toHaveText('Squat · barre',{timeout:20000});
  await page.getByRole('button',{name:'Changer d’exercice : Squat · barre'}).click();
  const swap=page.locator('.live-swap');await expect(swap.locator('button').first()).toHaveText('Squat · haltères');await swap.locator('button').first().click();
  await expect(page.locator('.live-heading h1')).toHaveText('Squat · haltères');
});
