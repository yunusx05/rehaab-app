const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');

// Lot 56 : en pleine séance, remplacer l'exercice en cours ; sans vidéo, des consignes claires.
function fixture({id='curl',sets=3,owned=['bodyweight','dumbbells','bench','bands'],restrictions=null}={}){
  const data=PT.initialState();data.profile.onboarded=true;data.profile.name='Test';data.profile.experience='regular';
  data.owned=owned;data.checkIn.equipment=owned;data.restrictions=restrictions;
  const e=PT.makePrescription(PT.catalog.find(x=>x.id===id),'classic',30,PT.context(data));e.sets=sets;
  const plan={id:'swap-test',title:'Séance de test',exercises:[e],format:'classic',focus:'muscle',source:'generated',check:data.checkIn,warmupSeconds:60,entries:{},status:'preview',reasons:[]};
  data.draft=PT.startDraft(plan,data);data.draft.warmupDone=true;data.draft.ready=true;
  return data;
}
async function seed(page,data){
  await page.addInitScript(({data,key})=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem(key,JSON.stringify(data));sessionStorage.setItem('seeded','1');}},{data,key:PT.STORAGE_KEY});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#session');await expect(page.locator('.personal-app')).toBeVisible({timeout:20000});
}
const state=async page=>{await page.waitForTimeout(350);return page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PT.STORAGE_KEY);};

test('séance : « Remplacer » propose 3 choix ; la série faite reste, la suite passe au nouvel exercice', async ({page})=>{
  const data=fixture();data.draft.entries.curl[0].done=true;data.draft.entries.curl[0].reps='10';data.draft.cursor=1;
  await seed(page,data);
  await page.getByRole('button',{name:'Arrêter',exact:true}).click();
  const open=page.getByRole('button',{name:/^Remplacer /});
  await expect(open).toBeVisible();
  await open.click();
  const group=page.getByRole('group',{name:/^Remplacer /});
  const choices=group.locator('.btn');
  expect(await choices.count()).toBeGreaterThanOrEqual(1);
  expect(await choices.count()).toBeLessThanOrEqual(3);
  const name=(await choices.first().textContent()).trim();
  await choices.first().click();
  await expect.poll(async()=>(await state(page)).draft.exercises.length).toBe(2);
  const d=(await state(page)).draft;
  expect(d.exercises[0].id).toBe('curl');expect(d.exercises[0].sets).toBe(1);
  expect(d.entries.curl.every(r=>r.done)).toBe(true);
  expect(d.exercises[1].name).toBe(name);expect(d.exercises[1].sets).toBe(2);expect(d.exercises[1].swappedFrom).toBeTruthy();
  expect(d.reasons.some(r=>/remplacé par/.test(r))).toBe(true);
});

test('séance : consigne « pas de sauts » : aucun saut parmi les remplaçants', async ({page})=>{
  const data=fixture({id:'squat',owned:['bodyweight','dumbbells','bench','bands'],restrictions:{noImpact:true,noHeavyLegs:false,until:null,note:''}});
  await seed(page,data);
  await page.getByRole('button',{name:'Arrêter',exact:true}).click();
  const open=page.getByRole('button',{name:/^Remplacer /});
  if(await open.count()===0) return; // aucun remplaçant sans impact : rien à vérifier
  await open.click();
  const names=await page.getByRole('group',{name:/^Remplacer /}).locator('.btn').allTextContents();
  const cat=names.map(n=>PT.catalog.find(e=>e.name===n.trim())).filter(Boolean);
  expect(cat.some(e=>e.impact||e.kind==='plyo'||e.pattern==='jump')).toBe(false);
});

test('vidéo manquante : message clair et consignes du mouvement, jamais une autre variante', async ({page})=>{
  const src=require('fs').readFileSync(require('path').join(__dirname,'..','exercise-media.js'),'utf8');
  const media=JSON.parse(src.slice(src.indexOf('{'),src.lastIndexOf('}')+1));
  // Un mouvement du catalogue sans vidéo ni photos (le mur fessier isométrique au 21/12/2026).
  const noMedia=PT.catalog.find(e=>e.instructions&&e.instructions.length>=2&&(e.needs||['bodyweight']).every(n=>n==='bodyweight')&&!media[e.id]);
  test.skip(!noMedia,'tous les mouvements au poids du corps ont une démo');
  const data=fixture({id:noMedia.id,owned:['bodyweight']});
  await seed(page,data);
  const fb=page.locator('.demo-fallback').first();
  await expect(fb).toContainText('suis les consignes');
  await expect(fb.locator('.demo-fallback-steps li').first()).toHaveText(noMedia.instructions[0]);
});

test('séance : de l’écran « Prêt ? » au travail, puis « Remplacer » reste disponible (pas de plantage)', async ({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const data=fixture();data.draft.ready=false;data.draft.clockStarted=null;
  await seed(page,data);
  await page.getByRole('button',{name:'Je suis prêt',exact:true}).click();
  await page.getByRole('button',{name:'Arrêter',exact:true}).click();
  await expect(page.getByRole('button',{name:/^Remplacer /})).toBeVisible();
  expect(errors).toEqual([]);
});
