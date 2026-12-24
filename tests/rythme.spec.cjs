// Lot 61 : rythme durable. Le nombre de séances suit les jours de club réels et le niveau ; rien ne change sans accord.
const {test,expect}=require('@playwright/test');
const F=require('./fixtures/yunus.cjs'),SP=require('../season-plan.js'),TL=require('../training-load.js'),PT=require('../personal-engine.js');
const {MONDAY,day}=F,THU=day(3),NEXT=day(7);
const counted=x=>x.type!=='care'&&x.type!=='warmup';
const week=(s,m,now=MONDAY)=>SP.weekSchedule(s,m,now);
const mix=(s,m,now)=>{const l=week(s,m,now).days.flatMap(d=>d.items).filter(counted);return [l.filter(x=>x.type==='pathway').length,l.filter(x=>x.type==='cardio').length];};
const keys=(s,m,now)=>week(s,m,now).days.flatMap(d=>d.items).filter(x=>x.type==='pathway').map(x=>x.day).sort().join('');
const at=(level,practiceDays=[1,2,3],from='2026-12-14')=>{const s=F.yunus();s.basketProfile={...s.basketProfile,practiceDays};s.calendar={...s.calendar,rhythm:[{from,level}]};return s;};
let n=0;const did=(date,d)=>({id:`s${++n}`,date,source:'pathway',pathwayDay:d,pathwayStep:2,title:'x',minutes:40,exercises:[],entries:{}});
const cardio=date=>({id:`s${++n}`,date,source:'cardio',cardioKind:'court',title:'c',minutes:20,exercises:[],entries:{}});

test('niveaux : le nombre de séances suit les jours de club de la semaine',()=>{
  const table={0:[[2,1],[1,1],[1,1],[1,0]],1:[[3,1],[2,1],[2,1],[2,0]],2:[[3,2],[3,1],[3,1],[2,1]]};
  for(const [level,rows] of Object.entries(table)) [[],[1],[1,3],[1,2,3]].forEach((club,i)=>{
    const s=at(Number(level),club),w=week(s,NEXT);
    expect({level,club:club.length,mix:mix(s,NEXT)}).toEqual({level,club:club.length,mix:rows[i]});
    expect(SP.violations(s,w)).toEqual([]);
    w.days.forEach(d=>expect(d.items.filter(counted).length).toBeLessThanOrEqual(1));
  });
});
test('club annulé : la semaine passe à « sans club », puis revient toute seule',()=>{
  const s=at(1);expect(mix(s,NEXT)).toEqual([2,0]);
  const r=SP.cancelClub(s,NEXT,day(13),MONDAY);
  expect(r.ok).toBe(true);expect(r.rhythm).toBe(true);
  expect(mix(r.state,NEXT)).toEqual([3,1]);expect(mix(r.state,day(14))).toEqual([2,0]);
  expect(SP.violations(r.state,week(r.state,NEXT))).toEqual([]);
});
test('rotation : A, B puis C, A puis B, C ; aucune séance toujours sautée',()=>{
  const s=at(1);
  // Prévision, sans rien faire.
  expect([0,7,14].map(i=>keys(s,day(i)))).toEqual(['AB','AC','BC']);
  // En vrai : la semaine ne bouge pas quand on coche, et la suivante prend la suite.
  s.sessions=[did(MONDAY,'A')];expect(keys(s,MONDAY,day(1))).toBe('AB');
  s.sessions.push(did(day(5),'B'));expect(keys(s,MONDAY,day(6))).toBe('AB');
  expect(keys(s,NEXT,NEXT)).toBe('AC');
  s.sessions.push(did(NEXT,'C'),did(day(12),'A'));expect(keys(s,day(14),day(14))).toBe('BC');
  // Une séance ratée passe devant la semaine suivante ; une séance faite hors plan compte quand même.
  const m=at(1);m.sessions=[did(MONDAY,'A')];expect(keys(m,NEXT,NEXT)).toBe('BC');
  const c=at(1);c.sessions=[did(MONDAY,'C')];const w=week(c,MONDAY,day(1));
  expect(w.days.flatMap(d=>d.items).filter(x=>x.status==='done').map(x=>x.day)).toEqual(['C']);
});
test('rotation : 48 h entre deux jours de jambes lourdes, avec ou sans club',()=>{
  for(const club of [[1,2,3],[1,3],[]]) for(const level of [1,2]) for(let i=0;i<8;i++){
    const s=at(level,club),w=week(s,day(7*i));
    expect(SP.violations(s,w)).toEqual([]);
    const heavy=w.days.filter(d=>d.items.some(x=>x.legs==='heavy')).map(d=>d.weekday);
    heavy.slice(1).forEach((d,k)=>expect(d-heavy[k]).toBeGreaterThanOrEqual(2));
  }
});
test('date d’effet : le lundi suivant ; la semaine en cours et le passé ne changent pas',()=>{
  const s=F.yunus(),before=JSON.stringify([week(s,day(-7),THU),week(s,MONDAY,THU)]);
  s.calendar=SP.setRhythm(s,1,THU);
  expect(s.calendar.rhythm).toEqual([{from:NEXT,level:1}]);
  expect(JSON.stringify([week(s,day(-7),THU),week(s,MONDAY,THU)])).toBe(before);
  expect(mix(s,NEXT,THU)).toEqual([2,0]);
  expect(SP.setRhythm(F.yunus(),1,MONDAY).rhythm).toEqual([{from:MONDAY,level:1}]);
  // Monter ensuite : les semaines déjà passées gardent leur niveau.
  s.calendar=SP.setRhythm(s,2,NEXT);s.calendar=SP.setRhythm(s,2,day(35));
  expect(SP.rhythmLevel(s,THU)).toBe(null);expect(SP.rhythmLevel(s,day(9))).toBe(2);
});
test('sauvegarde : anciennes données intactes, journal nettoyé',()=>{
  expect('rhythm' in SP.validateCalendar(SP.blankCalendar())).toBe(false);
  const c=SP.validateCalendar({...SP.blankCalendar(),rhythm:[{from:THU,level:1},{from:'x',level:1},{from:NEXT,level:7},{from:day(14),level:null},null],rhythmNo:'hier'});
  expect(c.rhythm).toEqual([{from:MONDAY,level:1},{from:day(14),level:null}]);expect('rhythmNo' in c).toBe(false);
  const s=at(1);expect(PT.validateState(JSON.parse(JSON.stringify(s))).calendar.rhythm).toEqual(s.calendar.rhythm);
});
test('réglage à la main : tout de suite, avec les chiffres du rythme comme départ',()=>{
  const s=SP.manualRhythm(at(1,[1,3]),THU);
  expect(SP.rhythmLevel(s,THU)).toBe(null);expect(SP.rhythmLevel(s,day(-3))).toBe(1);
  expect(SP.target(s)).toBe(2);expect(mix(s,NEXT,THU)).toEqual([2,1]);
  const plain=F.yunus();expect(SP.manualRhythm(plain,THU)).toBe(plain);
});
test('alléger : un niveau de moins, jamais sous « Minimum »',()=>{
  const s=SP.applySuggestion(at(1),'lighter',MONDAY);expect(SP.rhythmLevel(s,MONDAY)).toBe(0);
  expect(SP.rhythmLevel(SP.applySuggestion(s,'lighter',MONDAY),MONDAY)).toBe(0);
  const m=SP.applySuggestion(F.yunus(),'lighter',MONDAY);expect(SP.target(m)).toBe(3);
});
test('objectif du jour : l’accueil ne dit pas « on récupère » avant la dernière séance du rythme',()=>{
  const s=at(2,[]);s.profile.weeklyTarget=2;s.sessions=[did(MONDAY,'A'),did(day(2),'B')];
  expect(TL.day(s,day(4)).target).toBe(3);expect(PT.weeklySummary(s,day(4)).target).toBe(5);
});

test('avis : sa semaine actuelle est trop chargée, la raison est chiffrée',()=>{
  const a=SP.rhythmAdvice(F.yunus(),MONDAY);
  expect(a).toMatchObject({verdict:'heavy',label:'Trop chargé pour durer',level:null,to:1,card:true});
  expect(a.reasons).toHaveLength(2);expect(a.reasons[0]).toContain('3 forces + 1 cardio + 3 jours de club : 7 rendez-vous');
  expect(a.reasons[1]).toBe('La semaine dernière : 0 séance faite sur 4.');
  expect(a.club).toMatchObject({force:2,cardio:0});expect(a.noClub).toMatchObject({force:3,cardio:1});
});
test('avis : monter après 4 semaines tenues, pas après 3 ; descendre après 2 semaines sous la moitié',()=>{
  const now=day(28),base=()=>{const s=at(1,[1,2,3],MONDAY);s.seasonPlan={start:MONDAY};return s;};
  const run=k=>{const s=base();for(let i=0;i<k;i++){const m=day(28-7*(k-i));week(s,m,m).days.flatMap(d=>d.items).filter(counted).forEach(x=>s.sessions.push(did(x.date,x.day)));}return SP.rhythmAdvice(s,now);};
  expect(run(4)).toMatchObject({verdict:'up',to:2,held:true,card:true});
  expect(run(3)).toMatchObject({verdict:'ok',card:false,change:false});
  expect(run(0)).toMatchObject({verdict:'heavy',to:0,slipping:true});
  // Juste après une montée, les anciennes semaines ne comptent plus : pas de proposition en chaîne.
  const s=base();s.calendar.rhythm=[{from:MONDAY,level:0},{from:day(28),level:1}];
  expect(SP.rhythmAdvice(s,day(28))).toMatchObject({verdict:'ok',card:false});
});
test('avis : « Non merci » le range 4 semaines ; accepté, il ne revient pas',()=>{
  const s=F.yunus();s.calendar=SP.refuseRhythm(s,MONDAY);
  expect(SP.rhythmAdvice(s,day(27))).toMatchObject({verdict:'heavy',card:false,change:true});
  expect(SP.rhythmAdvice(s,day(28)).card).toBe(true);
  const y=F.yunus();y.calendar=SP.setRhythm(y,1,THU);
  expect(SP.rhythmAdvice(y,THU)).toMatchObject({card:false,change:false,pending:{from:NEXT,level:1}});
  const off=F.yunus();off.themes={off:{muscu:{until:null}},dismissed:[]};expect(SP.rhythmAdvice(off,MONDAY)).toBe(null);
});

const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
test('écran : la proposition sur l’accueil, puis « Ma semaine » et le retour au réglage à la main',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const s=F.yunus();s.weeklyReviews=[{monday:day(-7),date:MONDAY,accepted:[],message:''}];
  await F.open(page,s,{date:THU});
  const card=page.locator('.home-fit .rhythm');
  await expect(card.getByRole('heading',{name:'Trop chargé pour durer.'})).toBeVisible({timeout:20000});
  await card.scrollIntoViewIfNeeded();expect(await fits(page)).toBe(true);await page.screenshot({path:'test-results/rythme-accueil.png'});
  await card.getByRole('button',{name:'Passer à ce rythme'}).click();
  await expect(card).toHaveCount(0);await page.waitForTimeout(400);
  expect((await F.stored(page)).calendar.rhythm).toEqual([{from:NEXT,level:1}]);
  await page.goto('/#themes');
  await expect(page.locator('.rhythm')).toContainText('Rythme « Installer » à partir du');
  await page.locator('.rhythm summary').click();await expect(page.locator('.rhythm-road > div')).toHaveCount(3);
  expect(await fits(page)).toBe(true);expect(errors).toEqual([]);
});
test('écran : rythme en cours, les réglages à la main sont repliés et le remettent en pause',async({page})=>{
  const s=at(1);s.weeklyReviews=[{monday:day(-7),date:MONDAY,accepted:[],message:''}];
  await F.open(page,s,{route:'themes'});
  await expect(page.getByText('Cette semaine : 2 force')).toBeVisible({timeout:20000});
  await expect(page.locator('.rhythm')).toContainText('Avec 3 jours de club');
  await page.screenshot({path:'test-results/rythme-ma-semaine.png',fullPage:true});
  await page.getByText('Régler moi-même le nombre de séances').click();
  await page.locator('section',{has:page.getByRole('heading',{name:'Séances de force par semaine'})}).getByRole('button',{name:'3',exact:true}).click();
  await expect(page.getByText(/Cette semaine : 3 force/)).toBeVisible();await page.waitForTimeout(400);
  const c=(await F.stored(page));expect(SP.rhythmLevel(c,MONDAY)).toBe(null);
});
test('écran : bilan de la semaine d’abord, la proposition ensuite',async({page})=>{
  await F.open(page,F.yunus());
  await expect(page.locator('.week-review')).toBeVisible({timeout:20000});await expect(page.locator('.rhythm')).toHaveCount(0);
  await page.getByRole('button',{name:'C’est noté'}).click();
  await expect(page.locator('.rhythm')).toBeVisible();
  await page.locator('.rhythm').getByRole('button',{name:'Non merci'}).click();await expect(page.locator('.rhythm')).toHaveCount(0);
});
