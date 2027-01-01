function _extends() { _extends = Object.assign ? Object.assign.bind() : function (target) { for (var i = 1; i < arguments.length; i++) { var source = arguments[i]; for (var key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; } } } return target; }; return _extends.apply(this, arguments); }
/* Lot 69 : « Mon programme » (onglet Plan) : ma semaine, mon étape, réglages. Les routes « calendar », « themes » et « plan » ouvrent le bon onglet.
   Toute la logique est dans season-plan.js ; ces écrans affichent, lancent et déplacent les séances. */
const SP = window.SeasonPlan;
const ptCalIcon = {
  pathway: 'weight',
  reset: 'body',
  muscu: 'weight',
  vivacite: 'spark',
  cardio: 'run',
  skills: 'court',
  care: 'heart',
  shooting: 'basket',
  warmup: 'body'
};
const ptCalStatus = {
  done: 'Faite',
  missed: 'Manquée',
  planned: 'Prévue',
  skipped: 'Facultatif'
};
const ptShortDay = date => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

// Lot 51 : ajustement du jour selon le club réel (intense hier, 3 jours d'affilée). Il ne fait qu'alléger.
// Appliqué à la séance d'aujourd'hui seulement, quel que soit l'écran qui la lance (accueil, Plan, planning).
// Lot 55 : une consigne de ton professionnel de santé s'applique à tout (échauffement et Extra compris), sauf au soin de la zone.
// medicalOnly : séance choisie par toi (Extra) : seule la consigne médicale s'applique, le club n'allège pas.
function ptDayAdjust(data, plan, date, {
  medicalOnly = false
} = {}) {
  const TL = window.TrainingLoad,
    today = PT.dateKey();
  if (!TL || !TL.recovery || !plan || plan.error || date && date !== today) return plan;
  let rec = TL.recovery(data, today);
  if (rec.medical && plan.source === 'rehab') return plan;
  if (!rec.medical && (medicalOnly || ['warmup', 'recovery', 'rehab', 'quick'].includes(plan.source))) return plan;
  if (medicalOnly || ['warmup', 'recovery', 'quick'].includes(plan.source)) rec = {
    ...rec,
    avoidImpact: !!rec.medical.noImpact,
    setsFactor: 1,
    restFactor: 1,
    reasons: [rec.medical.why]
  };
  return TL.lighten(plan, rec, PT.estimateSeconds);
}
// Construit la séance correspondant à un élément du calendrier, ajustée au club pour aujourd'hui.
function ptCalendarPlan(data, item, day) {
  const TL = window.TrainingLoad,
    today = PT.dateKey(),
    forToday = !item.date || item.date === today;
  // Lot 70 : jour de déplacement : même séance, en plus court, avec ce qui est dans la valise (trip-session.js).
  if (SP.tripOn && SP.tripOn(data, item.date || today)) {
    const rec = forToday && item.type === 'cardio' && item.kind !== 'wod' && !item.soft && TL && TL.recovery ? TL.recovery(data, today) : null;
    const away = ptTripPlan(data, rec && rec.avoidImpact ? {
      ...item,
      soft: true,
      softWhy: rec.reasons[0]
    } : item);
    if (away) return forToday && item.type !== 'cardio' ? ptDayAdjust(data, away) : away;
  }
  // Cardio d'aujourd'hui après un club intense ou 3 jours d'affilée : la version sans impact, avec la raison.
  if (forToday && item.type === 'cardio' && item.kind !== 'wod' && !item.soft && TL && TL.recovery && window.BasketCardio) {
    const rec = TL.recovery(data, today);
    if (rec.avoidImpact) return window.BasketCardio.plan(PT, window.PlayerProfile, data, item.kind, {
      phase: item.phase,
      soft: true,
      softWhy: rec.reasons[0]
    });
  }
  const plan = ptCalendarPlanBase(data, item, day);
  return forToday && item.type !== 'cardio' ? ptDayAdjust(data, plan) : plan;
}
// day : le jour du calendrier. S'il porte déjà une séance skills, la séance du parcours n'ajoute pas son bloc skills (pas de doublon).
function ptCalendarPlanBase(data, item, day) {
  const BP = window.BasketPathway,
    JP = window.PlayerProfile,
    SK = window.BasketSkills;
  // Lot 69 : séance à venir, ouverte dans « Mon programme » : calculée pour son jour.
  if (item.date && item.date > PT.dateKey()) {
    if (item.type === 'pathway' && data.pathway) return BP.sessionPlan(PT, JP, data, data.pathway, item.day, {
      date: item.date
    });
    if (item.type === 'cardio' && window.BasketCardio) return item.kind === 'wod' ? window.BasketCardio.wodPlan(PT, JP, data, {
      phase: item.phase,
      minutes: item.minutes,
      now: item.date
    }) : window.BasketCardio.plan(PT, JP, data, item.kind, {
      phase: item.phase,
      soft: item.soft,
      softWhy: item.softWhy,
      now: item.date
    });
  }
  const ownSkills = !!day && day.items.some(x => x.type === 'skills');
  const vivaToday = !!day && day.items.some(x => x.type === 'vivacite' && x.status === 'planned');
  if (item.type === 'pathway' && data.pathway && vivaToday && BP.withVivacite) {
    const base = ownSkills && BP.sessionPlanCore ? BP.sessionPlanCore(PT, JP, data, data.pathway, item.day) : BP.sessionPlan(PT, JP, data, data.pathway, item.day);
    return BP.withVivacite(PT, JP, data, base);
  }
  if (item.type === 'pathway' && data.pathway) return ownSkills && BP.sessionPlanCore ? BP.groupByPlace ? BP.groupByPlace(PT, data, BP.sessionPlanCore(PT, JP, data, data.pathway, item.day)) : BP.sessionPlanCore(PT, JP, data, data.pathway, item.day) : BP.sessionPlan(PT, JP, data, data.pathway, item.day);
  if (item.type === 'reset') {
    // Remise en route : les jours de l'étape 1, sans saut ni impact, hors parcours (rien n'est validé dans les étapes).
    const p = data.pathway && data.pathway.step === 1 ? data.pathway : BP.create({
      startStep: 1
    });
    const plan = BP.sessionPlanCore ? BP.sessionPlanCore(PT, JP, data, p, item.day) : BP.sessionPlan(PT, JP, data, p, item.day);
    if (plan.error) return plan;
    const exercises = plan.exercises.filter(e => !e.impact && e.pattern !== 'jump' && !e.skillBlock);
    const regroup = x => BP.groupByPlace ? BP.groupByPlace(PT, data, x) : x;
    return regroup({
      ...plan,
      id: PT.uid(),
      source: 'reset',
      pathwayId: undefined,
      pathwayStep: undefined,
      pathwayDay: undefined,
      title: item.label,
      exercises,
      reasons: ['Remise en route : aucun saut ni sprint, les tendons d’abord.', ...(plan.reasons || []).filter(r => !/saut|impact/i.test(r))],
      estimatedMinutes: Math.max(10, Math.round(PT.estimateSeconds(exercises, 'classic') / 60) + 5)
    });
  }
  if (item.type === 'vivacite') return BP.quickPlan(PT, JP, data, 'vivacite');
  // Lot 68 : séances courtes des jours de club.
  if (item.type === 'flush' && window.RehabWarmup) return window.RehabWarmup.flushPlan(PT, JP, data, {
    date: item.date
  });
  if (item.type === 'iso' && window.BasketCore) return window.BasketCore.isoSession(PT, JP, data, {
    date: item.date
  });
  // Lot 46 : échauffement « Avant entraînement » les jours de club.
  if (item.type === 'warmup' && window.RehabWarmup) return window.RehabWarmup.warmupPlan(PT, JP, data, item.warmupId || 'practice');
  if (item.type === 'cardio' && item.kind === 'wod' && window.BasketCardio) return window.BasketCardio.wodPlan(PT, JP, data, {
    phase: item.phase,
    minutes: item.minutes
  });
  if (item.type === 'cardio' && window.BasketCardio) return window.BasketCardio.plan(PT, JP, data, item.kind, {
    phase: item.phase,
    soft: item.soft,
    softWhy: item.softWhy
  });
  if (item.type === 'skills' && SK) return SK.session(PT, data, {
    minutes: item.minutes
  });
  return null;
}

// Lot 60 : la séance du jour se fait dehors ou au terrain ? Un geste pour la faire à la maison, et l'inverse. Seulement aujourd'hui :
// le réglage général est dans « Ma semaine ». item : séance du planning (accueil) ; plan : séance en aperçu, refaite sur place.
function ptPlaceItem(data, plan) {
  if (!SP || !plan || plan.extra || plan.status === 'active') return null;
  const item = plan.source === 'cardio' ? {
    type: 'cardio',
    kind: plan.cardioKind,
    soft: plan.cardioSoft
  } : plan.source === 'pathway' && plan.pathwayDay ? {
    type: 'pathway',
    day: plan.pathwayDay
  } : null;
  return item && SP.itemOutside(data, item) ? item : null;
}
// Lot 64 : ce qui se fait dehors aujourd'hui, ou null. On regarde les exercices : une séance de force sans sprint ni terrain ne demande rien.
function ptOutsideItem(data, {
  item,
  plan
}) {
  const now = PT.dateKey(),
    it = plan ? ptPlaceItem(data, plan) : item;
  if (!SP || !SP.itemOutside || !it || !SP.itemOutside(data, it)) return null;
  const outdoor = plan && !plan.atHome ? plan : ptCalendarPlan({
    ...data,
    calendar: SP.setPlaceDay(data, now, 'out')
  }, {
    ...it,
    date: now
  }, null);
  return outdoor && !outdoor.error && outdoor.exercises.some(e => !PT.fitsHome(e)) ? it : null;
}
const ptWhere = (data, it) => it.type === 'cardio' && (it.kind === 'run' || it.kind === 'sand' || !(data.owned || []).includes('court')) ? 'dehors' : 'au terrain';
// Le lieu n'est jamais décidé à ta place : tant que tu n'as pas répondu aujourd'hui, l'app demande.
function ptAsksPlace(data, o) {
  return !!(SP && SP.placeOpen && SP.placeOpen(data, PT.dateKey()) && ptOutsideItem(data, o));
}
// Réponse « out » : la séance ne change pas. « in » : même travail, refait pour 2 m × 2 m. Renvoie le nouvel état, ou {error}.
function ptPlaceAnswer(data, {
  item,
  plan
}, place) {
  const now = PT.dateKey(),
    calendar = SP.setPlaceDay(data, now, place),
    next = {
      ...data,
      calendar
    };
  if (plan && place === 'out' && !plan.atHome) return {
    calendar,
    draft: plan
  };
  const it = plan ? ptPlaceItem(data, plan) : item,
    day = SP.weekSchedule(next, now, now).days.find(d => d.date === now),
    planned = day?.items.find(x => x.type === it.type && (it.type === 'cardio' ? x.kind === it.kind : x.day === it.day) && x.status === 'planned');
  const target = planned || {
      ...it,
      date: now,
      soft: false
    },
    mini = !!(plan && plan.mini) && typeof ptMiniPlan === 'function';
  const fresh = mini ? ptMiniPlan(next, target, day) : ptCalendarPlan(next, target, day);
  if (!fresh || fresh.error) return {
    error: fresh?.error || 'Séance indisponible pour l’instant.'
  };
  // Le bilan « rien à signaler » déjà donné reste valable : on ne le redemande pas pour un changement de lieu.
  return {
    calendar,
    draft: plan && plan.precheck?.status === 'ok' ? {
      ...fresh,
      precheck: plan.precheck
    } : fresh
  };
}
function PTPlaceAsk({
  data,
  update,
  go,
  notify,
  item,
  plan
}) {
  const it = ptOutsideItem(data, {
    item,
    plan
  });
  if (!it) return null;
  const where = ptWhere(data, it);
  const pick = place => {
    if (data.draft?.status === 'active') {
      go('session');
      notify('Ta séance en cours est conservée.');
      return;
    }
    const r = ptPlaceAnswer(data, {
      item,
      plan
    }, place);
    if (r.error) {
      notify(r.error);
      return;
    }
    update(s => ({
      ...s,
      calendar: SP.setPlaceDay(s, PT.dateKey(), place),
      draft: r.draft
    }));
    if (!plan) go('preview');
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "place-ask",
    role: "group",
    "aria-labelledby": "place-ask-title"
  }, /*#__PURE__*/React.createElement("strong", {
    id: "place-ask-title"
  }, "Tu la fais o\xF9 ?"), /*#__PURE__*/React.createElement("div", {
    className: "reserve-actions"
  }, /*#__PURE__*/React.createElement(PTButton, {
    onClick: () => pick('out')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "court",
    size: 18
  }), where === 'dehors' ? 'Dehors' : 'Au terrain'), /*#__PURE__*/React.createElement(PTButton, {
    onClick: () => pick('in')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "body",
    size: 18
  }), "\xC0 la maison")), /*#__PURE__*/React.createElement("small", null, "\xC0 la maison : m\xEAme travail, adapt\xE9 \xE0 2 m \xD7 2 m."));
}
function PTPlaceNote({
  data,
  update,
  notify,
  item,
  plan
}) {
  const now = PT.dateKey();
  if (!SP || !SP.placeOpen || SP.placeOpen(data, now)) return null;
  const it = ptOutsideItem(data, {
    item,
    plan
  });
  if (!it) return null;
  const out = SP.outsideOn(data, now),
    where = ptWhere(data, it),
    away = !!SP.tripOn(data, now),
    here = away ? 'sur place' : 'à la maison';
  const change = () => {
    const place = out ? 'in' : 'out',
      r = ptPlaceAnswer(data, {
        item: it,
        plan
      }, place);
    if (r.error) {
      notify(r.error);
      return;
    }
    update(s => ({
      ...s,
      calendar: SP.setPlaceDay(s, now, place),
      draft: plan ? r.draft : s.draft
    }));
    notify(out ? `Séance ${here} aujourd’hui : même travail, dans 2 m × 2 m.` : `Séance ${where} aujourd’hui.`);
  };
  return /*#__PURE__*/React.createElement("p", {
    className: "rain-note place-note"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: out ? 'court' : 'body',
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, out ? `Se fait ${where}.` : `${away ? 'Sur place' : 'À la maison'}, dans 2 m × 2 m.`), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: change
  }, out ? `Faire ${here}` : `Finalement, ${where}`));
}

// Lot 64 : « Une gêne a augmenté » touché par erreur : ça allège tout pendant 48 h et bloque les charges de cette séance.
// La correction existait au fond de l'historique ; elle est ici en un appui. Visible 4 jours.
const ptWorse = data => (data.sessions || []).filter(s => s && s.nextDay === 'worse' && PT.dayDiff(PT.dateKey(), s.date) >= 0 && PT.dayDiff(PT.dateKey(), s.date) <= 4);
function PTFlareFix({
  data,
  update,
  notify,
  plan
}) {
  const list = ptWorse(data);
  if (!list.length || data.draft?.status === 'active') return null;
  const last = list.map(s => s.date).sort().pop(),
    recent = PT.dayDiff(PT.dateKey(), last) <= 2;
  if (plan && !recent) return null;
  const fix = () => {
    const clear = s => ({
      ...s,
      sessions: s.sessions.map(x => list.some(y => y.id === x.id) ? {
        ...x,
        nextDay: 'same',
        nextDayPending: false,
        editedAt: new Date().toISOString()
      } : x)
    });
    const next = clear(data),
      d = data.draft,
      now = PT.dateKey();
    let draft = d;
    // La séance déjà préparée était la version allégée : dans l'aperçu on la refait, sur l'accueil on l'oublie (l'app la reprépare).
    if (d && ['pathway', 'cardio'].includes(d.source) && !d.extra) {
      draft = null;
      if (plan) {
        const it = d.source === 'cardio' ? {
            type: 'cardio',
            kind: d.cardioKind
          } : {
            type: 'pathway',
            day: d.pathwayDay
          },
          day = SP.weekSchedule(next, now, now).days.find(x => x.date === now);
        const item = day?.items.find(x => x.type === it.type && (it.type === 'cardio' ? x.kind === it.kind : x.day === it.day) && x.status === 'planned') || {
            ...it,
            date: now
          },
          fresh = d.mini ? ptMiniPlan(next, item, day) : ptCalendarPlan(next, item, day);
        draft = !fresh || fresh.error ? d : {
          ...fresh,
          ...(d.precheck?.status === 'ok' ? {
            precheck: d.precheck
          } : {})
        };
      }
    }
    update(s => ({
      ...clear(s),
      draft
    }));
    notify('Corrigé : pas de gêne. Tes séances redeviennent normales.');
  };
  return /*#__PURE__*/React.createElement("p", {
    className: "rain-note place-note flare-note"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "pain",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, "G\xEAne not\xE9e apr\xE8s ta s\xE9ance du ", ptShortDay(last), recent ? ' : séances allégées 48 h.' : '.'), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: fix
  }, "Je n\u2019ai pas de g\xEAne"));
}

// Lot 45 : thème de chaque séance (couleur et icône communes au planning, à « Mes thèmes » et à la légende).
const ptThemeOf = item => ['pathway', 'muscu', 'reset'].includes(item.type) ? 'muscu' : item.kind === 'wod' ? 'circuit' : item.type;
const ptThemeLabel = {
  muscu: 'Force',
  skills: 'Skills',
  shooting: 'Tir',
  vivacite: 'Vivacité',
  cardio: 'Cardio',
  circuit: 'Circuit',
  care: 'Soin',
  warmup: 'Échauffement club',
  flush: 'Décrassage',
  iso: 'Isométrie'
};
const ptThemeIcon = {
  muscu: 'weight',
  skills: 'court',
  shooting: 'basket',
  vivacite: 'spark',
  cardio: 'run',
  circuit: 'run',
  care: 'heart',
  warmup: 'body',
  flush: 'heart',
  iso: 'body'
};
const ptLongDay = date => new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'numeric'
});

// Ce qu'un changement de thèmes fait à la semaine en cours, d'aujourd'hui à dimanche.
function ptWeekDiff(before, after, now) {
  const real = d => d.items.filter(x => x.type !== 'care');
  const list = w => w.days.filter(d => diff0(d.date, now) >= 0).flatMap(d => real(d).filter(x => x.status === 'planned').map(x => ({
    key: x.key,
    label: x.label,
    day: d.label.toLowerCase(),
    date: d.date
  })));
  const a = list(before),
    b = list(after);
  const removed = a.filter(x => !b.some(y => y.key === x.key)),
    added = b.filter(x => !a.some(y => y.key === x.key));
  const moved = b.filter(x => a.some(y => y.key === x.key && y.date !== x.date));
  const rest = after.days.filter((d, i) => diff0(d.date, now) >= 0 && !real(d).length && real(before.days[i]).length).map(d => d.label.toLowerCase());
  return {
    removed,
    added,
    moved,
    rest,
    none: !removed.length && !added.length && !moved.length
  };
}

// Thèmes éteints ou en pause : une ligne, avec le lien vers « Mes thèmes ».
function PTThemesOff({
  data,
  go
}) {
  if (!SP || !SP.themesOff) return null;
  const off = SP.themesOff(data, PT.dateKey());
  if (!off.length) return null;
  const text = off.map(t => t.until ? `${t.label} en pause jusqu’au ${ptLongDay(t.until)}` : `${t.label} éteint`).join(' · ');
  return /*#__PURE__*/React.createElement("button", {
    className: "themes-off",
    onClick: () => go('themes')
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("small", null, "Hors de ton planning"), /*#__PURE__*/React.createElement("strong", null, text)), /*#__PURE__*/React.createElement("span", {
    className: "themes-off-link"
  }, "R\xE9glages"));
}

// Un thème éteint libère des jours : l'app propose une seule chose, qu'on accepte ou non. Sinon, repos.
function PTThemeSuggestion({
  data,
  update,
  notify
}) {
  if (!SP || !SP.themeSuggestion) return null;
  const now = PT.dateKey(),
    sug = SP.themeSuggestion(data, SP.mondayOf(now), now);
  if (!sug) return null;
  const accept = () => {
    update(s => {
      const n = SP.applyThemeSuggestion(s, sug.id);
      return n ? {
        ...n,
        themes: SP.dismissThemeSuggestion(n, sug.key)
      } : s;
    });
    notify('Ajouté. Le planning a trouvé sa place, sans casser tes règles de charge.');
  };
  const keep = () => {
    update(s => ({
      ...s,
      themes: SP.dismissThemeSuggestion(s, sug.key)
    }));
    notify('Le repos reste du repos.');
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "theme-suggestion stack-sm",
    role: "status"
  }, /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, sug.label), " ", sug.why), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: accept
  }, "Oui, ajouter"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: keep
  }, "Garder le repos")));
}

// ——— Lot 69 : « Mon programme », un seul écran ———
// Avant : Plan, Mon planning, Ma semaine, Plan de saison et Réglages se renvoyaient la balle. Maintenant trois onglets au même endroit :
// la semaine (et ce que contient chaque séance), l'étape (ce qu'il reste pour passer), les réglages du programme.
// Les anciennes adresses (calendar, themes, plan) ouvrent le bon onglet.
const PT_PROGRAM_TABS = [['week', 'Ma semaine', null], ['step', 'Mon étape', 'etape'], ['settings', 'Réglages', 'reglages']];
function PTProgram({
  tab: forced,
  roadmap = false,
  ...props
}) {
  const {
      go,
      id
    } = props,
    tab = forced || {
      etape: 'step',
      reglages: 'settings'
    }[id] || 'week';
  return /*#__PURE__*/React.createElement("div", {
    className: "program"
  }, /*#__PURE__*/React.createElement("div", {
    className: "page-head"
  }, /*#__PURE__*/React.createElement("h1", null, "Mon programme.")), /*#__PURE__*/React.createElement("div", {
    className: "program-tabs",
    role: "group",
    "aria-label": "Mon programme"
  }, PT_PROGRAM_TABS.map(([key, label, sub]) => /*#__PURE__*/React.createElement("button", {
    key: key,
    type: "button",
    "aria-pressed": tab === key,
    onClick: () => go('pathway', sub)
  }, label))), tab === 'step' ? /*#__PURE__*/React.createElement(PTProgramStep, _extends({}, props, {
    roadmap: roadmap
  })) : tab === 'settings' ? /*#__PURE__*/React.createElement(PTProgramSettings, props) : /*#__PURE__*/React.createElement(PTProgramWeek, props));
}
const PTCalendar = props => /*#__PURE__*/React.createElement(PTProgram, _extends({}, props, {
  tab: "week"
}));
const PTThemes = props => /*#__PURE__*/React.createElement(PTProgram, _extends({}, props, {
  tab: "settings"
}));
const PTSeasonPlan = props => /*#__PURE__*/React.createElement(PTProgram, _extends({}, props, {
  tab: "step",
  roadmap: true
}));

// Ce que contient une séance, sans la lancer : exercices, séries, charge proposée.
function PTDayContent({
  data,
  item,
  day
}) {
  const plan = React.useMemo(() => {
    try {
      return ptCalendarPlan(data, item, day);
    } catch (e) {
      return null;
    }
  }, [data, item.key, item.date]);
  if (!plan || plan.error || !(plan.exercises || []).length) return plan?.error ? /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, plan.error) : null;
  const later = item.date !== PT.dateKey(),
    block = plan.blockSeconds ? Math.round(plan.blockSeconds / 60) : 0;
  const how = plan.format === 'amrap' ? `Le plus de tours possible en ${block} min.` : plan.format === 'emom' ? `Un exercice par minute, ${block} min.` : plan.format === 'hiit' ? `${plan.exercises[0].sets} tours, sans pause longue.` : plan.format === 'circuit' ? `${plan.exercises[0].sets} tours du circuit.` : '';
  const rounds = !!how;
  return /*#__PURE__*/React.createElement("div", {
    className: "day-content"
  }, plan.dayAdjust && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, plan.dayAdjust.why), how && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, how), /*#__PURE__*/React.createElement("ol", null, plan.exercises.map(e => {
    const a = e.weighted && PT.loadAdvice ? PT.loadAdvice(e, data, plan.check) : null,
      n = e.measure === 'seconds' ? `${e.seconds} s` : String(e.targetMax || e.max || '');
    return /*#__PURE__*/React.createElement("li", {
      key: e.id
    }, /*#__PURE__*/React.createElement("span", null, e.name), /*#__PURE__*/React.createElement("em", null, rounds || Number(e.sets) === 1 ? n : `${e.sets} × ${n}`, e.unilateral ? ' par côté' : '', a && a.value != null ? ` · ${ptKg(a.value)} kg` : ''));
  })), later && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Le contenu s\u2019ajuste d\u2019ici l\xE0, selon tes s\xE9ances faites."));
}
function PTProgramWeek({
  data,
  update,
  go,
  notify,
  id
}) {
  const [shift, setShift] = usePTState(id === 'prochaine' ? 1 : 0),
    [moving, setMoving] = usePTState(null),
    [confirm, setConfirm] = usePTState(null),
    [error, setError] = usePTState(''),
    [swapOpen, setSwapOpen] = usePTState(false),
    [picked, setPicked] = usePTState(null);
  if (!SP) return /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Calendrier indisponible.");
  const now = PT.dateKey(),
    monday = SP.at(SP.mondayOf(now), shift * 7);
  const week = SP.weekSchedule(data, monday, now),
    phase = week.phase.phase;
  const launch = (item, day) => {
    if (item.type === 'muscu' && !item.trip) {
      go('program');
      return;
    }
    if (item.type === 'care') {
      go('rehab');
      return;
    }
    if (item.type === 'shooting') {
      go('shooting');
      return;
    }
    if (data.draft?.status === 'active') {
      setError('Une séance est en cours : termine-la ou reprends-la avant d’en lancer une autre.');
      return;
    }
    const plan = ptCalendarPlan(data, item, day);
    if (!plan || plan.error) {
      setError(plan?.error || 'Séance indisponible aujourd’hui.');
      return;
    }
    setError('');
    update(s => ({
      ...s,
      draft: plan
    }));
    go('preview');
  };
  // Lot 59 : une séance manquée de la semaine se fait aujourd'hui ; celle d'aujourd'hui glisse. Règle cassée : on demande avant.
  const catchUp = (item, force = false) => {
    const r = SP.placeReserve(data, item.key, now, now);
    if (!r.ok) {
      notify(r.why);
      return;
    }
    if (r.warning && !force) {
      setConfirm({
        item,
        catchUp: true,
        why: r.warning
      });
      return;
    }
    setConfirm(null);
    update(s => ({
      ...s,
      calendar: r.calendar
    }));
    setPicked(now);
    notify(r.why);
  };
  const cannot = item => {
    const r = SP.missed(data, monday, item.key, now);
    if (r.ok) update(s => ({
      ...s,
      calendar: r.calendar
    }));
    notify(r.why);
  };
  // Liberté + alerte : un jour qui casse une règle demande confirmation, puis la séance y va quand même.
  const moveTo = (item, date, force = false) => {
    const r = SP.reschedule(data, monday, item.key, date, {
      force
    });
    if (!r.ok && r.canForce) {
      setConfirm({
        item,
        date,
        why: r.why
      });
      return;
    }
    setMoving(null);
    setConfirm(null);
    if (r.ok) update(s => ({
      ...s,
      calendar: r.calendar
    }));
    notify(r.why);
  };
  const reset = item => {
    update(s => ({
      ...s,
      calendar: SP.unmove(s, monday, item.key)
    }));
    setMoving(null);
    notify(`${item.label} : placement automatique rétabli.`);
  };
  const free = SP.freeDays(data);
  // Type de journée d'un seul jour (cette semaine) ; la semaine type se règle dans « Mes thèmes ».
  const setMode = (date, mode) => update(s => ({
    ...s,
    calendar: SP.setDayMode(s, date, mode, {
      every: false
    })
  }));
  const modeOptions = date => Object.entries(SP.modesFor ? SP.modesFor(data, date) : SP.MODES).map(([value, label]) => ({
    value,
    label
  }));
  const exportIcs = () => {
    ptDownload(`rehaab-plan-${now}.ics`, SP.ics(data, now, 4), 'text/calendar');
    notify('Calendrier exporté : ouvre le fichier pour ajouter les séances à ton agenda.');
  };
  // Lot 45 : le jour ouvert (aujourd'hui par défaut) montre ses actions ; les autres jours restent en une ligne.
  const visible = week.days.filter(d => !(d.before && d.items.length === 0));
  const open = visible.find(d => d.date === picked)?.date || visible.find(d => d.date === now)?.date || visible.find(d => diff0(d.date, now) >= 0)?.date || visible[0]?.date;
  const pick = date => {
    setPicked(date);
    setMoving(null);
    setConfirm(null);
    setSwapOpen(false);
    const el = document.getElementById(`day-${date}`);
    if (el && el.scrollIntoView) el.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth'
    });
  };
  // Lot 55 : pourquoi la semaine a bougé (club, consigne médicale, séance placée malgré une règle, séance sans jour).
  const TLp = window.TrainingLoad,
    recNow = shift === 0 && TLp && TLp.recovery ? TLp.recovery(data, now) : null;
  const adjustments = [...new Set([...(recNow ? recNow.reasons : []), ...week.days.flatMap(d => d.items.filter(x => x.softWhy).map(x => `${d.label} : ${x.softWhy}`)), ...week.days.flatMap(d => d.items.filter(x => x.forced && x.warning).map(x => `${d.label} · ${x.label} : ${x.warning}`)), ...week.warnings])];
  const hint = x => x.status === 'done' ? 'Faite' : x.status === 'missed' ? 'Manquée' : x.status === 'skipped' ? 'Pas faite, c’était un bonus' : `${x.minutes} min`;
  const movePanel = (item, here) => /*#__PURE__*/React.createElement("div", {
    className: "calendar-move stack-sm",
    role: "group",
    "aria-label": `Choisir le jour de ${item.label}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "calendar-move-days"
  }, week.days.map(x => {
    const past = diff0(x.date, now) < 0,
      isHere = x.date === here,
      rule = !past && !isHere ? SP.ruleBreakAt(data, monday, item.key, x.date) : null;
    return /*#__PURE__*/React.createElement("button", {
      key: x.date,
      className: `calendar-move-day${rule ? ' has-rule' : ''}`,
      disabled: past || isHere,
      "aria-pressed": isHere,
      onClick: () => moveTo(item, x.date)
    }, /*#__PURE__*/React.createElement("strong", null, ptLongDay(x.date)), /*#__PURE__*/React.createElement("small", null, isHere ? 'Jour actuel' : past ? 'Passé' : rule ? '⚠ règle' : x.club.match ? 'Match' : x.club.practice ? 'Club' : free.includes(x.weekday) ? 'Libre' : 'Jour off'));
  })), confirm?.item.key === item.key && /*#__PURE__*/React.createElement("div", {
    className: "notice warning stack-sm",
    role: "alert"
  }, /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, ptLongDay(confirm.date), " :"), " ", confirm.why, " Placer quand m\xEAme ?"), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => moveTo(item, confirm.date, true)
  }, "Oui, ce jour-l\xE0"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => setConfirm(null)
  }, "Choisir un autre jour"))), item.moved && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => reset(item)
  }, "Laisser l\u2019app choisir le jour"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Pour une autre semaine, change de semaine avec les fl\xE8ches en haut."));
  return /*#__PURE__*/React.createElement("div", {
    className: "stack-lg program-week"
  }, data.draft?.status === 'active' && /*#__PURE__*/React.createElement("button", {
    className: "resume-workout",
    onClick: () => go('session')
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("small", null, "S\xE9ance en cours"), /*#__PURE__*/React.createElement("strong", null, data.draft.title)), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("div", {
    className: "calendar-nav"
  }, /*#__PURE__*/React.createElement("button", {
    className: "icon-button",
    "aria-label": "Semaine pr\xE9c\xE9dente",
    onClick: () => {
      setShift(shift - 1);
      setPicked(null);
    }
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "back",
    size: 18
  })), /*#__PURE__*/React.createElement("h2", null, shift === 0 ? 'Cette semaine' : shift === 1 ? 'Semaine prochaine' : `Semaine du ${ptShortDay(monday)}`), /*#__PURE__*/React.createElement("button", {
    className: "icon-button",
    "aria-label": "Semaine suivante",
    onClick: () => {
      setShift(shift + 1);
      setPicked(null);
    }
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))), typeof PTTripNote === 'function' && /*#__PURE__*/React.createElement(PTTripNote, {
    data: data,
    update: update,
    go: go,
    notify: notify
  }), /*#__PURE__*/React.createElement(PTThemesOff, {
    data: data,
    go: go
  }), shift === 0 && /*#__PURE__*/React.createElement(PTThemeSuggestion, {
    data: data,
    update: update,
    notify: notify
  }), week.skills.placed < week.skills.wanted && /*#__PURE__*/React.createElement("p", {
    className: "notice warning"
  }, week.skills.wanted - week.skills.placed, " s\xE9ance", week.skills.wanted - week.skills.placed > 1 ? 's' : '', " skills sans place cette semaine : r\xE8gle un jour sur \xAB Skills \xBB ou \xAB Muscu + skills \xBB."), adjustments.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "plan-adjust stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, "Ajustements cette semaine"), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, adjustments.map(a => /*#__PURE__*/React.createElement("li", {
    key: a
  }, a)))), error && /*#__PURE__*/React.createElement("p", {
    className: "error",
    role: "alert"
  }, error), (() => {
    const gone = week.days.filter(d => d.before && d.items.length === 0);
    return gone.length > 0 && /*#__PURE__*/React.createElement("p", {
      className: "fine calendar-before"
    }, gone.length > 1 ? `${gone[0].label} → ${gone[gone.length - 1].label}` : gone[0].label, " : avant le d\xE9but de ton plan.");
  })(), (week.unplaced || []).length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "card stack-sm calendar-unplaced-day"
  }, /*#__PURE__*/React.createElement("strong", null, "\xC0 placer cette semaine"), week.unplaced.map(item => /*#__PURE__*/React.createElement("div", {
    key: item.key,
    className: `calendar-item calendar-unplaced is-planned theme-${ptThemeOf(item)}`
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: ptThemeIcon[ptThemeOf(item)] || 'weight',
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, item.label), /*#__PURE__*/React.createElement("small", null, item.minutes, " min"), /*#__PURE__*/React.createElement("small", {
    className: "calendar-warning"
  }, "\u26A0 ", item.why)), /*#__PURE__*/React.createElement("span", {
    className: "calendar-actions"
  }, /*#__PURE__*/React.createElement("button", {
    className: "text-button calendar-move-btn",
    "aria-expanded": moving === item.key,
    onClick: () => {
      setConfirm(null);
      setMoving(moving === item.key ? null : item.key);
    }
  }, "Choisir le jour")), moving === item.key && movePanel(item, null)))), /*#__PURE__*/React.createElement("ol", {
    className: "calendar-week"
  }, visible.map(d => {
    const isOpen = d.date === open,
      future = diff0(d.date, now) >= 0;
    return /*#__PURE__*/React.createElement("li", {
      key: d.date,
      id: `day-${d.date}`,
      className: `calendar-day${d.date === now ? ' is-today' : ''}${d.club.match ? ' is-match' : ''}${isOpen ? ' is-open' : ' is-closed'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "calendar-day-head"
    }, isOpen ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("strong", null, d.label), /*#__PURE__*/React.createElement("span", {
      className: "caption"
    }, ptShortDay(d.date))) : /*#__PURE__*/React.createElement("button", {
      className: "calendar-day-toggle",
      "aria-expanded": false,
      "aria-label": `Ouvrir ${d.label.toLowerCase()} ${ptShortDay(d.date)}`,
      onClick: () => pick(d.date)
    }, /*#__PURE__*/React.createElement("strong", null, d.label.slice(0, 3)), /*#__PURE__*/React.createElement("span", null, Number(d.date.slice(8)))), isOpen && !d.club.match && future && /*#__PURE__*/React.createElement("select", {
      className: "calendar-day-mode",
      "aria-label": `Type de journée, ${d.label.toLowerCase()} ${ptShortDay(d.date)}`,
      value: d.mode === 'auto' && !d.free ? 'off' : d.mode,
      onChange: e => setMode(d.date, e.target.value)
    }, modeOptions(d.date).map(o => /*#__PURE__*/React.createElement("option", {
      key: o.value,
      value: o.value
    }, o.label))), d.club.match && /*#__PURE__*/React.createElement("span", {
      className: "badge"
    }, "Match"), d.club.practice && /*#__PURE__*/React.createElement("span", {
      className: "badge quiet"
    }, "Club"), d.trip && /*#__PURE__*/React.createElement("span", _extends({
      className: "badge quiet trip-badge"
    }, isOpen ? {} : {
      role: 'img',
      'aria-label': 'Déplacement'
    }), isOpen ? 'Déplacement' : /*#__PURE__*/React.createElement(PTIcon, {
      name: "pin",
      size: 14
    })), isOpen && !d.free && !d.club.match && !d.club.practice && /*#__PURE__*/React.createElement("span", {
      className: "caption"
    }, "Jour de repos"), isOpen && d.weighIn && window.BodyWeight && /*#__PURE__*/React.createElement("button", {
      className: "text-button calendar-weigh",
      onClick: () => go('weight')
    }, "Pes\xE9e du matin")), isOpen && d.date === now && typeof PTMishap === 'function' && d.items.some(x => x.status !== 'done') && /*#__PURE__*/React.createElement("button", {
      className: "text-button calendar-mishap",
      onClick: () => go('mishap')
    }, "Je ne peux pas aujourd\u2019hui \u2192"), isOpen && d.date === now && SP.swapOptions && /*#__PURE__*/React.createElement("button", {
      className: "text-button calendar-swap",
      "aria-expanded": swapOpen,
      onClick: () => setSwapOpen(!swapOpen)
    }, "Faire la s\xE9ance d\u2019un autre jour"), isOpen && d.date === now && swapOpen && /*#__PURE__*/React.createElement(PTSwapPicker, {
      data: data,
      update: update,
      notify: notify,
      after: () => setSwapOpen(false)
    }), /*#__PURE__*/React.createElement("div", {
      className: "calendar-day-items"
    }, d.items.length === 0 && /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, d.before ? 'Avant le début de ton plan.' : d.club.match ? 'Échauffement avant match, rien d’autre.' : d.club.practice ? 'Entraînement au club.' : 'Repos'), d.items.map(item => /*#__PURE__*/React.createElement("div", {
      key: item.key,
      className: `calendar-item is-${item.status} theme-${ptThemeOf(item)}`,
      onClick: isOpen ? undefined : () => pick(d.date)
    }, /*#__PURE__*/React.createElement(PTIcon, {
      name: ptThemeIcon[ptThemeOf(item)] || 'weight',
      size: 18
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, item.label), /*#__PURE__*/React.createElement("small", null, hint(item), isOpen && item.moved ? ' · placée par toi' : ''), isOpen && item.warning && /*#__PURE__*/React.createElement("small", {
      className: "calendar-warning"
    }, "\u26A0 ", item.warning)), isOpen && item.status !== 'done' && future && !['care', 'muscu', 'shooting', 'warmup'].includes(item.type) && /*#__PURE__*/React.createElement(PTDayContent, {
      data: data,
      item: item,
      day: d
    }), isOpen && item.status !== 'done' && future && /*#__PURE__*/React.createElement("span", {
      className: "calendar-actions"
    }, d.date === now && /*#__PURE__*/React.createElement(PTButton, {
      primary: d.items.filter(x => x.status !== 'done').indexOf(item) === 0,
      onClick: () => launch(item, d)
    }, "Lancer"), d.date === now && typeof PTMishap !== 'function' && /*#__PURE__*/React.createElement("button", {
      className: "chip-action",
      onClick: () => cannot(item)
    }, "Je ne peux pas aujourd\u2019hui"), item.type !== 'warmup' && /*#__PURE__*/React.createElement("button", {
      className: "text-button calendar-move-btn",
      "aria-expanded": moving === item.key,
      onClick: () => {
        setConfirm(null);
        setMoving(moving === item.key ? null : item.key);
      }
    }, "Changer de jour")), isOpen && shift === 0 && item.status === 'missed' && !data.draft && /*#__PURE__*/React.createElement("span", {
      className: "calendar-actions"
    }, /*#__PURE__*/React.createElement(PTButton, {
      onClick: () => catchUp(item)
    }, "La faire aujourd\u2019hui")), isOpen && confirm?.catchUp && confirm.item.key === item.key && /*#__PURE__*/React.createElement("div", {
      className: "notice warning stack-sm",
      role: "alert"
    }, /*#__PURE__*/React.createElement("p", null, confirm.why, " La faire quand m\xEAme aujourd\u2019hui ?"), /*#__PURE__*/React.createElement("div", {
      className: "button-row"
    }, /*#__PURE__*/React.createElement(PTButton, {
      primary: true,
      onClick: () => catchUp(item, true)
    }, "Oui, aujourd\u2019hui"), /*#__PURE__*/React.createElement(PTButton, {
      quiet: true,
      onClick: () => setConfirm(null)
    }, "Non"))), isOpen && moving === item.key && movePanel(item, d.date)))));
  })), typeof PTTrip === 'function' && !SP.tripNext(data, now) && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => go('mishap', 'trip')
  }, "Je pars en d\xE9placement \u2192"), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: exportIcs
  }, "Ajouter 4 semaines \xE0 mon agenda \u2192"), /*#__PURE__*/React.createElement("details", {
    className: "disclosure"
  }, /*#__PURE__*/React.createElement("summary", null, "Les r\xE8gles du calendrier"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, /*#__PURE__*/React.createElement("li", null, "Pas de jambes lourdes la veille ni le lendemain d\u2019un match."), /*#__PURE__*/React.createElement("li", null, "48 heures entre deux s\xE9ances de jambes lourdes."), /*#__PURE__*/React.createElement("li", null, "Une seule s\xE9ance par jour, et autant de s\xE9ances que tu en as choisi (force + cardio)."), /*#__PURE__*/React.createElement("li", null, "Un jour de club : pas de jambes lourdes ni de cardio (le club en fait d\xE9j\xE0), une force l\xE9g\xE8re possible, et l\u2019\xE9chauffement avant l\u2019entra\xEEnement."), /*#__PURE__*/React.createElement("li", null, "D\xE9crassage et isom\xE9trie les jours de club : des bonus, jamais compt\xE9s comme manqu\xE9s."), /*#__PURE__*/React.createElement("li", null, "Skills, tir et vivacit\xE9 se font \xE0 la carte, dans Extra."), /*#__PURE__*/React.createElement("li", null, "Le soin reste toujours l\xE0 tant qu\u2019une douleur est active.")), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Ce sont des conventions d\u2019entra\xEEnement courantes, pas des normes m\xE9dicales (voir les sources du plan)."))));
}

// Lot 61 : rythme durable. Le coach compare ta semaine à ce qui tient 6 à 12 mois, dit pourquoi, et propose. Rien ne change sans toi.
const ptRhythmAccept = ({
  update,
  notify
}, advice) => {
  update(s => ({
    ...s,
    calendar: SP.setRhythm(s, advice.to, PT.dateKey())
  }));
  notify(`Rythme « ${advice.name} » à partir du ${ptLongDay(advice.from)}.`);
};
function PTRhythmAdvised({
  advice
}) {
  return /*#__PURE__*/React.createElement("dl", {
    className: "rhythm-weeks"
  }, advice.club && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, "Avec ", advice.club.clubs, " jour", advice.club.clubs > 1 ? 's' : '', " de club"), /*#__PURE__*/React.createElement("dd", null, SP.rhythmText(advice.club))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, advice.club ? 'Sans club' : 'Ta semaine'), /*#__PURE__*/React.createElement("dd", null, SP.rhythmText(advice.noClub))));
}
function PTRhythm({
  data,
  update,
  notify
}) {
  // Relit plusieurs semaines : calculé seulement quand les données ou le jour changent.
  const now = PT.dateKey(),
    a = React.useMemo(() => SP && SP.rhythmAdvice ? SP.rhythmAdvice(data, now) : null, [data, now]);
  if (!a) return null;
  return /*#__PURE__*/React.createElement("section", {
    className: `card stack-sm rhythm is-${a.verdict}`,
    "aria-labelledby": "rhythm-title"
  }, /*#__PURE__*/React.createElement("h2", {
    id: "rhythm-title"
  }, a.pending ? 'Mon rythme' : a.label, "."), !a.pending && /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, a.reasons.map(r => /*#__PURE__*/React.createElement("li", {
    key: r
  }, r))), a.pending ? /*#__PURE__*/React.createElement("p", {
    className: "notice",
    role: "status"
  }, "Rythme \xAB ", SP.RHYTHMS[a.pending.level].name, " \xBB \xE0 partir du ", ptLongDay(a.pending.from), ".") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h3", null, a.change ? `Conseillé : « ${a.name} »` : `Ton rythme : « ${a.name} »`), /*#__PURE__*/React.createElement(PTRhythmAdvised, {
    advice: a
  }), a.change && /*#__PURE__*/React.createElement(PTButton, {
    primary: a.verdict !== 'ok',
    onClick: () => ptRhythmAccept({
      update,
      notify
    }, a)
  }, "Passer \xE0 ce rythme")), /*#__PURE__*/React.createElement("details", {
    className: "disclosure"
  }, /*#__PURE__*/React.createElement("summary", null, "Ma feuille de route sur 12 mois"), /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("dl", {
    className: "rhythm-road"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, "Mois 1 et 2"), /*#__PURE__*/React.createElement("dd", null, /*#__PURE__*/React.createElement("strong", null, "Installer."), " Venir \xE0 chaque rendez-vous, m\xEAme court.")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, "Mois 3 \xE0 6"), /*#__PURE__*/React.createElement("dd", null, /*#__PURE__*/React.createElement("strong", null, "Construire."), " Une s\xE9ance de plus, si 4 semaines de suite sont tenues.")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, "Mois 6 \xE0 12"), /*#__PURE__*/React.createElement("dd", null, /*#__PURE__*/React.createElement("strong", null, "Tenir."), " 2 s\xE9ances de force par semaine, m\xEAme en pleine saison."))), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Des s\xE9ances plus l\xE9g\xE8res reviennent r\xE9guli\xE8rement : c\u2019est d\xE9j\xE0 pr\xE9vu dans les doses de ton \xE9tape. Les dates sont un rep\xE8re, tes semaines tenues d\xE9cident."))));
}
// Lot 68 : la nouvelle semaine, proposée sur l'accueil jusqu'à ce qu'elle soit activée. Un seul appui fait tout ; rien ne change avant.
// Elle montre la vraie semaine de lundi prochain, calculée avec ses réglages.
function ptFullWeek(s, {
  barbell,
  now = PT.dateKey()
}) {
  const a = s.dossier && s.dossier.answers || {},
    rest = (a.priorities || []).filter(g => g !== 'strength'),
    priorities = ['strength', ...['injury', 'vertical'].filter(g => rest.includes(g)), ...rest.filter(g => !['injury', 'vertical'].includes(g))].slice(0, 3);
  const measurable = (a.measurable || []).filter(x => x !== 'dunk');
  return {
    ...s,
    calendar: SP.setExtra(s, {}, now),
    profile: {
      ...s.profile,
      ...(barbell ? {
        barbellSolo: true
      } : {})
    },
    dossier: {
      ...s.dossier,
      answers: {
        ...a,
        priorities,
        ...(a.measurable ? {
          measurable
        } : {})
      }
    },
    ...(s.player ? {
      player: {
        ...s.player,
        goals: priorities
      }
    } : {})
  };
}
function PTNewWeek({
  data,
  update,
  go,
  notify
}) {
  const now = PT.dateKey(),
    [barbell, setBarbell] = usePTState(true),
    cal = SP ? SP.validateCalendar(data.calendar) || SP.blankCalendar() : {},
    FO = window.SessionFocus;
  const ready = !!SP && !!SP.setExtra && !cal.extra && data.draft?.status !== 'active' && !(cal.extraNo && PT.dayDiff(now, cal.extraNo) < 7) && !!FO && !!FO.brief(data) && !PT.safety(data).blocked && !window.TrainingLoad?.restrictions?.(data, now);
  const next = React.useMemo(() => ready ? ptFullWeek(data, {
    barbell,
    now
  }) : null, [data, barbell, ready]);
  if (!next) return null;
  const from = next.calendar.extra.from,
    days = SP.weekSchedule(next, from, now).days,
    hasBar = data.owned.includes('barbell') && !data.profile.safeties;
  const on = () => {
    update(s => ptFullWeek(s, {
      barbell: hasBar && barbell,
      now
    }));
    notify(`Activée. Elle commence ${from === now ? 'aujourd’hui' : `lundi ${Number(from.slice(8))}`}.`);
    go('calendar', from === now ? null : 'prochaine');
  };
  const later = () => {
    update(s => ({
      ...s,
      calendar: {
        ...(SP.validateCalendar(s.calendar) || SP.blankCalendar()),
        extraNo: now
      }
    }));
    notify('Je te la repropose dans une semaine.');
  };
  return /*#__PURE__*/React.createElement("section", {
    className: "card stack-sm new-week sport-reveal",
    "aria-labelledby": "new-week-title"
  }, /*#__PURE__*/React.createElement("h2", {
    id: "new-week-title"
  }, "Ta nouvelle semaine est pr\xEAte."), /*#__PURE__*/React.createElement("ol", {
    className: "new-week-days"
  }, days.map(d => {
    const items = d.items.filter(x => x.type !== 'care' && x.type !== 'warmup');
    return /*#__PURE__*/React.createElement("li", {
      key: d.date
    }, /*#__PURE__*/React.createElement("span", null, d.label.slice(0, 3)), /*#__PURE__*/React.createElement("em", null, [...items.map(x => `${ptCleanTitle(x.label)}, ${x.minutes} min`), ...(d.club.practice ? ['Club'] : [])].join(' + ') || 'Repos'));
  })), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Objectifs : ", (next.dossier.answers.priorities || []).map(g => FO.GOALS[g].toLowerCase()).join(', '), ".", (data.dossier?.answers?.measurable || []).includes('dunk') ? ' Le dunk est décoché.' : ''), hasBar && /*#__PURE__*/React.createElement("label", {
    className: "check-label"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: barbell,
    onChange: e => setBarbell(e.target.checked)
  }), "Squat et d\xE9velopp\xE9 couch\xE9 \xE0 la barre, sans rack\xA0: j\u2019ai l\u2019habitude."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: on
  }, from === now ? 'Activer aujourd’hui' : `Activer à partir de lundi ${Number(from.slice(8))}`, /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: later
  }, "Plus tard"));
}
// Accueil : la même proposition, courte, une fois. « Non merci » la range pour 4 semaines. Le bilan de la semaine passe d'abord.
function PTRhythmCard({
  data,
  update,
  go,
  notify
}) {
  const now = PT.dateKey(),
    a = React.useMemo(() => !SP || !SP.rhythmAdvice || ptReviewWaiting(data) || SP.rhythmLevel(data, now) === null && !!data.calendar?.extra ? null : SP.rhythmAdvice(data, now), [data, now]);
  if (!a || !a.card) return null;
  return /*#__PURE__*/React.createElement("section", {
    className: `card stack-sm rhythm is-${a.verdict}`,
    "aria-labelledby": "rhythm-card-title"
  }, /*#__PURE__*/React.createElement("h2", {
    id: "rhythm-card-title"
  }, a.label, "."), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, a.reasons.map(r => /*#__PURE__*/React.createElement("li", {
    key: r
  }, r))), /*#__PURE__*/React.createElement(PTRhythmAdvised, {
    advice: a
  }), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => ptRhythmAccept({
      update,
      notify
    }, a)
  }, "Passer \xE0 ce rythme"), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => {
      update(s => ({
        ...s,
        calendar: SP.refuseRhythm(s, PT.dateKey())
      }));
      notify('Ton réglage reste le même. On en reparle dans 4 semaines.');
    }
  }, "Non merci"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => go('themes')
  }, "Voir le d\xE9tail")));
}

// Lot 46 : « Ma semaine » remplace « Mes thèmes ». Un seul endroit pour ce qui fixe la semaine :
// jours de club, jour de match, jours de repos, nombre de séances (force + cardio). Skills, tir et circuit sont dans Extra.
function PTProgramSettings({
  data,
  update,
  go,
  notify
}) {
  if (!SP) return /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Planning indisponible.");
  const now = PT.dateKey(),
    monday = SP.mondayOf(now),
    BC = window.BasketCardio,
    BPF = window.BasketProfile;
  const bp = data.basketProfile || (BPF ? BPF.blank() : {
    practiceDays: [],
    matchDay: null
  });
  const club = bp.practiceDays || [],
    matchDay = Number.isInteger(bp.matchDay) ? bp.matchDay : null;
  const free = SP.freeDays(data),
    week = data.calendar && data.calendar.week || {};
  const isRest = wd => week[wd] === 'off' || !free.includes(wd);
  const total = SP.target(data),
    cardioN = BC ? BC.perWeek(data) : 0;
  const forceDays = window.BasketPathway && data.pathway && data.pathway.status !== 'archived' ? window.BasketPathway.stepById(data.pathway.step).days.length : null;
  const dossierWith = (s, patch) => {
    const PD = window.PlayerDossier,
      base = s.dossier || (PD ? PD.blank() : {
        answers: {}
      });
    return {
      ...base,
      answers: {
        ...(base.answers || {}),
        ...patch
      }
    };
  };
  // Jours de club et de match : écrits dans « Mon jeu » (basketProfile) et dans le dossier, pour qu'ils restent d'accord.
  const setClub = (days, match) => update(s => {
    const practice = [...new Set(days)].filter(d => d !== match).sort((a, b) => a - b);
    const prev = s.basketProfile || (BPF ? BPF.blank() : {});
    const next = {
      ...prev,
      practiceDays: practice,
      matchDay: match
    };
    return {
      ...s,
      basketProfile: BPF ? BPF.validate(next) || next : next,
      dossier: dossierWith(s, {
        club: practice.length || match !== null ? 'yes' : s.dossier?.answers?.club || 'no',
        practiceDays: practice,
        matchDay: match === null ? 'none' : match
      })
    };
  });
  const toggleClub = wd => setClub(club.includes(wd) ? club.filter(d => d !== wd) : [...club, wd], matchDay);
  const toggleRest = wd => update(s => {
    const date = SP.at(monday, wd),
      rest = isRest(wd);
    let next = {
      ...s,
      calendar: SP.setDayMode(s, date, rest ? 'auto' : 'off', {
        every: true
      })
    };
    const days = SP.freeDays(s);
    if (rest && !days.includes(wd)) next = {
      ...next,
      dossier: dossierWith(s, {
        freeDays: [...days, wd].sort((a, b) => a - b)
      })
    };
    return next;
  });
  // Lot 61 : choisir soi-même un nombre de séances quitte le rythme conseillé (en gardant l'autre chiffre).
  const setSessions = n => update(p => {
    const s = SP.manualRhythm(p, now);
    return {
      ...s,
      dossier: dossierWith(s, {
        sessions: String(n)
      }),
      profile: {
        ...s.profile,
        weeklyTarget: n
      }
    };
  });
  const setCardio = n => update(p => {
    const s = SP.manualRhythm(p, now);
    return {
      ...s,
      cardio: {
        ...(s.cardio || {}),
        perWeek: n,
        chosen: true
      }
    };
  });
  // Un rythme ou une semaine complète qui commence lundi : on montre cette semaine-là, pas celle qui se termine.
  const cal0 = SP.validateCalendar(data.calendar) || SP.blankCalendar(),
    coming = [...(cal0.rhythm || []).map(r => r.from), cal0.extra?.from].filter(d => d && d > monday && d <= SP.at(monday, 7)).sort().pop() || null,
    ref = coming || monday;
  const sched = SP.weekSchedule(data, ref, now),
    items = sched.days.flatMap(d => d.items);
  const nForce = items.filter(x => ['pathway', 'reset', 'muscu'].includes(x.type)).length,
    nWod = items.filter(x => x.kind === 'wod').length,
    nCardio = items.filter(x => x.type === 'cardio').length - nWod,
    nSmall = items.filter(x => x.small).length;
  const off = SP.themesOff ? SP.themesOff(data, now) : [];
  const dayChips = (on, toggle, label) => /*#__PURE__*/React.createElement("div", {
    className: "week-days-pick",
    role: "group",
    "aria-label": label
  }, SP.DAYS.map((d, i) => /*#__PURE__*/React.createElement("button", {
    key: d,
    type: "button",
    className: `chip${on(i) ? ' is-selected' : ''}`,
    "aria-pressed": on(i),
    onClick: () => toggle(i)
  }, d.slice(0, 3))));
  const rhythm = SP.rhythmWeek(data, ref),
    extra = cal0.extra || null,
    picked = extra ? ['flush', 'iso', 'wod'].filter(k => extra[k]) : [];
  const setExtra = list => update(s => ({
    ...s,
    calendar: SP.setExtra(s, {
      flush: list.includes('flush'),
      iso: list.includes('iso'),
      wod: list.includes('wod')
    }, now)
  }));
  const goals = (data.dossier?.answers?.priorities || []).map(g => window.SessionFocus?.GOALS[g]).filter(Boolean);
  const parts = [`${nForce} force${nForce > 1 ? 's' : ''}`, ...(nCardio || !nWod ? [`${nCardio} cardio`] : []), ...(nWod ? ['1 WOD'] : []), ...(nSmall ? [`${nSmall} courte${nSmall > 1 ? 's' : ''}`] : [])];
  return /*#__PURE__*/React.createElement("div", {
    className: "stack-lg program-settings"
  }, /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", null, coming ? 'Dès lundi' : 'Cette semaine', " : ", parts.join(' + ')), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Change un r\xE9glage : la semaine se refait seule.")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "S\xE9ances en plus de la force"), /*#__PURE__*/React.createElement(PTChips, {
    multi: true,
    value: picked,
    onChange: setExtra,
    options: [{
      value: 'flush',
      label: 'Décrassage'
    }, {
      value: 'iso',
      label: 'Isométrie & gainage'
    }, {
      value: 'wod',
      label: 'WOD'
    }]
  }), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "D\xE9crassage le 1er jour de club, isom\xE9trie le 2e, WOD un jour sans club.")), data.owned.includes('barbell') && /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Squat et d\xE9velopp\xE9 couch\xE9"), /*#__PURE__*/React.createElement(PTChips, {
    value: !!(data.profile.barbellSolo || data.profile.safeties),
    onChange: v => {
      update(s => ({
        ...s,
        profile: {
          ...s.profile,
          barbellSolo: v,
          ...(v ? {} : {
            safeties: false
          })
        }
      }));
      notify(v ? 'À la barre dès la prochaine séance.' : 'Aux haltères dès la prochaine séance.');
    },
    options: [{
      value: true,
      label: 'À la barre'
    }, {
      value: false,
      label: 'Aux haltères'
    }]
  }), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "\xC0 la barre, seul : 2 r\xE9p\xE9titions en r\xE9serve, disques non serr\xE9s. Juste pour une fois ? Touche \xAB Remplacer \xBB pendant la s\xE9ance.")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Mes objectifs"), goals.length > 0 ? /*#__PURE__*/React.createElement("ol", {
    className: "program-goals"
  }, goals.map(g => /*#__PURE__*/React.createElement("li", {
    key: g
  }, g))) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Pas encore choisis."), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => go('dossier-q', 'goals')
  }, "Changer mes objectifs \u2192")), off.map(t => /*#__PURE__*/React.createElement("div", {
    key: t.id,
    className: "theme-undo",
    role: "status"
  }, /*#__PURE__*/React.createElement("p", null, t.label, " ", t.until ? `en pause jusqu’au ${ptLongDay(t.until)}` : 'éteint', " : rien de ce th\xE8me au planning."), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => update(s => ({
      ...s,
      themes: SP.setTheme(s, t.id, true, {
        now
      })
    }))
  }, "Rallumer"))), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Entra\xEEnements au club"), dayChips(i => club.includes(i), toggleClub, 'Jours d’entraînement au club'), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Ces jours-l\xE0 : \xE9chauffement avant le club, pas de jambes lourdes ni de cardio en plus."), club.length > 0 && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => go('mishap', 'cluboff')
  }, SP.clubPause(data, now) ? `${SP.clubPause(data, now).text} Modifier →` : 'Entraînement annulé, un jour ou une période ? →')), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Jour de match"), /*#__PURE__*/React.createElement("div", {
    className: "chips",
    role: "group",
    "aria-label": "Jour de match"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: `chip${matchDay === null ? ' is-selected' : ''}`,
    "aria-pressed": matchDay === null,
    onClick: () => setClub(club, null)
  }, "Aucun"), SP.DAYS.map((d, i) => /*#__PURE__*/React.createElement("button", {
    key: d,
    type: "button",
    className: `chip${matchDay === i ? ' is-selected' : ''}`,
    "aria-pressed": matchDay === i,
    onClick: () => setClub(club, i)
  }, d.slice(0, 3))))), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Jours de repos"), dayChips(isRest, toggleRest, 'Jours de repos')), (() => {
    const manual = /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("section", {
      className: "stack-sm"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, "S\xE9ances de force par semaine"), /*#__PURE__*/React.createElement(PTChips, {
      value: rhythm ? rhythm.force : Math.min(total, 5),
      onChange: setSessions,
      options: [1, 2, 3, 4, 5].map(n => ({
        value: n,
        label: String(n)
      }))
    }), forceDays && total > forceDays ? /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, "Ton \xE9tape compte ", forceDays, " s\xE9ances de force par semaine : au-del\xE0, rien de plus n\u2019est ajout\xE9.") : /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, "Le cardio se r\xE8gle juste en dessous.")), BC && /*#__PURE__*/React.createElement("section", {
      className: "stack-sm"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, "Cardio, club compris"), /*#__PURE__*/React.createElement(PTChips, {
      value: rhythm ? null : cardioN,
      onChange: setCardio,
      options: [1, 2, 3].map(n => ({
        value: n,
        label: String(n)
      }))
    }), /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, "Chaque entra\xEEnement au club compte comme un cardio ; il en reste au moins un \xE0 faire toi-m\xEAme.")));
    return rhythm ? /*#__PURE__*/React.createElement("details", {
      className: "disclosure"
    }, /*#__PURE__*/React.createElement("summary", null, "R\xE9gler moi-m\xEAme le nombre de s\xE9ances"), /*#__PURE__*/React.createElement("div", {
      className: "stack-lg"
    }, /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, "\xC7a met ton rythme conseill\xE9 en pause, d\xE8s cette semaine."), manual)) : manual;
  })(), /*#__PURE__*/React.createElement("details", {
    className: "disclosure program-place"
  }, /*#__PURE__*/React.createElement("summary", null, "O\xF9 je m\u2019entra\xEEne"), /*#__PURE__*/React.createElement("div", {
    className: "stack-lg"
  }, SP.setOutside && /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Exercices en ext\xE9rieur"), /*#__PURE__*/React.createElement(PTChips, {
    value: SP.validateCalendar(data.calendar)?.outside !== false,
    onChange: v => {
      update(s => ({
        ...s,
        calendar: SP.setOutside(s, v)
      }));
      notify(v ? 'Je te demande avant chaque séance : dehors ou à la maison.' : 'Tout se fait à la maison : même travail, dans 2 m × 2 m.');
    },
    options: [{
      value: true,
      label: 'Me demander'
    }, {
      value: false,
      label: 'Non, tout à la maison'
    }]
  }), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Me demander : avant chaque s\xE9ance de terrain ou de course, tu choisis dehors ou \xE0 la maison. \xC0 la maison, c\u2019est le m\xEAme travail, dans 2 m \xD7 2 m."), /*#__PURE__*/React.createElement(PTChips, {
    value: !!data.calendar?.homeQuiet,
    onChange: v => update(s => {
      const {
        homeQuiet,
        ...cal
      } = SP.validateCalendar(s.calendar) || SP.blankCalendar();
      return {
        ...s,
        calendar: v ? {
          ...cal,
          homeQuiet: true
        } : cal
      };
    }),
    options: [{
      value: false,
      label: 'Je peux sauter'
    }, {
      value: true,
      label: 'Sans bruit'
    }]
  }), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Sans bruit : aucun saut dans les s\xE9ances \xE0 la maison (voisins, tard le soir).")), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Terrain de basket"), /*#__PURE__*/React.createElement(PTChips, {
    value: !!(data.calendar && data.calendar.courtNear),
    onChange: v => update(s => ({
      ...s,
      calendar: {
        ...(SP.validateCalendar(s.calendar) || SP.blankCalendar()),
        courtNear: v
      }
    })),
    options: [{
      value: false,
      label: 'Loin de chez moi'
    }, {
      value: true,
      label: 'À côté'
    }]
  }), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Loin : chaque s\xE9ance se fait \xE0 un seul endroit.")))), /*#__PURE__*/React.createElement(PTRhythm, {
    data: data,
    update: update,
    notify: notify
  }));
}
const diff0 = (a, b) => PT.dayDiff(a, b);

// Lot 42 : faire aujourd'hui la séance d'un autre jour de la semaine (pluie, envie, contrainte).
// Les deux journées s'échangent ; le reste de la semaine ne bouge pas. Une règle de charge cassée demande confirmation.
function PTSwapPicker({
  data,
  update,
  notify,
  after
}) {
  const [pending, setPending] = usePTState(null);
  const SPx = window.SeasonPlan,
    now = PT.dateKey();
  if (!SPx || !SPx.swapOptions) return null;
  const opts = SPx.swapOptions(data, now);
  if (!opts.length) return /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Plus aucune s\xE9ance pr\xE9vue d\u2019ici dimanche : rien \xE0 \xE9changer cette semaine.");
  const pick = (date, confirmed = false) => {
    const r = SPx.swapDays(data, now, date, now);
    if (!r.ok) {
      notify(r.why);
      return;
    }
    if (r.warnings.length && !confirmed) {
      setPending({
        date,
        warnings: r.warnings
      });
      return;
    }
    update(s => ({
      ...s,
      calendar: r.calendar
    }));
    notify(r.why);
    setPending(null);
    if (after) after();
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "swap-picker stack-sm"
  }, opts.map(d => /*#__PURE__*/React.createElement("button", {
    key: d.date,
    className: "home-action swap-day",
    "aria-pressed": pending?.date === d.date,
    onClick: () => pick(d.date)
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "refresh"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Faire celle du ", d.label.toLowerCase(), " aujourd\u2019hui"), /*#__PURE__*/React.createElement("small", null, d.items.map(x => x.label).join(' + '))), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))), pending && /*#__PURE__*/React.createElement("div", {
    className: "notice warning stack-sm",
    role: "alert"
  }, /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, "Attention :"), " ", pending.warnings.join(' ')), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => pick(pending.date, true)
  }, "\xC9changer quand m\xEAme"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => setPending(null)
  }, "Choisir un autre jour"))), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Ce qui \xE9tait pr\xE9vu aujourd\u2019hui part \xE0 la place de cette s\xE9ance. Le reste de la semaine ne bouge pas, et tu peux annuler l\u2019\xE9change depuis l\u2019accueil."));
}

// Choix des créneaux proposés à l'IA architecte : la liste fermée de chaque créneau (exercices du créneau + fiches basket du même mouvement).
function ptArchitectSlots(data) {
  const BP = window.BasketPathway,
    p = data.pathway;
  if (!BP) return {};
  const step = BP.stepById(p ? p.step : 1),
    out = {};
  step.days.forEach(day => day.slots.forEach((slot, i) => {
    const base = slot.ids.map(id => PT.catalog.find(e => e.id === id)).filter(Boolean);
    const pattern = base[0]?.pattern,
      extra = PT.catalog.filter(e => e.transfer && !e.protocolOnly && e.pattern === pattern && !slot.ids.includes(e.id) && (step.id >= 3 || !e.impact)).slice(0, 6);
    out[`${step.id}${day.key}${i}`] = [...base, ...extra].map(e => ({
      id: e.id,
      name: e.name,
      transfer: e.transfer || ''
    }));
  }));
  return out;
}
function PTRoadmap({
  data,
  update,
  go,
  notify
}) {
  const [loading, setLoading] = usePTState(false),
    [error, setError] = usePTState(''),
    [allPhases, setAllPhases] = usePTState(false);
  if (!SP) return /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Plan indisponible.");
  const built = SP.build(data),
    arch = data.seasonPlan?.architect,
    BP = window.BasketPathway;
  const gate = data.pathway && BP ? BP.gate(PT, data, data.pathway) : null;
  const ask = async () => {
    setLoading(true);
    setError('');
    const JP = window.PlayerProfile,
      AP = window.AthleticProfile;
    const context = {
      dossier: window.PlayerDossier?.summary(data.dossier) || null,
      priorities: JP && data.player ? JP.priorities({
        ...data.player,
        court: data.basketProfile
      }, data.athletic).slice(0, 5).map(p => p.label) : [],
      targets: AP && data.athletic ? AP.targets(data.athletic, data.player || {}, 3).map(t => t.label) : [],
      phase: built.current.phase?.name,
      phases: built.phases.map(p => p.name),
      slots: ptArchitectSlots(data)
    };
    try {
      const r = await fetch('/api/coach', {
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          mode: 'plan',
          context,
          messages: [{
            role: 'user',
            text: 'Construis mon plan : diagnostic, accents par phase, choix par créneau, règles personnelles.'
          }]
        })
      });
      const j = await r.json();
      if (!r.ok || j.error) throw new Error(j.error || 'Le coach ne répond pas.');
      const architect = SP.validateArchitect({
        ...j,
        date: PT.dateKey()
      });
      update(s => ({
        ...s,
        seasonPlan: {
          ...(SP.validate(s.seasonPlan) || SP.blank()),
          architect
        }
      }));
      notify('Plan mis à jour par l’architecte. Les choix restent filtrés par tes douleurs et ton matériel.');
    } catch (e) {
      setError('L’architecte n’est pas joignable (hors connexion ?). Ton plan reste construit par l’app.');
    }
    setLoading(false);
  };
  const set = patch => update(s => ({
    ...s,
    seasonPlan: {
      ...(SP.validate(s.seasonPlan) || SP.blank()),
      ...patch
    }
  }));
  return /*#__PURE__*/React.createElement("div", {
    className: "stack-lg"
  }, /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, built.returnRange ? `Repère : ${built.returnRange.min} à ${built.returnRange.max} semaines jusqu’au retour au jeu, si les tests suivent. Ce n’est pas une promesse.` : 'Les phases s’enchaînent à ton rythme, validées par tes tests.'), built.need.reasons.length > 0 && /*#__PURE__*/React.createElement("details", {
    className: "disclosure"
  }, /*#__PURE__*/React.createElement("summary", null, "Pourquoi ce plan"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, built.need.reasons.map(r => /*#__PURE__*/React.createElement("li", {
    key: r
  }, r))))), /*#__PURE__*/React.createElement("ol", {
    className: "roadmap"
  }, built.phases.map((ph, i) => {
    const near = allPhases || i === built.current.index || i === built.current.index + 1;
    return /*#__PURE__*/React.createElement("li", {
      key: ph.id,
      className: `roadmap-step${i === built.current.index ? ' is-current' : i < built.current.index ? ' is-done' : ''}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "roadmap-dot",
      "aria-hidden": "true"
    }), /*#__PURE__*/React.createElement("div", {
      className: "stack-sm"
    }, /*#__PURE__*/React.createElement("div", {
      className: "topline"
    }, /*#__PURE__*/React.createElement("strong", null, ph.name), /*#__PURE__*/React.createElement("span", {
      className: "caption"
    }, ph.weeks)), i === built.current.index && /*#__PURE__*/React.createElement("p", {
      className: "badge"
    }, "Tu es ici \xB7 semaine ", built.current.week, built.deload ? ' · semaine allégée' : ''), near && /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, ph.goal), i === built.current.index && ph.rules && /*#__PURE__*/React.createElement("ul", {
      className: "reason-list"
    }, ph.rules.map(r => /*#__PURE__*/React.createElement("li", {
      key: r
    }, r))), arch?.accents?.filter(a => ph.name.toLowerCase().includes(a.phase.toLowerCase()) || a.phase === ph.id).map(a => /*#__PURE__*/React.createElement("p", {
      key: a.text,
      className: "court-transfer"
    }, /*#__PURE__*/React.createElement(PTIcon, {
      name: "spark",
      size: 16
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Accent de l\u2019architecte"), a.text)))));
  })), !allPhases && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => setAllPhases(true)
  }, "Voir le d\xE9tail de toutes les phases"), gate?.last && gate.ready && !data.seasonPlan?.devStart && /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => {
      set({
        devStart: PT.dateKey()
      });
      notify('Phase de développement lancée : cycles de 4 semaines.');
    }
  }, "Commencer le d\xE9veloppement"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Prochain point de test : ", ptShortDay(built.nextTest), ". D\xE9tente, sprint et douleur font avancer le plan."), /*#__PURE__*/React.createElement("section", {
    className: "card stack"
  }, /*#__PURE__*/React.createElement("h2", null, "L\u2019architecte (IA)"), arch ? /*#__PURE__*/React.createElement(React.Fragment, null, arch.message && /*#__PURE__*/React.createElement("p", null, arch.message), arch.priorities.length > 0 && /*#__PURE__*/React.createElement("ol", {
    className: "stack-sm"
  }, arch.priorities.map((p, i) => /*#__PURE__*/React.createElement("li", {
    key: p.label,
    className: "dossier-priority"
  }, /*#__PURE__*/React.createElement("b", null, i + 1), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, p.label), /*#__PURE__*/React.createElement("small", null, p.why))))), arch.rules.length > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h3", null, "Tes r\xE8gles personnelles"), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, arch.rules.map(r => /*#__PURE__*/React.createElement("li", {
    key: r
  }, r)))), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, Object.keys(arch.choices).length, " choix d\u2019exercices appliqu\xE9s \xE0 tes s\xE9ances, toujours filtr\xE9s par tes douleurs et ton mat\xE9riel. Mis \xE0 jour le ", arch.date ? ptShortDay(arch.date) : '—', ".")) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "L\u2019architecte lit ton dossier et choisit, pour chaque cr\xE9neau, l\u2019exercice le plus utile parmi une liste ferm\xE9e. La s\xE9curit\xE9 reste dans l\u2019app."), error && /*#__PURE__*/React.createElement("p", {
    className: "error",
    role: "alert"
  }, error), /*#__PURE__*/React.createElement(PTButton, {
    primary: !arch,
    disabled: loading,
    onClick: ask
  }, loading ? 'L’architecte réfléchit…' : arch ? 'Refaire le plan avec l’architecte' : 'Demander à l’architecte')));
}

// Bilan de la semaine passée encore affiché sur l'accueil ?
function ptReviewWaiting(data) {
  const monday = SP.at(SP.mondayOf(PT.dateKey()), -7);
  if ((data.weeklyReviews || []).some(r => r.monday === monday)) return false;
  const r = SP.review(data, monday);
  return !!(r.planned || r.tests.length || r.weight);
}
// Bilan de la semaine écoulée : carte de l'accueil, une fois par semaine.
function PTWeekReview({
  data,
  update,
  notify
}) {
  const [ai, setAi] = usePTState(null),
    [loading, setLoading] = usePTState(false);
  if (!SP) return null;
  const monday = SP.at(SP.mondayOf(PT.dateKey()), -7),
    done = (data.weeklyReviews || []).some(r => r.monday === monday);
  if (done) return null;
  const r = SP.review(data, monday);
  if (!r.planned && !r.tests.length && !r.weight) return null;
  const close = accepted => update(s => {
    let next = s;
    accepted.forEach(id => {
      next = SP.applySuggestion(next, id);
    });
    return {
      ...next,
      weeklyReviews: [...(s.weeklyReviews || []), {
        monday,
        date: PT.dateKey(),
        accepted,
        message: ai || ''
      }].slice(-26)
    };
  });
  const askAi = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          mode: 'review',
          context: {
            review: r,
            suggestions: r.suggestions
          },
          messages: [{
            role: 'user',
            text: 'Fais le debrief de ma semaine.'
          }]
        })
      });
      const j = await res.json();
      if (!res.ok || j.error) throw new Error();
      setAi(j.message);
    } catch (e) {
      notify('Debrief IA indisponible : le bilan ci-dessus reste valable.');
    }
    setLoading(false);
  };
  // Lot 47 : carte courte, sous la séance du jour. Le détail s'ouvre à la demande ; « C'est noté » la range.
  const hasLighter = r.suggestions.some(s => s.id === 'lighter');
  return /*#__PURE__*/React.createElement("section", {
    className: "card stack-sm week-review"
  }, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, "Semaine derni\xE8re"), /*#__PURE__*/React.createElement("h2", null, r.done, " s\xE9ance", r.done > 1 ? 's' : '', " sur ", r.planned, "."), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, r.done >= r.planned ? 'Semaine tenue. On garde le même rythme.' : r.done === 0 ? 'Rien à rattraper : on repart sur ta semaine normale.' : 'On ne cumule pas d’une semaine à l’autre : ta semaine reste la même.'), /*#__PURE__*/React.createElement("details", {
    className: "disclosure week-review-more"
  }, /*#__PURE__*/React.createElement("summary", null, "Voir le bilan"), /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, r.missed.length > 0 && /*#__PURE__*/React.createElement("li", null, "Manqu\xE9es : ", r.missed.join(', '), "."), r.weight && /*#__PURE__*/React.createElement("li", null, "Poids : ", r.weight.value, " kg", r.weight.change !== null ? ` (${r.weight.change > 0 ? '+' : ''}${r.weight.change} kg)` : '', "."), r.shooting && /*#__PURE__*/React.createElement("li", null, "Tir : ", r.shooting.made, "/", r.shooting.attempts, " (", r.shooting.pct, " %)."), r.tests.length > 0 && /*#__PURE__*/React.createElement("li", null, r.tests.length, " test", r.tests.length > 1 ? 's' : '', " mesur\xE9", r.tests.length > 1 ? 's' : '', "."), r.pains.length > 0 && /*#__PURE__*/React.createElement("li", null, "Douleur active : ", r.pains.map(p => `${PT.regions[p.region]} ${p.severity}/10`).join(', '), ".")), ai && /*#__PURE__*/React.createElement("p", {
    className: "coach-quote"
  }, ai), r.suggestions.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, r.suggestions.map(s => /*#__PURE__*/React.createElement("p", {
    key: s.id,
    className: "fine"
  }, /*#__PURE__*/React.createElement("strong", null, s.label, "."), " ", s.why))), hasLighter && /*#__PURE__*/React.createElement(PTButton, {
    onClick: () => {
      close(['lighter']);
      notify('Semaine prochaine : une séance de moins.');
    }
  }, "Accepter : une s\xE9ance de moins"), !ai && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    disabled: loading,
    onClick: askAi
  }, loading ? 'Le coach lit ta semaine…' : 'Debrief du coach (IA)'))), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => {
      close([]);
      notify(hasLighter ? 'Bilan enregistré : ton plan reste le même.' : 'Bilan enregistré.');
    }
  }, "C\u2019est not\xE9"));
}

// Bandeau de la semaine sur l'accueil : un point par séance prévue, le jour J mis en avant ; un appui ouvre le calendrier.
// Lot 47 : une ligne « Ma progression · x/N cette semaine » à la place du radar de l'accueil.
function PTProgressLine({
  data,
  go
}) {
  if (!SP) return null;
  const now = PT.dateKey(),
    items = SP.weekSchedule(data, now, now).days.flatMap(d => d.items).filter(SP.counted);
  const done = items.filter(x => x.status === 'done').length;
  return /*#__PURE__*/React.createElement("button", {
    className: "progress-line sport-reveal",
    onClick: () => go('progress')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "chart",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("small", null, "Ma progression"), /*#__PURE__*/React.createElement("strong", null, done, "/", items.length, " cette semaine")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  }));
}
function PTWeekStrip({
  data,
  go
}) {
  if (!SP) return null;
  const now = PT.dateKey(),
    week = SP.weekSchedule(data, now, now),
    today = week.days.find(d => d.date === now);
  const next = today?.items.find(x => x.status === 'planned');
  return /*#__PURE__*/React.createElement("button", {
    className: "week-strip sport-reveal",
    onClick: () => go('calendar'),
    "aria-label": "Ouvrir ma semaine"
  }, /*#__PURE__*/React.createElement("span", {
    className: "week-strip-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, "Ma semaine", /*#__PURE__*/React.createElement("em", {
    className: "week-strip-open"
  }, "Calendrier \u2192")), /*#__PURE__*/React.createElement("strong", null, next ? `Aujourd’hui : ${next.label}` : today?.club.match ? 'Jour de match' : today?.club.practice ? 'Club ce soir' : 'Repos aujourd’hui')), /*#__PURE__*/React.createElement("span", {
    className: "week-strip-days"
  }, week.days.map(d => /*#__PURE__*/React.createElement("span", {
    key: d.date,
    className: `week-strip-day${d.date === now ? ' is-today' : ''}${d.club.match ? ' is-match' : ''}${d.club.practice ? ' is-club' : ''}`
  }, /*#__PURE__*/React.createElement("small", null, d.label.slice(0, 1)), /*#__PURE__*/React.createElement("em", null, Number(d.date.slice(8))), /*#__PURE__*/React.createElement("i", null, d.items.filter(x => x.type !== 'care' && x.type !== 'warmup').map(x => /*#__PURE__*/React.createElement("b", {
    key: x.key,
    className: `dot is-${x.status} type-${x.type}`
  })), d.club.match && /*#__PURE__*/React.createElement("b", {
    className: "dot is-match"
  })), (d.club.practice || d.club.match) && /*#__PURE__*/React.createElement("span", {
    className: "week-strip-club"
  }, d.club.match ? 'match' : 'club')))));
}