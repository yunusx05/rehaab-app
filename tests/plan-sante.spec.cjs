const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const BP=require('../basket-pathway.js');
const JP=require('../player-profile.js');
const TL=require('../training-load.js');
const {MONDAY,day,yunus,open,stored}=require('./fixtures/yunus.cjs');

// Lot 55 : consignes du professionnel de santé, conditions des tests, ajustements expliqués, séances interrompues.

test('consigne médicale : sans sauts partout, même si la séance devient courte ; levée à la date dite', ()=>{
  const s=yunus();s.restrictions={noImpact:true,noHeavyLegs:false,until:day(10),note:'Kiné : pas de sauts 2 semaines'};
  const r=TL.recovery(s,MONDAY);
  expect(r.avoidImpact).toBe(true);
  expect(r.medical.why).toMatch(/Consigne de ton professionnel de santé : pas de sauts ni de sprints \(jusqu’au 31\/12\)/);
  expect(TL.explain(s,MONDAY,{type:'pathway',legs:'heavy'})).toBe(r.medical.why);
  // Retirer les sauts vide presque la séance : avec une consigne médicale, on les retire quand même.
  const tiny={exercises:[{id:'x',name:'Pogos',sets:3,impact:true,pinned:true},{id:'y',name:'Squat',sets:3,pattern:'squat'}],format:'classic'};
  expect(TL.lighten(tiny,r).exercises.map(e=>e.id)).toEqual(['y']);
  expect(TL.lighten({exercises:[{id:'x',name:'Pogos',sets:3,impact:true}],format:'classic'},r).error).toMatch(/professionnel de santé/);
  // Le soin de la zone reste toujours.
  const care={exercises:[{id:'c',name:'Soin',sets:2,impact:true,pathwayRole:'soin'},{id:'y',name:'Squat',sets:3}],format:'classic'};
  expect(TL.lighten(care,r).exercises.map(e=>e.id)).toEqual(['c','y']);
  // Après la date : plus de consigne.
  expect(TL.recovery(s,day(11)).medical).toBe(null);
  // Charge lourde interdite : squat et soulevé chargés retirés, pont fessier gardé.
  s.restrictions={noImpact:false,noHeavyLegs:true,until:null,note:''};
  const legs={exercises:[{id:'sq',name:'Squat barre',sets:3,pattern:'squat',weighted:true},{id:'dl',name:'Soulevé',sets:3,pattern:'hinge',weighted:true},{id:'br',name:'Pont fessier',sets:3,pattern:'hinge'},{id:'pu',name:'Pompes',sets:3,pattern:'push'}],format:'classic'};
  expect(TL.lighten(legs,TL.recovery(s,MONDAY)).exercises.map(e=>e.id)).toEqual(['br','pu']);
});

test('consigne médicale : pas de passage d’étape tant qu’elle court ; sauvegarde nettoyée', ()=>{
  const s=yunus();
  expect(BP.gate(PT,s,s.pathway).criteria.some(c=>c.id==='medical')).toBe(false);
  s.restrictions={noImpact:true,noHeavyLegs:false,until:null,note:''};
  const g=BP.gate(PT,s,s.pathway);
  expect(g.criteria.find(c=>c.id==='medical').ok).toBe(false);
  expect(g.ready).toBe(false);
  const back=PT.importBundle(JSON.stringify(PT.exportBundle({...s,restrictions:{noImpact:1,noHeavyLegs:0,until:'n’importe',note:'x'.repeat(900)}}))).state;
  expect(back.restrictions).toEqual({noImpact:true,noHeavyLegs:false,until:null,note:'x'.repeat(400),date:null});
  const old=yunus();delete old.restrictions;
  expect(PT.validateState(old).restrictions).toBe(null);
});

test('séance interrompue avant la moitié : gardée dans l’historique, pas comptée pour passer d’étape', ()=>{
  let p=yunus().pathway;
  p=BP.markCompleted(p,{step:2,week:1,day:'A',sessionId:'a',date:MONDAY,partial:false,ratio:1});
  p=BP.markCompleted(p,{step:2,week:1,day:'B',sessionId:'b',date:day(2),partial:true,ratio:.3});
  p=BP.markCompleted(p,{step:2,week:1,day:'C',sessionId:'c',date:day(5),partial:true,ratio:.7});
  const v=BP.gate(PT,yunus(),p).criteria.find(c=>c.id==='volume');
  expect(v.detail).toMatch(/^2 \/ 12 · 1 séance arrêtée avant la moitié, non comptée/);
  // La rotation continue : pas de séance en plus à rattraper.
  expect(BP.weekStatus(p).sessions).toBe(3);
});

test('exercice indisponible : sans barre ni haltères, la séance garde ses rôles avec ce que tu as', ()=>{
  const s=yunus();s.owned=['bodyweight','bands'];s.checkIn={...s.checkIn,equipment:s.owned};
  const plan=BP.sessionPlan(PT,JP,s,s.pathway,'A');
  expect(plan.error).toBeFalsy();
  expect(plan.exercises.length).toBeGreaterThanOrEqual(4);
  expect(plan.exercises.every(e=>(e.needs||[]).every(n=>s.owned.includes(n)))).toBe(true);
});

test('écrans : consigne saisie dans « Mes douleurs » → accueil, Plan et critère d’étape la montrent', async ({page})=>{
  await open(page,yunus(),{route:'symptoms'});
  const box=page.locator('.restrictions');
  await expect(box).toBeVisible({timeout:20000});
  await box.getByLabel('Pas de sauts, de sprints ni de course').check();
  await box.getByRole('button',{name:'Enregistrer la consigne'}).click();
  await expect.poll(async()=>(await stored(page)).restrictions?.noImpact).toBe(true);
  await page.goto('/#today');
  await expect(page.locator('.today-plan-why')).toHaveText(/Consigne de ton professionnel de santé/,{timeout:20000});
  await page.goto('/#pathway');
  await expect(page.locator('.plan-adjust')).toContainText('Consigne de ton professionnel de santé');
  await page.getByRole('button',{name:'Mon étape'}).click();
  await expect(page.locator('.criteria-list')).toContainText('Consigne de ton professionnel de santé levée');
  await expect(page.getByRole('button',{name:/Passer à l’étape/})).toHaveCount(0);
});

test('tests de saut et de sprint : pas un jour de club ; alternatives sans impact proposées', async ({page})=>{
  await open(page,yunus(),{date:day(2),route:'pathway-test/hop'});
  const c=page.locator('.test-conditions');
  await expect(c).toContainText('Pas le bon jour pour ce test.',{timeout:20000});
  await expect(c).toContainText('Club ce soir');
  await c.getByRole('button',{name:'Pont fessier une jambe'}).click();
  await expect(page.getByRole('heading',{name:'Pont fessier une jambe.'})).toBeVisible();
  // Test sans impact : pas d'alerte du jour, seulement les conditions de mesure.
  await expect(page.locator('.test-conditions .notice')).toHaveCount(0);
  await expect(page.locator('.test-conditions summary')).toHaveText('Pour une mesure comparable');
});

test('tests de saut un lundi frais : aucune alerte', async ({page})=>{
  await open(page,yunus(),{date:MONDAY,route:'pathway-test/hop'});
  await expect(page.locator('.test-conditions summary')).toBeVisible({timeout:20000});
  await expect(page.locator('.test-conditions .notice')).toHaveCount(0);
});
