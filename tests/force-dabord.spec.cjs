// Lot 64 : la force avant le cardio, le protocole hanche visible, le lieu toujours demandé.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),JP=require('../player-profile.js'),SP=require('../season-plan.js'),BP=require('../basket-pathway.js'),BC=require('../basket-cardio.js'),HP=require('../hip-protocol.js');
const {yunus,open,stored,day,MONDAY}=require('./fixtures/yunus.cjs');
test.use({serviceWorkers:'block'});
const MAR=day(1),MER=day(2),JEU=day(3),VEN=day(4),SAM=day(5);
const real=(s,m,now)=>SP.weekSchedule(s,m,now).days.flatMap(d=>d.items).filter(x=>!['care','warmup'].includes(x.type));
const find=(s,key,now)=>real(s,now,now).find(x=>x.key===key);
const force=l=>l.filter(x=>x.physical).length,cardio=l=>l.filter(x=>x.type==='cardio').length;
const doneB={id:'b',date:MAR,title:'B',source:'pathway',pathwayDay:'B',minutes:60,entries:{},exercises:[]};
// Club en pause 2 semaines, 3 cardios réglés « club compris », jours Muscu lundi, mercredi, vendredi, terrain à côté ; B faite mardi.
function pause({rhythm=false,near=true}={}){
  const s=yunus({start:MAR});s.cardio={perWeek:3};s.dossier.answers.sessions='3';s.dossier.answers.pains=['hip'];s.sessions=[doneB];
  s.calendar={...s.calendar,courtNear:near,week:{0:'muscu',2:'muscu',4:'muscu',6:'off'},clubOff:[{from:MAR,to:day(14)}],...(rhythm?{rhythm:[{from:day(7),level:1}]}:{})};
  return s;
}
// La semaine telle qu'elle était sur le téléphone : la force de mercredi mise de côté jeudi, un cardio à sa place, une séance de vélo prête.
function coince(){
  const s=pause();
  s.calendar={...s.calendar,moves:{[MONDAY]:{PB:MAR,PC:VEN,K1:SAM,K2:JEU}},forced:{[MONDAY]:['PB','PC','K1','K2']},skips:{[MONDAY]:['K4','PA']},kept:[{monday:MONDAY,key:'PA',date:JEU}],placeDays:{[JEU]:'in'}};
  s.draft={...BC.plan(PT,JP,s,'run',{now:JEU,soft:true}),createdAt:`${JEU}T08:00:00.000Z`};
  return s;
}

test('club en pause : 3 forces et 1 cardio, jamais sur un jour « Muscu »',()=>{
  for(const near of [true,false])for(const rhythm of [true,false])for(const m of [MONDAY,day(7)]){
    const s=pause({rhythm,near}),l=real(s,m,MAR);
    expect([force(l),cardio(l)],`${near} ${rhythm} ${m}`).toEqual([3,1]);
    expect(l.filter(x=>x.type==='cardio').every(x=>![0,2,4].includes(SP.weekday(x.date)))).toBe(true);
    expect(SP.violations(s,SP.weekSchedule(s,m,MAR))).toEqual([]);
  }
});

test('force manquée la veille : elle passe aujourd’hui, l’autre force glisse à 48 h, le cardio cède sa place',()=>{
  const s=pause();expect(find(s,'PA',JEU)).toMatchObject({date:MER,status:'missed'});
  expect(SP.reserve(s,JEU)[0].key).toBe('PA');
  const p=SP.placeReserve(s,'PA',JEU,JEU),n={...s,calendar:p.calendar};
  expect(p.warning).toBeNull();
  expect(find(n,'PA',JEU).date).toBe(JEU);expect(find(n,'PC',JEU).date).toBe(SAM);expect(find(n,'K4',JEU).date).toBe(VEN);
  expect(SP.weekSchedule(n,JEU,JEU).days.every(d=>d.items.filter(x=>!['care','warmup'].includes(x.type)).length<=1)).toBe(true);
});

test('« je ne peux pas » : la force prend un jour de cardio plutôt que d’attendre ; pas reproposée le jour même',()=>{
  const s=pause();s.sessions=[];// mardi : B prévue
  const r=SP.excuse(s,'postpone',MER);expect(r.ok).toBe(true);
  const n={...s,calendar:r.calendar};expect(find(n,'PA',MER).date>MER).toBe(true);
  // Plus aucun jour : en réserve, et silence jusqu'au lendemain.
  const last=pause(),k=real(last,SAM,SAM).find(x=>x.physical&&x.status!=='done');
  const c=SP.missed(last,MONDAY,k.key,SAM),z={...last,calendar:c.calendar};
  expect(c.skipped).toBe(true);expect(z.calendar.kept.at(-1).cannot).toBe(true);
  expect(SP.validateCalendar(z.calendar).kept.at(-1).cannot).toBe(true);
});

test('une force écartée par un cardio est reproposée le jour même, avant le cardio',()=>{
  const s=coince();expect(SP.reserve(s,JEU).map(x=>x.key)).toEqual(['PA']);
  expect(SP.placeReserve(s,'PA',JEU,JEU).warning).toBeNull();
  // Le cardio posé ce jour-là puis fait reste affiché comme fait.
  const d=coince();d.sessions.push({id:'k',date:JEU,title:'Vélo',source:'cardio',cardioKind:'run',minutes:18,entries:{},exercises:[]});
  expect(find(d,'K2',JEU)).toMatchObject({status:'done',date:JEU});
});

test('lieu : question ouverte tant qu’il n’y a pas de réponse, gardée à la sauvegarde',()=>{
  const s=pause();expect(SP.placeOpen(s,JEU)).toBe(true);
  for(const p of ['out','in']){const n={...s,calendar:SP.setPlaceDay(s,JEU,p)};expect(SP.placeOpen(n,JEU)).toBe(false);expect(SP.placeOpen(n,VEN)).toBe(true);expect(SP.outsideOn(n,JEU)).toBe(p==='out');
    expect(SP.placeOpen(PT.importBundle(JSON.stringify(PT.exportBundle(n))).state,JEU)).toBe(false);}
  expect(SP.placeOpen({...s,calendar:SP.setOutside(s,false)},JEU)).toBe(false);
});

const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
test('accueil bloqué par une séance prête : la force manquée et le protocole hanche sont visibles, puis lancés',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,coince(),{date:JEU});
  const card=page.locator('.reserve-card');
  await expect(card).toContainText('Force jambes & rebond t’attend.',{timeout:20000});await expect(card).toContainText('passe à samedi');
  await expect(page.locator('.resume-workout')).toBeVisible();
  const hip=page.getByRole('button',{name:/Protocole hanche : pas encore lancé/});await expect(hip).toBeVisible();
  expect(await fits(page)).toBe(true);await page.waitForTimeout(600);await page.screenshot({path:'test-results/lot64-accueil.png',fullPage:true});
  await hip.click();
  await expect(page.getByRole('button',{name:/Aucun de ces signes, commencer/})).toBeVisible();
  await page.waitForTimeout(400);await page.screenshot({path:'test-results/lot64-hanche.png',fullPage:true});
  await page.getByRole('button',{name:/Aucun de ces signes, commencer/}).click();await page.waitForTimeout(400);
  expect((await stored(page)).hipProtocol).toMatchObject({active:true,where:'front',side:'right',startedAt:JEU});
  await page.goto('/#today');await card.getByRole('button',{name:'La faire aujourd’hui'}).click();
  await expect(page).toHaveURL(/#preview$/);
  await expect(page.locator('.exercise-list')).toContainText('protocole hanche');
  await page.waitForTimeout(400);await page.screenshot({path:'test-results/lot64-force.png',fullPage:true});
  const d=await stored(page);expect(d.draft).toMatchObject({source:'pathway',pathwayDay:'A'});expect(errors).toEqual([]);
});
test('protocole : « Pas maintenant » le range 7 jours ; sans douleur de hanche connue, rien',async({page})=>{
  await open(page,pause(),{date:VEN});
  await page.getByRole('button',{name:'Pas maintenant'}).click({timeout:20000});
  await expect(page.locator('.hip-home')).toHaveCount(0);await page.waitForTimeout(400);
  const s=await stored(page);expect(s.calendar.hipLater).toBe(VEN);expect(PT.validateState(s).calendar.hipLater).toBe(VEN);
});

// Jeudi : navettes prévues au terrain (B et A faites).
const navettes=()=>{const s=pause();s.sessions=[doneB,{...doneB,id:'a',date:MER,pathwayDay:'A'}];return s;};
test('dehors ou à la maison : demandé sur l’accueil ; « Au terrain » garde la séance',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,navettes(),{date:JEU});
  const ask=page.locator('.place-ask');await expect(ask).toContainText('Tu la fais où ?',{timeout:20000});
  await expect(page.getByRole('button',{name:'Préparer ma séance'})).toHaveCount(0);
  expect(await fits(page)).toBe(true);await page.waitForTimeout(600);await page.screenshot({path:'test-results/lot64-lieu.png',fullPage:true});
  await ask.getByRole('button',{name:'Au terrain'}).click();
  await expect(page.locator('.exercise-list')).toContainText('Navettes');await expect(page.locator('.place-ask')).toHaveCount(0);
  await page.waitForTimeout(400);expect((await stored(page)).calendar.placeDays).toEqual({[JEU]:'out'});expect(errors).toEqual([]);
});
test('dehors ou à la maison : « À la maison » adapte la séance',async({page})=>{
  await open(page,navettes(),{date:JEU,width:320,height:568});
  await page.locator('.place-ask').getByRole('button',{name:'À la maison'}).click({timeout:20000});
  await expect(page.locator('.exercise-list')).toContainText('Sprint sur place');await expect(page.locator('.exercise-list')).not.toContainText('Navettes');
  expect(await fits(page)).toBe(true);await page.waitForTimeout(400);
  expect((await stored(page)).draft).toMatchObject({cardioKind:'court',atHome:true});
});
test('lancée depuis le planning : la question est posée avant de pouvoir démarrer',async({page})=>{
  await open(page,navettes(),{date:JEU,route:'calendar'});
  await page.locator(`#day-${JEU}`).getByRole('button',{name:/Lancer/}).first().click({timeout:20000});
  await expect(page).toHaveURL(/#preview$/);
  await expect(page.locator('.place-ask')).toBeVisible();await expect(page.getByRole('button',{name:'Choisis d’abord où tu la fais'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Démarrer la séance'})).toHaveCount(0);
  await page.screenshot({path:'test-results/lot64-apercu.png',fullPage:true});
  await page.locator('.place-ask').getByRole('button',{name:'Au terrain'}).click();
  await expect(page.locator('.place-ask')).toHaveCount(0);await expect(page.locator('.exercise-list')).toContainText('Navettes');
});
test('séance de force sans exercice de terrain : aucune question',()=>{
  const s=pause({near:false});expect(SP.itemOutside(s,{type:'pathway',day:'A'})).toBe(false);
});
test('séance préparée un autre jour, jamais commencée : oubliée à l’ouverture',async({page})=>{
  const s=coince();s.draft.createdAt=`${MAR}T08:00:00.000Z`;
  await open(page,s,{date:JEU});
  await expect(page.locator('.reserve-card')).toBeVisible({timeout:20000});await expect(page.locator('.resume-workout')).toHaveCount(0);
});
test('protocole actif : chaque séance de force garde au moins un exercice de hanche, sans dépasser la durée',()=>{
  const now=PT.dateKey(),s=yunus({start:now});s.owned=[...s.owned,'kettlebell','massagegun','miniband','slantboard','sliders'];s.player={...(s.player||{}),position:'arriere'};s.sessions=[];
  s.athletic={answers:{jump:'much',firststep:'slow',brake:'knee',landing:'heavy',engine:'cooked',strength:'none',squat:'heels',stiff:['hip','ankle'],weakLeg:'right',kneeTrack:'right-out'},tests:{},date:now,history:[]};
  s.hipProtocol=HP.activate(s,{where:'front',squat:2,now}).state.hipProtocol;
  for(const near of [true,false])for(const place of ['in','out'])for(const k of ['A','B','C']){
    s.calendar={...SP.setPlaceDay(s,now,place),courtNear:near};const p=BP.sessionPlan(PT,JP,s,s.pathway,k);
    expect(p.exercises.some(e=>e.hip),`${near} ${place} ${k}`).toBe(true);expect(p.estimatedMinutes).toBeLessThanOrEqual(50);
  }
});

test('gêne notée par erreur : un appui sur l’accueil, et la force revient entière avec le protocole',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const s=coince();s.sessions[0]={...doneB,nextDay:'worse',nextDayPending:false};s.hipProtocol=HP.activate(s,{where:'front',squat:2,now:JEU}).state.hipProtocol;
  await open(page,s,{date:JEU,width:320,height:568});
  const note=page.locator('.flare-note');await expect(note).toContainText('séances allégées 48 h',{timeout:20000});expect(await fits(page)).toBe(true);
  await note.getByRole('button',{name:'Je n’ai pas de gêne'}).click();await expect(note).toHaveCount(0);await page.waitForTimeout(400);
  const d=await stored(page);expect(d.sessions[0].nextDay).toBe('same');expect(d.draft).toBeNull();
  await page.locator('.reserve-card').getByRole('button',{name:'La faire aujourd’hui'}).click();
  await expect(page.locator('.exercise-list')).toContainText('protocole hanche');await expect(page.locator('.day-adjust')).toHaveCount(0);expect(errors).toEqual([]);
});
test('gêne notée par erreur : dans l’aperçu, la séance allégée est refaite entière',async({page})=>{
  const s=coince();s.sessions[0]={...doneB,nextDay:'worse',nextDayPending:false};
  await open(page,s,{date:JEU});
  await page.locator('.reserve-card').getByRole('button',{name:'La faire aujourd’hui'}).click({timeout:20000});
  await expect(page.locator('.day-adjust')).toBeVisible();const before=await page.locator('.exercise-fold').count();
  await page.getByRole('button',{name:'Je n’ai pas de gêne'}).click();
  await expect(page.locator('.day-adjust')).toHaveCount(0);expect(await page.locator('.exercise-fold').count()).toBeGreaterThanOrEqual(before);
  await page.waitForTimeout(400);expect((await stored(page)).draft).toMatchObject({source:'pathway',pathwayDay:'A'});
});
