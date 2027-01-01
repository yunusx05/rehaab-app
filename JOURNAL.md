# Journal — reeducation-app

Entrées empilées de la plus récente à la plus ancienne.

## 2026-11-18 — Lot 44 (suite) : circuit « à placer » quand aucun jour n'est sûr (v101)

**Retour** : v100 en ligne, le circuit n'apparaît toujours pas. Export du jour (`../donées/rehaab-2026-11-18.json`, local, jamais commité).
**Cause** : plan recommencé le mardi 17/11, mardi réglé « Muscu » ce jour-là → jambes lourdes mercredi et vendredi, mardi et jeudi club, samedi terrain (loin), dimanche repos. Aucun jour sûr ; et comme c'est la semaine où le plan commence, l'alerte était masquée. Semaine du 23/11 : circuit le mercredi, normal.
**Fait** : `weekSchedule` renvoie `unplaced` (circuit sans jour sûr) ; `reschedule` et `ruleBreakAt` le trouvent ; le planning affiche un bloc « À placer cette semaine » avec « Choisir le jour » (même panneau que les autres séances, alerte puis placement forcé). Test ajouté dans `circuit-menu.spec.cjs`. Suite : 254 OK + mêmes KO connus (poids-tir:55, accueil:50).

## 2026-11-18 — Lot 44 : circuit toujours au programme + jour fixe, barre du bas qui ne flotte plus (v100)

**Retours** (test de la v99 sur iPhone) : (1) la barre du bas (Aujourd'hui, Plan…) se retrouve parfois au milieu de l'écran quand on fait défiler ; (2) le circuit training n'apparaît pas dans son planning, donc impossible de le placer.

**Constat**
- Circuit : avec l'export du 13/11, il n'avait qu'un seul jour possible (mercredi après « Haut du corps », 60 min max, terrain loin). Durée max ≤ 55 min, terrain « à côté », mercredi en « Muscu + skills », match dans la semaine… → il disparaissait sans bruit (simple ligne d'alerte), et une séance absente n'a pas de bouton « Choisir le jour ». Sa semaine actuelle sur le téléphone n'est pas connue (pas de nouvel export) : cause exacte chez lui non vérifiée.
- Barre du bas : bug connu de Safari iOS 26 sur les éléments fixés en bas quand la page défile (barres de Safari qui se replient). Pas reproductible sur ordinateur.

**Fait** (branche `feature/lot44-circuit-menu`)
- `season-plan.js` : si aucun jour ne respecte toutes les règles, le circuit reste au programme sur le jour qui casse la règle la moins grave (durée max, puis deux cardios le même jour), raccourci jusqu'à 15 min, avec l'alerte sur la séance (`forced`, `fallback`). Jamais : match, veille/lendemain de match, jour de club, jour de terrain, jambes lourdes. `violations()` ignore les séances placées malgré une règle (elles portent leur alerte).
- Jour fixe : « Jour du circuit » dans Ma semaine type (`cardio.circuitDay`, gardé par `BasketCardio.validate`) ; placé ce jour-là chaque semaine, alerte si une règle casse (ex. vendredi = jambes lourdes).
- Défilement : la page ne défile plus, seul `#root` défile (`index.html`) ; la barre fixe ne peut plus décrocher. `window.scrollTo` → `ptScrollTo` (20 appels), ScrollTrigger branché sur `#root`.
- Tests : `tests/circuit-menu.spec.cjs` (4) ; accueil (hauteur mesurée sur `#root`), circuit-echange (attente de la sauvegarde). Suite : 254 OK ; KO connus : `poids-tir:55` et `accueil:50` (375×667, vérifié KO à l'identique sur la v99).

**À savoir** : pas testé sur iPhone. Le défilement interne garde la barre d'adresse de Safari visible (elle ne se replie plus). Semaine avec match le samedi (jambes lourdes le mercredi, vendredi veille de match) : aucun jour sûr, le circuit n'est pas placé, sauf jour fixe choisi.

## 2026-11-17 — Lots 42-43 : circuit training, échange de séances, isométrie Joey Bergles, démos manquantes (v98 → v99)

**Demande** : (1) un circuit training full body style CrossFit 1×/semaine avec son matériel ; (2) pouvoir intervertir deux séances (pluie : faire la muscu du lendemain) sans perturber le programme ; (3) analyser deux vidéos de Joey Bergles (isométrie, explosivité) et récupérer leurs extraits ; (4) ajouter les vidéos des exercices qui n'en ont pas.

**Fait — lot 42** (branche `feature/lot42-circuit-echange`) :
- `BasketCardio.wodPlan` : AMRAP, EMOM puis intervalles 40/20 d'une semaine à l'autre ; familles de mouvements (puissance, jambes, poussée, tirage, moteur, gainage) prises dans son matériel de maison ; rotation sur les 3 meilleurs de chaque famille ; sans impact (douleur > 2/10) → ni sauts, ni corde, ni burpees. Niveau 1→4 comme le cardio.
- Planning : item `K5` (type cardio, kind `wod`), en plus du cardio ; jamais un jour de terrain (terrain loin), de club, veille/lendemain de match, ni avec jambes lourdes ; raccourci à 20 min quand il suit une séance (sa semaine : mercredi après « Haut du corps »). Réglage 0/1 dans Ma semaine type (`cardio.circuit`). Thème « Circuit training » dans Extra (ne coche pas la séance prévue).
- Thruster et arraché à l'haltère ajoutés au catalogue.
- `SeasonPlan.swapDays/unswap/swapOptions` : échange de deux journées de la semaine (séances + type de jour) ; toutes les autres séances de la semaine sont figées à leur jour (sinon le placement auto les redistribuait) ; règle cassée signalée avant confirmation. Accès : Un imprévu → « Faire la séance d'un autre jour » (aussi sous « Il pleut »), et calendrier (aujourd'hui). Accueil : « Séances échangées … · Annuler l'échange ».

**Fait — lot 43** (branche `feature/lot43-iso-explosivite`) :
- Vidéo 1 « 12 Isometric Exercises » : 12 exercices ; vidéo 2 « Explosive Athlete Training » : 9. Ajoutés (15 fiches) : tirage iso en fente, tirages éclair (RFD), mi-cuisse (IMTP), squat cosaque tenu, chaise talons surélevés haltères, fente tenue barre, poussée de cheville sous barre, mollet Hatfield, fente sur pointe, fente pied avant surélevé tenue, descente latérale tenue, sprint lancé, saut horizontal freiné, rebonds freinés, saut de haie assis. Déjà dans l'app : fente iso haltères (`iso-split`), chaise une jambe, saut lesté (`db-jump`). Non ajoutés : box jumps enchaînés (exercice pas clair à l'image), rotation interne de hanche au flywheel (matériel absent), test CMJ (pas un exercice).
- Séances Extra « Isométrie & tendons » et « Explosivité · iso puis saut » (maison) ; isos dans la rotation de l'activation ; sprint lancé en tête de l'étape 4 A, saut de haie assis en tête de l'étape 3 B.
- Démos : 8 extraits coupés dans les vidéos de Joey (garçons ; 3 recadrés car une femme / des silhouettes au fond ; écartés : saut freiné et IMTP de la vidéo — personnes douteuses au fond —, rebonds freinés — femme au fond —, saut de haie — saut non filmé). 28 autres démos trouvées par recherche (planche 2 × 12 images, extrait contrôlé) dont 7 drills.

**Reste sans vidéo** : développé militaire barre, marche gilet lesté, lay-ups tout terrain, hop step + poussée, électrostimulation (normal) ; drills : ligne, huit autour de deux plots, passe-attaque, arrêts, closeout, finir au contact. Raison : femmes, groupes ou personne trop petite à l'image.

**Tests** : `tests/circuit-echange.spec.cjs` (6, dont un qui clique dans l'app) ; mis à jour : cardio (circuit exclu des comptes), accord-planning (ordre vivacité avant skills du lot 41), basket-removal (495 fiches). Suite : 251 OK, 1 KO connu (`poids-tir:55`, date).

**À savoir** : pas testé sur iPhone. Les démos de sable (ours, fentes) sont filmées en salle, faute de mieux.

## 2026-11-14 — Lot 41 « Extra » : QI et nutrition retirés, Plan = planning, séances à la carte, finitions pour s'entraîner seul (v97)

**Demande** : retirer QI et nutrition (jamais utilisés) ; Plan et Aujourd'hui montraient deux programmes différents ; une section de séances « extra » (tir par niveau, dribble, haut/bas du corps, abdos…) de 10 min à 1 h ; des exercices basket plus originaux pour s'entraîner seul (vidéos YouTube réelles) ; séances pas trop longues, une logique qu'on suit sans se poser de questions.

**Constat** (dossier réel, samedi 14/11) : le Plan conseillait « Séance A » (prochaine séance du parcours non faite, ses 3 séances étant des « Remise en route ») pendant que l'accueil lançait vivacité + navettes + skills ; ce samedi totalisait 95 min pour une limite de 60 ; Extra « haut du corps » était toujours allégé car le profil dit « je reprends ».

**Fait** (branche `feature/lot41-extra`, partie de `feature/lot40-skills`) :
- Navigation à 4 onglets : Aujourd'hui, Plan, Extra, Moi. QI et nutrition hors de la navigation, du questionnaire de Moi et du planning ; données et écrans conservés (export intact, liens directs).
- Plan : « Cette semaine » = la semaine du planning (`SeasonPlan.weekSchedule`), même séance du jour que l'accueil, lancée de la même façon (`ptCalendarPlan`) ; jour de repos → prochaine séance + lien Extra ; séances A/B/C de l'étape repliées (« Faire celle-ci maintenant »). Outils allégés : 9 → 5 tuiles.
- Même ordre partout un jour de terrain : vivacité (fraîcheur) → skills → navettes.
- Planning : les skills sont raccourcis dès qu'une autre séance est prévue le même jour (vivacité, navettes comprises) : la journée tient dans la durée max (samedi réel : 95 → 60 min, « Skills basket · version courte »).
- Extra (`extra-components.jsx`) : 5 thèmes basket (`SK.areaSession` : un thème, niveau choisi ou palier, terrain ou maison, fin sous fatigue dès 20 min, variété selon les dernières séances) et 5 physiques (`PT.zoneSession` haut/bas du corps structuré : gros mouvements lourds d'abord ; abdos, explosivité, mobilité). Durées 10, 15, 20, 30, 45 min, 1 h. Source `extra` : ne coche pas la séance du planning, ignorée par la règle « un lieu par séance ».
- 6 fiches nouvelles d'après des vidéos vérifiées (titre, chaîne, chapitres ou sous-titres via yt-dlp) : lay-up balle haute autour de deux chaises (Playbook Sports), lay-up main gauche progression (Get Handles, THINCPRO), finir fort épaule dedans (IN THE LAB, R2BBALL), Mikan pied intérieur / main extérieure (BreakthroughBBall), échelles pound-cross et entre les jambes (Phil Handy). Sources ajoutées aussi à « lay-up même main même pied » (ATTACKBball, Coach Frikki, Jr. NBA), finitions main faible et deux ballons.
- Tests : `tests/extra.spec.cjs` (4) ; 6 specs adaptés au nouveau Plan et aux 4 onglets ; suite 245 OK ; KO connus liés à la date (accueil 375×667, poids-tir).

## 2026-11-14 — Lot 40 « skills » : gêne, fatigue, paliers, tirs notés en fin de séance, bibliothèque par thème (v96)

**Constat** (dossier réel) : paliers Fondations dans 6 domaines sur 7 (questionnaire du 13/10), aucune séance skills enregistrée (donc aucune montée), les 12 exercices « intensité match » jamais dans les séances skills normales, et surtout la gêne à 1/10 genou/hanche retirait 95 exercices skills sur 130 (toutes les finitions) : la règle « gêne ≠ blessure » du lot 32 n'était pas appliquée aux skills.

**Fait** (branche `feature/lot40-skills`) :
- `SK.painRegions` : seules les douleurs > 2/10 (ou une gêne qui a empiré un lendemain, 2 derniers jours) retirent des exercices skills et l'intensité match.
- Chaque séance skills finit sous fatigue (Fondations : lancers francs fatigué ; au-delà : un exercice intensité match du palier), sauf version légère.
- Montée de palier après UNE séance « trop facile » (≥ 70 % de tirs) ; descente toujours après deux « trop dur ». Paliers réglables à la main par domaine (Mes skills).
- Tirs comme en muscu : « Fait » valide la série (row.later) ; en fin de séance, « Tes tirs » demande les réussis par exercice (sur le total tenté), répartis sur les séries (`SK.applyShotTotals`) ; non notés = ignorés pour le palier.
- Bibliothèque : groupes repliables par thème (motif), le basket par domaine puis par palier ; ouverts dès qu'un filtre est actif. ~2 écrans au lieu de ~90.
- Remplacement « maison » (lot 39) : garde le rôle kiné / soin / alignement et choisit dans la liste d'alignement.
- Tests : 4 nouveaux ; skills mis à jour ; suite 239 OK ; KO connus (accueil 375×667, poids-tir) + 2 tests instables en parallèle (QI basket-return:132, coach:191), verts seuls.

## 2026-11-13 — Lot 39 « un lieu par séance » : terrain loin de chez soi (v95)

**Demande** : les terrains sont à ~20 min en voiture ; terrain puis maison dans la même séance = impossible (motivation, matériel à réinstaller). Il faut séparer complètement extérieur et intérieur avec charges.

**Fait** (branche `feature/lot39-un-lieu-par-seance`) :
- Réglage « Terrain de basket : Loin de chez moi / À côté » (Ma semaine type, `calendar.courtNear`). Sans réponse = loin.
- Terrain loin : séance du parcours = séance à la maison. Ce qui demande le terrain est remplacé par un exercice sur place du même geste (accélérations → posture d'accélération au mur, saut horizontal → réception contrôlée…), sinon retiré ; pas de bloc dribble dans les séances à la maison ; pas de fusion de la vivacité. Le coach repasse par la même règle.
- Séances de terrain (vivacité, skills, tir, cardio) : entières au terrain.
- Planning : vivacité et navettes/sable jamais un jour « Muscu » (maison) ; vivacité autorisée les jours Skills/Shooting ; plus aucun cardio un jour de club (l'entraînement en est un) ; un seul cardio à faire soi-même = navettes basket si terrain dans le matériel.
- Sa semaine type : lun/mer/ven maison (45 min), mar/jeu terrain (club + skills/tir), sam terrain (vivacité + navettes, 35 min). Vérifié avec son dossier réel, coach compris.
- Tests : contenu du programme testé en « terrain à côté » ; 2 nouveaux tests « terrain loin » ; cardio mis à jour. Suite 238 OK, 2 KO connus.

**Limite** : semaine en cours (commencée mercredi) : samedi cumule vivacité + navettes + skills (95 min) car les skills n'ont plus d'autre jour.

## 2026-11-13 — Lot 38 « terrain partout » : la règle terrain → intérieur appliquée à toute séance (v94)

**Constat** : mélange revenu après le bilan du coach (son soin s'ajoute en tête et en fin, sans tenir compte du lieu) ; risque identique sur tous les chemins qui créent une séance.

**Fait** (branche `feature/lot38-coach-terrain`) :
- Point unique : `update` (personal-app) regroupe toute séance enregistrée non commencée (`BP.groupByPlace`) ; le coach regroupe aussi son résultat. Une séance commencée n'est jamais réordonnée.
- Transportable = poids du corps, élastique, miniband, disques glissants, ballon, corde, plots. Si tout le reste est transportable → « Tout sur le terrain » (Copenhagen sur banc → adduction couchée sur le côté) : jours C sans aucun aller-retour.
- Vivacité prévue le même jour qu'une séance du parcours : fusionnée dans le bloc terrain (2 exercices au plus, sans doublon avec le bloc explosivité, juste après le dernier exercice explosif), cochée « faite » par le planning (`withVivacite`), mention « incluse dans ta séance » sur l'accueil.
- Bloc dribble calé sur la durée max du dossier (10-20 min) ; avec la vivacité, il rend la place si la séance dépasse.
- Vérifié avec le dossier réel (accueil → préparer → bilan coach avec gêne hanche) : un seul passage terrain → intérieur. Tests : 3 nouveaux ; test cardio-ui mis à jour (nom du réglage, oublié au lot 37) ; suite 235 OK, 2 KO connus.

## 2026-11-13 — Lot 37 « dossier réel » : corrections tirées de l'export de l'utilisateur (v93)

**Constat** (export `../donées/rehaab-2026-11-13.json`, lu en local uniquement, jamais commité) : parcours à l'étape 2 (Force), gênes à 1/10, semaine type lun/mer/ven Muscu, mar/sam Skills, jeu Shooting, dim Repos, club mar et jeu, durée max 60 min. Les impacts étaient autorisés : le « cardio sans impact » venait du planning — le cardio n'allait que sur les jours Muscu (jambes lourdes) ou tombait sur les jours de club (pas d'impacts en plus) → vélo en doublon du club. Le mélange intérieur/extérieur restant venait du bloc skills (dribble, besoin « ballon » seulement) placé en fin de séance.

**Fait** : le cardio va aussi les jours « Skills » et « Shooting » ; chaque entraînement de club compte comme un cardio (voulu − entraînements, au moins 1) → sa semaine : navettes/sable le samedi, plus de vélo sur les jours de club ; réglage renommé « Cardio / semaine, club compris ». Bloc skills rangé « Sur le terrain » (avec soin, sprints) → un seul aller-retour. Message raccourci. Tests : cardio mis à jour + 1 nouveau ; suite 231 OK, 2 KO connus.

## 2026-11-13 — Lot 36 « Terrain d'abord » : une seule sortie par séance (v92)

**Demande** : séances qui mélangent intérieur et extérieur (soin à la maison, sprints dehors, puis retour maison) : trop compliqué ; regrouper tout l'extérieur.

**Fait** (branche `feature/lot36-interieur-exterieur`) : `BP.groupByPlace` — exercices « terrain » (besoin court/outdoor/sand/hoop) regroupés en un seul bloc en tête ; soin, bloc kiné et bloc explosivité transportables (poids du corps, élastique) suivent ce bloc dans leur ordre (genou et cheville préparés avant les sprints) ; le reste à l'intérieur. Appliqué à `sessionPlan`, `quickPlan` (Vivacité entière sur le terrain) et aux séances lancées depuis le planning (`ptCalendarPlan`, y compris remise en route). Aperçu : repères « Sur le terrain » / « À l'intérieur ». Résultat mesuré : au plus 1 passage terrain → intérieur dans toutes les séances des étapes 1 à 5. Tests : 2 nouveaux dans `joueur-actif.spec.cjs` ; suite 231 OK, 2 KO connus.

**Limite** : les séances muscu du programme à part (`personal-programs.js`) et les séances générées hors parcours ne sont pas regroupées (pas signalé par l'utilisateur).

## 2026-11-13 — Lot 35 « Planning épuré » : calendrier et plan de saison (v91)

**Fait** (branche `feature/lot35-planning-epure`) : calendrier — en-tête raccourci, jours passés sans séance regroupés en une ligne, « Je ne peux pas aujourd'hui » une seule fois pour la journée, un seul « Lancer » en vert (le premier), « Choisir le jour » en petit lien sur la même ligne que la séance. Plan de saison — « Pourquoi ce plan » replié, le doublon « Pourquoi un départ prudent » retiré de la phase, seules la phase en cours et la suivante gardent leur description (« Voir le détail de toutes les phases »). Suite : 229 OK, 2 KO connus. L'utilisateur ne veut pas épurer les autres écrans (pas ouverts tous les jours).

## 2026-11-13 — Lot 34 « Aujourd'hui épuré » (v90)

**Fait** (branche `feature/lot34-aujourdhui-epure`) : gêne ≤ 2/10 → rappel discret « Gêne légère · zones » au lieu du bandeau « séance adaptée » ; « Ma progression » sans mesure = une ligne vers le bilan (plus de toile vide), la rangée de raccourcis remonte au-dessus de la barre du bas ; badge de la séance du parcours à 45 min (un vieux check-in à 30 min ne la raccourcit plus à l'affichage, `season-plan.js`) ; cardio replié en version douce affiché « Cardio sans impact · vélo ou marche vive » (avant : « corde à sauter · sans impact », trompeur). Suite : 229 OK, 2 KO connus.

## 2026-11-13 — Lot 33 « Plan épuré » : la séance d'abord (v89)

**Demande** : écrans trop chargés ; on les reprend un par un (impeccable distill + principes minimalist-ui, palette et polices actuelles gardées). Captures de tous les écrans : `../../captures-ecrans/` (script `tests/zz-shots-all.spec.cjs`, non suivi).

**Fait** (branche `feature/lot33-plan-epure`, cache `v89-plan-epure`) : écran Plan réordonné — « Cette semaine » juste sous le titre (avancée en une ligne), seule la séance conseillée est dépliée avec le gros bouton, les autres en une ligne avec flèche ; puis critères de l'étape suivante + bilan ; puis « Tes outils » (9 tuiles compactes, texte sur une ligne) ; « Gérer le parcours » replié en bas (revenir, recommencer, changer d'étape, arrêter). Aucune fonction retirée. Suite : 229 OK, 2 KO déjà connus (date du jour).

**Suite** : écran Aujourd'hui (vérifier l'étiquette « corde à sauter · sans impact » avec une gêne à 1/10).

## 2026-11-13 — Lot 32 « joueur actif » : gêne ≠ blessure, explosivité dès l'étape 1, séances de 45 min, 3 cardios (v88)

**Demande** : programme trop protecteur et trop long (« un programme de grand blessé »), pas de sauts ni de sprints alors qu'il ne fait que ça au club ; gêne à 1/10 qui disparaît échauffé ; limites : cardio, force, vitesse, explosivité, gainage ; ventre. Il démarre à l'étape 3.

**Mesuré avant** : séances du parcours 50-59 min (hors échauffement et skills) ; avec une gêne au genou, l'étape 3 perdait TOUS ses sauts et sprints (séance devenue soin) ; un entraînement de club la veille retirait aussi les impacts.

**Fait** (branche `feature/lot32-joueur-actif`, cache `v88-joueur-actif`)
- Gêne = douleur ≤ 2/10 (`personal-engine.js` `safety` → `gene:true`) : `PlayerProfile.tolerates` garde tout. Lendemain « pire » dans les 2 derniers jours → la gêne redevient une douleur (impacts retirés). ≥ 3/10 : règles d'avant.
- Dans le parcours, un entraînement de club (veille, jour, lendemain) ne retire plus les sauts ; seul un match compte.
- Bloc explosivité (`BP.primers`) en tête des jours qui n'en avaient pas : étape 1 à 70 % (pogo, départs 10 m), puis sauts horizontaux/verticaux + départs. Règle étape 1 réécrite.
- Durée : 45 min par défaut (échauffement + finisher abdos compris, `BP.DEFAULT_MINUTES`), séries 4-5 → 3 avant de retirer un exercice. Soin limité à 2 mouvements quand tout est gêne, bloc kiné à 2 (+ alignement genou). Finisher abdos gardé les jours de soin court. Planning : séance du parcours comptée 45 min.
- Cardio : 3e séance « Navettes basket » (`court`, K4, terrain couvert), 3/semaine par défaut ; l'ancien « 2 » jamais choisi passe à 3, un 0/1/2 choisi à la main (`chosen:true`) reste. Navettes permises le même jour que la vivacité (48 h gardées entre deux jours à impacts). Gêne ≤ 2 ne rend plus le cardio « sans impact ».
- Parcours : « Aller directement à une autre étape » (`BP.jumpTo`, tests et historique gardés). Texte d'intro : étape 3 conseillée à qui joue déjà en club.
- Tests : nouveau `tests/joueur-actif.spec.cjs` (6) ; mis à jour : athletic-assessment, basket-return, cardio, cardio-ui. Suite : 229 OK, 2 KO déjà KO avant (`poids-tir:55`, `accueil:50` en 375×667 — vérifié sur la version d'avant).

**À savoir**
- Pas testé sur iPhone. Ses données sont sur son téléphone : il doit lui-même passer à l'étape 3 (Plan → Gérer le parcours) et noter ses gênes à 1/10.
- Hanche : il pense que la gêne est au moyen fessier (raideur qui bouge, soulagée par l'étirement). Conseils donnés, pas de changement d'app.

## 2026-11-11 (soir) — Démos vidéo des exercices qui n'en avaient pas (v87, branche `feature/demos-manquantes`)

**Fait**
- 98 nouvelles démos (extraits YouTube muets de 6 s) : abdos, sable, cardio, corde, planche d'équilibre, pistolet de massage, drills basket (tir, dribble, coordination, défense, intensité match), muscu classique.
- Gemini en quota (3.6/3.5) puis saturé (3.8) : choix faits à la main sur planche (2 candidates × 12 images), puis contrôle de chaque extrait découpé. Hommes uniquement : toute vidéo avec une femme, même au fond, écartée.
- Refusés après contrôle de l'extrait : vélo, balancier de jambe, pieds qui changent, curl barre, papillon lesté, split/push step (`refused` dans `yt-picks.json`).
- Tests : suite complète OK sauf `poids-tir.spec.cjs:55` (déjà KO, dépend de la date).

**Deuxième passe (même soir)** : 34 démos de plus (5 trouvées par Gemini, le reste à la main). Bug corrigé : 13 démos validées gardaient une ancienne marque « refused » d’une vidéo écartée lors d’une session précédente (elles n’apparaissaient pas). Total réel : 125 démos visibles ajoutées ce soir (90 exercices + 35 drills).

**Reste sans vidéo (24)** : vélo, développé militaire barre, soulevé sumo, extension de hanche élastique, marche gilet lesté, éversion de cheville, marche arrière, lay-ups tout terrain, étirement fessier allongé, électrostimulation bas du dos, hop step en rythme, hop step + poussée, planche inversée, planche rotations de hanches, ours / fentes / bonds latéraux dans le sable ; drills : main faible en déplacement, ligne, huit autour de deux plots, passe-attaque, arrêts, closeout et contestation, pieds qui changent. Raison principale : seules des femmes, des groupes non vérifiables ou une personne minuscule à l’écran dans les vidéos trouvées.

- Outils : `manual-scout.cjs` / `decide.cjs` / `stack.sh` dans le `scripts/manual/`.

## 2026-11-11 (suite) — Jour « Shooting » au planning + pluie limitée à la course dehors (v86, en ligne)

**Fait**
- Branche `feature/jour-shooting` fusionnée dans main et poussée ; v86 vérifiée en ligne.
- Jour « Shooting » dans le type de jour du planning (`SeasonPlan.MODES.shooting`) : ce jour-là, seule la séance de tir ; autant de séances de tir que de jours « Shooting » dans la semaine (sinon 1 placée seule). Permis même un jour de club. Accueil : « Lancer ma séance de tir ».
- Pluie : le terrain de basket est couvert. Seuls la course dehors (`outdoor`) et le sable (`sand`) sortent. Le fractionné passe en navettes sur le terrain (`court-shuttle`, nouvel exercice), ou course sur place sans « Terrain / espace ». Skills, panier, corde et séance de tir inchangés.
- Tests : 2 ajoutés (jour Shooting), test pluie réécrit. Suite complète : tout passe sauf `poids-tir.spec.cjs:55` (déjà KO, dépend de la date).

**À savoir**
- Sable supposé dehors (bloqué sous la pluie) : à retirer de `OUTDOOR` dans `personal-engine.js` si le terrain de beach-volley est couvert.
- Pas testé sur iPhone ; pas de démo vidéo pour les navettes.

## 2026-11-11 — Lot 31 « retours terrain » : boutons visibles, pluie, sable, abdos, skills / tir, recommencer, Fondations

**Fait**
- Branche `feature/lot31-retours`, cache `v84-retours-terrain`, nouveau `basket-core.js` (chargé dans index.html, précaché dans sw.js).
- Boutons visibles : en séance, le « ⋯ » devient « Arrêter » (rouge) ; menu « Terminer ici et enregistrer » (citron) / « Annuler la séance ». « Ajuster la série » et « Une douleur ? » en pastilles. Accueil : « Un imprévu aujourd’hui ? » en vrai bouton. Calendrier : « Je ne peux pas aujourd’hui » / « Choisir le jour » en pastilles. Styles dans home.css.
- Pluie : raison « Il pleut » en tête de l’imprévu → `calendar.rain` (`SeasonPlan.setRain` / `rainOn`). Moteur : `allowed()` retire outdoor / hoop / sand et les exercices d’impact sur « court ». Course → course sur place (`run-in-place`), corde à l’abri, skills sur place sans panier, séance de tir jamais un jour de pluie. Bandeau sur l’accueil avec « Il ne pleut plus ».
- Sable : matériel `sand`, 9 exercices `sand-*`, cardio `sand` (K3) en circuit par niveau ; remplace la course fractionnée quand le sable est dans le matériel ; pas de sauts à l’étape 1.
- Abdos : 12 exercices (crunch, crunch élastique, bûcheron, V-up, bascule creuse…). `BasketCore.workout` (circuit 12 ou 20 min, niveau 1 à 3 selon le nombre de séances abdos) : tuile « Abdos » sur l’accueil, « Abdos & gainage » dans le Plan. Finisher abdos (~6 min) en fin de séance du parcours (≥ 45 min) et de la muscu (≥ 40 min, pas en petite forme), jamais un jour de soin ni si la séance a déjà 2 exercices abdos.
- Skills : chaque séance commence par du dribble ; avec panier, au moins un lay-up et un tir. Blocs skills après une séance : dribble d’abord. Séance de tir 1×/semaine dès qu’un programme skills est actif, avec « Dribble d’abord » (3 exercices) avant le premier tir.
- Recommencer au jour 1 (`SeasonPlan.restart`) : dans le parcours et dans Moi. Parcours étape 1 (tests gardés), muscu semaine 1, planning sans déplacements ; profil, bilan, questionnaires, matériel et historique gardés.
- Remise en route fusionnée dans Fondations : plus de phase `reset` ; ses raisons s’affichent sur Fondations (« Pourquoi un départ prudent »). Cardio en allure facile à l’étape 1.
- Tests : nouveau `tests/retours-terrain.spec.cjs` (6). Mis à jour : accueil, interface, basket-removal, basket-return, cardio, equilibre, season-plan, skills. Suite complète : tout passe sauf `poids-tir.spec.cjs:55` (déjà KO avant, dépend de la date) ; `season-plan.spec.cjs:155` repasse.

**À savoir**
- Pas testé sur iPhone. Pas de démo vidéo pour les exercices sable et les nouveaux abdos (icône + consignes).
- Pluie : « Terrain / espace » reste permis, sauf sprints et coupes (sol mouillé).

## 2026-11-02 — Lot 29 : les exercices chargés de la vidéo hanches

**Fait**
- Demande : « je ne vois pas tous les exos de la fille, comme la marche du canard lestée ou les exos avec la kettlebell ». Vidéo revue (cleopatra.niaa, 11 exercices) : 7 étaient repris au lot 26 ; manquaient la marche du canard lestée (sac sur les épaules), le papillon avec une kettlebell sur chaque genou, le pigeon sur box et la figure 4 debout à la kettlebell, la fente genou au sol avec bascule de hanche.
- Branche `feature/hanches-kettlebell`, cache `v82-hanches-kb`. 5 exercices (catalogue 444 → 449) : `duck-walk`, `duck-walk-kb`, `butterfly-kb`, `box-pigeon-kb`, `box-figure-four-kb`. Fente genou au sol = `hip-flexor` existant.
- Bloc `hips` : Explorer + `hip-flexor` et `butterfly` ; Contrôler + `duck-walk` ; Charger = canard lesté, figure 4 et pigeon à la kettlebell, papillon lesté, cossack kettlebell, saut des genoux, Copenhague (repli sans charge si pas de kettlebell ou de banc). `duck-walk` ajouté au début des séances (`hipPrep`).
- Démos (homme, vérifiées sur planche) : marche du canard, canard lesté (goblet), pigeon chargé sur banc. Sans démo : papillon lesté, figure 4 chargée (aucune vidéo correcte trouvée).
- Tests : nouveau `tests/hanches-kettlebell.spec.cjs` (2) ; `basket-removal` compte 449. Suite complète : tout passe sauf `poids-tir.spec.cjs:55` et `season-plan.spec.cjs:155` (ce dernier échoue aussi sur la version d'avant le lot : dépend de la date du jour, à corriger).

**Prochaine action**
- Mise en ligne : `npx vercel --prod` lancé par lui dans le sous-dossier `reeducation-app`.

## 2026-11-02 — Démos des lots 26-28 (fin) : 10 extraits de plus

**Fait**
- Branche `feature/demos-26-28-b`, cache `v81-demos`. Gemini n'a validé qu'une démo (saut à genoux vers squat) avant le quota (429, toujours épuisé à 9 h 50). Les 9 autres sont choisies à la main : 2 candidates par exercice, planche de 12 images horodatées (script de repérage dans le scratchpad), puis planche finale des extraits vérifiée à l'œil. Notées `"manual": true` dans `scripts/yt-picks.json`.
- Nouvelles démos : saut à genoux vers squat, grenouille en bascule, ischios allongé (PAILs/RAILs), descente de box et réception, squat skater, Copenhague long, fente latérale landmine, planche genou tenu à l'élastique, montées de genou assis sur banc, inclinaison latérale à la poulie bras tendus.
- Tests ciblés OK (23 : version, lecteur de séance, médias, lots 26 et 27).

**Refusés (restent avec icône + consignes)**
- Femme dans la vidéo : demi-grand écart, figure 4 debout, mollet sur coussin, équilibre pied penché, mollet lourd tenu, planche inversée.
- Mauvais mouvement ou silhouette trop petite : accroupi-genoux-debout, soulevé + arcs, split step + push step, arrêt-relance sur un pied, coupe en ciseau, hop step en rythme (résultats de danse).

**Prochaine action**
- Mise en ligne : `npx vercel --prod` lancé par lui dans le sous-dossier `reeducation-app`.

## 2026-11-02 — Démos des lots 26-28 (suite)

**Fait**
- Branche `feature/demos-26-28`, cache `v80-demos`. 5 démos YouTube ajoutées (Gemini revenu, puis vérifiées à l'œil, hommes uniquement) : abduction couché jambe tendue, pigeon sur banc, fente avec élastique au genou, fente bulgare tenue, canapé genou décollé. 18 nouvelles recherches dans `scripts/yt-queries.json`.
- Tests ciblés OK (lecteur de séance, version, lots 26 et 27).

**Bloqué**
- Quota Gemini de nouveau épuisé (429) après ces 5. Restent sans démo : demi-grand écart, figure 4 debout, accroupi-genoux-debout, saut des genoux, mollet sur coussin, équilibre pied penché, mollet lourd tenu, grenouille, ischios « stretching gas », soulevé + arcs, squat skater, descente de box 3 directions, push step, arrêt-relance, coupe en ciseau, hop step, Copenhague long, fente latérale landmine, planche genou tenu, montées de genou assis, planche inversée, inclinaison poulie, pont du pied + soulevé.

**Prochaine action**
- Relancer `node scripts/fetch-yt-demos.cjs <dossier> <ids…>` un autre jour (quota), vérifier chaque extrait à l'œil, puis `node scripts/install-yt-demos.cjs`. Attendre son « push ».

## 2026-11-01 — Lot 28 : skills Danny Cooper, consignes Daryl McCoy, circuit à l'appel

**Fait**
- Branche `feature/skills-cooper-mccoy`, cache `v79-skills`. Drills 120 → 130 (`basket-skills.js`).
- 8 drills Danny Cooper, tirés de 4 séances (transcriptions lues) : entre les jambes avec transfert de poids sur place, haut-bas, crossover + arrêt net sur la jambe intérieure (« Luka », pied qui pivote au sol au lieu de sautiller), float pieds ancrés + un dribble et tir, float + décalage + deux dribbles et tir en fade, sonder puis couper le dribble (arrêt un-deux, « Brunson »), arrêt un-deux et trois step-through, pieds qui changent puis une des trois options. Chacun crédité « Vu chez Danny Cooper » avec la minute (`scripts/drill-sources-manual.json` → `drill-sources.js`).
- Daryl McCoy : pas de drill copié (ce sont des corrections en 1 contre 1). Ses consignes ajoutées aux drills existants : changer de rythme quand le défenseur se relâche, « float » seulement avec l'avantage, le jab ouvre les hanches, in-and-out pour faire ouvrir la hanche, spin quand il colle, premier dribble devant soi, en défense se caler sur la hanche intérieure.
- Circuit à l'appel (`mv-call-circuit`) : pendant le chrono, la voix du coach annonce un move au hasard toutes les 2 à 4 secondes (crossover, in-and-out, entre les jambes, reset, attaque, recule, hesi, dans le dos). Lecteur de séance : champ `calls` transmis au chrono de travail (`live-session.jsx`), calendrier fixe par chrono, rien dans les 2 dernières secondes. Respecte le bouton « couper la voix ».
- Coordination (reliquat du lot 27) : `co-hop-step`, hop step en dribblant.
- « Vu chez GBG Hoops » ajouté sur les 8 exercices GBG du lot 27 qui ont une minute précise.
- Tests : nouveau `tests/skills-cooper.spec.cjs` (3, dont la voix réellement captée pendant le circuit). Suite complète : 212 OK, 9 ignorés, 1 KO (`poids-tir.spec.cjs:55`, déjà KO avant).

**À savoir**
- Pas de nouvelles démos vidéo pour ces drills : d'après les transcriptions (« Jess », « elle »), plusieurs séances de Danny Cooper font travailler des joueuses ; images non vérifiées, donc rien n'est découpé (règle hommes uniquement). Le lien « Vu chez » pointe vers la vidéo, il n'est pas lu dans l'app.
- Non fait : environ 20 shorts Daryl de plus (verdict déjà clair : consignes, pas drills) ; séance « Stop on a dime » (27 min, transcription échouée) et séance main faible (non lue, les 8 drills suffisaient pour ce lot).

## 2026-11-01 — Lot 27 : renfo basket GBG Hoops (tout le corps)

**Fait**
- Branche `feature/renfo-gbg`, cache `v78-renfo-gbg`. Sources : vidéos GBG Hoops (échauffement pieds nus, saison, après-match, mobilité, haut du corps), consignes MyObjectiv.
- 27 exercices (catalogue 417 → 444) : bascule sur les orteils, genou au-delà des orteils, mini-rebonds genou verrouillé, fente pied arrière surélevé tenue, mollet lourd tenu, fente bulgare tenue, canapé genou décollé, grenouille, ischios « stretching gas », soulevé une jambe + arcs, squat skater genou devant, descente de box en 3 directions, split step + push step, arrêt-relance sur un pied, coupe en ciseau, hop step (seul et avec haltères), Copenhague levier long, fente latérale landmine, planche genou tenu, montées de genou assis, planche inversée, inclinaison latérale lente, et 4 exercices haut du corps GBG (rowing en position de pompe, développé un bras, poussée de hanches à genoux + développé, rowing alterné penché sur une jambe).
- Remplacés (même id) : `hip-flexor` en version active, `pigeon` avec cercles, `iso-split` à la façon GBG (genou arrière à 5 cm, fesse serrée).
- Fusionnés au lieu de doublons : « box-ankle-pogo » = `credit-card-hop` ; « wall-split-iso », « split-iso-calf » et « kneel-hover-iso » = `iso-split` amélioré + `heavy-calf-iso`. « push-step-low » = consigne de `split-push-step`. Non faits : « walkout-sl-rdl » (mouvement pas assez clair dans la vidéo).
- Routines : nouvel échauffement « Pieds nus · chevilles et genoux » (10 min) ; avant-match avec 2 isométriques de 35 s (affiché 20 min au lieu de 18, durée réelle) ; nouveau retour au calme « Après match · isométriques » (12 min). Réservoirs enrichis (hop step, push step, genou au-delà des orteils, canapé décollé, grenouille, mini-rebonds). Rappel « les étirements tenus seuls ne préviennent pas les blessures » ; avant jambes : poussée isométrique de 10 s avant la première série lourde.
- Parcours : descente de box en 3 directions avant la réception simple (étape 2 ; l’étape 1 garde sa règle « pas d’autre saut que réception et rebonds »), arrêt-relance sur un pied (étape 3, aussi pour les arrières), push step (étape 4), Copenhague long (étapes 3-4), sprint en côte en option (étape 4). Haut du corps : versions GBG en étape 4 (pré-saison) et 5 (saison), parce qu'elles ajoutent du gainage anti-rotation ou une jambe au même effort ; les étapes 2-3 gardent le lourd classique.
- Bilan : mini-rebonds en tête de « chevilles réactives » (étape 2), squat skater et coupe en ciseau dans « freinage », mollet lourd tenu en tête des tendons du jour C, fente isométrique dans les tendons du genou à partir de l'étape 3.
- Format « 1 × 20 » dans la séance libre : une série de 20 répétitions par exercice de force, avec le conseil de prendre plus lourd si les 20 passent. Pas de hausse automatique de charge (règle de l'app). Pas mis par défaut en remise en route : ça aurait changé les doses du parcours validées.
- Démos (hommes, vérifiées à l'œil, Gemini indisponible en 503) : 8 extraits GBG (4 de l'échauffement pieds nus, 4 du haut du corps). Les autres nouveaux : icône + consignes.
- Suite complète : 209 OK, 9 ignorés, 1 KO (`poids-tir.spec.cjs:55`, déjà KO avant).
- Tests : nouveau `tests/renfo-gbg.spec.cjs` (5) ; catalogue 444 dans `basket-removal` ; `basket-return` accepte l’arrêt-relance sur un pied pour un arrière. « Après match · isométriques » garde 3 étirements tenus (règle des retours au calme).

## 2026-11-01 — Lot 26 : hanches, pieds et genou droit qui part vers l'extérieur

**Fait**
- Branche `feature/hanches-pieds`, cache `v77-hanches-pieds`. Sources : vidéo hanches (cleopatra.niaa), kiné MyObjectiv (« Pied plat ? »), GBG Hoops (fente avec élastique au genou, mollet sur coussin).
- 14 exercices (catalogue 403 → 417) : squat profond avec transfert, cercles de hanche à quatre pattes, demi-grand écart, pigeon sur banc, figure 4 debout, accroupi-genoux-debout, saut des genoux, pont du pied, soulevé une jambe en pont du pied, soulevé une jambe kettlebell, fente élastique qui tire le genou dehors, abduction couché jambe tendue, mollet une jambe sur coussin, équilibre pied penché.
- Améliorés (même id) : `airplane` devient l'avion de hanche en rotation (5 à 8 rép.), `single-calf` (gros orteil et 2e orteil), `hip-abduction` (pointe jamais vers l'extérieur), `hip-circles` (pied au-dessus d'un banc en option). La consigne « pointe neutre » prévue sur le gainage latéral et la coquille n'a pas été ajoutée : ces exercices n'ont pas de jambe qui s'écarte pointe libre.
- Quick rehab : protocoles `hips` (Explorer, Contrôler, Charger) et `foot-knee` (Réveiller, Renforcer, Rebondir), avec noms de niveaux propres (`levelNames`, `RW.levelName`). Deux tuiles en tête de Quick rehab, lancées au niveau atteint (20 min). Ajoutés aux choix « Où exactement ? », à la liste blanche du coach et à `REHAB-SOURCES.md`.
- Début de séance : réservoirs `hipPrep` et `footPrep`. Jambes = 1 hanche + 1 pied (à la place d'une mobilité et de l'activation générique) ; haut du corps = 1, en alternance. L'échauffement n'ajoute plus un mouvement déjà présent dans la séance. Activation : pont du pied, mollet sur coussin, cercles à quatre pattes, abduction couché.
- Programme général : question du bilan `kneeTrack` (« un genou part-il sur le côté ? »). Réponse côté + sens → 1 exercice d'alignement en tête (bloc kiné, +1 mouvement, 4 au plus), qui change chaque jour, avec « commence par la jambe droite, une série de plus ». Parcours, remise en route, séance du joueur et séance kiné. Quick rehab propose alors directement `foot-knee`. Hanches raides déclarées → décollés 90/90 et cercles avant l'étirement tenu.
- Démos (hommes uniquement, vérifiées à l'œil) : pont du pied et soulevé une jambe kettlebell = extraits de la vidéo du kiné (`media/videos/ig/`) ; cercles à quatre pattes et squat profond avec transfert = YouTube. Les 10 autres : icône + consignes (quota Gemini épuisé, 429).
- Hors sujet mais bloquant : un plan commencé un dimanche empilait corde + course le même jour (3 séances à l'accueil, l'écran défilait). Règle ajoutée dans `season-plan.js` : un seul cardio par jour. Test `cardio.spec.cjs` ajouté (vérifié en échec sur l'ancien code) ; `cardio-ui.spec.cjs` rendu indépendant du jour de la semaine.
- Tests : nouveau `tests/hanches-pieds.spec.cjs` (6) ; `accueil.spec.cjs` lit l'ordre de l'activation dans sa définition ; catalogue 417 dans `basket-removal`. Suite complète : 204 OK, 9 ignorés, 1 KO (`poids-tir.spec.cjs:55`, déjà KO avant). Captures 390 px vérifiées (Quick rehab, séance du parcours jour A avec genou droit).

**À savoir**
- La vidéo du kiné vise le pied plat (genou qui rentre). Pour son genou droit qui sort, la consigne est inversée : ne pas rouler sur le bord extérieur, renforcer en plus le bord du pied, l'intérieur des cuisses et le côté de la hanche. L'app ne pose pas de diagnostic.
- Il doit répondre à la nouvelle question dans son bilan (Moi → bilan physique) pour que l'alignement apparaisse dans son programme.

## 2026-10-31 — Lot 25 : l'accueil suit le calendrier (muscu au planning ≠ skills à l'accueil)

**Fait**
- Branche `fix/planning-accord` (non commitée), cache `v76-accord-planning`.
- Cause : la carte « Aujourd'hui » (`todayPlan` + `training-load.js`) et le calendrier (`season-plan.js`) décidaient chacun de leur côté. Le planning disait « Muscu complémentaire », l'accueil « Séance skills basket ».
- Maintenant, quand le calendrier prévoit aujourd'hui une séance principale (parcours, remise en route, muscu, skills) et que l'accueil est en mode séance (train/light), titre, durée et bouton suivent le calendrier (`calPrimary`, insight-components.jsx). Sécurité, match, douleur, repos : inchangés. Cardio, vivacité, tir : restent secondaires.
- Effet de bord assumé : à l'étape 1, le calendrier prévoit la « Remise en route » (sans saut, rien n'est validé dans le parcours) ; l'accueil lance donc cette séance et non plus celle du parcours.
- Tests : `accord-planning.spec.cjs` (2, vérifiés échouant sur l'ancien code) ; basket-return:213 mis à jour. Suite complète : tout passe sauf `poids-tir.spec.cjs:55` (déjà KO avant).

**Prochaine action**
- Attendre son « push ».

## 2026-10-31 — Lot 24 « programme du jour + toile » : l'accueil montre la séance du jour et la progression

**Fait**
- Branche `feature/programme-du-jour` (non commitée), cache `v75-programme-jour`.
- Le lien « Commencer le parcours Retour au jeu » est remplacé par le programme du jour : une ligne par séance prévue (nom + durée), lue dans `SeasonPlan.weekSchedule` (insight-components.jsx). Le lien cardio devient « Lancer le cardio ».
- Sous « Ma séance » : bloc toile « Ma progression » (`PTRadarBlock`, player-components.jsx) = mini toile + 7 qualités avec leur niveau (3 repères) et flèches de tendance ; sur petit écran, un résumé (« 2 points forts · 1 à travailler »). Un appui ouvre la carte joueur.
- Tuiles « Lire le jeu » et « Ma carte » retirées : il reste 4 tuiles sur une ligne (Activation, Warm-up, Étirements, Quick rehab). La tuile Quick rehab garde « Ta douleur : … » même sur petit écran.
- Tests : accueil.spec.cjs et interface.spec.cjs mis à jour. Suite complète : tout passe sauf `poids-tir.spec.cjs:55` (déjà KO avant). Vérifié sans défilement en 390 × 844 et 375 × 667 avec un jour à deux séances.

**Prochaine action**
- Attendre son « push » (commit, fusion dans `main`, push), puis `npx vercel --prod` lancé par lui (la v74 n'est pas encore en ligne : "Not authorized" côté outil).

## 2026-10-31 — Lot 23 « accueil compact » : tout tient dans l’écran, activation du bas du corps, variantes de corde

**Fait**
- Branche `feature/accueil-compact`, commit `c9d31a6`, fusionnée dans `main` (`8ca1582`) et poussée le 31/10, cache `v74-accueil`, nouveau `home.css` (chargé après `motion.css`, précaché dans `sw.js`).
- Accueil : la grande carte photo de la séance du jour est retirée. « Ma semaine » devient le bloc central (`.week-hub`) : les 7 jours en haut (un appui ouvre le calendrier), la séance du jour juste dessous en version courte (« Pourquoi ? » replié).
- Six tuiles (`PTHomeBlocks`, `rehab-components.jsx`) : Activation (lance directement), Warm-up, Étirements & récup, Quick rehab (ouvrent la route `routines/<warmup|recup|rehab>`), Lire le jeu, Ma carte (mini toile → route `card`). Les rangées horizontales Warm up / Étirements / Quick rehab ne sont plus sur l’accueil.
- `ptPlayerRows` (player-components) : calcul des 7 axes partagé entre la carte joueur et la mini toile.
- Protocole `activation` dans `RW.warmups` (14 min) : montée en température → 2 mobilités → pied/cheville → hanche → gainage latéral/adducteurs → équilibre une jambe → isométrie → petits rebonds. Majorité unilatérale, change chaque jour.
- Corde à sauter : déjà dans le matériel. Ajout de `rope-run`, `rope-lateral`, `rope-fb` (catalogue 400 → 403), dans les réservoirs d’échauffement `raise` et `feet` ; démo = positions de la corde classique (`Rope_Jumping`), pas de vidéo propre.
- Tests : `tests/accueil.spec.cjs` (4) ; mis à jour : interface, rehab-warmup, basket-removal. Suite complète : tout passe sauf `poids-tir.spec.cjs:55` (déjà KO avant).

**À savoir**
- Vérifié sans défilement en 390 × 844 et 375 × 667 (aperçu Chrome), pas sur iPhone. Les cartes qui apparaissent ponctuellement (bilan de la semaine, séance validée, douleur) peuvent encore pousser l’écran à défiler ces jours-là.

**Prochaine action**
- Mise en ligne : `npx vercel --prod` lancé par lui dans le sous-dossier `reeducation-app`, puis test sur iPhone.

## 2026-10-29 — Lot 22 « cardio régulier » : corde et course fractionnée au planning

**Fait**
- Branche `feature/cardio-regulier` (non commitée), cache `v73-cardio`. Nouveau `basket-cardio.js` : deux séances par semaine (corde à sauter, course fractionnée), placées par `season-plan.js`, lancées depuis le planning et depuis l'accueil.
- Niveau 1 à 4, qui monte après deux séances sans douleur (par sorte de séance) ; redescend d'un niveau après plus de 3 semaines sans séance.
- Sans impact (vélo par intervalles, sinon marche vive) : remise en route, douleur hanche/genou/cheville, corde absente du matériel, ou semaine sans jour compatible (club, match, jambes lourdes).
- Règles : jamais deux jours de suite à impacts (vivacité comprise), jamais avec des jambes lourdes le même jour, ni un jour de club, ni au lendemain d'un match.
- Le joueur garde la main : « Choisir le jour » (alerte puis placement forcé), « Laisser l'app choisir », réglage 0/1/2 séances dans « Ma semaine type ». `personal-engine.js` : `check.impactCleared` laisse le cardio décider des impacts (sinon la pause de plus de 10 jours bloquait corde et course).
- Tests : `tests/cardio.spec.cjs` (13) et `tests/cardio-ui.spec.cjs` (2) OK. Suite complète : 189 OK, 9 ignorés, 1 KO (`poids-tir.spec.cjs:55`, déjà KO avant le lot : vérifié avec l'ancien `season-plan.js`).

**À savoir**
- Dans une semaine pleine (3 muscu + vivacité + club + match), le cardio passe en version sans impact : c'est voulu, signalé « sans impact » dans le planning.
- Pas testé sur iPhone. Pas de démo vidéo pour corde/course (l'aperçu montre déjà une vidéo de corde du catalogue).

**Prochaine action**
- Attendre son « push » : commit, fusion dans `main`, push ; mise en ligne par `npx vercel --prod` lancé par lui dans le sous-dossier `reeducation-app`.

## 2026-10-23 — Lot 20 « design + motion » : mouvement ajouté, refonte visuelle jugée trop timide

**Fait**
- Branche `feature/design-motion` (3 commits, dernier `1949fb9`), cache `v69-design-motion` (`index.html` + `sw.js`, `motion.css` ajouté au précache).
- `motion.css` (chargé en dernier) : transitions d'écran View Transitions dans le sens de la navigation (`data-nav` sur `<html>`), pastille citron `.nav-pill` qui glisse dans `.bottom-nav` (variable `--tab`), pression scale .97/.985, barres et anneaux qui se remplissent, toast animé. Easing à rebond retiré (hook impeccable), remplacé par `--ease-glide`.
- `personal-app.jsx` : `ptTabs`, `ptTabOf()`, navigation par `document.startViewTransition` + `ReactDOM.flushSync`. `calendar-components.jsx` : date sous chaque jour de `PTWeekStrip`. `pathway-components.jsx` : `.dose-details` replie les séances sauf la conseillée. Règles ajoutées à `DESIGN.md` (section Mouvement).
- Vérifié en local (Chrome, 390 px) : la pastille glisse, la barre garde `transform:none`. Tests : 176 OK, 3 ignorés, 1 KO, `poids-tir.spec.cjs:55` (date figée 2026-10-12, `season-plan.js` non touché ; ce test échouait déjà avant le lot). Pas testé sur iPhone.
- Skill `design-scout` corrigé : seuil bloquant de 6 références vues en clair, ligne « App mobile — écrans du produit » → Refero iOS (`refero.design/apps/search?query=...`, vérifié net et gratuit), captures retenues gardées dans `bibliotheque/captures/`, ancien brief Rehaab marqué « insuffisant ».

**Impasses**
- Mobbin MCP : « paid plan required ». screensdesign : écrans internes floutés (« Unlock Pro »). Le repérage n'a donc reposé que sur une seule référence (Ladder, floutée).

**Bloqué**
- L'utilisateur trouve que c'est « la même app qu'avant » : le visuel statique n'a presque pas bougé. Il attend une vraie refonte visuelle fondée sur des références réelles.

**Prochaine action**
- Relancer `/design-scout` sur Rehaab (accueil, lecteur de séance, profil, progression) via Refero iOS, montrer au moins 6 captures à l'utilisateur et faire valider la direction avant de coder. Ne fusionner `feature/design-motion` dans `main` que s'il dit « push ».

- Choix de Yunus (31/10) : quand le parcours est la séance du jour, l'accueil lance celle du parcours, pas la « Remise en route » du calendrier.

## Lot 30 — Planche d'équilibre (02/11/2026)
- Matériel : « Planche d'équilibre » (planche ronde qui bascule), avec son icône.
- 6 exercices : équilibre deux pieds, bascules contrôlées, squat, équilibre une jambe, une jambe avec ballon, montée stabilisée.
- Quick rehab : la planche passe en premier si on l'a (entorse de cheville niveaux 1-2, genou dans l'axe niveau 1, genou qui rentre niveau 2) ; sans planche, rien ne change.
- Échauffement des pieds : 2 exercices de planche ajoutés à la rotation.
- Pas encore de vidéo de démo pour ces 6 exercices (icône + consignes).

## 2026-11-20 — Lot 45 « Mes thèmes » + planning en vue semaine (v102)

**Fait**
- Nouvel écran « Mes thèmes » (depuis Plan) : muscu, skills, tir, vivacité, cardio, circuit — allumé, éteint, ou en pause 1/2/4 semaines (retour automatique à la date prévue). Les réglages de volume (séances physiques, skills, cardio, jour du circuit) y sont regroupés.
- Le planning se refait sans le thème éteint à partir de la semaine suivante (la semaine en cours ne bouge pas). Jour libéré = repos + une seule suggestion, acceptée ou écartée.
- Tir éteint : plus de séance de tir, ni d'exercices de tir dans les skills et les blocs après la muscu ; l'onglet Extra le garde à la carte.
- Écran Planning : grille des 7 jours avec une couleur + une icône par thème, légende, puis détail jour par jour. Bandeau « Hors de ton planning » quand un thème est éteint ; rappel sur l'accueil ; le coach IA ne propose rien d'un thème éteint.
- Tests : `tests/themes.spec.cjs` (5) OK ; suite complète 260 OK, 3 KO déjà présents avant le lot (`poids-tir.spec.cjs:55`, `accueil.spec.cjs:50` qui déborde de 31 px selon la date — même résultat sur l'ancienne version, `skills-cooper.spec.cjs:12` qui passe quand on le relance seul).
- Choix de l'utilisateur : repos + suggestion, tir éteint partout sauf Extra, éteindre ou pause, vue semaine + détail.

**À savoir**
- Pas testé sur iPhone.

**Prochaine action**
- Fusionné dans `main`, pas encore envoyé en ligne : attendre son « push ».

## 2026-12-07 — Lot 46 « Une semaine qu'on peut tenir » (v103)

Demande : app plus claire, centrée sur ses objectifs (plan : `~/.claude/plans/pasted-content-id-4c41-…md`, lots 46 → 48). Constat : le planning promettait 4 séances mais en affichait 8, et le bilan disait « 0 sur 8 ».

**Fait**
- Planning : une seule séance par jour. Il ne place plus que la force (parcours), le cardio et le soin. Skills, tir, vivacité et circuit se font à la carte dans Extra.
- Jours de club : une force légère possible (jamais jambes lourdes, jamais de cardio), et un « Échauffement avant le club » (warm-up « Avant entraînement ») affiché, jamais compté comme manqué.
- Sa semaine (club mar-mer-jeu, dimanche repos, 4 séances) : lun force jambes, mer force haut du corps + club, ven force, sam cardio. Le bilan compte sur 4.
- « Mes thèmes » devient « Ma semaine » : jours de club, jour de match, jours de repos, séances de force, cardio (club compris), terrain. Les jours de club écrivent `basketProfile` et le dossier.
- Anciens types de journée « Skills », « Shooting », « Muscu + skills » : lus comme « Auto » (ou « Muscu »).
- Accueil : un jour sans rien de prévu affiche « Repos » (avant : le dimanche proposait une séance de force calculée à part).
- Tests : `tests/semaine-claire.spec.cjs` (6). Suite complète : 253 OK ; 15 tests mis de côté (`test.skip`, commentés « Lot 46 ») car ils vérifiaient skills, tir, vivacité ou circuit au planning, dont `poids-tir.spec.cjs:55` qui échouait déjà avant.

**À savoir**
- Son téléphone a le club mar + jeu : il doit cocher mercredi dans Moi › Ma semaine (ou Plan › Changer un jour › Ma semaine).
- Pas testé sur iPhone.

## 2026-12-07 — Lot 47 « Écrans allégés » (v104)

**Fait**
- Accueil : la séance du jour, la semaine, une ligne « Ma progression · x/4 cette semaine », puis le bilan de la semaine dernière en carte courte (détail à la demande, « C'est noté » pour le ranger). Tient sur un écran à 390 × 844 (avant : environ 3 écrans).
- Les 5 tuiles (Activation, Abdos, Warm-up, Étirements, Quick rehab) passent dans Extra › « Récup & soins ». Extra a aussi « Mes skills · mon niveau » et « Compteur de tir ». Ces écrans reviennent vers Extra.
- Plan : plus de lancement des séances A/B/C hors planning (« Le contenu des séances de l'étape » devient « Les règles de l'étape »). Outils réduits à « Mesurer ma détente et mes tests » et « Tous les exercices » (+ Muscu si un programme existe).
- Aperçu de séance : la question « Comment tu te sens ? » reste en haut ; un exercice = une ligne (nom, dose, rôle), réglages au toucher ; échauffement et retour au calme repliés sur une ligne. Hauteur ≈ 1 960 px au lieu de ≈ 5 970 px.
- Titres sans doublon : « Force · Force jambes & rebond » devient « Force jambes & rebond ».
- Moi : 4 entrées (Dossier joueur, Ma semaine, Mon matériel, Mes douleurs) ; tout le reste dans un bloc replié « Réglages ». Les écrans « Poste & profil » et « Mon jeu » restent joignables (dossier, liens directs).
- Retiré : le bouton « Garder cette séance à refaire » (il n'était relié à rien).
- Tests : `tests/ecrans-legers.spec.cjs` (2) ; 12 fichiers adaptés aux nouveaux emplacements. Suite complète : 255 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone.

## 2026-12-07 — Lot 48 « Ma progression » (v105)

**Fait**
- Nouvel écran « Ma progression » (route `progress`, la route `card` y mène aussi) : semaines tenues (x/N sur les 8 dernières semaines), mes dernières séances (une ligne chacune, ouvre le détail ; « Retour » revient au suivi), carte joueur, tests (mesurer, critères d'étape), tir, poids (dernière pesée).
- Accès : ligne « Ma progression » de l'accueil et en haut de Moi (la carte joueur n'est plus en tête de Moi).
- Écran poids : la carte « Repères d'alimentation » est retirée (nutrition sortie de l'app au lot 41) ; « Retour » mène à Ma progression.
- Correctif : un cardio fait d'une autre sorte que celle prévue (ex. corde au lieu de navettes) compte comme fait, après les correspondances exactes.
- Tests : `tests/progression.spec.cjs` (1). Suite complète : 256 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone.
- Lots 46 → 48 fusionnés dans `main`, **pas envoyés en ligne** : attendre son « push ».

## 2026-12-07 — Lot 49 « Profil vitesse » + hanche-genou du matin (v106)

**Fait**
- Profil « sauteur d'élan » d'après Louis Bourlier (44 vidéos, NotebookLM + Gemini) : poussées contre barre bloquée longues (8 à 10 s) et courtes (1 à 2 s, à fond), sauts à une jambe avec élan, pogos en fente, bulgare lente lourde. La force pure reste (squat, bulgare, soulevé).
- Parcours, étapes 2 à 5 : ces exercices remplacent une partie des sauts et mollets classiques ; bloc « élan » en début de séance B (6 à 10 sauts). Plafond rappelé : 30 à 40 sauts par séance.
- Échauffement « Avant entraînement » = celui de Bourlier (13 à 15 min, ordre fixe : mobilité, muscles, tendons, cardio, nerveux). Version courte en tête des séances de jambes.
- Raideur moyen fessier → côté du genou droit au réveil : protocole « Fessier → côté du genou » (3 niveaux, dans Mes douleurs, proposé en premier pour genou et hanche) et routine Extra « Hanche & genou · matin » (6 exercices, un tour, ~12 min). Pistolet et rouleau jamais sur le côté du genou ; quand consulter est écrit.
- Extra : « Détente · profil vitesse » (terrain) et « Hanche & genou · matin » (maison).
- 33 démos vidéo (30 Bourlier, 3 kinés), vérifiées image par image (hommes uniquement).
- Réglage : repos 90 s sur les poussées longues, 2 min sur la bulgare lente, pour que le Copenhague reste dans la séance A de l'étape 3.
- Tests : `tests/profil-vitesse.spec.cjs` (4) ; 3 tests adaptés (catalogue 525, échauffement Bourlier fixe). Suite complète : 260 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone.
- Fusionné dans `main`, **pas envoyé en ligne** : attendre son « push ».

## 2026-12-07 — Lot 50 « Dribble et tir seulement dans Extra » (v107)

**Fait**
- Il voyait encore du dribble et du tir dans les séances du planning : un « bloc skills » était collé à la fin des séances du parcours (et de l'ancien programme muscu) les jours sans club. Le lot 46 avait retiré les séances skills du planning, pas ce bloc.
- Le bloc n'est plus ajouté nulle part. Dribble et tir restent dans Extra.
- Une séance déjà préparée mais pas commencée perd son ancien bloc au chargement de l'app.
- Tests : `tests/profil-vitesse.spec.cjs` (+1, vérifié : il échoue si le bloc revient) ; `skills.spec.cjs` adapté. Suite complète : 261 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone.

## 2026-12-21 — Lot 51 « Le club compte vraiment » (v108)

Demande : un vrai coach personnel, qui allège quand le club a été dur et explique ses choix (plan : `~/.claude/plans/aa9d8c13-…-drafts/plan-for-review.md`, lots 51 → 55).

**Fait**
- Accueil, le lendemain d'un club ou d'un match : « Le club d'hier ? Léger / Normal / Intense », en un geste. Sans réponse, rien ne change.
- Intense → la séance du jour est allégée (30 % de séries en moins, repos un peu plus long, sans sauts ni sprints), quel que soit l'écran qui la lance (accueil, Plan, planning). Le soin et les exercices épinglés ne bougent pas. L'aperçu dit pourquoi et ce qui a été retiré.
- 3 jours de club d'affilée (mar-mer-jeu) : le cardio du lendemain passe sans impact (vélo ou marche vive), au planning comme à l'accueil, avec la raison.
- Une phrase « pourquoi » toujours visible sous la séance du jour (club ce soir, club demain, club intense hier, 3 jours d'affilée…). Le détail reste dans « Pourquoi ? ».
- Bilan « Quelque chose ne va pas » : nouvelle question « Le club d'hier » (avant : toujours compté « moyen ») ; pas de double réduction si la séance est déjà allégée.
- Sauvegarde : nouveau journal `clubLog` (date + ressenti), nettoyé à l'import, vide pour les anciennes sauvegardes.
- Tests : `tests/club-charge.spec.cjs` (6). Suite complète : 267 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone. Fusionné dans `main`, **pas envoyé en ligne** : attendre son « push ».

## 2026-12-21 — Lot 52 « Accueil = tableau de bord du jour » (v109)

**Fait**
- Ordre de l'accueil : la séance du jour, le bouton, une phrase « pourquoi » personnalisée, puis la semaine compacte (avant : la semaine d'abord).
- Semaine compacte : les jours de club portent « club » (ou « match ») ; l'échauffement avant le club n'ajoute plus de point.
- « Pourquoi ? » : la raison du jour, puis « Pris en compte » (jours de club et ressenti d'hier, étape, douleurs, forme demandée avant la séance).
- « Un imprévu aujourd'hui ? » devient « Fatigué, douleur ou imprévu ? » (le coach adapte : récup, version courte, soin, report).
- Bilan de la semaine passée : « x séances sur 4 » + « Rien à rattraper » / « Les séances manquées ne se rattrapent pas ».
- Dimanche (ou semaine finie) : la prochaine séance annoncée est celle de la semaine suivante (avant : « Plus rien de prévu »), avec une phrase sur le repos.
- Carte « Reprendre la séance » : titre sans doublon (« Force jambes & rebond »).
- Imprévu « version courte » ou « sans matériel » : garde l'allègement du club.
- Tests : `tests/accueil-coach.spec.cjs` (4), profil de test partagé `tests/fixtures/yunus.cjs` ; `equilibre.spec.cjs` suit le nouveau libellé. Suite complète : 271 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone. Fusionné dans `main`, **pas envoyé en ligne**.

## 2026-12-21 — Lot 53 « Extra rangé par objectif » (v110)

**Fait**
- Extra : 7 objectifs en tuiles. Basket : Tir, Dribble, Finition, Défense & appuis. Physique : Force (bas du corps, haut du corps, explosivité, détente, isométrie, circuit), Gainage, Mobilité & récup (Hanche & genou, mobilité douce). Les séances intenses sont marquées « · intense ».
- Alerte de charge (elle ne bloque rien) : séance de jambes déjà prévue ou faite aujourd'hui, club ce soir ou demain, club intense hier → « Grosse charge aujourd'hui : … Préfère le tir, le haut du corps ou la mobilité, ou reste à 10-15 min. »
- Matériel du jour : on décoche ce qu'on n'a pas sous la main, la séance se refait sans.
- « Hanche & genou · matin » remonte en tête quand le genou ou la hanche te concernent (gêne en cours ou ces 60 derniers jours, genoux cochés dans le profil basket).
- Tests : `tests/extra-objectifs.spec.cjs` (5). Suite complète : 276 OK, 0 KO (une première passe avait 3 échecs de lenteur, réussis seuls puis dans la passe suivante).

**À savoir**
- Pas testé sur iPhone. Fusionné dans `main`, **pas envoyé en ligne**.

## 2026-12-21 — Lot 54 « Ma progression utile » (v111)

**Fait**
- Chaque bloc dit d'où vient le chiffre : « Mesuré » (charges, tests, tir, poids), « Noté par toi » (ressenti), « Compté par l'app » (régularité), « Estimation » (carte joueur, avec une phrase qui l'explique).
- Régularité : « x/y séances prévues faites sur les 4 dernières semaines » + les barres par semaine.
- Mes charges : premier → dernier passage des mouvements lourds suivis (séries validées sans douleur), ex. « 40 kg × 8 → 50 kg × 8 ».
- Mes tests : dernière mesure de chaque test d'étape, avec le nombre de mesures et la date de la première.
- Mon ressenti : effort moyen des 4 dernières séances (et des 4 d'avant), barres d'effort séance par séance, bilans « quelque chose ne va pas », douleurs après séance (avec le conseil de consulter si ça revient).
- Ce que le coach a adapté : séances allégées (club intense), décisions du bilan avant séance, club intense noté, semaines allégées acceptées.
- Dernières séances : « interrompue » et « allégée » affichés.
- Tests : `tests/progression-coach.spec.cjs` (2). Suite complète : 278 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone. Fusionné dans `main`, **pas envoyé en ligne**.

## 2026-12-21 — Lot 55 « Plan, tests et consignes de santé » (v112)

**Fait**
- « Mes douleurs » : nouveau bloc « Consignes de mon kiné ou médecin » (pas de sauts/sprints/course, pas de charge lourde sur les jambes, jusqu'à une date, la consigne avec ses mots). Rien n'est déduit ni diagnostiqué : on recopie ce que le professionnel a dit.
- La consigne passe avant tout : ce qu'elle interdit sort de toutes les séances (parcours, cardio, échauffements, Extra), même épinglé ; le soin de la zone reste. Si plus rien ne reste : message clair (soin ou mobilité douce). Accueil et Plan affichent la consigne ; pas de passage d'étape tant qu'elle court (critère « Consigne de ton professionnel de santé levée »). Elle s'arrête seule à la date donnée.
- Plan : bloc « Ajustements cette semaine » (club intense, 3 jours de club d'affilée, consigne médicale, séance placée malgré une règle, séance sans jour).
- Séance arrêtée avant la moitié des séries : gardée dans l'historique et dans la rotation (pas de rattrapage), mais pas comptée pour le passage d'étape (« 1 séance arrêtée avant la moitié, non comptée »). Les anciennes séances (sans ce chiffre) comptent comme avant.
- Tests de saut et de sprint : « Pour une mesure comparable » (échauffé 10 min, mêmes surface, chaussures et heure, 2-3 essais, arrêt si douleur) ; alerte du jour (club ce soir, club intense hier, 3 jours de club, douleur, consigne médicale) avec des tests sans impact à la place (pont fessier, mollets, planche latérale, genou au mur). Même bloc dans le bilan athlétique.
- Tests : `tests/plan-sante.spec.cjs` (7). Suite complète : 285 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone. Fusionné dans `main`, **pas envoyé en ligne**.

## 2026-12-21 — Lot 56 « Séance en direct » (v113)

**Fait**
- Pendant la séance (bouton « Arrêter ») : « Remplacer <exercice> » propose 3 mouvements du même rôle, compatibles avec le matériel, les douleurs et la consigne du professionnel de santé. Les séries déjà faites restent ; le nouvel exercice prend les séries restantes. La raison est gardée dans la séance.
- Vidéo absente : « Pas de vidéo pour ce mouvement : suis les consignes » + les 3 premières consignes ; « Vidéo indisponible (connexion ?) » + « Réessayer la vidéo » quand le fichier ne charge pas. Jamais une autre variante à la place.
- Correctif pendant le lot : le nouvel état « Remplacer » était déclaré après le retour anticipé de l'écran « Prêt ? » → plantage au « Je suis prêt » (erreur React 310). Déplacé en tête ; test de non-régression ajouté.
- Bureau (1440 px) : accueil, Extra, progression sans débordement ni erreur.
- Tests : `tests/seance-remplacer.spec.cjs` (4). Suite complète : 289 OK, 0 KO.

**À savoir**
- Pas testé sur iPhone. Lots 51 → 56 fusionnés dans `main`, **pas envoyés en ligne** : attendre son « push ».

## 2026-12-22 — Lot 57 « Entraînement de club annulé » (v114)

**Demande** : dans les imprévus, pouvoir annuler le club, un seul jour ou sur une période (2 semaines sans club en ce moment), et que le programme s'adapte.

**Fait**
- Un imprévu → « Entraînement de club annulé » : un seul jour (les prochains sont listés) ou une période (1 à 4 semaines, ou dates au choix). Le nombre d'entraînements annulés et la date de retour s'affichent avant de valider. Aussi accessible depuis « Ma semaine » et depuis l'accueil un jour de repos.
- Programme : les jours de club se libèrent. Semaine avec au moins 2 entraînements annulés et un seul cardio prévu : un cardio de plus (navettes, sinon corde ou course). Un seul entraînement annulé : rien en plus. Retour à la normale tout seul à la fin.
- Accueil : rappel avec la date de retour et « Le club reprend ». Les annulations déjà passées restent dans l'historique.
- Annulation en milieu de semaine : les séances passées gardent leur jour, et rien ne se place sur un jour déjà passé.
- Données : `calendar.clubOff` [{from,to}], lu par `SeasonPlan.clubOf` et `TrainingLoad.club`. Les jours de club réglés et les matchs ne sont pas touchés ; un entraînement ajouté à la main ensuite l'emporte.
- Tests : `tests/club-annule.spec.cjs` (7). Suite complète : 295 OK, 15 ignorés, 1 KO (`insights:48`, KO à l'identique sur la v113 : dépend du jour).

**À savoir**
- Pas testé sur iPhone. Fusionné dans `main`, **pas envoyé en ligne**.

## 2026-12-24 — Lots 58 à 62 « Tenir sur la durée » (v115)

**Demande** : un rythme tenable 6 mois à 1 an ; couper les exercices en extérieur avec de vraies alternatives en appartement ; repérer les jours manqués et garder la routine ; un écran de séance sur une seule page ; intégrer le protocole hanche d'une vidéo de kiné ; retirer « Récup & soins » d'Extra.

**Fait**
- Lot 58, écran de séance : vidéo, chiffre géant (répétitions ou chrono) et bouton « Fait » visibles sans défiler (mesuré à 390×844, 375×667, 320×568). Consignes et liste dans une feuille. Au repos : vidéo et objectif de l'exercice suivant. Bloc « Récup & soins » retiré d'Extra (« Hanche & genou » et « Mobilité & récup » restent).
- Lot 59, jour manqué : le lendemain, l'accueil propose de la faire, de la replacer ou de la garder en réserve. « Pas envie ? » : version 10 min (12 max), qui coche la semaine mais ne compte pas pour l'étape. Après 2 séances manquées, elle passe en bouton principal. Données : `calendar.kept/dropped/reserveHidden`, `mini`.
- Lot 60, sans extérieur : réglage général dans « Ma semaine » ou pour un seul jour. 9 fiches cardio à la maison dans 2 m × 2 m. Données : `calendar.outside/placeDays/homeQuiet`. Corrigé au passage : « Hop step » de 1100 s à l'étape 4.
- Lot 61, rythme durable : séances selon le club réel et le niveau, rotation A-B-C, avis chiffré, feuille de route sur 12 mois. Rien ne change sans son accord ; effet le lundi suivant. Données : `calendar.rhythm/rhythmNo`. Sources dans COACH-SOURCES.md.
- Lot 62, protocole hanche (Extra) : intégré aux séances de force (échauffement de 8 min au plus, paires à la place du travail secondaire), routine de 7-8 min facultative les autres jours. Squat de contrôle chaque semaine, version allégée si la douleur monte, bilan à 6 semaines. 17 fiches `hp-*`. Données : `hipProtocol`. Sources dans REHAB-SOURCES.md.
- Tests : `seance-plein-ecran`, `rattrapage`, `interieur`, `rythme`, `protocole-hanche`, `lots-reunis` (les quatre réglages ensemble). `PORT` réglable dans `playwright.config.cjs`. Suite complète : 353 OK, 15 ignorés, 0 KO.

**À savoir**
- Pas testé sur iPhone, ni avec ses vraies données. Le protocole hanche s'active à la main : Extra → Protocole hanche.
- Doses absentes de la vidéo (séance 3, routines 2 et 3, cycle 2) : repères de l'app, pas ceux du kiné.
- Mis en ligne le 24/12 à sa demande.

## 2026-12-24 — Lot 63 « Charges au doigt, vidéo en grand » (v116)

**Demande** (essai de la v115 et export du jour) : vidéo plus grande pendant la séance ; choisir sa charge pendant la séance, avec « pareil » ou « plus » proposé, sans texte ; bouton pour voir toute la séance ; supprimer le sommeil ; corriger les erreurs relevées dans l'export.

**Fait**
- Vidéo : elle occupe environ la moitié de l'écran ou plus (mesuré à 390×844, 390×664, 375×667, 320×568). Les gestes debout ou assis sont agrandis de 40 % (bords gauche et droit rognés) ; au sol ou en déplacement, l'image reste entière. En-tête posé sur la vidéo, commandes sur la ligne de « Fait ».
- Charges : bande de paliers sous les répétitions, aussi pendant le repos. « = » : la dernière fois ; « ↑ » : un palier de plus. Proposition déjà sélectionnée ; première fois ou douleur : « Choisis ta charge » attend un appui. Un choix vaut pour toutes les séries restantes. « Sans » = sans charge (`weight:'0'`).
- Règle de hausse (`PT.loadAdvice`) : 2 séances de suite réussies à la même charge (3 si le palier dépasse 10 % et 2,5 kg), sans douleur, effort 8/10 au plus. Jamais un jour de fatigue, de reprise ou de gêne. Plus de 3 semaines sans l'exercice : environ 10 % de moins. La marge (répétitions en réserve) n'est plus obligatoire. Une charge notée une fois compte pour les séries suivantes, historique compris.
- « Ma séance » : liste complète (échauffement, exercices, charges, retour au calme), toucher un exercice y va ; aussi sur l'écran « Prêt ? ».
- Gêne après une séance : 48 h avec un tiers de séries en moins, sans saut ni travail de jambes en plus. L'accueil affiche « Version légère » au lieu de « Récupération active ».
- « Pic de charge » seulement à partir de 3 séances en 7 jours. « Bloc kiné (n) » compte les mouvements présents. « Semaine 4 allégée » n'apparaît plus en semaine 1.
- Sommeil : questions retirées (coach, programme, dossier, nutrition), anciennes réponses effacées à l'ouverture, consigne au coach de ne plus en parler.
- Tests : `tests/charges.spec.cjs`, dont la reprise d'une séance commencée avec l'ancienne version.

**À savoir**
- Pas testé sur iPhone. Le cadrage automatique sur la personne a été essayé puis abandonné à sa demande.

## 2026-12-24 — Lot 64 « La force d'abord, le lieu à ton choix » (v117)

**Demande** (essai de la v116, export de 19:22) : protocole hanche invisible ; presque que du cardio ; la séance d'hier pas proposée ; dehors ou à la maison : à lui de choisir, à chaque fois.

**Causes** (rejouées avec son export)
- Une séance de vélo préparée mais pas commencée cachait tout l'accueil : séance manquée et hanche comprises.
- Protocole jamais activé, et rien ne le disait hors d'Extra. Une fois activé, les séances C n'avaient plus aucun exercice de hanche : ils sortaient en premier quand la séance débordait.
- Club en pause : l'app comptait 3 cardios à la place des 3 entraînements, et en posait sur les jours « Muscu ».
- La force de mercredi, écartée jeudi par un cardio, n'était reproposée que le lendemain.

**Fait**
- Accueil : une séance prête ne cache plus la force manquée ni la hanche. Préparée un autre jour et jamais commencée : oubliée.
- Hanche : carte « pas encore lancé » sur l'accueil si une douleur de hanche est connue (« Pas maintenant » : 7 jours). Au moins un exercice de hanche par séance de force : le créneau « point faible » cède sa place. Étiquette « protocole hanche » et échauffement nommé dans l'aperçu.
- Cardio : un club annulé n'en ajoute plus (remplace la règle du lot 57). Rythme « Installer » sans club : 3 forces + 1 cardio (avant 2 + 2). Un jour « Muscu » ne reçoit un cardio que s'il n'y a aucun autre jour.
- Séance manquée : la force passe avant ; une autre force trop proche (48 h) glisse, un cardio cède son jour (`placeReserve`, `missed`, `laterDay`).
- Lieu : « Tu la fais où ? » (terrain ou dehors / à la maison) avant toute séance qui a des exercices dehors, quel que soit l'écran. Dehors : rien ne change. Maison : séance adaptée. Réponse gardée pour la journée (`placeDays`). Réglage général : « Me demander » ou « Non, tout à la maison ».
- Gêne notée par erreur (son cas, séance du 22/12) : « Je n'ai pas de gêne » sur l'accueil et dans l'aperçu ; la séance allégée est refaite normale. Avant : seulement au fond de l'historique.
- Tests : `tests/force-dabord.spec.cjs`.

**À savoir**
- Pas testé sur iPhone.
- Mis en ligne le 24/12 à sa demande.
- 48 h après un lendemain « pire », le protocole se limite à l'échauffement (règle du lot 62, inchangée).

## 2026-12-25 — Lot 65 « Protocole hanche tous les jours » (v118)

**Demande** : le protocole doit aussi être là les jours de cardio et de club (« un protocole que je dois faire tous les jours ») ; dans les imprévus, pouvoir ne faire que lui, sans perdre le programme.

**Fait**
- Cardio : la routine hanche du jour remplace les étirements de fin (environ 3 min de plus). Durée comptée dans l'aperçu.
- Club : elle ouvre l'échauffement, à la place de ses deux mouvements de hanche (environ 4 min de plus, 16 min affichées au planning).
- Sans banc dans ces deux cas (pas de banc au terrain) : pigeon au sol.
- Jours sans séance : carte « Routine hanche · À faire aujourd'hui » (avant : « Si tu veux »). La carte compte les jours de la semaine. Un jour sauté n'est jamais « manqué ».
- Jamais deux fois le même jour : faite seule le matin, elle disparaît du cardio et de l'échauffement. Retour au calme passé : la carte la repropose. Tout se lit dans la séance enregistrée (`HP.hipIn`, `doneOn`, `weekDays`) ; seule donnée nouvelle : `hipSession` sur la séance « protocole complet ».
- Imprévu « Que le protocole hanche » (2e choix) : jour de force = échauffement du kiné + deux paires enchaînées (16 à 18 min) ou routine courte ; autres jours = routine. La séance prévue est reportée au lancement, et l'écran dit où elle va. Protocole pas lancé : l'écran le propose. Raccourci aussi sur la page du protocole.
- Sécurité : version allégée sans pincement, pause au-delà de 7/10, exercices sans charge si « pas de charge lourde sur les jambes ».
- Tests : `tests/hanche-quotidien.spec.cjs`. Rejoué avec l'export réel du 18/11 (celui du 24/12 n'est pas sur le disque).

**À savoir**
- Pas testé sur iPhone.
- Le protocole s'active toujours à la main (accueil, Extra ou imprévus).
- Les cardios en AMRAP / EMOM n'ont pas de retour au calme : la carte de l'accueil reste alors à faire.
- Mis en ligne le 25/12 à sa demande.

## 2026-12-29 — Lot 66 « Séances courtes, construites sur tes objectifs » (v119)

**Demande** (après l'audit du 29/12) : des séances plus courtes, et des objectifs qui décident vraiment des exercices.

**Fait**
- `session-focus.js` : les priorités classées, l'objectif principal et « ce que tu veux pouvoir faire » (dossier) donnent un ordre. Il choisit les séries du gros mouvement, les sauts ou départs du début, l'exercice d'accompagnement, la prévention et le souffle. Étapes 2 à 4. Sans priorités, ou avec une douleur à 3/10 ou plus : séance d'avant.
- 5 à 7 exercices, 47 min au plus. La durée compte le retour au calme et l'installation, mesurée sur les 3 dernières séances du parcours.
- Deux forces par semaine ou moins (club) : corps entier (squat, soulevé de terre, mixte), la plus ancienne d'abord. Trois ou plus : jambes, haut du corps, appuis.
- Squat, soulevé de terre, développé et tirage principaux gardés ; le reste change toutes les 8 séances. Un exercice d'abdos par séance, celui fait il y a le plus longtemps.
- Répétitions fixes (8, puis 6) : « Fait » note l'objectif exact, la charge peut monter.
- Une variante qui revient après 3 à 8 semaines garde sa charge si le même geste a été chargé deux fois entre-temps.
- Protocole hanche entier (sa demande) : échauffement complet et ses deux exercices de renforcement dans chaque séance de force. Mollets et arrière de cuisse sortent en premier si le temps manque. 6 à 8 exercices quand il est actif.
- Avant le club : 4 à 8 sauts le 1er et le 3e jour, 4 à 6 départs le 2e. Retirés avec une douleur, une gêne la veille ou un match proche.
- Objectifs modifiés dans le profil joueur : recopiés dans le dossier.
- Tests : `tests/seances-ciblees.spec.cjs`.

**À savoir**
- Pas testé sur iPhone. Mis en ligne le 29/12 à sa demande.
- Moins d'abdos dans la séance (2 ou 3 séries au lieu de 6). Le « Core workout » d'Extra reste là.
- Restent de l'audit : la règle des 10 jours, la séance « partielle » qui bloque les hausses, les tests d'étape dans les séances.

## 2026-12-29 — Lot 67 « Plus de variété, sauts par paliers, dehors » (v120)

**Demande** : adapter l'existant sans tout reprogrammer ; beaucoup d'exercices très peu utilisés ; côte, escaliers, sable ; priorité au renforcement et à la réathlétisation, les semaines sans club étant rares.

**Fait**
- Listes d'accompagnement élargies dans `session-focus.js`, avec des exercices déjà au catalogue (leg extension, gilet, landmine, kettlebell, épaules…). La rotation parcourt toute la liste (6 au plus) au lieu des 3 premiers.
- Sauts : 4 paliers (deux pieds, plus haut et plus loin, élan et une jambe, rebonds enchaînés). Jour A vers le haut, jour B vers l'avant et sur le côté. L'étape donne le départ et le plafond, 4 séances propres font monter, 3 semaines sans sauter font redescendre.
- Avant le club : élan vers le cercle le 1er jour, vers l'avant et sur le côté le 3e.
- Semaines sans club : le cardio alterne navettes et dehors (côte, escaliers, sable si coché). Rien d'ajouté les semaines de club.
- Tests : `tests/seances-ciblees.spec.cjs`.

## 2027-01-01 — Lot 68 « Semaine complète, charges selon l'effort » (v122, mis en ligne le 01/01)

**Demande** : hanche et genou vont mieux, programme plus exigeant ; moins de garde-fous ; isométrie, gainage, WOD une fois par semaine, décrassage un jour de club ; squat et développé couché à la barre sans rack (il a l'habitude), avec les exercices de remplacement si besoin.

**Mesuré avant** (export du 01/01, 12 semaines simulées, un garde-fou coupé à la fois)
- La prudence sur le poids, « je reprends » et « 3 clubs = pas de saut » ne changent presque rien.
- Les vrais freins : limite de 45 min, effort noté ignoré, barre fermée sans rack, « pic de charge » (remplaçait la séance prévue par du repos sur l'accueil, club non compté), « objectif de la semaine atteint ».
- 41 isométries possibles, 1 seule dans les listes : le lot 66 les avait retirées sans que ce soit dit.

**Fait**
- `season-plan.js` : `calendar.extra` {from, flush, iso, wod}. Décrassage le 1er jour de club (13 min), isométrie et gainage le 2e (17 min, routine hanche comprise), WOD le dernier jour libre (25 à 30 min). Les deux courtes (`small`) : bonus, jamais manquées ni comptées (`SP.counted`).
- `basket-core.js` `isoSession` : 3 positions tenues + 2 exercices du tronc, 2 tours, 4 crans (un toutes les 2 séances). Sans barre bloquée (pas de rack).
- `rehab-warmup.js` `flushPlan`, et échauffement avant le club réduit à l'essentiel (13 min ; 18 avec la routine hanche ; avant : 25 calculées pour 16 annoncées).
- Force (`session-focus.js`, `plus`) : une jambe toujours gardée, mollets pendant les repos du développé, tirage et fentes enchaînés (`pair`, séries alternées dans `PT.schedule`), sauts du lundi jamais retirés faute de temps.
- Charges : effort 6/10 ou moins = hausse après une seule réussite ; 5 ou moins à la barre, sur les jambes = deux paliers (12 % au plus). Une série sautée ailleurs dans la séance ne bloque plus. Premier passage à la barre calculé d'après les haltères.
- Barre sans rack : `profile.barbellSolo`. Les exercices contre une barre bloquée restent fermés.
- Garde-fous retirés dans le parcours : « pic de charge », « objectif atteint », et « 10 jours sans séance » quand il y a du club.
- Gardés : douleur de 3/10 ou plus, lendemain « pire » (48 h), effort de 8 ou plus la veille, 48 h entre deux séances de jambes, match, consigne du kiné, pas de saut après 3 clubs d'affilée.
- Accueil : carte « Ta nouvelle semaine est prête », un appui active tout (semaine, barre, force en premier, dunk décoché). Rien ne change avant.
- Séance : bouton « Remplacer » à un appui, haltères d'abord.

**Ce qui baisse** (12 semaines, son profil) : sauts dans les séances de force 88 → 58 répétitions (ceux d'avant le club ne changent pas), alignement du genou 4 → 0 série. Tout le reste monte ou ne bouge pas.

## 2027-01-01 — Lot 69 « Mon programme » (v122, mis en ligne le 01/01)

**Demande** : tout ce qui concerne le programme au même endroit, sans chercher.

**Fait**
- L'onglet Plan ouvre « Mon programme » : Ma semaine, Mon étape, Réglages. Remplace Plan, Mon planning, Ma semaine, Plan de saison (les anciennes adresses ouvrent le bon onglet). Moi : « Mon programme » mène aux réglages.
- Ma semaine : une liste de sept jours (la grille et sa légende la répétaient) ; un jour ouvert montre les exercices, séries et charges, calculés pour ce jour-là (`sessionPlan(..., {date})`).
- Réglages : séances en plus, barre ou haltères, objectifs, club, match, repos ; le reste est replié. Si un changement commence lundi, c'est la semaine de lundi qui est résumée.

**À savoir**
- Pas testé sur iPhone. Tests : `tests/semaine-complete.spec.cjs`.
- Reste de l'audit : les tests d'étape dans les séances, la détente mesurée chaque mois. Le nombre de séances demandé dans le dossier est toujours ignoré quand un rythme est actif.

## 2027-01-02 — Lot 70 « Déplacement » (v123, mis en ligne le 02/01)

**Demande** : dans les imprévus, une option « déplacement » avec la durée ; sans matériel sur place, l'entraînement prévu se raccourcit et se fait sans matériel ou à l'élastique (à demander).

**Mesuré avant** : la version « sans matériel » existante donne 3 exercices et 2 × 8 squats à vide (2 × 5 à l'étape 3). Trop léger : il fallait une vraie séance, pas seulement un bouton.

**Fait**
- `season-plan.js` : `calendar.trips` {from, to, minutes, gear, club}. Les séances gardent leur jour et leur nombre ; un entraînement de club manqué ne rajoute rien (`away`). Retour à la normale seul, ou « Je suis de retour ».
- `trip-session.js` (nouveau) : force en circuit de 2 ou 3 tours, une jambe à la fois, descentes lentes ; les deux exercices du protocole hanche gardés (un seul pour le haut du corps) ; les exercices tournent à chaque séance. Cardio, WOD, isométrie et décrassage : versions sur place, ramenées à la durée choisie.
- Écran : Un imprévu → Déplacement (aussi dans « Autre empêchement », un jour de repos et dans Mon programme). L'effet sur la semaine est montré avant de valider.
- Échauffement, récup, hanche seule, coach et Extra : seulement avec ce qui est dans la valise (`tripState`).
- Accueil : « Un imprévu » reste visible quand une séance est déjà préparée (il était caché). Une séance préparée avant le départ est refaite.

**À savoir**
- Une force en déplacement coche la semaine, sans compter pour changer d'étape (comme la version 10 min).
- Sans élastique long, aucun tirage : l'écran le dit.
- Un seul déplacement à la fois. Les matchs du calendrier ne sont pas touchés.
- « Pas de salle ni de matériel » (un seul jour) garde l'ancienne séance, trop légère : à reprendre si demandé.
- Tests : `tests/deplacement.spec.cjs` (8). Suite : 425 OK, 2 KO liés à la date, identiques sur la v122 (`insights:48`, `equilibre:122`). Pas testé sur iPhone.
