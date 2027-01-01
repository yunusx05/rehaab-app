const {test,expect}=require('@playwright/test');
const {MONDAY,day,yunus,open}=require('./fixtures/yunus.cjs');

// Lot 52 : l'accueil, tableau de bord du jour. Séance, bouton, raison, puis la semaine compacte ; le détail à la demande.

test('accueil : séance, bouton, raison visible, puis la semaine avec les jours de club marqués', async ({page})=>{
  await open(page,yunus());
  const title=page.locator('#today-plan-title');
  await expect(title).toHaveText(/Force jambes & rebond/i,{timeout:20000});
  const btn=page.getByRole('button',{name:/Préparer ma séance/});
  const why=page.locator('.today-plan-why');
  await expect(why).toHaveText(/Club demain/);
  const strip=page.getByRole('button',{name:'Ouvrir ma semaine'});
  const [t,b,w,s]=await Promise.all([title,btn,why,strip].map(l=>l.boundingBox()));
  expect(t.y).toBeLessThan(b.y);expect(b.y).toBeLessThan(w.y);expect(w.y).toBeLessThan(s.y);
  await expect(strip.locator('.week-strip-club')).toHaveCount(3);
  // Le détail : pourquoi, et ce qui a été pris en compte.
  await page.locator('.today-plan-more summary').click();
  await expect(page.locator('.today-plan-inputs')).toContainText('Club : mar, mer, jeu.');
  await expect(page.locator('.today-plan-inputs')).toContainText('Étape 2 sur 5');
  await expect(page.locator('.today-plan-inputs')).toContainText('Douleurs : aucune signalée.');
});

test('cohérence : la séance de l’accueil est celle du Plan et celle de l’aperçu', async ({page})=>{
  await open(page,yunus());
  const home=(await page.locator('#today-plan-title').textContent()).trim();
  await page.getByRole('button',{name:'Plan',exact:true}).click();
  // Lot 69 : Plan ouvre la semaine, le jour même déplié, avec le contenu de la séance.
  const today=page.locator('.calendar-day.is-today.is-open');
  await expect(today.getByText(home,{exact:true}).first()).toBeVisible({timeout:20000});
  expect(await today.locator('.day-content li').count()).toBeGreaterThan(3);
  await page.getByRole('button',{name:'Aujourd’hui',exact:true}).click();
  await page.getByRole('button',{name:/Préparer ma séance/}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText(new RegExp(home,'i'));
});

test('semaine dernière manquée : le coach dit qu’il n’y a rien à rattraper', async ({page})=>{
  await open(page,yunus({start:'2026-12-07'}));
  await expect(page.locator('.week-review')).toContainText(/0 séance sur 4/i,{timeout:20000});
  await expect(page.locator('.week-review')).toContainText('Rien à rattraper : on repart sur ta semaine normale.');
});

test('dimanche : repos, et la prochaine séance est annoncée', async ({page})=>{
  await open(page,yunus(),{date:day(6)});
  await expect(page.locator('#today-plan-title')).toHaveText(/Repos aujourd’hui/,{timeout:20000});
  await expect(page.locator('.today-plan')).toContainText('Prochaine séance');
});
