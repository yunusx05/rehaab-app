/* Rehaab : protocole hanche (lot 62). Pur, sans DOM.
   D'après la vidéo d'un kiné du sport (Training Thérapie, « Douleur de hanche : mon protocole exact »), faite pour une douleur
   DEVANT la hanche, dans le pli (pincement quand on plie). Trois séances et trois petites routines par semaine, 6 semaines au moins.
   Ici, il ne s'ajoute pas au programme : il entre dedans.
   - Séances de force : l'échauffement devient celui du protocole (8 min au plus) et ses paires remplacent le gainage et le travail
     de hanche secondaires, dans la même durée.
   - Les autres jours : une routine de 5 à 10 min, facultative, jamais comptée comme manquée.
   - Semaines 1-2 : cycle 1 ; à partir de la semaine 3 : cycle 2. Bilan à la fin (douleur, continuer ou arrêter).
   Ce n'est ni un diagnostic ni une promesse de guérison. Un signe d'alerte bloque l'activation. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HipProtocol = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const today = () => key(new Date());
  const diff = (a,b) => Math.round((Date.parse(`${a}T12:00:00Z`)-Date.parse(`${b}T12:00:00Z`))/86400000);
  const isDay = v => typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
  const uid = () => typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;

  const SOURCE = {label:'Training Thérapie (kiné du sport) · protocole hanche',url:'https://www.youtube.com/watch?v=PfhkNi2pAPo'};
  const WEEKS = 6, MAX_WEEKS = 24, WARMUP_MAX = 480;
  const WHERE = {
    front:{label:'Devant, dans le pli',hint:'Comme dans la vidéo : ça pince en squat ou assis, parfois un peu sur le côté',fit:true},
    side:{label:'Seulement sur le côté',hint:'Au niveau de l’os, jamais devant',fit:false},
    back:{label:'Dans la fesse ou derrière',hint:'Fesse, arrière de la hanche',fit:false},
    unknown:{label:'Je ne sais pas',hint:'La douleur bouge ou tu n’arrives pas à la situer',fit:false}
  };
  const SIDES = ['right','left','both'], CHECK_DAYS = 7, NO_GAIN_DAYS = 21;
  function fitText(where) {
    if(where==='front') return 'C’est la douleur visée par ce protocole : devant la hanche, parfois un peu sur le côté, surtout quand tu la plies.';
    if(where==='side') return 'Attention : ce protocole vise une douleur devant la hanche. La tienne est seulement sur le côté. Le renforcement peut t’aider, mais ce n’est pas fait pour ça. La séance « Hanche & genou · matin » vise mieux cette zone. Si ça dure plus de 2 à 3 semaines, fais-le voir à un kiné.';
    if(where==='back') return 'Attention : ce protocole vise une douleur devant la hanche. Une douleur dans la fesse ou derrière peut venir d’ailleurs, du dos par exemple. Le mieux est de voir un kiné avant de commencer, surtout si ça dure.';
    if(where==='unknown') return 'Ce protocole vise une douleur devant la hanche. Si tu ne sais pas où est la tienne, montre-la d’abord à un kiné : il te dira si ces exercices te conviennent.';
    return '';
  }

  // Test du squat sans poids, de 0 à 10 : le premier est le point de départ, puis un par semaine.
  const score = n => n!==null&&n!==''&&Number.isFinite(Number(n))&&Number(n)>=0&&Number(n)<=10;
  function cleanChecks(list) {
    const ok=(Array.isArray(list)?list:[]).filter(c=>c&&isDay(c.date)&&score(c.squat)).map(c=>({date:c.date,squat:Math.round(Number(c.squat))})).sort((a,b)=>a.date.localeCompare(b.date));
    return ok.length>30?[ok[0],...ok.slice(-29)]:ok;
  }
  function addCheck(state,squat,now=today()) {
    const v=validate(state.hipProtocol);if(!v||!score(squat)) return state;
    // Le même jour, la dernière réponse gagne (le point de départ aussi peut être corrigé le premier jour).
    return {...state,hipProtocol:{...v,checks:cleanChecks([...v.checks.filter(c=>c.date!==now),{date:now,squat}])}};
  }
  function validate(v) {
    if(!v||typeof v!=='object'||Array.isArray(v)||!isDay(v.startedAt)||!WHERE[v.where]) return null;
    const weeks=Number(v.weeks),reviews=(Array.isArray(v.reviews)?v.reviews:[]).filter(r=>r&&isDay(r.date)&&Number.isFinite(Number(r.pain))&&Number(r.pain)>=0&&Number(r.pain)<=10&&['continue','stop'].includes(r.choice)).slice(-8).map(r=>({date:r.date,pain:Number(r.pain),choice:r.choice}));
    return {active:v.active===true,startedAt:v.startedAt,where:v.where,side:SIDES.includes(v.side)?v.side:'right',checks:cleanChecks(v.checks),weeks:Number.isInteger(weeks)&&weeks>=WEEKS&&weeks<=MAX_WEEKS&&weeks%WEEKS===0?weeks:WEEKS,reviews,...(isDay(v.stoppedAt)&&v.active!==true?{stoppedAt:v.stoppedAt}:{})};
  }
  // flags : signes d'alerte cochés (mêmes que Quick Rehab). Un seul suffit à bloquer.
  function activate(state,{where,side='right',squat=null,flags=[],now=today()}={}) {
    if(!WHERE[where]) return {ok:false,why:'Dis d’abord où tu as mal.'};
    if((flags||[]).length) return {ok:false,medical:true,why:'Un de ces signes demande un avis médical avant tout exercice. Le protocole ne s’active pas.'};
    const hip=(state.symptoms||[]).filter(s=>s&&s.active!==false&&!s.resolvedAt&&s.region==='hip');
    if(hip.some(s=>s.redFlags||Number(s.severity)>=7)) return {ok:false,medical:true,why:'Ta douleur de hanche est forte (7/10 ou plus) ou inhabituelle : vois un professionnel de santé avant de commencer.'};
    if(score(squat)&&Number(squat)>=7) return {ok:false,medical:true,why:'7/10 ou plus au squat sans poids : vois un professionnel de santé avant de commencer.'};
    return {ok:true,state:{...state,hipProtocol:{active:true,startedAt:now,where,side:SIDES.includes(side)?side:'right',checks:cleanChecks([{date:now,squat}]),weeks:WEEKS,reviews:[]}}};
  }
  function stop(state,now=today()) {const v=validate(state.hipProtocol);return v?{...state,hipProtocol:{...v,active:false,stoppedAt:now}}:state;}
  // Bilan de fin : on note la douleur, puis on continue 6 semaines de plus ou on arrête.
  function review(state,{pain,choice,now=today()}) {
    const v=validate(state.hipProtocol);if(!v) return state;
    const reviews=[...v.reviews,{date:now,pain:Math.max(0,Math.min(10,Number(pain)||0)),choice}].slice(-8);
    if(choice==='stop') return {...state,hipProtocol:{...v,reviews,active:false,stoppedAt:now}};
    return {...state,hipProtocol:{...v,reviews,weeks:Math.min(MAX_WEEKS,Math.max(v.weeks,Math.floor(weekOf(v,now)/WEEKS)*WEEKS)+WEEKS)}};
  }
  const weekOf = (v,now=today()) => Math.max(1,Math.floor(diff(now,v.startedAt)/7)+1);

  // État du jour. light : douleur au-delà de 3/10 ou lendemain « pire » ces 2 derniers jours → version allégée, sans pincement.
  function status(state,now=today()) {
    const v=validate(state&&state.hipProtocol);
    if(!v||!v.active) return null;
    const week=weekOf(v,now),hip=(state.symptoms||[]).filter(s=>s&&s.active!==false&&!s.resolvedAt&&s.region==='hip');
    const worst=hip.reduce((n,s)=>Math.max(n,Number(s.severity)||0),0);
    const flare=(state.sessions||[]).some(s=>s&&s.nextDay==='worse'&&diff(now,s.date)>=0&&diff(now,s.date)<=2);
    // Squat de contrôle : 4/10 ou plus, ou 2 points de plus qu'au départ → allégé. Aucune baisse après 3 semaines → kiné.
    const base=v.checks[0]||null,last=v.checks[v.checks.length-1]||null,squatUp=!!last&&(last.squat>=4||last.squat-base.squat>=2);
    const checkDue=!last||diff(now,last.date)>=CHECK_DAYS,noGain=!!last&&base.squat>0&&diff(last.date,v.startedAt)>=NO_GAIN_DAYS&&last.squat>=base.squat;
    const light=worst>3||flare||squatUp,blocked=worst>=7||!!last&&last.squat>=7||(state.symptoms||[]).some(s=>s&&s.active!==false&&!s.resolvedAt&&s.redFlags);
    return {...v,week,cycle:week<=2?1:2,due:week>v.weeks,light,blocked,base,last,checkDue,noGain,trend:!last?'':v.checks.length<2?`Départ ${base.squat}/10`:`Départ ${base.squat}/10 → ${last.date===now?'aujourd’hui':'dernier test'} ${last.squat}/10`,
      why:blocked?'Douleur forte ou signe inhabituel : protocole en pause, demande un avis médical.':worst>3?`Hanche à ${worst}/10 : version allégée, sans les mouvements qui pincent.`:squatUp?`Squat à ${last.squat}/10 (départ ${base.squat}/10) : version allégée, sans les mouvements qui pincent.`:flare?'Lendemain plus douloureux : version allégée 48 h, sans les mouvements qui pincent.':''};
  }
  // La routine et l'échauffement soignent la hanche : une douleur de hanche ne les retire pas, les autres douleurs gardent leurs règles.
  function picker(PT,JP,state,check) {
    const hostCheck={...check,rehabRegion:'hip'},ctx=PT.context(state,hostCheck),all=PT.allExercises(state),others=PT.safety(state).active.filter(p=>p.region!=='hip');
    const noImpact=!!(state.restrictions&&state.restrictions.noImpact);
    const ok=e=>e&&!(noImpact&&e.impact)&&PT.allowed(e,state,hostCheck,ctx)&&(!JP||JP.tolerates(e,others));
    return {hostCheck,ctx,find:(ids,not)=>ids.map(id=>all.find(e=>e.id===id)).find(e=>ok(e)&&!not.includes(e.id))};
  }
  const seconds = list => list.reduce((n,e)=>n+(e.measure==='seconds'?e.seconds:(e.targetMax||e.max||10)*3)*(e.unilateral?2:1)+(e.rest||0),0);

  // Échauffement de la vidéo, dans son ordre : relâcher, mobiliser, contrôler, réveiller. [mouvements, secondes par côté].
  const WARMUP = [[['gun-glutes','foam-glutes'],30],[['gun-adductors','foam-adductors'],25],[['cobra'],30],[['hp-fadir'],20],[['hp-car-standing'],20],[['box-pigeon','pigeon'],30],[['hp-ir-iso'],30],[['hp-tension-ri'],20]];
  const WARMUP_SHORT = [[['cobra'],20],[['hp-car-standing'],20],[['hp-ir-iso'],20]];
  function warmup(PT,JP,state,{now=today(),check=null,jumps=false,external=false,short=false,max=WARMUP_MAX,exclude=[]}={}) {
    const st=status(state,now);if(!st||st.blocked) return [];
    const base={...(check||state.checkIn),equipment:state.owned,focus:'mobility',format:'classic',minutes:10,date:now,guided:2,warmup:true};
    const {ctx,find}=picker(PT,JP,state,base),out=[];
    const steps=(short?WARMUP_SHORT:WARMUP).map(([ids,s])=>[external&&ids[0]==='hp-tension-ri'?['hp-tension-re']:ids,s]).concat(jumps?[[['lb-pogo','pogo'],20]]:[]);
    steps.forEach(([ids,s])=>{
      const e=find(ids,[...exclude,...out.map(x=>x.id)]);
      if(!e||st.light&&e.pinch) return;
      out.push({...PT.makePrescription(e,'classic',10,ctx),sets:1,rest:5,measure:'seconds',seconds:s,role:'warmup',hip:true});
    });
    // Jamais plus long que prévu : on raccourcit chaque mouvement (15 s au moins), puis le massage sort en premier.
    while(seconds(out)>max&&out.some(e=>e.seconds>15)) out.forEach(e=>{if(e.seconds>15)e.seconds=Math.max(15,e.seconds-5);});
    while(seconds(out)>max&&out.length>3) out.shift();
    return out;
  }

  // Paires de renforcement. Doses des tableaux de la vidéo quand elles y sont ; sinon repère de l'app (voir la fiche du protocole).
  const M = (ids,dose,family) => ({ids,family,...dose});
  const PAIRS = {
    1:{core:{A:[M(['side-plank-full','side-plank'],{seconds:30},'side-plank'),M(['band-deadbug','deadbug'],{reps:10},'deadbug')],
             B:[M(['copenhagen'],{seconds:20},'copenhagen'),M(['hp-star-plank','side-plank'],{seconds:15},'star')]},
       hip:[[M(['db-hip-thrust','hip-thrust','single-bridge'],{reps:10},'hip-thrust'),M(['hp-bear-walk'],{reps:10},'bear')],
            [M(['kb-single-rdl','db-single-rdl','single-rdl'],{reps:10},'single-rdl'),M(['cossack-kb','cossack'],{reps:6},'cossack')],
            [M(['hp-hip-opening','cossack-iso'],{seconds:30},'opening'),M(['lateral-lunge'],{reps:8},'lateral-lunge')],
            [M(['airplane'],{reps:6},'single-rdl'),M(['side-lying-abduction'],{reps:12},'abduction')]]},
    2:{core:{A:[M(['hp-side-plank-abduction','side-plank-lift','side-plank'],{reps:8},'side-plank'),M(['band-deadbug','deadbug'],{reps:10},'deadbug')],
             B:[M(['copenhagen'],{seconds:20},'copenhagen'),M(['hp-star-plank','side-plank'],{seconds:15},'star')]},
       hip:[[M(['db-hip-thrust','hip-thrust','single-bridge'],{reps:8},'hip-thrust'),M(['hp-er-iso'],{seconds:20},'er-iso')],
            [M(['hp-rdl-press','db-single-rdl','single-rdl'],{reps:6},'single-rdl'),M(['cossack-kb','cossack'],{reps:6},'cossack')]]}
  };
  const FAMILY = [[/hip-thrust/,'hip-thrust'],[/single-rdl|airplane|srdl|sl-rdl|hp-rdl/,'single-rdl'],[/cossack/,'cossack'],[/copenhagen/,'copenhagen'],[/side-plank/,'side-plank'],[/deadbug/,'deadbug'],[/bear/,'bear'],[/lateral-lunge/,'lateral-lunge'],[/side-lying-abduction/,'abduction']];
  const familyOf = id => (FAMILY.find(([re])=>re.test(id))||[null,id])[1];
  const ROLES = {core:['gainage'],hip:['latéral','hanche','unilatéral','équilibre','appuis']};

  // Séance de force : remplace le gainage secondaire et un travail de hanche secondaire par les paires du jour.
  // usable : filtre de la séance (matériel, douleurs) ; prescribe(e) : prescription de la séance. Renvoie {exercises, names, replaced}.
  function integrate(PT,state,{day,exercises,usable,find,prescribe,now=today()}) {
    const st=status(state,now);
    if(!st||st.light||st.blocked) return {exercises:exercises.slice(),names:[],replaced:[]};
    const set=PAIRS[st.cycle],p=state.pathway,done=((p&&p.completed)||[]).filter(c=>c.day===day&&c.date>=st.startedAt).length;
    const plan=[['core',set.core[day==='B'?'B':'A']]];
    if(day!=='B') plan.push(['hip',set.hip[done%set.hip.length]]);
    let list=exercises.slice();const names=[],replaced=[];
    for(const [kind,pair] of plan){
      const at=list.findIndex(e=>!e.key&&!e.primer&&!e.weakSide&&!e.hip&&ROLES[kind].includes(e.pathwayRole));
      if(at<0) continue;
      const rest=list.filter((_,i)=>i!==at),present=new Set(rest.map(e=>familyOf(e.id)));
      const add=pair.map(m=>{
        if(present.has(familyOf(m.ids[0]))) return null;
        const e=m.ids.map(find).find(x=>usable(x)&&!rest.some(y=>y.id===x.id));if(!e) return null;
        present.add(familyOf(e.id));
        const x={...prescribe(e),sets:2,pathwayRole:kind==='core'?'gainage':'hanche',hip:true,key:true};
        if(e.measure==='seconds') x.seconds=m.seconds||Math.min(e.seconds,30);
        else {const n=m.reps||e.min;x.targetMin=n;x.targetMax=n;}
        return x;
      }).filter(Boolean);
      if(!add.length) continue;
      // Paire enchaînée : court repos entre les deux, une minute après.
      add.forEach((x,i)=>{x.rest=i<add.length-1?20:60;});
      replaced.push(list[at].name);names.push(...add.map(x=>x.name));
      list=[...list.slice(0,at),...add,...list.slice(at+1)];
    }
    return {exercises:list,names,replaced};
  }

  // Routines courtes des autres jours. Doses : routine 1 lue dans la vidéo ; routines 2 et 3 montrées sans dose, repères de l'app.
  const ROUTINES = [
    {title:'Extension et rotation interne',steps:[M(['cobra'],{seconds:45}),M(['box-pigeon','pigeon'],{seconds:60}),M(['hp-lateral-glide'],{reps:10}),M(['hp-9090-iso'],{seconds:30}),M(['hp-tension-ri'],{seconds:30})]},
    {title:'Arrière de hanche et rotation externe',steps:[M(['hp-capsule'],{seconds:45}),M(['hp-lumbar-flexext'],{reps:10}),M(['hp-car-lying'],{reps:5}),M(['pigeon','box-pigeon'],{seconds:45}),M(['hp-tension-re'],{seconds:30})]},
    {title:'Flexion et avant de hanche',steps:[M(['cobra'],{seconds:45}),M(['hp-hip-flexion'],{reps:10}),M(['hp-lateral-glide'],{reps:10}),M(['hp-fadir'],{reps:10}),M(['hip-flexor'],{seconds:30})]}
  ];
  const routinesDone = (state,now=today()) => {const st=status(state,now);return st?(state.sessions||[]).filter(s=>s&&s.hipRoutine&&s.date>=st.startedAt):[];};
  function nextRoutine(state,now=today()) {return routinesDone(state,now).length%ROUTINES.length;}
  function routinePlan(PT,JP,state,{now=today(),index=nextRoutine(state,now)}={}) {
    const st=status(state,now);
    if(!st) return {error:'Le protocole hanche n’est pas actif.'};
    if(st.blocked||PT.safety(state).blocked) return {error:'Douleur importante ou signe inhabituel : pas de routine. Demande un avis médical.'};
    const r=ROUTINES[index]||ROUTINES[0];
    const {hostCheck:check,ctx,find}=picker(PT,JP,state,{...state.checkIn,equipment:state.owned,focus:'mobility',format:'classic',minutes:10,date:now,guided:2});
    const exercises=[];
    r.steps.forEach(m=>{
      const e=find(m.ids,exercises.map(x=>x.id));if(!e||st.light&&e.pinch) return;
      const x={...PT.makePrescription(e,'classic',10,ctx),sets:1,rest:5,hip:true};
      if(m.seconds) Object.assign(x,{measure:'seconds',seconds:m.seconds});else {x.targetMin=m.reps;x.targetMax=m.reps;}
      exercises.push(x);
    });
    if(exercises.length<2) return {error:'Pas assez de mouvements compatibles avec tes douleurs actuelles.'};
    while(PT.estimateSeconds(exercises,'classic')>600&&exercises.some(e=>e.measure==='seconds'&&e.seconds>20)) exercises.forEach(e=>{if(e.measure==='seconds'&&e.seconds>20)e.seconds-=5;});
    const reasons=[`Protocole hanche, semaine ${st.week} : routine ${ROUTINES.indexOf(r)+1} sur 3, facultative. Elle ne remplace pas ta séance et ne compte jamais comme manquée.`,
      ...(st.why?[st.why]:[]),'Douleur tolérée : 3/10 au plus pendant, revenue à la normale le lendemain. Sinon, réduis l’amplitude ou arrête.',
      `D’après ${SOURCE.label}. Ça ne remplace pas l’avis d’un kiné.`];
    return {id:uid(),title:`Routine hanche ${ROUTINES.indexOf(r)+1}`,source:'recovery',hipRoutine:ROUTINES.indexOf(r)+1,focus:'mobility',format:'classic',exercises,check,reasons,warmupSeconds:0,
      estimatedMinutes:Math.max(5,Math.ceil(PT.estimateSeconds(exercises,'classic')/60)),status:'preview',entries:{},createdAt:new Date().toISOString()};
  }
  const STRENGTH = ['pathway','program-plan','reset'];

  return {SOURCE,addCheck,WEEKS,WARMUP_MAX,WHERE,PAIRS,ROUTINES,STRENGTH,fitText,validate,activate,stop,review,weekOf,status,warmup,integrate,routinesDone,nextRoutine,routinePlan,seconds,familyOf};
});
