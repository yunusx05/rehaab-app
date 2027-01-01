// Lot 63 : charges proposées et choisies d'un doigt, liste complète de la séance, gêne = séance allégée, sommeil retiré.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),TL=require('../training-load.js'),BP=require('../basket-pathway.js'),PP=require('../player-profile.js'),SP=require('../season-plan.js'),PD=require('../player-dossier.js');
const F=require('./fixtures/yunus.cjs');
test.use({serviceWorkers:'block'});
const NOW='2026-12-24',cat=id=>PT.catalog.find(e=>e.id===id);
const check=d=>({...d.checkIn,equipment:d.owned,guided:2});
const rx=(d,id)=>({...PT.makePrescription(cat(id),'classic',45,PT.context(d,check(d),NOW)),sets:3,targetMin:8,targetMax:8});
// n séances réussies de cet exercice, la plus récente il y a « ago » jours. Charge notée sur la première série seulement, comme avant le lot 63.
function past(d,id,kg,{ago=4,n=1,over={},row={}}={}){
  const e=rx(d,id);for(let i=0;i<n;i++) d.sessions.push({id:`${id}${i}${kg}`,date:SP.at(NOW,-ago-i*4),completedAt:`${SP.at(NOW,-ago-i*4)}T10:00:00Z`,title:'x',source:'pathway',format:'classic',minutes:40,effort:6,partial:false,nextDay:'same',exercises:[e],
    entries:{[id]:PT.newRows(e).map((r,k)=>({...r,done:true,reps:'8',weight:k?'':String(kg),result:'passed',...row}))},...over});
  return d;
}
const advice=(d,id)=>PT.loadAdvice(rx(d,id),d,check(d),NOW);

test('proposition : pareil après une réussite, un palier de plus après deux, jamais sans raison',()=>{
  expect(advice(F.yunus(),'db-press')).toMatchObject({action:'calibrate',value:null});
  // Lot 68 : effort de 7 ou 8 : deux réussites, comme avant.
  const over={effort:7};
  expect(advice(past(F.yunus(),'db-press',25,{over}),'db-press')).toMatchObject({action:'hold',value:25,last:25});
  expect(advice(past(F.yunus(),'db-press',25,{n:2,over}),'db-press')).toMatchObject({action:'increase',value:27.5,last:25});
  expect(advice(past(F.yunus(),'bb-row',35,{n:2,over}),'bb-row')).toMatchObject({action:'increase',value:37.5});
  // Kettlebell : 16 → 18 kg passe à 2 séances, 20 → 24 kg (+20 %) en demande 3.
  expect(advice(past(F.yunus(),'goblet',20,{n:2,over}),'goblet').action).not.toBe('increase');
});
test('proposition : douleur, série trop dure, effort de 9 ou coupure bloquent la hausse',()=>{
  expect(advice(past(F.yunus(),'db-press',25,{n:2,row:{pain:true,done:true}}),'db-press')).toMatchObject({action:'review',value:null,last:25});
  expect(advice(past(F.yunus(),'db-press',25,{n:2,row:{rir:'0'}}),'db-press')).toMatchObject({action:'hold',value:25});
  expect(advice(past(F.yunus(),'db-press',25,{n:2,over:{effort:9}}),'db-press')).toMatchObject({action:'hold',value:25});
  expect(advice(past(F.yunus(),'db-press',25,{n:2,ago:2,over:{nextDay:'worse'}}),'db-press')).toMatchObject({action:'hold',value:25});
  expect(advice(past(F.yunus(),'db-press',25,{n:2,ago:30}),'db-press')).toMatchObject({action:'recheck',value:22.5,last:25});
});
test('paliers : ceux déclarés dans « Moi » d’abord, et la dernière charge y est toujours',()=>{
  const d=F.yunus();expect(PT.loadLevels(cat('db-press'),d,23)).toEqual(expect.arrayContaining([22.5,23,25]));
  d.loads={dumbbells:[5,10,20]};expect(PT.loadLevels(cat('db-press'),d,12)).toEqual([5,10,12,20]);
});
test('progression : une charge notée une fois compte pour toutes les séries',()=>{
  const h=PT.liftHistory(past(F.yunus(),'db-press',25),'db-press');
  expect(h[0]).toMatchObject({weight:25,sets:3,total:600});
});
test('après une coupure, une seule séance n’est plus un « pic de charge »',()=>{
  const d=F.yunus();const s=(ago,id)=>({id,date:SP.at(NOW,-ago),title:'x',source:'pathway',format:'classic',minutes:65,effort:7,exercises:[],entries:{},nextDay:'same'});
  d.sessions=[s(63,'a'),s(2,'b')];expect(PT.trainingLoad(d,NOW).zone).not.toBe('spike');
});
test('gêne après une séance : la séance de jambes est vraiment allégée, l’accueil dit la même chose',()=>{
  const now=PT.dateKey(),d=F.yunus({start:SP.at(now,-10)});d.athletic={answers:{weakLeg:'right',kneeTrack:'right-out',stiff:['hip','ankle'],brake:'knee',jump:'much',firststep:'slow',landing:'heavy',contact:'solid',engine:'cooked',strength:'none',squat:'heels',mindset:'confident'},tests:{},date:now};
  d.sessions=[{id:'w',date:SP.at(now,-2),title:'x',source:'pathway',minutes:40,effort:6,exercises:[],entries:{},nextDay:'worse'}];
  const full=BP.sessionPlan(PT,PP,d,d.pathway,'A'),light=TL.lighten(full,TL.recovery(d,now),PT.estimateSeconds);
  expect(light.estimatedMinutes).toBeLessThanOrEqual(Math.round(full.estimatedMinutes*.7));
  expect(light.exercises.filter(e=>['unilatéral','point faible','jambe faible'].includes(e.pathwayRole)&&e.pattern==='squat')).toEqual([]);
  expect(light.exercises.filter(e=>e.pathwayRole==='force').length).toBeGreaterThan(0);expect(light.exercises.some(e=>e.impact)).toBe(false);
  expect(PT.todayPlan(d,now)).toMatchObject({kind:'light',action:'pathway'});
  // Le nombre annoncé est celui des mouvements présents ; la semaine 4 n'est plus annoncée en semaine 1.
  const kine=full.exercises.filter(e=>e.pathwayRole==='kiné').length,text=full.reasons.join(' ');
  expect(kine).toBeGreaterThan(0);expect(text).toContain(`Bloc kiné (${kine} mouvement`);
  expect(full.reasons.some(r=>/^Semaine 4/.test(r))).toBe(false);
});
test('sommeil : effacé des anciennes données, le reste est gardé',()=>{
  const d=F.yunus();d.dossier={...d.dossier,answers:{...d.dossier.answers,sleep:'<6'},followups:[{id:'a',question:'Combien d’heures par nuit dors-tu ?',answer:'5h',date:NOW},{id:'b',question:'Gêne au fléchisseur dorsal ?',answer:'Non',date:NOW}],
    synthesis:{message:'Tu manques de sommeil. Ton genou d’abord.',priorities:[],risks:['Le sommeil court freine la récupération.','Poids au-dessus du poids de jeu.'],source:'ai',date:NOW}};
  d.coachLog=[{id:'c',date:NOW,checkin:{form:4,sleep:'good',pain:'no'},plan:{decision:'normal'},messages:[{role:'user',text:'Bilan du jour : forme 4/5 ; sommeil bon ; courbatures aucune.'}],applied:true}];
  const v=PT.validateState(d);
  expect(JSON.stringify(v.dossier)+JSON.stringify(v.coachLog)).not.toMatch(/sommeil|"sleep"|dors-tu/i);
  expect(v.dossier.followups.map(f=>f.id)).toEqual(['b']);expect(v.dossier.synthesis).toMatchObject({message:'Ton genou d’abord.',risks:['Poids au-dessus du poids de jeu.']});
  expect(v.coachLog[0]).toMatchObject({checkin:{form:4,pain:'no'},messages:[{text:'Bilan du jour : forme 4/5 ; courbatures aucune.'}]});
});
function live(d,ids){
  const c=check(d),exercises=ids.map(id=>({...PT.makePrescription(cat(id),'classic',45,PT.context(d,c)),sets:3,rest:75,targetMin:8,targetMax:8}));
  d.preferences={...d.preferences,voice:false};
  d.draft=PT.startDraft({id:'t',title:'Test',exercises,format:'classic',focus:'muscle',source:'pathway',check:c,warmupSeconds:60,entries:{},status:'preview',reasons:[]},d);
  Object.assign(d.draft,{ready:true,warmupDone:true,timer:null});return d;
}
for(const [w,h] of [[390,844],[390,664],[320,568]]) test(`écran ${w}×${h} : vidéo la plus grande, charge choisie d’un appui et gardée`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await F.open(page,live(past(F.yunus(),'db-press',25,{n:2}),['db-press','bb-row']),{date:NOW,route:'session',width:w,height:h});
  const up=page.getByRole('button',{name:/^27,5 kg, un palier de plus/}),same=page.getByRole('button',{name:/^25 kg, comme la dernière fois/});
  await expect(up).toHaveAttribute('aria-pressed','true');await expect(up).toBeInViewport({ratio:1});await expect(same).toBeInViewport({ratio:1});
  const m=await page.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect().height;return {video:b('.live-visual'),cmd:b('.live-command'),dock:b('.live-dock'),h:innerHeight,x:document.documentElement.scrollWidth-innerWidth};});
  expect(m.video).toBeGreaterThan(m.cmd);expect(m.video).toBeGreaterThan(m.dock);expect(m.video/m.h).toBeGreaterThan(.45);expect(m.x).toBeLessThanOrEqual(0);
  await same.click();await page.getByRole('button',{name:'Fait',exact:true}).click();await expect(page.locator('.rest-screen')).toBeVisible();
  await expect.poll(async()=>(await F.stored(page)).draft.entries['db-press'].map(r=>r.weight)).toEqual(['25','25','25']);
  expect(errors).toEqual([]);
});
test('écran : « Ma séance » montre tout, et toucher un exercice y va',async({page})=>{
  await F.open(page,live(F.yunus(),['db-press','bb-row','crunch']),{date:NOW,route:'session'});
  await page.getByRole('button',{name:'Voir toute la séance'}).click();
  const list=page.getByRole('dialog',{name:'Ta séance'});
  for(const id of ['db-press','bb-row','crunch']) await expect(list).toContainText(cat(id).name);
  await list.getByRole('button',{name:`Aller à ${cat('crunch').name}`}).click();
  await expect(list).toHaveCount(0);await expect(page.locator('.live-heading h1')).toHaveText(cat('crunch').name);
  await expect(page.locator('.load-strip')).toHaveCount(0);
});
test('écran : la liste est là dès « Prêt ? » ; « Sans charge » est un choix possible',async({page})=>{
  const d=live(F.yunus(),['db-press']);d.draft.ready=false;
  await F.open(page,d,{date:NOW,route:'session'});
  await expect(page.getByRole('region',{name:'Ta séance'})).toContainText(cat('db-press').name);
  await page.getByRole('button',{name:'Je suis prêt'}).click();await page.getByRole('button',{name:'C’est parti'}).click();
  await page.getByRole('button',{name:'Sans charge'}).click();await page.getByRole('button',{name:'Fait',exact:true}).click();
  await expect.poll(async()=>(await F.stored(page)).draft.entries['db-press'][0]).toMatchObject({done:true,weight:'0'});
});
test('mise à jour pendant une séance : une séance commencée avec l’ancienne version reprend au même endroit',async({page})=>{
  // Forme exacte de l'ancienne version : charge notée sur la première série seulement, les suivantes vides.
  const d=live(F.yunus(),['db-press','bb-row']),rows=d.draft.entries['db-press'];
  rows[0]={...rows[0],done:true,reps:'8',weight:'25',result:'passed'};rows[1]={...rows[1],done:true,reps:'8',weight:'',result:'passed'};d.draft.cursor=2;
  await F.open(page,d,{date:NOW,route:'session'});
  await expect(page.locator('.live-position')).toContainText('Série 3 sur 3');
  await page.getByRole('button',{name:'25 kg',exact:true}).click();await page.getByRole('button',{name:'Fait',exact:true}).click();
  await expect(page.locator('.rest-next h1')).toHaveText(cat('bb-row').name);
  // L'app enregistre un court instant après l'appui : on attend l'écriture.
  await expect.poll(async()=>(await F.stored(page)).draft.entries['db-press'].map(r=>[r.done,r.weight])).toEqual([[true,'25'],[true,''],[true,'25']]);
});
