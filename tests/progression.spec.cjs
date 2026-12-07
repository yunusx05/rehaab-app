const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js');
const PD=require('../player-dossier.js');
const BP=require('../basket-pathway.js');
const SP=require('../season-plan.js');

// Lot 48 : « Ma progression ». Semaines tenues, séances passées (ouvrent leur détail), carte joueur, tests, tir, poids.
function yunus(){
  let s=PT.initialState();s.profile={...s.profile,name:'Yunus',onboarded:true,experience:'regular',impactReady:true};
  s=PD.saveChapter(s,'game',{position:'arriere',club:'yes',practiceDays:[1,2,3],matchDay:'none',season:'in'});
  s=PD.saveChapter(s,'life',{sessions:'4',freeDays:[0,1,2,3,4,5],maxMinutes:'60',places:['home'],equipment:['dumbbells']});
  s.basketProfile={...(s.basketProfile||{}),practiceDays:[1,2,3],matchDay:null};
  s.calendar={...SP.blankCalendar(),week:{6:'off'}};
  s.pathway=BP.create({startStep:2,now:'2026-11-23'});
  s.seasonPlan={start:'2026-11-23'};
  s.sessions=[
    {id:'s1',date:'2026-11-30',title:'Force · Force jambes & rebond',minutes:51.7,effort:7,source:'pathway',pathwayDay:'A',exercises:[],entries:{}},
    {id:'s2',date:'2026-12-04',title:'Cardio · navettes basket',minutes:20,effort:6,source:'cardio',cardioKind:'court',exercises:[],entries:{}}
  ];
  s.measurements=[{id:'m1',date:'2026-12-01',weight:88.5,waist:''}];
  return s;
}

test('Ma progression : semaines tenues, séances passées, carte joueur, tests, tir et poids',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:390,height:844});
  await page.clock.install({time:new Date('2026-12-07T09:00:00')});
  await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('rh_personal_v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(yunus()));
  await page.goto('/#profile');
  await expect(page.locator('.personal-app')).toBeVisible({timeout:20000});
  // Moi s'ouvre sur la ligne « Ma progression », plus sur la carte joueur.
  await expect(page.locator('.player-card')).toHaveCount(0);
  await page.locator('.progress-line').click();
  await expect(page.getByRole('heading',{name:'Ma progression.'})).toBeVisible();
  const weeks=page.locator('.progress-weeks li');
  await expect(weeks.first()).toContainText('Cette semaine');
  await expect(page.locator('.progress-weeks li',{hasText:'30 nov.'})).toContainText('2/4');
  await expect(page.locator('.progress-sessions li')).toHaveCount(2);
  await expect(page.locator('.progress-sessions li').first()).toContainText('Cardio · navettes basket');
  await expect(page.locator('.progress-sessions li').nth(1)).toContainText('52 min');
  await expect(page.locator('.player-card')).toBeVisible();
  await expect(page.getByRole('button',{name:/Mon poids/})).toContainText('88,5 kg');
  await expect(page.getByRole('button',{name:/Mon tir/})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  // Une séance passée ouvre son détail ; « Retour » revient au suivi.
  await page.locator('.progress-sessions li').first().getByRole('button').click();
  await expect(page.getByRole('heading',{name:'Cardio · navettes basket'})).toBeVisible();
  await page.getByRole('button',{name:'Retour'}).click();
  await expect(page.getByRole('heading',{name:'Ma progression.'})).toBeVisible();
  // L'ancienne route de la carte joueur mène au même écran.
  await page.goto('/#card');
  await expect(page.getByRole('heading',{name:'Ma progression.'})).toBeVisible();
  expect(errors).toEqual([]);
});
