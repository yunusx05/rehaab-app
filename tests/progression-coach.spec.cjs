const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const BP=require('../basket-pathway.js');
const {day,yunus,open}=require('./fixtures/yunus.cjs');

// Lot 54 : « Ma progression » utile. Régularité, charges, tests, tir, ressenti, adaptations du coach ; chaque chiffre dit d'où il vient.
const press=PT.catalog.find(e=>e.id==='bb-press');
const row=(reps,weight)=>({...PT.newRows({sets:1})[0],done:true,reps:String(reps),weight:String(weight)});
function session(date,{weight,effort,extra={}}){
  return {id:`s-${date}`,date,title:'Force · Haut du corps & armure',minutes:42,source:'pathway',effort,completedAt:`${date}T18:00:00.000Z`,
    exercises:[{...press,sets:2}],entries:{[press.id]:[row(8,weight),row(8,weight)]},...extra};
}
function withHistory(){
  const s=yunus();
  s.sessions=[session('2026-12-02',{weight:40,effort:6}),session('2026-12-09',{weight:45,effort:7}),
    session('2026-12-16',{weight:50,effort:8,extra:{dayAdjust:{why:'Club intense hier : séance allégée (30 % de séries en moins, sans sauts).',notes:[],removed:[],setsFactor:.7},partial:true}})];
  s.coachLog=[{id:'c1',date:'2026-12-10',checkin:{form:2,sleep:'mid',soreness:'strong',pain:'no',zones:[]},plan:{decision:'light',why:'Fatigue : volume réduit.',avoidRegions:[]},messages:[],applied:true}];
  s.clubLog=[{date:'2026-12-15',feel:'hard'}];
  s.pathway=BP.recordTest(s.pathway,'calf',{left:18,right:20},'2026-12-05');
  s.pathway=BP.recordTest(s.pathway,'calf',{left:21,right:22},'2026-12-19');
  return s;
}

test('progression : charges qui montent, tests, ressenti, adaptations du coach, et la source de chaque chiffre', async ({page})=>{
  await open(page,withHistory(),{route:'progress'});
  await expect(page.getByRole('heading',{name:'Ma progression.'})).toBeVisible({timeout:20000});
  const block=name=>page.locator('.progress-page section').filter({has:page.getByRole('heading',{name,exact:true})});
  await expect(block('Mes charges')).toContainText('40 kg × 8 → 50 kg × 8');
  await expect(block('Mes charges').locator('.data-source')).toHaveText('Mesuré');
  await expect(block('Mes tests')).toContainText('Montées sur pointes une jambe');
  await expect(block('Mes tests')).toContainText('G 21 · D 22');
  await expect(block('Mon ressenti')).toContainText('Effort moyen : 7/10');
  await expect(block('Mon ressenti').locator('.data-source')).toHaveText('Noté par toi');
  await expect(block('Mon ressenti').locator('.progress-effort li')).toHaveCount(3);
  const adapt=block('Ce que le coach a adapté');
  await expect(adapt).toContainText('Séance allégée');
  await expect(adapt).toContainText('Club intense noté');
  await expect(adapt).toContainText('Fatigue : volume réduit.');
  await expect(block('Ma carte joueur').locator('.data-source')).toHaveText('Estimation');
  await expect(block('Mes dernières séances')).toContainText('interrompue');
  await expect(block('Mes dernières séances')).toContainText('allégée');
});

test('progression vide : des consignes, jamais de chiffre inventé', async ({page})=>{
  await open(page,yunus(),{route:'progress'});
  await expect(page.getByRole('heading',{name:'Ma progression.'})).toBeVisible({timeout:20000});
  await expect(page.getByText('Note la charge de tes séries')).toBeVisible();
  await expect(page.getByText('Note ton effort à la fin de chaque séance')).toBeVisible();
  await expect(page.getByText('Rien pour l’instant : tes séances ont été faites comme prévu.')).toBeVisible();
  await expect(page.locator('.progress-effort')).toHaveCount(0);
});
