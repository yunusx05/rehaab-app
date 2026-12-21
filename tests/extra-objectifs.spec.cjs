const {test,expect}=require('@playwright/test');
const {MONDAY,day,yunus,open,stored}=require('./fixtures/yunus.cjs');

// Lot 53 : Extra rangé par objectif, alerte de charge, matériel du jour, routine « Hanche & genou » en tête quand elle te concerne.

test('Extra : 7 objectifs (4 basket, 3 physique), puis la séance du groupe', async ({page})=>{
  await open(page,yunus(),{route:'extra'});
  await expect(page.getByRole('group',{name:'Basket'}).getByRole('button')).toHaveText(['Tir','Dribble','Finition','Défense & appuis'],{timeout:20000});
  await expect(page.getByRole('group',{name:'Physique'}).getByRole('button')).toHaveText(['Force','Gainage','Mobilité & récup']);
  await page.getByRole('button',{name:'Défense & appuis'}).click();
  await expect(page.getByText('Défense & appuis · quelle séance ?')).toBeVisible();
  await page.getByRole('button',{name:'Moves & appuis',exact:true}).click();
  await expect(page.locator('.extra-summary h3')).toHaveText('Extra · Moves & appuis');
});

test('alerte de charge : un extra de jambes un jour de force jambes, veille de club ; rien pour le tir', async ({page})=>{
  await open(page,yunus(),{route:'extra'});
  await expect(page.getByRole('button',{name:'Tir',exact:true})).toBeVisible({timeout:20000});
  await expect(page.locator('.extra-load')).toHaveCount(0);
  await page.getByRole('button',{name:'Force',exact:true}).click();
  await expect(page.getByRole('button',{name:'Bas du corps · intense'})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.extra-load')).toContainText('Grosse charge aujourd’hui');
  await expect(page.locator('.extra-load')).toContainText('séance de jambes aujourd’hui');
  await expect(page.locator('.extra-load')).toContainText('club demain');
  // Gainage : charge faible, pas d'alerte.
  await page.getByRole('button',{name:'Gainage',exact:true}).click();
  await expect(page.locator('.extra-load')).toHaveCount(0);
});

test('Hanche & genou : en tête quand genou ou hanche te concernent, et se lance d’un geste', async ({page})=>{
  const s=yunus();s.basketProfile.feelings=['knees'];
  await open(page,s,{route:'extra'});
  const pick=page.getByRole('button',{name:/Hanche & genou · matin/});
  await expect(pick).toBeVisible({timeout:20000});
  await pick.click();
  await expect(page.locator('.extra-summary h3')).toHaveText('Extra · Hanche & genou · matin');
  await expect(page.getByRole('button',{name:'Mobilité & récup'})).toHaveAttribute('aria-pressed','true');
});

test('sans gêne au genou ni à la hanche : pas de raccourci', async ({page})=>{
  const s=yunus();s.basketProfile.feelings=[];
  await open(page,s,{route:'extra'});
  await expect(page.getByRole('button',{name:'Tir',exact:true})).toBeVisible({timeout:20000});
  await expect(page.locator('.extra-pick')).toHaveCount(0);
});

test('matériel du jour : sans la barre, la séance se refait sans elle', async ({page})=>{
  await open(page,yunus(),{route:'extra'});
  await expect(page.getByRole('button',{name:'Tir',exact:true})).toBeVisible({timeout:20000});
  const needs=await page.evaluate(()=>{const data=JSON.parse(localStorage.getItem('rh_personal_v1'));
    const all=ptExtraPlan(data,{theme:'lower',place:'home',minutes:30}),noBar=ptExtraPlan(data,{theme:'lower',place:'home',minutes:30,gear:data.owned.filter(x=>x!=='barbell')});
    return {all:all.exercises.flatMap(e=>e.needs||[]),noBar:noBar.exercises.flatMap(e=>e.needs||[]),err:noBar.error||null};});
  expect(needs.err).toBe(null);
  expect(needs.noBar).not.toContain('barbell');
  await page.getByRole('button',{name:'Force',exact:true}).click();
  await page.locator('.extra-gear summary').click();
  await page.locator('.extra-gear').getByRole('button',{name:/Barre/}).click();
  await expect(page.locator('.extra-gear summary')).toContainText(/\d+\/\d+/);
});
