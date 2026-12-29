// Lot 66 : séances courtes construites sur les objectifs du dossier. Profil inventé, proche de celui de Yunus.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),JP=require('../player-profile.js'),BP=require('../basket-pathway.js'),SP=require('../season-plan.js');
const FO=require('../session-focus.js'),RW=require('../rehab-warmup.js'),PD=require('../player-dossier.js');
const {yunus,open,day}=require('./fixtures/yunus.cjs');
const OFF=[{from:day(0),to:day(13)}];
function joueur({priorities=['strength','injury','vertical'],measurable=['dunk','painfree'],mainGoal='athletic',level=1}={}){
  const s=yunus();s.dossier={...s.dossier,answers:{...s.dossier.answers,priorities,measurable,mainGoal}};
  s.owned=[...s.owned,'kettlebell','legcurl','sliders'];s.profile.experience='returning';s.profile.impactReady=true;
  s.calendar={...s.calendar,courtNear:true,rhythm:[{from:day(0),level}]};return s;
}
// Horloge fixe : lundi d'une semaine avec trois clubs (corps entier) ; sans club avec OFF.
const Real=Date;
function at(date,fn){const now=new Real(`${date}T09:00:00`).getTime();global.Date=class extends Real{constructor(...a){a.length?super(...a):super(now);}static now(){return now;}};try{return fn();}finally{global.Date=Real;}}
const plan=(s,k,d=day(0),step=2)=>at(d,()=>BP.sessionPlan(PT,JP,s,{...s.pathway,step},k));
const ids=p=>p.exercises.map(e=>`${e.id}:${e.sets}:${e.targetMax}`).join();

test('semaine de club : corps entier, 5 à 7 exercices, 3 ou 4 séries sur les principaux, 47 min au plus',()=>{
  for(const step of [2,3,4]) for(const k of ['A','B','C']){
    const s=joueur();s.pathway.step=step;const p=plan(s,k,day(0),step),tag=`${step}${k}`;
    expect(p.error,tag).toBeUndefined();expect(p.fullBody,tag).toBe(true);
    expect(p.exercises.length,tag).toBeGreaterThanOrEqual(5);expect(p.exercises.length,tag).toBeLessThanOrEqual(7);
    expect(p.estimatedMinutes,tag).toBeLessThanOrEqual(47);
    const pat=p.exercises.map(e=>e.pattern);expect(pat,tag).toContain('push');expect(pat,tag).toContain('pull');
    expect(p.exercises.filter(e=>e.sets>=3).length,tag).toBeGreaterThanOrEqual(3);
    expect(new Set(p.exercises.map(e=>e.id)).size,tag).toBe(p.exercises.length);
  }
  expect(plan(joueur(),'A').exercises.find(e=>e.id==='db-squat').sets).toBe(4);
});

test('protocole hanche actif : échauffement complet et ses deux exercices dans chaque séance, sans dépasser la durée',()=>{
  const HP=require('../hip-protocol.js');
  for(const off of [[],OFF]) for(const step of [2,3,4]) for(const k of ['A','B','C']) for(const start of [day(0),day(-21)]){
    const s=joueur();s.calendar.clubOff=off;s.pathway.step=step;s.hipProtocol={active:true,startedAt:start,where:'front',side:'right',checks:[{date:day(0),squat:2}],weeks:6,reviews:[]};
    const p=plan(s,k,day(0),step),tag=`${off.length}${step}${k}${start}`,full=at(day(0),()=>HP.warmup(PT,JP,s,{now:day(0),check:p.check,external:k==='B',jumps:p.exercises.some(e=>e.impact)}));
    const w=at(day(0),()=>RW.sessionRoutines(PT,JP,s,p,{date:day(0)}).warmup);
    expect(p.exercises.filter(e=>e.hip).length,tag).toBe(2);expect(w.map(e=>`${e.id}${e.seconds}`),tag).toEqual(full.map(e=>`${e.id}${e.seconds}`));
    expect(p.exercises.length,tag).toBeLessThanOrEqual(8);expect(p.estimatedMinutes,tag).toBeLessThanOrEqual(47);
  }
});

test('semaine sans club : trois séances différentes, jambes, haut du corps, appuis',()=>{
  const s=joueur();s.calendar.clubOff=OFF;
  const [a,b,c]=['A','B','C'].map(k=>plan(s,k));
  expect(a.fullBody).toBe(false);expect(a.exercises.some(e=>e.pattern==='push')).toBe(false);
  expect(b.exercises.some(e=>['squat','hinge'].includes(e.pattern))).toBe(false);
  expect(new Set([a,b,c].map(ids)).size).toBe(3);
  [a,b,c].forEach(p=>expect(p.estimatedMinutes).toBeLessThanOrEqual(47));
});

test('les objectifs changent vraiment les séances',()=>{
  const all=s=>['A','B','C'].map(k=>ids(plan(s,k))).join('|'),base=all(joueur());
  expect(all(joueur({priorities:['vertical','strength','injury']}))).not.toBe(base);
  expect(all(joueur({priorities:['endurance','injury','strength']}))).not.toBe(base);
  for(const mainGoal of ['weight','club','level','durable']) expect(all(joueur({mainGoal})),mainGoal).not.toBe(base);
  // Détente en premier : saut et départ en tête ; souffle en premier : du cardio à la fin.
  const jump=plan(joueur({priorities:['vertical','strength','injury']}),'A');expect(jump.exercises.filter(e=>e.primer).length).toBe(2);
  const breath=plan(joueur({priorities:['endurance','injury','strength'],measurable:['fullmatch']}),'A');expect(breath.exercises[breath.exercises.length-1].pathwayRole).toBe('souffle');
  // Sans priorités : séance habituelle.
  const none=joueur();none.dossier.answers.priorities=[];const p=plan(none,'A');expect(p.goals).toBeUndefined();expect(p.exercises.length).toBeGreaterThan(5);
});

test('une vraie douleur garde la séance avec soin complet, une gêne garde le soin dans la séance courte',()=>{
  const s=joueur();s.symptoms=[{id:'k',region:'knee',side:'right',severity:4,redFlags:false,active:true,date:day(0),followups:[],protocol:'knee-patellar'}];
  expect(plan(s,'A').goals).toBeUndefined();
  s.symptoms[0].severity=1;const g=plan(s,'A');expect(g.goals).toBeTruthy();expect(g.exercises.some(e=>e.pathwayRole==='soin')).toBe(true);
});

test('planning de club : deux séances, jamais collées ni un jour de club, chacune revient en 14 jours au plus',()=>{
  const s=joueur(),seen={};
  for(let w=0;w<9;w++){
    const monday=SP.at(day(0),7*w),week=at(monday,()=>SP.weekSchedule(s,monday,monday)),force=week.days.flatMap(d=>d.items.filter(i=>i.type==='pathway').map(i=>({...i,club:d.club.practice})));
    expect(force).toHaveLength(2);force.forEach(f=>{
      expect(f.club).toBe(false);expect(f.legs).toBe('heavy');expect(f.label).toContain('Corps entier');
      if(seen[f.day])expect(PT.dayDiff(f.date,seen[f.day])).toBeLessThanOrEqual(14);seen[f.day]=f.date;
      s.sessions.push({id:`${f.date}`,date:f.date,source:'pathway',pathwayStep:2,pathwayDay:f.day,exercises:[],entries:{},minutes:45});
    });
  }
  expect(Object.keys(seen).sort()).toEqual(['A','B','C']);
});

test('durée : l’installation est mesurée sur les dernières séances du joueur',()=>{
  const s=joueur(),p=plan(s,'A'),raw=(PT.estimateSeconds(p.exercises,'classic')+60+p.warmupSeconds)/60;
  expect(FO.setup(PT,s)).toBe(1);
  s.sessions=[1,2].map(i=>({id:`${i}`,date:day(-i),source:'pathway',partial:false,exercises:p.exercises,entries:{},warmupSeconds:p.warmupSeconds,minutes:raw+4+1.4*p.exercises.length}));
  expect(FO.setup(PT,s)).toBeCloseTo(1.4,1);
});

test('avant le club : sauts le 1er et le 3e jour, départs le 2e, rien avec une douleur ou sans objectif de détente',()=>{
  const s=joueur({measurable:['dunk','firststep']}),dose=(st,i)=>at(day(i),()=>FO.clubDose(PT,st,day(i)));
  expect([1,2,3].map(i=>dose(s,i).kind)).toEqual(['jump','sprint','jump']);expect(dose(s,0)).toBeNull();expect(dose(s,1).total).toBeLessThanOrEqual(8);
  const w=at(day(1),()=>RW.warmupPlan(PT,JP,s,'practice',{date:day(1)}));expect(w.exercises.filter(e=>e.clubDose)).toHaveLength(1);expect(w.reasons.join()).toContain('Sauter plus haut'.toLowerCase());
  const off=joueur({priorities:['strength','injury','endurance'],measurable:[],mainGoal:'durable'});expect(dose(off,1)).toBeNull();
  s.symptoms=[{id:'k',region:'knee',side:'right',severity:4,redFlags:false,active:true,date:day(0),followups:[]}];expect(dose(s,1)).toBeNull();
});

test('une variante qui revient garde sa charge si le geste a été travaillé entre-temps',()=>{
  const s=joueur(),e=PT.catalog.find(x=>x.id==='db-shoulder'),press=PT.catalog.find(x=>x.id==='db-press');
  const done=(ex,i,kg)=>({id:`${ex.id}${i}`,date:day(i),source:'pathway',format:'classic',partial:false,nextDay:'same',effort:6,exercises:[{...ex,sets:1,targetMin:8,targetMax:8}],entries:{[ex.id]:[{done:true,reps:'8',weight:String(kg),result:'passed',rir:'',pain:false}]}});
  s.sessions=[done(e,0,15)];const now=day(30),ask=()=>at(now,()=>PT.loadAdvice({...e,targetMin:8,targetMax:8},s,{...s.checkIn,equipment:s.owned,guided:2,date:now},now));
  expect(ask().action).toBe('recheck');
  s.sessions.push(done(press,14,25),done(press,24,25));expect(ask().value).toBe(15);
});

test('sauts par paliers : jamais au-dessus de l’étape, plus haut après 4 séances propres, plus bas après une pause',()=>{
  const s=joueur(),jump=PT.catalog.find(e=>e.id==='vertical-jump');s.pathway.stepStartedAt=day(-40);
  const done=(i,x={})=>({id:`j${i}`,date:day(i),source:'pathway',nextDay:'same',exercises:[{...jump,primer:true}],entries:{'vertical-jump':[{done:true,pain:false}]},...x});
  const lvl=(list,d=day(0),step=2)=>FO.jumpLevel({...s,sessions:list,pathway:{...s.pathway,step}},d).level;
  const four=[-12,-9,-6,-3].map(i=>done(i));
  expect(lvl([])).toBe(1);expect(lvl(four)).toBe(2);expect(lvl([...four,...four,...four])).toBe(2);expect(lvl(four,day(0),3)).toBe(3);
  expect(lvl(four.map(x=>({...x,nextDay:'worse'})))).toBe(1);expect(lvl(four,day(30))).toBe(1);
  // Hauteur le jour A, avant ou côté le jour B ; tous les exercices des listes existent.
  const j=k=>FO.JUMPS[k].flat();Object.values(FO.JUMPS).flat(2).concat(Object.values(FO.LISTS).flatMap(l=>Array.isArray(l)?l:Object.values(l).flat())).forEach(id=>expect(PT.catalog.some(e=>e.id===id),id).toBe(true));
  expect(j('up')).toContain(plan(s,'A').exercises.find(e=>e.primer).id);expect(j('out')).toContain(plan(s,'B').exercises.find(e=>e.primer).id);
});

test('variété : les accompagnements tournent, les gros mouvements restent',()=>{
  const seen=new Set(),main=new Set();
  for(let block=0;block<6;block++){const s=joueur();s.owned.push('landmine','vest');s.pathway.completed=Array.from({length:block*8},(_,i)=>({step:2,week:1,day:'ABC'[i%3],sessionId:`${i}`,date:day(-1)}));
    const p=plan(s,'B');seen.add(p.exercises.filter(e=>e.pattern==='push').map(e=>e.id).join());main.add(p.exercises.find(e=>e.pattern==='hinge').id);}
  expect(seen.size).toBeGreaterThanOrEqual(5);expect(main.size).toBe(1);
});

test('semaines sans club : terrain et dehors en alternance, rien d’ajouté avec trois clubs',()=>{
  const CAR=require('../basket-cardio.js'),s=joueur();s.owned.push('outdoor');
  const kinds=[0,1,2,3].map(w=>CAR.weekKinds(1,SP.at(day(0),7*w),s)[0]);expect(new Set(kinds)).toEqual(new Set(['court','run']));
  expect(at(day(0),()=>CAR.plan(PT,JP,s,'run')).exercises[0].id).toBe('hill-sprint');
  s.sessions=[{id:'r',date:day(-7),source:'cardio',cardioKind:'run',exercises:[],entries:{}}];expect(at(day(0),()=>CAR.plan(PT,JP,s,'run')).exercises[0].id).toBe('stair');
  s.owned.push('sand');expect(new Set([0,1,2].map(w=>CAR.weekKinds(1,SP.at(day(0),7*w),s)[0])).has('sand')).toBe(true);
  const club=joueur();club.owned.push('outdoor');expect(at(day(0),()=>SP.weekSchedule(club,day(0),day(0))).days.flatMap(d=>d.items).filter(i=>i.type==='cardio')).toHaveLength(0);
  // Des navettes déjà déplacées à la main restent des navettes.
  const m=kinds.indexOf('run'),mon=SP.at(day(0),7*m);s.owned.pop();s.calendar.moves={[mon]:{K4:SP.at(mon,3)}};expect(CAR.weekKinds(1,mon,s)).toEqual(['court']);
});

test('écrans : la séance du jour montre les objectifs, et changer ses objectifs dans le profil change le dossier',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const s=joueur();s.player=JP.validatePlayer({position:'arriere',archetypes:['athlete'],goals:['strength','injury','vertical']});
  await open(page,s,{date:day(0),route:'pathway'});
  await expect(page.getByText(/Corps entier/).first()).toBeVisible();
  const r=await page.evaluate(()=>{const PTx=window.PersonalTraining,d=JSON.parse(localStorage.getItem('rh_personal_v1')),p=window.BasketPathway.sessionPlan(PTx,window.PlayerProfile,d,d.pathway,'A');return {goals:p.goals,n:p.exercises.length,min:p.estimatedMinutes};});
  expect(r.goals[0]).toBe('strength');expect(r.n).toBeLessThanOrEqual(7);expect(r.min).toBeLessThanOrEqual(47);
  // Même durée sur l'aperçu que celle calculée pour la séance.
  await page.goto('/#today');await page.getByRole('button',{name:/Préparer ma séance/}).first().click();await expect(page).toHaveURL(/#preview/);
  // La sauvegarde est écrite un instant après le clic.
  const read=f=>page.evaluate(f);let min;
  await expect.poll(async()=>min=await read(()=>JSON.parse(localStorage.getItem('rh_personal_v1')).draft?.estimatedMinutes)).toBeTruthy();
  await expect(page.getByText(`~${min} min`).first()).toBeVisible();
  // Profil joueur : « Être plus fort » retiré, le dossier garde les deux autres.
  await page.goto('/#player');await page.getByRole('button',{name:'Continuer'}).click();
  await page.getByRole('button',{name:'Être plus fort'}).click();
  for(let i=0;i<2;i++)await page.getByRole('button',{name:'Continuer'}).click();
  await page.getByRole('button',{name:'Voir ma journée'}).click();await expect(page).not.toHaveURL(/#player/);
  await expect.poll(()=>read(()=>JSON.parse(localStorage.getItem('rh_personal_v1')).dossier.answers.priorities)).toEqual(['injury','vertical']);expect(errors).toEqual([]);
});
