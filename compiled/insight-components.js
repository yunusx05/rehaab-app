/* Carte « Ta séance du jour » et mesure vidéo au ralenti. Réutilise les composants de personal-app.jsx. */

// Lot 19 : ce qui a été fait aujourd'hui, validé noir sur blanc en haut de l'accueil (séances de l'app, pas les activités saisies à la main).
function PTDoneToday({
  data,
  go
}) {
  const today = PT.dateKey(),
    done = data.sessions.filter(s => s.date === today && s.source !== 'external' && !s.hipRoutine);
  if (!done.length) return null;
  const last = done[done.length - 1],
    sets = done.reduce((n, s) => n + Object.values(s.entries || {}).flat().filter(r => r.done && !r.pain).length, 0),
    minutes = Math.round(done.reduce((n, s) => n + (Number(s.minutes) || 0), 0));
  return /*#__PURE__*/React.createElement("section", {
    className: "done-today sport-reveal",
    "aria-label": "S\xE9ance du jour valid\xE9e"
  }, /*#__PURE__*/React.createElement("span", {
    className: "done-today-check"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "check",
    size: 26
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("small", null, done.length > 1 ? `${done.length} séances validées aujourd’hui` : 'Séance du jour validée'), /*#__PURE__*/React.createElement("strong", null, last.title), /*#__PURE__*/React.createElement("span", {
    className: "fine"
  }, minutes, " min \xB7 ", sets, " s\xE9ries", last.effort ? ` · effort ${last.effort}/10` : '', last.partial ? ' · partielle' : '')), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => go('history', last.id)
  }, "Voir le d\xE9tail"));
}

// Lot 51 : le lendemain d'un club (ou d'un match), une question en un geste. Intense = séance du jour allégée, avec la raison.
// Sans réponse, rien ne change. La réponse se corrige dans le bilan « Quelque chose ne va pas ».
function PTClubFeel({
  data,
  update,
  notify
}) {
  const TL = window.TrainingLoad;
  if (!TL || !TL.recovery) return null;
  const rec = TL.recovery(data, PT.dateKey());
  if (!rec.ask) return null;
  const what = rec.yesterday.match ? 'Le match d’hier' : 'Le club d’hier';
  const answer = feel => {
    update(s => ({
      ...s,
      clubLog: TL.setClubFeel(s, rec.ask, feel)
    }));
    notify(feel === 'hard' ? 'Noté : ta séance du jour est allégée.' : feel === 'light' ? 'Noté : séance prévue, sans changement.' : 'Noté : séance prévue.');
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "club-feel",
    role: "group",
    "aria-label": `${what} ?`
  }, /*#__PURE__*/React.createElement("span", null, what, " ?"), /*#__PURE__*/React.createElement("div", {
    className: "club-feel-options"
  }, [['light', 'Léger'], ['normal', 'Normal'], ['hard', 'Intense']].map(([v, l]) => /*#__PURE__*/React.createElement("button", {
    key: v,
    type: "button",
    className: "chip",
    onClick: () => answer(v)
  }, l))));
}

// Lot 57 : club annulé (en cours ou à venir) : rappel sur l'accueil, et retour en arrière en un geste.
function PTClubPauseNote({
  data,
  update,
  notify
}) {
  const SPL = window.SeasonPlan,
    now = PT.dateKey(),
    pause = SPL && SPL.clubPause ? SPL.clubPause(data, now) : null;
  if (!pause) return null;
  return /*#__PURE__*/React.createElement("p", {
    className: "rain-note club-pause-note"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "today",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, pause.text), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => {
      update(s => SPL.resumeClub(s, now));
      notify('Le club reprend : ton planning est remis comme avant.');
    }
  }, "Le club reprend"));
}

// Lot 70 : déplacement en cours ou dans les 7 jours : rappel, réglage, et retour à la normale en un geste.
function PTTripNote({
  data,
  update,
  go,
  notify
}) {
  const SPL = window.SeasonPlan,
    now = PT.dateKey(),
    trip = SPL && SPL.tripNext ? SPL.tripNext(data, now) : null;
  if (!trip || PT.dayDiff(trip.from, now) > 7) return null;
  const running = trip.from <= now;
  const stop = () => {
    update(s => ({
      ...s,
      calendar: SPL.endTrip(s, now),
      draft: s.draft?.status === 'active' ? s.draft : null
    }));
    notify('Tes séances reviennent comme avant.');
  };
  return /*#__PURE__*/React.createElement("p", {
    className: "rain-note trip-note"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "pin",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, SPL.tripText(trip, now)), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => go('mishap', 'trip')
  }, "Modifier"), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: stop
  }, running ? 'Je suis de retour' : 'Annuler'));
}

// Lot 59 : jour manqué. Une seule séance montrée (la plus récente) : la faire aujourd'hui, en 10 min, plus tard, ou la laisser.
// Dans la semaine on déplace ; d'une semaine à l'autre on ne cumule pas.
function ptReserveCard(data, now) {
  const SPL = window.SeasonPlan;
  // Lot 64 : une séance préparée mais pas commencée ne cache plus la séance manquée (seulement la force, pour ne pas empiler les cartes).
  const ready = data.draft;
  if (!SPL || !SPL.reserve || ready?.status === 'active' || PT.safety(data).blocked) return [];
  if ((SPL.validateCalendar(data.calendar) || {}).reserveHidden === now) return [];
  if ((data.sessions || []).some(s => s.date === now && !['external', 'warmup', 'rehab', 'recovery'].includes(s.source))) return [];
  return SPL.reserve(data, now).filter(e => !ready || e.item.physical);
}
function PTReserve({
  data,
  update,
  go,
  notify
}) {
  const [ask, setAsk] = usePTState(null);
  const SPL = window.SeasonPlan,
    now = PT.dateKey(),
    list = ptReserveCard(data, now),
    e = list[0];
  if (!e) return null;
  const r = SPL.placeReserve(data, e.key, now, now);
  if (!r.ok) return null;
  const later = e.origin === 'last-week' ? null : SPL.laterDay(data, e.key, now),
    tired = SPL.missedStreak(data, now) >= 2;
  const ago = PT.dayDiff(now, e.date),
    day = ago === 0 ? 'Aujourd’hui' : ago === 1 ? 'Hier' : SPL.DAYS[SPL.weekday(e.date)];
  const run = mini => {
    const next = {
        ...data,
        calendar: r.calendar
      },
      dayObj = SPL.weekSchedule(next, now, now).days.find(d => d.date === now),
      item = dayObj?.items.find(x => x.key === e.key) || {
        ...e.item,
        date: now
      };
    if (!mini && item.type === 'muscu' && !item.trip) {
      update(s => ({
        ...s,
        calendar: r.calendar
      }));
      go('program');
      return;
    }
    const plan = mini ? ptMiniPlan(next, item, dayObj) : ptCalendarPlan(next, item, dayObj);
    if (!plan || plan.error) {
      notify(plan?.error || 'Séance indisponible aujourd’hui.');
      return;
    }
    update(s => ({
      ...s,
      calendar: r.calendar,
      draft: plan
    }));
    go('preview');
    notify(r.why);
  };
  const start = kind => {
    if (r.warning) {
      setAsk(kind);
      return;
    }
    run(kind === 'mini');
  };
  const full = /*#__PURE__*/React.createElement(PTButton, {
    key: "full",
    primary: !tired,
    onClick: () => start('full')
  }, "La faire aujourd\u2019hui", !tired && /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }));
  const short = /*#__PURE__*/React.createElement(PTButton, {
    key: "mini",
    primary: tired,
    onClick: () => start('mini')
  }, "Version 10 min", tired && /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }));
  return /*#__PURE__*/React.createElement("section", {
    className: "reserve-card",
    "aria-labelledby": "reserve-title"
  }, /*#__PURE__*/React.createElement("p", {
    className: "reserve-when"
  }, e.origin === 'kept' ? `${day}, séance reportée.` : `${day}, pas de séance.`, list.length > 1 && /*#__PURE__*/React.createElement("span", null, " +", list.length - 1, " en r\xE9serve")), /*#__PURE__*/React.createElement("h2", {
    id: "reserve-title"
  }, ptCleanTitle(e.label), " t\u2019attend."), (r.shifted.length > 0 || tired) && /*#__PURE__*/React.createElement("p", {
    className: "reserve-note"
  }, tired ? '10 minutes suffisent pour repartir. ' : '', r.shifted.map(x => {
    const who = x.from === now ? 'Celle d’aujourd’hui' : ptCleanTitle(x.label);
    return x.to ? `${who} passe à ${x.day}.` : `${who} attend en réserve.`;
  }).join(' ')), ask ? /*#__PURE__*/React.createElement("div", {
    className: "notice warning stack-sm",
    role: "alert"
  }, /*#__PURE__*/React.createElement("p", null, r.warning, " La faire quand m\xEAme ?"), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => run(ask === 'mini')
  }, "Oui, aujourd\u2019hui"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => setAsk(null)
  }, "Non"))) : /*#__PURE__*/React.createElement("div", {
    className: "reserve-actions"
  }, tired ? [short, full] : [full, short]), /*#__PURE__*/React.createElement("details", {
    className: "reserve-more"
  }, /*#__PURE__*/React.createElement("summary", null, "Autres choix"), /*#__PURE__*/React.createElement("div", null, later && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => {
      const x = SPL.placeReserve(data, e.key, later.date, now);
      if (x.ok) update(s => ({
        ...s,
        calendar: x.calendar
      }));
      notify(x.why);
    }
  }, "Plus tard : ", later.label), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => {
      update(s => ({
        ...s,
        calendar: SPL.hideReserve(s, now)
      }));
      notify('Gardée en réserve : je te la repropose demain.');
    }
  }, "Garder en r\xE9serve"), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => {
      update(s => ({
        ...s,
        calendar: SPL.dropReserve(s, e)
      }));
      notify('C’est noté. On continue avec la suite.');
    }
  }, "Laisser tomber"))));
}
function PTTodayPlan({
  data,
  update,
  go,
  notify
}) {
  const plan = PT.todayPlan(data),
    BP = window.BasketPathway,
    JP = window.PlayerProfile,
    p = data.pathway;
  const launch = draft => {
    if (data.draft?.status === 'active') {
      go('session');
      notify('Ta séance en cours est conservée.');
      return;
    }
    if (!draft || draft.error) {
      notify(draft?.error || 'Séance indisponible aujourd’hui.');
      return;
    }
    if (typeof ptDayAdjust === 'function') draft = ptDayAdjust(data, draft);
    update(s => ({
      ...s,
      draft
    }));
    go('preview');
  };
  const quick = (focus, minutes) => {
    if (data.draft?.status === 'active') {
      go('session');
      notify('Ta séance en cours est conservée.');
      return;
    }
    const check = {
      ...data.checkIn,
      date: PT.dateKey(),
      equipment: ptGear(data).owned,
      minutes,
      focus,
      motivation: 'normal',
      energy: data.checkIn.date === PT.dateKey() ? data.checkIn.energy : 'normal'
    };
    const draft = PT.generate(data, check);
    if (draft.error) {
      notify(draft.error);
      return;
    }
    update(s => ({
      ...s,
      checkIn: check,
      draft
    }));
    go('preview');
  };
  // Séance du parcours : la prochaine séance prévue de la semaine, lancée directement.
  let next = null;
  if (p && BP) {
    const step = BP.stepById(p.step),
      status = BP.weekStatus(p),
      day = step.days.find(d => d.key === status.next);
    if (day) next = {
      step,
      status,
      day,
      plan: ptTripPlan(data, {
        type: 'pathway',
        day: day.key
      }) || BP.sessionPlan(PT, JP, data, p, day.key)
    };
  }
  const ready = next && !next.plan.error;
  const PPR = window.PersonalPrograms,
    prog = data.program && data.program.status === 'active' ? data.program : null;
  const muscu = PPR && prog ? {
    progress: PPR.progressOf(prog),
    family: PPR.familyById(prog.familyId)
  } : null;
  const RW = window.RehabWarmup;
  const actions = {
    symptoms: ['Faire le point', () => go('symptoms')],
    warmup: ['Lancer l’échauffement', () => RW && typeof rwLaunch === 'function' ? rwLaunch({
      data,
      update,
      go,
      notify
    }, s => RW.warmupPlan(PT, JP, s, RW.warmups[0].id)) : go('today')],
    rehab: ['Trouver mon protocole', () => go('rehab')],
    mobility: ['10 min de mobilité', () => quick('mobility', 15)],
    session: [plan.kind === 'light' ? 'Séance légère · 20 min' : 'Préparer ma séance', () => plan.kind !== 'light' && data.player?.position && JP ? launch(JP.dailyBody(PT, ptGear(data), {
      minutes: 30
    })) : quick('muscle', plan.kind === 'light' ? 20 : 30)],
    pathway: [ready ? 'Préparer ma séance' : 'Ouvrir mon parcours', () => ready ? launch(next.plan) : go('pathway')],
    // Programme muscu : le check-in de forme du programme fixe la version du jour (jambes protégées si la semaine l'exige).
    skills: ['Lancer ma séance skills', () => typeof ptSkillsLaunch === 'function' ? ptSkillsLaunch({
      data,
      update,
      go,
      notify
    }, {
      light: !!plan.light
    }) : go('skills')],
    program: [muscu ? 'Préparer ma séance muscu' : 'Créer ma muscu', () => muscu ? go('program-checkin', `${muscu.progress.currentWeek}:${muscu.progress.nextDay}`) : go('program-new')]
  };
  const [label, run] = actions[plan.action] || actions.session;
  const showPathway = plan.action === 'pathway' && next;
  const [mishap, setMishap] = usePTState(false);
  // Imprévu : la séance prévue au planning aujourd'hui est annulée ou reportée en un geste, et peut être rétablie dans la journée.
  const SPL = window.SeasonPlan,
    now = PT.dateKey();
  const TLx = window.TrainingLoad,
    rec = TLx && TLx.recovery ? TLx.recovery(data, now) : null;
  const excused = SPL ? SPL.excusedToday(data, now) : null;
  const plannedToday = SPL && !excused && plan.kind !== 'blocked' ? (SPL.weekSchedule(data, now, now).days.find(d => d.date === now)?.items || []).filter(x => x.status === 'planned') : [];
  // Programme du jour (lot 24) : tout ce que le calendrier prévoit aujourd'hui, lisible sans ouvrir le calendrier.
  const dayObj = SPL && plan.kind !== 'blocked' ? SPL.weekSchedule(data, now, now).days.find(d => d.date === now) : null;
  // Lot 41 : même ordre que le Plan : frais d'abord (vivacité), le ballon ensuite, le cardio à la fin.
  const DAY_ORDER = ['pathway', 'reset', 'muscu', 'vivacite', 'skills', 'shooting', 'cardio', 'flush', 'iso', 'warmup'];
  const dayItems = (dayObj?.items || []).filter(x => x.type !== 'care').sort((a, b) => DAY_ORDER.indexOf(a.type) - DAY_ORDER.indexOf(b.type));
  // Lot 25 : le calendrier est la référence. Si une séance y est prévue aujourd'hui, le titre et le bouton la suivent (avant : l'accueil calculait sa propre séance et pouvait dire « skills » quand le planning disait « muscu »).
  // Lot 41 : un jour de terrain, la vivacité (vitesse, appuis) passe avant le ballon : elle demande d'être frais. Le cardio reste à la fin.
  // Lot 46 : le cardio et l'échauffement avant le club peuvent être la séance du jour (une seule séance par jour).
  const ORDER = ['pathway', 'muscu', 'vivacite', 'skills', 'shooting', 'cardio', 'flush', 'iso', 'warmup'];
  // Choix de Yunus : quand le parcours est la séance du jour, l'accueil lance celle du parcours, pas la « Remise en route » du calendrier.
  const calPrimary = ['train', 'light'].includes(plan.kind) ? [...dayItems].filter(x => x.status === 'planned' && ORDER.includes(x.type) && !(showPathway && x.type === 'reset')).sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type))[0] || null : null;
  const calAction = !calPrimary ? null : {
    muscu: ['Préparer ma séance muscu', calPrimary.trip ? null : actions.program[1]],
    skills: ['Lancer ma séance skills', null],
    pathway: ['Préparer ma séance', null],
    vivacite: ['Lancer la vivacité', null],
    cardio: ['Préparer ma séance', null],
    warmup: ['Lancer l’échauffement', null],
    flush: ['Lancer le décrassage', null],
    iso: ['Lancer la séance', null],
    // Lot 31 bis : un jour « Shooting », le bouton ouvre les séances de tir (dribble d'abord, puis les tirs comptés).
    shooting: ['Lancer ma séance de tir', () => go('shooting')]
  }[calPrimary.type];
  const runCal = () => {
    if (calAction[1]) {
      calAction[1]();
      return;
    }
    launch(ptCalendarPlan(data, calPrimary, dayObj));
  };
  const excuse = action => {
    const r = SPL.excuse(data, action, now);
    if (r.ok) update(s => ({
      ...s,
      calendar: r.calendar
    }));
    setMishap(false);
    notify(r.why);
  };
  const unexcuse = () => {
    update(s => ({
      ...s,
      calendar: SPL.unexcuse(s, now)
    }));
    notify('Séance rétablie aujourd’hui.');
  };
  // Cardio prévu aujourd'hui (corde ou course fractionnée) : lancé d'ici, comme depuis le planning.
  const cardioToday = plannedToday.find(x => x.type === 'cardio');
  const launchCardio = () => {
    if (data.draft?.status === 'active') {
      go('session');
      return;
    }
    const plan = typeof ptCalendarPlan === 'function' ? ptCalendarPlan(data, cardioToday, null) : null;
    if (!plan || plan.error) {
      notify(plan?.error || 'Séance indisponible aujourd’hui.');
      return;
    }
    update(s => ({
      ...s,
      draft: plan
    }));
    go('preview');
  };
  // Lot 59 : carte « jour manqué » au-dessus de la séance du jour ; son bouton passe alors devant celui du jour.
  const waiting = ptReserveCard(data, now).length > 0,
    reserveCard = waiting ? /*#__PURE__*/React.createElement(PTReserve, {
      data: data,
      update: update,
      go: go,
      notify: notify
    }) : null;
  if (excused) return /*#__PURE__*/React.createElement(React.Fragment, null, reserveCard, /*#__PURE__*/React.createElement("section", {
    className: "today-plan kind-rest",
    "aria-labelledby": "today-plan-title"
  }, /*#__PURE__*/React.createElement(PTTripNote, {
    data: data,
    update: update,
    go: go,
    notify: notify
  }), /*#__PURE__*/React.createElement("span", {
    className: "today-plan-tag"
  }, "Repos"), /*#__PURE__*/React.createElement("h2", {
    id: "today-plan-title"
  }, excused.action === 'cancel' ? 'Séance annulée.' : 'Séance reportée.'), excused.why && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, excused.why), window.HipProtocol?.doneOn(data, now) ? /*#__PURE__*/React.createElement("p", null, "Protocole hanche fait. C\u2019est tout pour aujourd\u2019hui.") : RW && typeof ptRecoveryLaunch === 'function' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => ptRecoveryLaunch({
      data,
      update,
      go,
      notify
    }, {
      feel: 'tired',
      minutes: 15
    })
  }, "R\xE9cup douce \xB7 15 min", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => go('stretch')
  }, "\xC9tirements cibl\xE9s (lourdeurs, tensions) \u2192")) : /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => quick('mobility', 15)
  }, "10 min de mobilit\xE9", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: unexcuse
  }, "Finalement, je peux m\u2019entra\xEEner")));
  // Lot 46 : le planning est la référence. Rien de prévu aujourd'hui (repos, ou séance déjà faite) : l'accueil le dit,
  // au lieu de proposer une séance calculée à part (avant : le dimanche de repos proposait une séance de force).
  const weekNow = SPL && dayObj ? SPL.weekSchedule(data, now, now) : null;
  if (weekNow && !calPrimary && !dayItems.some(x => x.status === 'planned') && !['symptoms', 'rehab'].includes(plan.action)) {
    const doneToday = dayItems.some(x => x.status === 'done');
    const real = x => x.status === 'planned' && SPL.counted(x);
    // Lot 52 : le dimanche (ou après la dernière séance de la semaine), la prochaine séance est celle de la semaine suivante.
    const next = weekNow.days.find(d => d.date > now && d.items.some(real)) || SPL.weekSchedule(data, SPL.at(SPL.mondayOf(now), 7), now).days.find(d => d.items.some(real));
    const nextItem = next && next.items.find(real);
    const restWhy = (TLx && TLx.explain ? TLx.explain(data, now, null) : '') || (doneToday ? '' : 'Jour de repos : c’est pendant la récupération que le corps progresse.');
    return /*#__PURE__*/React.createElement(React.Fragment, null, reserveCard, /*#__PURE__*/React.createElement("section", {
      className: "today-plan kind-rest",
      "aria-labelledby": "today-plan-title"
    }, /*#__PURE__*/React.createElement(PTClubFeel, {
      data: data,
      update: update,
      notify: notify
    }), /*#__PURE__*/React.createElement(PTClubPauseNote, {
      data: data,
      update: update,
      notify: notify
    }), /*#__PURE__*/React.createElement(PTTripNote, {
      data: data,
      update: update,
      go: go,
      notify: notify
    }), /*#__PURE__*/React.createElement("span", {
      className: "today-plan-tag"
    }, doneToday ? 'Fait' : 'Repos'), /*#__PURE__*/React.createElement("h2", {
      id: "today-plan-title"
    }, doneToday ? 'Séance du jour faite.' : dayObj.club.match ? 'Jour de match.' : dayObj.club.practice ? 'Club ce soir.' : 'Repos aujourd’hui.'), restWhy && /*#__PURE__*/React.createElement("p", {
      className: "today-plan-why"
    }, restWhy), /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, nextItem ? `Prochaine séance : ${next.label.toLowerCase()} · ${nextItem.label}.` : 'Plus rien de prévu cette semaine.', " Envie de bouger quand m\xEAme ? Une s\xE9ance courte dans Extra."), /*#__PURE__*/React.createElement("button", {
      className: "text-button",
      onClick: () => go('extra')
    }, "Ouvrir Extra \u2192"), (data.basketProfile?.practiceDays || []).length > 0 && !SPL.clubPause(data, now) && /*#__PURE__*/React.createElement("button", {
      className: "text-button",
      onClick: () => go('mishap', 'cluboff')
    }, "Entra\xEEnement de club annul\xE9 ? \u2192"), !SPL.tripNext(data, now) && /*#__PURE__*/React.createElement("button", {
      className: "text-button",
      onClick: () => go('mishap', 'trip')
    }, "Tu pars en d\xE9placement ? \u2192")));
  }
  // Lot 31 : pluie notée aujourd'hui (depuis « Un imprévu ») : rappel, et retour en arrière possible.
  const rain = SPL && SPL.rainOn ? SPL.rainOn(data, now) : false;
  // Lot 42 : deux journées échangées cette semaine : rappel, et retour en arrière possible tant que les deux jours ne sont pas passés.
  const sw = SPL && SPL.validateCalendar ? (SPL.validateCalendar(data.calendar) || {}).swapped : null;
  const swapNote = sw && PT.dayDiff(sw.a, now) >= 0 && PT.dayDiff(sw.b, now) >= 0 && SPL.mondayOf(sw.a) === SPL.mondayOf(now) && /*#__PURE__*/React.createElement("p", {
    className: "rain-note swap-note"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "refresh",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, "S\xE9ances \xE9chang\xE9es : ", SPL.DAYS[SPL.weekday(sw.a)].toLowerCase(), " \u2194 ", SPL.DAYS[SPL.weekday(sw.b)].toLowerCase(), "."), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => {
      update(s => ({
        ...s,
        calendar: SPL.unswap(s)
      }));
      notify('Échange annulé : chaque séance retrouve son jour.');
    }
  }, "Annuler l\u2019\xE9change"));
  const rainNote = rain && /*#__PURE__*/React.createElement("p", {
    className: "rain-note"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "rain",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, "Pluie not\xE9e : la course dehors et le sable passent en navettes sur le terrain couvert."), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => {
      update(s => ({
        ...s,
        calendar: SPL.setRain(s, false, now)
      }));
      notify('Pluie retirée : ta course dehors revient.');
    }
  }, "Il ne pleut plus"));
  // Lot 23 : plus de grande photo. La séance du jour tient en quelques lignes sous « Ma semaine ».
  // Lot 51 : une phrase « pourquoi » toujours visible (club, récupération, jambes) ; le détail reste à un appui.
  const lighter = rec && rec.level === 'reduced' && !['blocked', 'rest', 'match'].includes(plan.kind);
  const whyLine = TLx && TLx.explain && plan.kind !== 'blocked' ? TLx.explain(data, now, calPrimary || (showPathway ? {
    type: 'pathway'
  } : null)) : '';
  const whyAll = [...new Set([whyLine, ...(rec ? rec.reasons : []), ...plan.why.filter(w => !/^Pas de douleur, pas de match proche/.test(w))].filter(Boolean))];
  // Lot 52 : ce que le coach a pris en compte pour décider, en clair (club, étape, douleurs, forme du jour).
  const BPx = window.BasketPathway,
    DAYS_FR = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'],
    clubDays = (data.basketProfile?.practiceDays || []).slice().sort((a, b) => a - b).map(i => DAYS_FR[i]);
  const feelY = rec && rec.feel && TLx.FEEL_LABEL ? TLx.FEEL_LABEL[rec.feel] : '';
  const painsNow = PT.activeSymptoms(data);
  const clubPause = SPL && SPL.clubPause ? SPL.clubPause(data, now) : null;
  const trip = SPL && SPL.tripOn ? SPL.tripOn(data, now) : null;
  const inputs = [trip ? SPL.tripText(trip, now) : null, clubPause ? clubPause.text : null, clubDays.length ? `Club : ${clubDays.join(', ')}${feelY ? ` · hier : ${feelY}` : ''}.` : 'Pas de club déclaré.', p && BPx ? `Étape ${p.step} sur ${BPx.steps.length} · ${BPx.stepById(p.step).name}.` : null, painsNow.length ? `Douleurs : ${painsNow.map(x => `${PT.regions[x.region].toLowerCase()} ${x.severity}/10`).join(', ')}.` : 'Douleurs : aucune signalée.', 'Ta forme : demandée juste avant la séance.'].filter(Boolean);
  // « Pas envie ? » : la version 10 min de la séance du jour, en un geste. Après deux séances manquées de suite, elle passe devant.
  const canMini = !!calPrimary && calPrimary.type !== 'warmup' && !calPrimary.small && typeof ptMiniPlan === 'function',
    miniFirst = canMini && !waiting && !!SPL.missedStreak && SPL.missedStreak(data, now) >= 2;
  const runMini = () => launch(ptMiniPlan(data, calPrimary, dayObj));
  // Lot 64 : séance dehors sans réponse aujourd'hui : la question remplace le bouton, le choix lance la séance.
  const asksPlace = !waiting && !miniFirst && !!calPrimary && typeof ptAsksPlace === 'function' && ptAsksPlace(data, {
    item: calPrimary
  });
  return /*#__PURE__*/React.createElement(React.Fragment, null, reserveCard, /*#__PURE__*/React.createElement("section", {
    className: `today-plan kind-${plan.kind}`,
    "aria-labelledby": "today-plan-title"
  }, /*#__PURE__*/React.createElement(PTClubFeel, {
    data: data,
    update: update,
    notify: notify
  }), rainNote, swapNote, /*#__PURE__*/React.createElement(PTClubPauseNote, {
    data: data,
    update: update,
    notify: notify
  }), /*#__PURE__*/React.createElement(PTTripNote, {
    data: data,
    update: update,
    go: go,
    notify: notify
  }), /*#__PURE__*/React.createElement("div", {
    className: "today-plan-line"
  }, /*#__PURE__*/React.createElement("span", {
    className: "today-plan-tag"
  }, plan.kind === 'rest' ? 'Repos' : plan.kind === 'light' || lighter ? 'Version légère' : plan.kind === 'blocked' ? 'À vérifier' : 'Aujourd’hui', calPrimary && !lighter ? ` · ${calPrimary.minutes} min` : ''), /*#__PURE__*/React.createElement("details", {
    className: "today-plan-more"
  }, /*#__PURE__*/React.createElement("summary", null, "Pourquoi ?"), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, whyAll.map(w => /*#__PURE__*/React.createElement("li", {
    key: w
  }, w))), /*#__PURE__*/React.createElement("p", {
    className: "today-plan-inputs-title"
  }, "Pris en compte"), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list today-plan-inputs"
  }, inputs.map(w => /*#__PURE__*/React.createElement("li", {
    key: w
  }, w))))), /*#__PURE__*/React.createElement("h2", {
    id: "today-plan-title"
  }, calPrimary ? calPrimary.label : showPathway ? next.day.name : plan.title), !calPrimary && plan.action === 'program' && muscu && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, muscu.family?.short, " \xB7 semaine ", muscu.progress.currentWeek, "/", prog.weeks, " \xB7 ", muscu.family?.days.find(d => d.key === muscu.progress.nextDay)?.name), !calPrimary && showPathway && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "\xC9tape ", next.step.id, " \xB7 ", next.step.name, " \xB7 semaine ", next.status.week, ready ? ` · ~${next.plan.estimatedMinutes} min, ${next.plan.exercises.length} exercices` : ''), miniFirst && /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: runMini
  }, "Version 10 min", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), asksPlace ? /*#__PURE__*/React.createElement(PTPlaceAsk, {
    data: data,
    update: update,
    go: go,
    notify: notify,
    item: calPrimary
  }) : /*#__PURE__*/React.createElement(PTButton, {
    primary: !waiting && !miniFirst,
    onClick: calPrimary ? runCal : run
  }, calPrimary ? calAction[0] : label, /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), canMini && !miniFirst && !waiting && /*#__PURE__*/React.createElement("button", {
    className: "text-button today-mini",
    onClick: runMini
  }, "Pas envie ? 10 min suffisent \u2192"), whyLine && /*#__PURE__*/React.createElement("p", {
    className: "today-plan-why"
  }, whyLine), typeof PTPlaceNote === 'function' && calPrimary && /*#__PURE__*/React.createElement(PTPlaceNote, {
    data: data,
    update: update,
    notify: notify,
    item: calPrimary
  }), dayItems.filter(x => x !== calPrimary).length > 0 && /*#__PURE__*/React.createElement("ul", {
    className: "today-program",
    "aria-label": "Programme du jour"
  }, dayItems.filter(x => x !== calPrimary).map(x => /*#__PURE__*/React.createElement("li", {
    key: x.key,
    className: x.status === 'done' ? 'is-done' : ''
  }, /*#__PURE__*/React.createElement("span", {
    className: "today-program-label"
  }, x.status === 'done' && /*#__PURE__*/React.createElement(PTIcon, {
    name: "check",
    size: 13
  }), x.label, x.type === 'vivacite' && x.status !== 'done' && calPrimary?.type === 'pathway' && !window.BasketPathway?.courtAway?.(data) ? ' · incluse dans ta séance' : ''), /*#__PURE__*/React.createElement("span", {
    className: "today-program-min"
  }, x.minutes, " min")))), /*#__PURE__*/React.createElement("div", {
    className: "today-plan-links"
  }, cardioToday && calPrimary?.type !== 'cardio' && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: launchCardio
  }, cardioToday.kind === 'wod' ? 'Lancer le circuit training →' : 'Lancer le cardio →'), plannedToday.length > 0 && typeof PTMishap === 'function' ? /*#__PURE__*/React.createElement("button", {
    className: "today-mishap-btn",
    onClick: () => go('mishap')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "today",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Fatigu\xE9, douleur ou impr\xE9vu ?"), /*#__PURE__*/React.createElement("small", null, "Le coach adapte ta journ\xE9e : r\xE9cup, version courte, soin, report.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  })) : plannedToday.length > 0 && !mishap && /*#__PURE__*/React.createElement("button", {
    className: "text-button today-mishap",
    "aria-expanded": "false",
    onClick: () => setMishap(true)
  }, "Un impr\xE9vu aujourd\u2019hui ?")), plannedToday.length > 0 && typeof PTMishap !== 'function' && mishap && /*#__PURE__*/React.createElement("div", {
    className: "today-mishap-panel stack-sm",
    role: "group",
    "aria-label": "Impr\xE9vu aujourd\u2019hui"
  }, /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, plannedToday.map(x => x.label).join(' · ')), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    onClick: () => excuse('postpone')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "clock",
    size: 18
  }), "Reporter"), /*#__PURE__*/React.createElement(PTButton, {
    danger: true,
    onClick: () => excuse('cancel')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "close",
    size: 18
  }), "Annuler")), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Reporter : prochain jour libre qui respecte les r\xE8gles de charge. Sans jour libre, elle reste en r\xE9serve. Annuler : la s\xE9ance saute cette semaine."), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => setMishap(false)
  }, "Je garde ma s\xE9ance"))));
}

// Mesure vidéo au ralenti, principe de l'app My Jump : temps de vol t entre décollage et réception, hauteur = g·t²/8.
// La vidéo reste sur le téléphone (URL locale), rien n'est envoyé.
const ptVideoModes = {
  jump: {
    marks: ['Décollage (orteils quittent le sol)', 'Réception (premier contact)'],
    unit: 'cm'
  },
  rsi: {
    marks: ['Arrivée au sol', 'Décollage', 'Réception'],
    unit: 'RSI'
  },
  sprint: {
    marks: ['Départ (premier mouvement)', 'Arrivée (buste passe la ligne)'],
    unit: 's'
  }
};
function ptVideoResult(mode, times, slow) {
  const d = (a, b) => (times[b] - times[a]) / slow;
  if (times.some(t => t == null)) return {
    error: 'Marque toutes les images.'
  };
  if (mode === 'sprint') {
    const t = d(0, 1);
    return t > 0.3 && t < 120 ? {
      value: Math.round(t * 100) / 100,
      detail: `${(Math.round(t * 100) / 100).toFixed(2)} s`
    } : {
      error: 'Temps incohérent : vérifie l’ordre des images et le réglage du ralenti.'
    };
  }
  const flight = mode === 'rsi' ? d(1, 2) : d(0, 1),
    h = 9.81 * flight * flight / 8;
  if (!(flight > 0.1 && flight < 1.2)) return {
    error: 'Temps de vol incohérent (attendu entre 0,1 et 1,2 s) : vérifie l’ordre des images et le ralenti.'
  };
  const cm = Math.round(h * 1000) / 10;
  if (mode === 'jump') return {
    value: cm,
    detail: `${cm} cm · vol ${Math.round(flight * 1000)} ms`
  };
  const contact = d(0, 1);
  if (!(contact > 0.05 && contact < 1.5)) return {
    error: 'Temps de contact incohérent : marque l’arrivée au sol avant le décollage.'
  };
  const rsi = Math.round(h / contact * 100) / 100;
  return {
    value: rsi,
    detail: `RSI ${rsi} · ${cm} cm en ${Math.round(contact * 1000)} ms de contact`
  };
}
function PTVideoMeasure({
  mode,
  onResult
}) {
  const cfg = ptVideoModes[mode],
    video = usePTRef(null);
  const [src, setSrc] = usePTState(null),
    [fps, setFps] = usePTState(240),
    [slow, setSlow] = usePTState(1),
    [times, setTimes] = usePTState(cfg.marks.map(() => null)),
    [active, setActive] = usePTState(0),
    [now, setNow] = usePTState(0);
  usePTEffect(() => () => {
    if (src) URL.revokeObjectURL(src);
  }, [src]);
  const load = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSrc(URL.createObjectURL(f));
    setTimes(cfg.marks.map(() => null));
    setActive(0);
  };
  // Lecture image par image : on déplace currentTime d'une image du fichier (1/fps, ou 1/30 pour un ralenti déjà étiré à la lecture).
  const step = n => {
    const v = video.current;
    if (!v) return;
    v.pause();
    const frame = 1 / (slow > 1 ? 30 : fps);
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + n * frame));
  };
  const mark = () => {
    const t = video.current?.currentTime ?? 0;
    setTimes(list => list.map((x, i) => i === active ? t : x));
    setActive(a => Math.min(cfg.marks.length - 1, a + 1));
  };
  const result = ptVideoResult(mode, times, slow);
  return /*#__PURE__*/React.createElement("div", {
    className: "video-measure stack"
  }, /*#__PURE__*/React.createElement("label", {
    className: "btn quiet file-button"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "play",
    size: 18
  }), src ? 'Choisir une autre vidéo' : 'Choisir ou filmer une vidéo', /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "video/*",
    onChange: load
  })), /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("span", {
    className: "fine"
  }, "Images par seconde du film"), /*#__PURE__*/React.createElement(PTChips, {
    value: fps,
    onChange: setFps,
    options: [30, 60, 120, 240].map(n => ({
      value: n,
      label: `${n}`
    }))
  })), /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("span", {
    className: "fine"
  }, "\xC0 la lecture, la vid\xE9o est\u2026"), /*#__PURE__*/React.createElement(PTChips, {
    value: slow,
    onChange: setSlow,
    options: [{
      value: 1,
      label: 'en temps réel'
    }, {
      value: 4,
      label: 'ralentie ×4'
    }, {
      value: 8,
      label: 'ralentie ×8'
    }]
  })), src && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("video", {
    ref: video,
    src: src,
    playsInline: true,
    muted: true,
    preload: "auto",
    controls: true,
    onTimeUpdate: e => setNow(e.currentTarget.currentTime),
    onSeeked: e => setNow(e.currentTarget.currentTime)
  }), /*#__PURE__*/React.createElement("div", {
    className: "frame-controls"
  }, /*#__PURE__*/React.createElement("button", {
    className: "icon-button",
    "aria-label": "Reculer de 5 images",
    onClick: () => step(-5)
  }, "\xAB"), /*#__PURE__*/React.createElement("button", {
    className: "icon-button",
    "aria-label": "Image pr\xE9c\xE9dente",
    onClick: () => step(-1)
  }, "\u2039"), /*#__PURE__*/React.createElement("span", {
    className: "num"
  }, now.toFixed(3), " s"), /*#__PURE__*/React.createElement("button", {
    className: "icon-button",
    "aria-label": "Image suivante",
    onClick: () => step(1)
  }, "\u203A"), /*#__PURE__*/React.createElement("button", {
    className: "icon-button",
    "aria-label": "Avancer de 5 images",
    onClick: () => step(5)
  }, "\xBB")), /*#__PURE__*/React.createElement("div", {
    className: "mark-list"
  }, cfg.marks.map((m, i) => /*#__PURE__*/React.createElement("button", {
    key: m,
    className: "chip",
    "aria-pressed": active === i,
    onClick: () => {
      setActive(i);
      if (times[i] != null && video.current) video.current.currentTime = times[i];
    }
  }, i + 1, ". ", m, times[i] != null ? ` · ${times[i].toFixed(3)} s` : ''))), /*#__PURE__*/React.createElement(PTButton, {
    onClick: mark
  }, "Marquer : ", cfg.marks[active]), times.every(t => t != null) && (result.error ? /*#__PURE__*/React.createElement("p", {
    className: "error",
    role: "alert"
  }, result.error) : /*#__PURE__*/React.createElement("div", {
    className: "notice stack-sm"
  }, /*#__PURE__*/React.createElement("strong", null, result.detail), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => onResult(result.value)
  }, "Enregistrer ce r\xE9sultat", /*#__PURE__*/React.createElement(PTIcon, {
    name: "check",
    size: 18
  }))))), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Filme de profil, t\xE9l\xE9phone pos\xE9 au sol, corps entier visible. Plus le ralenti est fort (240 i/s), plus la mesure est pr\xE9cise. La vid\xE9o ne quitte pas ton t\xE9l\xE9phone."));
}

// Lot 48 : « Ma progression ». Lot 54 : chaque bloc dit d'où vient le chiffre (mesuré, noté par toi, estimé), et le coach
// montre ce qu'il a changé et pourquoi. Aucun score inventé : seulement ce qui a été mesuré, compté ou noté.
const ptFmtDay = d => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', {
  day: 'numeric',
  month: 'short'
});
function PTSource({
  kind
}) {
  const l = {
    measured: 'Mesuré',
    noted: 'Noté par toi',
    estimated: 'Estimation',
    counted: 'Compté par l’app'
  }[kind];
  return /*#__PURE__*/React.createElement("span", {
    className: `data-source is-${kind}`
  }, l);
}
// Charges : premier et dernier passage des mouvements suivis (séries réellement validées, sans douleur).
function ptLiftTrends(data) {
  if (!PT.trackedLifts) return [];
  return PT.trackedLifts(data).slice(0, 4).map(l => {
    const h = PT.liftHistory(data, l.id);
    const a = h[0],
      b = h[h.length - 1];
    return a && b ? {
      name: l.name,
      first: a,
      last: b,
      sessions: h.length
    } : null;
  }).filter(Boolean);
}
// Ressenti : effort noté en fin de séance, forme du bilan avant séance, douleur après. Moyennes simples, jamais de note composée.
function ptFeelTrend(data, now) {
  const recent = [...(data.sessions || [])].filter(s => s.source !== 'external' && PT.dayDiff(now, s.date) >= 0 && PT.dayDiff(now, s.date) <= 56).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const efforts = recent.filter(s => Number(s.effort) > 0);
  const avg = list => list.length ? Math.round(list.reduce((n, s) => n + Number(s.effort), 0) / list.length * 10) / 10 : null;
  const last = efforts.slice(-4),
    before = efforts.slice(-8, -4);
  const forms = (data.coachLog || []).filter(x => x.checkin && !x.quick && Number(x.checkin.form) > 0 && PT.dayDiff(now, x.date) >= 0 && PT.dayDiff(now, x.date) <= 56);
  const pains = recent.filter(s => s.painAfter != null && Number(s.painAfter) > 0);
  return {
    rows: efforts.slice(-8),
    avgLast: avg(last),
    avgBefore: avg(before),
    forms,
    pains,
    worse: recent.filter(s => s.nextDay === 'worse')
  };
}
// Ce que le coach a changé : séances allégées (club), bilans avant séance, semaines allégées acceptées, club intense noté.
function ptAdaptations(data) {
  const out = [];
  (data.sessions || []).forEach(s => {
    if (s.dayAdjust) out.push({
      date: s.date,
      what: 'Séance allégée',
      why: s.dayAdjust.why
    });
  });
  (data.coachLog || []).forEach(x => {
    const d = x.plan && x.plan.decision;
    if (d && d !== 'normal' && x.applied !== false) out.push({
      date: x.date,
      what: typeof COACH_DECISIONS !== 'undefined' && COACH_DECISIONS[d] || d,
      why: x.plan.why || ''
    });
  });
  (data.weeklyReviews || []).forEach(r => {
    if ((r.accepted || []).includes('lighter')) out.push({
      date: r.date,
      what: 'Semaine suivante allégée',
      why: 'Une séance de moins, acceptée au bilan de la semaine.'
    });
  });
  const TL = window.TrainingLoad;
  (TL && TL.clubLog ? TL.clubLog(data) : []).filter(x => x.feel === 'hard').forEach(x => out.push({
    date: x.date,
    what: 'Club intense noté',
    why: 'Le lendemain : séance allégée, sans sauts.'
  }));
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 10);
}
function PTProgress({
  data,
  go
}) {
  const SPL = window.SeasonPlan,
    now = PT.dateKey();
  const counted = x => SPL ? SPL.counted(x) : x.type !== 'care' && x.type !== 'warmup';
  const start = SPL ? SPL.build(data, now).start : now;
  const weeks = SPL ? Array.from({
    length: 8
  }, (_, i) => SPL.at(SPL.mondayOf(now), -7 * i)).filter(m => PT.dayDiff(SPL.at(m, 6), start) >= 0).map(m => {
    const items = SPL.weekSchedule(data, m, now).days.flatMap(d => d.items).filter(counted);
    return {
      monday: m,
      done: items.filter(x => x.status === 'done').length,
      total: items.length,
      current: m === SPL.mondayOf(now)
    };
  }) : [];
  const past = weeks.filter(w => !w.current).slice(0, 4),
    pastDone = past.reduce((n, w) => n + w.done, 0),
    pastTotal = past.reduce((n, w) => n + w.total, 0);
  const sessions = [...(data.sessions || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.completedAt || '').localeCompare(String(a.completedAt || ''))).slice(0, 8);
  const p = data.pathway && data.pathway.status !== 'archived' ? data.pathway : null,
    BP = window.BasketPathway;
  const st = p && BP ? BP.weekStatus(p) : null;
  const testRows = p && BP ? Object.entries(p.tests || {}).filter(([id, l]) => BP.tests[id] && (l || []).length).map(([id, l]) => ({
    id,
    label: BP.tests[id].label,
    last: l[l.length - 1],
    first: l[0],
    n: l.length,
    detail: BP.evaluate(id, l[l.length - 1], p).detail
  })) : [];
  const SH = window.Shooting,
    shots = SH && data.shooting ? SH.summary(data.shooting) : '';
  const weights = (data.measurements || []).filter(m => m && m.weight !== '' && m.weight != null && Number(m.weight) > 0).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const lastW = weights[weights.length - 1],
    firstW = weights[0];
  const lifts = ptLiftTrends(data),
    feel = ptFeelTrend(data, now),
    adapt = ptAdaptations(data);
  const fmt = ptFmtDay,
    num = v => String(v).replace('.', ',');
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
    onBack: () => go('profile'),
    eyebrow: "Mon suivi",
    title: "Ma progression."
  }, "Ce que tu as fait, ce qui progresse, et ce que le coach a adapt\xE9."), /*#__PURE__*/React.createElement("div", {
    className: "stack-lg progress-page"
  }, /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "R\xE9gularit\xE9"), /*#__PURE__*/React.createElement(PTSource, {
    kind: "counted"
  })), past.length > 0 && /*#__PURE__*/React.createElement("p", {
    className: "progress-lead"
  }, /*#__PURE__*/React.createElement("strong", null, pastDone, "/", pastTotal), " s\xE9ances pr\xE9vues faites sur ", past.length === 1 ? 'la dernière semaine' : `les ${past.length} dernières semaines`, "."), weeks.length ? /*#__PURE__*/React.createElement("ol", {
    className: "progress-weeks"
  }, weeks.map(w => /*#__PURE__*/React.createElement("li", {
    key: w.monday,
    className: w.current ? 'is-current' : ''
  }, /*#__PURE__*/React.createElement("span", {
    className: "progress-week-label"
  }, w.current ? 'Cette semaine' : `Sem. du ${fmt(w.monday)}`), /*#__PURE__*/React.createElement("span", {
    className: "progress-week-bar",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      transform: `scaleX(${w.total ? Math.min(1, w.done / w.total) : 0})`
    }
  })), /*#__PURE__*/React.createElement("strong", null, w.done, "/", w.total)))) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Ton plan commence cette semaine.")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Mes charges"), /*#__PURE__*/React.createElement(PTSource, {
    kind: "measured"
  })), lifts.length ? /*#__PURE__*/React.createElement("ul", {
    className: "progress-rows"
  }, lifts.map(l => /*#__PURE__*/React.createElement("li", {
    key: l.name
  }, /*#__PURE__*/React.createElement("span", null, l.name), /*#__PURE__*/React.createElement("strong", null, num(l.first.weight), " kg \xD7 ", l.first.reps, " \u2192 ", num(l.last.weight), " kg \xD7 ", l.last.reps), /*#__PURE__*/React.createElement("small", null, l.sessions, " s\xE9ances \xB7 depuis le ", fmt(l.first.date))))) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Note la charge de tes s\xE9ries (bouton \xAB Ajuster la s\xE9rie \xBB) : tes progr\xE8s sur les mouvements lourds appara\xEEtront ici.")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Mes tests"), /*#__PURE__*/React.createElement(PTSource, {
    kind: "measured"
  })), st && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "\xC9tape ", p.step, " \xB7 ", st.sessions, "/", st.needed, " s\xE9ances pour passer \xE0 l\u2019\xE9tape suivante."), testRows.length > 0 && /*#__PURE__*/React.createElement("ul", {
    className: "progress-rows"
  }, testRows.map(t => /*#__PURE__*/React.createElement("li", {
    key: t.id
  }, /*#__PURE__*/React.createElement("span", null, t.label), /*#__PURE__*/React.createElement("strong", null, t.detail), /*#__PURE__*/React.createElement("small", null, t.n > 1 ? `${t.n} mesures · première le ${fmt(t.first.date)}` : `mesuré le ${fmt(t.last.date)}`)))), /*#__PURE__*/React.createElement("div", {
    className: "home-options"
  }, /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('bilan', 'tests')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "chart"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mesurer ma d\xE9tente et mes tests"), /*#__PURE__*/React.createElement("small", null, testRows.length ? 'Refaire une mesure, dans les mêmes conditions.' : 'Saut, sprint, RSI : un mur, un mètre ou une vidéo.')), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), p && /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('pathway')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "weight"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mes crit\xE8res d\u2019\xE9tape"), /*#__PURE__*/React.createElement("small", null, "Ce qu\u2019il reste pour passer \xE0 l\u2019\xE9tape suivante.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })))), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Mon tir"), /*#__PURE__*/React.createElement(PTSource, {
    kind: "measured"
  })), /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('shooting')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "basket"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mon tir"), /*#__PURE__*/React.createElement("small", null, shots || 'Aucune séance de tir comptée pour l’instant.')), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Mon ressenti"), /*#__PURE__*/React.createElement(PTSource, {
    kind: "noted"
  })), feel.rows.length ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
    className: "progress-lead"
  }, "Effort moyen : ", /*#__PURE__*/React.createElement("strong", null, num(feel.avgLast), "/10"), " sur tes ", Math.min(4, feel.rows.length), " derni\xE8res s\xE9ances", feel.avgBefore != null ? ` (avant : ${num(feel.avgBefore)}/10)` : '', "."), /*#__PURE__*/React.createElement("ol", {
    className: "progress-effort",
    "aria-label": "Effort ressenti, s\xE9ance par s\xE9ance"
  }, feel.rows.map(s => /*#__PURE__*/React.createElement("li", {
    key: s.id,
    title: `${fmt(s.date)} · effort ${s.effort}/10`
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      height: `${Math.max(8, Number(s.effort) * 10)}%`
    }
  }), /*#__PURE__*/React.createElement("small", null, Number(s.date.slice(8))))))) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Note ton effort \xE0 la fin de chaque s\xE9ance : la tendance appara\xEEtra ici."), feel.forms.length > 0 && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Bilans \xAB quelque chose ne va pas \xBB : ", feel.forms.length, " ces 8 derni\xE8res semaines (forme moyenne ", num(Math.round(feel.forms.reduce((n, x) => n + Number(x.checkin.form), 0) / feel.forms.length * 10) / 10), "/5)."), (feel.pains.length > 0 || feel.worse.length > 0) && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Douleur not\xE9e apr\xE8s ", feel.pains.length, " s\xE9ance", feel.pains.length > 1 ? 's' : '', feel.worse.length ? ` · lendemain « pire » ${feel.worse.length} fois` : '', ". Si une douleur revient souvent, parles-en \xE0 un professionnel de sant\xE9.")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Ce que le coach a adapt\xE9")), adapt.length ? /*#__PURE__*/React.createElement("ul", {
    className: "progress-rows is-adapt"
  }, adapt.map((a, i) => /*#__PURE__*/React.createElement("li", {
    key: i
  }, /*#__PURE__*/React.createElement("span", null, fmt(a.date), " \xB7 ", a.what), /*#__PURE__*/React.createElement("small", null, a.why)))) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Rien pour l\u2019instant : tes s\xE9ances ont \xE9t\xE9 faites comme pr\xE9vu.")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Mes derni\xE8res s\xE9ances")), sessions.length ? /*#__PURE__*/React.createElement("ul", {
    className: "progress-sessions"
  }, sessions.map(s => /*#__PURE__*/React.createElement("li", {
    key: s.id
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => go('history', s.id)
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, typeof ptCleanTitle === 'function' ? ptCleanTitle(s.title) : s.title), /*#__PURE__*/React.createElement("small", null, fmt(s.date), s.minutes ? ` · ${Math.round(Number(s.minutes))} min` : '', s.effort ? ` · effort ${s.effort}/10` : '', s.partial ? ' · interrompue' : '', s.dayAdjust ? ' · allégée' : '')), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  }))))) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Aucune s\xE9ance enregistr\xE9e pour l\u2019instant.")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Ma carte joueur"), /*#__PURE__*/React.createElement(PTSource, {
    kind: "estimated"
  })), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Niveaux tir\xE9s de tes tests (mesur\xE9s) et de tes r\xE9ponses au questionnaire (ton avis) : une estimation, pas une note."), /*#__PURE__*/React.createElement(PTPlayerCard, {
    data: data,
    go: go
  })), window.BodyWeight && /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "progress-head"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Mon poids"), /*#__PURE__*/React.createElement(PTSource, {
    kind: "measured"
  })), /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('weight')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "body"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mon poids"), /*#__PURE__*/React.createElement("small", null, lastW ? `${num(lastW.weight)} kg le ${fmt(lastW.date)}${firstW && firstW !== lastW ? ` · première pesée : ${num(firstW.weight)} kg le ${fmt(firstW.date)}` : ''}.` : 'Aucune pesée pour l’instant. Le lundi matin, à jeun, pour comparer.')), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })))));
}
if (typeof window !== 'undefined') window.PTProgress = PTProgress;