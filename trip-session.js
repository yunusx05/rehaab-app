/* Rehaab : séances en déplacement (lot 70). Pur, sans DOM.
   Loin du matériel : la séance prévue garde son jour et son thème, en 15, 20 ou 30 min, au poids du corps ou avec les élastiques emportés.
   Sans charge, la difficulté vient d'ailleurs : une jambe à la fois, descentes lentes, positions tenues, pauses courtes, en circuit.
   Les dates et le matériel du déplacement sont dans season-plan.js (calendar.trips). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TripSession = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const lib = (name,file) => {const g=typeof globalThis!=='undefined'?globalThis:{};if(g[name]) return g[name];try{return typeof require==='function'?require(file):null;}catch(e){return null;}};
  const NAMES = {full:'Corps entier',legs:'Jambes',upper:'Haut du corps',court:'Appuis & sauts'};

  // ids : du plus dur au plus accessible, ils tournent d'une séance à l'autre. back : seulement si aucun des premiers n'est possible (douleur).
  // Une fiche qui demande un élastique n'est proposée que s'il est dans la valise.
  const LISTS = {
    quads:{ids:['atg-split-squat','ecc-split-squat','skater-ankle-rock','band-split-squat-out','cossack'],back:['split-squat','reverse-lunge','squat','wall-sit']},
    hinge:{ids:['single-rdl','foot-bridge-rdl','single-bridge'],back:['bridge']},
    hold:{ids:['iso-split','single-wall-sit','ffe-split-hold'],back:['wall-sit']},
    push:{ids:['band-pushup','tempo-pushup','diamond-pushup','pike-pushup'],back:['pushup','knee-pushup','wall-pushup']},
    push2:{ids:['band-ohp','pike-pushup','wide-pushup'],back:['pushup','knee-pushup']},
    pull:{ids:['band-row','band-pulldown'],back:[]},
    pull2:{ids:['facepull','band-pullapart'],back:['reverse-plank','er-iso']},
    calf:{ids:['single-calf','split-calf-iso','hatfield-ankle-iso'],back:['calf-hold']},
    brake:{ids:['drop-squat','lateral-drop-stick','drop-lunge'],back:['single-leg-reach']},
    core:{ids:['side-plank-full','plank-shoulder-tap','hollow-hold','pallof','side-plank-lift'],back:['plank','deadbug']}
  };
  // Ordre de la séance ; rank : ce qui sort en dernier quand le temps manque. hip : place d'un exercice du protocole hanche.
  const PARTS = {
    full:[['jump',74],['push',96],['quads',100],['pull',94],['hinge',90,'hip'],['hinge2',86,'hip'],['core',60]],
    legs:[['jump',78],['quads',100],['hinge',92,'hip'],['hinge2',86,'hip'],['hold',80],['calf',70],['core',60]],
    upper:[['push',100],['pull',98],['push2',90],['pull2',84],['core',80,'core'],['core2',74,'core']],
    court:[['jump',98],['brake',96],['quads',88],['hinge',90,'hip'],['hinge2',86,'hip'],['calf',66],['core',60]]
  };
  const REST = 15, ROUND_REST = 45, MIN_MOVES = 4;

  function partOf(state,item,date) {
    if(item.type==='muscu') return 'upper';
    const FO=lib('SessionFocus','./session-focus.js'),info=FO?FO.dayInfo(state,item.day,date):null;
    return info&&info.full?'full':{A:'legs',B:'upper',C:'court'}[item.day]||'full';
  }
  // Séances de force déjà faites en déplacement : elles font tourner les exercices.
  const done = state => (state.sessions||[]).filter(s=>s&&s.trip&&s.tripForce).length;

  // Séance de force du planning, refaite sans matériel. state : déjà vu depuis la valise (SeasonPlan.tripState).
  function force(PT,JP,state,item,trip,date) {
    const safety=PT.safety(state);
    if(safety.blocked) return {error:'Douleur importante ou signe inhabituel : pas de séance. Demande un avis médical avant de reprendre.'};
    const HP=lib('HipProtocol','./hip-protocol.js'),FO=lib('SessionFocus','./session-focus.js'),BP=lib('BasketPathway','./basket-pathway.js'),TL=lib('TrainingLoad','./training-load.js');
    // n : avance d'un cran à chaque séance faite, et d'un jour à l'autre de la semaine.
    const p=state.pathway,step=p?Number(p.step)||1:2,part=partOf(state,item,date),n=done(state)+({B:1,C:2}[item.day]||0),max=trip.minutes;
    const quiet=!!(state.calendar&&state.calendar.homeQuiet);
    const check={...state.checkIn,equipment:state.owned,home:true,focus:'muscle',format:'circuit',minutes:max,date,guided:step,
      constraints:[...new Set([...(state.checkIn&&state.checkIn.constraints||[]),...(quiet?['quiet']:[])])]};
    const ctx=PT.context(state,check,date),all=PT.allExercises(state),find=id=>all.find(e=>e.id===id);
    // Mêmes garde-fous que d'habitude : douleurs, match proche, trois clubs d'affilée, consigne du professionnel de santé.
    const noJump=step<2||SPmatch(state,date)||!!(TL&&TL.recovery&&TL.recovery(state,date).avoidImpact);
    const usable=e=>!!e&&!(e.impact&&noJump)&&PT.allowed(e,state,check,ctx)&&(!JP||JP.tolerates(e,safety.active));
    const st=HP?HP.status(state,date):null,hipOn=!!(st&&!st.blocked&&!st.light);
    const family=id=>HP?HP.familyOf(id):id,list=[],has=id=>list.some(x=>family(x.id)===family(id));
    const turn=(ids,k)=>ids.length?[...ids.slice(k%ids.length),...ids.slice(0,k%ids.length)]:ids;
    const choose=({ids,back},shift=0)=>turn(ids.map(find).filter(usable),n+shift).concat((back||[]).map(find).filter(usable)).find(e=>!has(e.id));
    const put=(e,rank,o={})=>{
      const x={...PT.makePrescription(e,'circuit',max,ctx),rest:REST,rank,pathwayRole:o.role||'force',...(o.hip?{hip:true}:{}),...(o.primer?{primer:true,sideNote:'À fond mais propre : réception silencieuse, genoux dans l’axe.'}:{})};
      if(e.measure==='seconds') x.seconds=o.seconds||Math.min(Number(e.seconds)||30,30);
      // Un nombre fixe : « Fait » note exactement l'objectif.
      else {const reps=o.reps||Math.min(Number(e.max)||10,15);x.targetMin=reps;x.targetMax=reps;}
      list.push(x);
    };
    // Protocole hanche : ses deux exercices du jour, comme dans la séance de force habituelle.
    const pairs=hipOn?HP.PAIRS[st.cycle]:null,hipMoves=pairs?[...pairs.hip[n%pairs.hip.length]]:[],coreMoves=pairs?[...(part==='upper'?pairs.core.B:pairs.core.A)]:[];
    const hipPick=from=>{while(from.length){const m=from.shift(),e=m.ids.map(find).find(x=>usable(x)&&!has(x.id));if(e) return {e,o:{hip:true,seconds:m.seconds,reps:m.reps}};}return null;};
    for(const [slot,rank,kind] of PARTS[part]){
      if(slot==='jump'){
        const ids=FO&&!noJump&&!quiet?FO.JUMPS[part==='court'&&n%2?'out':'up'][FO.jumpLevel(state,date).level-1]:[],e=ids.map(find).find(usable);
        if(e) put(e,rank,{role:'explosivité',primer:true,reps:4});
        continue;
      }
      const hip=kind==='hip'?hipPick(hipMoves):kind==='core'?hipPick(coreMoves):null;
      if(hip){put(hip.e,rank,{...hip.o,role:kind==='core'?'gainage':'hanche'});continue;}
      if(slot==='hinge2'||slot==='core2'&&part!=='upper') continue;
      const e=choose(LISTS[slot==='core2'?'core':slot],slot==='core2'?1:0);
      if(e) put(e,rank,{role:slot==='core'||slot==='core2'?'gainage':slot==='quads'?'unilatéral':slot==='calf'?'prévention':slot==='brake'?'freinage':'force'});
    }
    if(list.length<3) return {error:'Pas assez de mouvements compatibles avec tes douleurs actuelles, sans matériel.'};
    // Le protocole hanche fait déjà travailler une jambe à la fois : la fente peut laisser sa place au saut quand le temps manque.
    const legs=list.filter(e=>e.hip&&['squat','hinge'].includes(e.pattern)&&e.unilateral).length;
    if(part==='full'&&legs>=2) list.filter(e=>e.pathwayRole==='unilatéral').forEach(e=>{e.rank=72;});
    const jumps=list.some(e=>e.impact),warm=hipOn||st&&!st.blocked?HP.warmup(PT,JP,state,{now:date,check,external:part==='upper',short:max<=20,jumps}):[];
    const warmupSeconds=warm.length>=3?HP.seconds(warm):max<=20?120:180;
    const dose=(xs,rounds)=>xs.map((e,i)=>({...e,sets:rounds,rest:i===xs.length-1?ROUND_REST:REST}));
    const total=xs=>(warmupSeconds+PT.estimateSeconds(xs,'circuit')+60)/60;
    // Trois tours : c'est l'effort qui compte sans charge. Trop long : on enlève le secondaire, puis un tour. Les exercices du protocole hanche
    // et les mouvements principaux ne sortent qu'en dernier recours.
    let rounds=ctx.low?2:3,keep=list.slice();
    const over=()=>total(dose(keep,rounds))>max+.5,cut=ok=>{const out=keep.filter(ok).sort((a,b)=>a.rank-b.rank)[0];if(out) keep=keep.filter(e=>e!==out);return !!out;};
    while(over()&&keep.length>MIN_MOVES&&cut(e=>!e.hip&&e.rank<90));
    if(over()&&rounds>2) rounds=2;
    while(over()&&keep.length>3&&cut(()=>true));
    // Un tour de moins a pu libérer de la place : on remet ce qui tient, dans l'ordre d'importance.
    list.filter(e=>!keep.includes(e)).sort((a,b)=>b.rank-a.rank).forEach(e=>{const more=list.filter(x=>x===e||keep.includes(x));if(total(dose(more,rounds))<=max+.5)keep=more;});
    const exercises=dose(keep,rounds).map(({rank,...e})=>e),SP=lib('SeasonPlan','./season-plan.js'),gear=SP?SP.tripGearText(trip):'sans matériel';
    const source=item.type==='muscu'?'program-plan':item.type==='reset'?'reset':'pathway';
    const reasons=[`Déplacement : ${NAMES[part].toLowerCase()} en ${max} min, ${gear}. Elle coche ta séance de la semaine.`,
      'Sans charge, tout vient du geste : descends en 3 secondes, une jambe à la fois, pauses courtes. Arrête la série quand il te reste 2 répétitions.'];
    if(hipOn&&exercises.some(e=>e.hip)) reasons.push(`Protocole hanche, semaine ${st.week} : son échauffement${max<=20?' court':''} et ${exercises.filter(e=>e.hip).map(e=>e.name).join(', ')}.`);
    if(!trip.gear.includes('bands')&&['full','upper'].includes(part)) reasons.push('Sans élastique long, rien ne remplace un vrai tirage : le dos reprend à ton retour.');
    reasons.push('Elle entretient ta force, elle ne la construit pas : elle ne compte pas pour changer d’étape.');
    return {id:PT.uid(),title:`${NAMES[part]} · ${trip.gear.length?'élastique':'sans matériel'}`,source,trip:true,tripForce:true,mini:true,
      ...(source==='pathway'&&p&&BP?{pathwayId:p.id,pathwayStep:p.step,pathwayWeek:BP.weekOf(p),pathwayDay:item.day}:{}),
      focus:'muscle',format:'circuit',exercises,check,reasons,warmupSeconds,estimatedMinutes:Math.ceil(total(exercises)),status:'preview',entries:{},createdAt:new Date().toISOString()};
  }
  // Un match aujourd'hui ou demain : pas de saut.
  function SPmatch(state,date) {const SP=lib('SeasonPlan','./season-plan.js');return !!SP&&(SP.clubOf(state,date).match||SP.clubOf(state,SP.at(date,1)).match);}

  // Cardio, WOD, isométrie : leurs séances existent déjà en petit espace. Ici, on les fait seulement tenir dans la durée choisie.
  function trim(PT,plan,max,extra=0) {
    if(!plan||plan.error||plan.blockSeconds) return plan;
    const time=xs=>((plan.warmupSeconds||0)+PT.estimateSeconds(xs,plan.format))/60+extra+1;
    let xs=plan.exercises.map(e=>({...e}));
    while(time(xs)>max+1){
      if(xs.every(e=>e.sets>2)) xs.forEach(e=>{e.sets--;});
      else if(xs.length>3) xs.pop();
      else if(xs.some(e=>e.sets>2)) xs.filter(e=>e.sets>2).forEach(e=>{e.sets--;});
      else break;
    }
    return {...plan,exercises:xs,estimatedMinutes:Math.ceil(time(xs)-extra)};
  }
  const NOT_HERE = /club|pour les voisins|Charges moyennes|À la maison/i;

  // Séance du planning un jour de déplacement. null : rien à changer (échauffement avant le club, soin), la séance habituelle convient.
  function plan(PT,JP,full,item,{date}={}) {
    const SP=lib('SeasonPlan','./season-plan.js'),day=date||PT.dateKey(),trip=SP?SP.tripOn(full,day):null;
    if(!trip||!item) return null;
    const state=SP.tripState(full,day),CAR=lib('BasketCardio','./basket-cardio.js'),BC=lib('BasketCore','./basket-core.js'),RW=lib('RehabWarmup','./rehab-warmup.js'),HP=lib('HipProtocol','./hip-protocol.js');
    if(['pathway','reset','muscu'].includes(item.type)) return force(PT,JP,state,item,trip,day);
    const note=`Déplacement : environ ${trip.minutes} min, ${SP.tripGearText(trip)}.`;
    const ready=p=>!p||p.error?p:{...p,trip:true,title:p.title.replace('Cardio maison','Cardio sur place'),reasons:[note,...(p.reasons||[]).filter(r=>!NOT_HERE.test(r))]};
    if(item.type==='cardio'&&item.kind==='wod') return ready(trim(PT,CAR.wodPlan(PT,JP,state,{phase:item.phase,minutes:trip.minutes,now:day}),trip.minutes));
    if(item.type==='cardio') {
      // La routine hanche du jour suit le cardio : elle compte dans la durée.
      const hip=HP?HP.seconds(HP.routineIn(PT,JP,state,{now:day}))/60:0;
      return ready(trim(PT,CAR.plan(PT,JP,state,item.kind,{phase:item.phase,soft:item.soft,softWhy:item.softWhy,now:day}),trip.minutes,hip));
    }
    if(item.type==='iso') return ready(trim(PT,BC.isoSession(PT,JP,state,{date:day}),trip.minutes));
    if(item.type==='flush') return ready(RW.flushPlan(PT,JP,state,{date:day}));
    return null;
  }

  return {NAMES,LISTS,PARTS,partOf,force,plan};
});
