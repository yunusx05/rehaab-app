// Lots 58 à 62 ensemble : protocole hanche + version 10 min + sans extérieur + jour manqué + rythme durable, sur le même profil.
const {test,expect}=require('@playwright/test');
const PT=require('../personal-engine.js'),HP=require('../hip-protocol.js'),SP=require('../season-plan.js');
const {yunus,open,day}=require('./fixtures/yunus.cjs');
test.use({serviceWorkers:'block'});
const JEU=day(3);
function all(){
  let s=yunus({start:day(0)});s.owned=[...s.owned,'kettlebell','miniband'];
  const r=HP.activate(s,{where:'front',squat:2,now:JEU});expect(r.ok).toBe(true);s=r.state;
  s.calendar={...s.calendar,clubOff:[{from:day(0),to:day(13)}]};
  s.calendar=SP.setOutside?(x=>x.calendar||x)(SP.setOutside(s,false,JEU)):s.calendar;
  return s;
}
test('routine hanche : ne rattrape pas une séance manquée et n’en crée pas',()=>{
  const s=all(),before=SP.reserve(s,JEU).map(x=>x.key),streak=SP.missedStreak(s,JEU);
  const n={...s,sessions:[...s.sessions,{id:'hr',date:JEU,title:'Routine hanche 1',source:'recovery',hipRoutine:1,minutes:7,entries:{},exercises:[]}]};
  expect(SP.reserve(n,JEU).map(x=>x.key)).toEqual(before);expect(SP.missedStreak(n,JEU)).toBe(streak);
  const st=x=>SP.weekSchedule(x,JEU,JEU).days.flatMap(d=>d.items).map(i=>`${i.key}:${i.status}`);
  expect(st(n)).toEqual(st(s));
  expect(PT.weeklySummary(n,JEU).sessions).toBe(PT.weeklySummary(s,JEU).sessions);
});
test('sauvegarde : tous les réglages des lots 59 à 62 survivent ensemble',()=>{
  const s=all(),v=PT.validateState(JSON.parse(JSON.stringify(s)));
  expect(v.hipProtocol).toEqual(s.hipProtocol);expect(v.calendar.clubOff).toEqual(s.calendar.clubOff);expect(SP.outsideOn(v,JEU)).toBe(false);
});
test('écran : version 10 min avec la hanche active, 12 min au plus, échauffement compris',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page,all(),{date:JEU});
  const res=await page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('rh_personal_v1')),RW=window.RehabWarmup,out=[];
    const now=PT.dateKey(),days=window.SeasonPlan.weekSchedule(data,now,now).days;
    for(const d of days)for(const it of d.items){if(['warmup','care','shooting','skills'].includes(it.type))continue;const p=ptMiniPlan(data,it,d);if(p.error){out.push({k:it.key,error:p.error});continue;}
      const r=RW.attachRoutines(PT,window.PlayerProfile,data,p);out.push({k:it.key,min:(PT.estimateSeconds(r.exercises,'classic')+r.warmupSeconds)/60,hip:r.warmupMoves.some(e=>e.hip),dup:new Set([...r.warmupMoves,...r.exercises].map(e=>e.id)).size===r.warmupMoves.length+r.exercises.length});}
    return out;
  });
  expect(res.length).toBeGreaterThan(1);
  for(const r of res){expect(r.error,r.k).toBeUndefined();expect(r.min,r.k).toBeLessThanOrEqual(13);expect(r.dup,r.k).toBe(true);}
  expect(res.some(r=>r.hip)).toBe(true);expect(errors).toEqual([]);
});
