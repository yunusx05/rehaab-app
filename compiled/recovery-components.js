function _extends() { _extends = Object.assign ? Object.assign.bind() : function (target) { for (var i = 1; i < arguments.length; i++) { var source = arguments[i]; for (var key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; } } } return target; }; return _extends.apply(this, arguments); }
/* Lot 18 : récupération et imprévus. Échauffement / retour au calme visibles dans l'aperçu, étirements ciblés sur le personnage,
   et « Un imprévu aujourd'hui ? » qui demande d'abord la raison. Décisions dans rehab-warmup.js (routines, récup) et season-plan.js (report). */

// Lot 70 : en déplacement, l'état vu depuis la valise (poids du corps, élastiques emportés). Sinon, l'état tel quel.
const ptGear = (data, date = PT.dateKey()) => window.SeasonPlan?.tripState ? window.SeasonPlan.tripState(data, date) : data;
// Séance de déplacement du jour pour cet élément du planning, ou null hors déplacement. minutes : durée demandée à la place de celle du déplacement.
function ptTripPlan(data, item, minutes = null) {
  const SPL = window.SeasonPlan,
    TS = window.TripSession,
    date = item?.date || PT.dateKey(),
    trip = SPL?.tripOn ? SPL.tripOn(data, date) : null;
  if (!trip || !TS || !item) return null;
  const state = minutes ? {
    ...data,
    calendar: {
      ...data.calendar,
      trips: [{
        ...trip,
        from: date,
        to: date,
        minutes: minutes <= 15 ? 15 : minutes <= 20 ? 20 : 30
      }]
    }
  } : data;
  return TS.plan(PT, window.PlayerProfile, state, item, {
    date
  });
}

// Aperçu d'une séance : ce que seront l'échauffement guidé et le retour au calme (mêmes mouvements qu'au lancement, choisis pour la journée).
function PTRoutinePreview({
  data,
  plan
}) {
  const RW = window.RehabWarmup;
  if (!RW || !plan) return null;
  const r = RW.sessionRoutines(PT, window.PlayerProfile, data, plan);
  const mins = list => Math.max(1, Math.round(list.reduce((n, e) => n + ptMoveSeconds(e) + (e.rest || 0), 0) / 60));
  if (!r.warmup.length && !r.cooldown.length) return plan.warmupSeconds > 0 ? /*#__PURE__*/React.createElement("div", {
    className: "warmup"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "body",
    size: 26
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, "\xC9chauffement \xB7 ", Math.round(plan.warmupSeconds / 60), " min"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Des gestes faciles, avant de charger."))) : null;
  const row = (title, hint, list) => /*#__PURE__*/React.createElement("div", {
    className: "routine-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "topline"
  }, /*#__PURE__*/React.createElement("h3", null, title, " \xB7 ", mins(list), " min"), /*#__PURE__*/React.createElement("small", {
    className: "caption"
  }, list.length, " mouvements")), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, hint), /*#__PURE__*/React.createElement("ul", {
    className: "routine-chips"
  }, list.map(e => /*#__PURE__*/React.createElement("li", {
    key: e.id
  }, e.name))));
  // Lot 47 : replié sur une ligne ; le détail s'ouvre à la demande.
  const parts = [r.warmup.length ? `Échauffement${r.warmup.some(e => e.hip) ? ' hanche' : ''} ${mins(r.warmup)} min` : '', r.cooldown.length ? `${r.cooldown.some(e => e.hip) ? 'routine hanche' : 'retour au calme'} ${mins(r.cooldown)} min` : ''].filter(Boolean).join(' · ');
  return /*#__PURE__*/React.createElement("details", {
    className: "routine-preview card disclosure",
    "aria-label": "\xC9chauffement et retour au calme"
  }, /*#__PURE__*/React.createElement("summary", null, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Inclus"), " ", parts)), /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, r.warmup.length > 0 && row(r.warmup.some(e => e.hip) ? 'Échauffement du protocole hanche' : 'Échauffement guidé', r.warmup.some(e => e.hip) ? 'Celui de la vidéo du kiné, chronométré.' : 'Étirements dynamiques et activation, chronométrés. Il change chaque jour.', r.warmup), r.cooldown.length > 0 && (r.cooldown.some(e => e.hip) ? row('Routine hanche du jour', 'À la place des étirements de fin, puis une minute de respiration.', r.cooldown) : row('Retour au calme', 'Étirements tenus pour ce qui a travaillé, puis une minute de respiration.', r.cooldown))));
}

// Lot 19 : le matériel à sortir avant de commencer (exercices + échauffement + retour au calme), à cocher.
// En séance les routines sont déjà attachées ; dans l'aperçu on reprend celles du jour, comme PTRoutinePreview.
function PTGearList({
  plan,
  data
}) {
  const [ready, setReady] = usePTState([]);
  if (!plan) return null;
  let moves = [...(plan.warmupMoves || []), ...(plan.cooldownMoves || [])];
  if (!moves.length && data && window.RehabWarmup) {
    try {
      const r = window.RehabWarmup.sessionRoutines(PT, window.PlayerProfile, data, plan);
      moves = [...r.warmup, ...r.cooldown];
    } catch (e) {}
  }
  const ids = [...new Set([...plan.exercises, ...moves].flatMap(e => e.needs || []))].filter(id => id !== 'bodyweight');
  const gear = PT.equipment.filter(e => ids.includes(e.id));
  if (!gear.length) return /*#__PURE__*/React.createElement("section", {
    className: "gear-list card stack-sm",
    "aria-label": "Mat\xE9riel \xE0 pr\xE9parer"
  }, /*#__PURE__*/React.createElement("h3", null, "Mat\xE9riel \xE0 pr\xE9parer"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Rien \xE0 sortir : poids du corps uniquement."));
  return /*#__PURE__*/React.createElement("section", {
    className: "gear-list card stack-sm",
    "aria-label": "Mat\xE9riel \xE0 pr\xE9parer"
  }, /*#__PURE__*/React.createElement("div", {
    className: "topline"
  }, /*#__PURE__*/React.createElement("h3", null, "Mat\xE9riel \xE0 pr\xE9parer"), /*#__PURE__*/React.createElement("small", {
    className: "caption"
  }, ready.length, "/", gear.length, " pr\xEAt")), /*#__PURE__*/React.createElement("ul", {
    className: "gear-items"
  }, gear.map(g => /*#__PURE__*/React.createElement("li", {
    key: g.id
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-pressed": ready.includes(g.id),
    onClick: () => setReady(list => toggleId(list, g.id))
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: g.icon,
    size: 20
  }), /*#__PURE__*/React.createElement("span", null, g.label), /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "check",
    size: 14
  })))))));
}

// Personnage cliquable (mêmes rendus que la carte des muscles), plusieurs zones à la fois.
// Points du côté gauche de l'image, en unités du viewBox ; « pair » = recopié en miroir, « center » = fermé sur l'axe.
const ptPickZones = {
  front: [['neck', 'center', '120 48 112 49 109 57 112 62 120 63'], ['shoulders', 'pair', '99 59 86 61 76 67 70 78 68 92 72 102 84 104 90 96 93 84 96 72 102 64'], ['chest', 'pair', '119 65 104 62 96 68 92 80 93 92 99 98 110 101 119 99'], ['arms', 'pair', '71 103 64 114 56 130 48 150 44 168 46 182 52 192 60 186 60 172 67 166 74 150 81 134 87 118 89 106 84 105'], ['abs', 'center', '120 101 110 102 99 99 93 106 91 122 93 138 98 147 108 156 120 160'], ['hipflex', 'pair', '98 148 95 156 101 165 110 172 118 178 119 163 108 157'], ['quads', 'pair', '96 160 89 172 87 192 89 214 92 232 102 236 110 234 114 222 112 200 110 182 104 170'], ['adductors', 'pair', '118 180 112 182 112 198 114 214 118 226 119 226'], ['knees', 'pair', '92 234 91 246 95 255 104 257 111 252 113 241 106 236'], ['shins', 'pair', '90 258 87 272 90 292 95 310 105 311 110 294 114 272 113 258 104 259'], ['feet', 'pair', '91 313 87 323 90 333 104 336 110 330 107 314']],
  back: [['neck', 'center', '120 46 111 48 108 57 111 62 120 63'], ['shoulders', 'pair', '101 58 86 61 76 67 70 78 68 92 72 102 84 104 90 96 92 84 94 72 100 64'], ['arms', 'pair', '71 103 64 114 56 130 48 150 44 168 46 182 52 192 60 186 60 172 67 166 74 150 81 134 87 118 89 106 84 105'], ['upperback', 'center', '120 50 110 52 102 61 95 69 93 82 91 97 120 99'], ['lowback', 'center', '120 99 91 97 91 114 95 128 99 141 110 146 120 148'], ['glutes', 'pair', '119 150 108 147 98 149 92 160 90 172 95 182 106 187 118 185'], ['hamstrings', 'pair', '90 182 87 197 89 216 92 238 100 246 111 244 116 230 118 208 118 189 106 191 95 187'], ['calves', 'pair', '88 250 85 268 89 292 95 310 105 311 110 294 115 270 115 251 104 247'], ['feet', 'pair', '91 313 87 323 90 333 104 336 110 330 107 314']]
};
const ptPickPaths = Object.fromEntries(Object.entries(ptPickZones).map(([view, zones]) => [view, zones.map(([id, kind, list]) => {
  const n = list.split(' ').map(Number),
    left = n.flatMap((x, i) => i % 2 ? [] : [[x, n[i + 1]]]),
    right = left.map(([x, y]) => [240 - x, y]),
    path = points => `M${points.join(' ')}Z`;
  return {
    id,
    d: kind === 'pair' ? path(left) + path(right) : path([...left, ...right.reverse().filter(([x]) => x !== 120)])
  };
})]));
function PTBodyPicker({
  value,
  onChange
}) {
  const RW = window.RehabWarmup,
    [back, setBack] = usePTState(false),
    uid = React.useId().replace(/:/g, ''),
    view = back ? 'back' : 'front',
    src = `media/body/${view}.webp`;
  usePTEffect(() => {
    ['front', 'back'].forEach(v => {
      new Image().src = `media/body/${v}.webp`;
    });
  }, []);
  const toggle = id => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  return /*#__PURE__*/React.createElement("div", {
    className: "body-picker"
  }, /*#__PURE__*/React.createElement("svg", {
    className: "body-map",
    viewBox: "0 0 240 350",
    role: "group",
    "aria-label": `Choisis les zones, ${back ? 'de dos' : 'de face'}`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("mask", {
    id: `${uid}m`,
    maskUnits: "userSpaceOnUse",
    x: "0",
    y: "0",
    width: "240",
    height: "350",
    style: {
      maskType: 'alpha'
    }
  }, /*#__PURE__*/React.createElement("image", {
    href: src,
    width: "240",
    height: "350"
  })), /*#__PURE__*/React.createElement("filter", {
    id: `${uid}f`,
    x: "-20%",
    y: "-20%",
    width: "140%",
    height: "140%"
  }, /*#__PURE__*/React.createElement("feGaussianBlur", {
    stdDeviation: "1.2"
  }))), /*#__PURE__*/React.createElement("ellipse", {
    cx: "120",
    cy: "338",
    rx: "48",
    ry: "5",
    fill: "#0000004d"
  }), /*#__PURE__*/React.createElement("image", {
    href: src,
    width: "240",
    height: "350",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("g", {
    className: "muscle-layer pick-layer",
    mask: `url(#${uid}m)`,
    "aria-hidden": "true"
  }, ptPickPaths[view].map(({
    id,
    d
  }) => /*#__PURE__*/React.createElement("path", {
    key: id,
    className: `muscle-zone pick-zone${value.includes(id) ? ' selected' : ''}`,
    d: d,
    filter: `url(#${uid}f)`
  }))), /*#__PURE__*/React.createElement("g", {
    className: "pick-hits"
  }, ptPickPaths[view].map(({
    id,
    d
  }) => {
    const label = RW.bodyZones[id].label,
      on = value.includes(id);
    return /*#__PURE__*/React.createElement("path", {
      key: id,
      className: "pick-hit",
      d: d,
      tabIndex: 0,
      role: "button",
      "aria-label": label,
      "aria-pressed": on,
      onClick: () => toggle(id),
      onKeyDown: e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle(id);
        }
      }
    }, /*#__PURE__*/React.createElement("title", null, label));
  }))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "rotate-body btn quiet",
    onClick: () => setBack(!back)
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "refresh",
    size: 18
  }), back ? 'Voir de face' : 'Voir de dos'), /*#__PURE__*/React.createElement("div", {
    className: "chips pick-chips",
    "aria-live": "polite"
  }, value.length ? value.map(id => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: id,
    className: "chip",
    "aria-pressed": "true",
    onClick: () => toggle(id)
  }, RW.bodyZones[id].label, " \u2715")) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Touche les zones sur le personnage (face et dos). Plusieurs zones possibles.")));
}

// Construire et lancer une récup ciblée (utilisé par « Étirements ciblés » et par les imprévus).
function ptRecoveryLaunch({
  data,
  update,
  go,
  notify
}, opts, before) {
  const RW = window.RehabWarmup;
  if (data.draft?.status === 'active') {
    go('session');
    notify('Ta séance en cours est conservée.');
    return;
  }
  const plan = RW.recoveryPlan(PT, window.PlayerProfile, data, opts);
  if (plan.error) {
    notify(plan.error);
    return;
  }
  update(s => ({
    ...(before ? before(s) : s),
    draft: plan
  }));
  go('preview');
}
const ptFeelOptions = feel => Object.entries(window.RehabWarmup.feelings).map(([value, f]) => ({
  value,
  label: f.label
})).concat(feel ? [] : [{
  value: 'pain',
  label: 'Douleur'
}]);
function PTRecoveryBuilder({
  data,
  feel,
  setFeel,
  fixedFeel,
  zones,
  setZones,
  launch,
  label
}) {
  const RW = window.RehabWarmup,
    owned = ptGear(data).owned || [];
  const [minutes, setMinutes] = usePTState(feel === 'tired' ? 15 : 20),
    [tens, setTens] = usePTState(owned.includes('tens'));
  const pain = feel === 'pain';
  const rehabZones = [...new Set(zones.map(z => RW.bodyZones[z].rehab))];
  return /*#__PURE__*/React.createElement("div", {
    className: "stack-lg"
  }, !fixedFeel && /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, "Ce que tu ressens"), /*#__PURE__*/React.createElement(PTChips, {
    options: ptFeelOptions(),
    value: feel,
    onChange: setFeel
  }), feel && !pain && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, RW.feelings[feel].hint, ".")), feel !== 'tired' && /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, pain ? 'Où as-tu mal ?' : feel === 'heavy' ? 'Où sont les lourdeurs ?' : feel === 'tension' ? 'Où ça tire ?' : 'Où sont les courbatures ?'), /*#__PURE__*/React.createElement(PTBodyPicker, {
    value: zones,
    onChange: setZones
  })), pain ? /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Une douleur ne s\u2019\xE9tire pas : elle se soigne avec un protocole progressif. Choisis la zone pour l\u2019ouvrir."), rehabZones.length ? /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, rehabZones.map(z => /*#__PURE__*/React.createElement(PTButton, {
    key: z,
    primary: true,
    onClick: () => launch({
      rehab: z
    })
  }, "Soin \xB7 ", RW.zones.find(x => x.id === z)?.label, /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })))) : /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => launch({
      rehab: true
    })
  }, "Trouver mon protocole", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))) : feel && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, "Dur\xE9e"), /*#__PURE__*/React.createElement(PTChips, {
    options: [10, 15, 20, 30].map(n => ({
      value: n,
      label: `${n} min`
    })),
    value: minutes,
    onChange: setMinutes
  })), owned.includes('tens') && /*#__PURE__*/React.createElement("label", {
    className: "check-label"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: tens,
    onChange: e => setTens(e.target.checked)
  }), "Finir par 15 min d\u2019\xE9lectrostimulation, allong\xE9 (en plus)"), !owned.some(x => ['foamroller', 'massagegun'].includes(x)) && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Un rouleau ou un pistolet de massage ? Ajoute-le dans ton mat\xE9riel : il passe en premier sur chaque zone."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => launch({
      feel,
      zones,
      minutes,
      tens
    })
  }, label, /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))));
}

// Route « stretch » : étirements ciblés. id = ressenti de départ (heavy, tension, sore, tired).
function PTStretchPicker(props) {
  const {
      data,
      go,
      id
    } = props,
    RW = window.RehabWarmup;
  const [feel, setFeel] = usePTState(RW.feelings[id] ? id : 'tension'),
    [zones, setZones] = usePTState(id === 'heavy' ? ['quads', 'hamstrings', 'calves'] : []);
  const launch = o => {
    if (o.rehab) {
      go('rehab', o.rehab === true ? undefined : o.rehab);
      return;
    }
    ptRecoveryLaunch(props, o);
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
    onBack: () => go('extra'),
    eyebrow: "R\xE9cup\xE9ration",
    title: "\xC9tirements cibl\xE9s."
  }, "Lourdeur, tension, courbatures : touche les zones sur le personnage, la s\xE9ance se construit pour elles."), /*#__PURE__*/React.createElement(PTRecoveryBuilder, {
    data: data,
    feel: feel,
    setFeel: setFeel,
    zones: zones,
    setZones: setZones,
    launch: launch,
    label: "Voir ma s\xE9ance"
  }), /*#__PURE__*/React.createElement(PTRehabSources, {
    ids: ['recovery', 'behm', 'foam', 'tens']
  }));
}

// Route « mishap » : un imprévu. La raison d'abord, puis la solution qui va avec.
const ptMishapReasons = [{
  value: 'flemme',
  label: 'Pas envie',
  hint: '10 minutes suffisent : ta séance de la semaine est cochée',
  icon: 'spark'
}, {
  value: 'hip',
  label: 'Que le protocole hanche',
  hint: 'Lui seul aujourd’hui : ta séance est reportée, le programme continue',
  icon: 'heart'
}, {
  value: 'rain',
  label: 'Il pleut',
  hint: 'La course dehors passe sur le terrain couvert',
  icon: 'rain'
}, {
  value: 'swap',
  label: 'Faire la séance d’un autre jour',
  hint: 'Échange avec demain ou plus tard : le reste de la semaine ne bouge pas',
  icon: 'refresh'
}, {
  value: 'time',
  label: 'Pas assez de temps',
  hint: 'Une version courte de ta séance',
  icon: 'clock'
}, {
  value: 'tired',
  label: 'Grosse fatigue',
  hint: 'Une récup douce à la place',
  icon: 'heart'
}, {
  value: 'sore',
  label: 'Courbatures',
  hint: 'Une séance pour les soulager',
  icon: 'body'
}, {
  value: 'heavy',
  label: 'Jambes lourdes',
  hint: 'Relâcher et surélever les jambes',
  icon: 'body'
}, {
  value: 'pain',
  label: 'Une douleur',
  hint: 'Le protocole de soin de la zone',
  icon: 'pain'
}, {
  value: 'basket',
  label: 'Match ou entraînement ajouté',
  hint: 'Ta séance glisse, place à l’échauffement',
  icon: 'basket'
}, {
  value: 'cluboff',
  label: 'Entraînement de club annulé',
  hint: 'Un seul jour ou toute une période : ton programme s’adapte',
  icon: 'today'
}, {
  value: 'nogym',
  label: 'Pas de salle ni de matériel',
  hint: 'Ta séance, au poids du corps',
  icon: 'body'
}, {
  value: 'trip',
  label: 'Déplacement',
  hint: 'Un ou plusieurs jours sans ton matériel : séances plus courtes, même jour',
  icon: 'pin'
}, {
  value: 'busy',
  label: 'Autre empêchement',
  hint: 'Reporter ou annuler',
  icon: 'today'
}];
// Lot 31 : ce que la pluie change pour chaque séance prévue aujourd'hui.
function ptRainEffect(item) {
  // Le terrain de basket est couvert : seule la course dehors (et le sable) change.
  if (item.type === 'cardio' && item.kind !== 'rope') return 'passe sur le terrain couvert : fractionné en navettes';
  return 'inchangée, sur le terrain couvert';
}
// Séance prévue aujourd'hui, refaite en plus court ou avec un autre matériel.
function ptMishapPlan(data, item, {
  minutes,
  state = data
}) {
  const BP = window.BasketPathway,
    JP = window.PlayerProfile,
    PP = window.PersonalPrograms,
    SK = window.BasketSkills;
  const away = item ? ptTripPlan(state, {
    ...item,
    date: PT.dateKey()
  }, minutes) : null;
  if (away && !away.error) return away;
  state = ptGear(state);
  const check = {
    ...state.checkIn,
    date: PT.dateKey(),
    equipment: state.owned,
    minutes
  };
  const st = {
    ...state,
    checkIn: check
  };
  let plan = null;
  if (item?.type === 'pathway' && st.pathway && BP) plan = BP.sessionPlan(PT, JP, st, st.pathway, item.day, {
    minutes
  });else if (item?.type === 'muscu' && PP && st.program?.status === 'active') {
    const pr = PP.progressOf(st.program);
    plan = PP.sessionPlan(st.program, pr.currentWeek, pr.nextDay, st, PP.checkFor(st, st.program, {
      minutes: Math.min(Number(st.program.minutes) || minutes, minutes)
    }));
  } else if (item?.type === 'skills' && SK) plan = SK.session(PT, st, {
    minutes
  });else if (item && typeof ptCalendarPlan === 'function') plan = ptCalendarPlan(st, item, ptMishapDay(st));
  if (!plan || plan.error) plan = st.player?.position && JP ? JP.dailyBody(PT, st, {
    minutes
  }) : PT.generate(st, {
    ...check,
    focus: 'muscle'
  });
  return plan;
}
// Lot 59 : « Pas envie ? 10 min suffisent. » Les 2 ou 3 mouvements clés de la séance prévue, 2 séries, échauffement court : 12 min au plus.
// Elle coche la séance de la semaine (la routine tient) mais ne compte pas pour le passage d'étape (plan.mini).
const PT_MINI_MAX = 12;
function ptMiniPlan(data, item, day) {
  const today = PT.dateKey(),
    it = item ? {
      ...item,
      date: today
    } : null,
    away = !!window.SeasonPlan?.tripOn?.(data, today);
  const base = it && (it.type !== 'muscu' || away) && typeof ptCalendarPlan === 'function' ? ptCalendarPlan(data, it, day || null) : ptMishapPlan(data, it, {
    minutes: 15
  });
  if (!base || base.error) return base || {
    error: 'Séance indisponible aujourd’hui.'
  };
  // Mouvements clés d'abord. Le soin d'une zone douloureuse passe avant tout ; sprints, sauts d'entrée et finisher attendent la séance complète.
  const list = base.exercises,
    care = list.filter(e => e.pathwayRole === 'soin').slice(0, 1);
  const plain = list.filter(e => !care.includes(e) && !e.primer && !e.coreFinisher && e.pathwayRole !== 'kiné' && e.pathwayRole !== 'soin');
  const pool = [...care, ...plain.filter(e => e.key), ...plain.filter(e => !e.key)],
    warm = 120;
  let ex = (pool.length ? pool : list).slice(0, 3).map(e => ({
    ...e,
    sets: Math.min(2, Number(e.sets) || 2),
    rest: Math.min(Number(e.rest) || 45, 60)
  }));
  const minutes = () => Math.ceil((warm + PT.estimateSeconds(ex, 'classic')) / 60);
  if (base.source === 'cardio' && ex.length === 1) {
    const one = e => (Number(e.seconds) || 30) + (Number(e.rest) || 30);
    ex = ex.map(e => ({
      ...e,
      sets: Math.max(2, Math.min(Number(list[0].sets) || 4, Math.floor(480 / one(list[0])))),
      rest: list[0].rest
    }));
    if (minutes() > PT_MINI_MAX) ex = ex.map(e => ({
      ...e,
      sets: 2,
      seconds: Math.min(Number(e.seconds) || 240, 240)
    }));
  }
  while (ex.length > 2 && minutes() > PT_MINI_MAX) ex = ex.slice(0, -1);
  if (minutes() > PT_MINI_MAX) ex = ex.map(e => ({
    ...e,
    rest: Math.min(e.rest, 40)
  }));
  if (minutes() > PT_MINI_MAX) ex = ex.map((e, i) => i ? {
    ...e,
    sets: 1
  } : e);
  return {
    ...base,
    id: PT.uid(),
    mini: true,
    format: 'classic',
    blockSeconds: null,
    title: `${typeof ptCleanTitle === 'function' ? ptCleanTitle(base.title) : base.title} · 10 min`,
    exercises: ex,
    warmupSeconds: warm,
    estimatedMinutes: minutes(),
    reasons: ['Version 10 min : l’essentiel, pour garder le rythme. Ta séance de la semaine est cochée ; elle ne compte pas pour changer d’étape.', ...(base.dayAdjust ? [base.dayAdjust.why] : [])]
  };
}
function ptMishapDay(state) {
  const SPx = window.SeasonPlan,
    now = PT.dateKey();
  return SPx ? SPx.weekSchedule(state, now, now).days.find(d => d.date === now) : null;
}

// Lot 57 : entraînement(s) de club annulé(s). Un jour, ou une période ; l'effet est montré avant de valider.
function PTClubOff({
  data,
  update,
  go,
  notify
}) {
  const SPL = window.SeasonPlan,
    now = PT.dateKey(),
    next = SPL.nextPractices(data, now),
    pause = SPL.clubPause(data, now);
  const [mode, setMode] = usePTState('day'),
    [day, setDay] = usePTState(next[0] || ''),
    [from, setFrom] = usePTState(now),
    [to, setTo] = usePTState(SPL.at(now, 13));
  const resume = () => {
    update(s => SPL.resumeClub(s, now));
    notify('Le club reprend : ton planning est remis comme avant.');
    go('today');
  };
  const start = mode === 'day' ? day : from,
    end = mode === 'day' ? day : to;
  const r = next.length ? SPL.cancelClub(data, start, end, now) : null;
  const weeks = [1, 2, 3, 4].find(n => from && to === SPL.at(from, 7 * n - 1)) || null;
  const apply = () => {
    update(s => {
      const x = SPL.cancelClub(s, start, end, now);
      return x.ok ? x.state : s;
    });
    notify(r.why);
    go('today');
  };
  return /*#__PURE__*/React.createElement("section", {
    className: "stack club-off"
  }, pause && /*#__PURE__*/React.createElement("div", {
    className: "notice stack-sm"
  }, /*#__PURE__*/React.createElement("p", null, pause.text), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: resume
  }, "Le club reprend : tout r\xE9tablir")), !next.length ? /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, pause ? 'Aucun autre entraînement prévu dans les 2 prochains mois.' : 'Aucun jour de club n’est réglé. Tu peux les ajouter dans Plan, « Réglages ».') : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Combien de temps ?"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: [{
      value: 'day',
      label: 'Un seul jour'
    }, {
      value: 'period',
      label: 'Une période'
    }],
    value: mode,
    onChange: setMode
  })), mode === 'day' ? /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Quel entra\xEEnement ?"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: next.map(d => ({
      value: d,
      label: d === now ? 'Aujourd’hui' : SPL.longDay(d)
    })),
    value: day,
    onChange: setDay
  })) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTChips, {
    options: [1, 2, 3, 4].map(n => ({
      value: n,
      label: `${n} semaine${n > 1 ? 's' : ''}`
    })),
    value: weeks,
    onChange: n => setTo(SPL.at(from || now, 7 * n - 1))
  }), /*#__PURE__*/React.createElement(PTField, {
    label: "Du",
    type: "date",
    min: now,
    value: from,
    onChange: e => {
      const v = e.target.value;
      if (v && weeks) setTo(SPL.at(v, 7 * weeks - 1));
      setFrom(v);
    }
  }), /*#__PURE__*/React.createElement(PTField, {
    label: "Au (inclus)",
    type: "date",
    min: from || now,
    value: to,
    onChange: e => setTo(e.target.value)
  })), r && (r.ok ? /*#__PURE__*/React.createElement("div", {
    className: "notice stack-sm",
    role: "status"
  }, /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, r.why)), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, r.rhythm ? 'Ton rythme suit : un peu plus de séances à toi tant que le club est en pause, puis retour à la normale tout seul.' : r.dates.length > 1 ? 'Tes jours de club se libèrent pour la force. Pas de cardio en plus. Tout redevient normal à la reprise.' : 'Ce jour redevient un jour normal : le planning peut y placer une séance prévue. Aucune séance en plus.')) : /*#__PURE__*/React.createElement("p", {
    className: "error",
    role: "alert"
  }, r.why)), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    disabled: !r || !r.ok,
    onClick: apply
  }, "Adapter mon programme", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))));
}

// Lot 70 : déplacement. Les dates, l'élastique, le temps par séance ; l'effet sur la semaine est montré avant de valider.
// Rien n'est ajouté ni déplacé : les séances prévues gardent leur jour, en plus court et sans le matériel.
function PTTrip({
  data,
  update,
  go,
  notify
}) {
  const SPL = window.SeasonPlan,
    now = PT.dateKey(),
    cur = SPL.tripNext(data, now),
    running = !!cur && cur.from <= now,
    owned = data.owned || [];
  const [from, setFrom] = usePTState(cur && !running ? cur.from : now),
    [to, setTo] = usePTState(cur ? cur.to : SPL.at(now, 2));
  const [minutes, setMinutes] = usePTState(cur ? cur.minutes : 20),
    [gear, setGear] = usePTState(cur ? cur.gear.join('+') || 'none' : null),
    [club, setClub] = usePTState(!!(cur && cur.club));
  const long = owned.includes('bands'),
    mini = owned.includes('miniband');
  const gearOptions = long && mini ? [['none', 'Non'], ['bands', 'Le long'], ['miniband', 'Le mini'], ['bands+miniband', 'Les deux']] : [['none', 'Non'], [mini ? 'miniband' : 'bands', 'Oui']];
  const length = from && to ? PT.dayDiff(to, from) + 1 : 0,
    days = [1, 2, 3, 5, 7, 14].includes(length) ? length : null;
  const trip = {
      from,
      to,
      minutes,
      club,
      gear: !gear || gear === 'none' ? [] : gear.split('+')
    },
    r = from && to ? SPL.setTrip(data, trip, now) : null;
  const normal = {
      ...data,
      calendar: SPL.endTrip(data, now)
    },
    practices = r && r.ok ? Array.from({
      length
    }, (_, i) => SPL.at(from, i)).filter(d => SPL.clubOf(normal, d).practice) : [];
  // Une séance préparée mais pas commencée avait l'ancien matériel : elle est refaite au prochain lancement.
  const idle = s => s.draft?.status === 'active' ? s.draft : null;
  const apply = () => {
    update(s => {
      const x = SPL.setTrip(s, trip, now);
      return x.ok ? {
        ...s,
        calendar: x.calendar,
        draft: idle(s)
      } : s;
    });
    notify(r.why);
    go('today');
  };
  const stop = () => {
    update(s => ({
      ...s,
      calendar: SPL.endTrip(s, now),
      draft: idle(s)
    }));
    notify('Tes séances reviennent comme avant.');
    go('today');
  };
  const main = r && r.ok ? r.sessions.filter(x => !x.small) : [],
    shown = r && r.ok ? r.sessions.slice(0, 5) : [];
  return /*#__PURE__*/React.createElement("section", {
    className: "stack trip-form"
  }, cur && /*#__PURE__*/React.createElement("div", {
    className: "notice stack-sm"
  }, /*#__PURE__*/React.createElement("p", null, SPL.tripText(cur, now)), /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: stop
  }, running ? 'Je suis de retour : tout rétablir' : 'Annuler ce déplacement')), /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Combien de temps ?"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: [1, 2, 3, 5, 7, 14].map(n => ({
      value: n,
      label: n === 7 ? '1 semaine' : n === 14 ? '2 semaines' : `${n} jour${n > 1 ? 's' : ''}`
    })),
    value: days,
    onChange: n => setTo(SPL.at(from || now, n - 1))
  })), /*#__PURE__*/React.createElement("div", {
    className: "form-grid"
  }, /*#__PURE__*/React.createElement(PTField, {
    label: "D\xE9part",
    type: "date",
    min: now,
    value: from,
    onChange: e => {
      const v = e.target.value;
      if (v && length > 0) setTo(SPL.at(v, length - 1));
      setFrom(v);
    }
  }), /*#__PURE__*/React.createElement(PTField, {
    label: "Dernier jour",
    type: "date",
    min: from || now,
    value: to,
    onChange: e => setTo(e.target.value)
  })), /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Tu emportes un \xE9lastique ?"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: gearOptions.map(([value, label]) => ({
      value,
      label
    })),
    value: gear,
    onChange: setGear
  }), gear && !trip.gear.includes('bands') && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Avec un \xE9lastique long dans la valise, tu gardes aussi le travail du dos.")), /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Temps par s\xE9ance ?"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: SPL.TRIP_MINUTES.map(n => ({
      value: n,
      label: `${n} min`
    })),
    value: minutes,
    onChange: setMinutes
  })), practices.length > 0 && /*#__PURE__*/React.createElement(PTCoachQ, {
    title: practices.length === 1 ? `Le club ${SPL.longDay(practices[0])} ?` : `Tes ${practices.length} entraînements de club ?`
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: [{
      value: false,
      label: 'Je n’y vais pas'
    }, {
      value: true,
      label: 'J’y vais quand même'
    }],
    value: club,
    onChange: setClub
  })), r && !r.ok && /*#__PURE__*/React.createElement("p", {
    className: "error",
    role: "alert"
  }, r.why), r && r.ok && gear && /*#__PURE__*/React.createElement("div", {
    className: "notice stack-sm",
    role: "status"
  }, shown.length ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, main.length ? `${main.length} séance${main.length > 1 ? 's' : ''} adaptée${main.length > 1 ? 's' : ''}, le même jour qu’avant.` : 'Seulement des séances courtes ces jours-là.')), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, shown.map(x => /*#__PURE__*/React.createElement("li", {
    key: x.date + x.label
  }, SPL.longDay(x.date), " : ", x.label, ", ", x.minutes, " min")), r.sessions.length > shown.length && /*#__PURE__*/React.createElement("li", null, "et ", r.sessions.length - shown.length, " autre", r.sessions.length - shown.length > 1 ? 's' : ''))) : /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, "Aucune s\xE9ance pr\xE9vue \xE0 ces dates : rien ne change.")), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Aucune s\xE9ance en plus. Retour \xE0 la normale ", SPL.longDay(r.back), ".")), r && r.ok && !gear && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Il manque ta r\xE9ponse pour l\u2019\xE9lastique."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    disabled: !r || !r.ok || !gear,
    onClick: apply
  }, cur ? 'Mettre à jour' : 'Adapter mes séances', /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })));
}

// Lot 65 : que le protocole hanche aujourd'hui. Jour de force : la séance du kiné, ou la routine courte. Les autres jours : la routine.
// La séance prévue est reportée au lancement (comme pour « Grosse fatigue ») et l'écran dit où elle va avant de valider.
function PTHipOnly({
  data: atHome,
  update,
  go,
  notify,
  planned,
  main
}) {
  const data = ptGear(atHome);
  const HP = window.HipProtocol,
    SPL = window.SeasonPlan,
    JP = window.PlayerProfile,
    now = PT.dateKey(),
    st = HP ? HP.status(data, now) : null;
  if (!st) return /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Le protocole n\u2019est pas encore lanc\xE9. R\xE9ponds \xE0 quelques questions (1 min), puis il entre dans ton programme."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => go('hip', 'front')
  }, "Lancer le protocole", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })));
  if (st.blocked) return /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("p", {
    className: "notice warning",
    role: "alert"
  }, st.why), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => go('symptoms')
  }, "Faire le point", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })));
  const force = !!main && ['pathway', 'reset', 'muscu'].includes(main.type),
    real = planned.some(x => !['warmup', 'care'].includes(x.type));
  const full = force ? HP.sessionPlan(PT, JP, data, {
      day: main.day || 'A',
      now
    }) : null,
    short = HP.routinePlan(PT, JP, data, {
      now
    }),
    r = real ? SPL.excuse(atHome, 'postpone', now) : null;
  const launch = plan => {
    if (data.draft?.status === 'active') {
      go('session');
      notify('Ta séance en cours est conservée.');
      return;
    }
    if (plan.error) {
      notify(plan.error);
      return;
    }
    update(s => {
      const x = real ? SPL.excuse(s, 'postpone', now) : null;
      return {
        ...s,
        ...(x && x.ok ? {
          calendar: x.calendar
        } : {}),
        draft: plan
      };
    });
    go('preview');
  };
  const ok = full && !full.error;
  return /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, r && r.ok && /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, r.why), ok && /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => launch(full)
  }, "Protocole complet \xB7 ", full.estimatedMinutes, " min", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), !short.error && /*#__PURE__*/React.createElement(PTButton, {
    primary: !ok,
    onClick: () => launch(short)
  }, ok ? 'Juste la routine' : 'Routine du jour', " \xB7 ", short.estimatedMinutes, " min", !ok && /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), !ok && short.error && /*#__PURE__*/React.createElement("p", {
    className: "error",
    role: "alert"
  }, short.error));
}
function PTMishap(props) {
  const {
      data,
      update,
      go,
      notify
    } = props,
    SPL = window.SeasonPlan,
    RW = window.RehabWarmup,
    now = PT.dateKey();
  const planned = SPL ? (SPL.weekSchedule(data, now, now).days.find(d => d.date === now)?.items || []).filter(x => x.status === 'planned') : [];
  const main = planned.find(x => ['pathway', 'muscu', 'skills', 'reset', 'vivacite', 'cardio'].includes(x.type)) || planned[0] || null;
  const [reason, setReason] = usePTState(['cluboff', 'flemme', 'hip', 'trip'].includes(props.id) ? props.id : null),
    [minutes, setMinutes] = usePTState(20),
    [zones, setZones] = usePTState([]),
    [kind, setKind] = usePTState('match');
  const [feel, setFeel] = usePTState(null);
  // Report de la séance prévue (si elle existe), appliqué à l'état passé en paramètre.
  const excuseIn = (s, action) => {
    if (!SPL || !planned.length) return s;
    const r = SPL.excuse(s, action, now);
    return r.ok ? {
      ...s,
      calendar: r.calendar
    } : s;
  };
  const simple = action => {
    if (!planned.length) {
      go('today');
      return;
    }
    const r = SPL.excuse(data, action, now);
    if (r.ok) update(s => ({
      ...s,
      calendar: r.calendar
    }));
    notify(r.why);
    go('today');
  };
  const launchPlan = (plan, note) => {
    if (data.draft?.status === 'active') {
      go('session');
      notify('Ta séance en cours est conservée.');
      return;
    }
    if (!plan || plan.error) {
      notify(plan?.error || 'Séance indisponible aujourd’hui.');
      return;
    }
    if (typeof ptDayAdjust === 'function') plan = ptDayAdjust(data, plan);
    update(s => ({
      ...s,
      draft: {
        ...plan,
        reasons: [note, ...(plan.reasons || [])].filter(Boolean)
      }
    }));
    go('preview');
  };
  const pick = v => {
    setReason(v);
    setFeel(v === 'sore' || v === 'heavy' || v === 'tired' ? v : null);
    setZones(v === 'heavy' ? ['quads', 'hamstrings', 'calves'] : []);
    ptScrollTo(0, 0);
  };
  const back = () => reason ? setReason(null) : go('today');
  const r = ptMishapReasons.find(x => x.value === reason);
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
    onBack: back,
    eyebrow: "Un impr\xE9vu",
    title: r ? r.label + '.' : 'Qu’est-ce qui se passe ?'
  }, r ? r.hint + '.' : 'Dis-nous pourquoi : la solution n’est pas la même pour un manque de temps, une grosse fatigue ou une douleur.'), /*#__PURE__*/React.createElement("div", {
    className: "stack-lg mishap"
  }, main && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Pr\xE9vu aujourd\u2019hui : ", planned.map(x => x.label).join(' · '), "."), !reason && /*#__PURE__*/React.createElement(PTChoices, {
    columns: 1,
    value: reason,
    onChange: pick,
    options: ptMishapReasons
  }), reason === 'flemme' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "L\u2019essentiel de ta s\xE9ance, en 12 minutes au plus. Si l\u2019envie revient en route, tu pourras faire plus une autre fois : aujourd\u2019hui, le but est d\u2019y \xEAtre."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => launchPlan(ptMiniPlan(data, main, ptMishapDay(data)), '')
  }, "Lancer mes 10 min", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), planned.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => simple('postpone')
  }, "Plut\xF4t reporter"))), reason === 'hip' && /*#__PURE__*/React.createElement(PTHipOnly, _extends({}, props, {
    planned: planned,
    main: main
  })), reason === 'rain' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Ton terrain est couvert : la pluie ne change que la course dehors (piste) et le sable, qui passent en navettes sur le terrain. Rien n\u2019est annul\xE9."), planned.length > 0 ? /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, planned.map(x => /*#__PURE__*/React.createElement("li", {
    key: x.key
  }, /*#__PURE__*/React.createElement("strong", null, x.label), " : ", ptRainEffect(x), "."))) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Rien n\u2019est pr\xE9vu aujourd\u2019hui : la pluie sera prise en compte si tu lances une s\xE9ance."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => {
      update(s => ({
        ...s,
        calendar: SPL.setRain(s, true, now)
      }));
      notify('Pluie notée : ta course dehors passe sur le terrain couvert. Tu peux revenir en arrière depuis l’accueil.');
      go('today');
    }
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "rain",
    size: 18
  }), "Noter la pluie et adapter ma journ\xE9e"), planned.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => simple('postpone')
  }, "Plut\xF4t tout reporter")), typeof PTSwapPicker === 'function' && /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, "Ou \xE9changer avec un autre jour"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Tu ne veux pas sortir ? Fais aujourd\u2019hui la s\xE9ance d\u2019un autre jour (la muscu \xE0 la maison, par exemple), et celle d\u2019aujourd\u2019hui prend sa place."), /*#__PURE__*/React.createElement(PTSwapPicker, {
    data: data,
    update: update,
    notify: notify,
    after: () => go('today')
  }))), reason === 'swap' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, typeof PTSwapPicker === 'function' ? /*#__PURE__*/React.createElement(PTSwapPicker, {
    data: data,
    update: update,
    notify: notify,
    after: () => go('today')
  }) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "\xC9change indisponible.")), reason === 'time' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Combien de temps as-tu ?"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: [10, 15, 20, 30].map(n => ({
      value: n,
      label: `${n} min`
    })),
    value: minutes,
    onChange: setMinutes
  })), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "M\xEAme s\xE9ance, resserr\xE9e sur l\u2019essentiel : les mouvements cl\xE9s restent, les s\xE9ries et les accessoires sautent en premier."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => launchPlan(ptMishapPlan(data, main, {
      minutes
    }), `Version courte (${minutes} min) : imprévu, pas assez de temps.`)
  }, "Lancer la version courte", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => simple('postpone')
  }, "Plut\xF4t reporter"))), ['tired', 'sore', 'heavy'].includes(reason) && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, reason === 'tired' && /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Grosse fatigue : on ne force pas. Une r\xE9cup douce aujourd\u2019hui", planned.length ? ', et ta séance est reportée au prochain jour libre' : '', "."), reason !== 'tired' && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, reason === 'sore' ? 'Bouger doucement soulage mieux que le repos complet.' : 'Faire circuler, relâcher, surélever.', planned.length ? ' Ta séance prévue est reportée au prochain jour libre.' : ''), /*#__PURE__*/React.createElement(PTRecoveryBuilder, {
    data: data,
    feel: feel,
    setFeel: setFeel,
    fixedFeel: true,
    zones: zones,
    setZones: setZones,
    label: planned.length ? 'Lancer ma récup · séance reportée' : 'Lancer ma récup',
    launch: o => ptRecoveryLaunch(props, o, s => excuseIn(s, 'postpone'))
  }), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => simple('postpone')
  }, "Juste reporter"), planned.length > 0 && /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => simple('cancel')
  }, "Annuler la s\xE9ance"))), reason === 'pain' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Une douleur passe avant la s\xE9ance. Choisis la zone : son protocole de soin s\u2019ouvre", planned.length ? ' et ta séance est reportée' : '', "."), /*#__PURE__*/React.createElement(PTRecoveryBuilder, {
    data: data,
    feel: "pain",
    setFeel: () => {},
    fixedFeel: true,
    zones: zones,
    setZones: setZones,
    launch: o => {
      if (planned.length) update(s => excuseIn(s, 'postpone'));
      go('rehab', o.rehab === true ? undefined : o.rehab);
    }
  })), reason === 'basket' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Qu\u2019est-ce qui s\u2019ajoute ?"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: [{
      value: 'match',
      label: 'Un match'
    }, {
      value: 'club',
      label: 'Un entraînement'
    }],
    value: kind,
    onChange: setKind
  })), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Il est not\xE9 dans ton calendrier pour aujourd\u2019hui", planned.length ? ' et ta séance glisse au prochain jour libre qui respecte tes règles (pas de jambes lourdes la veille d’un match)' : '', ". Lance l\u2019\xE9chauffement sur place."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => {
      const event = {
        id: PT.uid(),
        date: now,
        type: kind,
        title: kind === 'match' ? 'Match' : 'Entraînement club',
        completed: false
      };
      const w = RW.warmupPlan(PT, window.PlayerProfile, {
        ...data,
        events: [...(data.events || []), event]
      }, kind === 'match' ? 'match' : 'practice');
      update(s => {
        const next = excuseIn({
          ...s,
          events: [...(s.events || []), event]
        }, 'postpone');
        return w.error || s.draft?.status === 'active' ? next : {
          ...next,
          draft: w
        };
      });
      notify(kind === 'match' ? 'Match ajouté aujourd’hui.' : 'Entraînement ajouté aujourd’hui.');
      go(w.error ? 'today' : 'preview');
    }
  }, "Ajouter et voir mon \xE9chauffement", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))), reason === 'cluboff' && /*#__PURE__*/React.createElement(PTClubOff, props), reason === 'trip' && /*#__PURE__*/React.createElement(PTTrip, props), reason === 'nogym' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement(PTCoachQ, {
    title: "Temps disponible"
  }, /*#__PURE__*/React.createElement(PTChips, {
    options: [15, 20, 30, 45].map(n => ({
      value: n,
      label: `${n} min`
    })),
    value: minutes,
    onChange: setMinutes
  })), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "M\xEAme intention, mouvements au poids du corps (un ballon et un terrain restent possibles s\u2019ils sont dans ton mat\xE9riel)."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => {
      const owned = ['bodyweight', ...(data.owned || []).filter(x => ['ball', 'court', 'bands', 'miniband'].includes(x))];
      launchPlan(ptMishapPlan(data, main, {
        minutes,
        state: {
          ...data,
          owned,
          checkIn: {
            ...data.checkIn,
            equipment: owned
          }
        }
      }), 'Sans salle aujourd’hui : même séance, au poids du corps.');
    }
  }, "Lancer la version sans mat\xE9riel", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => simple('postpone')
  }, "Plut\xF4t reporter"))), reason === 'busy' && /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, planned.length ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => simple('postpone')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "clock",
    size: 18
  }), "Reporter"), /*#__PURE__*/React.createElement(PTButton, {
    danger: true,
    onClick: () => simple('cancel')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "close",
    size: 18
  }), "Annuler")), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Reporter : prochain jour libre qui respecte les r\xE8gles de charge. Sans jour libre, elle reste en r\xE9serve. Annuler : la s\xE9ance saute cette semaine. Tu peux revenir en arri\xE8re dans la journ\xE9e.")) : /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Rien n\u2019est pr\xE9vu aujourd\u2019hui dans ton planning : profite de ta journ\xE9e."), /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, "Absent plusieurs jours ?"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => pick('trip')
  }, "Je pars en d\xE9placement", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })))), reason && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => setReason(null)
  }, "Changer de raison")));
}