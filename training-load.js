/* Rehaab : charge commune de la semaine. Le club, le parcours « Retour au jeu », le programme muscu et les soins
   comptent dans un seul calendrier, pour qu'un programme ne surcharge jamais l'autre.
   Règles simples, présentées comme des conventions d'entraînement courantes (pas des normes sourcées). Pur, sans DOM. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TrainingLoad = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const at = (date, shift=0) => {const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+shift);return key(d);};
  const weekday = date => (new Date(`${date}T12:00:00`).getDay()+6)%7; // lundi = 0
  const diff = (a,b) => Math.round((Date.parse(`${a}T12:00:00Z`)-Date.parse(`${b}T12:00:00Z`))/86400000);

  // Mouvement qui charge lourdement les jambes ou les tendons : c'est le terrain du parcours, pas du programme muscu.
  const legHeavy = e => !!e && (['squat','hinge','jump'].includes(e.pattern) || !!e.impact || e.kind==='plyo');

  // Club : calendrier déclaré dans « Mon jeu » + événements saisis dans l'app (prioritaires, ils sont datés).
  function club(state, date) {
    const p=state.basketProfile||{}, wd=weekday(date);
    const events=(state.events||[]).filter(e=>e.date===date&&['match','club'].includes(e.type));
    const match=events.some(e=>e.type==='match')||p.matchDay===wd;
    // Lot 57 : entraînement annulé (un jour ou une période, calendar.clubOff). Un entraînement ajouté à la main ce jour-là reste.
    const off=((state.calendar&&Array.isArray(state.calendar.clubOff))?state.calendar.clubOff:[]).some(r=>r&&r.from<=date&&date<=r.to);
    // Lot 70 : entraînement manqué pour cause de déplacement (calendar.trips). Même règle que SeasonPlan.clubOf.
    const away=((state.calendar&&Array.isArray(state.calendar.trips))?state.calendar.trips:[]).some(t=>t&&t.from<=date&&date<=t.to&&t.club!==true);
    const practice=!match&&(events.some(e=>e.type==='club')||!off&&!away&&(p.practiceDays||[]).includes(wd));
    return {match,practice,any:match||practice};
  }

  // Une séance de l'app a-t-elle chargé les jambes ? Séries réellement validées sur des mouvements de jambes.
  function legsWorked(session) {
    if(!session) return false;
    if(session.source==='external') return ['match','club'].includes(session.eventType);
    const done=(session.exercises||[]).filter(e=>legHeavy(e)&&e.pathwayRole!=='soin'&&((session.entries||{})[e.id]||[]).some(r=>r.done));
    return done.length>=2;
  }

  function day(state, date) {
    const now=date||key(new Date());
    const sessions=(state.sessions||[]).filter(s=>diff(now,s.date)>=0&&diff(now,s.date)<=6);
    const todays=sessions.filter(s=>s.date===now);
    const yesterday=club(state,at(now,-1)),today=club(state,now),tomorrow=club(state,at(now,1));
    const legsRecent=(state.sessions||[]).some(s=>diff(now,s.date)>=1&&diff(now,s.date)<=1&&legsWorked(s))||yesterday.match;
    const appWeek=sessions.filter(s=>['pathway','program-plan','generated','program'].includes(s.source)).length;
    const clubWeek=Array.from({length:7},(_,i)=>club(state,at(now,-i))).filter(c=>c.any).length;
    // Lot 61 : en rythme durable, l'objectif de force est celui de la semaine (niveau + club), pas le réglage manuel.
    const g=typeof globalThis!=='undefined'?globalThis:{},SP=g.SeasonPlan||(()=>{try{return typeof require==='function'?require('./season-plan.js'):null;}catch(e){return null;}})();
    const target=(SP&&SP.rhythmForce?SP.rhythmForce(state,now):null)||Math.max(1,Number(state.profile&&state.profile.weeklyTarget)||3);
    const pathwayToday=todays.some(s=>s.source==='pathway'), muscuToday=todays.some(s=>s.source==='program-plan');
    const program=state.program&&state.program.status==='active'?state.program:null;
    const pathway=state.pathway&&state.pathway.status!=='archived'?state.pathway:null;
    // Skills basket : programme à part, compté séparément (ses séances ne sont pas des séances physiques).
    const sk=state.skills&&state.skills.program&&state.skills.program.status==='active'?state.skills.program:null;
    const skillsWeek=sessions.filter(s=>s.source==='skills').length,skillsToday=todays.some(s=>s.source==='skills');
    const skillsDue=!!sk&&!skillsToday&&skillsWeek<sk.perWeek;
    const notes=[];
    let primary='pathway', protectLegs=false, maxMinutes=null;

    if(today.match){primary='rest';protectLegs=true;notes.push('Match aujourd’hui : pas de séance, seulement l’échauffement avant le match.');}
    else if(yesterday.match){primary=skillsDue?'skills':'recovery';protectLegs=true;notes.push(skillsDue?'Lendemain de match : séance skills légère (tir, dribble sur place), pas de travail physique.':'Lendemain de match : récupération, mobilité et soins.');}
    else if(appWeek>=target){primary=skillsDue&&!today.practice?'skills':'recovery';notes.push(`${appWeek} séances physiques ces 7 derniers jours pour un objectif de ${target} : ${primary==='skills'?'place aux skills, sans charge physique':'on récupère'}.`);}
    else {
      if(tomorrow.match){protectLegs=true;notes.push('Match demain : pas de jambes lourdes ni de sauts aujourd’hui.');}
      if(legsRecent){protectLegs=true;notes.push('Jambes déjà chargées dans les dernières 24 h.');}
      if(today.practice){protectLegs=true;notes.push('Entraînement au club aujourd’hui : la séance de l’app reste courte et sans jambes lourdes.');maxMinutes=30;}
      // Le parcours porte les jambes : il passe en premier quand elles sont fraîches. Sinon, la muscu du haut du corps prend la place.
      if(pathwayToday&&program&&!muscuToday){primary='muscu';protectLegs=true;maxMinutes=30;notes.push('Parcours déjà fait aujourd’hui : complément muscu court, haut du corps et gainage.');}
      else if(pathwayToday||muscuToday){primary='recovery';notes.push('Séance déjà faite aujourd’hui.');}
      else if(protectLegs&&program) primary='muscu';
      else if(pathway) primary='pathway';
      else if(program) primary='muscu';
      else if(skillsDue&&!today.practice) primary='skills';
      else primary='session';
    }
    if(clubWeek>=3&&appWeek+clubWeek>=target+3) notes.push(`Semaine chargée : ${clubWeek} jours de club et ${appWeek} séances dans l’app.`);
    // Séance skills du jour : aucune le jour d'un match ou d'un entraînement au club (le basket y est déjà) ;
    // légère quand les jambes doivent rester fraîches ; sinon complète. « blocks » : seulement les blocs ajoutés aux autres séances.
    const skills=!sk?'none':today.match||today.practice?'none':!skillsDue?'blocks':protectLegs||yesterday.match?'light':'full';
    return {date:now,primary,protectLegs,maxMinutes,notes,skills,skillsWeek,club:{yesterday,today,tomorrow},appWeek,clubWeek,target,pathwayToday,muscuToday};
  }

  // Programme muscu : retire ce qui charge les jambes quand elles doivent rester fraîches.
  function filterMuscu(exercises, plan) {
    if(!plan||!plan.protectLegs) return {exercises,removed:[]};
    const removed=exercises.filter(e=>e.pathwayRole!=='soin'&&legHeavy(e));
    return {exercises:exercises.filter(e=>!removed.includes(e)),removed};
  }

  // Les 7 prochains jours, pour l'écran : club, séances faites, conseil du jour.
  function week(state, date) {
    const now=date||key(new Date());
    return Array.from({length:7},(_,i)=>{const d=at(now,i);const c=club(state,d);return {date:d,weekday:weekday(d),...c,done:(state.sessions||[]).filter(s=>s.date===d).map(s=>s.source)};});
  }

  // Lot 51 : le club tel qu'il s'est vraiment passé. Le lendemain, une question en un geste (léger, normal, intense) ;
  // sans réponse, rien ne change (le club compte comme « normal », comme avant).
  const FEELS=['light','normal','hard'];
  const FEEL_LABEL={light:'léger',normal:'normal',hard:'intense'};
  const isDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
  function clubLog(state){return Array.isArray(state&&state.clubLog)?state.clubLog.filter(x=>x&&isDay(x.date)&&FEELS.includes(x.feel)):[];}
  function clubFeel(state,date){const e=clubLog(state).filter(x=>x.date===date).pop();return e?e.feel:null;}
  // Réponse enregistrée (une seule par jour, la dernière gagne), journal limité à 120 jours.
  function setClubFeel(state,date,feel){
    const rest=clubLog(state).filter(x=>x.date!==date);
    return FEELS.includes(feel)?[...rest,{date,feel}].sort((a,b)=>a.date.localeCompare(b.date)).slice(-120):rest;
  }
  // Jours de club (ou de match) d'affilée juste avant cette date : vendredi après mardi-mercredi-jeudi = 3.
  function clubStreak(state,date){let n=0;while(n<7&&club(state,at(date,-(n+1))).any)n++;return n;}

  // Lot 55 : consignes de ton professionnel de santé (saisies dans « Mes douleurs »). Actives jusqu'à la date donnée, sinon sans fin.
  // Elles passent avant tout le reste et ne se négocient pas : ce qu'elles interdisent est retiré, même si la séance devient courte.
  function restrictions(state,date){
    const r=state&&state.restrictions,now=date||key(new Date());
    if(!r||typeof r!=='object'||!(r.noImpact||r.noHeavyLegs)) return null;
    if(r.until&&isDay(r.until)&&diff(r.until,now)<0) return null;
    const what=[r.noImpact&&'pas de sauts ni de sprints',r.noHeavyLegs&&'pas de charge lourde sur les jambes'].filter(Boolean).join(', ');
    const until=r.until&&isDay(r.until)?` (jusqu’au ${Number(r.until.slice(8))}/${r.until.slice(5,7)})`:'';
    return {noImpact:!!r.noImpact,noHeavyLegs:!!r.noHeavyLegs,until:r.until||null,note:typeof r.note==='string'?r.note:'',why:`Consigne de ton professionnel de santé : ${what}${until}.`};
  }
  // Ajustement du jour selon le club réel. Il ne fait qu'alléger, jamais ajouter : pas de rattrapage, pas de charge en plus.
  // ask : la date du club d'hier quand on ne sait pas encore comment il s'est passé.
  function recovery(state,date){
    const now=date||key(new Date()),y=at(now,-1),yc=club(state,y),feel=yc.any?clubFeel(state,y):null,streak=clubStreak(state,now);
    const reasons=[];let level='normal',avoidImpact=false,setsFactor=1,restFactor=1;
    const med=restrictions(state,now);
    if(med){avoidImpact=avoidImpact||med.noImpact;reasons.push(med.why);}
    // Lot 63 : « Une gêne a augmenté » après une séance : 48 h avec un tiers de séries en moins, sans saut, et sans les flexions profondes sur une jambe.
    const flare=(state.sessions||[]).some(s=>s&&s.nextDay==='worse'&&diff(now,s.date)>=0&&diff(now,s.date)<=2);
    if(flare){level='reduced';avoidImpact=true;setsFactor=.67;restFactor=1.1;reasons.push('Une gêne a augmenté après ta dernière séance : version allégée, sans saut, pendant 48 h.');}
    const what=yc.match?'Match':'Club';
    if(yc.any&&feel==='hard'){level='reduced';avoidImpact=true;setsFactor=Math.min(setsFactor,.7);restFactor=1.2;reasons.push(`${what} intense hier : séance allégée (30 % de séries en moins, sans sauts).`);}
    if(streak>=3&&feel!=='light'){avoidImpact=true;if(level==='normal')reasons.push(`${streak} jours de club d’affilée : pas de sauts ni de sprints aujourd’hui.`);}
    if(yc.any&&feel==='light'&&!reasons.length)reasons.push(`${what} léger hier : séance prévue, sans changement.`);
    return {date:now,level,avoidImpact,setsFactor,restFactor,reasons,flare,streak,yesterday:yc,feel,ask:yc.any&&!feel?y:null,medical:med,avoidHeavyLegs:!!(med&&med.noHeavyLegs)};
  }

  // Applique l'ajustement à une séance prête (parcours, programme). Le soin et les exercices épinglés ne bougent pas.
  // Si retirer les sauts vidait la séance (moins de 2 exercices), on garde les exercices et on baisse seulement le volume.
  // estimate(exercises, format) : durée en secondes (personal-engine), pour réécrire la durée annoncée.
  function lighten(plan,rec,estimate){
    if(!plan||plan.error||!Array.isArray(plan.exercises)||!rec||plan.dayAdjust||(!rec.avoidImpact&&!rec.avoidHeavyLegs&&rec.setsFactor>=1)) return plan;
    const impact=e=>!!e.impact||e.kind==='plyo'||e.pattern==='jump';
    const heavy=e=>['squat','hinge','jump','lunge'].includes(e.pattern)&&(!!e.weighted||e.pattern==='jump');
    const med=rec.medical;
    // Une consigne médicale retire toujours ce qu'elle interdit, épinglé ou non (le soin reste) ; le club n'allège que si la séance garde 2 exercices.
    const banned=e=>e.pathwayRole!=='soin'&&med&&(med.noImpact&&impact(e)||med.noHeavyLegs&&(heavy(e)||legHeavy(e)&&!!e.weighted));
    const fixed=e=>e.pathwayRole==='soin'||e.pinned;
    let removed=rec.avoidImpact?plan.exercises.filter(e=>!fixed(e)&&impact(e)):[];
    if(plan.exercises.filter(e=>!fixed(e)&&!removed.includes(e)).length<2) removed=[];
    // Gêne récente : le travail de jambes en plus (une jambe, point faible, jambe faible) saute, les mouvements principaux restent.
    if(rec.flare){
      const extra=plan.exercises.filter(e=>!fixed(e)&&!removed.includes(e)&&['squat','lunge'].includes(e.pattern)&&['unilatéral','point faible','jambe faible'].includes(e.pathwayRole));
      if(plan.exercises.filter(e=>!fixed(e)&&!removed.includes(e)&&!extra.includes(e)).length>=2) removed=[...removed,...extra];
    }
    removed=[...new Set([...removed,...plan.exercises.filter(banned)])];
    if(med&&!plan.exercises.some(e=>!removed.includes(e))) return {error:'Avec la consigne de ton professionnel de santé, cette séance n’a plus d’exercice adapté : fais le soin de ta zone ou une mobilité douce (Extra).'};
    if(!removed.length&&rec.setsFactor>=1) return plan;
    const exercises=plan.exercises.filter(e=>!removed.includes(e)).map(e=>fixed(e)?e:{...e,sets:Math.max(1,Math.round((Number(e.sets)||1)*rec.setsFactor)),rest:Math.round((Number(e.rest)||60)*(rec.restFactor||1))});
    let estimatedMinutes=plan.estimatedMinutes;
    if(typeof estimate==='function'&&plan.estimatedMinutes){const before=estimate(plan.exercises,plan.format||'classic'),after=estimate(exercises,plan.format||'classic');if(before>0)estimatedMinutes=Math.max(10,Math.round(plan.estimatedMinutes*after/before));}
    const notes=[...(removed.length?[`Retiré aujourd’hui : ${removed.map(e=>e.name).join(', ')}.`]:[]),...(rec.setsFactor<1?['Séries réduites, repos un peu plus long.']:[])];
    return {...plan,exercises,estimatedMinutes,reasons:[...rec.reasons,...notes,...(plan.reasons||[])],dayAdjust:{why:rec.reasons[0]||'Séance allégée.',notes,removed:removed.map(e=>e.name),setsFactor:rec.setsFactor}};
  }

  // Une phrase pour l'accueil : pourquoi cette séance, aujourd'hui. item : la séance prévue (type, legs) ou rien (repos).
  function explain(state,date,item){
    const now=date||key(new Date()),rec=recovery(state,now),t=club(state,now),n=club(state,at(now,1));
    if(rec.medical&&item&&item.type!=='warmup') return rec.medical.why;
    if(rec.reasons.length&&rec.level==='reduced') return rec.reasons.find(r=>!rec.medical||r!==rec.medical.why)||rec.reasons[0];
    if(item&&item.type==='cardio'&&(item.soft||rec.avoidImpact)&&rec.streak>=3) return `${rec.streak} jours de club d’affilée : cardio sans impact, pour relancer sans choc.`;
    if(rec.reasons.length&&item&&item.type!=='warmup') return rec.reasons[0];
    if(t.match) return 'Match aujourd’hui : seulement l’échauffement avant le match.';
    if(item&&item.type==='flush') return 'Club ce soir : on fait circuler et on dérouille la hanche. Facile, sans fatigue.';
    if(item&&item.type==='iso') return t.any?'Club ce soir : des positions tenues, sans impact. Tu renforces genoux, mollets et tronc sans te vider.':'Des positions tenues, sans impact : genoux, mollets et tronc.';
    if(item&&item.kind==='wod') return 'Ta séance pour te vider : tout le corps, sans pause. La technique passe avant le chrono.';
    if(item&&item.type==='warmup') return `Club ce soir : ${item.minutes||12} min d’échauffement avant, pour arriver prêt et protéger genou et hanche.`;
    if(t.practice&&item) return 'Club ce soir : séance courte, sans jambes lourdes.';
    if(item&&item.legs==='heavy'&&n.any) return `${n.match?'Match':'Club'} demain : séance de jambes maintenant, garde 2 répétitions en réserve sur chaque série.`;
    if(item&&item.legs==='heavy') return 'Jambes fraîches aujourd’hui : c’est le bon jour pour la force du bas du corps.';
    if(item&&item.type==='cardio') return 'Ton cardio de la semaine : le souffle qui tient jusqu’au 4e quart-temps.';
    if(item&&['pathway','muscu','reset'].includes(item.type)) return 'Séance de force prévue : c’est elle qui protège genou et hanche sur les réceptions.';
    if(!item&&n.any) return `${n.match?'Match':'Club'} demain : repos aujourd’hui, tu arrives frais.`;
    return '';
  }

  return {legHeavy,club,legsWorked,day,filterMuscu,week,weekday,FEELS,FEEL_LABEL,clubLog,clubFeel,setClubFeel,clubStreak,restrictions,recovery,lighten,explain};
});
