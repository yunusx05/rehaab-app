// Lot 58 : la séance tient sur une page. Vidéo, chiffre et bouton principal visibles sans défiler, sur petits et grands écrans.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),F=require('./fixtures/yunus.cjs');
function live(ids,{done=0,rest=false}={}){
  const d=F.yunus();d.preferences={...d.preferences,voice:false};const check={...d.checkIn,equipment:d.owned,guided:2};
  const exercises=ids.map(id=>({...PT.makePrescription(PT.catalog.find(e=>e.id===id),'classic',45,PT.context(d,check)),sets:3,rest:75}));
  d.draft=PT.startDraft({id:'t',title:'Test',exercises,format:'classic',focus:'muscle',source:'generated',check,warmupSeconds:60,entries:{},status:'preview',reasons:[]},d);
  Object.assign(d.draft,{ready:true,warmupDone:true,timer:rest?{id:'r',endAt:Date.now()+600000,remaining:75,duration:75,label:'Repos',kind:'rest'}:null,cursor:done});
  for(let i=0;i<done;i++)d.draft.entries[ids[0]][i].done=true;
  return d;
}
async function open(page,data,w,h){
  await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('rh_personal_v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(data));
  await page.setViewportSize({width:w,height:h});await page.goto('/#session');await expect(page.locator('.live-stage')).toBeVisible({timeout:20000});
}
for(const [w,h] of [[390,844],[375,667],[320,568]]) test(`séance ${w}×${h} : vidéo, répétitions et « Fait » sans défiler`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,live(['goblet-db','db-row']),w,h);
  await page.locator('.load-options button[data-kg="10"]').click();
  const fait=page.getByRole('button',{name:'Fait',exact:true});
  await expect(page.locator('.live-target')).toContainText('répétitions');
  for(const el of [page.locator('.live-visual .demo'),page.locator('.live-target strong'),fait,page.getByRole('button',{name:'Une douleur ?'})]) await expect(el).toBeInViewport({ratio:1});
  const m=await page.evaluate(()=>{const r=document.getElementById('root'),d=document.querySelector('.dock-caption');return {y:r.scrollHeight-r.clientHeight,x:document.querySelector('.live-stage').scrollWidth-innerWidth,chips:d.scrollWidth-d.clientWidth};});
  expect(m.y).toBeLessThanOrEqual(0);expect(m.x).toBeLessThanOrEqual(0);expect(m.chips).toBeLessThanOrEqual(0);
  // L'enchaînement : combien de séries restent, puis quel exercice.
  await expect(page.locator('.dock-next')).toContainText('Encore 2 séries, puis');await expect(page.locator('.dock-next')).toContainText(PT.catalog.find(e=>e.id==='db-row').name);
  await fait.click();await expect(page.getByRole('button',{name:'Passer le repos'})).toBeInViewport({ratio:1});
  expect(errors).toEqual([]);
});
test('repos : la vidéo du prochain exercice et son objectif sont déjà affichés',async({page})=>{
  await open(page,live(['goblet-db','db-row'],{done:3,rest:true}),390,844);
  await expect(page.locator('.rest-next')).toContainText('Série 1 sur 3');
  await expect(page.locator('.rest-next h1')).toHaveText(PT.catalog.find(e=>e.id==='db-row').name);
  await expect(page.locator('.live-visual .demo')).toBeInViewport({ratio:1});
  await expect(page.locator('.rest-next')).toContainText('répétitions');
});
test('menu Arrêter : il se pose sur la démo, « Fait » ne bouge pas',async({page})=>{
  await open(page,live(['goblet-db','db-row']),390,844);
  const y=async()=>(await page.locator('.live-dock>.btn').boundingBox()).y,before=await y();
  await page.getByRole('button',{name:'Arrêter',exact:true}).click();
  await expect(page.getByRole('button',{name:'Terminer ici et enregistrer'})).toBeInViewport({ratio:1});
  expect(await y()).toBe(before);
});
