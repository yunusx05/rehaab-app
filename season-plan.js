/* Rehaab : plan de saison et calendrier (lot 14). Pur, sans DOM.
   - build : phases du joueur (remise en route, 5 étapes du parcours, cycles de développement), position actuelle, prochains tests.
   - weekSchedule : place chaque séance sur un jour de la semaine, selon les disponibilités du dossier et les règles de charge.
   - reschedule / missed : déplacer une séance, ou la décaler après un jour manqué, en revalidant les règles.
   - review : bilan de la semaine écoulée (prévu / fait, douleurs, tests, poids, QI) et ajustements proposés.
   Les règles sont des conventions d'entraînement courantes, présentées comme telles (voir COACH-SOURCES.md). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SeasonPlan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DAYS = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
  const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const today = () => key(new Date());
  const at = (date, shift=0) => {const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+shift);return key(d);};
  const weekday = date => (new Date(`${date}T12:00:00`).getDay()+6)%7; // lundi = 0
  const diff = (a,b) => Math.round((Date.parse(`${a}T12:00:00Z`)-Date.parse(`${b}T12:00:00Z`))/86400000);
  const mondayOf = date => at(date,-weekday(date));
  const isDay = v => typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
  const lib = (name,file) => {const g=typeof globalThis!=='undefined'?globalThis:{};if(g[name])return g[name];try{return typeof require==='function'?require(file):null;}catch(e){return null;}};
  const BPL = () => lib('BasketPathway','./basket-pathway.js');
  const FOL = () => lib('SessionFocus','./session-focus.js');
  const PDL = () => lib('PlayerDossier','./player-dossier.js');
  const PTL = () => lib('PersonalTraining','./personal-engine.js');
  const SKL = () => lib('BasketSkills','./basket-skills.js');
  const SHL = () => lib('Shooting','./shooting.js');
  const CARL = () => lib('BasketCardio','./basket-cardio.js');

  // Développement : cycles de 4 semaines après le retour au jeu, la 4e allégée. En saison, l'entretien prend le relais.
  const CYCLES = [
    {id:'dev-vertical',name:'Développement · détente',focus:'vertical',goal:'Gagner des centimètres : force puis saut dans la même séance, sauts avec élan, appel sur un pied.'},
    {id:'dev-quick',name:'Développement · vivacité',focus:'firststep',goal:'Premier pas et freinage : départs au signal, coupes, chevilles réactives.'},
    {id:'dev-strength',name:'Développement · force',focus:'strength',goal:'Remonter la force de base qui nourrit tout le reste, sans oublier les tendons.'},
    {id:'dev-maintain',name:'Entretien en saison',focus:'maintain',goal:'Deux séances courtes par semaine pour garder ce qui a été construit pendant les matchs.'}
  ];

  function activePains(state) {
    return (state.symptoms||[]).filter(s=>s&&s.active!==false&&!s.resolvedAt&&Number(s.severity)>0).map(s=>({region:s.region,severity:Number(s.severity)}));
  }
  // Phase 0 « Remise en route » : avant toute charge, quand la pause est longue, qu'une douleur est active ou que le poids s'est éloigné du poids de jeu.
  function resetNeed(state) {
    const a=state.dossier&&state.dossier.answers||{}, PD=PDL();
    const months=Number(a.layoffMonths)||(state.player&&state.player.layoff==='long'?12:0);
    const gap=PD&&PD.gap?PD.gap(a):null, pains=activePains(state), reasons=[];
    if(months>=12) reasons.push(`${months} mois sans jouer : les muscles reviennent vite, les tendons plus lentement.`);
    const PT=PTL(),zone=r=>((PT&&PT.regions[r])||r).toLowerCase();
    if(pains.length) reasons.push(`Douleur active (${pains.map(p=>`${zone(p.region)} ${p.severity}/10`).join(', ')}) : on calme avant de charger.`);
    if(gap!==null&&gap>=5) reasons.push(`${gap} kg au-dessus de ton poids de jeu : les sauts attendent que les tendons et le poids suivent.`);
    if(!reasons.length) return {weeks:0,reasons};
    const weeks=Math.min(4,2+(months>=24?1:0)+(gap!==null&&gap>=8?1:0)+(pains.some(p=>p.severity>=4)?1:0));
    return {weeks,reasons};
  }

  function blank() {return {start:null,resetWeeks:null,resetDone:null,devStart:null,architect:null};}
  function validate(v) {
    if(!v||typeof v!=='object'||Array.isArray(v)) return null;
    const out=blank();
    if(isDay(v.start)) out.start=v.start;
    if(Number.isInteger(v.resetWeeks)&&v.resetWeeks>=0&&v.resetWeeks<=4) out.resetWeeks=v.resetWeeks;
    if(isDay(v.resetDone)) out.resetDone=v.resetDone;
    if(isDay(v.devStart)) out.devStart=v.devStart;
    out.architect=validateArchitect(v.architect);
    return out;
  }
  // Choix de l'IA architecte : identifiants seulement, revalidés à chaque séance par le moteur (la sécurité reste dans le code).
  function validateArchitect(a) {
    if(!a||typeof a!=='object'||Array.isArray(a)) return null;
    const text=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
    const choices={};
    Object.entries(a.choices&&typeof a.choices==='object'?a.choices:{}).slice(0,80).forEach(([k,id])=>{if(/^\d[A-Z]\d{1,2}$/.test(k)&&typeof id==='string'&&/^[a-z0-9-]{2,40}$/.test(id))choices[k]=id;});
    const list=(v,n,m)=>(Array.isArray(v)?v:[]).map(x=>text(x,m)).filter(Boolean).slice(0,n);
    const priorities=(Array.isArray(a.priorities)?a.priorities:[]).filter(p=>p&&typeof p==='object').slice(0,3).map(p=>({label:text(p.label,60),why:text(p.why,300)})).filter(p=>p.label);
    const accents=(Array.isArray(a.accents)?a.accents:[]).filter(p=>p&&typeof p==='object').slice(0,8).map(p=>({phase:text(p.phase,30),text:text(p.text,240)})).filter(p=>p.phase&&p.text);
    return {date:isDay(a.date)?a.date:null,message:text(a.message,1200),priorities,accents,rules:list(a.rules,5,200),choices};
  }
  // Type de journée choisi par l'utilisateur : auto (l'app décide), muscu, skills, les deux, ou repos.
  // week : semaine type (par jour, 0 = lundi) ; dates : réglage d'un seul jour, prioritaire sur la semaine type.
  // Lot 31 bis : « Shooting » = jour réservé à la séance de tir (placée à la main), comme un jour skills mais seulement le tir.
  const MODES = {auto:'Auto',muscu:'Muscu',skills:'Skills',shooting:'Shooting',both:'Muscu + skills',off:'Repos'};
  // Lot 45 : thèmes activables. Chaque thème s'allume, s'éteint ou se met en pause jusqu'à un dimanche ; le planning se refait sans lui.
  // Le soin n'est pas un thème : il reste au programme tant qu'une douleur est active.
  const THEMES = {
    muscu:{label:'Muscu',icon:'weight',what:'Ton parcours « Retour au jeu » et la muscu complémentaire.'},
    // Lot 46 : skills, tir, vivacité et circuit ne sont plus au planning (Extra) : seuls la force et le cardio restent des thèmes.
    cardio:{label:'Cardio',icon:'run',what:'Corde, course fractionnée, navettes, sable.'}
  };
  function blankThemes() {return {off:{},dismissed:[]};}
  function validateThemes(v) {
    if(!v||typeof v!=='object'||Array.isArray(v)) return blankThemes();
    const off={};
    Object.entries(v.off&&typeof v.off==='object'&&!Array.isArray(v.off)?v.off:{}).forEach(([id,o])=>{if(THEMES[id]&&o&&typeof o==='object')off[id]={until:isDay(o.until)?o.until:null};});
    const dismissed=(Array.isArray(v.dismissed)?v.dismissed:[]).filter(k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}:[a-z+-]{2,30}$/.test(k)).slice(-20);
    return {off,dismissed};
  }
  // Thème allumé pour la semaine de ce jour ? Une pause couvre toute semaine qui commence au plus tard à sa date de fin.
  function themeOn(state,id,date=today()) {
    const o=validateThemes(state&&state.themes).off[id];
    if(!o) return true;
    return !!(o.until&&diff(mondayOf(date),o.until)>0);
  }
  function themesOff(state,date=today()) {return Object.keys(THEMES).filter(id=>!themeOn(state,id,date)).map(id=>({id,label:THEMES[id].label,until:validateThemes(state&&state.themes).off[id].until}));}
  // weeks : 0 = éteint jusqu'à nouvel ordre ; 1, 2 ou 4 = pause jusqu'au dimanche de la semaine qui contient aujourd'hui + 7×N − 1 jours.
  function setTheme(state,id,on,{weeks=0,now=today()}={}) {
    const t=validateThemes(state&&state.themes),off={...t.off};
    if(!THEMES[id]) return t;
    if(on) delete off[id];
    else off[id]={until:weeks>0?at(mondayOf(at(now,7*weeks-1)),6):null};
    return {...t,off};
  }
  // Un type de journée qui n'a plus de sens quand un thème est éteint (ex. « Shooting » sans le tir).
  // Lot 46 : skills et tir se font dans Extra ; les jours « Skills », « Shooting » et « Muscu + skills » n'existent plus au planning
  // (réglages anciens gardés en mémoire, lus comme « Auto », ou « Muscu » pour « Muscu + skills »).
  function modeAllowed(state,mode,date) {
    return !['shooting','skills','both'].includes(mode);
  }
  function modesFor(state,date=today()) {return Object.fromEntries(Object.entries(MODES).filter(([m])=>modeAllowed(state,m,date)));}
  function blankCalendar() {return {moves:{},skips:{},forced:{},week:{},dates:{},excused:null,rain:[],courtNear:false};}
  function validateCalendar(v) {
    if(!v||typeof v!=='object'||Array.isArray(v)) return null;
    const moves={},skips={},forced={};
    Object.entries(v.moves&&typeof v.moves==='object'?v.moves:{}).slice(-12).forEach(([w,m])=>{if(!isDay(w)||!m||typeof m!=='object')return;const x={};Object.entries(m).slice(0,20).forEach(([k,d])=>{if(/^[A-Za-z0-9-]{1,20}$/.test(k)&&isDay(d))x[k]=d;});moves[w]=x;});
    Object.entries(v.skips&&typeof v.skips==='object'?v.skips:{}).slice(-12).forEach(([w,list])=>{if(isDay(w)&&Array.isArray(list))skips[w]=list.filter(k=>typeof k==='string'&&/^[A-Za-z0-9-]{1,20}$/.test(k)).slice(0,20);});
    // Déplacements forcés : choisis par l'utilisateur malgré une règle de charge (il a été prévenu).
    Object.entries(v.forced&&typeof v.forced==='object'?v.forced:{}).slice(-12).forEach(([w,list])=>{if(isDay(w)&&Array.isArray(list))forced[w]=list.filter(k=>typeof k==='string'&&/^[A-Za-z0-9-]{1,20}$/.test(k)).slice(0,20);});
    const week={},dates={};
    Object.entries(v.week&&typeof v.week==='object'?v.week:{}).forEach(([d,m])=>{if(/^[0-6]$/.test(d)&&MODES[m]&&m!=='auto')week[d]=m;});
    Object.entries(v.dates&&typeof v.dates==='object'?v.dates:{}).filter(([d,m])=>isDay(d)&&MODES[m]).sort((a,b)=>a[0].localeCompare(b[0])).slice(-60).forEach(([d,m])=>dates[d]=m);
    // Imprévu du jour (séance annulée ou reportée depuis l'accueil) : gardé pour pouvoir revenir en arrière.
    const e=v.excused;
    const excused=e&&typeof e==='object'&&isDay(e.date)&&['cancel','postpone'].includes(e.action)&&Array.isArray(e.keys)
      ?{date:e.date,action:e.action,keys:e.keys.filter(k=>typeof k==='string'&&/^[A-Za-z0-9-]{1,20}$/.test(k)).slice(0,10),prev:MODES[e.prev]?e.prev:null,why:typeof e.why==='string'?e.why.slice(0,400):''}:null;
    // Lot 31 : jours de pluie (notés depuis « Un imprévu ») : ce qui se fait dehors passe en intérieur ou glisse.
    const rain=(Array.isArray(v.rain)?v.rain:[]).filter(isDay).sort().slice(-30);
    // Lot 39 : terrain près de chez soi ? Sans réponse : loin (une séance = un seul lieu).
    // Lot 42 : dernier échange de deux journées (« faire aujourd'hui la séance de demain »), gardé pour pouvoir l'annuler.
    const sw=v.swapped,keyOk=k=>typeof k==='string'&&/^[A-Za-z0-9-]{1,20}$/.test(k);
    const swapped=sw&&typeof sw==='object'&&isDay(sw.a)&&isDay(sw.b)&&Array.isArray(sw.keys)
      ?{a:sw.a,b:sw.b,keys:sw.keys.filter(keyOk).slice(0,20),prevA:MODES[sw.prevA]?sw.prevA:null,prevB:MODES[sw.prevB]?sw.prevB:null,
        before:{moves:Object.fromEntries(Object.entries(sw.before&&sw.before.moves&&typeof sw.before.moves==='object'?sw.before.moves:{}).filter(([k,d])=>keyOk(k)&&isDay(d)).slice(0,20)),
          forced:(sw.before&&Array.isArray(sw.before.forced)?sw.before.forced:[]).filter(keyOk).slice(0,20)}}:null;
    // Lot 57 : entraînements de club annulés, par périodes (un seul jour = from égal à to). Gardées après coup : l'historique reste juste.
    const clubOff=mergeRanges(v.clubOff);
    // Lot 60 : exercices en extérieur coupés (outside:false), réglage d'un seul jour (placeDays), séances maison sans bruit (homeQuiet).
    const placeDays=Object.fromEntries(Object.entries(v.placeDays&&typeof v.placeDays==='object'&&!Array.isArray(v.placeDays)?v.placeDays:{}).filter(([d,p])=>isDay(d)&&['in','out'].includes(p)).sort((a,b)=>a[0].localeCompare(b[0])).slice(-30));
    // Lot 59 : réserve. kept = séances reportées sans jour libre ; dropped = séances laissées tomber (« lundi:clé ») ; reserveHidden = carte rangée pour ce jour.
    const kept=(Array.isArray(v.kept)?v.kept:[]).filter(k=>k&&isDay(k.monday)&&isDay(k.date)&&keyOk(k.key)).map(k=>({monday:k.monday,key:k.key,date:k.date,...(k.cannot===true?{cannot:true}:{})})).slice(-20);
    const dropped=(Array.isArray(v.dropped)?v.dropped:[]).filter(k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}:[A-Za-z0-9-]{1,20}$/.test(k)).slice(-40);
        // Lot 61 : rythme durable (journal des niveaux, par lundi) et date du dernier « Non merci ».
    const rhythm=rhythmLog(v.rhythm);
    // Lot 68 : semaine complète. from = le lundi où elle commence ; chaque séance courte se coupe à part. extraNo = « Plus tard » sur l'accueil.
    const x=v.extra,extra=x&&typeof x==='object'&&isDay(x.from)?{from:mondayOf(x.from),flush:x.flush!==false,iso:x.iso!==false,wod:x.wod!==false}:null;
    // Lot 70 : déplacements (dates, élastiques emportés, minutes par séance, club gardé ou non).
    const trips=cleanTrips(v.trips);
    return {moves,skips,forced,week,dates,excused,rain,courtNear:v.courtNear===true,...(swapped?{swapped}:{}),...(clubOff.length?{clubOff}:{}),
      ...(v.outside===false?{outside:false}:{}),...(Object.keys(placeDays).length?{placeDays}:{}),...(v.homeQuiet===true?{homeQuiet:true}:{}),
      ...(kept.length?{kept}:{}),...(dropped.length?{dropped}:{}),...(isDay(v.reserveHidden)?{reserveHidden:v.reserveHidden}:{}),...(isDay(v.hipLater)?{hipLater:v.hipLater}:{}),
      ...(rhythm.length?{rhythm}:{}),...(isDay(v.rhythmNo)?{rhythmNo:v.rhythmNo}:{}),
      ...(extra?{extra}:{}),...(isDay(v.extraNo)?{extraNo:v.extraNo}:{}),
      ...(trips.length?{trips}:{})};
  }
  // ——— Lot 68 : semaine complète ———
  // En plus des séances de force : décrassage le 1er jour de club (13 min), isométrie et gainage le 2e (17 min, routine hanche comprise), un WOD corps entier par semaine.
  // Les deux courtes sont des bonus : jamais « manquées », jamais reportées. Le WOD compte comme une vraie séance.
  const SMALL={flush:{key:'D1',label:'Décrassage',minutes:13},iso:{key:'I1',label:'Isométrie & gainage',minutes:17}};
  // L'isométrie s'allonge d'une minute par cran (voir BasketCore.isoSession).
  function isoStep(state) {const BC=lib('BasketCore','./basket-core.js');return BC&&BC.isoLevel?BC.isoLevel(state):0;}
  function extraOn(state,date=today(),kind=null) {
    const x=state&&state.calendar&&state.calendar.extra;
    return !!(x&&isDay(x.from)&&diff(mondayOf(date),x.from)>=0&&(!kind||x[kind]!==false));
  }
  // Commence un lundi : la semaine en cours n'est jamais refaite à moitié. Couper une séance courte vaut tout de suite.
  function setExtra(state,patch,now=today()) {
    const {extraNo,...cal}=validateCalendar(state.calendar)||blankCalendar();
    if(patch===null) {const {extra,...rest}=cal;return rest;}
    return {...cal,extra:{from:rhythmFrom(now),flush:true,iso:true,wod:true,...(cal.extra||{}),...patch}};
  }
  // ——— Lot 70 : déplacement ———
  // Quelques jours loin du matériel. Rien n'est ajouté ni déplacé : les séances prévues gardent leur jour, en plus court, au poids du corps
  // ou avec les élastiques emportés. Le contenu est construit par trip-session.js.
  const TRIP_MINUTES=[15,20,30],TRIP_GEAR=['bands','miniband'],TRIP_MAX=60;
  function cleanTrips(list) {
    const out=[];
    (Array.isArray(list)?list:[]).filter(t=>t&&isDay(t.from)&&isDay(t.to)&&t.from<=t.to).map(t=>({from:t.from,to:t.to,minutes:TRIP_MINUTES.includes(t.minutes)?t.minutes:20,gear:TRIP_GEAR.filter(g=>Array.isArray(t.gear)&&t.gear.includes(g)),...(t.club===true?{club:true}:{})}))
      .sort((a,b)=>a.from.localeCompare(b.from)).forEach(t=>{const last=out[out.length-1];if(!last||t.from>last.to)out.push(t);});
    return out.slice(-20);
  }
  function tripOn(state,date=today()) {const c=state&&state.calendar;return c&&Array.isArray(c.trips)&&cleanTrips(c.trips).find(t=>t.from<=date&&date<=t.to)||null;}
  // En cours, sinon le prochain.
  function tripNext(state,now=today()) {const c=state&&state.calendar;return c&&Array.isArray(c.trips)&&cleanTrips(c.trips).find(t=>t.to>=now)||null;}
  // L'état vu depuis le lieu du déplacement : seulement ce qui est dans la valise. Hors déplacement : l'état tel quel.
  function tripState(state,date=today()) {
    const t=tripOn(state,date);if(!t) return state;
    const owned=['bodyweight',...t.gear];
    return {...state,owned,checkIn:{...state.checkIn,equipment:owned}};
  }
  // Les jours passés d'un déplacement restent notés : l'historique garde son sens.
  const tripsBefore=(cal,now)=>(cal.trips||[]).filter(t=>t.from<now).map(t=>({...t,to:t.to<now?t.to:at(now,-1)}));
  function setTrip(state,{from,to,minutes=20,gear=[],club=false}={},now=today()) {
    if(!isDay(from)||!isDay(to)) return {ok:false,why:'Choisis une date de départ et une date de retour.'};
    if(diff(from,now)<0) return {ok:false,why:'La date de départ est déjà passée.'};
    if(diff(to,from)<0) return {ok:false,why:'Le retour est avant le départ.'};
    if(diff(to,from)>=TRIP_MAX) return {ok:false,why:'Deux mois maximum. Pour plus long, change ton matériel dans ton profil.'};
    const cal=validateCalendar(state.calendar)||blankCalendar(),trip=cleanTrips([{from,to,minutes,gear,club}])[0];
    const calendar={...cal,trips:cleanTrips([...tripsBefore(cal,now),trip])};
    return {ok:true,calendar,trip,back:at(to,1),sessions:tripSessions({...state,calendar},trip,now),why:tripText(trip,now)};
  }
  // « Je suis rentré » (ou déplacement annulé) : tout revient à la normale dès aujourd'hui.
  function endTrip(state,now=today()) {
    const {trips,...cal}=validateCalendar(state.calendar)||blankCalendar(),left=tripsBefore({trips},now);
    return {...cal,...(left.length?{trips:left}:{})};
  }
  // Séances prévues pendant le déplacement, à partir d'aujourd'hui.
  function tripSessions(state,trip,now=today()) {
    const out=[];
    for(let m=mondayOf(trip.from>now?trip.from:now);m<=trip.to;m=at(m,7)) weekSchedule(state,m,now).days.forEach(d=>{if(d.date>=trip.from&&d.date<=trip.to&&d.date>=now)d.items.filter(x=>x.status==='planned'&&!['care','warmup'].includes(x.type)).forEach(x=>out.push({date:d.date,label:x.label,minutes:x.minutes,small:!!x.small}));});
    return out;
  }
  const tripGearText=t=>t.gear.length>1?'avec tes élastiques':t.gear[0]==='miniband'?'avec ton mini-élastique':t.gear.length?'avec ton élastique':'sans matériel';
  function tripText(t,now=today()) {
    const one=t.from===t.to,when=t.from<=now?(t.to===now?'En déplacement aujourd’hui':`En déplacement jusqu’au ${longDay(t.to)}`):one?`Déplacement ${longDay(t.from)}`:`Déplacement du ${longDay(t.from)} au ${longDay(t.to)}`;
    return `${when} : ${t.minutes} min par séance, ${tripGearText(t)}.`;
  }
  // Nom de la séance ces jours-là : ce qu'elle travaille, et avec quoi.
  function tripLabel(state,item,trip,date) {
    const gear=trip.gear.length?'élastique':'sans matériel';
    if(['pathway','reset','muscu'].includes(item.type)) {const TS=lib('TripSession','./trip-session.js');return `${TS?TS.NAMES[TS.partOf(state,item,date)]:'Force'} · ${gear}`;}
    if(item.type==='cardio'&&item.kind!=='wod') return outsideOn(state,date)&&itemOutside(state,{...item,date})?'Cardio · course dehors':item.soft?'Cardio sur place · sans impact':'Cardio sur place';
    return item.label;
  }
  function mergeRanges(list) {
    const out=[];
    (Array.isArray(list)?list:[]).filter(r=>r&&isDay(r.from)&&isDay(r.to)&&r.from<=r.to).map(r=>({from:r.from,to:r.to})).sort((a,b)=>a.from.localeCompare(b.from))
      .forEach(r=>{const last=out[out.length-1];if(last&&r.from<=at(last.to,1)){if(r.to>last.to)last.to=r.to;}else out.push(r);});
    return out.slice(-40);
  }
  const courtAway=state=>!(state&&state.calendar&&state.calendar.courtNear===true);
  // Lot 60 : dehors ou à la maison ? Le réglage du jour passe devant le réglage général. Sans réglage : dehors possible, comme avant.
  function outsideOn(state,date=today()) {
    const c=state&&state.calendar||{},day=c.placeDays&&c.placeDays[date];
    // Lot 70 : en déplacement, tout se fait sur place ; seule la course peut repasser dehors, si tu le demandes.
    return day==='in'?false:day==='out'?true:!tripOn(state,date)&&c.outside!==false;
  }
  function setOutside(state,on) {const {outside,...cal}=validateCalendar(state.calendar)||blankCalendar();return on?cal:{...cal,outside:false};}
  // Lot 64 : la réponse du jour est toujours gardée, même « dehors » : c'est elle qui dit que la question a été posée.
  function setPlaceDay(state,date,place) {
    const {placeDays,...cal}=validateCalendar(state.calendar)||blankCalendar();
    return {...cal,placeDays:{...(placeDays||{}),[date]:place}};
  }
  // Lot 64 : faut-il demander « dehors ou à la maison ? » ce jour-là ? Non si la réponse est déjà donnée, ou si tout se fait à la maison.
  function placeOpen(state,date=today()) {
    const c=state&&state.calendar||{};
    return c.outside!==false&&!(c.placeDays&&c.placeDays[date])&&!tripOn(state,date);
  }
  // Cette séance du planning se fait-elle dehors ou au terrain ? (corde, vélo, circuit et séances de force à la maison : non)
  function itemOutside(state,item) {
    if(!item) return false;
    if(tripOn(state,item.date)) return item.type==='cardio'&&['run','sand'].includes(item.kind)&&!item.soft;
    if(item.type==='cardio') return ['court','run','sand'].includes(item.kind)&&!(item.soft&&(state.owned||[]).includes('bike'));
    return ['pathway','muscu'].includes(item.type)&&!courtAway(state);
  }
  const HOME_LABEL={court:'Cardio maison · appuis et sprints sur place',run:'Cardio maison · course sur place',sand:'Cardio maison · rebonds et sauts'};
  function rainOn(state,date=today()) {const cal=validateCalendar(state.calendar);return !!(cal&&cal.rain.includes(date));}
  function setRain(state,on,date=today()) {
    const cal=validateCalendar(state.calendar)||blankCalendar(),list=cal.rain.filter(d=>d!==date);
    return {...cal,rain:on?[...list,date].sort():list};
  }
  function dayMode(state,date) {
    const cal=validateCalendar(state.calendar)||blankCalendar();
    const m=cal.dates[date]||cal.week[weekday(date)]||'auto';
    // Lot 45 : réglage gardé, mais sans effet tant que son thème est éteint (« Muscu + skills » sans skills → muscu).
    if(modeAllowed(state,m,date)) return m;
    if(m==='both') return themeOn(state,'muscu',date)?'muscu':'auto';
    return 'auto';
  }
  // every : appliquer à ce jour de la semaine, toutes les semaines (le réglage ponctuel de ce jour est retiré).
  function setDayMode(state,date,mode,{every=false}={}) {
    const cal=validateCalendar(state.calendar)||blankCalendar(),week={...cal.week},dates={...cal.dates},wd=String(weekday(date));
    if(every){if(mode==='auto')delete week[wd];else week[wd]=mode;delete dates[date];}
    else if(week[wd]&&mode===week[wd])delete dates[date];
    else dates[date]=mode;
    return {...cal,week,dates};
  }
  // La séance a-t-elle sa place un jour de ce type ?
  function fitsMode(item,mode) {
    if(item.type==='care') return true;
    if(mode==='off') return false;
    // Lot 37 : un jour « Shooting » accepte aussi un cardio (on est sur le terrain, la séance de tir est légère).
    if(mode==='shooting') return item.type==='shooting'||item.type==='cardio'||item.type==='vivacite';
    if(item.type==='skills'||item.type==='shooting') return ['auto','skills','both'].includes(mode);
    // Lot 37 : le cardio (navettes, corde, course, sable) va aussi un jour « Skills » : on est déjà sur le terrain, et les jours « Muscu » portent les jambes lourdes.
    if(item.type==='cardio') return ['auto','muscu','both','skills'].includes(mode);
    // Lot 39 : la vivacité (départs, appuis) se fait au terrain : elle va aussi les jours « Skills ».
    if(item.type==='vivacite') return ['auto','muscu','both','skills'].includes(mode);
    return ['auto','muscu','both'].includes(mode);
  }

  function build(state, now=today()) {
    const sp=validate(state.seasonPlan)||blank(), BP=BPL(), need=resetNeed(state), p=state.pathway&&state.pathway.status!=='archived'?state.pathway:null;
    const firstSession=(state.sessions||[]).map(s=>s.date).filter(isDay).sort()[0];
    const start=sp.start||(p&&p.startedAt)||(state.dossier&&isDay(state.dossier.date)&&state.dossier.date)||firstSession||now;
    // Lot 31 : la « Remise en route » est fusionnée dans Fondations (jugée trop simple). Ses raisons (longue pause, douleur, poids)
    // restent affichées sur Fondations, qui prépare déjà les tendons sans sprint ni saut maximal et progresse semaine après semaine.
    const resetWeeks=0;
    const phases=[];
    (BP?BP.steps:[]).forEach(s=>phases.push({id:`step${s.id}`,step:s.id,name:s.name,weeks:`${s.minWeeks} semaines minimum, validées par tes tests`,goal:s.goal,rules:s.rules,...(s.id===1&&need.reasons.length?{why:need.reasons}:{})}));
    CYCLES.forEach(c=>phases.push({...c,weeks:'4 semaines, la dernière allégée',rules:['Semaine 4 allégée : volume réduit d’un tiers.','Tests de détente et de sprint en fin de cycle.']}));
    // Position actuelle.
    let current;
    if(sp.devStart){
      const weeks=Math.max(0,Math.floor(diff(now,sp.devStart)/7)),inSeason=state.basketProfile&&state.basketProfile.season==='in';
      const c=inSeason?CYCLES[3]:CYCLES[Math.floor(weeks/4)%3];
      current={id:c.id,week:weeks%4+1,of:4};
    }
    else if(p&&BP) current={id:`step${p.step}`,week:BP.weekOf(p),of:BP.stepById(p.step).minWeeks};
    else current={id:'step1',week:1,of:BP?BP.stepById(1).minWeeks:3};
    const index=phases.findIndex(x=>x.id===current.id);
    // Tests toutes les 4 semaines depuis le début du plan.
    const elapsed=Math.max(0,diff(now,start)),nextTest=at(start,(Math.floor(elapsed/28)+1)*28);
    const minWeeks=phases.filter((x,i)=>i>=Math.max(0,index)&&x.step).reduce((n,x)=>n+(BP.stepById(x.step).minWeeks),0);
    return {start,resetWeeks,need,phases,current:{...current,index,phase:phases[index]||null},nextTest,deload:current.week%4===0,
      returnRange:minWeeks?{min:minWeeks,max:Math.round(minWeeks*1.5)}:null};
  }

  // Séances de la semaine, avant placement. legs : heavy (jambes lourdes ou impacts), impact (appuis rapides), light.
  // Lot 61 : « rythme durable ». Trois niveaux ; le nombre de séances suit les jours de club réels de chaque semaine.
  // Journal [{from:lundi, level}] : une semaine garde le niveau qui était en place, level null = réglage à la main.
  const RHYTHMS=[{id:0,name:'Minimum'},{id:1,name:'Installer'},{id:2,name:'Construire'}];
  // Lot 64 : toujours plus de force que de cardio. Sans club, « Installer » passe à 3 forces + 1 cardio (avant : 2 + 2).
  const RHYTHM_TABLE=[
    {club:{force:1,cardio:0},some:{force:1,cardio:1},none:{force:2,cardio:1}},
    {club:{force:2,cardio:0},some:{force:2,cardio:1},none:{force:3,cardio:1}},
    {club:{force:2,cardio:1},some:{force:3,cardio:1},none:{force:3,cardio:2}}
  ];
  function rhythmPlan(level,clubs) {const r=RHYTHM_TABLE[level];return r?{...(clubs>=3?r.club:clubs>=1?r.some:r.none)}:null;}
  function rhythmLog(list) {
    const by={};
    (Array.isArray(list)?list:[]).forEach(e=>{if(e&&isDay(e.from)&&(e.level===null||RHYTHM_TABLE[e.level]))by[mondayOf(e.from)]=e.level;});
    return Object.keys(by).sort().map(from=>({from,level:by[from]})).filter((e,i,a)=>i?a[i-1].level!==e.level:e.level!==null).slice(-40);
  }
  function rhythmEntry(state,monday) {return rhythmLog(state&&state.calendar&&state.calendar.rhythm).filter(e=>e.from<=monday).pop()||null;}
  function rhythmLevel(state,date=today()) {const e=rhythmEntry(state,mondayOf(date));return e?e.level:null;}
  function clubCount(state,monday) {return Array.from({length:7},(_,i)=>clubOf(state,at(monday,i))).filter(c=>c.practice||c.away||c.match).length;}
  // Séances à faire soi-même cette semaine-là ; null en réglage manuel.
  function rhythmWeek(state,date=today()) {
    const monday=mondayOf(date),level=rhythmLevel(state,monday);if(level===null) return null;
    const clubs=clubCount(state,monday),p=rhythmPlan(level,clubs);
    return {level,clubs,...p,total:p.force+p.cardio};
  }
  // Objectif de force hors rythme manuel. Le calcul de charge regarde 7 jours glissants : la semaine d'avant compte aussi.
  function rhythmForce(state,date=today()) {
    const w=rhythmWeek(state,date);if(!w) return null;
    const before=rhythmWeek(state,at(mondayOf(date),-7));
    return Math.max(w.force,before?before.force:0);
  }
  // Un nouveau rythme commence un lundi : la semaine en cours n'est jamais refaite à moitié.
  const rhythmFrom=now=>weekday(now)===0?now:at(mondayOf(now),7);
  function setRhythm(state,level,now=today()) {
    const cal=validateCalendar(state.calendar)||blankCalendar(),from=rhythmFrom(now),{rhythmNo,...rest}=cal;
    const rhythm=rhythmLog([...(cal.rhythm||[]).filter(e=>e.from<from),{from,level}]);
    delete rest.rhythm;return {...rest,...(rhythm.length?{rhythm}:{})};
  }
  // Réglage à la main : il s'applique tout de suite, en partant du nombre de séances que le rythme donnait cette semaine.
  function manualRhythm(state,now=today()) {
    const cal=validateCalendar(state.calendar)||blankCalendar();if(!cal.rhythm) return state;
    const monday=mondayOf(now),w=rhythmWeek(state,monday),{rhythm,rhythmNo,...rest}=cal;
    const log=rhythmLog([...rhythm.filter(e=>e.from<monday),{from:monday,level:null}]);
    const next={...state,calendar:{...rest,...(log.length?{rhythm:log}:{})}};
    if(!w) return next;
    const practices=Array.from({length:7},(_,i)=>clubOf(state,at(monday,i))).filter(c=>(c.practice||c.away)&&!c.match).length;
    const a=state.dossier&&state.dossier.answers;
    return {...next,profile:{...state.profile,weeklyTarget:w.force},...(a&&a.sessions?{dossier:{...state.dossier,answers:{...a,sessions:String(w.force)}}}:{}),
      cardio:{...(state.cardio||{}),perWeek:w.cardio?Math.min(3,w.cardio+practices):0,chosen:true}};
  }
  // Séances de force que l'étape (et la muscu complémentaire) peut fournir en une semaine.
  function forceAvailable(state,now) {
    const BP=BPL(),p=state.pathway&&state.pathway.status!=='archived'?state.pathway:null,dev=build(state,now).current.id.startsWith('dev');
    const step=BP&&(p||dev)?BP.stepById(p?p.step:BP.steps.length):null,prog=state.program&&state.program.status==='active'?state.program:null;
    return (step?step.days.length:0)+(prog?Math.min(3,Number(prog.daysPerWeek)||2):0);
  }
  // Semaines terminées depuis le début du plan, la plus récente d'abord : séances prévues et faites.
  function rhythmWeeks(state,now=today(),count=4) {
    const start=build(state,now).start;
    return Array.from({length:count},(_,i)=>at(mondayOf(now),-7*(i+1))).filter(m=>diff(at(m,6),start)>=0).map(m=>{
      const list=weekSchedule(state,m,now).days.flatMap(d=>d.items).filter(counted),done=list.filter(x=>x.status==='done').length;
      return {monday:m,done,planned:list.length,ratio:list.length?done/list.length:null};
    });
  }
  // Avis honnête : le réglage actuel tient-il 6 à 12 mois ? Une proposition, jamais appliquée seule. null = rien à juger (pas de force, thème éteint).
  // Monter : 4 semaines d'affilée à 80 % ou plus au même niveau. Descendre : 2 semaines de suite sous 50 %.
  function rhythmAdvice(state,now=today()) {
    const from=rhythmFrom(now),avail=forceAvailable(state,now);
    if(!avail||themesOff(state,from).length) return null;
    const monday=mondayOf(now),entry=rhythmEntry(state,monday),level=entry?entry.level:null;
    const pending=rhythmLog(state.calendar&&state.calendar.rhythm).find(e=>e.from>monday&&e.level!==null)||null;
    const p=state.basketProfile||{},isClub=i=>p.matchDay===i||(p.practiceDays||[]).includes(i),usual=[0,1,2,3,4,5,6].filter(isClub).length;
    const fit=x=>{const force=Math.min(x.force,avail);return {force,cardio:x.cardio,total:force+x.cardio};};
    const plan=(l,clubs)=>({clubs,...fit(rhythmPlan(l,clubs))});
    const CAR=CARL(),n=CAR?CAR.perWeek(state):0,practices=usual-(Number.isInteger(p.matchDay)?1:0);
    const current=level===null?{clubs:usual,...fit({force:target(state),cardio:n>0?Math.max(1,n-practices):0})}:plan(level,usual);
    const weeks=rhythmWeeks(state,now,4),since=entry&&level!==null?entry.from:null,own=weeks.filter(w=>!since||w.monday>=since);
    const inRow=(k,ok)=>own.length>=k&&own.slice(0,k).every((w,i)=>w.monday===at(monday,-7*(i+1))&&w.ratio!==null&&ok(w.ratio));
    const held=inRow(4,r=>r>=.8),slipping=inRow(2,r=>r<.5);
    let verdict='ok',to=level;
    if(level===null){
      to=held?2:1;const goal=plan(to,usual);
      if(current.total>goal.total) verdict=held?'ok':'heavy';
      else if(held&&current.total<goal.total) verdict='up';
    }
    else if(held&&level<2&&plan(level+1,usual).total>current.total){verdict='up';to=level+1;}
    else if(slipping&&level>0){verdict='heavy';to=level-1;}
    const done=weeks.reduce((s,w)=>s+w.done,0),planned=weeks.reduce((s,w)=>s+w.planned,0),all=current.total+usual;
    const history=planned?`${weeks.length>1?`Ces ${weeks.length} dernières semaines`:'La semaine dernière'} : ${done} séance${done>1?'s':''} faite${done>1?'s':''} sur ${planned}.`:'';
    const load=`${rhythmText(current)}${usual?` + ${usual} jour${usual>1?'s':''} de club`:''} : ${all} rendez-vous par semaine.`;
    const reasons=verdict==='heavy'?(level===null?[load,history||'Une séance de force par semaine suffit déjà à garder sa force : deux, c’est de quoi progresser.']
        :[`Deux semaines de suite sous la moitié : ${own.slice(0,2).map(w=>`${w.done}/${w.planned}`).join(' puis ')}.`,'Moins de séances, mais faites : c’est ce qui garde la routine.'])
      :verdict==='up'?[`4 semaines d’affilée tenues : ${done} séances sur ${planned}.`,'Ton corps a eu le temps de s’habituer : une séance de plus passe.']
      :[load,history?`${history}${done<planned/2?' Garde ce rythme : l’objectif est d’y être.':''}`:'Pas encore de semaine terminée : on en reparle dans un mois.'];
    const LABEL={heavy:'Trop chargé pour durer',ok:'Bon rythme',up:'Tu peux monter'};
    const no=state.calendar&&state.calendar.rhythmNo,refused=isDay(no)&&diff(now,no)>=0&&diff(now,no)<28;
    return {verdict,label:LABEL[verdict],reasons,level,to,name:RHYTHMS[to].name,from,pending,current,held,slipping,weeks,
      club:usual?plan(to,usual):null,noClub:plan(to,0),week:plan(to,clubCount(state,from)),
      change:to!==level&&!pending,card:verdict!=='ok'&&to!==level&&!pending&&!refused};
  }
  const rhythmText=p=>`${p.force} force${p.force>1?'s':''}${p.cardio?` + ${p.cardio} cardio${p.cardio>1?'s':''}`:''}`;
  function refuseRhythm(state,now=today()) {return {...(validateCalendar(state.calendar)||blankCalendar()),rhythmNo:now};}

  // Lot 61 : moins de séances que de jours dans l'étape (2 sur A, B, C) : on prend celles faites il y a le plus longtemps,
  // au lieu de toujours sauter la dernière. Semaine 1 : A, B ; semaine 2 : C, A ; semaine 3 : B, C.
  // Une séance déjà faite cette semaine compte toujours ; les semaines futures continuent la même file.
  function rotatePhysical(state,list,count,monday,now) {
    const days=list.filter(x=>x.type==='pathway'),others=list.filter(x=>x.type!=='pathway');
    if(days.length<=count) return [...days,...others].slice(0,count);
    const step=state.pathway&&Number(state.pathway.step),mine=(state.sessions||[]).filter(s=>s&&s.source==='pathway'&&isDay(s.date)&&(!s.pathwayStep||Number(s.pathwayStep)===step));
    const cur=mondayOf(now),base=monday<cur?monday:cur;
    const last=k=>mine.filter(s=>s.pathwayDay===k&&diff(s.date,base)<0).map(s=>`${s.date}${s.completedAt||''}`).sort().pop()||'';
    const doneIn=(k,m)=>mine.some(s=>s.pathwayDay===k&&diff(s.date,m)>=0&&diff(s.date,m)<7);
    let queue=days.map((x,i)=>({x,i,at:last(x.day)})).sort((a,b)=>a.at.localeCompare(b.at)||a.i-b.i).map(o=>o.x);
    const first=[...queue.filter(x=>doneIn(x.day,base)),...queue.filter(x=>!doneIn(x.day,base))];
    let picks=first.slice(0,count),m=base;
    while(m<monday){
      // Nombre de séances de la semaine parcourue : il suit le club quand le rythme est actif.
      const w=rhythmWeek(state,m),n=Math.min(days.length,w?w.force:target(state));
      const used=(m===base?first:queue).slice(0,n);queue=[...queue.filter(x=>!used.includes(x)),...used];
      m=at(m,7);picks=queue.slice(0,count);
    }
    // Lot 66 : corps entier : toutes les séances se valent pour les jambes, la plus ancienne passe en premier dans la semaine (sinon A revenait chaque lundi).
    const FO=FOL(),info=FO&&FO.dayInfo(state,'A',monday);
    if(info&&info.full) return picks;
    return days.filter(x=>picks.includes(x));
  }

  function legLoad(PT,ids) {
    const find=id=>PT&&PT.catalog.find(e=>e.id===id);
    return ids.map(find).filter(e=>e&&(['squat','hinge','jump'].includes(e.pattern)||e.impact||e.kind==='plyo')).length;
  }
  function items(state, built, monday) {
    const BP=BPL(), PT=PTL(), p=state.pathway&&state.pathway.status!=='archived'?state.pathway:null;
    const a=state.dossier&&state.dossier.answers||{};
    // Lot 45 : un thème éteint (ou en pause) cette semaine ne place rien. Le soin passe toujours.
    const themeOf=x=>x.type==='pathway'||x.type==='muscu'?'muscu':x.kind==='wod'?'circuit':x.type;
    const out=[];out.push=(...xs)=>Array.prototype.push.apply(out,xs.filter(x=>x.type==='care'||!THEMES[themeOf(x)]||themeOn(state,themeOf(x),monday)));
    const max=Number(a.maxMinutes)||Number(state.checkIn&&state.checkIn.minutes)||45;
    const cur=built.current.id;
    if(BP&&(p||cur.startsWith('dev'))){
      const step=BP.stepById(p?p.step:BP.steps.length);
      // Lot 66 : séance construite sur les objectifs : son nom et sa charge de jambes suivent la semaine (corps entier = jambes à chaque fois).
      const FO=p?FOL():null,infoOf=k=>FO?FO.dayInfo(state,k,monday):null;
      step.days.forEach(d=>{const f=infoOf(d.key),name=f?f.name:d.name;out.push({key:`P${d.key}`,type:'pathway',day:d.key,label:name.toLowerCase().startsWith(step.short.toLowerCase())?name:`${step.short} · ${name}`,legs:f?f.legs:legLoad(PT,d.slots.map(s=>s.ids[0]))>=2?'heavy':'light',minutes:Math.min(Number(a.maxMinutes)||45,45),physical:true});});
    }
    const prog=state.program&&state.program.status==='active'?state.program:null;
    if(prog) for(let i=0;i<Math.min(3,Number(prog.daysPerWeek)||2);i++) out.push({key:`M${i+1}`,type:'muscu',label:'Muscu complémentaire',legs:'light',minutes:Math.min(max,Number(prog.minutes)||45),physical:true,extra:true});
    // Vivacité : à partir de l'étape 2 (ou en développement), une à deux fois par semaine.
    const step=p?p.step:cur.startsWith('dev')?5:0;
    if(step>=2) for(let i=0;i<(cur==='dev-quick'?2:1);i++) out.push({key:`V${i+1}`,type:'vivacite',label:'Vivacité · 15 min',legs:'impact',minutes:15});
    // Cardio régulier (lot 22) : corde et course fractionnée. Sans impact en « Remise en route » ou avec une douleur du bas du corps.
    const CAR=CARL();
    // Lot 37 : chaque entraînement de club compte comme un cardio (1 h 30 de basket, c'est du souffle et des sprints). Il en reste au moins un à faire soi-même.
    // Lot 64 : un entraînement annulé compte encore ici. Avant, il était remplacé par un cardio : club en pause = 3 cardios pour 3 forces.
    // Les jours libérés vont d'abord à la force.
    const practices=Array.from({length:7},(_,i)=>clubOf(state,at(monday,i))).filter(c=>(c.practice||c.away)&&!c.match).length+clubLost(state,monday);
    // Lot 61 : en rythme durable, le nombre de cardios vient du niveau et des jours de club réels de la semaine.
    const rw=rhythmWeek(state,monday);
    const cardioWanted=CAR?CAR.perWeek(state):0,cardioOwn=rw?rw.cardio:cardioWanted>0?Math.max(1,cardioWanted-practices):0;
    const kinds=CAR?CAR.weekKinds(cardioOwn,monday,state).slice():[];
    // Lot 64 : un cardio posé à un jour précis puis fait reste affiché comme fait, même s'il n'est plus dans le compte de la semaine.
    const posed=((state.calendar||{}).moves||{})[monday]||{};
    if(CAR) Object.keys(CAR.KINDS).filter(k=>k!=='wod'&&!kinds.includes(k)&&posed[CAR.KINDS[k].key]&&(state.sessions||[]).some(s=>s&&s.source==='cardio'&&s.cardioKind===k&&isDay(s.date)&&diff(s.date,monday)>=0&&diff(s.date,monday)<7)).forEach(k=>kinds.push(k));
    if(CAR) kinds.forEach(kind=>{
      const k=CAR.KINDS[kind];
      out.push({key:k.key,type:'cardio',kind,phase:cur,label:`Cardio · ${k.label.toLowerCase()}`,legs:CAR.impactStatus(state,cur).ok?'impact':'light',minutes:kind==='sand'?30:20});
    });
    // Lot 42 : circuit training full body (style CrossFit), une fois par semaine en plus du cardio, à la maison.
    if(CAR&&CAR.circuitPerWeek&&CAR.circuitPerWeek(state)) out.push({key:'K5',type:'cardio',kind:'wod',phase:cur,label:extraOn(state,monday,'wod')?'WOD · corps entier':'Circuit training · full body',legs:'light',minutes:25});
    // Lot 31 : deux sortes de séances basket. Les skills mélangent dribble, tir et lay-up ; la séance de tir (une par semaine) ne fait que tirer.
    // Toutes commencent par quelques minutes de dribble.
    const SK=SKL(),sk=state.skills&&state.skills.program&&state.skills.program.status==='active'?state.skills.program:null;
    if(sk) for(let i=0;i<sk.perWeek;i++) out.push({key:`S${i+1}`,type:'skills',label:themeOn(state,'shooting',monday)?'Skills · dribble, tir, lay-up':'Skills · dribble, lay-up',legs:'light',minutes:Math.min(max,sk.minutes||45)});
    const hoop=a.hoop&&['daily','weekly'].includes(a.hoop);
    // Autant de séances de tir que de jours réglés sur « Shooting » cette semaine ; sinon une, placée par l'app.
    const shootDays=Array.from({length:7},(_,i)=>dayMode(state,at(monday,i))).filter(m=>m==='shooting').length;
    const shots=Math.max(shootDays,hoop||sk||(state.shooting&&(state.shooting.sessions||[]).length)?1:0);
    for(let i=0;i<shots;i++) out.push({key:`T${i+1}`,type:'shooting',label:'Séance de tir · dribble puis full shoot',legs:'light',minutes:Math.min(max,40)});
    if(activePains(state).length) out.push({key:'C1',type:'care',label:'Soin de la zone sensible',legs:'light',minutes:10},{key:'C2',type:'care',label:'Soin de la zone sensible',legs:'light',minutes:10});
    // Lot 68 : séances courtes des jours de club, si la semaine complète est active.
    const club=Array.from({length:7},(_,i)=>clubOf(state,at(monday,i))).some(c=>(c.practice||c.away)&&!c.match);
    ['flush','iso'].forEach(k=>{if(extraOn(state,monday,k)&&(k==='iso'||club)) out.push({...SMALL[k],minutes:SMALL[k].minutes+(k==='iso'?isoStep(state):0),type:k,legs:'light',small:true,optional:true});});
    // Lot 46 : une semaine qu'on peut tenir. Le planning ne garde que la force, le cardio et le soin ;
    // skills, tir et vivacité se font à la carte dans Extra. Lot 68 : le circuit revient, une fois par semaine, avec la semaine complète.
    return out.filter(x=>x.small||PLANNED.includes(x.type)&&(x.kind!=='wod'||extraOn(state,monday,'wod')));
  }
  const PLANNED=['pathway','reset','muscu','cardio','care'];
  // Échauffement avant le club, avec ou sans la routine hanche du jour (déjà faite dans la séance courte du matin).
  const WARM={base:12,hip:16};
  // Ce qui compte dans « x séances sur N » : ni le soin, ni l'échauffement avant le club.
  const counted=x=>x.type!=='care'&&x.type!=='warmup'&&!x.small;

  // Jours libres du dossier ; sans réponse, tous les jours sauf le match.
  function freeDays(state) {
    const a=state.dossier&&state.dossier.answers||{};
    return Array.isArray(a.freeDays)&&a.freeDays.length?a.freeDays.filter(n=>Number.isInteger(n)&&n>=0&&n<7):[0,1,2,3,4,5,6];
  }
  function clubOf(state,date) {
    const p=state.basketProfile||{},wd=weekday(date);
    const ev=(state.events||[]).filter(e=>e.date===date&&['match','club'].includes(e.type));
    const match=ev.some(e=>e.type==='match')||p.matchDay===wd;
    const usual=!match&&!clubOffOn(state,date)&&(p.practiceDays||[]).includes(wd),trip=usual?tripOn(state,date):null;
    const practice=!match&&(ev.some(e=>e.type==='club')||usual&&(!trip||!!trip.club));
    // Lot 70, away : entraînement manqué pour cause de déplacement. Le planning automatique fait comme s'il avait lieu : aucune séance en plus.
    return {match,practice,...(usual&&!practice?{away:true}:{})};
  }
  // Lot 57 : entraînements de club annulés. Même règle que TrainingLoad.club.
  function clubOffOn(state,date) {return !!(state.calendar&&Array.isArray(state.calendar.clubOff)&&state.calendar.clubOff.some(r=>r&&r.from<=date&&date<=r.to));}
  // Nombre d'entraînements habituels qui tombent à cause d'une annulation, sur une semaine.
  function clubLost(state,monday) {
    const p=state.basketProfile||{};
    return Array.from({length:7},(_,i)=>at(monday,i)).filter(d=>clubOffOn(state,d)&&(p.practiceDays||[]).includes(weekday(d))&&!clubOf(state,d).practice&&!clubOf(state,d).match).length;
  }
  function target(state) {
    const a=state.dossier&&state.dossier.answers||{};
    return Math.max(1,Math.min(6,Number(a.sessions)||Number(state.profile&&state.profile.weeklyTarget)||3));
  }

  // Lot 66 : séances de force prévues la semaine de cette date (rythme durable, sinon l'objectif hebdomadaire).
  function forceCount(state,date=today()) {const w=rhythmWeek(state,date);return w?w.force:target(state);}

  // Règles de placement (conventions courantes, voir COACH-SOURCES.md).
  // relax (lot 44, circuit seulement) : règles de confort qu'on accepte d'enfreindre, avec l'alerte, plutôt que de faire disparaître le circuit.
  // 1 = durée max, 2 = + un seul cardio par jour. Jamais : match, veille, lendemain, jour de club, jour de terrain, jambes lourdes.
  function ruleBreak(item,date,placed,days,{ignoreMinutes=false,relax=0}={}) {
    const i=days.findIndex(d=>d.date===date),d=days[i];if(!d) return 'Jour hors de la semaine.';
    const mode=d.mode||'auto';
    if(!fitsMode(item,mode)) return `Jour réglé sur « ${MODES[mode]} ».`;
    // Lot 39 : terrain loin de chez toi. Ce qui demande le terrain (vivacité, navettes, sable) ne va pas un jour « Muscu » (séance à la maison).
    if(days.courtAway&&!d.home&&mode==='muscu'&&(item.type==='vivacite'||item.type==='cardio'&&['court','sand'].includes(item.kind))) return 'Jour muscu à la maison : le terrain est loin, ça se fait un jour de terrain.';
    const prev=days[i-1]||{club:days.prevClub||{match:false,practice:false}},next=days[i+1]||{club:clubOfNext(days,i)};
    if(d.club.match&&item.type!=='care') return 'Jour de match : seulement l’échauffement.';
    // Lot 42 : le circuit training se fait à la maison et fatigue tout le corps.
    if(item.kind==='wod'){
      if(days.courtAway&&['skills','shooting'].includes(mode)) return 'Jour de terrain : le circuit se fait à la maison, et le terrain est loin.';
      if(next.club.match) return 'Veille de match : pas de circuit.';
      if(prev.club.match) return 'Lendemain de match : récupération, pas de circuit.';
      if(placed.some(x=>x!==item&&x.legs==='heavy'&&x.date===date)) return 'Circuit et jambes lourdes le même jour : trop de charge.';
    }
    if(item.legs==='heavy'&&next.club.match) return 'Veille de match : pas de jambes lourdes.';
    if(item.legs==='impact'&&next.club.match) return 'Veille de match : pas d’impacts répétés.';
    if(item.legs==='heavy'&&prev.club.match) return 'Lendemain de match : récupération, pas de jambes lourdes.';
    if(item.legs==='heavy'&&d.club.practice) return 'Entraînement au club ce jour-là : pas de jambes lourdes en plus.';
    // Un jour de club, les skills ne passent que si tu l'as demandé (jour réglé sur « Skills » ou « Muscu + skills »).
    if((item.type==='skills'||item.type==='shooting')&&(d.club.match||d.club.practice&&!['skills','both','shooting'].includes(mode))) return 'Pas de skills ni de tir un jour de club : le basket y est déjà.';
    if(item.type==='shooting'&&placed.some(x=>x!==item&&x.type==='shooting'&&x.date===date)) return 'Déjà une séance de tir ce jour-là.';
    if((item.type==='shooting'||item.type==='skills')&&placed.some(x=>x!==item&&x.type==='skills'&&x.date===date)) return 'Déjà une séance skills ce jour-là.';
    if(item.legs==='heavy'&&placed.some(x=>x!==item&&x.legs==='heavy'&&Math.abs(diff(x.date,date))<2)) return '48 heures minimum entre deux séances de jambes lourdes.';
    if(item.physical&&placed.some(x=>x!==item&&x.physical&&x.date===date)) return 'Une seule séance physique par jour.';
    // Lot 46 : une seule séance par jour (le soin et l'échauffement avant le club ne comptent pas).
    if(counted(item)&&placed.some(x=>x!==item&&counted(x)&&x.date===date)) return 'Déjà une séance ce jour-là : une seule par jour.';
    if(item.type==='vivacite'&&placed.some(x=>x!==item&&x.legs==='heavy'&&x.date===date)) return 'Vivacité et jambes lourdes le même jour : trop de charge.';
    // Lot 26 : un seul cardio par jour, même sans impact (un plan commencé un dimanche empilait corde + course le même jour).
    if(relax<2&&item.type==='cardio'&&placed.some(x=>x!==item&&x.type==='cardio'&&x.date===date)) return 'Une seule séance de cardio par jour.';
    // Lot 39 : un jour de club, pas de cardio du tout, même sans impact : l'entraînement en est déjà un.
    if(item.type==='cardio'&&d.club.practice) return 'Entraînement au club ce jour-là : c’est déjà ton cardio.';
    // Cardio à impacts (corde, course) : jamais deux jours de suite, ni avec des jambes lourdes, ni un jour de club ou au lendemain d'un match.
    if(item.type==='cardio'&&item.legs==='impact'){
      if(placed.some(x=>x!==item&&x.legs==='heavy'&&x.date===date)) return 'Cardio à impacts et jambes lourdes le même jour : trop de charge.';
      // Lot 32 : les navettes basket peuvent suivre la vivacité le même jour (vitesse fraîche, puis souffle) : les 48 h restent entre deux jours à impacts.
      const pair=x=>diff(x.date,date)===0&&x.type==='vivacite'&&item.kind==='court';
      if(placed.some(x=>x!==item&&(x.type==='cardio'||x.type==='vivacite')&&x.legs==='impact'&&Math.abs(diff(x.date,date))<2&&!pair(x))) return '48 heures minimum entre deux séances à impacts (corde, course, vivacité).';
      if(d.club.practice) return 'Entraînement au club ce jour-là : pas de cardio à impacts en plus.';
      if(prev.club.match) return 'Lendemain de match : récupération, pas d’impacts.';
    }
    // Les skills raccourcies pour accompagner une séance physique ne comptent pas dans la durée du jour.
    const total=placed.filter(x=>x!==item&&x.date===date&&x.type!=='care'&&!(x.type==='skills'&&(mode==='both'||x.combined))).reduce((n,x)=>n+x.minutes,0);
    // Muscu + skills le même jour : la séance skills est raccourcie pour tenir dans ta durée (voir weekSchedule).
    const paired=item.type==='skills'&&(mode==='both'||ignoreMinutes||item.combined)||item.physical&&mode==='both'&&placed.every(x=>x===item||x.date!==date||x.type==='skills'||x.type==='care');
    // Lot 42 : le circuit se raccourcit jusqu'à 20 min pour tenir dans la journée (voir weekSchedule).
    const need=item.kind==='wod'?Math.min(item.minutes,20):item.minutes;
    if(relax<1&&item.type!=='care'&&!paired&&total&&total+need>(days.maxMinutes||90)) return `Plus de ${days.maxMinutes||90} minutes ce jour-là : ta durée maximale est dépassée.`;
    if(d.before) return 'Avant le début de ton plan.';
    return null;
  }
  // Le lundi suivant : le match du dimanche n'est pas dans la semaine, mais le lendemain si.
  function clubOfNext(days,i){return days.nextClub&&i===days.length-1?days.nextClub:{match:false,practice:false};}

  function weekSchedule(state, monday=mondayOf(today()), now=today()) {
    monday=mondayOf(monday);
    const free=freeDays(state),cal=validateCalendar(state.calendar)||blankCalendar();
    // « Auto » choisi pour un seul jour le rend disponible, même hors de tes jours habituels.
    const days=Array.from({length:7},(_,i)=>{const date=at(monday,i),mode=dayMode(state,date);return {date,weekday:i,label:DAYS[i],club:clubOf(state,date),mode,rain:cal.rain.includes(date),...(outsideOn(state,date)?{}:{home:true}),free:mode==='off'?false:mode==='auto'?free.includes(i)||cal.dates[date]==='auto':true,items:[]};});
    days.courtAway=courtAway(state);days.nextClub=clubOf(state,at(monday,7));days.prevClub=clubOf(state,at(monday,-1));
    const built=build(state,now),all=items(state,built,monday),rw=rhythmWeek(state,monday),tgt=rw?rw.force:target(state),warnings=[];
    const ans=state.dossier&&state.dossier.answers||{};days.maxMinutes=Math.max(30,Math.round((Number(ans.maxMinutes)||75)*1.15));
    // Semaine du début : les jours d'avant ne comptent pas (rien de « manqué » avant d'avoir commencé).
    days.forEach(d=>{if(diff(d.date,built.start)<0){d.before=true;d.free=false;}});
    const startWeek=days.some(d=>d.before);
    const skips=cal.skips[monday]||[],moves=cal.moves[monday]||{},forced=cal.forced[monday]||[];
    const circuitDay=state.cardio&&Number.isInteger(state.cardio.circuitDay)&&state.cardio.circuitDay>=0&&state.cardio.circuitDay<7?state.cardio.circuitDay:null;
    // Séances physiques : autant que l'objectif hebdomadaire, le parcours d'abord.
    let physical=all.filter(x=>x.physical);
    if(physical.length>tgt){physical.filter(x=>x.extra).slice(0,physical.length-tgt).forEach(x=>x.dropped=true);physical=physical.filter(x=>!x.dropped);}
    if(physical.length>tgt) physical=rotatePhysical(state,physical,tgt,monday,now);
    const rest=all.filter(x=>!x.physical);
    const queue=[...physical.sort((a,b)=>(b.legs==='heavy')-(a.legs==='heavy')),...rest.filter(x=>x.type==='vivacite'),...rest.filter(x=>x.type==='cardio'),...rest.filter(x=>x.type==='skills'),...rest.filter(x=>x.type==='shooting'),...rest.filter(x=>x.type==='care'),...rest.filter(x=>x.small)].filter(x=>!skips.includes(x.key));
    const placed=[],unplaced=[];
    // Lot 70 : entraînement manqué pour cause de déplacement : le placement automatique garde ce jour comme un jour de club. Rien ne bouge, rien ne s'ajoute.
    // Tes propres déplacements de séance (moves) voient, eux, un jour sans club.
    const auto=days.some(d=>d.club.away)?Object.assign(days.map(d=>d.club.away?{...d,club:{...d.club,practice:true}}:d),{courtAway:days.courtAway,nextClub:days.nextClub,prevClub:days.prevClub,maxMinutes:days.maxMinutes}):days;
    // Lot 68 : le WOD prend le dernier jour libre sans club (le lendemain est du repos) ; la force passe avant, pas ce jour-là.
    const last=extraOn(state,monday,'wod')?auto.filter(d=>d.free&&!d.before&&!d.club.practice&&!d.club.match).pop():null;
    for(const item of queue){
      const moved=moves[item.key];
      const broken=moved?ruleBreak(item,moved,placed,days):null;
      if(moved&&!broken){placed.push({...item,date:moved,moved:true});continue;}
      // Choix de l'utilisateur : on le respecte, avec l'alerte affichée sur la séance.
      if(moved&&forced.includes(item.key)&&days.some(d=>d.date===moved)){placed.push({...item,date:moved,moved:true,forced:true,warning:broken});continue;}
      if(moved) warnings.push(`${item.label} : déplacement annulé (${ruleBreak(item,moved,placed,days)})`);
      // Lot 68 : décrassage le 1er jour de club, isométrie le 2e ; sans club, l'isométrie va sur un jour sans autre séance. Pas de place : rien, sans alerte.
      if(item.small){
        const club=auto.filter(d=>d.club.practice&&!d.club.match),wish=item.type==='flush'?club.slice(0,1):[...club.slice(1,2),...auto.filter(d=>d.free&&!d.club.practice&&!placed.some(x=>x.date===d.date&&counted(x)))];
        const d=wish.find(d=>!(cal.excused&&cal.excused.date===d.date)&&!ruleBreak(item,d.date,placed,auto));
        if(d) placed.push({...item,date:d.date});
        continue;
      }
      // Meilleur jour : libre, sans règle enfreinte, le plus éloigné des autres séances du même type de charge.
      const optionsFor=item=>auto.filter(d=>(d.free||item.type==='care')&&!(cal.excused&&cal.excused.date===d.date)&&!ruleBreak(item,d.date,placed,auto)&&!(item.type==='care'&&placed.some(x=>x.date===d.date))).map(d=>{
        const same=placed.filter(x=>x.physical===item.physical||x.legs===item.legs);
        const gap=same.length?Math.min(...same.map(x=>Math.abs(diff(x.date,d.date)))):7;
        const load=placed.filter(x=>x.date===d.date).length;
        // Un jour que tu as réglé pour ce type de séance passe devant.
        const skillsType=item.type==='skills'||item.type==='shooting';
        // Lot 64 : un jour « Muscu » est fait pour la force. Le cardio n'y va que s'il n'a aucun autre jour.
        const wanted=d.mode==='both'||d.mode==='skills'&&skillsType||d.mode==='muscu'&&!skillsType&&item.type!=='cardio',forForce=d.mode==='muscu'&&item.type==='cardio';
        return {d,score:gap*2-load*(d.mode==='both'?0:3)+(d.club.practice?(item.physical&&item.legs!=='heavy'?3:-2):0)+(wanted&&item.type!=='care'?8:0)-(forForce?20:0)+(last&&d===last?(item.kind==='wod'?6:item.physical?-6:0):0)+(d.mode==='shooting'&&item.type==='shooting'?12:0)+(item.type==='care'&&!placed.some(x=>x.date===d.date)?3:0)+(item.kind==='court'&&placed.some(x=>x.type==='vivacite'&&x.date===d.date)?20:0)};
      }).sort((a,b)=>b.score-a.score||a.d.weekday-b.d.weekday);
      // Lot 44 : jour fixe du circuit (Ma semaine type). Ton choix passe devant le placement auto ; une règle cassée s'affiche sur la séance.
      if(item.kind==='wod'&&Number.isInteger(circuitDay)){
        const date=at(monday,circuitDay),d=days.find(x=>x.date===date);
        if(d&&!d.before&&!d.club.match&&!(cal.excused&&cal.excused.date===date)){const why=ruleBreak(item,date,placed,days);placed.push({...item,date,fixedDay:true,...(why?{forced:true,warning:why}:{})});continue;}
      }
      const options=optionsFor(item);
      // Lot 44 : circuit sans jour qui respecte toutes les règles : il reste au programme, sur le jour qui casse la règle la moins grave
      // (durée, puis deux cardios), avec l'alerte. Jamais un jour de match, une veille ou un lendemain, un jour de club ou de terrain, ni avec des jambes lourdes.
      if(!options.length&&item.kind==='wod'){
        const load=d=>placed.filter(x=>x.date===d.date&&x.type!=='care').reduce((n,x)=>n+x.minutes,0);
        let spot=null;
        for(let relax=1;relax<=2&&!spot;relax++){
          const ok=auto.filter(d=>d.free&&!d.before&&!(cal.excused&&cal.excused.date===d.date)&&!ruleBreak(item,d.date,placed,auto,{relax})).sort((a,b)=>load(a)-load(b)||a.weekday-b.weekday);
          if(ok.length) spot=ok[0];
        }
        if(spot){placed.push({...item,date:spot.date,forced:true,fallback:true,warning:ruleBreak(item,spot.date,placed,auto)});continue;}
      }
      // Cardio à impacts sans jour compatible (semaine de club et de match, jambes lourdes partout) : même séance, version sans impact.
      if(!options.length&&item.type==='cardio'&&item.legs==='impact'){
        const lite={...item,legs:'light',soft:true,label:'Cardio sans impact · vélo ou marche vive'},alt=optionsFor(lite);
        if(alt.length){placed.push({...lite,date:alt[0].d.date});continue;}
      }
      // Skills sans jour à elles : elles passent après une séance physique, en version courte, plutôt que de disparaître.
      const paired=!options.length&&item.type==='skills'?auto.filter(d=>d.free&&!ruleBreak(item,d.date,placed,auto,{ignoreMinutes:true})&&!placed.some(x=>x.date===d.date&&x.type==='skills')).sort((a,b)=>placed.filter(x=>x.date===a.date).length-placed.filter(x=>x.date===b.date).length||a.weekday-b.weekday):[];
      if(options.length) placed.push({...item,date:options[0].d.date});
      else if(paired.length) placed.push({...item,date:paired[0].date});
      // Lot 44 : un circuit sans jour sûr reste visible (« Choisir le jour »), même la semaine où le plan commence.
      else if(item.kind==='wod') unplaced.push({...item,status:'planned',why:'Pas de jour sûr cette semaine (jambes lourdes, club, terrain ou match les autres jours). Choisis-le toi-même ou règle un « Jour du circuit ».'});
      else if(item.type!=='care'&&!startWeek) warnings.push(`${item.label} : aucun jour libre compatible cette semaine${item.type==='vivacite'?' (fais-la juste après l’échauffement d’une séance du haut du corps)':''}.`);
    }
    // Lot 51 : cardio à impacts au lendemain de 3 jours de club d'affilée (mardi-mercredi-jeudi, puis vendredi) : même jour,
    // version sans impact (vélo ou marche vive). Le club a déjà fait sauter et sprinter trois jours de suite.
    placed.filter(x=>x.type==='cardio'&&x.legs==='impact'&&x.kind!=='wod').forEach(x=>{
      let n=0;while(n<7){const c=clubOf(state,at(x.date,-(n+1)));if(!c.match&&!c.practice)break;n++;}
      if(n>=3)Object.assign(x,{legs:'light',soft:true,label:'Cardio sans impact · vélo ou marche vive',softWhy:`${n} jours de club d’affilée : cardio sans impact.`});
    });
    // Lot 60 : jour « à la maison » : le cardio de terrain garde sa place et sa sorte, avec son équivalent en petit espace.
    placed.filter(x=>x.type==='cardio'&&!outsideOn(state,x.date)&&HOME_LABEL[x.kind]&&itemOutside(state,x)).forEach(x=>Object.assign(x,{place:'home',label:x.soft?'Cardio maison · sans impact':HOME_LABEL[x.kind],minutes:20}));
    // Skills le même jour qu'une séance physique : version courte (20 min au moins) pour ne pas dépasser ta durée maximale.
    // Lot 41 : tout ce qui est prévu le même jour compte (vivacité, navettes comprises) : la journée ne dépasse jamais ta durée maximale.
    placed.filter(x=>x.type==='skills').forEach(x=>{
      const phys=placed.filter(y=>y!==x&&y.date===x.date&&y.type!=='care'&&y.type!=='skills').reduce((n,y)=>n+y.minutes,0);
      if(!phys) return;
      const room=Math.max(20,Math.min(x.minutes,Math.round(((Number(ans.maxMinutes)||75)-phys)/5)*5));
      const afterMuscu=placed.some(y=>y.physical&&y.date===x.date);
      Object.assign(x,{minutes:room,combined:true,label:afterMuscu?'Skills basket · après la séance':'Skills basket · version courte'});
    });
    // Lot 42 : circuit le même jour qu'une autre séance : raccourci à ce qui reste de ta durée maximale (20 min au moins, déjà échauffé).
    placed.filter(x=>x.kind==='wod').forEach(x=>{
      const other=placed.filter(y=>y!==x&&y.date===x.date&&y.type!=='care').reduce((n,y)=>n+y.minutes,0);
      if(!other) return;
      // Lot 44 : placé faute de mieux (jour déjà plein), il descend jusqu'à 15 min.
      const room=Math.max(x.forced?15:20,Math.min(x.minutes,Math.round(((Number(ans.maxMinutes)||75)-other)/5)*5));
      Object.assign(x,{minutes:room,combined:true,label:`Circuit training · ${room} min après la séance`});
    });
    // Statut : faite (séance correspondante enregistrée dans la semaine), manquée (jour passé), prévue.
    const shots=((state.shooting&&state.shooting.sessions)||[]).map(s=>({id:s.id,date:s.date,source:'shooting'}));
    const sessions=[...(state.sessions||[]),...shots].filter(s=>diff(s.date,monday)>=0&&diff(s.date,monday)<7);
    const used=new Set();
    const match=item=>sessions.find(s=>!used.has(s.id)&&(
      item.small&&s.weekItem===item.type||
      item.type==='pathway'&&s.source==='pathway'&&s.pathwayDay===item.day||item.type==='reset'&&['reset','pathway'].includes(s.source)||
      item.type==='muscu'&&s.source==='program-plan'||item.type==='skills'&&s.source==='skills'||
      item.type==='vivacite'&&(s.source==='quick'&&/vivacit/i.test(s.title||'')||s.source==='pathway'&&s.withVivacite&&s.date===item.date)||item.type==='cardio'&&s.source==='cardio'&&s.cardioKind===item.kind||item.type==='shooting'&&s.source==='shooting'||item.type==='care'&&['rehab','quick'].includes(s.source)&&!/vivacit/i.test(s.title||'')));
    // Lot 48 : un cardio fait d'une autre sorte que prévu (corde au lieu de navettes) compte quand même,
    // après les correspondances exactes et seulement si cette sorte n'est pas prévue ailleurs dans la semaine.
    const cardioKinds=placed.filter(x=>x.type==='cardio').map(x=>x.kind);
    const loose=item=>item.type==='cardio'&&item.kind!=='wod'?sessions.find(s=>!used.has(s.id)&&s.source==='cardio'&&s.cardioKind!=='wod'&&!cardioKinds.includes(s.cardioKind)):null;
    placed.sort((a,b)=>a.date.localeCompare(b.date)).forEach(item=>{
      const s=match(item)||loose(item);if(s)used.add(s.id);
      item.status=s?'done':diff(item.date,now)<0?(item.small?'skipped':'missed'):'planned';item.doneDate=s?s.date:null;
      // Lot 70 : en déplacement : même séance, même jour, en plus court et sans le matériel. Une séance manquée garde son vrai nom : elle se refait comme prévu.
      const trip=item.type!=='care'&&item.status!=='missed'?tripOn(state,item.date):null;
      if(trip) Object.assign(item,{trip:true,label:tripLabel(state,item,trip,item.date),minutes:Math.min(item.minutes,trip.minutes)});
      days.find(d=>d.date===item.date).items.push(item);
    });
    // Lot 46 : chaque jour de club a son échauffement « Avant entraînement ». Affiché, jamais compté comme manqué.
    // Lot 65 : protocole hanche actif : sa routine ouvre l'échauffement, 4 min de plus.
    const hipOn=!!(state.hipProtocol&&state.hipProtocol.active);
    days.forEach(d=>{
      if(!d.club.practice||d.club.match||d.before) return;
      const s=sessions.find(x=>!used.has(x.id)&&x.source==='warmup'&&x.warmupId==='practice'&&x.date===d.date);if(s)used.add(s.id);
      d.items.push({key:`W${d.weekday}`,type:'warmup',warmupId:'practice',label:'Échauffement avant le club',legs:'light',minutes:(hipOn&&!d.items.some(x=>x.small)?WARM.hip:WARM.base)+(extraOn(state,d.date)?hipOn&&!d.items.some(x=>x.small)?2:1:0),date:d.date,status:s?'done':diff(d.date,now)<0?'skipped':'planned',doneDate:s?s.date:null,optional:true});
    });
    days.forEach(d=>{d.qi=!d.club.match;d.weighIn=d.weekday===0;if(tripOn(state,d.date))d.trip=true;});
    delete days.nextClub;delete days.prevClub;delete days.maxMinutes;
    const skillsWanted=all.filter(x=>x.type==='skills'&&!skips.includes(x.key)).length,skillsPlaced=placed.filter(x=>x.type==='skills').length;
    return {monday,days,warnings,unplaced,target:tgt,skills:{wanted:skillsWanted,placed:skillsPlaced},phase:built.current,skipped:all.filter(x=>skips.includes(x.key)).map(x=>x.label)};
  }

  // Contrôle d'un planning : utilisé par les tests et après chaque déplacement.
  function violations(state,schedule) {
    const out=[],placed=schedule.days.flatMap(d=>d.items);
    const days=schedule.days.map(d=>({...d}));days.courtAway=courtAway(state);days.nextClub=clubOf(state,at(schedule.monday,7));days.prevClub=clubOf(state,at(schedule.monday,-1));days.maxMinutes=Math.max(30,Math.round((Number((state.dossier&&state.dossier.answers||{}).maxMinutes)||75)*1.15));
    // Une séance placée malgré une règle (ton choix, ou le circuit faute de mieux) porte déjà son alerte : elle ne rend pas fautives les autres.
    const kept=placed.filter(x=>!x.forced&&x.type!=='warmup');
    kept.forEach(item=>{const r=ruleBreak(item,item.date,kept,days);if(r)out.push({key:item.key,date:item.date,rule:r});});
    if(placed.filter(x=>x.physical).length>schedule.target) out.push({key:'*',rule:'Plus de séances physiques que l’objectif de la semaine.'});
    return out;
  }

  // Lot 45 : un thème éteint libère des jours. Ils restent au repos ; l'app propose une seule chose, que tu acceptes ou non,
  // et seulement si elle trouve sa place sans casser une règle de charge. Accepter = le réglage existant (+1 par semaine).
  const SUGGEST={shooting:['skills'],skills:['cardio'],vivacite:['cardio'],circuit:['cardio'],cardio:['skills'],muscu:[]};
  const SUGGEST_LABEL={skills:'une séance skills',cardio:'un cardio'};
  function applyThemeSuggestion(state,target) {
    if(target==='skills'){const sk=state.skills&&state.skills.program;if(!sk||sk.status!=='active'||(Number(sk.perWeek)||0)>=4)return null;return {...state,skills:{...state.skills,program:{...sk,perWeek:(Number(sk.perWeek)||0)+1}}};}
    if(target==='cardio'){const CAR=CARL(),n=CAR?CAR.perWeek(state):0;if(!CAR||n>=3)return null;return {...state,cardio:{...(state.cardio||{}),perWeek:n+1,chosen:true}};}
    return null;
  }
  function themeSuggestion(state, monday=mondayOf(today()), now=today()) {
    monday=mondayOf(monday);
    const off=themesOff(state,monday);if(!off.length) return null;
    const t=validateThemes(state.themes),cur=weekSchedule(state,monday,now),full=weekSchedule({...state,themes:blankThemes()},monday,now);
    const real=d=>d.items.filter(x=>x.type!=='care');
    const freed=cur.days.filter((d,i)=>!real(d).length&&real(full.days[i]).length&&diff(d.date,now)>=0);
    const keys=w=>w.days.filter(d=>diff(d.date,now)>=0).flatMap(d=>real(d).map(x=>x.key)),left=keys(cur);
    const removed=keys(full).filter(k=>!left.includes(k)).length;
    if(!removed) return null;
    const count=(w,type)=>w.days.flatMap(d=>d.items).filter(x=>x.type===type).length,base=violations(state,cur).length;
    for(const o of off) for(const target of SUGGEST[o.id]||[]){
      const key=`${monday}:${o.id}+${target}`;
      if(!themeOn(state,target,monday)||t.dismissed.includes(key)) continue;
      const next=applyThemeSuggestion(state,target);if(!next) continue;
      const after=weekSchedule(next,monday,now);
      if(count(after,target)<=count(cur,target)||violations(next,after).length>base) continue;
      const names=freed.map(d=>d.label.toLowerCase()),list=names.length>1?`${names.slice(0,-1).join(', ')} et ${names[names.length-1]}`:names[0];
      const what=names.length?`${list} ${names.length>1?'deviennent des jours':'devient un jour'} de repos`:`${removed} séance${removed>1?'s':''} en moins cette semaine`;
      return {key,id:target,from:o.id,label:`Ajouter ${SUGGEST_LABEL[target]} par semaine ?`,why:`${THEMES[o.id].label} ${o.until?'en pause':'éteint'} : ${what}. Tu peux garder ce repos, ou ajouter ${SUGGEST_LABEL[target]} par semaine.`};
    }
    return null;
  }
  function dismissThemeSuggestion(state,key) {const t=validateThemes(state.themes);return {...t,dismissed:[...t.dismissed.filter(k=>k!==key),key].slice(-20)};}

  function reschedule(state, monday, itemKey, toDate, opts={}) {
    monday=mondayOf(monday);
    const before=weekSchedule(state,monday),item=before.days.flatMap(d=>d.items).find(x=>x.key===itemKey)||(before.unplaced||[]).find(x=>x.key===itemKey);
    if(!item) return {ok:false,why:'Séance introuvable cette semaine.'};
    if(diff(toDate,monday)<0||diff(toDate,monday)>6) return {ok:false,why:'Choisis un jour de cette semaine.'};
    const others=before.days.flatMap(d=>d.items).filter(x=>x.key!==itemKey);
    const days=before.days.map(d=>({...d}));days.courtAway=courtAway(state);days.nextClub=clubOf(state,at(monday,7));days.prevClub=clubOf(state,at(monday,-1));days.maxMinutes=Math.max(30,Math.round((Number((state.dossier&&state.dossier.answers||{}).maxMinutes)||75)*1.15));
    const why=ruleBreak(item,toDate,others,days);
    if(why&&!opts.force) return {ok:false,why,canForce:true};
    const cal=validateCalendar(state.calendar)||blankCalendar();
    const list=(cal.forced[monday]||[]).filter(k=>k!==itemKey);
    const calendar={...cal,moves:{...cal.moves,[monday]:{...(cal.moves[monday]||{}),[itemKey]:toDate}},forced:{...cal.forced,[monday]:why?[...list,itemKey]:list}};
    return {ok:true,calendar,forced:!!why,why:why?`${item.label} placée au ${DAYS[weekday(toDate)].toLowerCase()}, comme tu l’as choisi. Attention : ${why.charAt(0).toLowerCase()+why.slice(1)}`:`${item.label} déplacée au ${DAYS[weekday(toDate)].toLowerCase()} : règles de charge respectées.`};
  }
  // Règle cassée si la séance allait ce jour-là (null = jour compatible) : sert au choix du jour dans le calendrier.
  function ruleBreakAt(state, monday, itemKey, toDate) {
    monday=mondayOf(monday);
    const sch=weekSchedule(state,monday),item=sch.days.flatMap(d=>d.items).find(x=>x.key===itemKey)||(sch.unplaced||[]).find(x=>x.key===itemKey);
    if(!item) return null;
    const others=sch.days.flatMap(d=>d.items).filter(x=>x.key!==itemKey);
    const days=sch.days.map(d=>({...d}));days.courtAway=courtAway(state);days.nextClub=clubOf(state,at(monday,7));days.prevClub=clubOf(state,at(monday,-1));days.maxMinutes=Math.max(30,Math.round((Number((state.dossier&&state.dossier.answers||{}).maxMinutes)||75)*1.15));
    return ruleBreak(item,toDate,others,days);
  }
  // Retour au placement automatique pour une séance déplacée.
  function unmove(state, monday, itemKey) {
    monday=mondayOf(monday);
    const cal=validateCalendar(state.calendar)||blankCalendar(),m={...(cal.moves[monday]||{})};delete m[itemKey];
    return {...cal,moves:{...cal.moves,[monday]:m},forced:{...cal.forced,[monday]:(cal.forced[monday]||[]).filter(k=>k!==itemKey)}};
  }
  // Jour manqué ou « Je ne peux pas aujourd'hui » : prochain jour libre compatible de la semaine, sinon report à la semaine suivante.
  function missed(state, monday, itemKey, now=today()) {
    monday=mondayOf(monday);
    const sch=weekSchedule(state,monday,now),item=sch.days.flatMap(d=>d.items).find(x=>x.key===itemKey);
    if(!item) return {ok:false,why:'Séance introuvable cette semaine.'};
    if(item.small){const c=validateCalendar(state.calendar)||blankCalendar();return {ok:true,skipped:true,calendar:{...c,skips:{...c.skips,[monday]:[...new Set([...(c.skips[monday]||[]),itemKey])]}},why:`${item.label} : on laisse, c’était un bonus.`};}
    for(const d of sch.days.filter(d=>d.free&&diff(d.date,now)>0)){
      const r=reschedule(state,monday,itemKey,d.date);
      if(r.ok) return {...r,date:d.date,why:`${item.label} décalée au ${d.label.toLowerCase()} : c’est le premier jour libre qui respecte les règles.`};
    }
    // Lot 64 : la force passe avant le cardio : elle prend son jour, et le cardio glisse.
    if(item.physical) for(const d of sch.days.filter(d=>d.free&&diff(d.date,now)>0)){const r=forceDay(state,itemKey,d.date,now);if(r) return {ok:true,calendar:r.calendar,date:d.date,why:r.why};}
    const cal=validateCalendar(state.calendar)||blankCalendar();
    // Lot 59 : elle ne disparaît plus en silence : elle attend dans la réserve jusqu'à dimanche.
    return {ok:true,skipped:true,calendar:toReserve(cal,monday,itemKey,now,true),
      why:`${item.label} : aucun jour compatible d’ici dimanche. Je la garde en réserve : si un jour se libère, l’accueil te la propose. Lundi, on repart sans rattrapage.`};
  }

  // ——— Lot 59 : jour manqué et réserve ———
  const withoutKept=(cal,monday,key)=>{const {kept,...rest}=cal,list=(kept||[]).filter(k=>!(k.monday===monday&&k.key===key));return {...rest,...(list.length?{kept:list}:{})};};
  // cannot : tu as dit « je ne peux pas aujourd'hui » : elle n'est pas reproposée le jour même.
  function toReserve(cal,monday,key,date,cannot=false) {
    const c=withoutKept(cal,monday,key);
    return {...c,skips:{...c.skips,[monday]:[...new Set([...(c.skips[monday]||[]),key])]},kept:[...(c.kept||[]),{monday,key,date,...(cannot?{cannot:true}:{})}]};
  }
  const ruleDays=(state,sch)=>{const days=sch.days.map(d=>({...d}));days.courtAway=courtAway(state);days.nextClub=clubOf(state,at(sch.monday,7));days.prevClub=clubOf(state,at(sch.monday,-1));days.maxMinutes=Math.max(30,Math.round((Number((state.dossier&&state.dossier.answers||{}).maxMinutes)||75)*1.15));return days;};
  // La semaine telle qu'elle serait si les séances en réserve y étaient encore (pour retrouver leur nom et savoir si elles ont été faites).
  // Posées de force à la date du report : même une semaine sans aucun jour compatible, on les retrouve.
  function openWeek(state,monday,now) {
    const cal=validateCalendar(state.calendar)||blankCalendar(),kept=(cal.kept||[]).filter(k=>k.monday===monday),keys=kept.map(k=>k.key);
    if(!keys.length) return weekSchedule(state,monday,now);
    return weekSchedule({...state,calendar:{...cal,skips:{...cal.skips,[monday]:(cal.skips[monday]||[]).filter(k=>!keys.includes(k))},
      moves:{...cal.moves,[monday]:{...(cal.moves[monday]||{}),...Object.fromEntries(kept.map(k=>[k.key,k.date]))}},
      forced:{...cal.forced,[monday]:[...new Set([...(cal.forced[monday]||[]),...keys])]}}},monday,now);
  }
  // Séances qui attendent : la force d'abord (lot 64), puis la plus récente. Semaine en cours : manquées, ou reportées sans jour libre. Lundi et mardi : ce qui a été
  // manqué de vendredi à dimanche, si la même séance est encore à faire cette semaine (la faire aujourd'hui change l'ordre, sans rien ajouter).
  function reserve(state, now=today()) {
    const monday=mondayOf(now),cal=validateCalendar(state.calendar)||blankCalendar(),dropped=cal.dropped||[],out=[];
    const add=(x,date,origin,from,sameDay=false)=>{if((diff(date,now)<0||sameDay&&date===now)&&!dropped.includes(`${from}:${x.key}`)&&!out.some(y=>y.key===x.key))out.push({key:x.key,monday,from,date,origin,type:x.type,label:x.label,minutes:x.minutes,legs:x.legs,item:x});};
    const sch=weekSchedule(state,monday,now),all=sch.days.flatMap(d=>d.items);
    all.filter(x=>counted(x)&&x.status==='missed').forEach(x=>add(x,x.date,'missed',monday));
    // Lot 64 : une force écartée aujourd'hui par un cardio est reproposée le jour même, sauf si tu as dit ne pas pouvoir.
    const forceToday=all.some(x=>x.physical&&x.date===now)||!!(cal.excused&&cal.excused.date===now);
    const kept=(cal.kept||[]).filter(k=>k.monday===monday&&(cal.skips[monday]||[]).includes(k.key));
    if(kept.length){const open=openWeek(state,monday,now).days.flatMap(d=>d.items);kept.forEach(k=>{const x=open.find(y=>y.key===k.key);if(x&&x.status!=='done')add(x,k.date,'kept',monday,!k.cannot&&!!x.physical&&!forceToday);});}
    if(weekday(now)<=1){
      const prev=at(monday,-7);
      weekSchedule(state,prev,now).days.slice(4).flatMap(d=>d.items).filter(x=>counted(x)&&x.status==='missed').forEach(x=>{
        const same=all.find(y=>y.key===x.key&&y.status==='planned');if(same&&same.date!==now)add({...same},x.date,'last-week',prev);});
    }
    return out.sort((a,b)=>(b.item.physical?1:0)-(a.item.physical?1:0)||b.date.localeCompare(a.date));
  }
  // Combien de séances prévues manquées de suite, jusqu'à hier (deux semaines en arrière au plus).
  function missedStreak(state, now=today()) {
    const monday=mondayOf(now),list=[at(monday,-7),monday].flatMap(m=>weekSchedule(state,m,now).days.flatMap(d=>d.items)).filter(x=>counted(x)&&diff(x.date,now)<=0&&x.status!=='planned');
    let n=0;for(let i=list.length-1;i>=0&&list[i].status==='missed';i--)n++;
    return n;
  }
  // Pose la séance « key » au jour « date » de cette semaine. Tout le reste est figé à sa place (comme un échange de journées).
  // Ce qui était prévu ce jour-là glisse au prochain jour libre qui respecte les règles, sinon va en réserve : toujours une séance par jour.
  // Une règle de charge cassée est signalée (warning) : c'est toi qui confirmes.
  function placeReserve(state, key, date=today(), now=today()) {
    const monday=mondayOf(date),cal=validateCalendar(state.calendar)||blankCalendar();
    if(mondayOf(now)!==monday||diff(date,now)<0) return {ok:false,why:'Choisis un jour à venir de cette semaine.'};
    const sch=openWeek(state,monday,now),all=sch.days.flatMap(d=>d.items),item=all.find(x=>x.key===key);
    if(!item) return {ok:false,why:'Séance introuvable cette semaine.'};
    if(item.status==='done') return {ok:false,why:`${item.label} : déjà faite cette semaine.`};
    const otherKept=(cal.kept||[]).filter(k=>k.monday===monday&&k.key!==key).map(k=>k.key);
    const others=all.filter(x=>x.key!==key&&x.type!=='warmup'&&!otherKept.includes(x.key));
    const sameDay=others.filter(x=>counted(x)&&x.date===date&&x.status==='planned');
    const days=ruleDays(state,sch),target=days.find(d=>d.date===date);
    if(target.mode==='off') target.mode='auto';
    // Lot 64 : la force garde sa place. Une séance de force trop proche (48 h) glisse au lieu de bloquer, et un cardio cède son jour.
    const arrange=bumped=>{
      const placed=[...others.filter(x=>!bumped.includes(x)),{...item,date}],warning=ruleBreak(item,date,placed.slice(0,-1),days),shifted=[];
      const queue=bumped.slice().sort((a,b)=>(b.physical?1:0)-(a.physical?1:0)||a.date.localeCompare(b.date));
      while(queue.length){
        const x=queue.shift(),later=days.filter(y=>diff(y.date,date)>0&&y.free);let give=[];
        let d=later.find(y=>!placed.some(z=>counted(z)&&z.date===y.date)&&!ruleBreak(x,y.date,placed,days));
        if(!d&&x.physical) d=later.find(y=>{const busy=placed.filter(z=>counted(z)&&z.date===y.date);
          if(!busy.length||busy.some(z=>z.type!=='cardio'||z.status!=='planned')||ruleBreak(x,y.date,placed.filter(z=>!busy.includes(z)),days)) return false;
          give=busy;return true;});
        give.forEach(z=>{placed.splice(placed.indexOf(z),1);queue.push(z);});
        if(d) placed.push({...x,date:d.date});
        shifted.push({key:x.key,label:x.label,from:x.date,physical:!!x.physical,to:d?d.date:null,day:d?d.label.toLowerCase():null});
      }
      return {placed,warning,shifted};
    };
    let plan=arrange(sameDay);
    if(plan.warning&&item.legs==='heavy'){
      const near=others.filter(x=>x.physical&&x.legs==='heavy'&&x.status==='planned'&&diff(x.date,date)===1);
      const next=near.length?arrange([...sameDay,...near]):null;
      if(next&&!next.warning&&next.shifted.every(x=>x.to||!x.physical)) plan=next;
    }
    const {placed,warning,shifted}=plan,stay=shifted.filter(x=>!x.to).map(x=>x.key);
    const moves={...(cal.moves[monday]||{})};stay.forEach(k=>delete moves[k]);placed.forEach(x=>{moves[x.key]=x.date;});
    const forced=[...new Set([...(cal.forced[monday]||[]),...Object.keys(moves)])].filter(k=>!stay.includes(k));
    const dates={...cal.dates};if(dayMode(state,date)==='off') dates[date]='auto';
    const {swapped,reserveHidden,...rest}=cal;
    let calendar=withoutKept({...rest,dates,excused:cal.excused&&cal.excused.date===date?null:cal.excused,moves:{...cal.moves,[monday]:moves},forced:{...cal.forced,[monday]:forced},
      skips:{...cal.skips,[monday]:(cal.skips[monday]||[]).filter(k=>k!==key)}},monday,key);
    if(calendar.dropped) calendar={...calendar,dropped:calendar.dropped.filter(k=>k!==`${monday}:${key}`)};
    stay.forEach(k=>{calendar=toReserve(calendar,monday,k,date);});
    const when=date===now?'aujourd’hui':DAYS[weekday(date)].toLowerCase();
    const note=shifted.map(x=>x.to?`${x.label} passe à ${x.day}.`:`${x.label} attend en réserve.`).join(' ');
    return {ok:true,calendar,warning,shifted,date,why:`${item.label} : ${when}.${note?` ${note}`:''}`};
  }
  // Une séance de force à ce jour-là, sans règle cassée ni autre force perdue ; sinon null.
  function forceDay(state,key,date,now) {const r=placeReserve(state,key,date,now);return r.ok&&!r.warning&&r.shifted.every(x=>x.to||!x.physical)?r:null;}
  // Prochain jour libre de la semaine où la séance en réserve tient sans casser de règle ni bousculer une autre séance (null = aucun).
  // Lot 64 : pour la force, un jour de cardio compte comme libre.
  function laterDay(state, key, now=today()) {
    const monday=mondayOf(now),cal=validateCalendar(state.calendar)||blankCalendar(),sch=openWeek(state,monday,now),all=sch.days.flatMap(d=>d.items),item=all.find(x=>x.key===key);
    if(!item) return null;
    const waiting=(cal.kept||[]).filter(k=>k.monday===monday).map(k=>k.key),others=all.filter(x=>x.key!==key&&!waiting.includes(x.key)),days=ruleDays(state,sch);
    const d=days.find(y=>diff(y.date,now)>0&&y.free&&!others.some(x=>counted(x)&&x.date===y.date)&&!ruleBreak(item,y.date,others,days))
      ||item.physical&&days.find(y=>diff(y.date,now)>0&&y.free&&forceDay(state,key,y.date,now));
    return d?{date:d.date,label:d.label.toLowerCase()}:null;
  }
  // « Laisser tomber » : la séance sort de la réserve, sans rien changer d'autre.
  function dropReserve(state, entry) {
    const cal=withoutKept(validateCalendar(state.calendar)||blankCalendar(),entry.from,entry.key);
    return {...cal,dropped:[...new Set([...(cal.dropped||[]),`${entry.from}:${entry.key}`])].slice(-40)};
  }
  // « Garder en réserve » : la carte se range jusqu'à demain, la séance reste disponible dans le planning.
  function hideReserve(state, now=today()) {return {...(validateCalendar(state.calendar)||blankCalendar()),reserveHidden:now};}

  // Imprévu : toutes les séances prévues aujourd'hui sont annulées (sautées cette semaine) ou reportées (prochain jour compatible),
  // puis la journée passe en repos pour que le placement automatique n'y remette rien.
  function excuse(state, action, now=today()) {
    const monday=mondayOf(now),day=weekSchedule(state,monday,now).days.find(d=>d.date===now);
    const list=day?day.items.filter(x=>x.status==='planned'):[];
    if(!list.length) return {ok:false,why:'Aucune séance prévue aujourd’hui.'};
    const prev=(validateCalendar(state.calendar)||blankCalendar()).dates[now]||null;
    let s=state;const notes=[];
    if(action==='cancel'){
      const cal=validateCalendar(s.calendar)||blankCalendar();
      s={...s,calendar:{...cal,skips:{...cal.skips,[monday]:[...new Set([...(cal.skips[monday]||[]),...list.map(x=>x.key)])]}}};
      notes.push(`${list.map(x=>x.label).join(' et ')} : annulée${list.length>1?'s':''} pour cette semaine. Le plan reprend normalement ensuite, sans rattrapage.`);
    } else {
      list.forEach(item=>{const r=missed(s,monday,item.key,now);if(r.ok){s={...s,calendar:r.calendar};notes.push(r.why);}});
    }
    const cal=validateCalendar(s.calendar)||blankCalendar();
    const calendar={...cal,dates:{...cal.dates,[now]:'off'},excused:{date:now,action,keys:list.map(x=>x.key),prev,why:notes.join(' ')}};
    return {ok:true,calendar,why:notes.join(' ')};
  }
  // Lot 57 : change les annulations de club, puis recale la semaine en cours. Le passé ne bouge pas (faites et manquées gardent leur jour)
  // et aucune séance restante ne peut atterrir sur un jour déjà passé.
  function withClubOff(state, clubOff, now) {
    const monday=mondayOf(now),cal=validateCalendar(state.calendar)||blankCalendar();
    const seen=weekSchedule(state,monday,now).days.flatMap(d=>d.items).filter(x=>x.type!=='warmup'&&(x.status==='done'||diff(x.date,now)<0));
    const {clubOff:old,...rest}=cal,ranges=mergeRanges(clubOff);
    const moves={...(cal.moves[monday]||{})};seen.forEach(x=>{moves[x.key]=x.date;});
    const forced=[...new Set([...(cal.forced[monday]||[]),...seen.map(x=>x.key)])];
    const calendar={...rest,moves:{...cal.moves,[monday]:moves},forced:{...cal.forced,[monday]:forced},...(ranges.length?{clubOff:ranges}:{})};
    const stray=c=>weekSchedule({...state,calendar:c},monday,now).days.flatMap(d=>d.items).filter(x=>x.type!=='warmup'&&diff(x.date,now)<0&&!seen.some(y=>y.key===x.key));
    if(!stray(calendar).length) return calendar;
    // Le placement auto a choisi un jour passé : on le refait avec ces jours fermés, et on garde ce résultat.
    const dates={...calendar.dates};for(let d=monday;d<now;d=at(d,1))dates[d]='off';
    const placed=weekSchedule({...state,calendar:{...calendar,dates}},monday,now).days.flatMap(d=>d.items).filter(x=>x.type!=='warmup'&&diff(x.date,now)>=0);
    const pinned={...moves};placed.forEach(x=>{pinned[x.key]=x.date;});
    const fixed={...calendar,moves:{...calendar.moves,[monday]:pinned}},left=stray(fixed).map(x=>x.key);
    return left.length?{...fixed,skips:{...fixed.skips,[monday]:[...new Set([...(fixed.skips[monday]||[]),...left])]}}:fixed;
  }
  const longDay=d=>{const n=Number(d.slice(8));return `${DAYS[weekday(d)].toLowerCase()} ${n===1?'1er':n} ${['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'][Number(d.slice(5,7))-1]}`;};
  function nextPractice(state, from) {for(let i=0;i<120;i++){const d=at(from,i);if(clubOf(state,d).practice)return d;}return null;}
  // Annule les entraînements de club de from à to (inclus). Les matchs ne sont pas touchés.
  function cancelClub(state, from, to=from, now=today()) {
    if(!isDay(from)||!isDay(to)) return {ok:false,why:'Choisis une date de début et une date de fin.'};
    if(diff(from,now)<0) return {ok:false,why:'La date de début est déjà passée.'};
    if(diff(to,from)<0) return {ok:false,why:'La date de fin est avant la date de début.'};
    if(diff(to,from)>120) return {ok:false,why:'Quatre mois maximum. Pour un arrêt plus long, change tes jours de club dans Plan, « Réglages ».'};
    const dates=[];for(let d=from;d<=to;d=at(d,1))if(clubOf(state,d).practice)dates.push(d);
    if(!dates.length) return {ok:false,why:'Aucun entraînement de club prévu à ces dates.'};
    // Un entraînement ajouté à la main dans la période tombe aussi.
    const events=(state.events||[]).filter(e=>!(e.type==='club'&&!e.completed&&e.date>=from&&e.date<=to));
    const base={...state,events},cal=validateCalendar(state.calendar)||blankCalendar();
    const next={...base,calendar:withClubOff(base,[...(cal.clubOff||[]),{from,to}],now)};
    const back=nextPractice(next,at(to,1)),n=dates.length;
    // Lot 61 : en rythme durable, le nombre de séances suit les jours de club qui restent.
    const rhythm=[...new Set(dates.map(mondayOf))].some(m=>{const a=rhythmWeek(state,m),b=rhythmWeek(next,m);return !!(a&&b&&b.total>a.total);});
    return {ok:true,state:next,dates,back,rhythm,
      why:`${n===1?`Entraînement du ${longDay(dates[0])} annulé`:`${n} entraînements annulés, du ${longDay(dates[0])} au ${longDay(dates[n-1])}`}.${back?` Retour au club ${longDay(back)}.`:''}`};
  }
  // « Le club reprend » : les annulations à partir d'aujourd'hui sont retirées, celles déjà passées restent dans l'historique.
  function resumeClub(state, now=today()) {
    const cal=validateCalendar(state.calendar)||blankCalendar();
    const kept=(cal.clubOff||[]).filter(r=>r.from<now).map(r=>({from:r.from,to:r.to<now?r.to:at(now,-1)}));
    return {...state,calendar:withClubOff(state,kept,now)};
  }
  // Annulation en cours ou à venir, pour l'afficher : prochains entraînements annulés et date de retour.
  function clubPause(state, now=today()) {
    const cal=validateCalendar(state.calendar),r=((cal&&cal.clubOff)||[]).find(x=>x.to>=now);
    if(!r) return null;
    const p=state.basketProfile||{},dates=[];
    for(let d=r.from>now?r.from:now;d<=r.to;d=at(d,1))if((p.practiceDays||[]).includes(weekday(d))&&!clubOf(state,d).practice&&!clubOf(state,d).match)dates.push(d);
    if(!dates.length) return null;
    const back=nextPractice(state,at(r.to,1)),n=dates.length;
    return {...r,dates,back,text:`${n===1?`Pas de club ${longDay(dates[0])}`:`Pas de club du ${longDay(dates[0])} au ${longDay(dates[n-1])}`}.${back?` Retour ${longDay(back)}.`:''}`};
  }
  // Prochains entraînements de club, pour choisir celui qui saute.
  function nextPractices(state, now=today(), count=6) {return Array.from({length:60},(_,i)=>at(now,i)).filter(d=>clubOf(state,d).practice).slice(0,count);}

  // Lot 42 : échanger deux journées de la même semaine (pluie, envie, contrainte) : tout ce qui est prévu ce jour-là part à l'autre,
  // et le type des deux journées (Muscu, Skills…) est échangé aussi. Le reste de la semaine ne bouge pas : rien n'est sauté ni rattrapé.
  // Les règles de charge sont vérifiées : si l'échange en casse une, c'est signalé (warnings) mais respecté, comme un déplacement choisi.
  function swapDays(state, dateA, dateB, now=today()) {
    if(!isDay(dateA)||!isDay(dateB)||dateA===dateB) return {ok:false,why:'Choisis deux jours différents.'};
    const monday=mondayOf(dateA);
    if(mondayOf(dateB)!==monday) return {ok:false,why:'Les deux jours doivent être dans la même semaine.'};
    if(diff(dateA,now)<0||diff(dateB,now)<0) return {ok:false,why:'Un jour déjà passé ne peut plus être échangé.'};
    const sch=weekSchedule(state,monday,now),dayOf=d=>sch.days.find(x=>x.date===d);
    const movable=d=>dayOf(d).items.filter(x=>x.status==='planned'&&x.type!=='care');
    const A=movable(dateA),B=movable(dateB);
    if(!A.length&&!B.length) return {ok:false,why:'Rien de prévu ces deux jours-là.'};
    const cal=validateCalendar(state.calendar)||blankCalendar();
    const prevA=cal.dates[dateA]||null,prevB=cal.dates[dateB]||null;
    const modeA=dayMode(state,dateA),modeB=dayMode(state,dateB),dates={...cal.dates};
    // Un jour « Repos » qui reçoit une séance devient « Auto » ; l'autre prend le repos.
    dates[dateA]=B.length?(modeB==='off'?'auto':modeB):'off';
    dates[dateB]=A.length?(modeA==='off'?'auto':modeA):'off';
    const keys=[...A,...B].map(x=>x.key),moves={...(cal.moves[monday]||{})};
    // Toutes les autres séances de la semaine restent figées à leur jour : l'échange ne relance pas le placement automatique.
    const others=sch.days.flatMap(d=>d.items).filter(x=>!keys.includes(x.key));
    others.forEach(x=>moves[x.key]=x.date);
    A.forEach(x=>moves[x.key]=dateB);B.forEach(x=>moves[x.key]=dateA);
    const forced=[...new Set([...(cal.forced[monday]||[]),...keys,...others.map(x=>x.key)])];
    const before={moves:cal.moves[monday]||{},forced:cal.forced[monday]||[]};
    const calendar={...cal,dates,moves:{...cal.moves,[monday]:moves},forced:{...cal.forced,[monday]:forced},swapped:{a:dateA,b:dateB,keys,prevA,prevB,before}};
    const after=weekSchedule({...state,calendar},monday,now);
    const warnings=after.days.flatMap(d=>d.items).filter(x=>keys.includes(x.key)&&x.warning).map(x=>`${x.label} : ${x.warning.charAt(0).toLowerCase()+x.warning.slice(1)}`);
    const name=d=>DAYS[weekday(d)].toLowerCase(),list=xs=>xs.map(x=>x.label).join(' + ');
    const why=A.length&&B.length?`Échangé : ${list(B)} aujourd’hui${dateA===now?'':` (${name(dateA)})`}, ${list(A)} ${name(dateB)}. Le reste de la semaine ne bouge pas.`
      :B.length?`${list(B)} avancée au ${name(dateA)} ; ${name(dateB)} devient un jour de repos.`:`${list(A)} décalée au ${name(dateB)} ; ${name(dateA)} devient un jour de repos.`;
    return {ok:true,calendar,warnings,why};
  }
  // Annule le dernier échange : les deux journées retrouvent leur type et leurs séances.
  function unswap(state) {
    const cal=validateCalendar(state.calendar)||blankCalendar(),sw=cal.swapped;
    if(!sw) return cal;
    const monday=mondayOf(sw.a),dates={...cal.dates};
    if(sw.prevA) dates[sw.a]=sw.prevA; else delete dates[sw.a];
    if(sw.prevB) dates[sw.b]=sw.prevB; else delete dates[sw.b];
    const {swapped,...rest}=cal;
    return {...rest,dates,moves:{...cal.moves,[monday]:sw.before.moves},forced:{...cal.forced,[monday]:sw.before.forced}};
  }
  // Jours de la semaine (après aujourd'hui) dont la séance peut venir aujourd'hui.
  function swapOptions(state, now=today()) {
    const sch=weekSchedule(state,mondayOf(now),now);
    return sch.days.filter(d=>diff(d.date,now)>0).map(d=>({date:d.date,label:d.label,items:d.items.filter(x=>x.status==='planned'&&x.type!=='care')})).filter(d=>d.items.length);
  }
  // « Finalement, je peux » : annule l'imprévu du jour et rend les séances à leur place.
  function unexcuse(state, now=today()) {
    const cal=validateCalendar(state.calendar)||blankCalendar(),e=cal.excused;
    if(!e||e.date!==now) return cal;
    const monday=mondayOf(now),moves={...(cal.moves[monday]||{})},dates={...cal.dates};
    e.keys.forEach(k=>delete moves[k]);
    if(e.prev) dates[now]=e.prev; else delete dates[now];
    const base=e.keys.reduce((c,k)=>withoutKept(c,monday,k),cal);
    return {...base,dates,excused:null,moves:{...cal.moves,[monday]:moves},
      skips:{...cal.skips,[monday]:(cal.skips[monday]||[]).filter(k=>!e.keys.includes(k))},
      forced:{...cal.forced,[monday]:(cal.forced[monday]||[]).filter(k=>!e.keys.includes(k))}};
  }
  function excusedToday(state, now=today()) {
    const cal=validateCalendar(state.calendar);
    return cal&&cal.excused&&cal.excused.date===now?cal.excused:null;
  }

  // Lot 31 : recommencer le programme en cours au jour 1, sans toucher au profil (dossier, bilan, questionnaires, matériel, historique).
  // Parcours : étape 1, aucune séance comptée, tests gardés. Muscu : semaine 1. Planning : déplacements et reports oubliés, semaine type gardée.
  function restart(state, now=today()) {
    const BP=BPL(),next={...state};
    const p=state.pathway&&state.pathway.status!=='archived'?state.pathway:null;
    if(p&&BP){const fresh=BP.create({startStep:1,now});next.pathway={...fresh,tests:p.tests||{},history:[...(p.history||[]),{step:1,date:now,restart:true}].slice(-40)};}
    next.seasonPlan={...(validate(state.seasonPlan)||blank()),start:now,resetWeeks:null,resetDone:null,devStart:null};
    const cal=validateCalendar(state.calendar)||blankCalendar();
    next.calendar={...cal,moves:{},skips:{},forced:{},excused:null};['swapped','kept','dropped','reserveHidden'].forEach(k=>delete next.calendar[k]);
    if(state.program&&state.program.status!=='archived') next.program={...state.program,completed:[],startDate:now,status:'active',pausedAt:null};
    if(state.draft&&state.draft.status!=='active') next.draft=null;
    return next;
  }
  // Ce que « Recommencer au jour 1 » remet à zéro, pour l'écran de confirmation.
  function restartScope(state) {
    const out=[];
    if(state.pathway&&state.pathway.status!=='archived') out.push(`ton parcours repart à l’étape 1, semaine 1 (tu es à l’étape ${state.pathway.step})`);
    if(state.program&&state.program.status!=='archived') out.push('ta muscu repart à la semaine 1');
    out.push('ton planning repart de cette semaine');
    return out;
  }

  // Export .ics des prochaines semaines (rappels dans l'agenda du téléphone).
  function ics(state, from=today(), weeks=4) {
    const esc=s=>String(s).replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rehaab//Plan//FR','CALSCALE:GREGORIAN'];
    const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
    for(let w=0;w<weeks;w++){
      const sch=weekSchedule(state,at(mondayOf(from),w*7),from);
      sch.days.forEach(d=>d.items.filter(x=>diff(d.date,from)>=0).forEach(x=>{
        const day=d.date.replace(/-/g,''),end=at(d.date,1).replace(/-/g,'');
        lines.push('BEGIN:VEVENT',`UID:${day}-${x.key}@rehaab`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${day}`,`DTEND;VALUE=DATE:${end}`,`SUMMARY:${esc(`Rehaab · ${x.label}`)}`,`DESCRIPTION:${esc(`${x.minutes} min environ. Ouvre Rehaab pour lancer la séance.`)}`,'END:VEVENT');
      }));
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n')+'\r\n';
  }

  // Bilan de la semaine écoulée.
  function review(state, monday=at(mondayOf(today()),-7)) {
    monday=mondayOf(monday);
    const started=build(state,at(monday,7)).start;
    if(diff(at(monday,6),started)<0) return {monday,end:at(monday,6),planned:0,done:0,missed:[],tests:[],qi:{answered:0,correct:0},weight:null,shooting:null,pains:[],suggestions:[],before:true};
    const end=at(monday,6),inWeek=d=>typeof d==='string'&&diff(d,monday)>=0&&diff(d,end)<=0;
    const sch=weekSchedule(state,monday,at(monday,7)),list=sch.days.flatMap(d=>d.items).filter(counted);
    const done=list.filter(x=>x.status==='done'),missedList=list.filter(x=>x.status==='missed');
    const symptoms=(state.symptoms||[]).filter(s=>s&&(inWeek(s.date)||inWeek(s.updatedAt&&String(s.updatedAt).slice(0,10))));
    const weights=(state.measurements||[]).filter(m=>m.weight!==''&&m.weight!=null).sort((a,b)=>a.date.localeCompare(b.date));
    const before=weights.filter(m=>diff(m.date,monday)<0).pop(),last=weights.filter(m=>inWeek(m.date)).pop();
    const qi=((state.qi&&state.qi.answers)||[]).filter(a=>inWeek(a.date));
    const tests=Object.entries((state.pathway&&state.pathway.tests)||{}).flatMap(([id,l])=>(l||[]).filter(r=>inWeek(r.date)).map(r=>({id,...r})));
    const shots=(state.sessions||[]).filter(s=>inWeek(s.date)).flatMap(s=>(s.exercises||[]).filter(e=>e.measure==='shots').flatMap(e=>((s.entries||{})[e.id]||[]).filter(r=>r.done)));
    const SH=SHL(),own=SH&&state.shooting?(state.shooting.sessions||[]).filter(s=>inWeek(s.date)).map(s=>SH.totals(s)):[];
    const made=shots.reduce((n,r)=>n+(Number(r.made)||0),0)+own.reduce((n,t)=>n+t.made,0),attempts=shots.reduce((n,r)=>n+(Number(r.attempts)||0),0)+own.reduce((n,t)=>n+t.attempts,0);
    const pains=activePains(state);
    const suggestions=[];
    const lvl=rhythmLevel(state,at(monday,7));
    if(missedList.length>=2&&lvl!==0) suggestions.push({id:'lighter',label:'Semaine prochaine : une séance de moins',why:`${missedList.length} séances manquées : mieux vaut un plan tenu qu’un plan idéal.`});
    if(pains.some(p=>p.severity>=4)) suggestions.push({id:'care-first',label:'Soin en tête de chaque séance',why:'Une douleur à 4/10 ou plus est active : le soin passe avant la charge.'});
    if(done.length>=list.length&&list.length&&!pains.length) suggestions.push({id:'keep',label:'Garder le même plan',why:'Tout a été fait sans douleur : on avance comme prévu.'});
    return {monday,end,planned:list.length,done:done.length,missed:missedList.map(x=>x.label),tests,qi:{answered:qi.length,correct:qi.filter(a=>a.correct).length},
      weight:last?{value:Number(last.weight),change:before?Math.round((Number(last.weight)-Number(before.weight))*10)/10:null}:null,
      shooting:attempts?{made,attempts,pct:Math.round(made/attempts*100)}:null,pains:symptoms.length?pains:[],suggestions};
  }
  function applySuggestion(state,id,now=today()) {
    // Lot 61 : en rythme durable, alléger = descendre d'un niveau.
    const lvl=id==='lighter'?rhythmLevel(state,now):null;
    if(lvl!==null) return {...state,calendar:setRhythm(state,Math.max(0,lvl-1),now)};
    if(id==='lighter'){const t=target(state);return {...state,profile:{...state.profile,weeklyTarget:Math.max(1,t-1)},dossier:state.dossier&&state.dossier.answers&&state.dossier.answers.sessions?{...state.dossier,answers:{...state.dossier.answers,sessions:String(Math.max(2,t-1))}}:state.dossier};}
    return state;
  }

  return {TRIP_MINUTES,TRIP_GEAR,tripOn,tripNext,tripState,setTrip,endTrip,tripSessions,tripText,tripGearText,counted,SMALL,extraOn,setExtra,forceCount,DAYS,CYCLES,MODES,THEMES,blankThemes,validateThemes,themeOn,themesOff,setTheme,modeAllowed,modesFor,themeSuggestion,applyThemeSuggestion,dismissThemeSuggestion,swapDays,unswap,swapOptions,cancelClub,resumeClub,clubPause,nextPractices,longDay,courtAway,outsideOn,setOutside,setPlaceDay,placeOpen,itemOutside,rainOn,setRain,restart,restartScope,dayMode,setDayMode,fitsMode,mondayOf,weekday,at,clubOf,freeDays,ruleBreakAt,unmove,resetNeed,blank,validate,validateArchitect,blankCalendar,validateCalendar,build,items,weekSchedule,violations,reschedule,missed,excuse,unexcuse,excusedToday,ics,review,applySuggestion,target,reserve,missedStreak,placeReserve,laterDay,dropReserve,hideReserve,RHYTHMS,rhythmPlan,rhythmLevel,rhythmWeek,rhythmForce,rhythmWeeks,rhythmAdvice,rhythmText,setRhythm,manualRhythm,refuseRhythm};
});
