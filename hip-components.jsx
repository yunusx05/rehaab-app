/* Lot 62 : protocole hanche. Activation (où, signes d'alerte), suivi sur 6 semaines, carte de l'accueil. Lot 65 : tous les jours.
   Toute la logique est dans hip-protocol.js. */
const HIPP=window.HipProtocol;
const hipSides=[{value:'right',label:'Droite'},{value:'left',label:'Gauche'},{value:'both',label:'Les deux'}];
const hipSideLabel={right:'hanche droite',left:'hanche gauche',both:'les deux hanches'};
function ptHipToday(data){
  const now=PT.dateKey(),st=HIPP?HIPP.status(data,now):null;if(!st)return null;
  const SPL=window.SeasonPlan,items=SPL?SPL.weekSchedule(data,now,now).days.find(d=>d.date===now)?.items||[]:[];
  // Prévu aujourd'hui : c'est cette séance qui le porte. Une fois la séance faite, seul compte ce qui a vraiment été fait.
  const has=types=>items.some(x=>types.includes(x.type)&&x.status==='planned');
  return {st,now,force:has(['pathway','reset','muscu']),cardio:has(['cardio']),club:has(['warmup']),done:HIPP.doneOn(data,now),days:HIPP.weekDays(data,now)};
}
// Minutes de routine hanche ajoutées à la fin de cette séance (cardio), pour une durée annoncée juste.
function ptHipEnd(data,plan){
  const RW=window.RehabWarmup;if(!HIPP||!RW||plan?.source!=='cardio'||!HIPP.status(data))return 0;
  return Math.round(HIPP.seconds(RW.sessionRoutines(PT,window.PlayerProfile,data,plan).cooldown.filter(e=>e.hip))/60);
}
function ptHipLaunch({data,update,go,notify}){
  if(data.draft?.status==='active'){go('session');notify('Ta séance en cours est conservée.');return;}
  const plan=HIPP.routinePlan(PT,window.PlayerProfile,ptGear(data));
  if(plan.error){notify(plan.error);return;}
  update(s=>({...s,draft:plan}));go('preview');
}

// Le squat de contrôle, en un geste : même question chaque semaine, comparée au point de départ.
function PTHipScale({value,onPick,label}){
  return <div className="hip-scale" role="group" aria-label={label}>{[0,1,2,3,4,5,6,7,8,9,10].map(n=><button key={n} type="button" aria-label={`Squat ${n} sur 10`} aria-pressed={value===n} onClick={()=>onPick(n)}>{n}</button>)}</div>;
}
function PTHipCheck({data,update,notify,st}){
  const now=PT.dateKey();
  const pick=n=>{const next=HIPP.status(HIPP.addCheck(data,n,now),now);update(s=>HIPP.addCheck(s,n,now));notify(next.blocked||next.light?`${next.trend}. ${next.why}`:`${next.trend}. Protocole normal.`);};
  return <div className="hip-check"><strong>Squat sans poids : douleur de 0 à 10 ?</strong><small>{st.base?`Départ : ${st.base.squat}/10. `:''}Une fois par semaine.</small><PTHipScale value={null} onPick={pick} label="Douleur au squat sans poids"/></div>;
}

// Accueil : une ligne. Force ou cardio : c'est déjà dans la séance. Les autres jours (club compris) : la routine, en un appui.
// Lot 64 : douleur de hanche connue mais protocole jamais lancé : l'accueil le dit, au lieu de le laisser caché dans Extra.
function ptHipInvite(data){
  if(!HIPP||data.hipProtocol)return false;
  const known=(data.dossier?.answers?.pains||[]).includes('hip')||(data.symptoms||[]).some(s=>s&&s.region==='hip'),later=data.calendar?.hipLater;
  return known&&!(later&&PT.dayDiff(PT.dateKey(),later)<7);
}
function PTHipInvite({update,go,notify}){
  const later=()=>{update(s=>({...s,calendar:{...(window.SeasonPlan.validateCalendar(s.calendar)||window.SeasonPlan.blankCalendar()),hipLater:PT.dateKey()}}));notify('Rangé pour 7 jours. Il reste dans Extra.');};
  return <div className="hip-home"><button className="hip-card" onClick={()=>go('hip','front')}><PTIcon name="heart" size={18}/><span><strong>Protocole hanche : pas encore lancé</strong><small>Une fois lancé, il est dans ton programme tous les jours.</small></span><PTIcon name="arrow" size={16}/></button><button className="text-button hip-later" onClick={later}>Pas maintenant</button></div>;
}
function PTHipCard(props){
  if(ptHipInvite(props.data))return <PTHipInvite {...props}/>;
  const t=ptHipToday(props.data);if(!t)return null;
  // Aucune baisse après 3 semaines : le conseil de voir un kiné reste affiché tant que le chiffre ne descend pas.
  return <div className="hip-home">{t.st.checkDue&&!t.st.due&&!t.st.blocked&&<PTHipCheck {...props} st={t.st}/>}<PTHipRow {...props}/>{t.st.noGain&&<p className="hip-advice">Pas de baisse après 3 semaines ({t.st.trend.toLowerCase()}) : fais-toi examiner par un kiné.</p>}</div>;
}
function PTHipRow(props){
  const {data,go}=props,t=ptHipToday(data);if(!t)return null;
  const {st}=t,week=`semaine ${Math.min(st.week,st.weeks)} sur ${st.weeks}`,trend=st.checks.length>1?` ${st.trend}.`:'';
  const count=t.days?` ${t.days} jour${t.days>1?'s':''} cette semaine.`:'';
  if(st.due)return <button className="hip-card is-due" onClick={()=>go('hip')}><PTIcon name="heart" size={18}/><span><strong>Protocole hanche : ton bilan</strong><small>{st.weeks} semaines passées. On continue ou on arrête ?</small></span><PTIcon name="arrow" size={16}/></button>;
  if(st.blocked)return <button className="hip-card" onClick={()=>go('symptoms')}><PTIcon name="pain" size={18}/><span><strong>Protocole hanche en pause</strong><small>Douleur forte ou signe inhabituel : fais le point.</small></span><PTIcon name="arrow" size={16}/></button>;
  if(t.done||t.force||t.cardio)return <button className="hip-card is-quiet" onClick={()=>go('hip')}><PTIcon name={t.done?'check':'heart'} size={18}/><span><strong>Protocole hanche · {week}</strong><small>{t.done?'Fait aujourd’hui.':!t.force?'Inclus à la fin de ton cardio.':st.light?'Aujourd’hui : son échauffement seulement, version allégée.':'Inclus dans ta séance du jour.'}{count}{trend}</small></span><PTIcon name="arrow" size={16}/></button>;
  const plan=HIPP.routinePlan(PT,window.PlayerProfile,ptGear(data));
  return <button className="hip-card" onClick={()=>ptHipLaunch(props)}><PTIcon name="heart" size={18}/><span><strong>Routine hanche{plan.error?'':` · ${plan.estimatedMinutes} min`}</strong><small>{t.club?'Maintenant, ou dans ton échauffement avant le club.':'À faire aujourd’hui.'}{count}{st.light?' Version allégée.':''}{trend}</small></span><PTIcon name="play" size={16}/></button>;
}

// Extra : une entrée, près de « Hanche & genou ».
function PTHipEntry({data,go}){
  if(!HIPP)return null;
  const st=HIPP.status(data);
  return <button className="hip-card hip-entry" onClick={()=>go('hip')}><PTIcon name="heart" size={18}/><span><small>{st?`Actif · semaine ${Math.min(st.week,st.weeks)} sur ${st.weeks}`:'Douleur devant la hanche'}</small><strong>Protocole hanche · 6 semaines</strong></span><PTIcon name="arrow" size={16}/></button>;
}

// Route « hip ».
function PTHipProtocol(props){
  const {data,update,go,notify}=props,RWx=window.RehabWarmup;
  // Ouvert depuis l'accueil : « devant, dans le pli » est déjà coché (la douleur visée par la vidéo) ; ça se change d'un appui.
  const [where,setWhere]=usePTState(props.id==='front'?'front':null),[side,setSide]=usePTState('right'),[flags,setFlags]=usePTState([]),[squat,setSquat]=usePTState(2),[pain,setPain]=usePTState(null),[ask,setAsk]=usePTState(false);
  if(!HIPP)return <p className="empty">Protocole indisponible.</p>;
  const now=PT.dateKey(),st=HIPP.status(data,now);
  const source=<p className="fine">D’après <a href={HIPP.SOURCE.url} target="_blank" rel="noopener noreferrer">{HIPP.SOURCE.label}</a>. Ça ne remplace pas l’avis d’un kiné : si rien ne s’améliore en 3 semaines, fais-toi examiner.</p>;
  if(!st){
    const fit=where&&HIPP.WHERE[where].fit;
    const begin=()=>{const r=HIPP.activate(data,{where,side,squat,flags,now});if(!r.ok){notify(r.why);return;}update(s=>{const x=HIPP.activate(s,{where,side,squat,flags,now});if(!x.ok)return s;const d=x.state.draft,redo=d&&d.status==='preview'&&['pathway','warmup'].includes(d.source);return redo?{...x.state,draft:null}:x.state;});notify('Protocole hanche activé : il est dans ton programme, tous les jours.');ptScrollTo(0,0);};
    return <><PTPageHead onBack={()=>go('extra')} title="Protocole hanche.">Il entre dans ton programme, tous les jours. Six semaines au moins.</PTPageHead>
      <div className="stack-lg hip-page">
        <section className="stack-sm"><h2 className="section-title">Où as-tu mal ?</h2><PTChoices columns={1} value={where} onChange={v=>{setWhere(v);setFlags([]);}} options={Object.entries(HIPP.WHERE).map(([value,w])=>({value,label:w.label,hint:w.hint}))}/></section>
        {where&&<>
          <p className={`notice${fit?'':' warning'}`} role={fit?undefined:'alert'}>{HIPP.fitText(where)}</p>
          {where==='side'&&<button className="text-button" onClick={()=>go('extra')}>Voir plutôt « Hanche & genou · matin » →</button>}
          <section className="stack-sm"><h2 className="section-title">Quel côté ?</h2><PTChips value={side} onChange={setSide} options={hipSides}/></section>
          <section className="stack-sm"><h2 className="section-title">Descends en squat sans poids : douleur de 0 à 10 ?</h2><PTHipScale value={squat} onPick={setSquat} label="Douleur au squat sans poids"/><p className="fine">C’est ton point de départ. L’app te le redemande une fois par semaine.</p></section>
          <section className="stack-sm"><h2 className="section-title">As-tu un de ces signes ?</h2><PTChips multi value={flags} onChange={setFlags} options={(RWx?RWx.redFlags:[]).map(([value,label])=>({value,label}))}/></section>
          {flags.length?<><p className="notice warning" role="alert">Ce signe demande un avis médical avant tout exercice. Le protocole ne s’active pas.</p><PTButton primary onClick={()=>go('symptoms')}>Signaler cette douleur<PTIcon name="arrow" size={18}/></PTButton></>
            :<PTButton primary onClick={begin}><PTIcon name="check" size={18}/>{fit?'Aucun de ces signes, commencer':'Aucun de ces signes, commencer quand même'}</PTButton>}
        </>}
        {source}
      </div></>;
  }
  const t=ptHipToday(data),plan=st.blocked?null:HIPP.routinePlan(PT,window.PlayerProfile,ptGear(data)),done=HIPP.routinesDone(data,now).length;
  const answer=choice=>{update(s=>HIPP.review(s,{pain,choice,now}));notify(choice==='stop'?'Protocole arrêté : tes séances reviennent comme avant.':'C’est reparti pour 6 semaines.');if(choice==='stop')go('today');else setPain(null);};
  return <><PTPageHead onBack={()=>go('extra')} title="Protocole hanche.">Semaine {Math.min(st.week,st.weeks)} sur {st.weeks} · {hipSideLabel[st.side]}.</PTPageHead>
    <div className="stack-lg hip-page">
      <span className="hip-weeks" role="img" aria-label={`Semaine ${Math.min(st.week,st.weeks)} sur ${st.weeks}`}>{Array.from({length:st.weeks},(_,i)=><i key={i} className={i<st.week-1?'done':i===st.week-1?'now':''}/>)}</span>
      {st.why&&<p className="notice warning" role="status">{st.why}</p>}
      {st.noGain&&<p className="notice warning">Pas de baisse après 3 semaines : fais-toi examiner par un kiné.</p>}
      {st.last&&<p><strong>Squat sans poids.</strong> {st.trend}.</p>}
      {st.checkDue&&!st.due&&!st.blocked&&<PTHipCheck {...props} st={st}/>}
      {st.due&&<section className="card stack-sm hip-review"><h2>Ton bilan.</h2>
        <p>Ta douleur de hanche ces derniers jours, de 0 à 10 ?</p>
        <div className="effort-scale" role="group" aria-label="Douleur de 0 à 10">{[0,1,2,3,4,5,6,7,8,9,10].map(n=><button key={n} aria-label={`Douleur ${n} sur 10`} aria-pressed={pain===n} onClick={()=>setPain(n)}>{n}</button>)}</div>
        {pain!=null&&<p className="fine">{pain>=4?'Encore gênante après 6 semaines : montre-la à un kiné avant de continuer.':pain>0?'Mieux vaut continuer un peu : la vidéo conseille d’aller jusqu’à 12 semaines.':'Plus de douleur. Tu peux arrêter, ou garder l’échauffement 6 semaines de plus.'}</p>}
        <div className="button-row"><PTButton primary disabled={pain==null} onClick={()=>answer('continue')}>Continuer 6 semaines</PTButton><PTButton quiet disabled={pain==null} onClick={()=>answer('stop')}>Arrêter</PTButton></div>
      </section>}
      {!st.due&&plan&&!plan.error&&<PTButton primary={!t.force} onClick={()=>ptHipLaunch(props)}><PTIcon name="play" size={18}/>Routine hanche · {plan.estimatedMinutes} min</PTButton>}
      {!t.done&&(t.force||t.cardio)&&typeof PTMishap==='function'&&<button className="text-button" onClick={()=>go('mishap','hip')}>Ne faire que le protocole aujourd’hui →</button>}
      <section className="stack-sm"><h2 className="section-title">Tous les jours</h2><ul className="reason-list">
        <li>Force : l’échauffement devient celui de la hanche, et {st.cycle===1?'des exercices de hanche et de gainage remplacent':'des exercices plus durs remplacent'} le travail secondaire.</li>
        <li>Cardio : la routine du jour remplace les étirements de fin.</li>
        <li>Club : elle ouvre ton échauffement. Déjà faite chez toi ? Elle n’y est plus.</li>
        <li>Sans séance : la routine seule, 7 à 8 min. {done?`Déjà ${done} faite${done>1?'s':''}.`:'Un jour sauté ne compte pas comme manqué.'}</li>
        <li>Mouvement qui pince : 3/10 de douleur au plus. Au-delà, réduis l’amplitude ou arrête.</li></ul></section>
      {source}
      {!ask?<button className="text-button" onClick={()=>setAsk(true)}>Arrêter le protocole</button>
        :<div className="notice stack-sm" role="alert"><p>Arrêter ? Tes séances reviennent comme avant. Tu pourras le relancer.</p><div className="button-row"><PTButton onClick={()=>{update(s=>HIPP.stop(s,now));notify('Protocole arrêté : tes séances reviennent comme avant.');go('extra');}}>Oui, arrêter</PTButton><PTButton quiet onClick={()=>setAsk(false)}>Garder</PTButton></div></div>}
    </div></>;
}
