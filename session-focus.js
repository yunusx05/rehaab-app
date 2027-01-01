/* Rehaab : séances ciblées (lot 66). Pur, sans DOM.
   Les objectifs du joueur (priorités classées, objectif principal, « ce que tu veux pouvoir faire ») décident de ce que contient
   une séance de force du parcours, étapes 2 à 4. Moins d'exercices, plus de séries sur les principaux, dans la durée réelle.
   - Semaine à 2 séances de force ou moins (club) : corps entier à chaque séance. À 3 et plus : jambes, haut du corps, appuis.
   - Sans priorités déclarées, brief() renvoie null et le parcours garde ses séances habituelles. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SessionFocus = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const lib = (name,file) => {const g=typeof globalThis!=='undefined'?globalThis:{};if(g[name]) return g[name];try{return typeof require==='function'?require(file):null;}catch(e){return null;}};
  const GOALS = {strength:'Être plus fort',injury:'Ne plus me blesser',vertical:'Sauter plus haut',speed:'Être plus rapide',endurance:'Tenir tout le match'};
  const TAG = {strength:'Force',injury:'Prévention',vertical:'Détente',speed:'Vitesse',endurance:'Souffle'};
  const WISH = {dunk:'vertical',rim:'vertical',firststep:'speed',painfree:'injury',fullmatch:'endurance'};
  const MAIN = {athletic:{strength:.5,vertical:.5,speed:.5},durable:{injury:2},weight:{endurance:3.1},comeback:{speed:1.5,endurance:1},club:{endurance:2,speed:1.5},level:{speed:1.5,vertical:1}};
  const TARGET_MINUTES = 45;

  // Priorités classées : 3, 2 et 1 points. Souhaits : 1,5 point chacun. Objectif principal : un accent. À égalité, l'ordre choisi par le joueur gagne.
  function brief(state) {
    const a=state&&state.dossier&&state.dossier.answers||{},step=state&&state.pathway&&Number(state.pathway.step);
    const ranked=(Array.isArray(a.priorities)&&a.priorities.length?a.priorities:[]).filter(g=>GOALS[g]);
    if(!ranked.length||!(step>=2&&step<=4)) return null;
    const score=Object.fromEntries(Object.keys(GOALS).map(g=>[g,0]));
    ranked.slice(0,3).forEach((g,i)=>{score[g]+=3-i;});
    (Array.isArray(a.measurable)?a.measurable:[]).forEach(w=>{if(WISH[w])score[WISH[w]]+=1.5;});
    Object.entries(MAIN[a.mainGoal]||{}).forEach(([g,v])=>{score[g]+=v;});
    const place=g=>ranked.includes(g)?ranked.indexOf(g):9;
    const order=Object.keys(GOALS).filter(g=>score[g]>0).sort((x,y)=>score[y]-score[x]||place(x)-place(y));
    return {score,order,ranked,top:g=>order.indexOf(g)>=0&&order.indexOf(g)<2,lead:order[0]};
  }

  // Deux séances de force ou moins cette semaine-là : corps entier.
  function fullBody(state,date) {const SP=lib('SeasonPlan','./season-plan.js');return !!SP&&!!SP.forceCount&&SP.forceCount(state,date)<=2;}
  const SPLIT = {A:'Jambes & rebond',B:'Haut du corps',C:'Appuis & puissance'};
  const FULL = {A:'Corps entier · squat',B:'Corps entier · soulevé de terre',C:'Corps entier · mixte'};
  // Nom et charge des jambes d'une séance, pour le planning. null : séance habituelle.
  function dayInfo(state,key,date) {
    if(!brief(state)||!SPLIT[key]) return null;
    const full=fullBody(state,date);
    return {full,name:(full?FULL:SPLIT)[key],legs:full||key!=='B'?'heavy':'light'};
  }

  // Un nombre fixe de répétitions : « Fait » note exactement l'objectif, et la charge peut monter.
  const REPS = {2:{main:[8,8,6,6],upper:[8,8,6,8],side:[8,8,8,8],prev:[10,10,12,10]},3:{main:[5,5,4,4],upper:[6,6,5,5],side:[6,6,5,6],prev:[10,12,12,10]},4:{main:[4,4,3,3],upper:[6,6,5,6],side:[6,6,5,6],prev:[10,12,12,10]}};
  const LISTS = {
    squat:['bb-squat','front-squat','db-squat','goblet','squat'],
    hinge:['trapbar-deadlift','deadlift','bb-rdl','rdl','kb-deadlift','single-rdl'],
    push:['bb-press','db-press','incline','floor-press'],
    pushUp:['db-shoulder','landmine-press','kb-press','arnold-press','kneel-hip-press','push-press','band-ohp'],
    pull:['bb-row','chest-supported-row','db-row','band-row'],
    pullUp:['pullup','chinup','pulldown','db-row','band-pulldown','kb-row','plank-db-row','bb-row-underhand'],
    single:['db-bulgarian','db-step-up','landmine-reverse-lunge','db-lunge','vest-split-squat','cossack-kb','split-squat'],
    knee:['db-step-up','lateral-step-down','legextension','patrick-step-up','vest-step-up','landmine-lateral-lunge','step-up','reverse-lunge'],
    ham:['legcurl','slider-ham-curl','kb-single-rdl','b-stance-rdl','sl-hip-thrust','ham-iso-bridge','single-bridge'],
    calf:['db-calf','vest-calf','seated-calf','bent-knee-calf','band-eversion','single-calf','calf'],
    shoulder:['facepull','rear-delt-fly','band-er','band-pullapart'],
    power:['kb-swing','mb-scoop','db-hip-thrust','bb-hip-thrust','hip-thrust'],
    drive:['db-single-rdl','kb-single-rdl','step-up','single-rdl'],
    breath:['bike-interval','bike','rower-interval','march'],
    brake:{2:['drop-squat','snap-down','lateral-drop-stick'],3:['decel-stick','drop-lunge','lateral-decel','stop-go-single-leg','drop-squat'],4:['shuttle-5105','cut-45-stick','sprint-backpedal','decel-stick','drop-squat']},
    sprint:{2:['accel-10','falling-start','half-kneel-start','home-sprint','wall-drill'],3:['split-start','reaction-start','drop-step-start','accel-10','home-sprint'],4:['sprint-20','hip-open-start','shuffle-sprint','split-start','accel-10','home-sprint']}
  };
  // Lot 67 : quatre paliers de sauts, tous tirés du catalogue existant. A : vers le haut. B : vers l'avant et sur le côté.
  // 1 : deux pieds, réception tenue. 2 : plus haut, plus loin. 3 : élan et une jambe. 4 : rebonds enchaînés.
  const JUMPS = {
    up:[['box-jump-step','vertical-jump','snap-down'],['approach-jump-1','pause-squat-jump','db-jump','vertical-jump'],['approach-jump','penultimate-step','step-up-hop','vertical-jump'],['drop-jump','single-leg-vertical','rim-touches','approach-jump','vertical-jump']],
    out:[['broad-jump','lateral-hop','landing'],['lateral-bound-stick','resisted-broad-jump','broad-jump'],['single-hop-stick','star-hop-stick','power-skip','lateral-drop-stick'],['lateral-bounds','bounding','broad-jump-series','single-hop-stick']]
  };
  // Avant le club, sur le parquet : le 1er jour l'élan vers le cercle, le 3e jour vers l'avant et sur le côté.
  const CLUB_JUMPS = {up:{2:['approach-jump-1','vertical-jump'],3:['approach-jump','penultimate-step','approach-jump-1'],4:['approach-jump','single-leg-vertical','rim-touches']},
    out:{2:['broad-jump','lateral-bound-stick'],3:['lateral-bound-stick','single-hop-stick','power-skip'],4:['single-hop-stick','power-skip','lateral-bounds']}};
  // Palier du jour : l'étape donne le départ et le plafond ; 4 séances de sauts propres (sans douleur, lendemain calme) font monter d'un palier.
  // Trois semaines sans sauter : on redescend d'un palier.
  const dayGap = (a,b) => Math.round((Date.parse(`${a}T12:00:00Z`)-Date.parse(`${b}T12:00:00Z`))/86400000);
  function jumpLevel(state,date) {
    const step=Number(state.pathway&&state.pathway.step)||2,from=state.pathway&&state.pathway.stepStartedAt||'';
    const rows=(s,e)=>((s.entries||{})[e.id]||[]).filter(r=>r&&r.done);
    const list=(state.sessions||[]).filter(s=>s&&s.source==='pathway'&&s.date>=from&&(s.exercises||[]).some(e=>e.primer&&e.pattern==='jump'&&rows(s,e).length)).sort((a,b)=>b.date.localeCompare(a.date));
    const clean=list.filter(s=>s.nextDay!=='worse'&&!s.exercises.some(e=>rows(s,e).some(r=>r.pain))).length;
    let level=Math.min(step,step-1+Math.floor(clean/4));
    if(list.length&&dayGap(date,list[0].date)>21) level=Math.max(1,level-1);
    return {level,clean};
  }
  const WHY = {single:'strength',ham:'injury',knee:'injury',calf:'injury',shoulder:'injury',power:'vertical',drive:'speed',breath:'endurance'};
  // L'exercice d'accompagnement qui sert un objectif, selon le gros mouvement du jour.
  const helper = (goal,main) => ({strength:'single',injury:main==='hinge'?'knee':'ham',vertical:'power',speed:'drive',endurance:'breath'})[goal];

  /* Créneaux d'une séance. kind : liste d'exercices ; sets/min : séries voulues et plancher ; rank : ce qui sort en dernier quand le temps manque ;
     goal : l'objectif servi ; vary : la variante change par bloc d'environ 4 semaines. Les gros mouvements restent,
     et aussi le développé et le tirage principaux quand la force est dans les deux premiers objectifs : c'est là que la charge monte. */
  // Lot 68, plus : semaine complète. L'isométrie et le gainage ont leur propre séance : la place gagnée ici va au travail sur une jambe
  // (gardé quoi qu'il arrive) et aux mollets, faits pendant les repos du développé.
  function slots(b,{day,full,step,week=1,jump={level:step-1,clean:0},plus=false}) {
    const i=week<=4?week-1:week%4===0?3:2,light=i===3,r=REPS[step],strong=b.top('strength'),S=n=>Math.max(2,light?n-1:n),out=[];
    const add=(kind,role,sets,reps,o={})=>out.push({kind,ids:Array.isArray(LISTS[kind])?LISTS[kind]:LISTS[kind][step],role,sets:S(sets),min:2,reps:reps[i],rank:50,...o});
    // Explosif d'abord, frais. Détente et vitesse se partagent les séances selon leur poids ; les deux si l'une d'elles est l'objectif numéro 1.
    const v=b.score.vertical,s=b.score.speed,mostly=v>=s?'jump':'sprint',other=mostly==='jump'?'sprint':'jump';
    const first=day==='C'&&(b.score[other==='jump'?'vertical':'speed']>0||!v&&!s)?other:mostly;
    const boom=kind=>{const goal=kind==='jump'?'vertical':'speed',big=b.top(goal);
      // Sauts : une série au début, deux dès que les premières séances sont passées sans douleur.
      const two=kind==='jump'?(big||jump.clean>=2)&&!light:big&&!light;
      out.push({kind,ids:kind==='jump'?JUMPS[day==='B'?'out':'up'][Math.min(4,Math.max(1,jump.level))-1]:LISTS[kind][step],role:'explosivité',explosive:true,goal,sets:two?2:1,min:1,reps:kind==='jump'?(two?[4,4,5,4]:[6,6,6,5])[i]:(big?[3,3,4,3]:[4,4,5,3])[i],rank:b.lead===goal?90:75,vary:true,optional:true,
        // Lot 68 : semaine complète : les sauts du lundi ne sortent plus jamais faute de temps. 3 séries de 4 dès que les premières passent bien.
        ...(plus&&!light&&kind==='jump'?{sets:jump.clean>=2?3:2,min:2,reps:4,rest:50}:{}),...(plus?{keep:true}:{})});};
    boom(first);if(['vertical','speed'].includes(b.lead)) boom(first==='jump'?'sprint':'jump');
    const MAINSETS=strong?4:3,mainO={rank:100,min:3,goal:'strength',rest:90,main:true},up={rank:80,rest:60,goal:'strength',vary:true},base={...up,vary:!strong};
    // Le deuxième objectif change l'accompagnement du jour B, le premier celui du jour A.
    const h1=helper(b.order[0],'squat'),h2=helper(b.order[1]||b.order[0],full?'hinge':'squat');
    const keep=plus?{rank:78,keep:true}:{},acc=(kind,o={})=>{if(kind==='breath') out.push({kind,ids:LISTS.breath,role:'souffle',goal:'endurance',sets:1,min:1,seconds:[360,420,480,360][i],rank:62,last:true});
      else add(kind,kind==='single'||kind==='knee'?'unilatéral':kind==='ham'?'prévention':'puissance',3,kind==='ham'?r.prev:kind==='power'?[10,10,12,10]:r.side,{goal:WHY[kind],rank:62,vary:true,...(['single','knee'].includes(kind)?keep:{}),...o});};
    const calves=()=>out.push({kind:'calf',ids:LISTS.calf,role:'prévention',goal:'injury',sets:S(3),min:2,reps:r.prev[i],rest:45,rank:66,vary:true,optional:true,pair:'repos'});
    const care=(kind,o={})=>{if(b.score.injury>0||kind==='align') out.push({kind,ids:LISTS[kind]||[],role:kind==='align'?'kiné':'prévention',goal:'injury',sets:S(b.lead==='injury'?3:2),min:2,reps:r.prev[i],rest:45,rank:b.top('injury')?64:35,vary:true,optional:true,...o});};
    const core=()=>out.push({kind:'core',ids:[],role:'gainage',goal:null,sets:S(3),min:2,rest:35,rank:plus?30:b.top('injury')?63:55,optional:true});
    if(full&&plus) {
      if(day==='A'){add('squat','force',MAINSETS,r.main,mainO);add('push','force',3,r.upper,{...base,pair:'repos'});calves();add('pull','force',3,r.upper,{...base,pair:'dos'});acc('single',{pair:'dos'});}
      if(day==='B'){add('hinge','force',MAINSETS,r.main,mainO);add('pushUp','force',3,r.upper,{...up,pair:'repos'});calves();add('pullUp','force',3,r.upper,{...up,pair:'dos'});acc('knee',{pair:'dos'});}
      if(day==='C'){add('squat','force',3,r.main,mainO);add('hinge','force',3,r.main,mainO);add('push','force',3,r.upper,{...base,pair:'repos'});calves();add('pull','force',3,r.upper,base);care('ham',{rank:62});}
    } else if(full) {
      if(day==='A'){add('squat','force',MAINSETS,r.main,mainO);add('push','force',3,r.upper,base);add('pull','force',3,r.upper,base);acc(h1);care('align');}
      if(day==='B'){add('hinge','force',MAINSETS,r.main,mainO);add('pullUp','force',3,r.upper,up);add('pushUp','force',3,r.upper,up);acc(h2);care('calf');}
      if(day==='C'){add('squat','force',3,r.main,mainO);add('hinge','force',3,r.main,mainO);add('push','force',3,r.upper,{...base,shift:1});add('pull','force',3,r.upper,{...base,shift:1});if(h1==='breath')acc(h1);else care('ham');}
    } else {
      if(day==='A'){add('squat','force',MAINSETS,r.main,mainO);add('hinge','force',3,r.main,mainO);acc(h1==='ham'?'single':h1);care(h1==='ham'?'ham':'align');}
      if(day==='B'){add('push','force',MAINSETS,r.upper,{...mainO,rest:75});add('pull','force',MAINSETS,r.upper,{...mainO,rest:75});add('pushUp','force',3,r.upper,up);add('pullUp','force',3,r.upper,up);care('shoulder');}
      if(day==='C'){add('single','unilatéral',3,r.side,{rank:85,goal:'strength',vary:true});add('brake','freinage',3,[4,4,5,3],{rank:66,goal:'injury',vary:true,optional:true});acc(h2==='breath'?'breath':'power',{rank:75});care(b.order[0]==='injury'||b.order[1]==='injury'?'ham':'align');}
    }
    core();
    return out;
  }
  // Semaine complète (décrassage, isométrie, WOD) active à cette date ?
  function plusOn(state,date) {const SP=lib('SeasonPlan','./season-plan.js');return !!(SP&&SP.extraOn&&SP.extraOn(state,date,'iso'));}
  // Variantes compatibles, dans un ordre qui avance d'un cran par bloc. Lot 67 : toute la liste y passe (6 au plus), au lieu des 3 premières.
  function rotate(list,block,shift=0) {const n=Math.min(6,list.length);if(n<2) return list;const k=(block+shift)%n;return [...list.slice(k,n),...list.slice(0,k),...list.slice(n)];}

  // Temps réel : ce que l'app compte (séries et repos) + le retour au calme + l'installation de chaque exercice (charger, bouger, noter),
  // mesurée sur les 3 dernières séances du joueur. Sans mesure : une minute par exercice.
  const COOLDOWN = 4;
  const raw = (PT,exercises,warm) => (PT.estimateSeconds(exercises,'classic')+60+(warm||0))/60;
  function setup(PT,state) {
    const list=((state&&state.sessions)||[]).filter(s=>s&&s.source==='pathway'&&!s.partial&&!s.mini&&Number(s.minutes)>=20&&Number(s.minutes)<=150&&(s.exercises||[]).length>=4)
      .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3).map(s=>(s.minutes-COOLDOWN-raw(PT,s.exercises,Number(s.warmupSeconds)||0))/s.exercises.length);
    if(list.length<2) return 1;
    return Math.max(.5,Math.min(1.5,list.reduce((n,x)=>n+x,0)/list.length));
  }
  const minutes = (PT,state,exercises,warm) => Math.round(raw(PT,exercises,warm)+COOLDOWN+setup(PT,state)*exercises.length);

  // On enlève d'abord des séries au moins important, puis un exercice, jamais un gros mouvement. Cinq exercices au minimum.
  function fit(PT,state,exercises,warm,max) {
    const list=exercises.slice(),dropped=[],over=()=>minutes(PT,state,list,warm)>max+2;
    const low=ok=>list.filter(ok).sort((a,b)=>a.rank-b.rank)[0];
    while(over()){
      const cut=low(e=>e.sets>e.minSets&&e.rank<80);if(cut){cut.sets--;continue;}
      const out=list.length>5?low(e=>e.rank<80&&!e.keep):null;if(out){list.splice(list.indexOf(out),1);dropped.push(out);continue;}
      const last=low(e=>e.sets>Math.max(2,e.minSets));if(last){last.sets--;continue;}
      break;
    }
    return {exercises:list,dropped};
  }

  function reason(b,{full}) {
    const how={strength:'gros mouvements lourds, 3 ou 4 séries',injury:'genou, arrière de cuisse, mollets et hanche',vertical:'sauts en début de séance, frais',speed:'départs courts en début de séance',endurance:'souffle en fin de séance'};
    return `Séance construite sur tes objectifs : ${b.order.slice(0,3).map((g,i)=>`${i+1}. ${GOALS[g].toLowerCase()} (${how[g]})`).join(' ; ')}.${full?' Semaine à deux séances : tout le corps à chaque fois.':''}`;
  }

  // Avant le club : une petite dose de sauts (1er et 3e entraînement de la semaine) ou de départs (2e), après l'échauffement.
  // Elle monte avec le nombre de fois où elle a été faite, jamais avec le calendrier. null : rien ce jour-là.
  function clubDose(PT,state,date) {
    const b=brief(state);if(!b||!(b.score.vertical>0||b.score.speed>0)) return null;
    const SP=lib('SeasonPlan','./season-plan.js'),TL=lib('TrainingLoad','./training-load.js'),BW=lib('BodyWeight','./body-weight.js');
    if(!SP||!SP.clubOf) return null;
    const monday=SP.mondayOf(date),days=Array.from({length:7},(_,i)=>SP.at(monday,i)).filter(d=>SP.clubOf(state,d).practice),n=days.indexOf(date);
    if(n<0||SP.clubOf(state,SP.at(date,1)).match||SP.clubOf(state,SP.at(date,-1)).match) return null;
    if(PT.safety(state).active.length||TL&&TL.recovery&&TL.recovery(state,date).avoidImpact) return null;
    const jumpDay=b.score.vertical>0&&(n%2===0||!b.score.speed),jumpBefore=n>0&&days[n-1]===SP.at(date,-1);
    if(!jumpDay&&!(b.score.speed>0)||jumpDay&&n%2===1&&jumpBefore) return null;
    const kind=jumpDay?'jump':'sprint',done=(state.sessions||[]).filter(s=>s&&s.source==='warmup'&&(s.exercises||[]).some(e=>e.clubDose===kind&&((s.entries||{})[e.id]||[]).some(r=>r.done&&!r.pain))).length;
    const lvl=done>=8?2:done>=4?1:0,heavy=!!(BW&&BW.cautious&&BW.cautious(state));
    const step=state.pathway.step,pool=jumpDay?CLUB_JUMPS[n===0?'up':'out'][step]:LISTS.sprint[step],turn=Math.floor(done/6)%pool.length,reps=jumpDay?[2,3,heavy?3:4][lvl]:[2,2,3][lvl];
    return {kind,ids:[...pool.slice(turn),...pool.slice(0,turn)],sets:2,reps,rest:45,total:2*reps,level:lvl+1,goal:jumpDay?'vertical':'speed'};
  }

  return {plusOn,GOALS,TAG,LISTS,JUMPS,jumpLevel,TARGET_MINUTES,brief,fullBody,dayInfo,slots,rotate,setup,raw,minutes,fit,reason,clubDose};
});
