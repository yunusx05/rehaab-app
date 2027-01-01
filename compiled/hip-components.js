function _extends() { _extends = Object.assign ? Object.assign.bind() : function (target) { for (var i = 1; i < arguments.length; i++) { var source = arguments[i]; for (var key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; } } } return target; }; return _extends.apply(this, arguments); }
/* Lot 62 : protocole hanche. Activation (où, signes d'alerte), suivi sur 6 semaines, carte de l'accueil. Lot 65 : tous les jours.
   Toute la logique est dans hip-protocol.js. */
const HIPP = window.HipProtocol;
const hipSides = [{
  value: 'right',
  label: 'Droite'
}, {
  value: 'left',
  label: 'Gauche'
}, {
  value: 'both',
  label: 'Les deux'
}];
const hipSideLabel = {
  right: 'hanche droite',
  left: 'hanche gauche',
  both: 'les deux hanches'
};
function ptHipToday(data) {
  const now = PT.dateKey(),
    st = HIPP ? HIPP.status(data, now) : null;
  if (!st) return null;
  const SPL = window.SeasonPlan,
    items = SPL ? SPL.weekSchedule(data, now, now).days.find(d => d.date === now)?.items || [] : [];
  // Prévu aujourd'hui : c'est cette séance qui le porte. Une fois la séance faite, seul compte ce qui a vraiment été fait.
  const has = types => items.some(x => types.includes(x.type) && x.status === 'planned');
  return {
    st,
    now,
    force: has(['pathway', 'reset', 'muscu']),
    cardio: has(['cardio']),
    club: has(['warmup']),
    done: HIPP.doneOn(data, now),
    days: HIPP.weekDays(data, now)
  };
}
// Minutes de routine hanche ajoutées à la fin de cette séance (cardio), pour une durée annoncée juste.
function ptHipEnd(data, plan) {
  const RW = window.RehabWarmup;
  if (!HIPP || !RW || plan?.source !== 'cardio' || !HIPP.status(data)) return 0;
  return Math.round(HIPP.seconds(RW.sessionRoutines(PT, window.PlayerProfile, data, plan).cooldown.filter(e => e.hip)) / 60);
}
function ptHipLaunch({
  data,
  update,
  go,
  notify
}) {
  if (data.draft?.status === 'active') {
    go('session');
    notify('Ta séance en cours est conservée.');
    return;
  }
  const plan = HIPP.routinePlan(PT, window.PlayerProfile, ptGear(data));
  if (plan.error) {
    notify(plan.error);
    return;
  }
  update(s => ({
    ...s,
    draft: plan
  }));
  go('preview');
}

// Le squat de contrôle, en un geste : même question chaque semaine, comparée au point de départ.
function PTHipScale({
  value,
  onPick,
  label
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "hip-scale",
    role: "group",
    "aria-label": label
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => /*#__PURE__*/React.createElement("button", {
    key: n,
    type: "button",
    "aria-label": `Squat ${n} sur 10`,
    "aria-pressed": value === n,
    onClick: () => onPick(n)
  }, n)));
}
function PTHipCheck({
  data,
  update,
  notify,
  st
}) {
  const now = PT.dateKey();
  const pick = n => {
    const next = HIPP.status(HIPP.addCheck(data, n, now), now);
    update(s => HIPP.addCheck(s, n, now));
    notify(next.blocked || next.light ? `${next.trend}. ${next.why}` : `${next.trend}. Protocole normal.`);
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "hip-check"
  }, /*#__PURE__*/React.createElement("strong", null, "Squat sans poids : douleur de 0 \xE0 10 ?"), /*#__PURE__*/React.createElement("small", null, st.base ? `Départ : ${st.base.squat}/10. ` : '', "Une fois par semaine."), /*#__PURE__*/React.createElement(PTHipScale, {
    value: null,
    onPick: pick,
    label: "Douleur au squat sans poids"
  }));
}

// Accueil : une ligne. Force ou cardio : c'est déjà dans la séance. Les autres jours (club compris) : la routine, en un appui.
// Lot 64 : douleur de hanche connue mais protocole jamais lancé : l'accueil le dit, au lieu de le laisser caché dans Extra.
function ptHipInvite(data) {
  if (!HIPP || data.hipProtocol) return false;
  const known = (data.dossier?.answers?.pains || []).includes('hip') || (data.symptoms || []).some(s => s && s.region === 'hip'),
    later = data.calendar?.hipLater;
  return known && !(later && PT.dayDiff(PT.dateKey(), later) < 7);
}
function PTHipInvite({
  update,
  go,
  notify
}) {
  const later = () => {
    update(s => ({
      ...s,
      calendar: {
        ...(window.SeasonPlan.validateCalendar(s.calendar) || window.SeasonPlan.blankCalendar()),
        hipLater: PT.dateKey()
      }
    }));
    notify('Rangé pour 7 jours. Il reste dans Extra.');
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "hip-home"
  }, /*#__PURE__*/React.createElement("button", {
    className: "hip-card",
    onClick: () => go('hip', 'front')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "heart",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Protocole hanche : pas encore lanc\xE9"), /*#__PURE__*/React.createElement("small", null, "Une fois lanc\xE9, il est dans ton programme tous les jours.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  })), /*#__PURE__*/React.createElement("button", {
    className: "text-button hip-later",
    onClick: later
  }, "Pas maintenant"));
}
function PTHipCard(props) {
  if (ptHipInvite(props.data)) return /*#__PURE__*/React.createElement(PTHipInvite, props);
  const t = ptHipToday(props.data);
  if (!t) return null;
  // Aucune baisse après 3 semaines : le conseil de voir un kiné reste affiché tant que le chiffre ne descend pas.
  return /*#__PURE__*/React.createElement("div", {
    className: "hip-home"
  }, t.st.checkDue && !t.st.due && !t.st.blocked && /*#__PURE__*/React.createElement(PTHipCheck, _extends({}, props, {
    st: t.st
  })), /*#__PURE__*/React.createElement(PTHipRow, props), t.st.noGain && /*#__PURE__*/React.createElement("p", {
    className: "hip-advice"
  }, "Pas de baisse apr\xE8s 3 semaines (", t.st.trend.toLowerCase(), ") : fais-toi examiner par un kin\xE9."));
}
function PTHipRow(props) {
  const {
      data,
      go
    } = props,
    t = ptHipToday(data);
  if (!t) return null;
  const {
      st
    } = t,
    week = `semaine ${Math.min(st.week, st.weeks)} sur ${st.weeks}`,
    trend = st.checks.length > 1 ? ` ${st.trend}.` : '';
  const count = t.days ? ` ${t.days} jour${t.days > 1 ? 's' : ''} cette semaine.` : '';
  if (st.due) return /*#__PURE__*/React.createElement("button", {
    className: "hip-card is-due",
    onClick: () => go('hip')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "heart",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Protocole hanche : ton bilan"), /*#__PURE__*/React.createElement("small", null, st.weeks, " semaines pass\xE9es. On continue ou on arr\xEAte ?")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  }));
  if (st.blocked) return /*#__PURE__*/React.createElement("button", {
    className: "hip-card",
    onClick: () => go('symptoms')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "pain",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Protocole hanche en pause"), /*#__PURE__*/React.createElement("small", null, "Douleur forte ou signe inhabituel : fais le point.")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  }));
  if (t.done || t.force || t.cardio) return /*#__PURE__*/React.createElement("button", {
    className: "hip-card is-quiet",
    onClick: () => go('hip')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: t.done ? 'check' : 'heart',
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Protocole hanche \xB7 ", week), /*#__PURE__*/React.createElement("small", null, t.done ? 'Fait aujourd’hui.' : !t.force ? 'Inclus à la fin de ton cardio.' : st.light ? 'Aujourd’hui : son échauffement seulement, version allégée.' : 'Inclus dans ta séance du jour.', count, trend)), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  }));
  const plan = HIPP.routinePlan(PT, window.PlayerProfile, ptGear(data));
  return /*#__PURE__*/React.createElement("button", {
    className: "hip-card",
    onClick: () => ptHipLaunch(props)
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "heart",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Routine hanche", plan.error ? '' : ` · ${plan.estimatedMinutes} min`), /*#__PURE__*/React.createElement("small", null, t.club ? 'Maintenant, ou dans ton échauffement avant le club.' : 'À faire aujourd’hui.', count, st.light ? ' Version allégée.' : '', trend)), /*#__PURE__*/React.createElement(PTIcon, {
    name: "play",
    size: 16
  }));
}

// Extra : une entrée, près de « Hanche & genou ».
function PTHipEntry({
  data,
  go
}) {
  if (!HIPP) return null;
  const st = HIPP.status(data);
  return /*#__PURE__*/React.createElement("button", {
    className: "hip-card hip-entry",
    onClick: () => go('hip')
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "heart",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("small", null, st ? `Actif · semaine ${Math.min(st.week, st.weeks)} sur ${st.weeks}` : 'Douleur devant la hanche'), /*#__PURE__*/React.createElement("strong", null, "Protocole hanche \xB7 6 semaines")), /*#__PURE__*/React.createElement(PTIcon, {
    name: "arrow",
    size: 16
  }));
}

// Route « hip ».
function PTHipProtocol(props) {
  const {
      data,
      update,
      go,
      notify
    } = props,
    RWx = window.RehabWarmup;
  // Ouvert depuis l'accueil : « devant, dans le pli » est déjà coché (la douleur visée par la vidéo) ; ça se change d'un appui.
  const [where, setWhere] = usePTState(props.id === 'front' ? 'front' : null),
    [side, setSide] = usePTState('right'),
    [flags, setFlags] = usePTState([]),
    [squat, setSquat] = usePTState(2),
    [pain, setPain] = usePTState(null),
    [ask, setAsk] = usePTState(false);
  if (!HIPP) return /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Protocole indisponible.");
  const now = PT.dateKey(),
    st = HIPP.status(data, now);
  const source = /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, "D\u2019apr\xE8s ", /*#__PURE__*/React.createElement("a", {
    href: HIPP.SOURCE.url,
    target: "_blank",
    rel: "noopener noreferrer"
  }, HIPP.SOURCE.label), ". \xC7a ne remplace pas l\u2019avis d\u2019un kin\xE9 : si rien ne s\u2019am\xE9liore en 3 semaines, fais-toi examiner.");
  if (!st) {
    const fit = where && HIPP.WHERE[where].fit;
    const begin = () => {
      const r = HIPP.activate(data, {
        where,
        side,
        squat,
        flags,
        now
      });
      if (!r.ok) {
        notify(r.why);
        return;
      }
      update(s => {
        const x = HIPP.activate(s, {
          where,
          side,
          squat,
          flags,
          now
        });
        if (!x.ok) return s;
        const d = x.state.draft,
          redo = d && d.status === 'preview' && ['pathway', 'warmup'].includes(d.source);
        return redo ? {
          ...x.state,
          draft: null
        } : x.state;
      });
      notify('Protocole hanche activé : il est dans ton programme, tous les jours.');
      ptScrollTo(0, 0);
    };
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
      onBack: () => go('extra'),
      title: "Protocole hanche."
    }, "Il entre dans ton programme, tous les jours. Six semaines au moins."), /*#__PURE__*/React.createElement("div", {
      className: "stack-lg hip-page"
    }, /*#__PURE__*/React.createElement("section", {
      className: "stack-sm"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, "O\xF9 as-tu mal ?"), /*#__PURE__*/React.createElement(PTChoices, {
      columns: 1,
      value: where,
      onChange: v => {
        setWhere(v);
        setFlags([]);
      },
      options: Object.entries(HIPP.WHERE).map(([value, w]) => ({
        value,
        label: w.label,
        hint: w.hint
      }))
    })), where && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
      className: `notice${fit ? '' : ' warning'}`,
      role: fit ? undefined : 'alert'
    }, HIPP.fitText(where)), where === 'side' && /*#__PURE__*/React.createElement("button", {
      className: "text-button",
      onClick: () => go('extra')
    }, "Voir plut\xF4t \xAB Hanche & genou \xB7 matin \xBB \u2192"), /*#__PURE__*/React.createElement("section", {
      className: "stack-sm"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, "Quel c\xF4t\xE9 ?"), /*#__PURE__*/React.createElement(PTChips, {
      value: side,
      onChange: setSide,
      options: hipSides
    })), /*#__PURE__*/React.createElement("section", {
      className: "stack-sm"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, "Descends en squat sans poids : douleur de 0 \xE0 10 ?"), /*#__PURE__*/React.createElement(PTHipScale, {
      value: squat,
      onPick: setSquat,
      label: "Douleur au squat sans poids"
    }), /*#__PURE__*/React.createElement("p", {
      className: "fine"
    }, "C\u2019est ton point de d\xE9part. L\u2019app te le redemande une fois par semaine.")), /*#__PURE__*/React.createElement("section", {
      className: "stack-sm"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, "As-tu un de ces signes ?"), /*#__PURE__*/React.createElement(PTChips, {
      multi: true,
      value: flags,
      onChange: setFlags,
      options: (RWx ? RWx.redFlags : []).map(([value, label]) => ({
        value,
        label
      }))
    })), flags.length ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
      className: "notice warning",
      role: "alert"
    }, "Ce signe demande un avis m\xE9dical avant tout exercice. Le protocole ne s\u2019active pas."), /*#__PURE__*/React.createElement(PTButton, {
      primary: true,
      onClick: () => go('symptoms')
    }, "Signaler cette douleur", /*#__PURE__*/React.createElement(PTIcon, {
      name: "arrow",
      size: 18
    }))) : /*#__PURE__*/React.createElement(PTButton, {
      primary: true,
      onClick: begin
    }, /*#__PURE__*/React.createElement(PTIcon, {
      name: "check",
      size: 18
    }), fit ? 'Aucun de ces signes, commencer' : 'Aucun de ces signes, commencer quand même')), source));
  }
  const t = ptHipToday(data),
    plan = st.blocked ? null : HIPP.routinePlan(PT, window.PlayerProfile, ptGear(data)),
    done = HIPP.routinesDone(data, now).length;
  const answer = choice => {
    update(s => HIPP.review(s, {
      pain,
      choice,
      now
    }));
    notify(choice === 'stop' ? 'Protocole arrêté : tes séances reviennent comme avant.' : 'C’est reparti pour 6 semaines.');
    if (choice === 'stop') go('today');else setPain(null);
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PTPageHead, {
    onBack: () => go('extra'),
    title: "Protocole hanche."
  }, "Semaine ", Math.min(st.week, st.weeks), " sur ", st.weeks, " \xB7 ", hipSideLabel[st.side], "."), /*#__PURE__*/React.createElement("div", {
    className: "stack-lg hip-page"
  }, /*#__PURE__*/React.createElement("span", {
    className: "hip-weeks",
    role: "img",
    "aria-label": `Semaine ${Math.min(st.week, st.weeks)} sur ${st.weeks}`
  }, Array.from({
    length: st.weeks
  }, (_, i) => /*#__PURE__*/React.createElement("i", {
    key: i,
    className: i < st.week - 1 ? 'done' : i === st.week - 1 ? 'now' : ''
  }))), st.why && /*#__PURE__*/React.createElement("p", {
    className: "notice warning",
    role: "status"
  }, st.why), st.noGain && /*#__PURE__*/React.createElement("p", {
    className: "notice warning"
  }, "Pas de baisse apr\xE8s 3 semaines : fais-toi examiner par un kin\xE9."), st.last && /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, "Squat sans poids."), " ", st.trend, "."), st.checkDue && !st.due && !st.blocked && /*#__PURE__*/React.createElement(PTHipCheck, _extends({}, props, {
    st: st
  })), st.due && /*#__PURE__*/React.createElement("section", {
    className: "card stack-sm hip-review"
  }, /*#__PURE__*/React.createElement("h2", null, "Ton bilan."), /*#__PURE__*/React.createElement("p", null, "Ta douleur de hanche ces derniers jours, de 0 \xE0 10 ?"), /*#__PURE__*/React.createElement("div", {
    className: "effort-scale",
    role: "group",
    "aria-label": "Douleur de 0 \xE0 10"
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => /*#__PURE__*/React.createElement("button", {
    key: n,
    "aria-label": `Douleur ${n} sur 10`,
    "aria-pressed": pain === n,
    onClick: () => setPain(n)
  }, n))), pain != null && /*#__PURE__*/React.createElement("p", {
    className: "fine"
  }, pain >= 4 ? 'Encore gênante après 6 semaines : montre-la à un kiné avant de continuer.' : pain > 0 ? 'Mieux vaut continuer un peu : la vidéo conseille d’aller jusqu’à 12 semaines.' : 'Plus de douleur. Tu peux arrêter, ou garder l’échauffement 6 semaines de plus.'), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    primary: true,
    disabled: pain == null,
    onClick: () => answer('continue')
  }, "Continuer 6 semaines"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    disabled: pain == null,
    onClick: () => answer('stop')
  }, "Arr\xEAter"))), !st.due && plan && !plan.error && /*#__PURE__*/React.createElement(PTButton, {
    primary: !t.force,
    onClick: () => ptHipLaunch(props)
  }, /*#__PURE__*/React.createElement(PTIcon, {
    name: "play",
    size: 18
  }), "Routine hanche \xB7 ", plan.estimatedMinutes, " min"), !t.done && (t.force || t.cardio) && typeof PTMishap === 'function' && /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => go('mishap', 'hip')
  }, "Ne faire que le protocole aujourd\u2019hui \u2192"), /*#__PURE__*/React.createElement("section", {
    className: "stack-sm"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-title"
  }, "Tous les jours"), /*#__PURE__*/React.createElement("ul", {
    className: "reason-list"
  }, /*#__PURE__*/React.createElement("li", null, "Force : l\u2019\xE9chauffement devient celui de la hanche, et ", st.cycle === 1 ? 'des exercices de hanche et de gainage remplacent' : 'des exercices plus durs remplacent', " le travail secondaire."), /*#__PURE__*/React.createElement("li", null, "Cardio : la routine du jour remplace les \xE9tirements de fin."), /*#__PURE__*/React.createElement("li", null, "Club : elle ouvre ton \xE9chauffement. D\xE9j\xE0 faite chez toi ? Elle n\u2019y est plus."), /*#__PURE__*/React.createElement("li", null, "Sans s\xE9ance : la routine seule, 7 \xE0 8 min. ", done ? `Déjà ${done} faite${done > 1 ? 's' : ''}.` : 'Un jour sauté ne compte pas comme manqué.'), /*#__PURE__*/React.createElement("li", null, "Mouvement qui pince : 3/10 de douleur au plus. Au-del\xE0, r\xE9duis l\u2019amplitude ou arr\xEAte."))), source, !ask ? /*#__PURE__*/React.createElement("button", {
    className: "text-button",
    onClick: () => setAsk(true)
  }, "Arr\xEAter le protocole") : /*#__PURE__*/React.createElement("div", {
    className: "notice stack-sm",
    role: "alert"
  }, /*#__PURE__*/React.createElement("p", null, "Arr\xEAter ? Tes s\xE9ances reviennent comme avant. Tu pourras le relancer."), /*#__PURE__*/React.createElement("div", {
    className: "button-row"
  }, /*#__PURE__*/React.createElement(PTButton, {
    onClick: () => {
      update(s => HIPP.stop(s, now));
      notify('Protocole arrêté : tes séances reviennent comme avant.');
      go('extra');
    }
  }, "Oui, arr\xEAter"), /*#__PURE__*/React.createElement(PTButton, {
    quiet: true,
    onClick: () => setAsk(false)
  }, "Garder")))));
}