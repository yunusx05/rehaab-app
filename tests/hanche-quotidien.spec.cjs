// Lot 65 : protocole hanche tous les jours (fin de cardio, échauffement avant le club, seul), et « Que le protocole hanche » dans les imprévus.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),HP=require('../hip-protocol.js'),RW=require('../rehab-warmup.js'),PP=require('../player-profile.js'),SP=require('../season-plan.js'),BC=require('../basket-cardio.js'),F=require('./fixtures/yunus.cjs');
const now=PT.dateKey();
const sym=(severity,o={})=>({id:'s',region:'hip',side:'right',severity,redFlags:false,note:'',onset:'known',date:now,active:true,followups:[],...o});
const base=()=>F.yunus({start:SP.at(now,-28)});
const on=(s=base(),days=3)=>{const r=HP.activate(s,{where:'front',squat:2,now:SP.at(now,-days)});expect(r.ok).toBe(true);return r.state;};
const row={done:true,pain:false},done=(o,date=now)=>({id:PT.uid(),date,title:'x',minutes:8,entries:{},exercises:[],...o});
const cardio=s=>{const p=BC.plan(PT,PP,s,'court',{});expect(p.error).toBeUndefined();return RW.sessionRoutines(PT,PP,s,p);};
const club=s=>RW.warmupPlan(PT,PP,s,'practice');
const hips=list=>list.filter(e=>e.hip);

test('cardio : la routine du jour remplace les étirements de fin, 7 min au plus, sans banc ; protocole inactif = rien ne change',()=>{
  expect(hips(cardio(base()).cooldown)).toHaveLength(0);
  for(const n of [0,1,2]){
    const s={...on(),sessions:Array.from({length:n},()=>done({source:'recovery',hipRoutine:1},SP.at(now,-1)))},r=cardio(s),h=hips(r.cooldown);
    expect(h.length).toBeGreaterThanOrEqual(4);expect(HP.seconds(h)).toBeLessThanOrEqual(420);
    expect(h.every(e=>e.measure==='seconds'&&!e.needs.includes('bench'))).toBe(true);
    expect(r.cooldown.filter(e=>!e.hip)).toHaveLength(1); // la minute de respiration
    expect(r.warmup.length).toBeGreaterThan(0);
  }
});

test('club : la routine ouvre l’échauffement, puis l’ordre habituel ; déjà faite aujourd’hui = échauffement normal',()=>{
  const plain=club(base()),s=on(),w=club(s),h=hips(w.exercises);
  expect(h.length).toBeGreaterThanOrEqual(4);expect(w.exercises.slice(0,h.length)).toEqual(h);expect(HP.seconds(h)).toBeLessThanOrEqual(270);
  const rest=w.exercises.slice(h.length).map(e=>e.id);
  expect(rest).toEqual(plain.exercises.map(e=>e.id).filter(id=>!['lb-lunge-open','lb-90-90'].includes(id)));
  expect(w.estimatedMinutes-plain.estimatedMinutes).toBeLessThanOrEqual(5);
  const after=club({...s,sessions:[done({source:'recovery',hipRoutine:1})]});
  expect(after.exercises.map(e=>e.id)).toEqual(plain.exercises.map(e=>e.id));
  // Un autre échauffement ne change pas.
  expect(hips(RW.warmupPlan(PT,PP,s,'match').exercises)).toHaveLength(0);
});

test('fait ou pas : lu dans la séance enregistrée ; retour au calme passé = reste à faire ; jamais deux fois le même jour',()=>{
  const s=on(),h=hips(cardio(s).cooldown).map(e=>e.id),w=club(s).exercises;
  const cases=[[done({source:'cardio',routines:{warmup:[],cooldown:h}}),true],[done({source:'cardio',routines:{warmup:['march'],cooldown:[]}}),false],
    [done({source:'pathway',routines:{warmup:['cobra','hp-ir-iso'],cooldown:[]}}),true],[done({source:'pathway',routines:{warmup:[],cooldown:[]}}),false],
    [done({source:'warmup',warmupId:'practice',exercises:w,entries:Object.fromEntries(w.map(e=>[e.id,[row]]))}),true],
    [done({source:'warmup',warmupId:'practice',exercises:w,entries:{[w[0].id]:[row]}}),false]];
  for(const [x,ok] of cases){const n={...s,sessions:[x]};expect(HP.doneOn(n)).toBe(ok);expect(hips(cardio(n).cooldown).length>0).toBe(!ok);expect(HP.weekDays(n)).toBe(ok?1:0);}
  // Les trois routines tournent, quelle que soit la séance qui les porte ; le protocole complet ne fait pas sauter une routine.
  const y=SP.at(now,-1),m=o=>done(o,y);
  expect(HP.nextRoutine({...s,sessions:[m({source:'cardio',routines:{warmup:[],cooldown:h}}),m({source:'recovery',hipRoutine:1})]})).toBe(2);
  expect(HP.nextRoutine({...s,sessions:[m({source:'recovery',hipRoutine:true,hipSession:true})]})).toBe(0);
  expect(HP.nextRoutine({...s,sessions:[m({source:'pathway',routines:{warmup:['hp-ir-iso'],cooldown:[]}})]})).toBe(0);
});

test('sécurité : allégé sans pincement, en pause au-delà de 7/10 ; à 3/10 la séance se lance vraiment',()=>{
  const light={...on(),symptoms:[sym(4)]},bad={...on(),symptoms:[sym(8)]};
  for(const n of [0,1,2]){const s={...light,sessions:Array.from({length:n},()=>done({source:'recovery',hipRoutine:1},SP.at(now,-1)))};expect([...cardio(s).cooldown,...club(s).exercises].some(e=>e.hip&&e.pinch)).toBe(false);}
  expect(HP.routineIn(PT,PP,bad)).toEqual([]);expect(HP.sessionPlan(PT,PP,bad).error).toMatch(/avis médical/);expect(HP.sessionPlan(PT,PP,light).error).toMatch(/routine/);
  const s={...on(),symptoms:[sym(3)]};
  for(const p of [club(s),...['A','B','C'].map(day=>HP.sessionPlan(PT,PP,s,{day}))]){expect(p.error).toBeUndefined();expect(p.exercises.filter(e=>!PT.allowed(e,s,p.check)).map(e=>e.id)).toEqual([]);}
});

test('protocole seul : échauffement du kiné puis deux paires enchaînées, 20 min au plus, sans charge si le médecin l’a dit',()=>{
  for(const days of [3,20]) for(const day of ['A','B','C']){
    const p=HP.sessionPlan(PT,PP,on(base(),days),{day});
    expect(p.error).toBeUndefined();expect(p.exercises).toHaveLength(4);expect(p.format).toBe('superset');
    expect(p.warmupMoves.length).toBeGreaterThanOrEqual(5);expect(p.estimatedMinutes).toBeLessThanOrEqual(20);
    expect(RW.attachRoutines(PT,PP,on(),p).warmupMoves).toEqual(p.warmupMoves);
  }
  const s={...on(),restrictions:{noImpact:false,noHeavyLegs:true,until:null,note:'',date:now}};
  expect(HP.sessionPlan(PT,PP,s,{day:'A'}).exercises.some(e=>e.weighted)).toBe(false);
  // Gardé à la sauvegarde ; ne compte pas comme une séance de la semaine (la vraie est reportée).
  const saved=PT.validateState({...on(),sessions:[done({source:'recovery',hipRoutine:true,hipSession:true})]});
  expect(HP.doneOn(saved)).toBe(true);expect(PT.weeklySummary(saved).sessions).toBe(0);
});

// Semaine du 21/12/2026 (horloge fixe).
const fixed=(o={})=>{const s=F.yunus();s.hipProtocol={active:true,startedAt:'2026-12-21',where:'front',side:'right',weeks:6,checks:[{date:'2026-12-21',squat:2}],reviews:[]};s.preferences={...s.preferences,voice:false};return {...s,...o};};
const week=s=>SP.weekSchedule(s,F.MONDAY,F.MONDAY).days;
const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);

test('écran : jour de force → imprévu → que le protocole : dit où va la séance, la reporte, lance la séance du kiné',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const s=fixed(),force=week(s)[0].items.find(x=>x.type==='pathway');expect(force).toBeTruthy();
  await F.open(page,s);
  await page.getByRole('button',{name:/Fatigué, douleur ou imprévu/}).click({timeout:20000});
  await page.locator('.mishap .choice').filter({hasText:'Que le protocole hanche'}).click();
  await expect(page.locator('.mishap .notice')).toContainText(/décalée au|réserve/);
  await expect(page.getByRole('button',{name:/Juste la routine · \d+ min/})).toBeVisible();
  expect(await fits(page)).toBe(true);await page.screenshot({path:'test-results/hanche-imprevu.png'});
  await page.getByRole('button',{name:/Protocole complet · \d+ min/}).click();
  await expect(page.getByRole('button',{name:/Démarrer la séance/})).toBeVisible();
  await expect(page.locator('.routine-preview')).toContainText('Échauffement hanche');
  await page.waitForTimeout(400);const st=await F.stored(page);
  expect(st.draft).toMatchObject({hipSession:true,source:'recovery'});
  const items=week(st).flatMap(d=>d.items),moved=items.find(x=>x.key===force.key),kept=(st.calendar.kept||[]).some(k=>k.key===force.key);
  expect(kept||moved&&moved.date>F.MONDAY).toBeTruthy();
  await page.getByRole('button',{name:/Démarrer la séance/}).click();await page.getByRole('button',{name:'Je suis prêt',exact:true}).click();
  await expect(page.locator('.live-heading h1')).toBeVisible();expect(errors).toEqual([]);
});

test('écran : protocole fait → l’accueil le dit, la séance reste reportée',async({page})=>{
  const s=fixed(),r=SP.excuse(s,'postpone',F.MONDAY);
  await F.open(page,{...s,calendar:r.calendar,sessions:[done({source:'recovery',hipRoutine:true,hipSession:true,effort:4},F.MONDAY)]});
  await expect(page.locator('.today-plan')).toContainText('Protocole hanche fait',{timeout:20000});
  await expect(page.locator('.hip-card')).toContainText('Fait aujourd’hui. 1 jour cette semaine.');
});

test('écran : protocole pas encore lancé → l’imprévu le propose et ouvre l’activation',async({page})=>{
  await F.open(page,F.yunus(),{route:'mishap'});
  await page.locator('.mishap .choice').filter({hasText:'Que le protocole hanche'}).click({timeout:20000});
  await page.getByRole('button',{name:/Lancer le protocole/}).click();
  await expect(page.locator('.hip-page')).toContainText('Où as-tu mal ?');
});

test('écran : jour de cardio → « inclus à la fin de ton cardio », et visible dans l’aperçu',async({page})=>{
  const s=fixed(),day=week(s).find(d=>d.items.some(x=>x.type==='cardio'));expect(day).toBeTruthy();
  await F.open(page,{...s,calendar:SP.setPlaceDay(s,day.date,'in')},{date:day.date});
  await expect(page.locator('.hip-card')).toContainText('Inclus à la fin de ton cardio',{timeout:20000});
  await page.locator('.today-plan').getByRole('button',{name:/Préparer ma séance/}).click();
  await expect(page.locator('.routine-preview')).toContainText('routine hanche');
  expect(await fits(page)).toBe(true);
});

test('écran : jour de club → routine en un appui, sinon elle ouvre l’échauffement',async({page})=>{
  await F.open(page,fixed(),{date:'2026-12-22'});
  await expect(page.locator('.hip-card')).toContainText('échauffement avant le club',{timeout:20000});
  await page.getByRole('button',{name:/Lancer l’échauffement/}).click();
  await expect(page.getByRole('button',{name:/Démarrer la séance/})).toBeVisible();
  await page.waitForTimeout(400);const d=(await F.stored(page)).draft;expect(d.warmupId).toBe('practice');expect(d.exercises[0].hip).toBe(true);
});

// Jusqu'au bout : on appuie sur le bouton principal jusqu'au bilan, comme lui.
async function play(page){
  await page.getByRole('button',{name:/Démarrer la séance/}).click();await page.getByRole('button',{name:'Je suis prêt',exact:true}).click();
  const save=page.getByRole('button',{name:'Enregistrer ma séance',exact:true});
  const next=page.locator('button.primary').filter({hasText:/^(C’est parti|Mouvement suivant|Étirement suivant|Échauffement effectué|Passer le repos|Commencer la série|Terminer la séance|Choisis ta charge|Fait( · côté gauche)?)$/}).first();
  for(let i=0;i<140&&!await save.isVisible();i++){
    if(/Choisis ta charge/.test(await next.textContent({timeout:4000})))await page.getByRole('button',{name:/^Sans/}).first().click();
    else await next.click({timeout:4000});
    await page.clock.runFor(60);
  }
  await expect(save).toBeVisible();
  await page.getByRole('button',{name:'Effort 5 sur 10',exact:true}).click();await save.click();
  await page.clock.runFor(1500);return F.stored(page);
}
test('de bout en bout : protocole complet terminé → « fait » sur l’accueil, force toujours reportée',async({page})=>{
  test.setTimeout(60000);const s=fixed();await F.open(page,s,{route:'mishap/hip'});
  await page.getByRole('button',{name:/Protocole complet/}).click({timeout:20000});
  const st=await play(page);expect(st.sessions).toHaveLength(1);expect(st.sessions[0]).toMatchObject({hipSession:true,partial:false});expect(HP.doneOn(st,F.MONDAY)).toBe(true);
  await page.goto('/#today');await expect(page.locator('.hip-card')).toContainText('Fait aujourd’hui',{timeout:20000});
});
test('de bout en bout : cardio terminé avec sa routine → protocole « fait », cardio validé',async({page})=>{
  test.setTimeout(60000);const s=fixed(),day=week(s).find(d=>d.items.some(x=>x.type==='cardio'));
  await F.open(page,{...s,calendar:SP.setPlaceDay(s,day.date,'in')},{date:day.date});
  await page.locator('.today-plan').getByRole('button',{name:/Préparer ma séance/}).click({timeout:20000});
  await page.getByRole('button',{name:/Rien à signaler/}).click();
  const st=await play(page);expect(st.sessions[0].source).toBe('cardio');expect(HP.doneOn(st,day.date)).toBe(true);
  expect(SP.weekSchedule(st,F.MONDAY,day.date).days.flatMap(d=>d.items).find(x=>x.type==='cardio').status).toBe('done');
  await page.goto('/#today');await expect(page.locator('.hip-card')).toContainText('Fait aujourd’hui',{timeout:20000});
});
