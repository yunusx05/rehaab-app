// Lot 62 : protocole hanche intégré au programme (activation, sécurité, durée, cycles, routine, squat de contrôle, bilan).
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),HP=require('../hip-protocol.js'),BP=require('../basket-pathway.js'),RW=require('../rehab-warmup.js'),PP=require('../player-profile.js'),SP=require('../season-plan.js'),TL=require('../training-load.js'),F=require('./fixtures/yunus.cjs');
const now=PT.dateKey();
const sym=(severity,o={})=>({id:'s',region:'hip',side:'right',severity,redFlags:false,note:'',onset:'known',date:now,active:true,followups:[],...o});
function base({step=2,days=0}={}){const s=F.yunus({start:SP.at(now,-28)});s.owned=[...s.owned,'kettlebell','massagegun','miniband'];s.pathway=BP.create({startStep:step,now:SP.at(now,-28)});return s;}
function on(s=base(),{days=0,squat=2,where='front'}={}){const r=HP.activate(s,{where,squat,now:SP.at(now,-days)});expect(r.ok).toBe(true);return r.state;}
const session=(s,day)=>BP.sessionPlan(PT,PP,s,s.pathway,day);
const ready=(s,day)=>RW.attachRoutines(PT,PP,s,session(s,day));

test('activation : devant = adapté, côté ou fesse = averti, signe d’alerte ou 7/10 = refus',()=>{
  const s=base();
  expect(on(s).hipProtocol).toMatchObject({active:true,startedAt:now,where:'front',side:'right',weeks:6,checks:[{date:now,squat:2}]});
  expect(HP.fitText('front')).not.toMatch(/Attention|kiné/);
  for(const w of ['side','back','unknown']) expect(HP.fitText(w)).toMatch(/kiné/);
  expect(HP.activate(s,{where:'front',flags:['numb']})).toMatchObject({ok:false,medical:true});
  expect(HP.activate(s,{where:'front',squat:8})).toMatchObject({ok:false,medical:true});
  expect(HP.activate({...s,symptoms:[sym(7)]},{where:'front'})).toMatchObject({ok:false,medical:true});
  expect(HP.activate(s,{}).ok).toBe(false);
  // Ni diagnostic, ni promesse.
  expect(Object.keys(HP.WHERE).map(HP.fitText).join(' ')).not.toMatch(/guéri|conflit|fémoro/i);
});

test('sauvegarde : gardé à l’export, nettoyé, limité, effacé par « Repartir à zéro »',()=>{
  const s=on();expect(PT.validateState(s).hipProtocol).toEqual(s.hipProtocol);
  expect(PT.validateState(base()).hipProtocol).toBeNull();
  expect(HP.validate({active:true,startedAt:'x',where:'front'})).toBeNull();
  const many=Array.from({length:80},(_,i)=>({date:SP.at('2026-01-01',i),squat:i%11})).concat([{date:'non',squat:1},{date:now,squat:44}]);
  const v=HP.validate({active:true,startedAt:'2026-01-01',where:'front',side:'x',weeks:7,checks:many});
  expect(v.checks).toHaveLength(30);expect(v.checks[0].date).toBe('2026-01-01');expect(v.side).toBe('right');expect(v.weeks).toBe(6);
  expect(PT.resetProfile(s).hipProtocol).toBeNull();
});

test('séances de force : échauffement hanche de 8 min au plus, paires en place, durée tenue, aucun doublon',()=>{
  for(const step of [1,2,3,4,5]) for(const days of [0,14]) for(const day of BP.stepById(step).days.map(d=>d.key)){
    const s=on(base({step}),{days}),off=session(base({step}),day),plan=session(s,day),r=ready(s,day),tag=`étape ${step} ${day} j${days}`;
    expect(plan.error,tag).toBeUndefined();
    expect(plan.estimatedMinutes,tag).toBeLessThanOrEqual(Math.max(off.estimatedMinutes+1,45));
    expect(plan.estimatedMinutes,tag).toBeLessThanOrEqual(60);
    expect(HP.seconds(r.warmupMoves),tag).toBeLessThanOrEqual(480);
    expect(r.warmupMoves.map(e=>e.id),tag).toEqual(expect.arrayContaining(['cobra','hp-fadir','hp-car-standing','hp-ir-iso']));
    const ids=[...r.warmupMoves,...plan.exercises].map(e=>e.id);expect(new Set(ids).size,tag).toBe(ids.length);
    // Les trois mouvements principaux ne bougent pas.
    const main=p=>p.exercises.filter(e=>e.key&&!e.hip&&!e.primer&&!['kiné','soin'].includes(e.pathwayRole)).map(e=>e.id);
    expect(main(plan),tag).toEqual(main(off));
    expect(plan.reasons.join(' '),tag).toMatch(/Protocole hanche, semaine/);
  }
});

test('cycle 1 les deux premières semaines, cycle 2 ensuite',()=>{
  const ids=(days,day)=>session(on(base(),{days}),day).exercises.filter(e=>e.hip).map(e=>e.id);
  expect(ids(0,'A')).toEqual(['side-plank-full','band-deadbug']);
  expect(ids(13,'A')).toEqual(['side-plank-full','band-deadbug']);
  expect(ids(14,'A')).toEqual(['hp-side-plank-abduction','band-deadbug']);
  expect(ids(0,'B')).toEqual(['copenhagen','hp-star-plank']);
  expect(ids(14,'C')).toEqual(['db-hip-thrust','hp-er-iso']);
  // La paire de hanche change à chaque séance C.
  const s=on();s.pathway.completed=[{step:2,week:1,day:'C',sessionId:'x',date:now}];
  expect(session(s,'C').exercises.filter(e=>e.hip).map(e=>e.id)).toEqual(['kb-single-rdl','cossack-kb']);
});

test('version courte : échauffement court, durée demandée tenue',()=>{
  const s=on(),plan=BP.sessionPlan(PT,PP,s,s.pathway,'A',{minutes:20}),r=RW.attachRoutines(PT,PP,s,plan);
  expect(HP.seconds(r.warmupMoves)).toBeLessThanOrEqual(150);
  expect(plan.estimatedMinutes).toBeLessThanOrEqual(BP.sessionPlan(PT,PP,base(),base().pathway,'A',{minutes:20}).estimatedMinutes+1);
});

test('sécurité : plus de 3/10 ou lendemain pire = allégé sans pincement ; consignes médicales d’abord',()=>{
  const pinch=list=>list.some(e=>e.pinch);
  const calm=on();expect(HP.status(calm).light).toBe(false);expect(pinch(HP.routinePlan(PT,PP,calm,{index:2}).exercises)).toBe(true);
  const worse={...on(),sessions:[{id:'w',date:SP.at(now,-1),title:'x',source:'pathway',minutes:40,exercises:[],entries:{},nextDay:'worse'}]};
  for(const s of [{...on(),symptoms:[sym(4)]},worse,on(base(),{squat:4})]){
    expect(HP.status(s).light).toBe(true);
    expect(pinch(HP.routinePlan(PT,PP,s,{index:2}).exercises)).toBe(false);
    expect(pinch(ready(s,'A').warmupMoves)).toBe(false);
    expect(session(s,'A').exercises.length).toBeGreaterThan(3);
    expect(session(s,'A').exercises.some(e=>e.hip)).toBe(false);
  }
  // 2/10 : tout reste, et le soin de la hanche n'est pas ajouté une deuxième fois.
  const low2={...on(),symptoms:[sym(2)]};expect(HP.status(low2).light).toBe(false);expect(session(low2,'A').exercises.some(e=>e.pathwayRole==='soin')).toBe(false);
  const blocked={...on(),symptoms:[sym(7)]};expect(HP.status(blocked).blocked).toBe(true);expect(HP.routinePlan(PT,PP,blocked).error).toBeTruthy();
  const med={...on(),restrictions:{noImpact:true,noHeavyLegs:true,until:null}};
  const a=ready(med,'C');expect(a.warmupMoves.some(e=>e.impact)).toBe(false);
  const low=TL.lighten(session(med,'C'),TL.recovery(med,now),PT.estimateSeconds);
  expect(low.exercises.some(e=>e.weighted&&['squat','hinge'].includes(e.pattern))).toBe(false);
});

test('squat de contrôle : 0-3 normal, 4 ou +2 allégé, aucune baisse après 3 semaines = kiné',()=>{
  const at=(checks,days=21)=>HP.status({...on(base(),{days}),hipProtocol:{...on(base(),{days}).hipProtocol,checks:checks.map(([d,squat])=>({date:SP.at(now,-d),squat}))}});
  expect(at([[21,2]])).toMatchObject({light:false,checkDue:true});
  expect(at([[21,2],[1,3]])).toMatchObject({light:false,checkDue:false});
  expect(at([[21,2],[0,4]]).light).toBe(true);
  expect(at([[21,1],[0,3]]).light).toBe(true);
  expect(at([[21,0],[0,1]]).light).toBe(false);
  expect(at([[21,2],[0,2]]).noGain).toBe(true);
  expect(at([[21,2],[0,1]])).toMatchObject({noGain:false,trend:'Départ 2/10 → aujourd’hui 1/10'});
  expect(at([[14,2],[0,2]],14).noGain).toBe(false);
  expect(at([[21,2],[0,7]]).blocked).toBe(true);
  // Une réponse par jour, la dernière gagne.
  let s=on(base(),{days:7});s=HP.addCheck(HP.addCheck(s,3),1);
  expect(s.hipProtocol.checks.map(c=>c.squat)).toEqual([2,1]);expect(HP.addCheck(s,12)).toBe(s);
});

test('routine : 5 à 10 min, trois en rotation, jamais comptée ni manquée, elle ne cache pas la séance du jour',()=>{
  const s=on();
  [0,1,2].forEach(i=>{const p=HP.routinePlan(PT,PP,s,{index:i});expect(p.error).toBeUndefined();expect(p.estimatedMinutes).toBeGreaterThanOrEqual(5);expect(p.estimatedMinutes).toBeLessThanOrEqual(10);expect(p.exercises.length).toBeGreaterThanOrEqual(4);});
  const done=n=>({...s,sessions:Array.from({length:n},(_,i)=>({id:`h${i}`,date:now,title:'Routine hanche',source:'recovery',hipRoutine:1,minutes:7,exercises:[],entries:{}}))});
  expect([0,1,2,3].map(n=>HP.nextRoutine(done(n)))).toEqual([0,1,2,0]);
  const count=x=>SP.weekSchedule(x,SP.mondayOf(now),now).days.flatMap(d=>d.items).map(i=>`${i.key}:${i.status}`);
  expect(count(done(2))).toEqual(count(s));expect(count(s)).toEqual(count(base()));
  expect(PT.todayPlan(done(1)).kind).toBe(PT.todayPlan(s).kind);
  expect(PT.weeklySummary(done(3)).sessions).toBe(0);
});

test('bilan après 6 semaines : continuer jusqu’à 12, ou arrêter (les séances reviennent comme avant)',()=>{
  expect(HP.status(on(base(),{days:41})).due).toBe(false);
  const s=on(base(),{days:42});expect(HP.status(s).due).toBe(true);
  const more=HP.review(s,{pain:1,choice:'continue'});expect(HP.status(more)).toMatchObject({weeks:12,due:false,week:7});
  const end=HP.review(s,{pain:0,choice:'stop'});expect(HP.status(end)).toBeNull();expect(end.hipProtocol.reviews).toHaveLength(1);
  expect(session(end,'A').exercises.map(e=>e.id)).toEqual(session(base(),'A').exercises.map(e=>e.id));
  expect(HP.status(HP.stop(on()))).toBeNull();
});

test('fiches hp- : consignes courtes, vidéo, source ; jamais tirées au sort ni proposées en remplacement',()=>{
  // Un autre fichier de test a pu charger ces modules dans le même processus : on les relit.
  global.window={};['../exercise-media.js','../drill-sources.js'].forEach(f=>delete require.cache[require.resolve(f)]);
  require('../exercise-media.js');require('../drill-sources.js');
  const list=PT.catalog.filter(e=>e.id.startsWith('hp-'));expect(list).toHaveLength(17);
  for(const e of list){expect(e.protocolOnly,e.id).toBe(true);expect(window.RehaabMedia[e.id].video,e.id).toContain(e.id);expect(window.RehaabSources[e.id][0].creator,e.id).toBe('Training Thérapie');expect(e.instructions.length).toBeLessThanOrEqual(3);expect(e.instructions.every(l=>l.split(/\s+/).length<=12),e.id).toBe(true);}
  delete global.window;
  const s=base(),check={...s.checkIn,equipment:s.owned,focus:'mobility',minutes:30};
  for(let i=0;i<8;i++) expect(PT.generate(s,check).exercises.some(e=>e.protocolOnly)).toBe(false);
  expect(PT.alternatives(PT.catalog.find(e=>e.id==='cobra'),s,check).some(e=>e.protocolOnly)).toBe(false);
  expect(PT.alternatives(PT.catalog.find(e=>e.id==='side-plank'),s,check).some(e=>e.protocolOnly)).toBe(false);
});

const open=async(page,s,route)=>{await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('rh_personal_v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(s));await page.setViewportSize({width:390,height:844});await page.goto('/#'+route);};
const stored=async page=>{await page.waitForTimeout(350);return page.evaluate(()=>JSON.parse(localStorage.getItem('rh_personal_v1')));};
const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);

test('écran : Extra → zone → aucun signe, puis arrêt',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,base(),'extra');
  await page.locator('.hip-entry').click({timeout:20000});
  await expect(page.locator('.hip-page .choice').first()).toContainText('Devant, dans le pli');
  await page.getByRole('button',{name:/Devant, dans le pli/}).click();
  await expect(page.locator('.hip-page [role=alert]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Squat 2 sur 10'})).toHaveAttribute('aria-pressed','true');
  expect(await fits(page)).toBe(true);
  await page.screenshot({path:'test-results/hanche-activation.png',fullPage:false});
  await page.getByRole('button',{name:'Aucun de ces signes, commencer',exact:true}).click();
  await expect(page.getByText('Semaine 1 sur 6',{exact:false}).first()).toBeVisible();
  expect((await stored(page)).hipProtocol).toMatchObject({active:true,where:'front',side:'right',checks:[{squat:2}]});
  await page.getByRole('button',{name:'Arrêter le protocole'}).click();await page.getByRole('button',{name:'Oui, arrêter'}).click();
  expect((await stored(page)).hipProtocol.active).toBe(false);expect(errors).toEqual([]);
});

test('écran : « seulement sur le côté » avertit ; un signe d’alerte retire le bouton',async({page})=>{
  await open(page,base(),'hip');
  await page.getByRole('button',{name:/Seulement sur le côté/}).click({timeout:20000});
  await expect(page.locator('.hip-page [role=alert]')).toContainText('kiné');
  await expect(page.getByRole('button',{name:/commencer quand même/})).toBeVisible();
  await page.getByRole('button',{name:/Fourmillements/}).click();
  await expect(page.getByRole('button',{name:/commencer/})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Signaler cette douleur/})).toBeVisible();
});

// Semaine du 21/12/2026 (horloge fixe) : mardi 22 = club, pas de force ; samedi 26 = séance de jambes.
const fixed=(start,checks)=>{const s=F.yunus();s.hipProtocol={active:true,startedAt:start,where:'front',side:'right',weeks:6,checks,reviews:[]};return s;};
test('accueil un jour de club : squat de la semaine en un geste, puis la routine se lance',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await F.open(page,fixed('2026-12-14',[{date:'2026-12-14',squat:2}]),{date:'2026-12-22'});
  await expect(page.locator('.hip-check')).toContainText('Départ : 2/10',{timeout:20000});
  await page.locator('.hip-check').getByRole('button',{name:'Squat 1 sur 10'}).click();
  await expect(page.locator('.hip-check')).toHaveCount(0);
  await expect(page.locator('.hip-card')).toContainText('Départ 2/10 → aujourd’hui 1/10');
  await expect(page.locator('.hip-card')).toContainText('Maintenant, ou dans ton échauffement avant le club');
  expect(await fits(page)).toBe(true);
  await page.locator('.hip-card').click();
  await expect(page.getByRole('button',{name:/Démarrer la séance/})).toBeVisible();
  expect((await stored(page)).draft).toMatchObject({hipRoutine:1,source:'recovery'});expect(errors).toEqual([]);
});

test('séance de force : l’échauffement hanche se joue, l’accueil dit que c’est inclus',async({page})=>{
  const s=fixed('2026-12-21',[{date:'2026-12-21',squat:2}]);s.preferences={...s.preferences,voice:false};
  await F.open(page,s,{date:'2026-12-21'});
  await expect(page.locator('.hip-card')).toContainText('Inclus dans ta séance du jour',{timeout:20000});
  await page.getByRole('button',{name:/Préparer ma séance/}).click();
  await page.getByRole('button',{name:/Rien à signaler/}).click();
  await page.getByRole('button',{name:/Démarrer la séance/}).click();
  await page.getByRole('button',{name:'Je suis prêt',exact:true}).click();
  await expect(page.locator('.live-heading h1')).toHaveText('Cobra, extension douce du dos');
  await page.getByRole('button',{name:'C’est parti',exact:true}).click();
  await page.getByRole('button',{name:'Mouvement suivant'}).first().click();
  await expect(page.locator('.live-heading h1')).toHaveText('Genou vers l’épaule opposée, un genou au sol');
  await expect(page.locator('.live-visual video')).toHaveAttribute('src',/hp-fadir/);
  await page.waitForTimeout(500);await page.screenshot({path:'test-results/hanche-seance.png'});
});
