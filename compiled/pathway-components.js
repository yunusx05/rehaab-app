/* Parcours « Retour au jeu » : étapes, séances de la semaine, critères de passage, paliers de jeu. */
const ptRoleLabel = role => role ? role.charAt(0).toUpperCase() + role.slice(1) : '';
function PTPathwayIntro({
  data,
  update,
  go
}) {
  const advice = data.athletic?.date ? AP.recommendedStart(data) : null;
  const [start, setStart] = usePTState(advice ? advice.step : 1);
  const hasPlayer = !!data.player?.position;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
    onBack: () => go('today'),
    eyebrow: "Parcours basket",
    title: "Retour au jeu."
  }, "Cinq \xE9tapes pour revenir sur le terrain sans te blesser. On avance quand le corps a valid\xE9 les crit\xE8res, pas quand le calendrier le dit."), /*#__PURE__*/React.createElement("div", {
    className: "stack-lg"
  }, /*#__PURE__*/React.createElement("button", {
    className: "home-action is-featured",
    onClick: () => go('bilan', 'tests')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "chart"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mesurer ma d\xE9tente et mes tests"), /*#__PURE__*/React.createElement("small", null, "Saut vertical, RSI, sprint : avec un mur, un m\xE8tre ou une vid\xE9o au ralenti.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), !hasPlayer && /*#__PURE__*/React.createElement("div", {
    className: "notice warning stack-sm"
  }, /*#__PURE__*/React.createElement("p", null, "Renseigne d\u2019abord ton poste et tes douleurs : les s\xE9ances s\u2019adaptent \xE0 ton profil."), /*#__PURE__*/React.createElement(PTButton, {
    onClick: () => go('player')
  }, "Cr\xE9er mon profil joueur", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))), /*#__PURE__*/React.createElement("ol", {
    className: "step-list"
  }, BP.steps.map(s => /*#__PURE__*/React.createElement("li", {
    key: s.id,
    className: start === s.id ? 'is-current' : ''
  }, /*#__PURE__*/React.createElement("span", {
    className: "step-thumb"
  }, /*#__PURE__*/React.createElement("img", {
    src: `media/pathway/${s.id}.webp`,
    alt: "",
    loading: "lazy",
    decoding: "async"
  }), /*#__PURE__*/React.createElement("i", {
    className: "step-num"
  }, s.id)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, s.name), /*#__PURE__*/React.createElement("small", null, s.minWeeks, " semaines minimum", s.base ? ` · ${s.base}` : ''))))), hasPlayer && !advice && /*#__PURE__*/React.createElement(PTAssessmentSummary, {
    data: data,
    go: go
  }), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, "Par o\xF9 commencer ?"), /*#__PURE__*/React.createElement(PTChips, {
    value: start,
    onChange: setStart,
    options: BP.steps.map(s => ({
      value: s.id,
      label: `Étape ${s.id}`
    }))
  }), advice && /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Ton bilan conseille l\u2019\xE9tape ", advice.step, ". ", advice.reason), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, start === 1 ? 'Après une longue pause sans jouer, l’étape 1 est la bonne porte d’entrée. Si tu joues déjà en club (sauts, sprints), l’étape 3 te correspond mieux : ton bloc kiné garde le travail des tendons.' : 'Commencer plus loin suppose que tu réussis déjà les critères des étapes précédentes. Tu pourras revenir en arrière à tout moment.')), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => update(s => ({
      ...s,
      pathway: AP.seedPathwayTests(BP.create({
        startStep: start
      }), s.athletic)
    }))
  }, "Commencer le parcours", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), (data.pathwayArchive || []).slice(-1).map(old => /*#__PURE__*/React.createElement("button", {
    key: old.id,
    className: "home-action",
    onClick: () => update(s => {
      const {
        stoppedAt,
        ...kept
      } = old;
      return {
        ...s,
        pathway: BP.validatePathway(kept),
        pathwayArchive: (s.pathwayArchive || []).filter(x => x.id !== old.id)
      };
    })
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "refresh"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Reprendre mon parcours arr\xEAt\xE9"), /*#__PURE__*/React.createElement("small", null, "\xC9tape ", old.step, " \xB7 ", BP.stepById(old.step)?.name, ", arr\xEAt\xE9 le ", shortDate(old.stoppedAt))), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }))), /*#__PURE__*/React.createElement("div", {
    className: "home-options"
  }, /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go(data.program && data.program.status !== 'archived' ? 'program' : 'program-new')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "weight"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Ma muscu"), /*#__PURE__*/React.createElement("small", null, data.program && data.program.status !== 'archived' && window.PersonalPrograms ? `${window.PersonalPrograms.familyById(data.program.familyId)?.short || 'Programme'} · semaine ${window.PersonalPrograms.progressOf(data.program).currentWeek}/${data.program.weeks}` : 'Programme à côté du parcours, sans le doubler.')), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('skills')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "court"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mes skills basket"), /*#__PURE__*/React.createElement("small", null, window.BasketSkills?.complete(data.skills) ? window.BasketSkills.summary(data.skills) : 'Dribble, tir, finition : questionnaire puis programme à ton niveau.')), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('basket-profile')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "basket"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mon jeu"), /*#__PURE__*/React.createElement("small", null, window.BasketProfile?.complete(data.basketProfile) ? 'Forces, faiblesses et club renseignés.' : 'Questionnaire terrain : forces, faiblesses, club.')), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('library')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "book"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Tous les exercices"), /*#__PURE__*/React.createElement("small", null, PT.allExercises(data).length + (window.BasketSkills?.drills.length || 0), " exercices, filtrables par muscle, mat\xE9riel, soin et skills basket.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => go('profile')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "bench"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Mon mat\xE9riel"), /*#__PURE__*/React.createElement("small", null, data.owned.length, " \xE9quipement", data.owned.length > 1 ? 's' : '', " \xB7 gilet lest\xE9 et disques slide disponibles.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })))));
}

// Lot 31 : recommencer le programme en cours au jour 1, sans toucher au profil. Utilisé dans le parcours et dans « Moi ».
function PTRestartProgram({
  data,
  update,
  notify,
  go
}) {
  const SPx = window.SeasonPlan;
  const [asking, setAsking] = usePTState(false);
  if (!SPx || !SPx.restart || !(data.pathway || data.program || data.seasonPlan)) return null;
  const scope = SPx.restartScope(data),
    live = data.draft?.status === 'active';
  const run = () => {
    update(s => SPx.restart(s, PT.dateKey()));
    setAsking(false);
    notify('Programme recommencé au jour 1. Ton profil, tes tests et ton historique sont gardés.');
    go('today');
  };
  return asking ? /*#__PURE__*/React.createElement("div", {
    className: "notice warning stack-sm restart-confirm",
    role: "alert"
  }, /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, "Recommencer au jour 1 ?"), " ", scope.join(', '), "."), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Gard\xE9s : ton profil, ton bilan, tes questionnaires, tes tests, ton mat\xE9riel et ton historique de s\xE9ances.", live ? ' Ta séance en cours est gardée.' : ''), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    danger: true,
    className: "btn danger solid",
    onClick: run
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "restart",
    size: 18
  }), "Oui, recommencer"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => setAsking(false)
  }, "Annuler"))) : /*#__PURE__*/React.createElement("button", {
    className: "home-action restart-action",
    onClick: () => setAsking(true)
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "restart"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Recommencer au jour 1"), /*#__PURE__*/React.createElement("small", null, "Le programme repart de z\xE9ro. Ton profil reste.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  }));
}
// Lot 69 : l'onglet Plan ouvre « Mon programme » (calendar-components.jsx). Sans parcours commencé : l'écran de départ.
function PTPathway(props) {
  if (!props.data.pathway && props.id !== 'reglages') return /*#__PURE__*/React.createElement(PTPathwayIntro, {
    data: props.data,
    update: props.update,
    go: props.go
  });
  return /*#__PURE__*/React.createElement(PTProgram, props);
}
// Onglet « Mon étape » : ce qu'il reste pour passer, les tests, puis le reste à la demande.
function PTProgramStep({
  data,
  update,
  go,
  notify,
  roadmap = false
}) {
  const p = data.pathway;
  const [stopping, setStopping] = usePTState(false);
  if (!p) return /*#__PURE__*/React.createElement("div", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Pas de parcours en cours."), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => go('pathway')
  }, "Choisir mon \xE9tape de d\xE9part", /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })));
  const step = BP.stepById(p.step),
    status = BP.weekStatus(p),
    gate = BP.gate(PT, data, p);
  const next = BP.stepById(p.step + 1);
  return /*#__PURE__*/React.createElement("div", {
    className: "stack-lg program-step"
  }, /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", null, "\xC9tape ", step.id, " sur ", BP.steps.length, " \xB7 ", step.name), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, step.goal)), /*#__PURE__*/React.createElement("span", {
    className: "mini-progress"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      transform: `scaleX(${Math.min(1, status.sessions / status.needed)})`
    }
  })), /*#__PURE__*/React.createElement("p", {
    className: "caption"
  }, status.sessions, " s\xE9ance", status.sessions > 1 ? 's' : '', " de force sur ", status.needed)), p.step === BP.steps.length && /*#__PURE__*/React.createElement(PTPathwayLadder, {
    data: data,
    update: update,
    go: go,
    notify: notify
  }), /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("h2", null, gate.last ? 'Pour boucler le parcours' : `Pour passer à l’étape ${next.id}`), /*#__PURE__*/React.createElement("ul", {
    className: "criteria-list"
  }, gate.criteria.map(c => /*#__PURE__*/React.createElement("li", {
    key: c.id,
    className: c.ok ? 'is-ok' : ''
  }, /*#__PURE__*/React.createElement("span", {
    className: "criteria-mark"
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: c.ok ? 'check' : 'clock',
    size: 16
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, c.label), /*#__PURE__*/React.createElement("small", null, c.detail)), BP.tests[c.id] && !['pain', 'ladder'].includes(c.id) && /*#__PURE__*/React.createElement("button", {
    className: "chip",
    onClick: () => go('pathway-test', c.id)
  }, BP.latest(p, c.id) ? 'Remesurer' : 'Mesurer')))), gate.ready && !gate.last && /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => {
      update(s => ({
        ...s,
        pathway: BP.advance(s.pathway)
      }));
      notify(`Étape ${next.id} débloquée : ${next.name}.`);
      ptScrollTo(0, 0);
    }
  }, "Passer \xE0 l\u2019\xE9tape ", next.id, " \xB7 ", next.name, /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), gate.ready && gate.last && /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Parcours boucl\xE9. Garde deux s\xE9ances de renforcement par semaine pendant la saison : c\u2019est ce qui \xE9vite la blessure suivante."), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, !gate.ready && 'Pas de limite de temps : les semaines en plus servent à consolider. ', "Rep\xE8res d\u2019entra\xEEnement, pas des normes m\xE9dicales."), /*#__PURE__*/React.createElement("div", {
    className: "home-options"
  }, /*#__PURE__*/React.createElement(PTAssessmentSummary, {
    data: data,
    go: go
  }))), /*#__PURE__*/React.createElement(PTPlanArsenal, {
    data: data,
    go: go,
    update: update,
    notify: notify
  }), /*#__PURE__*/React.createElement("details", {
    className: "disclosure"
  }, /*#__PURE__*/React.createElement("summary", null, "Les r\xE8gles de l\u2019\xE9tape"), /*#__PURE__*/React.createElement("div", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, step.rules.map(r => /*#__PURE__*/React.createElement("li", {
    key: r
  }, r))))), typeof PTRoadmap === 'function' && /*#__PURE__*/React.createElement("details", {
    className: "disclosure",
    open: roadmap
  }, /*#__PURE__*/React.createElement("summary", null, "Toutes les \xE9tapes"), /*#__PURE__*/React.createElement(PTRoadmap, {
    data: data,
    update: update,
    go: go,
    notify: notify
  })), /*#__PURE__*/React.createElement("details", {
    className: "disclosure plan-manage"
  }, /*#__PURE__*/React.createElement("summary", null, "G\xE9rer le parcours"), /*#__PURE__*/React.createElement("div", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("div", {
    className: "home-options"
  }, p.step > 1 && /*#__PURE__*/React.createElement("button", {
    className: "home-action",
    onClick: () => {
      update(s => ({
        ...s,
        pathway: BP.stepBack(s.pathway)
      }));
      notify('Retour à l’étape précédente. Tes séances et tes tests sont conservés.');
    }
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "back"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Revenir \xE0 l\u2019\xE9tape ", p.step - 1), /*#__PURE__*/React.createElement("small", null, "Apr\xE8s une douleur ou une coupure.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 18
  })), /*#__PURE__*/React.createElement(PTRestartProgram, {
    data: data,
    update: update,
    notify: notify,
    go: go
  })), /*#__PURE__*/React.createElement("div", {
    className: "stack-sm pathway-jump"
  }, /*#__PURE__*/React.createElement("strong", null, "Aller directement \xE0 une autre \xE9tape"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Tu joues d\xE9j\xE0 en club ? Saute les \xE9tapes que le terrain a valid\xE9es. Tout est gard\xE9."), /*#__PURE__*/React.createElement("div", {
    className: "chips"
  }, BP.steps.filter(s => s.id !== p.step).map(s => /*#__PURE__*/React.createElement("button", {
    key: s.id,
    className: "chip",
    onClick: () => {
      update(st => ({
        ...st,
        pathway: BP.jumpTo(st.pathway, s.id)
      }));
      notify(`Étape ${s.id} · ${s.name} : c’est parti.`);
      ptScrollTo(0, 0);
    }
  }, "\xC9tape ", s.id, " \xB7 ", s.short)))), stopping ? /*#__PURE__*/React.createElement("div", {
    className: "notice warning stack-sm"
  }, /*#__PURE__*/React.createElement("p", null, "Arr\xEAter le parcours ? Il est archiv\xE9 avec tes tests et ton avancement : tu pourras le reprendre \xE0 la m\xEAme \xE9tape. Tes s\xE9ances restent dans l\u2019historique."), /*#__PURE__*/React.createElement(PTButton, {
    danger: true,
    onClick: () => {
      update(s => ({
        ...s,
        pathway: null,
        pathwayArchive: [...(s.pathwayArchive || []), {
          ...s.pathway,
          stoppedAt: PT.dateKey()
        }].slice(-10),
        draft: s.draft?.source === 'pathway' && s.draft.status !== 'active' ? null : s.draft
      }));
      notify('Parcours arrêté et archivé.');
      go('today');
    }
  }, "Oui, arr\xEAter le parcours"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => setStopping(false)
  }, "Continuer le parcours")) : /*#__PURE__*/React.createElement(PTButton, {
    danger: true,
    onClick: () => setStopping(true)
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "close",
    size: 18
  }), "Arr\xEAter le parcours"))));
}
function PTPathwayLadder({
  data,
  update,
  go,
  notify
}) {
  const p = data.pathway,
    level = BP.ladderLevel(p);
  const pendingIndex = p.ladder.findIndex(x => x.nextDay === null);
  const current = BP.ladder.find(r => r.id === level + 1);
  return /*#__PURE__*/React.createElement("section", {
    className: "stack"
  }, /*#__PURE__*/React.createElement("h2", null, "Paliers de jeu"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Un palier est valid\xE9 quand le lendemain est calme. Sinon, on reste au m\xEAme palier."), /*#__PURE__*/React.createElement("ol", {
    className: "step-list"
  }, BP.ladder.map(r => /*#__PURE__*/React.createElement("li", {
    key: r.id,
    className: r.id <= level ? 'is-done' : r.id === level + 1 ? 'is-current' : ''
  }, /*#__PURE__*/React.createElement("span", {
    className: "step-num"
  }, r.id <= level ? /*#__PURE__*/React.createElement(PTIcon, {
    name: "check",
    size: 15
  }) : r.id), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, r.label), /*#__PURE__*/React.createElement("small", null, r.hint))))), pendingIndex >= 0 ? /*#__PURE__*/React.createElement("div", {
    className: "card stack-sm"
  }, /*#__PURE__*/React.createElement("strong", null, "Et le lendemain de \xAB ", BP.ladder.find(r => r.id === p.ladder[pendingIndex].rung).label, " \xBB ?"), /*#__PURE__*/React.createElement(PTChoices, {
    value: null,
    options: [{
      value: 'ok',
      label: 'Rien de spécial'
    }, {
      value: 'worse',
      label: 'Une douleur est apparue'
    }],
    onChange: v => {
      update(s => ({
        ...s,
        pathway: BP.rungFeedback(s.pathway, pendingIndex, v)
      }));
      if (v === 'worse') {
        notify('Palier non validé. Signale la zone : les séances s’adapteront.');
        go('symptoms');
      } else notify('Palier validé.');
    }
  })) : current && /*#__PURE__*/React.createElement(PTButton, {
    onClick: () => {
      update(s => ({
        ...s,
        pathway: BP.recordRung(s.pathway, current.id)
      }));
      notify('Palier noté. Dis-nous demain comment ça va.');
    }
  }, "J\u2019ai fait : ", current.label));
}

// Saisie d'une mesure, partagée par le parcours et le bilan athlétique.
const ptBlankTest = {
  left: '',
  right: '',
  value: '',
  best: '',
  last: ''
};
function ptTestValues(t, form) {
  const num = v => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) < 10000;
  if (t.unit === 'check') return {
    values: t.sides ? {
      left: form.left === true,
      right: form.right === true
    } : {
      value: form.value === true
    }
  };
  if (t.unit === 'rsa') return !num(form.best) || !num(form.last) || Number(form.best) <= 0 ? {
    error: 'Indique le meilleur et le dernier temps.'
  } : {
    values: {
      best: Number(form.best),
      last: Number(form.last)
    }
  };
  if (t.sides) return !num(form.left) || !num(form.right) ? {
    error: 'Indique une valeur pour chaque côté.'
  } : {
    values: {
      left: Number(form.left),
      right: Number(form.right)
    }
  };
  return !num(form.value) ? {
    error: 'Indique une valeur.'
  } : {
    values: {
      value: Number(form.value)
    }
  };
}
function PTTestForm({
  test: t,
  form,
  set
}) {
  const unit = t.unit === 'check' || t.unit === 'rsa' ? '' : ` (${t.unit})`;
  return /*#__PURE__*/React.createElement(React.Fragment, null, t.unit === 'check' && /*#__PURE__*/React.createElement("div", {
    className: "stack-sm"
  }, t.sides ? ['left', 'right'].map(side => /*#__PURE__*/React.createElement("label", {
    key: side,
    className: "check-label"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: form[side] === true,
    onChange: e => set(side, e.target.checked)
  }), side === 'left' ? 'Jambe gauche' : 'Jambe droite', " : r\xE9ussi proprement, sans douleur")) : /*#__PURE__*/React.createElement("label", {
    className: "check-label"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: form.value === true,
    onChange: e => set('value', e.target.checked)
  }), "R\xE9ussi proprement, sans douleur")), t.unit === 'rsa' && /*#__PURE__*/React.createElement("div", {
    className: "form-grid"
  }, /*#__PURE__*/React.createElement(PTField, {
    label: "Meilleur sprint (s)",
    type: "number",
    step: "0.01",
    inputMode: "decimal",
    value: form.best,
    onChange: e => set('best', e.target.value)
  }), /*#__PURE__*/React.createElement(PTField, {
    label: "Dernier sprint (s)",
    type: "number",
    step: "0.01",
    inputMode: "decimal",
    value: form.last,
    onChange: e => set('last', e.target.value)
  })), !['check', 'rsa'].includes(t.unit) && (t.sides ? /*#__PURE__*/React.createElement("div", {
    className: "form-grid"
  }, /*#__PURE__*/React.createElement(PTField, {
    label: `Gauche${unit}`,
    type: "number",
    step: "0.1",
    inputMode: "decimal",
    value: form.left,
    onChange: e => set('left', e.target.value)
  }), /*#__PURE__*/React.createElement(PTField, {
    label: `Droite${unit}`,
    type: "number",
    step: "0.1",
    inputMode: "decimal",
    value: form.right,
    onChange: e => set('right', e.target.value)
  })) : /*#__PURE__*/React.createElement(PTField, {
    label: `Résultat${unit}`,
    type: "number",
    step: "0.01",
    inputMode: "decimal",
    value: form.value,
    onChange: e => set('value', e.target.value)
  })));
}

// Lot 55 : consignes de ton kiné ou médecin. Elles passent avant le coach : ce qu'elles interdisent sort de toutes les séances,
// et on ne passe pas d'étape tant qu'elles courent. Rien n'est déduit ni diagnostiqué : tu recopies ce qu'on t'a dit.
function PTRestrictions({
  data,
  update,
  notify
}) {
  const r = data.restrictions || {};
  const [form, setForm] = usePTState({
    noImpact: !!r.noImpact,
    noHeavyLegs: !!r.noHeavyLegs,
    until: r.until || '',
    note: r.note || ''
  });
  const set = (k, v) => setForm(f => ({
    ...f,
    [k]: v
  }));
  const active = window.TrainingLoad?.restrictions?.(data, PT.dateKey());
  const save = () => {
    const next = form.noImpact || form.noHeavyLegs ? {
      noImpact: form.noImpact,
      noHeavyLegs: form.noHeavyLegs,
      until: form.until || null,
      note: form.note.trim(),
      date: PT.dateKey()
    } : null;
    update(s => ({
      ...s,
      restrictions: next
    }));
    notify(next ? 'Consigne enregistrée : tes séances la respectent dès maintenant.' : 'Consigne retirée.');
  };
  return /*#__PURE__*/React.createElement("section", {
    className: "stack restrictions",
    "aria-labelledby": "restr-title"
  }, /*#__PURE__*/React.createElement("h2", {
    id: "restr-title"
  }, "Consignes de mon kin\xE9 ou m\xE9decin"), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Ce que ton professionnel de sant\xE9 t\u2019a demand\xE9 d\u2019\xE9viter. L\u2019app le retire de toutes tes s\xE9ances et ne te fait pas changer d\u2019\xE9tape tant que la consigne court."), active && /*#__PURE__*/React.createElement("p", {
    className: "notice warning"
  }, active.why), /*#__PURE__*/React.createElement("label", {
    className: "check-label"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: form.noImpact,
    onChange: e => set('noImpact', e.target.checked)
  }), "Pas de sauts, de sprints ni de course"), /*#__PURE__*/React.createElement("label", {
    className: "check-label"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: form.noHeavyLegs,
    onChange: e => set('noHeavyLegs', e.target.checked)
  }), "Pas de charge lourde sur les jambes (squat, soulev\xE9 de terre, fentes charg\xE9es)"), /*#__PURE__*/React.createElement(PTField, {
    label: "Jusqu\u2019au (facultatif)",
    type: "date",
    value: form.until,
    onChange: e => set('until', e.target.value)
  }), /*#__PURE__*/React.createElement(PTField, {
    label: "Sa consigne, avec tes mots (facultatif)",
    maxLength: "400",
    value: form.note,
    placeholder: "Ex. : pas de sauts pendant 2 semaines, v\xE9lo autoris\xE9",
    onChange: e => set('note', e.target.value)
  }), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: save
  }, form.noImpact || form.noHeavyLegs ? 'Enregistrer la consigne' : r.noImpact || r.noHeavyLegs ? 'Retirer la consigne' : 'Enregistrer'), /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "Rehaab ne remplace pas ton professionnel de sant\xE9 : en cas de doute, sa consigne passe avant l\u2019app."));
}

// Lot 55 : conditions d'une mesure comparable, et le jour qui convient (ou pas) pour les sauts et les sprints.
const PT_IMPACT_TESTS = ['hop', 'hopquality', 'sprint10', 'shuttle', 'rsa', 'landingq', 'vertical', 'broad', 'sprint5', 'run17', 'pogoq'];
const PT_SOFT_TESTS = ['bridge', 'calf', 'sideplank', 'kneewall'];
function ptTestDay(data) {
  const TL = window.TrainingLoad,
    now = PT.dateKey();
  const rec = TL && TL.recovery ? TL.recovery(data, now) : null,
    c = TL ? TL.club(data, now) : {
      any: false
    };
  const pains = PT.activeSymptoms(data).filter(s => ['knee', 'hip', 'ankle', 'back'].includes(s.region) && Number(s.severity) >= 3);
  if (rec && rec.medical && rec.medical.noImpact) return {
    ok: false,
    why: rec.medical.why
  };
  if (pains.length) return {
    ok: false,
    why: `Douleur ${pains.map(s => `${PT.regions[s.region].toLowerCase()} ${s.severity}/10`).join(', ')} : pas de sauts ni de sprints tant qu’elle est là.`
  };
  if (rec && rec.level === 'reduced') return {
    ok: false,
    why: `${rec.reasons[0]} Une mesure faite fatigué sous-estime ton niveau.`
  };
  if (rec && rec.streak >= 3) return {
    ok: false,
    why: `${rec.streak} jours de club d’affilée : tes jambes ne sont pas fraîches, la mesure serait faussée.`
  };
  if (c.any) return {
    ok: false,
    later: true,
    why: c.match ? 'Match aujourd’hui : mesure un autre jour.' : 'Club ce soir : mesure plutôt un jour sans club, après une nuit de récupération.'
  };
  return {
    ok: true
  };
}
function PTTestConditions({
  data,
  impact,
  go
}) {
  const day = impact ? ptTestDay(data) : {
      ok: true
    },
    BPx = window.BasketPathway;
  return /*#__PURE__*/React.createElement("section", {
    className: "stack-sm test-conditions",
    "aria-label": "Conditions de la mesure"
  }, !day.ok && /*#__PURE__*/React.createElement("div", {
    className: "notice warning stack-sm"
  }, /*#__PURE__*/React.createElement("strong", null, day.later ? 'Pas le bon jour pour ce test.' : 'Test déconseillé aujourd’hui.'), /*#__PURE__*/React.createElement("span", null, day.why), go && BPx && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    className: "fine"
  }, "Sans impact \xE0 la place :"), /*#__PURE__*/React.createElement("div", {
    className: "chips"
  }, PT_SOFT_TESTS.filter(id => BPx.tests[id]).map(id => /*#__PURE__*/React.createElement("button", {
    key: id,
    className: "chip",
    onClick: () => go('pathway-test', id)
  }, BPx.tests[id].label))))), /*#__PURE__*/React.createElement("details", {
    className: "disclosure"
  }, /*#__PURE__*/React.createElement("summary", null, "Pour une mesure comparable"), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, /*#__PURE__*/React.createElement("li", null, "\xC9chauff\xE9 10 min avant (l\u2019\xE9chauffement \xAB Avant entra\xEEnement \xBB convient)."), /*#__PURE__*/React.createElement("li", null, "M\xEAmes conditions que la derni\xE8re fois : m\xEAme surface, m\xEAmes chaussures, m\xEAme moment de la journ\xE9e."), /*#__PURE__*/React.createElement("li", null, "2 \xE0 3 essais, le meilleur compte ; r\xE9cup\xE8re 1 \xE0 2 min entre deux."), /*#__PURE__*/React.createElement("li", null, "Arr\xEAte d\xE8s qu\u2019une douleur se r\xE9veille : la mesure attendra."))));
}
function PTPathwayTest({
  data,
  update,
  go,
  notify,
  id
}) {
  const t = BP.tests[id],
    p = data.pathway;
  const [form, setForm] = usePTState(ptBlankTest);
  const [error, setError] = usePTState('');
  if (!t || !p) return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
    onBack: () => go('pathway'),
    title: "Test introuvable."
  }), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: () => go('pathway')
  }, "Revenir au parcours"));
  const history = (p.tests[id] || []).slice().reverse();
  const set = (k, v) => setForm(f => ({
    ...f,
    [k]: v
  }));
  const save = () => {
    const {
      values,
      error
    } = ptTestValues(t, form);
    if (error) {
      setError(error);
      return;
    }
    update(s => ({
      ...s,
      pathway: BP.recordTest(s.pathway, id, values)
    }));
    const result = BP.evaluate(id, {
      ...values
    }, BP.recordTest(p, id, values));
    notify(result.ok ? 'Critère validé.' : 'Mesure enregistrée. Pas encore le repère : on continue.');
    go('pathway', 'etape');
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
    onBack: () => go('pathway', 'etape'),
    eyebrow: "Crit\xE8re de passage",
    title: `${t.label}.`
  }, t.why), /*#__PURE__*/React.createElement("div", {
    className: "stack-lg"
  }, /*#__PURE__*/React.createElement(PTTestConditions, {
    data: data,
    impact: PT_IMPACT_TESTS.includes(id),
    go: go
  }), /*#__PURE__*/React.createElement("ol", {
    className: "instruction-list"
  }, t.how.map(line => /*#__PURE__*/React.createElement("li", {
    key: line
  }, line))), t.target && /*#__PURE__*/React.createElement("p", {
    className: "notice"
  }, "Rep\xE8re : ", t.target, "."), /*#__PURE__*/React.createElement(PTTestForm, {
    test: t,
    form: form,
    set: set
  }), error && /*#__PURE__*/React.createElement("p", {
    className: "error",
    role: "alert"
  }, error), /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    onClick: save
  }, "Enregistrer la mesure", /*#__PURE__*/React.createElement(PTIcon, {
    name: "check",
    size: 18
  })), history.length > 0 && /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h3", null, "Mesures pr\xE9c\xE9dentes"), /*#__PURE__*/React.createElement("ul", {
    className: "criteria-list"
  }, history.slice(0, 6).map((r, i) => {
    const ev = BP.evaluate(id, r, {
      tests: {
        [id]: (p.tests[id] || []).slice(0, (p.tests[id] || []).length - i)
      }
    });
    return /*#__PURE__*/React.createElement("li", {
      key: i,
      className: ev.ok ? 'is-ok' : ''
    }, /*#__PURE__*/React.createElement("span", {
      className: "criteria-mark"
    }, /*#__PURE__*/React.createElement(PTIcon, {
      name: ev.ok ? 'check' : 'clock',
      size: 16
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, shortDate(r.date)), /*#__PURE__*/React.createElement("small", null, ev.detail)));
  })))));
}

// Hub Plan (lot 15) : tout ce qui se lance ou se règle autour du parcours, en tuiles photo.
function PTPlanArsenal({
  data,
  go,
  update,
  notify
}) {
  const PPR = window.PersonalPrograms,
    prog = data.program && data.program.status !== 'archived' ? data.program : null,
    SK = window.BasketSkills,
    C = window.BasketProfile;
  const SP = window.SeasonPlan,
    phase = SP ? SP.build(data).current : null;
  const tests = data.pathway ? Object.values(data.pathway.tests || {}).reduce((n, l) => n + (l || []).length, 0) : 0;
  return /*#__PURE__*/React.createElement("div", {
    className: "image-grid plan-arsenal"
  }, prog && /*#__PURE__*/React.createElement(PTImageTile, {
    photo: ptHub('muscu'),
    title: "Ma muscu",
    text: prog && PPR ? `${PPR.familyById(prog.familyId)?.short || 'Programme'} · semaine ${PPR.progressOf(prog).currentWeek}/${prog.weeks}` : 'Programme à côté du parcours, sans le doubler.',
    onClick: () => go(prog ? 'program' : 'program-new')
  }), /*#__PURE__*/React.createElement(PTImageTile, {
    photo: ptHub('tests'),
    badge: tests ? `${tests} mesure${tests > 1 ? 's' : ''}` : null,
    title: "Mesurer ma d\xE9tente et mes tests",
    text: "Saut, sprint, RSI : un mur, un m\xE8tre ou une vid\xE9o.",
    onClick: () => go('bilan', 'tests')
  }), /*#__PURE__*/React.createElement(PTImageTile, {
    photo: ptHub('library'),
    title: "Tous les exercices",
    text: `${PT.allExercises(data).length + (window.BasketSkills?.drills.length || 0)} mouvements, filtres basket.`,
    onClick: () => go('library')
  }));
}