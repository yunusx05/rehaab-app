/* Lot 41 · Extra : des séances à la carte, les jours où tu veux faire autre chose que ton programme (ou en plus).
   Un thème, un niveau, une durée de 10 à 60 min, un seul endroit. Le planning ne bouge pas : une séance Extra ne coche pas la séance prévue. */
// load : ce que l'extra ajoute à la journée (low = récup ou technique posée, medium, high = jambes, sauts, sprints).
const PT_EXTRA=[
  {id:'shoot',label:'Tir',icon:'basket',basket:true,place:'court',load:'low'},
  {id:'handle',label:'Dribble',icon:'basket',basket:true,place:'home',load:'low'},
  {id:'finish',label:'Finition',icon:'spark',basket:true,place:'court',courtOnly:true,load:'medium',legs:true},
  {id:'moves',label:'Moves & appuis',icon:'run',basket:true,place:'court',load:'medium',legs:true},
  {id:'defense',label:'Défense',icon:'court',basket:true,place:'court',courtOnly:true,load:'high',legs:true},
  {id:'upper',label:'Haut du corps',icon:'weight',place:'home',load:'medium'},
  {id:'lower',label:'Bas du corps',icon:'body',place:'home',legs:true,load:'high'},
  {id:'core',label:'Abdos & gainage',icon:'core',place:'home',load:'low'},
  {id:'wod',label:'Circuit training',icon:'run',place:'home',legs:true,load:'high'},
  {id:'jump',label:'Détente · profil vitesse',icon:'spark',place:'court',legs:true,load:'high'},
  {id:'hipknee',label:'Hanche & genou · matin',icon:'heart',place:'home',load:'low'},
  {id:'explosive',label:'Explosivité',icon:'spark',place:'court',legs:true,load:'high'},
  {id:'iso',label:'Isométrie & tendons',icon:'body',place:'home',legs:true,load:'medium'},
  {id:'mobility',label:'Mobilité douce',icon:'refresh',place:'home',load:'low'}
];
// Lot 53 : les extras rangés par objectif, comme on les cherche. Un groupe, puis (s'il y en a plusieurs) la séance.
const PT_EXTRA_GROUPS=[
  {id:'shoot',label:'Tir',icon:'basket',themes:['shoot'],basket:true},
  {id:'handle',label:'Dribble',icon:'basket',themes:['handle'],basket:true},
  {id:'finish',label:'Finition',icon:'spark',themes:['finish'],basket:true},
  {id:'defense',label:'Défense & appuis',icon:'court',themes:['defense','moves'],basket:true},
  {id:'force',label:'Force',icon:'weight',themes:['lower','upper','explosive','jump','iso','wod']},
  {id:'core',label:'Gainage',icon:'core',themes:['core']},
  {id:'recovery',label:'Mobilité & récup',icon:'refresh',themes:['hipknee','mobility']}
];
const ptExtraGroupOf=theme=>PT_EXTRA_GROUPS.find(g=>g.themes.includes(theme))||PT_EXTRA_GROUPS[0];
// Ce que l'extra ajoute à la journée : séance de jambes prévue ou faite, club ce soir ou demain, club intense hier.
// Ne bloque rien : le coach prévient, tu décides.
function ptExtraLoad(data,t){
  if(!t||t.load==='low')return null;
  const TL=window.TrainingLoad,SPL=window.SeasonPlan,now=PT.dateKey();
  const day=SPL?SPL.weekSchedule(data,now,now).days.find(d=>d.date===now):null;
  const items=(day?.items||[]).filter(x=>x.type!=='care'&&x.type!=='warmup');
  const legsToday=items.some(x=>x.legs==='heavy'||x.legs==='impact')||(data.sessions||[]).some(s=>s.date===now&&TL&&TL.legsWorked&&TL.legsWorked(s));
  const club=TL?TL.club(data,now):{any:false},tomorrow=TL&&SPL?TL.club(data,SPL.at(now,1)):{any:false};
  const rec=TL&&TL.recovery?TL.recovery(data,now):null;
  // Consigne médicale : un extra de jambes ou à impacts est signalé en premier (ce qu'elle interdit sera retiré au lancement).
  if(rec&&rec.medical&&(t.legs||t.load==='high'))return {level:'high',text:`${rec.medical.why} Ce qu’elle interdit sera retiré de cette séance ; préfère le haut du corps, le gainage ou la mobilité.`};
  const why=[];
  if(t.legs&&legsToday)why.push('tu as déjà une séance de jambes aujourd’hui');
  if(club.any)why.push(club.match?'match aujourd’hui':'club ce soir');
  else if(t.legs&&tomorrow.any)why.push(tomorrow.match?'match demain':'club demain');
  if(rec&&rec.level==='reduced')why.push('club intense hier');
  if(!why.length&&t.load==='high'&&items.some(x=>['pathway','muscu','reset','cardio'].includes(x.type)))why.push(`en plus de ta séance du jour (${items[0].label})`);
  if(!why.length)return null;
  const high=t.load==='high'||t.legs&&(legsToday||club.any);
  return {level:high?'high':'medium',text:high?`Grosse charge aujourd’hui : ${why.join(', ')}. Préfère le tir, le haut du corps ou la mobilité, ou reste à 10-15 min.`:`Ça s’ajoute à ta journée : ${why.join(', ')}. Reste court, 15-20 min.`};
}
// La routine « Hanche & genou » remonte en tête quand elle te concerne : gêne hanche ou genou (en cours ou ces 60 derniers jours),
// ou genoux cochés dans ton profil basket.
function ptHipKneeFits(data){
  const recent=(data.symptoms||[]).some(x=>['hip','knee'].includes(x.region)&&(x.active||(x.resolvedAt&&PT.dayDiff(PT.dateKey(),x.resolvedAt)<=60)));
  const feels=(data.basketProfile?.feelings||[]).some(f=>/knee|hip/.test(f));
  return recent||feels;
}
const PT_EXTRA_MINUTES=[10,15,20,30,45,60];
const PT_EXTRA_OUT=['court','outdoor','sand','hoop'];
// Ce qu'on emporte au terrain : le reste (charges, banc, machines) reste à la maison.
const PT_EXTRA_CARRY=['bodyweight','bands','miniband','sliders','ball','rope','cones','vest'];

function ptExtraPlan(data,{theme,place,minutes,tier,gear=null}){
  const t=PT_EXTRA.find(x=>x.id===theme);if(!t)return {error:'Choisis un thème.'};
  // Lot 53 : matériel du jour (décoché = pas disponible aujourd'hui) ; le poids du corps reste toujours.
  const owned=gear?['bodyweight',...(data.owned||[]).filter(n=>gear.includes(n))]:(data.owned||['bodyweight']),court=place==='court';
  const equipment=court?[...new Set(['bodyweight',...owned.filter(n=>PT_EXTRA_CARRY.includes(n)||PT_EXTRA_OUT.includes(n))])]:owned.filter(n=>!PT_EXTRA_OUT.includes(n));
  const SK=window.BasketSkills,BC=window.BasketCore,BP=window.BasketPathway,JP=window.PlayerProfile;
  const check={...data.checkIn,date:PT.dateKey(),equipment,minutes,format:'auto',motivation:'normal',energy:data.checkIn?.date===PT.dateKey()?data.checkIn.energy:'normal'};
  let plan=null;
  if(t.basket)plan=SK&&SK.areaSession?SK.areaSession(PT,data,{theme,minutes,tier,court}):null;
  else if(theme==='upper'||theme==='lower')plan=PT.zoneSession(data,{zone:theme,minutes,equipment});
  else if(theme==='core')plan=BC?BC.workout(PT,{...data,owned:equipment},{minutes}):null;
  // Lot 43 : à la maison, l'explosivité suit la méthode « iso puis saut » (Joey Bergles) ; au terrain, la vivacité.
  else if(theme==='explosive')plan=court&&minutes<=20&&BP?BP.quickPlan(PT,JP,data,'vivacite'):!court&&BP?BP.quickPlan(PT,JP,{...data,owned:equipment},'explosif',{minutes}):PT.generate(data,{...check,focus:'plyo'});
  // Lot 49 : détente du sauteur d'élan (Louis Bourlier) et routine du matin pour la raideur fessier → genou.
  else if(theme==='jump')plan=BP?BP.quickPlan(PT,JP,{...data,owned:equipment},'detente-vitesse',{minutes}):null;
  else if(theme==='hipknee')plan=BP?BP.quickPlan(PT,JP,{...data,owned:equipment},'reveil-hanche',{minutes}):null;
  else if(theme==='iso')plan=BP?BP.quickPlan(PT,JP,{...data,owned:equipment},'iso-tendons',{minutes}):null;
  else if(theme==='mobility')plan=PT.generate(data,{...check,focus:'mobility'});
  else if(theme==='wod')plan=window.BasketCardio&&window.BasketCardio.wodPlan?window.BasketCardio.wodPlan(PT,JP,{...data,owned:equipment},{minutes}):null;
  if(!plan||plan.error)return plan||{error:'Séance indisponible pour l’instant.'};
  const where=court?'Tout au terrain.':'Tout à la maison.';
  return {...plan,id:PT.uid(),source:t.basket||theme==='wod'?'extra':plan.source,extra:theme,title:`Extra · ${t.label}`,extraLoad:t.load,
    reasons:[...(plan.reasons||[]).filter(r=>!/^Tout (se fait )?(au terrain|à la maison)/.test(r)),...(t.basket?[]:[where])]};
}

function PTExtra({data,update,go,notify}){
  const SK=window.BasketSkills;
  const [theme,setThemeRaw]=usePTState('shoot');
  const t=PT_EXTRA.find(x=>x.id===theme)||PT_EXTRA[0],group=ptExtraGroupOf(theme);
  const [place,setPlace]=usePTState(t.place);
  const [minutes,setMinutes]=usePTState(30);
  const [tier,setTier]=usePTState(null);
  const [gear,setGear]=usePTState(null);
  const setTheme=id=>{const n=PT_EXTRA.find(x=>x.id===id);setThemeRaw(id);setPlace(n.place);setTier(null);};
  const setGroup=id=>{const g=PT_EXTRA_GROUPS.find(x=>x.id===id);if(g&&!g.themes.includes(theme))setTheme(g.themes[0]);};
  const myTier=t.basket&&SK?.extraLevel?SK.extraLevel(data,theme):null;
  // Calculée une fois par réglage : la liste affichée est exactement celle qui sera lancée.
  const plan=React.useMemo(()=>ptExtraPlan(data,{theme,place:t.courtOnly?'court':place,minutes,tier:tier||myTier,gear}),[data,theme,place,minutes,tier,myTier,gear]);
  const load=ptExtraLoad(data,t),hipKnee=ptHipKneeFits(data);
  const owned=(data.owned||[]).filter(n=>n!=='bodyweight');
  // Ce que le planning prévoit aujourd'hui : Extra vient en plus, jamais à la place sans le savoir.
  const SPL=window.SeasonPlan,now=PT.dateKey();
  const todayItems=SPL?(SPL.weekSchedule(data,now,now).days.find(d=>d.date===now)?.items||[]).filter(x=>x.status==='planned'&&x.type!=='care'):[];
  const start=()=>{
    if(data.draft?.status==='active'){go('session');notify('Une séance est en cours : termine-la d’abord.');return;}
    if(!plan||plan.error){notify(plan?.error||'Séance indisponible.');return;}
    const ready=typeof ptDayAdjust==='function'?ptDayAdjust(data,plan,null,{medicalOnly:true}):plan;
    if(ready.error){notify(ready.error);return;}
    update(s=>({...s,draft:{...ready,createdAt:new Date().toISOString()}}));go('preview');
  };
  return <><PTPageHead eyebrow="À la carte" title="Extra.">Une séance en plus, sur un seul thème. Ton programme ne bouge pas.</PTPageHead>
    <div className="stack-lg extra-page">
      {todayItems.length>0&&<button className="extra-today" onClick={()=>go('today')}><PTIcon name="today" size={18}/><span><small>Prévu aujourd’hui</small><strong>{todayItems.map(x=>x.label).join(' · ')}</strong></span><PTIcon name="arrow" size={16}/></button>}
      {hipKnee&&theme!=='hipknee'&&<button className="extra-pick" onClick={()=>{setTheme('hipknee');setMinutes(15);}}><PTIcon name="heart" size={18}/><span><small>Pour ton genou et ta hanche</small><strong>Hanche & genou · matin · 12-15 min</strong></span><PTIcon name="arrow" size={16}/></button>}
      {[['Basket',true],['Physique',false]].map(([title,basket])=><section key={title} className="stack-sm"><h2>{title}</h2>
        <div className="extra-groups" role="group" aria-label={title}>{PT_EXTRA_GROUPS.filter(g=>!!g.basket===basket).map(g=><button key={g.id} type="button" className="extra-group" aria-pressed={group.id===g.id} onClick={()=>setGroup(g.id)}><PTIcon name={g.icon} size={18}/><span>{g.label}</span></button>)}</div>
      </section>)}
      {group.themes.length>1&&<section className="stack-sm"><div className="topline"><span className="fine">{group.label} · quelle séance ?</span></div>
        <PTChips value={theme} onChange={setTheme} options={group.themes.map(id=>{const x=PT_EXTRA.find(y=>y.id===id);return {value:x.id,label:x.load==='high'?`${x.label} · intense`:x.label};})}/></section>}
      <section className="stack-sm extra-settings">
        <div className="topline"><span className="fine">Durée</span></div>
        <PTChips value={minutes} onChange={setMinutes} options={PT_EXTRA_MINUTES.map(m=>({value:m,label:m===60?'1 h':`${m} min`}))}/>
        <div className="topline"><span className="fine">Où</span></div>
        {t.courtOnly?<p className="fine">Au terrain, avec un panier.</p>
          :<PTChips value={place} onChange={setPlace} options={[{value:'court',label:'Au terrain'},{value:'home',label:'À la maison'}]}/>}
        {t.basket&&SK&&<><div className="topline"><span className="fine">Niveau</span></div>
          <PTChips value={tier||myTier} onChange={setTier} options={SK.TIERS.map((label,i)=>({value:i+1,label:i+1===myTier?`${label} · ton palier`:label}))}/></>}
        {owned.length>0&&<details className="disclosure extra-gear"><summary>Matériel aujourd’hui · {gear?`${gear.length}/${owned.length}`:'tout'}</summary>
          <PTChips multi value={gear||owned} onChange={v=>setGear(v.length===owned.length?null:v)} options={owned.map(id=>({value:id,label:PT.equipment.find(e=>e.id===id)?.label||id}))}/>
          <p className="fine">Décoche ce que tu n’as pas sous la main : la séance se refait sans.</p></details>}
      </section>
      {load&&<p className={`notice ${load.level==='high'?'warning':''} extra-load`} role="status">{load.text}</p>}
      <section className="card stack-sm extra-summary" aria-live="polite">
        {plan&&!plan.error?<>
          <div className="topline"><h3>{plan.title}</h3><span className="caption">~{plan.estimatedMinutes} min · {plan.exercises.length} exercices</span></div>
          <ol className="extra-list">{plan.exercises.map(e=><li key={e.id}><span>{e.name}</span><small>{ptDoseLabel(e)}</small></li>)}</ol>
          {(plan.reasons||[]).length>0&&<details className="disclosure"><summary>Pourquoi cette séance</summary><ul className="reason-list">{plan.reasons.map(r=><li key={r}>{r}</li>)}</ul></details>}
          <PTButton primary onClick={start}>Lancer cette séance<PTIcon name="arrow" size={18}/></PTButton>
        </>:<p className="fine">{plan?.error||'Choisis un thème.'}</p>}
      </section>
      {/* Lot 47 : les raccourcis récup et soins (avant sur l'accueil) et les outils basket (avant dans Plan) vivent ici. */}
      {typeof PTHomeBlocks==='function'&&<section className="stack-sm extra-recup"><h2>Récup & soins</h2><PTHomeBlocks data={data} update={update} go={go} notify={notify}/></section>}
      <section className="stack-sm"><h2>Mes outils basket</h2>
        <div className="home-options">
          <button className="home-action" onClick={()=>go('skills')}><PTIcon name="court"/><span><strong>Mes skills · mon niveau</strong><small>Ton palier, le questionnaire, tes dernières séances skills.</small></span><PTIcon name="arrow" size={18}/></button>
          <button className="home-action" onClick={()=>go('shooting')}><PTIcon name="basket"/><span><strong>Compteur de tir</strong><small>Réussis / ratés en direct, % par semaine, carte de tir.</small></span><PTIcon name="arrow" size={18}/></button>
        </div>
      </section>
    </div></>;
}
