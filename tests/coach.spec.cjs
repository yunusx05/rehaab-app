const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const JP=require('../player-profile.js');
const BP=require('../basket-pathway.js');

const home=['bodyweight','dumbbells','kettlebell','barbell','bench','bands','bike','court'];
function player(){
  const data=PT.initialState();
  data.profile.onboarded=true;data.profile.name='Test';data.profile.experience='returning';
  data.owned=home;data.checkIn.equipment=home;
  data.player=JP.validatePlayer({position:'meneur',archetypes:['slasher'],layoff:'long'});
  data.pathway=BP.create();
  return data;
}
async function seed(page,data,route){
  await page.addInitScript(({data,key})=>{if(!sessionStorage.getItem('test-seeded')){localStorage.setItem(key,JSON.stringify(data));sessionStorage.setItem('test-seeded','1');}},{data,key:PT.STORAGE_KEY});
  await page.goto('/#'+route);await expect(page.locator('.personal-app')).toBeVisible({timeout:20000});
}
async function state(page){await page.waitForTimeout(300);return page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PT.STORAGE_KEY);}
async function checkin(page,{pain=true,level=4}={}){
  await page.getByRole('button',{name:'Fatigué',exact:true}).click();
  await page.getByRole('button',{name:'Moyenne',exact:true}).click();
  await page.getByRole('button',{name:'Légères',exact:true}).click();
  const painQ=page.locator('.coach-q',{hasText:'Une douleur ?'});
  if(pain){
    await painQ.getByRole('button',{name:'Oui',exact:true}).click();
    await painQ.getByRole('button',{name:'Genou',exact:true}).click();
    await painQ.getByLabel(/Intensité/).fill(String(level));
  } else await painQ.getByRole('button',{name:'Non',exact:true}).click();
  const hier=page.locator('.coach-q',{hasText:'Basket hier ?'});
  await hier.getByRole('button',{name:'Match',exact:true}).click();
  await hier.getByRole('button',{name:'Dur',exact:true}).click();
  await page.locator('.coach-q',{hasText:'Basket prévu bientôt ?'}).getByRole('button',{name:'Non',exact:true}).click();
}

test('coach : bilan envoyé avec l’historique, séance allégée appliquée sans la zone douloureuse',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  const data=player();
  data.sessions.push({id:'s1',date:PT.dateKey(new Date(Date.now()-864e5)),title:'Fondations · Force',source:'pathway',focus:'muscle',format:'classic',minutes:40,effort:7,exercises:[PT.catalog.find(e=>e.id==='goblet')],entries:{goblet:[]},completedAt:new Date().toISOString(),partial:false,nextDay:'same',nextDayPending:false});
  let sent=null;
  await page.route('**/api/coach',async route=>{sent=route.request().postDataJSON();await route.fulfill({json:{message:'Match dur hier et genou sensible : on allège.',questions:['La douleur est-elle apparue pendant le match ?'],plan:{decision:'light',intensity:'reduced',setsFactor:.5,restFactor:1.2,minutes:25,avoidRegions:[],avoidImpact:true,rehabRegion:'',why:'Fatigue et genou sensible.'}}});});
  await seed(page,data,'today');
  await expect(page.locator('.bottom-nav button')).toHaveText(['Aujourd’hui','Plan','Extra','Moi']);
  // Plus de carte d'accueil : l'écran du coach reste ouvert depuis « Parler au coach ».
  await expect(page.locator('.coach-card')).toHaveCount(0);
  await page.goto('/#coach');
  await expect(page.getByRole('heading',{name:'Comment tu te sens ?'})).toBeVisible();
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  await expect(page.getByRole('alert')).toContainText('Réponds à chaque question');
  await checkin(page);
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  await expect(page.locator('.bubble.coach')).toContainText('on allège');
  await expect(page.locator('.bubble.coach')).toContainText('pendant le match');
  // Le coach reçoit le bilan en clair et la séance faite hier dans l'app.
  expect(sent.messages[0].text).toContain('genou à 4/10');
  expect(sent.context.recentSessions[0]).toMatchObject({daysAgo:1,title:'Fondations · Force',effort:7});
  expect(sent.context.plannedSession.exercises.length).toBeGreaterThan(0);
  // Garde-fou : la zone douloureuse est épargnée même si l'IA l'oublie.
  await expect(page.locator('.coach-plan')).toContainText('Zones épargnées : Genou');
  await page.screenshot({path:'test-results/coach-reponse.png',fullPage:true});
  await page.getByRole('button',{name:/Appliquer à ma séance/}).click();
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toBeVisible();
  const saved=await state(page);
  // Hors soin, plus rien ne charge le genou ni ne saute ; le soin du genou, lui, est ajouté.
  expect(saved.draft.exercises.filter(e=>e.pathwayRole!=='soin').every(e=>!e.regions.includes('knee')&&!e.impact)).toBe(true);
  expect(saved.draft.exercises.some(e=>e.pathwayRole==='soin'&&e.careRegion==='knee')).toBe(true);
  expect(saved.coachLog).toHaveLength(1);expect(saved.coachLog[0].applied).toBe(true);
  expect(saved.checkIn.energy).toBe('low');
  // Séance déjà ajustée par le coach : l'aperçu ne repose pas la question.
  await expect(page.locator('.precheck')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('coach : douleur forte = repos imposé, même si l’IA propose de s’entraîner',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/coach',route=>route.fulfill({json:{message:'Allez, séance normale !',questions:[],plan:{decision:'normal',intensity:'normal',setsFactor:1,restFactor:1,minutes:30,avoidRegions:[],avoidImpact:false,rehabRegion:'',why:'En forme.'}}}));
  await seed(page,player(),'coach');
  await checkin(page,{level:8});
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  await expect(page.locator('.coach-plan h2')).toHaveText('Repos');
  await page.getByRole('button',{name:/OK, repos aujourd’hui/}).click();
  expect((await state(page)).draft).toBeNull();
});

test('coach : hors ligne, règles simples de repli',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/coach',route=>route.abort());
  await seed(page,player(),'coach');
  await checkin(page,{pain:false});
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  await expect(page.locator('.bubble.coach')).toContainText('hors ligne');
  await expect(page.locator('.coach-plan h2')).toHaveText('Séance allégée');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

const coachAnswer=plan=>({json:{message:'Réponse du coach.',questions:[],plan:{intensity:'reduced',setsFactor:.8,restFactor:1.1,minutes:30,avoidRegions:[],avoidImpact:false,rehabRegion:'',why:'Test.',...plan}}});

test('coach : genou 3/10, le soin est intégré à la séance au lieu de seulement retirer la zone',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/coach',route=>route.fulfill(coachAnswer({decision:'rehab',avoidRegions:['knee'],rehabRegion:'knee'})));
  await seed(page,player(),'coach');
  await checkin(page,{level:3});
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  await expect(page.locator('.coach-plan')).toContainText('Soin intégré');
  await page.getByRole('button',{name:/Appliquer à ma séance/}).click();
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toBeVisible();
  // Lot 47 : un exercice = une ligne ; son rôle est écrit après la dose.
  await expect(page.locator('.exercise-fold-text small').first()).toContainText('Soin · calmer');
  const saved=await state(page);
  const care=saved.draft.exercises.filter(e=>e.pathwayRole==='soin');
  expect(care.length).toBeGreaterThanOrEqual(2);
  expect(saved.draft.exercises[0].carePhase).toBe('calm');
  // Hors soin, plus rien ne charge le genou.
  expect(saved.draft.exercises.filter(e=>e.pathwayRole!=='soin').every(e=>!e.regions.includes('knee'))).toBe(true);
  expect(errors).toEqual([]);
});

test('coach : douleur 5/10 et décision soin = protocole seul, mobilité = séance courte',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  let decision={decision:'rehab',avoidRegions:['knee'],rehabRegion:'knee'};
  await page.route('**/api/coach',route=>route.fulfill(coachAnswer(decision)));
  await seed(page,player(),'coach');
  await checkin(page,{level:5});
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  await page.getByRole('button',{name:/Ouvrir le soin/}).click();
  await expect(page).toHaveURL(/#rehab\/knee/);
  decision={decision:'mobility',avoidRegions:[]};
  await page.goto('/#coach');
  await page.getByRole('button',{name:'Refaire mon bilan'}).click();
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  await expect(page.locator('.coach-plan h2')).toHaveText('Mobilité douce');
  await page.getByRole('button',{name:/Appliquer à ma séance/}).click();
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toBeVisible();
  expect((await state(page)).draft.coach.decision).toBe('mobility');
  expect(errors).toEqual([]);
});

test('coach : une entrée enregistrée par une ancienne version ne fait plus planter l’écran',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  const data=player();
  data.coachLog=[{id:'old',date:PT.dateKey(),plan:{decision:'light',why:'Ancien format.'},messages:[{role:'user',text:'Bilan du jour : forme 3/5'},{role:'coach',text:'OK'}],applied:false}];
  await seed(page,data,'coach');
  await expect(page.locator('.coach-plan h2')).toHaveText('Séance allégée');
  await page.getByRole('button',{name:/Appliquer à ma séance/}).click();
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toBeVisible();
  await expect(page.locator('.precheck')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('écran d’erreur : message visible, enregistré, retour à l’accueil sans rechargement',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const data=player();
  // Brouillon volontairement cassé : l'aperçu plante, la barrière d'erreur doit prendre le relais.
  data.draft={id:'broken',status:'preview',exercises:[{id:'goblet'}],entries:{},check:null};
  await page.addInitScript(({data,key})=>{if(!sessionStorage.getItem('test-seeded')){localStorage.setItem(key,JSON.stringify(data));sessionStorage.setItem('test-seeded','1');}},{data,key:PT.STORAGE_KEY});
  await page.goto('/#preview');
  await expect(page.getByText('L’écran n’a pas pu s’ouvrir')).toBeVisible({timeout:20000});
  await expect(page.getByText(/^Détail :/)).toBeVisible();
  const logged=await page.evaluate(()=>JSON.parse(localStorage.getItem('rh_last_error')));
  expect(logged.route).toBe('#preview');
  await page.evaluate(()=>{window.__noReload=true;});
  await page.getByRole('button',{name:'Revenir à l’accueil'}).click();
  await expect(page.locator('.bottom-nav')).toBeVisible();
  expect(await page.evaluate(()=>window.__noReload)).toBe(true);
});

test('bibliothèque : tous les exercices retrouvés depuis le parcours, filtre par zone de soin',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  const data=player();data.pathway=null;
  await seed(page,data,'pathway');
  await page.getByRole('button',{name:/Tous les exercices/}).click();
  await expect(page.getByRole('heading',{name:'Tous les exercices.'})).toBeVisible();
  const total=Number((await page.locator('.library-count').innerText()).match(/\d+/)[0]);
  expect(total).toBe(PT.catalog.length+require('../basket-skills.js').drills.length);
  await page.getByLabel('Soin d’une zone').selectOption('knee');
  const knee=Number((await page.locator('.library-count').innerText()).match(/\d+/)[0]);
  expect(knee).toBeGreaterThan(5);expect(knee).toBeLessThan(total);
  await page.locator('.library-tile .home-action').first().click();
  await expect(page.locator('.library-tile.expanded')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  // Les exercices vivent dans le hub Plan (plus de doublon dans « Moi »).
  await page.goto('/#pathway');
  await expect(page.getByRole('button',{name:/Tous les exercices/})).toBeVisible();
  expect(errors).toEqual([]);
});

test('coach : veille de match, il choisit la muscu et l’app protège les jambes',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  const PP=require('../personal-programs.js');
  const data=player();data.owned=[...home,'pullup'];data.checkIn.equipment=data.owned;
  data.program=PP.createProgram(data,{familyId:'basket',weeks:8,daysPerWeek:3,minutes:45,equipment:data.owned}).program;
  let sent=null;
  await page.route('**/api/coach',async route=>{sent=route.request().postDataJSON();await route.fulfill(coachAnswer({decision:'light',target:'muscu',avoidImpact:true,why:'Match demain : haut du corps.'}));});
  await seed(page,data,'coach');
  await checkin(page,{pain:false});
  await page.locator('.coach-q',{hasText:'Basket prévu bientôt ?'}).getByRole('button',{name:'Demain',exact:true}).click();
  await page.getByRole('button',{name:/Envoyer au coach/}).click();
  expect(sent.context.muscu.program).toContain('Basket');
  expect(sent.context.week.weeklyTarget).toBeGreaterThan(0);
  await page.getByRole('button',{name:/Appliquer à ma séance/}).click();
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toBeVisible();
  const saved=await state(page);
  expect(saved.draft.source).toBe('program-plan');
  expect(saved.draft.exercises.some(e=>e.impact)).toBe(false);
  expect(errors).toEqual([]);
});

/* ---------- Bilan avant séance (UX simple) : la question posée au lancement de la séance prévue ---------- */
// Lot 47 : Plan ne lance plus les séances A/B/C hors planning ; le test prépare la séance A de l'étape comme le ferait le planning.
async function launchStep(page){
  await page.waitForTimeout(300);
  await page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key)),BP=window.BasketPathway;const day=BP.stepById(s.pathway.step).days[0].key;s.draft=BP.sessionPlan(window.PersonalTraining,window.PlayerProfile,s,s.pathway,day);localStorage.setItem(key,JSON.stringify(s));},PT.STORAGE_KEY);
  await page.goto('/#preview');await page.reload();
}
async function prepare(page){
  await launchStep(page);
  await expect(page.locator('.precheck')).toContainText('Comment tu te sens ?');
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toHaveCount(0);
}
test('bilan avant séance : rien à signaler = la séance prévue reste identique',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  await seed(page,player(),'pathway');
  await prepare(page);
  const before=(await state(page)).draft;
  await page.getByRole('button',{name:'Rien à signaler'}).click();
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toBeVisible();
  const after=(await state(page)).draft;
  expect(after.exercises.map(e=>[e.id,e.sets])).toEqual(before.exercises.map(e=>[e.id,e.sets]));
  expect(after.precheck.status).toBe('ok');
  expect(errors).toEqual([]);
});
test('bilan avant séance : genou 3/10, la séance prévue est adaptée (hors ligne)',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/coach',route=>route.abort());
  await seed(page,player(),'pathway');
  await prepare(page);
  await page.getByRole('button',{name:'Quelque chose ne va pas'}).click();
  await page.getByRole('button',{name:'Fatigué',exact:true}).click();
  await page.getByRole('button',{name:'Moyenne',exact:true}).click();
  await page.getByRole('button',{name:'Légères',exact:true}).click();
  const painQ=page.locator('.coach-q',{hasText:'Une douleur ?'});
  await painQ.getByRole('button',{name:'Oui',exact:true}).click();
  await painQ.getByRole('button',{name:'Genou',exact:true}).click();
  await painQ.getByLabel(/Intensité/).fill('3');
  await page.getByRole('button',{name:/Adapter ma séance/}).click();
  await expect(page.locator('.precheck.is-done')).toContainText('Séance adaptée');
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toBeVisible();
  const saved=await state(page);
  expect(saved.draft.precheck.status).toBe('adapted');
  expect(saved.draft.exercises.filter(e=>e.pathwayRole!=='soin').every(e=>!(e.regions||[]).includes('knee'))).toBe(true);
  await page.screenshot({path:'test-results/precheck-adaptee.png',fullPage:true});
  expect(errors).toEqual([]);
});
test('bilan avant séance : douleur 8/10 = repos proposé, la séance est annulée',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/coach',route=>route.abort());
  await seed(page,player(),'pathway');
  await prepare(page);
  await page.getByRole('button',{name:'Quelque chose ne va pas'}).click();
  await page.getByRole('button',{name:'Correct',exact:true}).click();
  await page.getByRole('button',{name:'Bonne',exact:true}).click();
  await page.getByRole('button',{name:'Aucune',exact:true}).click();
  const painQ=page.locator('.coach-q',{hasText:'Une douleur ?'});
  await painQ.getByRole('button',{name:'Oui',exact:true}).click();
  await painQ.getByRole('button',{name:'Dos',exact:true}).click();
  await painQ.getByLabel(/Intensité/).fill('8');
  await page.getByRole('button',{name:/Adapter ma séance/}).click();
  await expect(page.locator('.precheck h2')).toHaveText('Repos');
  await page.getByRole('button',{name:'OK, repos aujourd’hui'}).click();
  expect((await state(page)).draft).toBeNull();
});

test('lot 38 : gêne signalée au bilan du coach : la séance garde un seul passage terrain → intérieur',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/coach',route=>route.abort());
  const p=player();p.owned=[...new Set([...(p.owned||[]),'court','bands','dumbbells','bench','barbell'])];p.checkIn.equipment=p.owned;p.pathway={...(p.pathway||{}),step:3};
  await seed(page,p,'pathway');
  await prepare(page);
  await page.getByRole('button',{name:'Quelque chose ne va pas'}).click();
  await page.getByRole('button',{name:'Fatigué',exact:true}).click();
  await page.getByRole('button',{name:'Moyenne',exact:true}).click();
  await page.getByRole('button',{name:'Légères',exact:true}).click();
  const painQ=page.locator('.coach-q',{hasText:'Une douleur ?'});
  await painQ.getByRole('button',{name:'Oui',exact:true}).click();
  await painQ.getByRole('button',{name:/Hanche/}).first().click();
  await painQ.getByLabel(/Intensité/).fill('2');
  await page.getByRole('button',{name:/Adapter ma séance/}).click();
  await expect(page.locator('.precheck.is-done')).toBeVisible();
  const saved=await state(page);
  const places=saved.draft.exercises.map(e=>e.place);
  expect(places.filter((x,i)=>i>0&&x!==places[i-1]).length,places.join(' ')).toBeLessThanOrEqual(1);
  if(places.includes('out'))expect(places[0]).toBe('out');
});
