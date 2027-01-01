const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const PD=require('../player-dossier.js');
const BP=require('../basket-pathway.js');
const SP=require('../season-plan.js');

// Lot 47 : écrans allégés. Accueil sur un écran, Plan sans lancement hors planning, aperçu compact, Moi en 4 entrées, Extra avec la récup.
function yunus(){
  let s=PT.initialState();s.profile={...s.profile,name:'Yunus',onboarded:true,experience:'regular',impactReady:true};
  s.owned=['bodyweight','dumbbells','barbell','bench','bands','sliders'];s.checkIn.equipment=s.owned;
  s=PD.saveChapter(s,'game',{position:'arriere',club:'yes',practiceDays:[1,2,3],matchDay:'none',season:'in'});
  s=PD.saveChapter(s,'life',{sessions:'4',freeDays:[0,1,2,3,4,5],maxMinutes:'60',places:['home','court'],equipment:s.owned});
  s.basketProfile={...(s.basketProfile||{}),practiceDays:[1,2,3],matchDay:null};
  s.calendar={...SP.blankCalendar(),week:{6:'off'}};
  s.pathway=BP.create({startStep:2,now:'2026-11-30'});
  s.seasonPlan={start:'2026-11-30'};
  return s;
}
async function open(page,route,width){
  await page.setViewportSize({width,height:844});
  await page.clock.install({time:new Date('2026-12-07T09:00:00')});
  await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('rh_personal_v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(yunus()));
  await page.goto('/#'+route);
  await expect(page.locator('.personal-app')).toBeVisible({timeout:20000});
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);

for(const width of [320,390])
test(`écrans légers à ${width} px : accueil, Plan, Extra, Moi, aperçu`,async({page})=>{
  test.setTimeout(90000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,'today',width);
  // Accueil : la séance du jour, la semaine, une ligne de progression. Ni tuiles ni toile.
  await expect(page.locator('.today-plan h2')).toHaveText('Force jambes & rebond');
  await expect(page.locator('.progress-line')).toContainText('0/4 cette semaine');
  await expect(page.locator('.home-blocks')).toHaveCount(0);
  await noOverflow(page);
  // Plan : plus de lancement des séances A/B/C hors planning ; outils réduits.
  await page.goto('/#pathway');
  await expect(page.getByText('Le contenu des séances de l’étape')).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Faire celle-ci maintenant/})).toHaveCount(0);
  await noOverflow(page);
  await page.goto('/#pathway/etape');
  await expect(page.locator('.plan-arsenal .image-tile')).toHaveCount(2);
  await noOverflow(page);
  // Extra : skills et compteur de tir (lot 58 : plus de bloc « Récup & soins »).
  await page.goto('/#extra');
  await expect(page.getByRole('heading',{name:/Récup & soins/})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Mes skills · mon niveau/})).toBeVisible();
  await expect(page.getByRole('button',{name:/Compteur de tir/})).toBeVisible();
  await noOverflow(page);
  // Moi : 4 entrées, réglages repliés.
  await page.goto('/#profile');
  await expect(page.locator('.questionnaires .home-action')).toHaveCount(4);
  await expect(page.locator('.questionnaires')).toContainText('Club mar, mer, jeu');
  await expect(page.locator('#settings')).not.toHaveAttribute('open','');
  await noOverflow(page);
  // Aperçu : la question reste, un exercice = une ligne, les réglages à la demande.
  await page.goto('/#today');
  await page.locator('.today-plan').getByRole('button',{name:/Préparer ma séance/}).click();
  await expect(page.locator('.precheck')).toContainText('Comment tu te sens ?');
  const folds=page.locator('.exercise-fold');
  expect(await folds.count()).toBeGreaterThan(3);
  await expect(page.getByRole('button',{name:'Remplacer'})).toHaveCount(0);
  await folds.first().locator('.exercise-fold-head').click();
  await expect(folds.first().getByRole('button',{name:'Remplacer'})).toBeVisible();
  await noOverflow(page);
  const h=await page.evaluate(()=>document.getElementById('root').scrollHeight);
  expect(h).toBeLessThan(3200);
  expect(errors).toEqual([]);
});
