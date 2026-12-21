/* Parcours « Retour au jeu » : étapes, séances de la semaine, critères de passage, paliers de jeu. */
const ptRoleLabel = role => role ? role.charAt(0).toUpperCase() + role.slice(1) : '';

function PTPathwayIntro({data,update,go}) {
  const advice = data.athletic?.date ? AP.recommendedStart(data) : null;
  const [start,setStart] = usePTState(advice ? advice.step : 1);
  const hasPlayer = !!data.player?.position;
  return <><PTPageHead onBack={() => go('today')} eyebrow="Parcours basket" title="Retour au jeu.">
      Cinq étapes pour revenir sur le terrain sans te blesser. On avance quand le corps a validé les critères, pas quand le calendrier le dit.
    </PTPageHead>
    <div className="stack-lg">
      <button className="home-action is-featured" onClick={() => go('bilan', 'tests')}><PTIcon name="chart"/><span><strong>Mesurer ma détente et mes tests</strong><small>Saut vertical, RSI, sprint : avec un mur, un mètre ou une vidéo au ralenti.</small></span><PTIcon name="arrow" size={18}/></button>
      {!hasPlayer && <div className="notice warning stack-sm"><p>Renseigne d’abord ton poste et tes douleurs : les séances s’adaptent à ton profil.</p><PTButton onClick={() => go('player')}>Créer mon profil joueur<PTIcon name="arrow" size={18}/></PTButton></div>}
      <ol className="step-list">
        {BP.steps.map(s => <li key={s.id} className={start === s.id ? 'is-current' : ''}>
          <span className="step-thumb"><img src={`media/pathway/${s.id}.webp`} alt="" loading="lazy" decoding="async"/><i className="step-num">{s.id}</i></span>
          <div><strong>{s.name}</strong><small>{s.minWeeks} semaines minimum{s.base ? ` · ${s.base}` : ''}</small></div>
        </li>)}
      </ol>
      {hasPlayer && !advice && <PTAssessmentSummary data={data} go={go}/>}
      <section className="stack-sm"><h3>Par où commencer ?</h3>
        <PTChips value={start} onChange={setStart} options={BP.steps.map(s => ({value:s.id, label:`Étape ${s.id}`}))}/>
        {advice && <p className="notice">Ton bilan conseille l’étape {advice.step}. {advice.reason}</p>}
        <p className="fine">{start === 1 ? 'Après une longue pause sans jouer, l’étape 1 est la bonne porte d’entrée. Si tu joues déjà en club (sauts, sprints), l’étape 3 te correspond mieux : ton bloc kiné garde le travail des tendons.' : 'Commencer plus loin suppose que tu réussis déjà les critères des étapes précédentes. Tu pourras revenir en arrière à tout moment.'}</p>
      </section>
      <PTButton primary onClick={() => update(s => ({...s, pathway: AP.seedPathwayTests(BP.create({startStep:start}), s.athletic)}))}>Commencer le parcours<PTIcon name="arrow" size={18}/></PTButton>
      {(data.pathwayArchive || []).slice(-1).map(old => <button key={old.id} className="home-action" onClick={() => update(s => {const {stoppedAt, ...kept} = old; return {...s, pathway: BP.validatePathway(kept), pathwayArchive: (s.pathwayArchive || []).filter(x => x.id !== old.id)};})}><PTIcon name="refresh"/><span><strong>Reprendre mon parcours arrêté</strong><small>Étape {old.step} · {BP.stepById(old.step)?.name}, arrêté le {shortDate(old.stoppedAt)}</small></span><PTIcon name="arrow" size={18}/></button>)}
      <div className="home-options">
        <button className="home-action" onClick={() => go(data.program && data.program.status !== 'archived' ? 'program' : 'program-new')}><PTIcon name="weight"/><span><strong>Ma muscu</strong><small>{data.program && data.program.status !== 'archived' && window.PersonalPrograms ? `${window.PersonalPrograms.familyById(data.program.familyId)?.short || 'Programme'} · semaine ${window.PersonalPrograms.progressOf(data.program).currentWeek}/${data.program.weeks}` : 'Programme à côté du parcours, sans le doubler.'}</small></span><PTIcon name="arrow" size={18}/></button>
        <button className="home-action" onClick={() => go('skills')}><PTIcon name="court"/><span><strong>Mes skills basket</strong><small>{window.BasketSkills?.complete(data.skills) ? window.BasketSkills.summary(data.skills) : 'Dribble, tir, finition : questionnaire puis programme à ton niveau.'}</small></span><PTIcon name="arrow" size={18}/></button>
        <button className="home-action" onClick={() => go('basket-profile')}><PTIcon name="basket"/><span><strong>Mon jeu</strong><small>{window.BasketProfile?.complete(data.basketProfile) ? 'Forces, faiblesses et club renseignés.' : 'Questionnaire terrain : forces, faiblesses, club.'}</small></span><PTIcon name="arrow" size={18}/></button>
        <button className="home-action" onClick={() => go('library')}><PTIcon name="book"/><span><strong>Tous les exercices</strong><small>{PT.allExercises(data).length + (window.BasketSkills?.drills.length || 0)} exercices, filtrables par muscle, matériel, soin et skills basket.</small></span><PTIcon name="arrow" size={18}/></button>
        <button className="home-action" onClick={() => go('profile')}><PTIcon name="bench"/><span><strong>Mon matériel</strong><small>{data.owned.length} équipement{data.owned.length > 1 ? 's' : ''} · gilet lesté et disques slide disponibles.</small></span><PTIcon name="arrow" size={18}/></button>
      </div>
    </div></>;
}

// Lot 31 : recommencer le programme en cours au jour 1, sans toucher au profil. Utilisé dans le parcours et dans « Moi ».
function PTRestartProgram({data,update,notify,go}) {
  const SPx=window.SeasonPlan;
  const [asking,setAsking]=usePTState(false);
  if(!SPx||!SPx.restart||!(data.pathway||data.program||data.seasonPlan))return null;
  const scope=SPx.restartScope(data),live=data.draft?.status==='active';
  const run=()=>{update(s=>SPx.restart(s,PT.dateKey()));setAsking(false);notify('Programme recommencé au jour 1. Ton profil, tes tests et ton historique sont gardés.');go('today');};
  return asking
    ?<div className="notice warning stack-sm restart-confirm" role="alert"><p><strong>Recommencer au jour 1 ?</strong> {scope.join(', ')}.</p><p className="fine">Gardés : ton profil, ton bilan, tes questionnaires, tes tests, ton matériel et ton historique de séances.{live?' Ta séance en cours est gardée.':''}</p>
      <div className="button-row"><PTButton danger className="btn danger solid" onClick={run}><PTIcon name="restart" size={18}/>Oui, recommencer</PTButton><PTButton quiet onClick={()=>setAsking(false)}>Annuler</PTButton></div></div>
    :<button className="home-action restart-action" onClick={()=>setAsking(true)}><PTIcon name="restart"/><span><strong>Recommencer au jour 1</strong><small>Le programme repart de zéro. Ton profil reste.</small></span><PTIcon name="arrow" size={18}/></button>;
}
function PTPathway({data,update,go,notify}) {
  const p = data.pathway;
  const [minutes,setMinutes] = usePTState(0);
  const [stopping,setStopping] = usePTState(false);
  const [confirm,setConfirm] = usePTState(null);
  const [error,setError] = usePTState('');
  if (!p) return <PTPathwayIntro data={data} update={update} go={go}/>;

  const step = BP.stepById(p.step), status = BP.weekStatus(p), gate = BP.gate(PT, data, p);
  const next = BP.stepById(p.step + 1);
  const launch = key => {
    if (data.draft?.status === 'active' && confirm !== key) { setConfirm(key); return; }
    const base = BP.sessionPlan(PT, JP, data, p, key, {minutes: minutes || undefined});
    const plan = typeof ptDayAdjust === 'function' ? ptDayAdjust(data, base) : base;
    if (plan.error) { setError(plan.error); return; }
    setConfirm(null); setError('');
    update(s => ({...s, draft: plan}));
    go('preview');
  };

  // Lot 41 : une seule vérité. La semaine affichée ici est celle du planning, la même que l'accueil. Avant, le Plan conseillait
  // « la prochaine séance A/B/C non faite » pendant que l'accueil lançait la séance du jour du planning : deux programmes différents.
  const SPL = window.SeasonPlan, now = PT.dateKey();
  const week = SPL ? SPL.weekSchedule(data, now, now) : null;
  const ORDER = ['pathway','reset','muscu','vivacite','skills','shooting','cardio','warmup'];
  const sorted = d => d.items.filter(x => x.type !== 'care').sort((a,b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
  const todayDay = week ? week.days.find(d => d.date === now) : null;
  const todayLeft = todayDay ? sorted(todayDay).filter(x => x.status === 'planned') : [];
  const nextDay = week && !todayLeft.length ? week.days.find(d => d.date > now && sorted(d).some(x => x.status === 'planned')) : null;
  const launchItem = (item, day) => {
    if (item.type === 'muscu') { go('program'); return; }
    if (item.type === 'shooting') { go('shooting'); return; }
    if (data.draft?.status === 'active') { setError('Une séance est en cours : reprends-la ou termine-la avant d’en lancer une autre.'); return; }
    const plan = typeof ptCalendarPlan === 'function' ? ptCalendarPlan(data, item, day) : null;
    if (!plan || plan.error) { setError(plan?.error || 'Séance indisponible aujourd’hui.'); return; }
    setError(''); update(s => ({...s, draft: plan})); go('preview');
  };
  const dayName = d => d.date === now ? 'Aujourd’hui' : d.label;
  // Lot 55 : pourquoi la semaine a bougé (club, consigne médicale, séance placée malgré une règle, séance sans jour).
  const TLp = window.TrainingLoad, recNow = TLp && TLp.recovery ? TLp.recovery(data, now) : null;
  const adjustments = [...new Set([
    ...(recNow ? recNow.reasons : []),
    ...(week ? week.days.flatMap(d => d.items.filter(x => x.softWhy).map(x => `${d.label} : ${x.softWhy}`)) : []),
    ...(week ? week.days.flatMap(d => d.items.filter(x => x.forced && x.warning).map(x => `${d.label} · ${x.label} : ${x.warning}`)) : []),
    ...(week ? week.warnings : [])
  ])];
  return <><PTPageHead onBack={() => go('today')} eyebrow={`Étape ${step.id} sur ${BP.steps.length}${step.base ? ` · ${step.base}` : ''}`} title={`${step.name}.`}>{step.goal}</PTPageHead>
    <div className="stack-lg">
      <section className="stack plan-week">
        <div className="topline"><h2>Cette semaine</h2><span className="caption">Semaine {status.week} de l’étape · {status.sessions}/{status.needed} séances</span></div>
        <span className="mini-progress"><i style={{transform:`scaleX(${Math.min(1, status.sessions / status.needed)})`}}/></span>
        {data.draft?.status === 'active' && <button className="resume-workout" onClick={() => go('session')}><span><small>Séance en cours</small><strong>{data.draft.title}</strong></span><PTIcon name="arrow" size={18}/></button>}
        {todayDay && todayLeft.length > 0 && <article className="card stack-sm plan-today">
          <span className="caption">Aujourd’hui · comme sur l’accueil</span>
          {todayLeft.map((item, i) => <div key={item.key} className="plan-today-item">
            <div><strong>{item.label}</strong><small>~{item.minutes} min</small></div>
            <PTButton primary={i === 0} onClick={() => launchItem(item, todayDay)}>{i === 0 ? 'Lancer' : 'Ensuite'}<PTIcon name="arrow" size={18}/></PTButton>
          </div>)}
        </article>}
        {todayDay && !todayLeft.length && <article className="card stack-sm plan-today is-rest">
          <strong>{sorted(todayDay).some(x => x.status === 'done') ? 'Séance du jour faite.' : todayDay.club.match ? 'Jour de match.' : todayDay.club.practice ? 'Club ce soir.' : 'Repos aujourd’hui.'}</strong>
          <p className="fine">{nextDay ? `Prochaine séance : ${nextDay.label.toLowerCase()} · ${sorted(nextDay).filter(x => x.status === 'planned').map(x => x.label).join(' + ')}.` : 'Plus rien de prévu cette semaine.'} Envie de bouger quand même ? Une séance courte dans Extra.</p>
          <button className="text-button" onClick={() => go('extra')}>Ouvrir Extra →</button>
        </article>}
        {week && <ol className="plan-days" aria-label="Ma semaine">{week.days.map(d => {const items = sorted(d);
          return <li key={d.date} className={`plan-day${d.date === now ? ' is-today' : ''}`}>
            <span className="plan-day-name">{d.label.slice(0,3)}<small>{Number(d.date.slice(8))}</small></span>
            <span className="plan-day-items">{items.length ? items.map(x => <em key={x.key} className={`is-${x.status}`}>{x.status === 'done' && <PTIcon name="check" size={12}/>}{x.label}</em>) : <em className="is-rest">{d.club.match ? 'Match' : d.club.practice ? 'Club' : 'Repos'}</em>}{items.length > 0 && d.club.practice && <em className="is-club">+ club</em>}</span>
          </li>;})}</ol>}
        {adjustments.length > 0 && <div className="plan-adjust stack-sm"><h3>Ajustements cette semaine</h3><ul className="reason-list">{adjustments.map(a => <li key={a}>{a}</li>)}</ul></div>}
        <button className="text-button" onClick={() => go('calendar')}>Changer un jour ou ma semaine type →</button>
        {error && <p className="error" role="alert">{error}</p>}
        {/* Lot 47 : plus de lancement des séances A/B/C ici (hors planning). Un jour manqué : « Faire la séance d’un autre jour » dans le planning. */}
        <details className="disclosure"><summary>Les règles de l’étape</summary><div className="stack">
          <ul className="reason-list"><li>Trois séances par semaine{step.days.length === 2 ? ' (deux à cette étape)' : ''}. Au moins un jour entre deux séances de jambes.</li>{step.rules.map(r => <li key={r}>{r}</li>)}</ul>
        </div></details>
      </section>

      {p.step === BP.steps.length && <PTPathwayLadder data={data} update={update} go={go} notify={notify}/>}

      <section className="stack">
        <h2>{gate.last ? 'Pour boucler le parcours' : `Pour passer à l’étape ${next.id}`}</h2>
        <div className="step-track pathway-track" aria-label={`Étape ${p.step} sur ${BP.steps.length}`}>{BP.steps.map(s => <span key={s.id} className={s.id <= p.step ? 'done' : ''}/>)}</div>
        <ul className="criteria-list">{gate.criteria.map(c => <li key={c.id} className={c.ok ? 'is-ok' : ''}>
          <span className="criteria-mark"><PTIcon name={c.ok ? 'check' : 'clock'} size={16}/></span>
          <div><strong>{c.label}</strong><small>{c.detail}</small></div>
          {BP.tests[c.id] && !['pain','ladder'].includes(c.id) && <button className="chip" onClick={() => go('pathway-test', c.id)}>{BP.latest(p, c.id) ? 'Remesurer' : 'Mesurer'}</button>}
        </li>)}</ul>
        {gate.ready && !gate.last && <PTButton primary onClick={() => {update(s => ({...s, pathway: BP.advance(s.pathway)})); notify(`Étape ${next.id} débloquée : ${next.name}.`); ptScrollTo(0,0);}}>Passer à l’étape {next.id} · {next.name}<PTIcon name="arrow" size={18}/></PTButton>}
        {gate.ready && gate.last && <p className="notice">Parcours bouclé. Garde deux séances de renforcement par semaine pendant la saison : c’est ce qui évite la blessure suivante.</p>}
        <p className="fine">{!gate.ready && 'Pas de limite de temps : les semaines en plus servent à consolider. '}Repères d’entraînement, pas des normes médicales.</p>
        <div className="home-options"><PTAssessmentSummary data={data} go={go}/></div>
      </section>

      <section className="stack"><h2>Tes outils</h2>
        <PTPlanArsenal data={data} go={go} update={update} notify={notify}/>
      </section>

      <details className="disclosure plan-manage"><summary>Gérer le parcours</summary><div className="stack">
        <div className="home-options">
          {p.step > 1 && <button className="home-action" onClick={() => {update(s => ({...s, pathway: BP.stepBack(s.pathway)})); notify('Retour à l’étape précédente. Tes séances et tes tests sont conservés.');}}><PTIcon name="back"/><span><strong>Revenir à l’étape {p.step - 1}</strong><small>Après une douleur ou une coupure.</small></span><PTIcon name="arrow" size={18}/></button>}
          <PTRestartProgram data={data} update={update} notify={notify} go={go}/>
        </div>
        <div className="stack-sm pathway-jump"><strong>Aller directement à une autre étape</strong>
          <p className="fine">Tu joues déjà en club ? Saute les étapes que le terrain a validées. Tout est gardé.</p>
          <div className="chips">{BP.steps.filter(s => s.id !== p.step).map(s => <button key={s.id} className="chip" onClick={() => {update(st => ({...st, pathway: BP.jumpTo(st.pathway, s.id)})); notify(`Étape ${s.id} · ${s.name} : c’est parti.`); ptScrollTo(0,0);}}>Étape {s.id} · {s.short}</button>)}</div>
        </div>
        {stopping
          ? <div className="notice warning stack-sm"><p>Arrêter le parcours ? Il est archivé avec tes tests et ton avancement : tu pourras le reprendre à la même étape. Tes séances restent dans l’historique.</p>
              <PTButton danger onClick={() => {update(s => ({...s, pathway:null, pathwayArchive:[...(s.pathwayArchive || []), {...s.pathway, stoppedAt: PT.dateKey()}].slice(-10), draft: s.draft?.source === 'pathway' && s.draft.status !== 'active' ? null : s.draft})); notify('Parcours arrêté et archivé.'); go('today');}}>Oui, arrêter le parcours</PTButton>
              <PTButton quiet onClick={() => setStopping(false)}>Continuer le parcours</PTButton></div>
          : <PTButton danger onClick={() => setStopping(true)}><PTIcon name="close" size={18}/>Arrêter le parcours</PTButton>}
      </div></details>
    </div></>;
}

function PTPathwayLadder({data,update,go,notify}) {
  const p = data.pathway, level = BP.ladderLevel(p);
  const pendingIndex = p.ladder.findIndex(x => x.nextDay === null);
  const current = BP.ladder.find(r => r.id === level + 1);
  return <section className="stack"><h2>Paliers de jeu</h2>
    <p className="fine">Un palier est validé quand le lendemain est calme. Sinon, on reste au même palier.</p>
    <ol className="step-list">{BP.ladder.map(r => <li key={r.id} className={r.id <= level ? 'is-done' : r.id === level + 1 ? 'is-current' : ''}>
      <span className="step-num">{r.id <= level ? <PTIcon name="check" size={15}/> : r.id}</span><div><strong>{r.label}</strong><small>{r.hint}</small></div></li>)}</ol>
    {pendingIndex >= 0 ? <div className="card stack-sm"><strong>Et le lendemain de « {BP.ladder.find(r => r.id === p.ladder[pendingIndex].rung).label} » ?</strong>
      <PTChoices value={null} options={[{value:'ok',label:'Rien de spécial'},{value:'worse',label:'Une douleur est apparue'}]} onChange={v => {
        update(s => ({...s, pathway: BP.rungFeedback(s.pathway, pendingIndex, v)}));
        if (v === 'worse') { notify('Palier non validé. Signale la zone : les séances s’adapteront.'); go('symptoms'); } else notify('Palier validé.');
      }}/></div>
    : current && <PTButton onClick={() => {update(s => ({...s, pathway: BP.recordRung(s.pathway, current.id)})); notify('Palier noté. Dis-nous demain comment ça va.');}}>J’ai fait : {current.label}</PTButton>}
  </section>;
}

// Saisie d'une mesure, partagée par le parcours et le bilan athlétique.
const ptBlankTest = {left:'', right:'', value:'', best:'', last:''};
function ptTestValues(t, form) {
  const num = v => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) < 10000;
  if (t.unit === 'check') return {values: t.sides ? {left: form.left === true, right: form.right === true} : {value: form.value === true}};
  if (t.unit === 'rsa') return !num(form.best) || !num(form.last) || Number(form.best) <= 0 ? {error: 'Indique le meilleur et le dernier temps.'} : {values: {best: Number(form.best), last: Number(form.last)}};
  if (t.sides) return !num(form.left) || !num(form.right) ? {error: 'Indique une valeur pour chaque côté.'} : {values: {left: Number(form.left), right: Number(form.right)}};
  return !num(form.value) ? {error: 'Indique une valeur.'} : {values: {value: Number(form.value)}};
}
function PTTestForm({test: t, form, set}) {
  const unit = t.unit === 'check' || t.unit === 'rsa' ? '' : ` (${t.unit})`;
  return <>
    {t.unit === 'check' && <div className="stack-sm">
      {t.sides ? ['left','right'].map(side => <label key={side} className="check-label"><input type="checkbox" checked={form[side] === true} onChange={e => set(side, e.target.checked)}/>{side === 'left' ? 'Jambe gauche' : 'Jambe droite'} : réussi proprement, sans douleur</label>)
        : <label className="check-label"><input type="checkbox" checked={form.value === true} onChange={e => set('value', e.target.checked)}/>Réussi proprement, sans douleur</label>}
    </div>}
    {t.unit === 'rsa' && <div className="form-grid"><PTField label="Meilleur sprint (s)" type="number" step="0.01" inputMode="decimal" value={form.best} onChange={e => set('best', e.target.value)}/><PTField label="Dernier sprint (s)" type="number" step="0.01" inputMode="decimal" value={form.last} onChange={e => set('last', e.target.value)}/></div>}
    {!['check','rsa'].includes(t.unit) && (t.sides
      ? <div className="form-grid"><PTField label={`Gauche${unit}`} type="number" step="0.1" inputMode="decimal" value={form.left} onChange={e => set('left', e.target.value)}/><PTField label={`Droite${unit}`} type="number" step="0.1" inputMode="decimal" value={form.right} onChange={e => set('right', e.target.value)}/></div>
      : <PTField label={`Résultat${unit}`} type="number" step="0.01" inputMode="decimal" value={form.value} onChange={e => set('value', e.target.value)}/>)}
  </>;
}

// Lot 55 : consignes de ton kiné ou médecin. Elles passent avant le coach : ce qu'elles interdisent sort de toutes les séances,
// et on ne passe pas d'étape tant qu'elles courent. Rien n'est déduit ni diagnostiqué : tu recopies ce qu'on t'a dit.
function PTRestrictions({data,update,notify}){
  const r=data.restrictions||{};
  const [form,setForm]=usePTState({noImpact:!!r.noImpact,noHeavyLegs:!!r.noHeavyLegs,until:r.until||'',note:r.note||''});
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const active=window.TrainingLoad?.restrictions?.(data,PT.dateKey());
  const save=()=>{const next=form.noImpact||form.noHeavyLegs?{noImpact:form.noImpact,noHeavyLegs:form.noHeavyLegs,until:form.until||null,note:form.note.trim(),date:PT.dateKey()}:null;
    update(s=>({...s,restrictions:next}));notify(next?'Consigne enregistrée : tes séances la respectent dès maintenant.':'Consigne retirée.');};
  return <section className="stack restrictions" aria-labelledby="restr-title"><h2 id="restr-title">Consignes de mon kiné ou médecin</h2>
    <p className="fine">Ce que ton professionnel de santé t’a demandé d’éviter. L’app le retire de toutes tes séances et ne te fait pas changer d’étape tant que la consigne court.</p>
    {active&&<p className="notice warning">{active.why}</p>}
    <label className="check-label"><input type="checkbox" checked={form.noImpact} onChange={e=>set('noImpact',e.target.checked)}/>Pas de sauts, de sprints ni de course</label>
    <label className="check-label"><input type="checkbox" checked={form.noHeavyLegs} onChange={e=>set('noHeavyLegs',e.target.checked)}/>Pas de charge lourde sur les jambes (squat, soulevé de terre, fentes chargées)</label>
    <PTField label="Jusqu’au (facultatif)" type="date" value={form.until} onChange={e=>set('until',e.target.value)}/>
    <PTField label="Sa consigne, avec tes mots (facultatif)" maxLength="400" value={form.note} placeholder="Ex. : pas de sauts pendant 2 semaines, vélo autorisé" onChange={e=>set('note',e.target.value)}/>
    <PTButton primary onClick={save}>{form.noImpact||form.noHeavyLegs?'Enregistrer la consigne':r.noImpact||r.noHeavyLegs?'Retirer la consigne':'Enregistrer'}</PTButton>
    <p className="fine">Rehaab ne remplace pas ton professionnel de santé : en cas de doute, sa consigne passe avant l’app.</p>
  </section>;
}

// Lot 55 : conditions d'une mesure comparable, et le jour qui convient (ou pas) pour les sauts et les sprints.
const PT_IMPACT_TESTS=['hop','hopquality','sprint10','shuttle','rsa','landingq','vertical','broad','sprint5','run17','pogoq'];
const PT_SOFT_TESTS=['bridge','calf','sideplank','kneewall'];
function ptTestDay(data){
  const TL=window.TrainingLoad,now=PT.dateKey();
  const rec=TL&&TL.recovery?TL.recovery(data,now):null,c=TL?TL.club(data,now):{any:false};
  const pains=PT.activeSymptoms(data).filter(s=>['knee','hip','ankle','back'].includes(s.region)&&Number(s.severity)>=3);
  if(rec&&rec.medical&&rec.medical.noImpact)return {ok:false,why:rec.medical.why};
  if(pains.length)return {ok:false,why:`Douleur ${pains.map(s=>`${PT.regions[s.region].toLowerCase()} ${s.severity}/10`).join(', ')} : pas de sauts ni de sprints tant qu’elle est là.`};
  if(rec&&rec.level==='reduced')return {ok:false,why:`${rec.reasons[0]} Une mesure faite fatigué sous-estime ton niveau.`};
  if(rec&&rec.streak>=3)return {ok:false,why:`${rec.streak} jours de club d’affilée : tes jambes ne sont pas fraîches, la mesure serait faussée.`};
  if(c.any)return {ok:false,later:true,why:c.match?'Match aujourd’hui : mesure un autre jour.':'Club ce soir : mesure plutôt un jour sans club, après une nuit de récupération.'};
  return {ok:true};
}
function PTTestConditions({data,impact,go}){
  const day=impact?ptTestDay(data):{ok:true},BPx=window.BasketPathway;
  return <section className="stack-sm test-conditions" aria-label="Conditions de la mesure">
    {!day.ok&&<div className="notice warning stack-sm"><strong>{day.later?'Pas le bon jour pour ce test.':'Test déconseillé aujourd’hui.'}</strong><span>{day.why}</span>
      {go&&BPx&&<><span className="fine">Sans impact à la place :</span><div className="chips">{PT_SOFT_TESTS.filter(id=>BPx.tests[id]).map(id=><button key={id} className="chip" onClick={()=>go('pathway-test',id)}>{BPx.tests[id].label}</button>)}</div></>}</div>}
    <details className="disclosure"><summary>Pour une mesure comparable</summary><ul className="reason-list">
      <li>Échauffé 10 min avant (l’échauffement « Avant entraînement » convient).</li>
      <li>Mêmes conditions que la dernière fois : même surface, mêmes chaussures, même moment de la journée.</li>
      <li>2 à 3 essais, le meilleur compte ; récupère 1 à 2 min entre deux.</li>
      <li>Arrête dès qu’une douleur se réveille : la mesure attendra.</li></ul></details>
  </section>;
}

function PTPathwayTest({data,update,go,notify,id}) {
  const t = BP.tests[id], p = data.pathway;
  const [form,setForm] = usePTState(ptBlankTest);
  const [error,setError] = usePTState('');
  if (!t || !p) return <><PTPageHead onBack={() => go('pathway')} title="Test introuvable."/><PTButton primary onClick={() => go('pathway')}>Revenir au parcours</PTButton></>;
  const history = (p.tests[id] || []).slice().reverse();
  const set = (k,v) => setForm(f => ({...f, [k]: v}));
  const save = () => {
    const {values, error} = ptTestValues(t, form);
    if (error) { setError(error); return; }
    update(s => ({...s, pathway: BP.recordTest(s.pathway, id, values)}));
    const result = BP.evaluate(id, {...values}, BP.recordTest(p, id, values));
    notify(result.ok ? 'Critère validé.' : 'Mesure enregistrée. Pas encore le repère : on continue.');
    go('pathway');
  };
  return <><PTPageHead onBack={() => go('pathway')} eyebrow="Critère de passage" title={`${t.label}.`}>{t.why}</PTPageHead>
    <div className="stack-lg">
      <PTTestConditions data={data} impact={PT_IMPACT_TESTS.includes(id)} go={go}/>
      <ol className="instruction-list">{t.how.map(line => <li key={line}>{line}</li>)}</ol>
      {t.target && <p className="notice">Repère : {t.target}.</p>}
      <PTTestForm test={t} form={form} set={set}/>
      {error && <p className="error" role="alert">{error}</p>}
      <PTButton primary onClick={save}>Enregistrer la mesure<PTIcon name="check" size={18}/></PTButton>
      {history.length > 0 && <section className="stack-sm"><h3>Mesures précédentes</h3>
        <ul className="criteria-list">{history.slice(0, 6).map((r,i) => {const ev = BP.evaluate(id, r, {tests:{[id]: (p.tests[id] || []).slice(0, (p.tests[id] || []).length - i)}});
          return <li key={i} className={ev.ok ? 'is-ok' : ''}><span className="criteria-mark"><PTIcon name={ev.ok ? 'check' : 'clock'} size={16}/></span><div><strong>{shortDate(r.date)}</strong><small>{ev.detail}</small></div></li>;})}</ul>
      </section>}
    </div></>;
}

// Hub Plan (lot 15) : tout ce qui se lance ou se règle autour du parcours, en tuiles photo.
function PTPlanArsenal({data,go,update,notify}){
  const PPR=window.PersonalPrograms,prog=data.program&&data.program.status!=='archived'?data.program:null,SK=window.BasketSkills,C=window.BasketProfile;
  const SP=window.SeasonPlan,phase=SP?SP.build(data).current:null;
  const tests=data.pathway?Object.values(data.pathway.tests||{}).reduce((n,l)=>n+(l||[]).length,0):0;
  return <div className="image-grid plan-arsenal">
    {/* Lot 47 : Plan garde la force et les tests. Skills et tir sont dans Extra, le plan de saison dans le planning. */}
    {/* Lot 41 : planning (lien plus haut), abdos (dans Extra) et poids (dans Moi) quittent les outils ; la muscu à côté n'apparaît que si elle existe déjà. */}
    {prog&&<PTImageTile photo={ptHub('muscu')} title="Ma muscu" text={prog&&PPR?`${PPR.familyById(prog.familyId)?.short||'Programme'} · semaine ${PPR.progressOf(prog).currentWeek}/${prog.weeks}`:'Programme à côté du parcours, sans le doubler.'} onClick={()=>go(prog?'program':'program-new')}/>}
    <PTImageTile photo={ptHub('tests')} badge={tests?`${tests} mesure${tests>1?'s':''}`:null} title="Mesurer ma détente et mes tests" text="Saut, sprint, RSI : un mur, un mètre ou une vidéo." onClick={()=>go('bilan','tests')}/>
    <PTImageTile photo={ptHub('library')} title="Tous les exercices" text={`${PT.allExercises(data).length+(window.BasketSkills?.drills.length||0)} mouvements, filtres basket.`} onClick={()=>go('library')}/>
  </div>;
}
