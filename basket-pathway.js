/* Rehaab: parcours « Retour au jeu » basket. Étapes validées par critères, pas par le calendrier. Pur, sans DOM, pas d'autorisation médicale. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BasketPathway = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Un créneau : [rôle, candidats par ordre de préférence, doses par semaine d'étape, doses en secondes si l'exercice est chronométré].
  // Les variantes de poste remplacent les candidats : guard = meneur/arrière, wing = ailier, big = ailier fort/pivot.
  const S = (role,ids,doses,secs,pos) => ({role,ids,doses,secs,pos});
  const steps = [
    {id:1,name:'Fondations',short:'Fondations',minWeeks:3,
      goal:'Redonner de la capacité aux tendons, aux chevilles et aux hanches avant de charger. Après une longue pause, les muscles reviennent vite, les tendons plus lentement : c’est là que se jouent les blessures de reprise.',
      rules:['Sprints et sauts à 70 %, jamais à fond : on réveille la vitesse sans la forcer.','Tempo lent (3 s à la descente) sur les mouvements de force.','Douleur tolérée pendant l’effort : 2/10 au maximum, revenue à la normale le lendemain.'],
      days:[
        {key:'A',name:'Jambes & tendons',slots:[
          S('tendon',['slant-iso-squat','spanish-squat','wall-sit'],['3x1','3x1','4x1','4x1'],[30,40,40,45]),
          S('force',['goblet','goblet-db','box-squat','squat'],['3x10','3x10','3x10-12','3x8-10']),
          S('force',['db-hip-thrust','hip-thrust','single-bridge','bridge'],['3x12','3x12','3x10','3x10']),
          S('tendon',['single-calf','calf'],['3x12','3x15','4x12','4x15']),
          S('gainage',['copenhagen','side-plank'],['3x1','3x1','3x1','3x1'],[20,25,30,30]),
          S('tendon',['tibialis'],['2x15','2x20','3x15','3x20'])]},
        {key:'B',name:'Haut du corps & gainage',slots:[
          S('force',['db-press','floor-press','pushup'],['3x10-12','3x10-12','3x8-10','3x8-10']),
          S('force',['chest-supported-row','db-row','band-row','inverted-row'],['3x10-12','3x10-12','3x8-10','3x8-10']),
          S('force',['kb-press','db-shoulder','band-ohp'],['3x10','3x10','3x8','3x8']),
          S('force',['pulldown','neutral-pullup','band-pulldown'],['3x8-10','3x8-10','3x8','3x8']),
          S('épaule',['facepull','band-pullapart'],['2x15','2x15','3x15','3x15']),
          S('gainage',['pallof','deadbug'],['3x10','3x10','3x12','3x12'])]},
        {key:'C',name:'Appuis & cardio',slots:[
          S('mobilité',['ankle-mob'],['2x1','2x1','2x1','2x1'],[40,40,40,40]),
          S('équilibre',['single-leg-stand','single-leg-eyes'],['3x1','3x1','3x1','3x1'],[30,30,40,40]),
          S('réception',['landing'],['2x5','3x5','3x6','3x6']),
          S('rebond',['pogo','calf'],['2x10','2x12','3x12','3x15']),
          S('hanche',['monster-walk','hip-abduction','clamshell'],['3x1','3x1','3x1','3x1'],[30,30,40,40]),
          S('cardio',['bike','march','walk'],['1x1','1x1','1x1','1x1'],[900,1080,1200,1200])]}
      ],
      tests:['calf','bridge','balance','sideplank','kneewall','pain']},
    {id:2,name:'Force',short:'Force',minWeeks:4,base:'Bloc 1 · Armure & Volume',
      goal:'Construire la force qui protège : c’est elle qui encaisse les réceptions et les freinages. Les sauts arrivent, en petites quantités et bien réceptionnés.',
      rules:['Garde 2 répétitions en réserve : jamais d’échec en solo.','Sauts : faible amplitude, réception silencieuse.','Semaine 4 allégée pour assimiler.'],
      days:[
        {key:'A',name:'Force jambes & rebond',slots:[
          S('force',['bb-squat','db-squat','goblet','squat'],['3x8','4x6-8','4x6','3x6']),
          S('force',['trapbar-deadlift','deadlift','kb-deadlift','rdl','single-rdl'],['3x8','4x8','4x6','3x6']),
          S('unilatéral',['db-bulgarian','bulgarian','split-squat'],['3x8','3x8','3x10','2x8'],null,{big:['db-step-up','step-up','split-squat']}),
          S('rebond',['pogo-split','pogo'],['3x6','3x8','4x8','2x8']),
          S('tendon',['calf-iso-oc-long','hatfield-ankle-iso','single-calf'],['3x1','3x1','3x1','2x1'],[8,8,10,8]),
          S('gainage',['copenhagen','side-plank'],['3x1','3x1','3x1','2x1'],[30,30,35,30])]},
        {key:'B',name:'Haut du corps & armure',slots:[
          S('force',['bb-press','db-press','floor-press','pushup'],['4x8','4x6-8','5x5-6','3x6']),
          S('force',['bb-row','db-row','chest-supported-row','band-row'],['4x8','4x6-8','5x6','3x8']),
          S('force',['db-shoulder','kb-press','band-ohp'],['3x8','3x8','4x6-8','3x8']),
          S('force',['pullup','chinup','pulldown','band-pulldown'],['3x6-8','3x6-8','4x5-6','3x6']),
          S('gainage',['carry','suitcase-carry'],['3x1','3x1','4x1','3x1'],[40,45,45,40]),
          S('épaule',['facepull','rear-delt-fly','band-pullapart'],['3x15','3x15','3x15','2x15'])]},
        {key:'C',name:'Déplacements & souffle',slots:[
          S('unilatéral',['db-lunge','reverse-lunge'],['3x8','3x10','4x10','2x8']),
          S('réception',['step-off-3d','box-jump-step','landing'],['3x5','3x5','4x5','2x5']),
          S('puissance',['kb-swing','mb-scoop','db-hip-thrust','hip-thrust'],['3x12','4x12','4x15','3x12']),
          S('latéral',['band-shuffle','monster-walk','lateral-lunge'],['3x1','3x1','4x1','2x1'],[30,40,45,30],{guard:['lateral-lunge','band-shuffle','monster-walk'],big:['monster-walk','band-shuffle','lateral-lunge']}),
          S('cheville',['lateral-hop','pogo'],['2x8','3x8','3x10','2x8']),
          S('cardio',['bike-interval','rower-interval','bike'],['1x1','1x1','1x1','1x1'],[600,720,840,600])]}
      ],
      tests:['calf25','bridge20','splitsquat','landingq','pain']},
    {id:3,name:'Puissance & élasticité',short:'Puissance',minWeeks:4,base:'Bloc 2 · Force & Explosivité',
      goal:'Retrouver la vitesse : transformer la force en détente, en premier pas et en freinage. C’est ici que tu récupères ce que la pause t’a pris en explosivité.',
      rules:['Qualité avant quantité : chaque saut est tenu à la réception.','Accélérations à 80-90 %, jamais fatigué.','Arrête un sprint dès que l’arrière de cuisse tire.'],
      days:[
        {key:'A',name:'Force & détente',slots:[
          S('force',['bb-squat','front-squat','db-squat','goblet'],['4x5','4x5','5x4','3x4']),
          S('isométrie',['split-iso-oc-long','iso-split'],['3x1','3x1','3x1','2x1'],[8,8,10,8]),
          S('force',['tempo-bulgarian','db-bulgarian','trapbar-deadlift','bb-rdl'],['3x5','4x5','4x4','3x4']),
          S('unilatéral',['sl-hop-vertical','single-hop-stick','lateral-bound-stick'],['3x3','3x4','3x5','2x3']),
          S('gainage',['copenhagen-long','copenhagen','side-plank-full'],['3x1','3x1','3x1','2x1'],[35,40,40,30])]},
        {key:'B',name:'Haut du corps · puissance',slots:[
          S('puissance',['push-press','kb-press','db-shoulder'],['4x5','4x5','5x4','3x5']),
          S('force',['bb-press','db-press','floor-press'],['4x5','4x5','5x4','3x5']),
          S('force',['pullup','chinup','pulldown','band-pulldown'],['4x5-6','4x5-6','5x5','3x5']),
          S('force',['bb-row','db-row','band-row'],['3x8','3x8','4x8','3x8']),
          S('gainage',['landmine-rotation','pallof','pallof-cable','halo'],['3x10','3x10','3x12','2x10'])]},
        {key:'C',name:'Accélération & freinage',slots:[
          S('vitesse',['wall-drill'],['3x1','3x1','3x1','2x1'],[20,20,20,20]),
          S('vitesse',['sled-push','accel-10','run-interval','bike-interval'],['1x4','1x5','1x6','1x4']),
          S('freinage',['stop-go-single-leg','decel-stick','lateral-bound-stick'],['3x4','3x5','4x5','2x4'],null,{guard:['stop-go-single-leg','decel-stick','crossover-start'],big:['box-jump-step','decel-stick']}),
          S('latéral',['lateral-bound-stick','lateral-hop'],['3x4','3x5','3x6','2x4'],null,{big:['split-jump','landing']}),
          S('puissance',['kb-swing','mb-scoop','db-hip-thrust'],['4x10','4x10','5x10','3x10']),
          S('tendon',['seated-calf-iso-ballistic','calf-iso-oc-long','single-calf'],['5x1','5x1','5x1','3x1'],[2,2,2,2])]}
      ],
      tests:['hop','hopquality','sprint10','pain']},
    {id:4,name:'Vitesse & changements de direction',short:'Vitesse',minWeeks:3,base:'Bloc 3 · Pré-saison',
      goal:'Vitesse maximale, changements de direction et efforts répétés : le basket est une suite de sprints courts. Tu prépares ton corps à ce que le terrain va lui demander.',
      rules:['Sprints en début de séance, frais.','Récupération complète entre les sprints : la vitesse ne se travaille pas fatigué.','Le conditionnement vient après la vitesse, jamais avant.'],
      days:[
        {key:'A',name:'Puissance jambes',slots:[
          S('puissance',['db-squat','bb-squat','goblet'],['4x4','4x4','5x3','3x3']),
          S('détente',['trapbar-jump','broad-jump','box-jump-step'],['4x4','4x4','5x4','3x3'],null,{big:['box-jump-step','split-jump']}),
          S('unilatéral',['db-single-rdl','single-rdl'],['3x8','3x8','3x6','2x6']),
          S('unilatéral',['sl-hop-vertical','single-hop-stick','lateral-bound-stick'],['3x4','3x5','3x5','2x4']),
          S('isométrie',['split-iso-ballistic','calf-iso-oc-long','iso-split'],['4x1','4x1','4x1','3x1'],[2,2,2,2]),
          S('gainage',['copenhagen-long','copenhagen','side-plank'],['3x1','3x1','3x1','2x1'],[35,40,40,30])]},
        {key:'B',name:'Haut du corps & gainage',slots:[
          S('force',['sa-db-press','db-press','incline','bb-press'],['4x6','4x6','4x5','3x6']),
          S('force',['plank-db-row','db-row','bb-row','band-row'],['4x8','4x8','4x6','3x8']),
          S('puissance',['kneel-hip-press','push-press','db-shoulder','kb-press'],['3x6','3x6','4x5','3x5']),
          S('gainage',['pallof','halo','pallof-cable'],['3x12','3x12','3x12','2x10']),
          S('épaule',['facepull','band-pullapart'],['3x15','3x15','3x15','2x15'])]},
        {key:'C',name:'Vitesse & condition match',slots:[
          S('vitesse',['wall-drill'],['2x1','2x1','2x1','2x1'],[20,20,20,20]),
          S('vitesse',['sprint-20','hill-sprint','accel-10','run-interval'],['1x3','1x4','1x5','1x3']),
          S('appuis',['shuttle-5105','decel-stick'],['1x3','1x3','1x4','1x2'],null,{guard:['shuttle-5105','crossover-start','decel-stick'],big:['decel-stick','box-jump-step']}),
          S('appuis',['split-push-step','crossover-start','lateral-bound-stick'],['3x4','3x5','3x5','2x4'],null,{big:['split-jump','lateral-bound-stick']}),
          S('cardio',['run-interval','bike-interval','rower-interval'],['1x1','1x1','1x1','1x1'],[600,720,840,600])]}
      ],
      tests:['shuttle','rsa','sprint10','pain']},
    {id:5,name:'Retour au jeu',short:'Retour au jeu',minWeeks:4,
      goal:'Rejouer par paliers, en gardant deux séances de renforcement par semaine. La blessure de reprise arrive souvent quand on arrête la musculation au moment où l’on rejoue.',
      rules:['Deux séances par semaine, jamais la veille d’un match.','Un palier de jeu à la fois, et seulement si le lendemain est calme.','Une gêne qui revient : redescends d’un palier.'],
      days:[
        {key:'A',name:'Force entretien',slots:[
          S('force',['bb-squat','db-squat','goblet'],['3x5','3x4','3x4','2x4']),
          S('force',['trapbar-deadlift','bb-rdl','rdl','kb-rdl'],['3x6','3x5','3x5','2x5']),
          S('force',['sa-db-press','bb-press','db-press','pushup'],['3x5','3x5','3x5','2x5']),
          S('force',['sl-hinge-seesaw-row','pullup','chinup','pulldown','db-row'],['3x5','3x5','3x5','2x5']),
          S('gainage',['copenhagen','side-plank'],['2x1','2x1','2x1','2x1'],[30,30,30,30]),
          S('tendon',['single-calf','db-calf'],['2x15','2x15','2x15','2x12'])]},
        {key:'C',name:'Vitesse & réactivité',slots:[
          S('vitesse',['wall-drill'],['2x1','2x1','2x1','2x1'],[20,20,20,20]),
          S('vitesse',['sprint-20','accel-10'],['1x3','1x3','1x4','1x3']),
          S('appuis',['shuttle-5105','decel-stick'],['1x2','1x3','1x3','1x2'],null,{big:['decel-stick','box-jump-step']}),
          S('unilatéral',['sl-hop-vertical','single-hop-stick','lateral-bound-stick'],['2x4','2x4','2x4','2x3']),
          S('rebond',['pogo-split','pogo'],['2x8','2x8','2x8','2x6'])]}
      ],
      tests:['ladder','pain']}
  ];

  // Lot 32 : bloc explosivité en début de séance, juste après l'échauffement et le kiné, quand on est frais.
  // Seulement les jours qui n'ont pas déjà sprints et sauts en tête. Dès l'étape 1, à intensité modérée.
  const P = (role,ids,doses) => ({role,ids,doses,primer:true,optional:true});
  const primers = {
    1:{A:[P('explosivité',['pogo-lateral','pogo'],['2x10','2x12','3x10','3x12']),P('vitesse',['accel-10','court-shuttle'],['1x3','1x3','1x4','1x4'])],
       B:[P('explosivité',['pogo','pogo-lateral'],['2x10','2x12','3x10','3x12']),P('vitesse',['accel-10','court-shuttle'],['1x3','1x3','1x4','1x4'])],
       C:[P('vitesse',['accel-10','court-shuttle'],['1x3','1x4','1x4','1x4'])]},
    2:{A:[P('vitesse',['accel-10','falling-start'],['1x4','1x4','1x5','1x3'])],
       B:[P('élan',['approach-jump-1','broad-jump','vertical-jump'],['1x6','1x6','1x8','1x6']),P('vitesse',['accel-10','falling-start'],['1x4','1x4','1x5','1x3'])],
       C:[P('vitesse',['accel-10','falling-start'],['1x4','1x4','1x5','1x3'])]},
    3:{A:[P('vitesse',['accel-10','split-start'],['1x4','1x5','1x5','1x3'])],
       B:[P('élan',['approach-jump-1','seated-hurdle-jump','vertical-jump'],['1x8','1x8','1x10','1x6']),P('vitesse',['accel-10','reaction-start'],['1x4','1x5','1x5','1x3'])]},
    4:{A:[P('vitesse',['max-velocity-sprint','sprint-20','accel-10'],['1x2','1x3','1x3','1x2'])],
       B:[P('élan',['approach-jump-1','broad-jump','vertical-jump'],['1x8','1x10','1x10','1x6']),P('vitesse',['max-velocity-sprint','reaction-start','accel-10'],['1x2','1x3','1x3','1x2'])]},
    5:{A:[P('élan',['approach-jump-1','vertical-jump','broad-jump'],['1x8','1x8','1x8','1x6']),P('vitesse',['accel-10'],['1x4','1x4','1x4','1x3'])]}
  };
  // Durée par défaut d'une séance du parcours, échauffement et finisher abdos compris (hors bloc skills).
  const DEFAULT_MINUTES = 45;

  // Critères de passage. Repères d'entraînement courants, pas des normes médicales.
  const tests = {
    calf:{target:'20 répétitions par jambe, écart de 15 % au plus',label:'Montées sur pointes une jambe',unit:'rép.',sides:true,min:20,gap:15,how:['Sur une marche, une jambe, un doigt contre le mur pour l’équilibre.','Monte le plus haut possible, redescends sous l’horizontale, rythme régulier.','Compte jusqu’à ce que l’amplitude baisse.'],why:'Le mollet et le tendon d’Achille encaissent chaque appui.'},
    calf25:{target:'25 répétitions par jambe, écart de 10 % au plus',label:'Montées sur pointes une jambe',unit:'rép.',sides:true,min:25,gap:10,how:['Même protocole qu’à l’étape 1.'],why:'Capacité attendue avant les sauts répétés.'},
    bridge:{target:'15 répétitions par jambe, écart de 15 % au plus',label:'Pont fessier une jambe',unit:'rép.',sides:true,min:15,gap:15,how:['Dos au sol, un talon près des fesses, l’autre jambe tendue en l’air.','Monte jusqu’à l’alignement épaule-hanche-genou, redescends toucher le sol.','Compte jusqu’à ce que le bassin tourne ou que l’arrière de cuisse crampe.'],why:'Les fessiers et les ischios protègent le genou et l’arrière de cuisse.'},
    bridge20:{target:'20 répétitions par jambe, écart de 10 % au plus',label:'Pont fessier une jambe',unit:'rép.',sides:true,min:20,gap:10,how:['Même protocole qu’à l’étape 1.'],why:'Capacité attendue avant la puissance.'},
    balance:{target:'30 s par jambe',label:'Équilibre sur une jambe',unit:'s',sides:true,min:30,gap:25,how:['Pieds nus, mains sur les hanches.','Tiens sur une jambe sans poser l’autre pied ni sautiller.','Arrête le chrono au premier appui.'],why:'La stabilité de cheville est la première défense contre l’entorse.'},
    sideplank:{target:'45 s par côté, écart de 15 % au plus',label:'Planche latérale',unit:'s',sides:true,min:45,gap:15,how:['Sur l’avant-bras, corps aligné, hanches hautes.','Chrono jusqu’à ce que la hanche descende.'],why:'Le tronc stable transmet la force des jambes et protège le dos.'},
    kneewall:{target:'9 cm par côté',label:'Genou au mur (cheville)',unit:'cm',sides:true,min:9,gap:20,how:['Face au mur, un pied devant, talon au sol.','Avance le pied tant que le genou touche encore le mur sans que le talon décolle.','Mesure la distance orteil-mur.'],why:'Une cheville raide renvoie les contraintes vers le genou.'},
    splitsquat:{target:'réussi des deux côtés',label:'Fente bulgare au poids du corps',unit:'check',sides:true,how:['Pied arrière sur le banc.','10 répétitions par jambe, genou dans l’axe du pied, sans douleur.'],why:'Contrôle unilatéral avant les appuis rapides.'},
    landingq:{target:'10 réceptions propres',label:'Réceptions contrôlées',unit:'check',sides:false,how:['10 petits sauts sur place avec réception tenue 2 s.','Réception silencieuse, genoux au-dessus des pieds, sans qu’ils rentrent.','Filme-toi de face si possible.'],why:'Une bonne réception est la base de tous les sauts.'},
    hop:{target:'écart entre les jambes de 10 % au plus',label:'Saut une jambe en longueur',unit:'cm',sides:true,min:1,gap:10,how:['Départ et réception sur la même jambe, réception tenue 2 s.','Mesure du bout du pied de départ au talon de réception.','Meilleur de trois essais par jambe.'],why:'Un écart de plus de 10 % entre les jambes signale un côté pas encore prêt.'},
    hopquality:{target:'réussi des deux côtés',label:'Réceptions sur une jambe',unit:'check',sides:true,how:['5 sauts une jambe vers l’avant, réception tenue 2 s.','Genou au-dessus du pied, bassin horizontal.'],why:'Contrôle attendu avant les changements de direction.'},
    sprint10:{target:'pas de seuil : c’est ta référence de vitesse',label:'Sprint 10 m chronométré',unit:'s',sides:false,track:true,how:['Départ arrêté, deux appuis.','Chrono par un partenaire ou vidéo au ralenti.','Meilleur de trois essais, récupération complète.'],why:'Ta référence de vitesse : on suit sa progression d’une étape à l’autre.'},
    shuttle:{target:'écart entre les deux sens de 5 % au plus',label:'Navette 5-10-5',unit:'s',sides:true,lower:true,gap:5,how:['Trois plots espacés de 5 m.','Chrono en partant vers la gauche, puis vers la droite.','Meilleur de deux essais par sens.'],why:'Changer de direction aussi vite des deux côtés.'},
    rsa:{target:'dernier sprint 10 % plus lent que le meilleur, au plus',label:'Sprints répétés 6 × 20 m',unit:'rsa',sides:false,how:['Un départ toutes les 30 s.','Note le temps du meilleur sprint et du dernier.'],why:'La vitesse doit tenir quand la fatigue arrive. Écart visé : 10 % au plus.'},
    ladder:{target:'six paliers validés',label:'Paliers de retour au jeu',unit:'ladder',sides:false,how:['Valide les six paliers de jeu ci-dessous.'],why:'Réexposer le corps au jeu progressivement.'},
    pain:{target:'aucune douleur à 3/10 ou plus',label:'Pas de douleur qui bloque',unit:'auto',sides:false,how:['Aucune douleur active à 3/10 ou plus aux chevilles, genoux ou hanches.','Aucun lendemain de séance signalé « pire » récemment.'],why:'On n’avance jamais sur une douleur.'}
  };
  const ladder = [
    {id:1,label:'Terrain en solo, sans opposition',hint:'30-45 min de jeu libre : courses, arrêts, sauts sans adversaire.'},
    {id:2,label:'Opposition légère 1 contre 1',hint:'Contact limité, séquences courtes, récupération entre les séquences.'},
    {id:3,label:'Petits matchs 3 contre 3',hint:'Intensité de match sur des séquences de 3-4 min.'},
    {id:4,label:'Entraînement collectif complet',hint:'Toute la séance, 5 contre 5 compris.'},
    {id:5,label:'Match amical, temps limité',hint:'10-15 min de jeu, découpées en entrées courtes.'},
    {id:6,label:'Match officiel',hint:'Temps de jeu progressif sur 2-3 matchs.'}
  ];

  const painFallback = {
    vitesse:['bike-interval','wall-drill','bike'],cardio:['bike','bike-interval','march'],
    freinage:['hip-abduction','monster-walk','single-leg-stand'],latéral:['monster-walk','hip-abduction','clamshell'],appuis:['single-leg-eyes','single-leg-stand','calf-hold'],
    détente:['kb-swing','db-hip-thrust','hip-thrust'],puissance:['kb-swing','db-hip-thrust','hip-thrust'],unilatéral:['single-bridge','step-down','single-rdl'],
    réception:['single-leg-stand','calf-hold'],rebond:['calf-hold','tibialis'],cheville:['single-leg-eyes','calf-hold'],force:['glute-kickback','single-bridge','bridge','db-hip-thrust','hip-thrust']
  };
  // Sans le matériel prévu : même type de mouvement, au poids du corps.
  const patternFallback = {push:['tempo-pushup','pushup','knee-pushup'],squat:['split-squat','squat','reverse-lunge'],hinge:['single-rdl','single-bridge','bridge'],calf:['single-calf','calf'],
    core:['side-plank','plank','deadbug','bird-dog'],jump:['split-jump','pogo','landing'],footwork:['wall-drill'],cardio:['march','stepjack','mountain-climber'],mobility:['ankle-mob','hip-circles'],arms:['diamond-pushup','pushup']};
  const group = position => ['meneur','arriere'].includes(position)?'guard':['ailier-fort','pivot'].includes(position)?'big':'wing';
  const stepById = id => steps.find(s=>s.id===Number(id));
  const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const uid = () => typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;

  function create({startStep=1,now=today()}={}) {
    return {id:uid(),startedAt:now,step:stepById(startStep)?Number(startStep):1,stepStartedAt:now,completed:[],tests:{},ladder:[],history:[{step:Number(startStep)||1,date:now}]};
  }
  function sessionsInStep(p,step=p.step) { return p.completed.filter(c=>c.step===step); }
  function weekOf(p,step=p.step) {
    const s=stepById(step); return Math.floor(sessionsInStep(p,step).length/s.days.length)+1;
  }
  function doseIndex(week,length) {
    if(week<=length) return week-1;
    return Math.min(length-1,week%4===0?3:2);
  }
  function parseDose(text) {
    const m=String(text).match(/^(\d+)x(\d+)(?:-(\d+))?$/);
    return m?{sets:Number(m[1]),min:Number(m[2]),max:Number(m[3]||m[2])}:{sets:3,min:8,max:12};
  }

  // Module du bilan athlétique, facultatif : sans lui (ou sans bilan), les séances restent celles d'avant.
  function athleticLib() {const g=typeof globalThis!=='undefined'?globalThis:{};if(g.AthleticProfile) return g.AthleticProfile;try{return typeof require==='function'?require('./athletic-profile.js'):null;}catch(e){return null;}}
  function courtLib() {const g=typeof globalThis!=='undefined'?globalThis:{};if(g.BasketProfile) return g.BasketProfile;try{return typeof require==='function'?require('./basket-profile.js'):null;}catch(e){return null;}}
  function rehabLib() {const g=typeof globalThis!=='undefined'?globalThis:{};if(g.RehabWarmup) return g.RehabWarmup;try{return typeof require==='function'?require('./rehab-warmup.js'):null;}catch(e){return null;}}

  function focusLib() {const g=typeof globalThis!=='undefined'?globalThis:{};if(g.SessionFocus) return g.SessionFocus;try{return typeof require==='function'?require('./session-focus.js'):null;}catch(e){return null;}}
  function hipLib() {const g=typeof globalThis!=='undefined'?globalThis:{};if(g.HipProtocol) return g.HipProtocol;try{return typeof require==='function'?require('./hip-protocol.js'):null;}catch(e){return null;}}

  // Résout une séance du parcours contre le catalogue réel : matériel, niveau, douleurs, poste, bilan athlétique.
  // Bloc skills basket ajouté après la séance (programme skills actif), sauf jour de club ou de match.
  const PLANNING_SKILLS_OFF=true;
  function withSkills(PT,state,plan,date){
    const g=typeof globalThis!=='undefined'?globalThis:{};
    const lib=n=>g[n]||(()=>{try{return typeof require==='function'?require(n==='BasketSkills'?'./basket-skills.js':'./training-load.js'):null;}catch(e){return null;}})();
    const SK=lib('BasketSkills'),TLs=lib('TrainingLoad');
    // Lot 50 : dribble et tir seulement dans Extra (décision du 07/12) : plus aucun bloc skills ajouté aux séances du planning.
    if(PLANNING_SKILLS_OFF) return plan;
    // Lot 39 : terrain loin : pas de bloc dribble dans une séance à la maison, il a ses jours de terrain.
    if(!SK||!plan||plan.error||!state.skills||courtAway(state)) return plan;
    const day=TLs?TLs.day(state,date):null;
    if(day&&(day.club.today.any)) return plan;
    // Lot 38 : le bloc skills prend le temps qui reste sous ta durée maximale (dossier), 10 min au moins.
    const max=Number(state.dossier&&state.dossier.answers&&state.dossier.answers.maxMinutes)||0;
    const room=max?Math.max(10,Math.min(20,max-(plan.estimatedMinutes||DEFAULT_MINUTES))):undefined;
    return SK.withBlock(PT,state,plan,{protectLegs:!!(day&&day.protectLegs),date,minutes:room});
  }
  // Lot 36 : une seule sortie. Ce qui se fait dehors ou sur le terrain (sprints, navettes, skills au panier) forme un seul bloc,
  // fait en premier après l'échauffement (frais, et sans aller-retour maison → terrain → maison). Le reste suit à l'intérieur.
  // Exception : avec une vraie douleur (3/10 ou plus), le soin qui calme la zone reste en tête, avant tout impact.
  const OUTSIDE=['court','outdoor','sand','hoop'];
  // Lot 37 : le bloc skills (dribble, tir) se fait sur le terrain, même quand il ne demande qu'un ballon.
  const placeOf=e=>(e&&(e.skillBlock||e.skillArea||(e.needs||[]).some(n=>OUTSIDE.includes(n))))?'out':'in';
  // « Transportable » (poids du corps, élastique) : le soin, le bloc kiné et le bloc explosivité suivent le bloc terrain.
  // Ils gardent leur ordre : soin et kiné d'abord (préparer genou et cheville), puis les sprints, sans couper la séance en deux.
  const CARRY=['bodyweight','bands','miniband','sliders','ball','rope','cones'];
  const anywhere=e=>(e.needs||['bodyweight']).every(n=>CARRY.includes(n));
  // Équivalent sans banc, pour finir la séance sur le terrain au lieu de rentrer pour un seul exercice.
  const COURT_SWAP={copenhagen:'side-lying-adduction','copenhagen-long':'side-lying-adduction'};
  // Lot 39 : terrain loin de chez soi (réglage par défaut). Une séance = un seul lieu, jamais d'aller-retour en voiture.
  const courtAway=state=>!(state&&state.calendar&&state.calendar.courtNear===true);
  const courtSession=plan=>['skills','shooting','cardio'].includes(plan.source)||plan.source==='quick'&&/vivacit/i.test(plan.title||'');
  // Lot 60 : jour réglé « à la maison » (calendar.outside / placeDays) : même règle, même si le terrain est à côté.
  function homeDay(state,date) {
    const g=typeof globalThis!=='undefined'?globalThis:{},SP=g.SeasonPlan||(()=>{try{return typeof require==='function'?require('./season-plan.js'):null;}catch(e){return null;}})();
    return !!(SP&&SP.outsideOn&&!SP.outsideOn(state,date||today()));
  }
  // Équivalents en petit espace, par qualité travaillée : départ et vitesse, freinage, déplacement latéral, saut.
  const HOME_SWAP=[[['firststep','speed'],['home-sprint','wall-drill']],[['decel'],['drop-squat','lateral-drop-stick','home-plot-balance']],[['lateral'],['home-diag-shuffle','home-lateral-run']],[['endurance'],['bike-interval','home-ladder-run','run-in-place']]];
  const HOME_SWAP_ID={'accel-10':'speed','falling-start':'speed','split-start':'speed','sprint-20':'speed','max-velocity-sprint':'speed','hill-sprint':'speed','shuttle-5105':'decel','decel-stick':'decel','crossover-start':'lateral','court-shuttle':'endurance','run-interval':'endurance'};
  const HOME_NOTE=/^(Séance à la maison|Séance au terrain)/;
  // Séance à la maison : ce qui demande le terrain est remplacé par un exercice sur place du même geste (sinon retiré). Le dribble reste pour les jours de terrain.
  function homeOnly(PT,state,plan,{home=false}={}){
    const check=plan.check||state.checkIn||{},homeEq=(check.equipment||state.owned||['bodyweight']).filter(n=>!OUTSIDE.includes(n));
    // Lot 60 : check.home reste sur la séance, pour que « Remplacer » propose seulement des gestes faisables à la maison.
    const quiet=home&&!!(state.calendar&&state.calendar.homeQuiet);
    const homeCheck={...check,equipment:homeEq.length?homeEq:['bodyweight'],...(home?{home:true}:{}),...(quiet?{constraints:[...new Set([...(check.constraints||[]),'quiet'])]}:{})};
    const leaves=e=>placeOf(e)==='out'||home&&PT.fitsHome&&!PT.fitsHome(e)||quiet&&!!e.impact;
    const out=[],swapped=[],dropped=[];
    plan.exercises.forEach(e=>{
      if(!leaves(e)){out.push({...e,place:'in',placeStart:undefined});return;}
      if(e.skillBlock||e.skillArea){dropped.push(e.name);return;}
      const ids=plan.exercises.map(x=>x.id).concat(out.map(x=>x.id));
      // Exercice d'alignement du genou : le remplaçant vient de la même liste (même objectif kiné).
      const AL=e.kineSource==='alignment'?athleticLib():null,ctxH=PT.context?PT.context(state,homeCheck):undefined;
      const fromList=AL&&AL.alignLists?[...(AL.alignLists.in||[]),...(AL.alignLists.out||[])].map(id=>PT.catalog.find(x=>x.id===id)).find(x=>x&&!ids.includes(x.id)&&placeOf(x)==='in'&&(!PT.allowed||PT.allowed(x,state,homeCheck,ctxH))&&((AL.alignLists.in||[]).includes(e.id)?(AL.alignLists.in||[]).includes(x.id):true)):null;
      const alts=PT.alternatives?PT.alternatives(e,state,homeCheck,ids).filter(x=>placeOf(x)==='in'):[];
      const qs=home?[HOME_SWAP_ID[e.id],...(e.qualities||[])].filter(Boolean):[],usableHome=x=>x&&!ids.includes(x.id)&&(!PT.allowed||PT.allowed(x,state,homeCheck,ctxH));
      const near=home&&['footwork','cardio'].includes(e.pattern)?qs.flatMap(q=>(HOME_SWAP.find(([list])=>list.includes(q))||[0,[]])[1]).map(id=>PT.catalog.find(x=>x.id===id)).find(usableHome):null;
      const alt=fromList||near||alts.find(x=>(x.qualities||[]).some(q=>(e.qualities||[]).includes(q)))||alts[0]||null;
      if(!alt){dropped.push(e.name);return;}
      const p=PT.makePrescription?PT.makePrescription(alt,'classic',check.minutes||45,ctxH):alt;
      const keep={};['pathwayRole','primer','key','kineSource','careProtocol','careLevel','careRegion','sideNote','weakSide','coreFinisher','architect'].forEach(k=>{if(e[k]!==undefined)keep[k]=e[k];});
      // Lot 60 : un geste minuté (10 à 30 s) à la place d'un sprint compté : ses propres secondes, un passage par sprint. À la place d'un long
      // cardio : des intervalles 30 s / 30 s de même durée, jamais dix minutes d'affilée sur place.
      const timed=alt.kind==='cardio'&&alt.measure==='seconds'&&(alt.seconds||0)<=30&&!/^(bike|rower|walk)/.test(alt.id);
      const dose=!timed?{sets:e.sets}:e.kind==='cardio'&&e.measure==='seconds'?{sets:Math.max(e.sets,Math.min(10,Math.round(e.sets*(e.seconds||30)/60))),seconds:30,rest:30}
        :{sets:e.sets>1?e.sets:Math.max(2,Math.min(4,Number(e.targetMin||e.min)||3)),seconds:alt.seconds};
      out.push({...p,rest:Math.max(e.rest||0,p.rest||0),...dose,...keep,place:'in',swappedFrom:e.id});swapped.push(`${e.name} → ${alt.name}`);
    });
    if(!swapped.length&&!dropped.length) return {...plan,...(home?{check:homeCheck,atHome:true}:{}),exercises:out,placeMoves:0};
    const skills=plan.exercises.filter(e=>e.skillBlock).length;
    const note=`Séance à la maison, sans passer par le terrain${swapped.length?` : ${swapped.join(', ')}`:''}${dropped.length?`. ${home?'Retiré aujourd’hui':`Retiré ici, fait au terrain${skills?' (dribble, sprints)':''}`} : ${dropped.length} exercice${dropped.length>1?'s':''}`:''}.${home?' Même travail en petit espace : départs et freinages sur place.':' Les sprints et le dribble ont leurs jours de terrain (vivacité, navettes, skills, club).'}`;
    const FO=plan.goals?focusLib():null;
    const est=FO?FO.minutes(PT,state,out,plan.warmupSeconds):PT.estimateSeconds?Math.round(PT.estimateSeconds(out,'classic')/60)+Math.round((plan.warmupSeconds||0)/60):plan.estimatedMinutes;
    return {...plan,...(home?{check:homeCheck,atHome:true}:{}),exercises:out,placeMoves:0,homeOnly:true,skillBlockMinutes:skills?0:plan.skillBlockMinutes,estimatedMinutes:Math.min(plan.estimatedMinutes||est,est),reasons:[...(plan.reasons||[]).filter(r=>!/^(Bloc explosivité en début de séance|Terrain d’abord|Soin de la zone d’abord|Toute la séance sur le terrain|Bloc skills)/.test(r)&&!HOME_NOTE.test(r)),note]};
  }
  function groupByPlace(PT,state,plan,{date,pull=e=>e.primer||['kiné','soin','vivacité'].includes(e.pathwayRole)}={}){
    if(!plan||plan.error||!(plan.exercises||[]).length) return plan;
    // Lot 41 : une séance Extra a déjà choisi son lieu (terrain ou maison) : on n'y touche pas.
    if(plan.extra||plan.source==='extra') return plan;
    const home=homeDay(state,date);
    if(home&&plan.atHome&&courtSession(plan)) return {...plan,exercises:plan.exercises.map(e=>({...e,place:'in',placeStart:undefined})),placeMoves:0};
    if(courtAway(state)||home){
      if(courtSession(plan)) return {...plan,exercises:plan.exercises.map(e=>({...e,place:'out',placeStart:undefined})),placeMoves:0};
      return homeOnly(PT,state,plan,{home});
    }
    const hasOut=plan.exercises.some(e=>placeOf(e)==='out');
    let ex=plan.exercises.map(e=>({...e,place:placeOf(e)==='out'||hasOut&&anywhere(e)&&pull(e)?'out':'in'}));
    // Lot 38 : si tout ce qui reste ne demande que le poids du corps ou un élastique (abdos, gainage, mobilité), on ne rentre pas : toute la séance sur le terrain.
    if(hasOut&&PT&&PT.catalog){
      const stuck=ex.filter(e=>e.place==='in'&&!anywhere(e));
      const swaps=stuck.map(e=>{const alt=COURT_SWAP[e.id]&&PT.catalog.find(x=>x.id===COURT_SWAP[e.id]);return alt&&!ex.some(x=>x.id===alt.id)&&(!PT.allowed||PT.allowed(alt,state,plan.check||state.checkIn,PT.context?PT.context(state,plan.check):undefined))?[e,alt]:null;});
      if(stuck.length&&swaps.every(Boolean)) ex=ex.map(e=>{const sw=swaps.find(x=>x[0]===e);if(!sw) return e;const alt=sw[1];return {...(PT.makePrescription?PT.makePrescription(alt,'classic',(plan.check&&plan.check.minutes)||45,PT.context?PT.context(state,plan.check):undefined):alt),sets:e.sets,rest:e.rest,pathwayRole:e.pathwayRole,coreFinisher:e.coreFinisher,place:'in',swappedFrom:e.id};});
    }
    if(hasOut&&ex.filter(e=>e.place==='in').every(anywhere)) ex=ex.map(e=>({...e,place:'out'}));
    if(!ex.some(e=>e.place==='in')) return {...plan,exercises:ex.map((e,i)=>({...e,placeStart:i===0&&plan.exercises.some(x=>placeOf(x)==='in')?'Tout sur le terrain':undefined})),placeMoves:0,reasons:[...(plan.reasons||[]).filter(r=>!/^(Bloc explosivité en début de séance|Terrain d’abord|Soin de la zone d’abord|Toute la séance sur le terrain)/.test(r)),...(plan.exercises.some(x=>placeOf(x)==='in')?['Toute la séance sur le terrain : le reste ne demande que ton poids du corps ou un élastique. Pas besoin de rentrer.']:[])]};
    if(!ex.some(e=>e.place==='out')) return {...plan,exercises:ex.map(e=>({...e,placeStart:undefined}))};
    // Un soin qui ne se transporte pas (rare) reste en tête quand la douleur est réelle (3/10 ou plus), avant tout impact.
    const pain=PT&&PT.safety?PT.safety(state).active.some(x=>!x.gene):false;
    const head=pain?ex.filter((e,i)=>e.place==='in'&&['kiné','soin'].includes(e.pathwayRole)&&ex.slice(0,i).every(x=>['kiné','soin'].includes(x.pathwayRole))):[];
    const rest=ex.filter(e=>!head.includes(e));
    const ordered=[...head,...rest.filter(e=>e.place==='out'),...rest.filter(e=>e.place==='in')];
    const out=ordered.map((e,i)=>({...e,placeStart:i===0||ordered[i-1].place!==e.place?(e.place==='out'?'Sur le terrain':'À l’intérieur'):undefined}));
    const moves=out.filter((e,i)=>i>0&&e.placeStart).length;
    const note=head.length?'Soin de la zone d’abord, puis un seul bloc sur le terrain, puis le reste à l’intérieur.'
      :`Terrain d’abord (${out.filter(e=>e.place==='out').length} exercices), puis le reste à l’intérieur : un seul aller-retour. Prends ton élastique${out.some(e=>e.place==='out'&&(e.skillBlock||e.skillArea))?' et ton ballon':''}.`;
    return {...plan,exercises:out,placeMoves:moves,reasons:[...(plan.reasons||[]).filter(r=>!/^(Bloc explosivité en début de séance|Terrain d’abord|Soin de la zone d’abord|Toute la séance sur le terrain)/.test(r)),note]};
  }
  // Lot 38 : Vivacité prévue le même jour qu'une séance du parcours : elle rejoint le bloc terrain de cette séance (un seul passage sur le terrain).
  // La séance garde withVivacite : le planning coche alors la Vivacité du jour comme faite.
  function withVivacite(PT,PP,state,plan){
    if(!plan||plan.error||plan.withVivacite||courtAway(state)||homeDay(state)) return plan;
    const v=quickPlan(PT,PP,state,'vivacite');if(!v||v.error) return plan;
    // Seulement ce que la séance n'a pas déjà (le bloc explosivité couvre une partie de la vivacité), 2 exercices au plus : la journée reste dans ta durée.
    const add=v.exercises.filter(e=>!plan.exercises.some(x=>x.id===e.id||x.primer&&x.pattern===e.pattern)).slice(0,2).map(e=>({...e,pathwayRole:'vivacité'}));
    if(!add.length) return {...plan,withVivacite:true,reasons:[...(plan.reasons||[]),'Vivacité du jour : déjà couverte par le bloc explosivité de cette séance.']};
    // Juste après le bloc explosivité, avant le dribble : la vitesse se travaille frais.
    // Repère : le dernier exercice explosif (marqué bloc explosivité, sinon à impacts) avant les abdos et le dribble.
    const ex=plan.exercises,firstSkill=ex.findIndex(e=>e.skillBlock||e.skillArea),head=firstSkill>=0?ex.slice(0,firstSkill):ex;
    const lastPrimer=Math.max(head.map(e=>!!e.primer).lastIndexOf(true),head.map(e=>!!e.impact).lastIndexOf(true));
    const at=lastPrimer>=0?lastPrimer+1:firstSkill>=0?firstSkill:0;
    let merged=[...ex.slice(0,at),...add,...ex.slice(at)],extra=Math.round(PT.estimateSeconds(add,'classic')/60);
    // Au-delà de ta durée maximale : le bloc dribble rend la place (il en reste au moins 2).
    const max=Number(state.dossier&&state.dossier.answers&&state.dossier.answers.maxMinutes)||0;
    while(max&&(plan.estimatedMinutes||0)+extra>max+3&&merged.filter(e=>e.skillBlock).length>2){const drop=[...merged].reverse().find(e=>e.skillBlock);extra-=Math.round(PT.estimateSeconds([drop],'classic')/60);merged=merged.filter(e=>e!==drop);}
    return groupByPlace(PT,state,{...plan,withVivacite:true,exercises:merged,estimatedMinutes:(plan.estimatedMinutes||0)+extra,reasons:[...(plan.reasons||[]),'Vivacité du jour incluse dans le bloc terrain : pas besoin d’y retourner plus tard.']});
  }
  function sessionPlan(PT,PP,state,p,dayKey,opts={}) {return groupByPlace(PT,state,withSkills(PT,state,sessionPlanCore(PT,PP,state,p,dayKey,opts)),opts.date?{date:opts.date}:{});}
  // date : jour affiché dans « Mon programme » (aperçu d'une séance à venir). Sans date : aujourd'hui.
  function sessionPlanCore(PT,PP,state,p,dayKey,{minutes,date}={}) {
    const step=stepById(p.step),day=step&&step.days.find(d=>d.key===dayKey);
    if(!day) return {error:'Séance introuvable dans cette étape.'};
    const safety=PT.safety(state);
    if(safety.blocked) return {error:'Douleur importante ou signe inhabituel : pas de séance. Demande un avis médical avant de reprendre.'};
    const pains=safety.active, player={...(state.player||{}),court:state.basketProfile||null}, g=group(player.position);
    const AP=state.athletic?athleticLib():null, athletic=AP?state.athletic:null;
    const week=weekOf(p);
    // guided : le moteur laisse le parcours doser les impacts et la reprise, étape par étape. Le même contrôle s'applique pendant la séance.
    const check={...state.checkIn,equipment:state.owned,focus:'muscle',format:'classic',minutes:minutes||60,date:date||today(),guided:p.step};
    const ctx=PT.context(state,check,check.date);
    // Calendrier du club (« Mon jeu ») : un match aujourd'hui ou demain retire les impacts, comme un événement saisi.
    const TLib=(typeof globalThis!=='undefined'&&globalThis.TrainingLoad)||(()=>{try{return typeof require==='function'?require('./training-load.js'):null;}catch(e){return null;}})();
    const tl=TLib&&state.basketProfile?TLib.day(state,check.date):null,clubSoon=!!(tl&&(tl.club.today.match||tl.club.tomorrow.match));
    const usable=e=>e&&PT.allowed(e,state,check,ctx)&&(!PP||PP.tolerates(e,pains));
    const all=PT.allExercises(state), find=id=>all.find(e=>e.id===id);
    const exercises=[],changes=[];
    // Un créneau facultatif (point faible du bilan) disparaît sans repli ni message s'il n'a aucun candidat compatible.
    const resolve=(slot,key)=>{
      const ids=(slot.pos&&slot.pos[g])||slot.ids;
      let chosen=ids.map(find).find(e=>usable(e)&&!exercises.some(x=>x.id===e.id));
      if(!chosen&&slot.optional) return null;
      // Zone douloureuse : un créneau d'impact devient du travail de hanche ou de cheville toléré.
      if(!chosen&&pains.length){chosen=painFallback[slot.role]?.map(find).find(e=>usable(e)&&!exercises.some(x=>x.id===e.id));if(chosen){chosen={...chosen,fallback:true};changes.push(`${slot.role} : ${chosen.name} à la place des impacts, le temps que la zone se calme.`);}}
      if(!chosen&&find(ids[0])){chosen=(patternFallback[find(ids[0]).pattern]||[]).map(find).find(e=>usable(e)&&!exercises.some(x=>x.id===e.id));if(chosen)changes.push(`${find(ids[0]).name} → ${chosen.name} (sans le matériel prévu).`);}
      else if(chosen&&!chosen.fallback&&!slot.optional&&chosen.id!==ids[0]&&find(ids[0]))changes.push(`${find(ids[0]).name} → ${chosen.name}.`);
      if(!chosen){changes.push(find(ids[0])?.pattern==='pull'&&!state.owned.some(id=>['bands','pullup','cable','dumbbells','kettlebell','barbell'].includes(id))?'Tirage : un élastique ou une barre de traction est nécessaire, rien ne le remplace au poids du corps.':`${slot.role} : aucun mouvement compatible aujourd’hui (matériel, douleur ou contexte).`);return null;}
      const {fallback,...base}=chosen;
      const d=slot.dosesFor?slot.dosesFor(base):slot;
      const idx=doseIndex(week,d.doses.length),dose=parseDose(d.doses[idx]);
      const e={...PT.makePrescription(base,'classic',check.minutes,ctx),sets:dose.sets,pathwayRole:slot.role,key};
      if(fallback){e.sets=Math.min(3,dose.sets);if(chosen.kind==='cardio'){e.sets=1;e.seconds=Math.min(e.seconds,480);}}
      else if(chosen.measure==='seconds') e.seconds=d.secs?d.secs[idx]:chosen.seconds;
      else if(slot.dosesFor&&chosen.kind==='cardio'&&d.secs) e.seconds=d.secs[idx];
      else if(dose.max>1){e.targetMin=dose.min;e.targetMax=dose.max;}
      if((ctx.upcoming.some(e=>e.type==='match')||clubSoon)&&chosen.impact){if(!slot.optional)changes.push(`${chosen.name} : écarté, un match ou un entraînement approche.`);return null;}
      return e;
    };
    // Choix de l'IA architecte (lot 14) : en tête de son créneau, puis les candidats habituels. resolve() garde tous les filtres de sécurité.
    const arch=(state.seasonPlan&&state.seasonPlan.architect&&state.seasonPlan.architect.choices)||{};
    const BW=(typeof globalThis!=='undefined'&&globalThis.BodyWeight)||(()=>{try{return typeof require==='function'?require('./body-weight.js'):null;}catch(e){return null;}})();
    const heavy=!!(BW&&BW.cautious(state));
    const bikeFirst=ids=>heavy&&ids.some(id=>/^run/.test(id))?[...ids.filter(id=>/^bike/.test(id)),...ids.filter(id=>!/^bike/.test(id))]:ids;
    // Lot 66 : objectifs connus (dossier) : la séance est construite pour eux, plus courte. Une vraie douleur (3/10 ou plus) garde la séance avec soin complet.
    const FO=focusLib(),brief=FO&&(!minutes||minutes>=45)&&!pains.some(x=>!x.gene)?FO.brief(state):null;
    if(brief) {const made=focused(brief);if(made) return made;}
    // Bloc explosivité d'abord : il fait partie des mouvements clés, jamais retiré pour gagner du temps.
    const primed=((primers[step.id]||{})[day.key]||[]).map(slot=>resolve(slot,true)).filter(Boolean).map(e=>({...e,primer:true,sideNote:e.sideNote||'Bloc explosivité : à fond mais propre, récupération complète. Arrête dès que la vitesse baisse.'}));
    day.slots.forEach((slot,i)=>{const pick=arch[`${step.id}${day.key}${i}`];const s0=pick&&!slot.pos?{...slot,ids:[pick,...slot.ids.filter(x=>x!==pick)]}:slot;const s=s0.pos||s0.role!=='cardio'?s0:{...s0,ids:bikeFirst(s0.ids)};const e=resolve(s,i<3);if(e){if(pick&&e.id===pick)e.architect=true;exercises.push(e);}});
    exercises.unshift(...primed);
    // Point faible du bilan : un créneau de plus, adapté à l'étape, juste après les mouvements clés.
    let focusNote=null;
    if(athletic){
      const planned=day.slots.flatMap(s=>s.ids.concat(...Object.values(s.pos||{})));
      for(const focus of AP.focusSlots(athletic,player,step.id,day.key,planned)){
        const e=resolve(focus,true);
        if(e){exercises.splice(Math.min(3,exercises.length),0,e);focusNote=`${focus.level===0?'Point faible':'Priorité'} de ton bilan · ${focus.label.toLowerCase()} : ${e.name}.`;break;}
      }
    }
    // Jambe en retrait (bilan) : les jours de jambes, un exercice sur cette jambe seule, puis chaque exercice sur une jambe commence par elle.
    let legNote=null;
    const weak=athletic&&AP.weakLeg?AP.weakLeg(athletic):null;
    if(weak){
      const side=AP.sideLabel(weak.side),legPattern=e=>['squat','hinge','jump','calf'].includes(e.pattern)&&e.unilateral;
      if(['A','C'].includes(day.key)){
        const slot=AP.legBalanceSlot(athletic,step.id,exercises.map(x=>x.id));
        const e=slot&&resolve(slot,true);
        if(e){
          Object.assign(e,{name:`${e.name} · jambe ${side} seule`,unilateral:false,weakSide:weak.side,sideNote:`Jambe ${side} seulement : c’est elle qui rattrape son retard. Qualité avant vitesse, réception silencieuse.`});
          exercises.splice(Math.min(4,exercises.length),0,e);
        }
      }
      exercises.filter(x=>legPattern(x)&&!x.weakSide).forEach(x=>{x.sideNote=`Commence par la jambe ${side}, puis termine par une série de plus sur la jambe ${side} seule.`;});
      if(exercises.some(x=>x.weakSide||x.sideNote)) legNote=`Jambe ${side} en retrait (${weak.source==='tests'?`tes tests : ${weak.tests.map(t=>t.label.toLowerCase()).join(', ')}`:'d’après ton bilan'}) : exercices sur cette jambe seule et une série de plus pour elle. On recontrôle au prochain bilan.`;
    }
    // Sans point faible du bilan : la première faiblesse du questionnaire « Mon jeu » prend ce créneau.
    const C=!focusNote&&player.court?courtLib():null,APL=C?athleticLib():null;
    if(C&&APL&&C.complete(player.court)){
      const toAP={firststep:'firststep',speed:'firststep',vertical:'vertical',reactive:'reactive',decel:'decel',lateral:'decel',unilateral:'strength',strength:'strength',ankle:'balance',hip:'balance',core:'core',antirot:'core',contact:'contact',shoulder:'contact',endurance:'endurance'};
      const planned=day.slots.flatMap(s=>s.ids.concat(...Object.values(s.pos||{}))),stage=Math.min(4,Math.max(1,Number(step.id)))-1;
      const wanted=[...new Set(Object.entries(C.weights(player.court)).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([q])=>toAP[q]).filter(Boolean))];
      for(const q of wanted){
        if(!APL.qualities[q]||!APL.qualities[q].days.includes(day.key)||!APL.focusLists[q]) continue;
        const e=resolve({role:'priorité',ids:APL.focusLists[q][stage].filter(id=>!planned.includes(id)),optional:true,dosesFor:APL.dosesFor},true);
        if(e){e.courtFocus=true;exercises.splice(Math.min(3,exercises.length),0,e);focusNote=`Priorité terrain (questionnaire « Mon jeu ») · ${APL.qualities[q].label.toLowerCase()} : ${e.name}.`;break;}
      }
    }
    // Soin de la zone douloureuse : protocole complet (calmer en tête, renforcer en fin) au lieu d'un seul mouvement.
    const RW=pains.length?rehabLib():null;
    // Lot 62 : protocole hanche actif et bien toléré : c'est lui le soin de la hanche (pas de deuxième bloc pour la même zone).
    const HP=hipLib(),hip=HP?HP.status(state,check.date):null,hipOn=!!(hip&&!hip.blocked),carePains=hipOn&&!hip.light?pains.filter(x=>x.region!=='hip'):pains;
    const care=RW&&carePains.length?RW.careBlock(PT,PP,state,{pains:carePains,check,minutes:minutes||60,exclude:exercises.map(e=>e.id)}):null;
    const cared=!!(care&&(care.head.length||care.tail.length));
    // Bloc kiné en tête. Sans bilan : renforcement de la zone douloureuse seul, comme avant.
    let kineNote=null;
    if(athletic){
      const items=AP.kineBlock(state,{step:step.id,day:day.key,date:check.date,pains:cared?[]:carePains,count:AP.kineCount(state,minutes),available:id=>usable(find(id))&&!exercises.some(x=>x.id===id)&&!(cared&&[...care.head,...care.tail].some(x=>x.id===id)),present:id=>exercises.some(x=>x.id===id)});
      // Lot 26 : l'alignement du genou est gardé même quand la séance est raccourcie, et commence par le côté qui part.
      items.slice().reverse().forEach(x=>exercises.unshift({...PT.makePrescription(find(x.id),'classic',check.minutes,ctx),sets:x.source==='mobility'?2:3,pathwayRole:'kiné',kineSource:x.source,key:x.source==='pain'||x.source==='alignment'||x===items[0],...alignSide(find(x.id),x)}));
      // Écrit à la fin, avec les mouvements réellement gardés dans la séance.
      if(items.length) kineNote=()=>{const left=items.filter(x=>exercises.some(e=>e.pathwayRole==='kiné'&&e.id===x.id));return left.length?`Bloc kiné (${left.length} mouvement${left.length>1?'s':''}) : ${[...new Set(left.map(x=>x.why))].join(', ')}. Il ne remplace pas l’avis d’un kiné.`:null;};
    } else if(PP&&carePains.length&&!cared){
      const rehabIds=PP.rehabBlock(carePains,id=>usable(find(id))&&!exercises.some(x=>x.id===id),1);
      rehabIds.forEach(id=>{exercises.unshift({...PT.makePrescription(find(id),'classic',check.minutes,ctx),pathwayRole:'kiné',kineSource:'pain',key:true});changes.unshift(`${find(id).name} ajouté pour la zone signalée.`);});
    }
    if(cared){const kept=RW.withCare(exercises,care);exercises.length=0;exercises.push(...kept);}
    // Lot 62 : les paires du protocole prennent la place du gainage et du travail de hanche secondaires, avant le calcul de la durée.
    let hipNote=null,warmSeconds=300;
    if(hipOn){
      const r=HP.integrate(PT,state,{day:day.key,exercises,usable,find,now:check.date,prescribe:e=>PT.makePrescription(e,'classic',check.minutes,ctx)});
      exercises.length=0;exercises.push(...r.exercises);
      warmSeconds=Math.max(300,HP.seconds(HP.warmup(PT,PP,state,{now:check.date,check,external:day.key==='B',short:!!minutes&&minutes<=20,jumps:exercises.some(e=>e.impact||e.pattern==='jump')})));
      hipNote=()=>{const names=exercises.filter(e=>e.hip).map(e=>e.name);return `Protocole hanche, semaine ${hip.week} : échauffement hanche${names.length?`, et ${names.join(', ')} à la place de ${r.replaced.join(', ')}`:''}. Même durée de séance.${hip.why?` ${hip.why}`:''}`;};
    }
    if(!exercises.length) return {error:'Aucun mouvement de cette séance n’est compatible aujourd’hui. Adapte ton matériel ou choisis une autre séance.'};
    // Sans durée choisie, le soin ne doit pas allonger la séance au-delà d'une heure.
    // Lot 32 : 45 min par défaut, échauffement (6 min) et finisher abdos (~6 min) compris. Le travail secondaire sort en premier.
    const coreRoom=(!minutes||minutes>=45)?360:0;
    const budget=(minutes||DEFAULT_MINUTES)*60-60-warmSeconds-coreRoom;
    // On raccourcit d'abord les séries (4-5 → 3), puis on retire le travail secondaire : mieux vaut plus de mouvements utiles, moins de volume.
    while(PT.estimateSeconds(exercises,'classic')>budget&&exercises.some(e=>e.sets>3)) {const e=[...exercises].reverse().find(x=>x.sets>3);e.sets--;}
    while(PT.estimateSeconds(exercises,'classic')>budget&&exercises.some(e=>!e.key)) exercises.splice(exercises.map(e=>e.key).lastIndexOf(false),1);
    while(PT.estimateSeconds(exercises,'classic')>budget&&exercises.some(e=>e.sets>2)) {const e=[...exercises].reverse().find(x=>x.sets>2);e.sets--;}
    // Le soin prend du temps : c'est le travail secondaire qui sort, jamais le soin ni les trois premiers mouvements de la séance.
    if(cared){const main=()=>exercises.filter(e=>e.pathwayRole!=='soin');while(PT.estimateSeconds(exercises,'classic')>budget&&main().length>3){const drop=main().slice(3).pop();exercises.splice(exercises.indexOf(drop),1);changes.push(`${drop.name} : retiré aujourd’hui pour laisser la place au soin.`);}}
    // Le protocole hanche ne fait jamais déborder la séance : au-delà de la durée, ses exercices sortent en premier.
    // Lot 64 : mais il ne disparaît jamais en entier. S'il ne restait plus aucun exercice de hanche, c'est le créneau « point faible » du bilan
    // (souvent 8 min de vélo) qui laisse sa place.
    if(hipOn&&exercises.some(e=>e.hip)&&PT.estimateSeconds(exercises.filter((e,i)=>!e.hip||i===exercises.findIndex(x=>x.hip)),'classic')>budget){
      const weakSpot=exercises.find(e=>['point faible','priorité'].includes(e.pathwayRole)&&!e.hip);
      if(weakSpot){exercises.splice(exercises.indexOf(weakSpot),1);changes.push(`${weakSpot.name} : laisse sa place au protocole hanche.`);}
    }
    while(hipOn&&PT.estimateSeconds(exercises,'classic')>budget&&exercises.some(e=>e.hip)) exercises.splice(exercises.map(e=>!!e.hip).lastIndexOf(true),1);
    const deload=doseIndex(week,4)===3;
    const reasons=[`Étape ${step.id} · ${step.name}, semaine ${week}${week>step.minWeeks?' (consolidation)':''}.`];
    if(primed.length) reasons.push(`Bloc explosivité en début de séance (${primed.map(e=>e.name).join(', ')}) : la vitesse et la détente se travaillent frais, pas en fin de séance.`);
    if(pains.some(x=>x.gene)) reasons.push('Gêne légère (2/10 ou moins) : sauts et sprints gardés, le soin de la zone reste dans la séance. Le vrai signal, c’est le lendemain matin : si c’est pire au réveil, l’app retire les impacts 48 h.');
    if(deload) reasons.push('Semaine allégée : moins de séries pour assimiler le travail.');
    if(player.position) reasons.push(`Variantes choisies pour ton poste (${PP?PP.positions[player.position]?.label:player.position}).`);
    if(cared&&exercises.some(e=>e.pathwayRole==='soin')) reasons.push(care.note);
    const kineText=typeof kineNote==='function'?kineNote():kineNote;if(kineText&&exercises.some(e=>e.pathwayRole==='kiné')) reasons.push(kineText);
    if(heavy){exercises.forEach(e=>{if((e.pattern==='jump'||e.impact)&&e.sets>3)e.sets=3;});reasons.push('Au-dessus de ton poids de jeu : sauts limités à 3 séries, souffle au vélo plutôt qu’en course, pour ménager les genoux.');}
    if(hipNote) reasons.push(hipNote());
    if(focusNote&&exercises.some(e=>['point faible','priorité'].includes(e.pathwayRole))) reasons.push(focusNote);
    if(legNote) reasons.push(legNote);
    if(pains.some(x=>!x.gene)) reasons.push('Zones signalées : seuls les mouvements qu’elles tolèrent sont gardés.');
    reasons.push(...step.rules.filter(r=>deload||!/^Semaine 4/.test(r)));
    // Lot 31 : finisher abdos en fin de séance (sangle abdominale, point faible), sauf version courte.
    const CORE=(typeof globalThis!=='undefined'&&globalThis.BasketCore)||(()=>{try{return typeof require==='function'?require('./basket-core.js'):null;}catch(e){return null;}})();
    const withCore=out=>CORE&&(!minutes||minutes>=45)?CORE.withFinisher(PT,state,out,{date:check.date}):out;
    return withCore({id:uid(),title:`${step.short} · ${day.name}`,source:'pathway',pathwayId:p.id,pathwayStep:step.id,pathwayWeek:week,pathwayDay:day.key,focus:'muscle',format:'classic',exercises,check,reasons:reasons.concat(changes),warmupSeconds:warmSeconds,estimatedMinutes:Math.ceil((PT.estimateSeconds(exercises,'classic')+60+warmSeconds)/60),status:'preview',entries:{},createdAt:new Date().toISOString()});
    // Lot 66 : séance ciblée (session-focus.js dit quoi, ici on choisit avec les mêmes filtres : matériel, douleurs, lieu).
    function focused(b) {
      const full=FO.fullBody(state,check.date),info=FO.dayInfo(state,day.key,check.date),block=Math.floor(sessionsInStep(p).length/8);
      const home=homeDay(state,check.date),indoor=home||courtAway(state),quiet=home&&!!(state.calendar&&state.calendar.homeQuiet);
      // Récupération du jour (3 clubs d'affilée, gêne la veille) : pas de saut ici, la place va à un autre exercice.
      const calm=!!(TLib&&TLib.recovery&&TLib.recovery(state,check.date).avoidImpact);
      const here=e=>usable(e)&&!(calm&&e.impact)&&(!indoor||placeOf(e)==='in')&&(!home||!PT.fitsHome||PT.fitsHome(e))&&!(quiet&&e.impact);
      const HP=hipLib(),hip=HP?HP.status(state,check.date):null,hipOn=!!(hip&&!hip.blocked&&!hip.light);
      const CORE=(typeof globalThis!=='undefined'&&globalThis.BasketCore)||(()=>{try{return typeof require==='function'?require('./basket-core.js'):null;}catch(e){return null;}})();
      const carePains=hipOn?pains.filter(x=>x.region!=='hip'):pains,RW=carePains.length?rehabLib():null;
      const care=RW?RW.careBlock(PT,PP,state,{pains:carePains,check,minutes:minutes||60}):null,cared=!!(care&&(care.head.length||care.tail.length));
      const list=[],has=id=>list.some(e=>e.id===id)||cared&&[...care.head,...care.tail].some(e=>e.id===id);
      const track=athletic&&AP.kneeTrack?AP.kneeTrack(athletic):null;
      const make=(e,s)=>{
        const x={...PT.makePrescription(e,'classic',check.minutes,ctx),sets:s.sets,minSets:Math.min(s.min,s.sets),rank:s.rank,...(s.keep?{keep:true}:{}),pathwayRole:s.role,key:s.rank>=60,...(s.goal?{goal:s.goal}:{})};
        if(s.rest) x.rest=Math.max(s.rest,0);
        if(e.measure==='seconds'){x.seconds=s.seconds||Math.min(30,e.seconds||30);if(s.explosive){x.sets=3;x.minSets=2;x.rest=45;}}
        else if(s.reps){x.targetMin=s.reps;x.targetMax=s.reps;}
        if(s.pair) Object.assign(x,{pair:s.pair},s.kind==='calf'?{sideNote:'Pendant que le haut du corps récupère : une série de développé, une série de mollets.'}:s.pair==='dos'&&s.role==='unilatéral'?{sideNote:'Enchaîné avec le tirage : une série de dos, une série de jambes. Ça gagne du temps, sans rien enlever.'}:{});
        if(s.explosive) Object.assign(x,{primer:true,rest:Math.min(x.rest,75),sideNote:'Bloc explosivité : à fond mais propre, récupération complète. Arrête dès que la vitesse baisse.'});
        return x;
      };
      const plus=!!(FO.plusOn&&FO.plusOn(state,check.date));
      FO.slots(b,{day:day.key,full,step:step.id,week,plus,jump:FO.jumpLevel({...state,pathway:p},check.date)}).forEach(s=>{
        if(cared&&['prévention','kiné'].includes(s.role)) return;
        if(s.kind==='core'){const pair=hipPair();list.push(...pair);const e=coreSlot(s);if(e)list.push(e);return;}
        // Protocole hanche actif : sa paire est la prévention du jour. Mollets et arrière de cuisse sortent en premier si le temps manque, jamais le genou.
        if(hipOn&&!plus&&['calf','ham'].includes(s.kind)&&s.role==='prévention')s={...s,rank:Math.min(s.rank,52)};
        if(s.kind==='align'&&!track){s={...s,ids:FO.LISTS.ham,role:'prévention'};}
        const ids=s.kind==='align'&&track?AP.alignLists[track.dir]:s.ids,ok=ids.map(find).filter(e=>here(e)&&!has(e.id));
        const e=(s.vary?FO.rotate(ok,block,s.shift):ok)[0];
        if(!e){if(!s.optional&&s.rank>=80)changes.push(`${s.role} : aucun mouvement compatible aujourd’hui (matériel ou douleur).`);return;}
        const x=make(e,s);
        if(s.role==='kiné') Object.assign(x,{kineSource:'alignment'},alignSide(e,{source:'alignment',side:track.side}));
        list.push(x);
      });
      // Le protocole reste entier : ses deux exercices de renforcement enchaînés, jamais retirés pour gagner du temps.
      // Jours A et B : sa paire de gainage ; jour C : une paire de hanche, différente à chaque passage.
      function hipPair() {
        if(!hipOn) return [];
        const set=HP.PAIRS[hip.cycle],n=sessionsInStep(p).filter(c=>c.day===day.key&&c.date>=hip.startedAt).length,out=[],fams=new Set(list.map(e=>HP.familyOf(e.id)));
        (day.key==='C'?set.hip[n%set.hip.length]:set.core[day.key]).forEach(m=>{
          const e=fams.has(HP.familyOf(m.ids[0]))?null:m.ids.map(find).find(e=>here(e)&&!has(e.id)&&!out.some(x=>x.id===e.id));
          if(e){fams.add(HP.familyOf(e.id));out.push({...make(e,{role:day.key==='C'?'hanche':'gainage',rank:85,min:2,sets:2,reps:m.reps||e.min,seconds:m.seconds,goal:'injury'}),hip:true});}
        });
        out.forEach((x,i)=>{x.rest=i<out.length-1?20:60;});
        return out;
      }
      function coreSlot(s) {
        if(state.preferences&&state.preferences.coreFinisher===false) return null;
        const e=CORE&&CORE.oldest?CORE.oldest(PT,state,{check,date:check.date,exclude:list.map(x=>x.id),ok:x=>here(x)&&placeOf(x)==='in'}):null;
        return e?{...e,sets:s.sets,minSets:s.min,rank:s.rank,pathwayRole:'gainage',key:false,coreBlock:true}:null;
      }
      if(list.length<4) return null;
      list.sort((x,y)=>(x.pathwayRole==='souffle')-(y.pathwayRole==='souffle'));
      let legNote=null;const weak=athletic&&AP.weakLeg?AP.weakLeg(athletic):null;
      if(weak){const side=AP.sideLabel(weak.side);list.filter(e=>e.unilateral&&!e.sideNote&&['squat','hinge','calf'].includes(e.pattern)).forEach(e=>{e.sideNote=`Commence par la jambe ${side}, puis termine par une série de plus sur la jambe ${side} seule.`;legNote=`Jambe ${side} en retrait : elle commence, et fait une série de plus sur les exercices à une jambe.`;});}
      const warm=hip&&!hip.blocked?Math.max(240,HP.seconds(HP.warmup(PT,PP,state,{now:check.date,check,external:day.key==='B',jumps:list.some(e=>e.impact)}))):300;
      const all=cared?[...care.head.map(e=>({...e,rank:95,minSets:e.sets})),...list,...care.tail.map(e=>({...e,rank:95,minSets:e.sets}))]:list;
      const max=Math.min(minutes||FO.TARGET_MINUTES,Number(state.dossier.answers.maxMinutes)||FO.TARGET_MINUTES);
      const out=FO.fit(PT,state,all.map(e=>heavy&&(e.pattern==='jump'||e.impact)&&e.sets>3?{...e,sets:3}:e),warm,max);
      const exercises=out.exercises.map(({rank,minSets,keep,...e},i,l)=>{if(e.pair&&![l[i-1],l[i+1]].some(x=>x&&x.pair===e.pair)) delete e.pair;return e;});
      const deload=doseIndex(week,4)===3;
      const reasons=[FO.reason(b,{full}),`Étape ${step.id} · ${step.name}, semaine ${week}${week>step.minWeeks?' (consolidation)':''}.`,`${exercises.length} exercices au lieu d’une dizaine, avec plus de séries sur les principaux. Durée réelle : retour au calme et installation compris, d’après tes dernières séances.`,
        ...(deload?['Semaine allégée : moins de séries pour assimiler le travail.']:[]),...(cared?[care.note]:[]),
        ...(pains.some(x=>x.gene)?['Gêne légère (2/10 ou moins) : sauts et sprints gardés, le soin de la zone reste dans la séance.']:[]),
        ...(hip&&!hip.blocked?[`Protocole hanche, semaine ${hip.week} : il fait l’échauffement${exercises.some(e=>e.hip)?`, et ${exercises.filter(e=>e.hip).map(e=>e.name).join(', ')} dans la séance`:''}.${hip.why?` ${hip.why}`:''}`]:[]),
        ...(legNote&&exercises.some(e=>e.sideNote&&e.unilateral)?[legNote]:[]),...step.rules.filter(r=>!/^Semaine 4/.test(r)),...changes];
      return {id:uid(),title:`${step.short} · ${info.name}`,source:'pathway',pathwayId:p.id,pathwayStep:step.id,pathwayWeek:week,pathwayDay:day.key,focus:'muscle',format:'classic',goals:b.order.slice(0,3),fullBody:full,exercises,check,reasons,
        warmupSeconds:warm,estimatedMinutes:FO.minutes(PT,state,exercises,warm),status:'preview',entries:{},createdAt:new Date().toISOString()};
    }
  }

  // Exercice d'alignement du genou (bloc kiné) : le côté concerné en premier, avec une série de plus pour lui.
  function alignSide(e,item) {
    if(!e||!item||item.source!=='alignment'||!item.side) return {};
    const side=item.side==='left'?'gauche':'droite';
    return e.unilateral?{sideNote:`Commence par la jambe ${side}, puis termine par une série de plus sur la jambe ${side} seule : c’est ce genou qui part sur le côté. Genou au-dessus du 2e orteil.`}:{sideNote:`Genou ${side==='gauche'?'gauche':'droit'} au-dessus du 2e orteil tout du long : c’est lui qui part sur le côté.`};
  }
  // Lot 55 : ratio = part des séries faites. Une séance arrêtée avant la moitié ne compte pas pour le passage d'étape
  // (elle garde sa place dans la rotation : pas de séance en plus à rattraper).
  // Lot 59 : mini = séance de 10 min (« pas envie »). Elle tient la routine de la semaine, sans compter pour le passage d'étape.
  function markCompleted(p,{step,week,day,sessionId,date,partial,ratio,mini,trip}) {
    if(p.completed.some(c=>c.sessionId===sessionId)) return p;
    return {...p,completed:[...p.completed,{step,week,day,sessionId,date,partial:!!partial,...(Number.isFinite(ratio)?{ratio:Math.round(ratio*100)/100}:{}),...(mini?{mini:true}:{}),...(mini&&trip?{trip:true}:{})}]};
  }
  function weekStatus(p) {
    const step=stepById(p.step),week=weekOf(p),inStep=sessionsInStep(p);
    const doneThisWeek=inStep.slice(Math.floor(inStep.length/step.days.length)*step.days.length).map(c=>c.day);
    const next=step.days.find(d=>!doneThisWeek.includes(d.key))||step.days[0];
    return {week,minWeeks:step.minWeeks,done:doneThisWeek,next:next.key,sessions:inStep.length,needed:step.minWeeks*step.days.length};
  }

  function latest(p,id) { const list=p.tests[id]||[]; return list[list.length-1]||null; }
  function evaluate(id,record,p) {
    const t=tests[id];
    if(!record) return {ok:false,detail:'Pas encore mesuré.'};
    if(t.unit==='check') return {ok:t.sides?record.left===true&&record.right===true:record.value===true,detail:t.sides?`G ${record.left?'✓':'✗'} · D ${record.right?'✓':'✗'}`:record.value?'Validé':'Pas encore'};
    if(t.unit==='rsa') { const ok=Number(record.last)<=Number(record.best)*1.1; return {ok,detail:`${record.best} s → ${record.last} s (${Math.round((record.last/record.best-1)*100)} %)`}; }
    if(t.track) { const prev=(p.tests[id]||[]).slice(0,-1).pop(); return {ok:true,detail:`${record.value} s${prev?` (avant : ${prev.value} s)`:''}`}; }
    if(!t.sides) return {ok:Number(record.value)>=(t.min||0),detail:`${record.value} ${t.unit}`};
    const l=Number(record.left),r=Number(record.right),hi=Math.max(l,r),lo=Math.min(l,r);
    const gap=hi?Math.round((hi-lo)/hi*100):0;
    const enough=t.lower?true:lo>=(t.min||0);
    return {ok:enough&&gap<=t.gap,gap,detail:`G ${l} · D ${r} ${t.unit==='check'?'':t.unit} · écart ${gap} %`};
  }
  function ladderLevel(p) {
    // Un palier compte quand il est fait ET que le lendemain est calme.
    let level=0;
    for(const rung of ladder){ const entry=p.ladder.filter(x=>x.rung===rung.id).pop(); if(entry&&entry.nextDay==='ok') level=rung.id; else break; }
    return level;
  }
  function gate(PT,state,p) {
    const step=stepById(p.step),status=weekStatus(p);
    const short=sessionsInStep(p).filter(c=>!c.mini&&c.partial&&Number.isFinite(c.ratio)&&c.ratio<.5).length,minis=sessionsInStep(p).filter(c=>c.mini&&!c.trip).length,away=sessionsInStep(p).filter(c=>c.mini&&c.trip).length,full=status.sessions-short-minis-away;
    const criteria=[{id:'volume',label:`Au moins ${step.minWeeks} semaines de séances (${status.needed} séances)`,ok:full>=status.needed,detail:`${full} / ${status.needed}${short?` · ${short} séance${short>1?'s':''} arrêtée${short>1?'s':''} avant la moitié, non comptée${short>1?'s':''}`:''}${minis?` · ${minis} séance${minis>1?'s':''} de 10 min, non comptée${minis>1?'s':''}`:''}${away?` · ${away} en déplacement, non comptée${away>1?'s':''}`:''}`}];
    step.tests.forEach(id=>{
      if(id==='pain'){
        const active=PT.activeSymptoms(state).filter(s=>['knee','ankle','hip','back'].includes(s.region)&&Number(s.severity)>=3);
        const recentWorse=state.sessions.filter(s=>s.pathwayId===p.id).slice(-3).some(s=>s.nextDay==='worse');
        criteria.push({id,label:tests.pain.label,ok:!active.length&&!recentWorse&&!PT.safety(state).blocked,detail:active.length?active.map(s=>`${PT.regions[s.region]} ${s.severity}/10`).join(', '):recentWorse?'Lendemain difficile récent':'Rien de signalé'});
      } else if(id==='ladder'){
        const level=ladderLevel(p);
        criteria.push({id,label:tests.ladder.label,ok:level>=ladder.length,detail:`${level} / ${ladder.length}`});
      } else {
        const r=evaluate(id,latest(p,id),p);
        criteria.push({id,label:tests[id].label,ok:r.ok,detail:r.detail});
      }
    });
    // Lot 55 : une consigne de ton professionnel de santé en cours bloque le passage à l'étape suivante (les sauts y augmentent).
    const r=state.restrictions,now=today();
    if(r&&(r.noImpact||r.noHeavyLegs)&&!(r.until&&r.until<now)) criteria.push({id:'medical',label:'Consigne de ton professionnel de santé levée',ok:false,detail:`${[r.noImpact&&'pas de sauts ni de sprints',r.noHeavyLegs&&'pas de charge lourde sur les jambes'].filter(Boolean).join(', ')}${r.until?` jusqu’au ${Number(r.until.slice(8))}/${r.until.slice(5,7)}`:''} : on attend son feu vert`});
    return {criteria,ready:criteria.every(c=>c.ok),last:p.step===steps.length};
  }
  function advance(p,now=today()) {
    if(p.step>=steps.length) return p;
    return {...p,step:p.step+1,stepStartedAt:now,history:[...p.history,{step:p.step+1,date:now}]};
  }
  // Lot 32 : aller directement à une étape (joueur qui joue déjà en club). Séances, tests et historique gardés.
  function jumpTo(p,step,now=today()) {
    const n=Number(step);
    if(!stepById(n)||n===p.step) return p;
    return {...p,step:n,stepStartedAt:now,history:[...p.history,{step:n,date:now,jump:true}]};
  }
  function stepBack(p,now=today()) {
    if(p.step<=1) return p;
    return {...p,step:p.step-1,stepStartedAt:now,history:[...p.history,{step:p.step-1,date:now,back:true}]};
  }
  function recordTest(p,id,values,now=today()) {
    if(!tests[id]) return p;
    return {...p,tests:{...p.tests,[id]:[...(p.tests[id]||[]),{...values,date:now}].slice(-30)}};
  }
  function recordRung(p,rung,now=today()) {
    return {...p,ladder:[...p.ladder,{rung,date:now,nextDay:null}].slice(-60)};
  }
  function rungFeedback(p,index,nextDay) {
    return {...p,ladder:p.ladder.map((x,i)=>i===index?{...x,nextDay}:x)};
  }

  function validatePathway(v) {
    if(!v) return null;
    if(typeof v!=='object'||typeof v.id!=='string'||!stepById(v.step)) throw new Error('Parcours basket invalide.');
    const arr=x=>Array.isArray(x)?x:[];
    return {id:v.id,startedAt:String(v.startedAt||today()),step:Number(v.step),stepStartedAt:String(v.stepStartedAt||today()),
      completed:arr(v.completed).filter(c=>c&&stepById(c.step)&&typeof c.sessionId==='string').slice(-2000),
      tests:Object.fromEntries(Object.entries(v.tests&&typeof v.tests==='object'?v.tests:{}).filter(([k,list])=>tests[k]&&Array.isArray(list))),
      ladder:arr(v.ladder).filter(x=>x&&ladder.some(r=>r.id===x.rung)),history:arr(v.history)};
  }

  // Séances courtes à la carte : listes fixes, filtrées au lancement par le matériel et les douleurs.
  const quick = [
    {id:'knee-prev',title:'Prévention genoux',minutes:15,icon:'body',ids:[['slant-iso-squat','spanish-squat','wall-sit'],['tke','hip-abduction'],['step-down','split-squat'],['single-bridge','bridge'],['tibialis']]},
    {id:'hips',title:'Mobilité du bassin',minutes:10,icon:'body',ids:[['hip-90-90'],['hip-flexor'],['worlds-greatest'],['pigeon','hip-circles'],['deep-squat-hold','cat']]},
    {id:'ankles',title:'Chevilles réactives',minutes:8,icon:'spark',ids:[['ankle-mob'],['single-leg-eyes','single-leg-stand'],['calf-hold'],['pogo','calf']]},
    {id:'antirot',title:'Gainage anti-rotation',minutes:10,icon:'weight',ids:[['pallof','pallof-cable'],['side-plank'],['bird-dog'],['suitcase-carry','deadbug']]},
    {id:'prematch',title:'Activation avant match',minutes:12,icon:'spark',ids:[['hip-circles'],['monster-walk','hip-abduction'],['wall-drill'],['pogo','calf'],['landing']]},
    {id:'recovery',title:'Récup lendemain de match',minutes:15,icon:'heart',ids:[['bike','march','walk'],['gun-legs'],['cat'],['hip-flexor'],['hamstring'],['calf-stretch'],['breath']]},
    // Départs chronométrés seulement à partir de l'étape 3 du parcours : avant, le premier pas se prépare sans sprint.
    {id:'first-step',title:'Premier pas',minutes:12,icon:'spark',impactFromStep:3,ids:[['wall-drill'],['a-march'],['knee-drive-iso'],['falling-start','split-start','psoas-march'],['psoas-march','single-bridge']]},
    // Vivacité : 15 minutes, jusqu'à 3 fois par semaine ou juste après l'échauffement. Avant l'étape 2, sauts et départs laissent place aux versions isométriques.
    {id:'vivacite',title:'Vivacité',minutes:15,icon:'spark',impactFromStep:2,ids:[['pogo-forward','pogo','soleus-wall-iso'],['reaction-start','hip-open-start','split-start','iso-wall-drive'],['drop-squat','snap-down','miniband-stance'],['shuffle-sprint','lateral-shuffle','miniband-slides','knee-drive-iso'],['pogo-lateral','lateral-hop','calf-hold'],['cut-45-stick','decel-stick','ecc-split-squat']]},
    // Construite depuis le bilan athlétique et les douleurs ; liste générique sans bilan.
    // Lot 43 : d'après Joey Bergles. Isométries qui « tiennent » (tendons du genou et de la cheville), puis « iso puis saut » :
    // une poussée maximale contre une barre bloquée, juste avant un saut, pour qu'il parte plus fort (potentialisation).
    {id:'iso-tendons',title:'Isométrie · tendons',minutes:15,icon:'body',source:'Joey Bergles · 12 Isometric Exercises For Athletes',
      ids:[['hatfield-ankle-iso','split-calf-iso','calf-hold'],['db-wall-sit-heels','slant-iso-squat','wall-sit'],['cossack-iso'],['ffe-split-hold','bb-split-yield','iso-split'],['lateral-stepdown-iso','single-wall-sit'],['ankle-iso-push','soleus-wall-iso']]},
    {id:'explosif',title:'Explosivité · iso puis saut',minutes:20,icon:'spark',impactFromStep:2,source:'Joey Bergles · Explosive Athlete Training',
      ids:[['imtp','iso-split-pull','iso-wall-drive'],['seated-hurdle-jump','seated-box-jump','pause-squat-jump'],['db-jump','pause-squat-jump','vertical-jump'],['ankle-iso-push','hatfield-ankle-iso'],['resisted-pogo','pogo'],['rfd-iso-pull','knee-drive-iso']]},
    // Lot 49 : profil vitesse (sauteur d'élan), d'après Louis Bourlier. Frais, en début de journée ou avant le club : élan, rebonds courts, poussées.
    {id:'detente-vitesse',title:'Détente · profil vitesse',minutes:25,icon:'spark',impactFromStep:2,source:'Louis Bourlier · Préparation Physique',
      ids:[['sprint-20','accel-10'],['approach-jump-1','vertical-jump'],['sl-hop-vertical','single-hop-stick'],['pogo-split','pogo'],['split-iso-ballistic','iso-wall-drive'],['calf-iso-oc-long','hatfield-ankle-iso']]},
    // Lot 49 : le matin, raideur du moyen fessier jusqu'au côté du genou droit. Relâcher la fesse (jamais le genou), tenir, réveiller le moyen fessier.
    {id:'reveil-hanche',title:'Hanche & genou · matin',minutes:12,sets:1,icon:'heart',source:'Squat University, Rehab Science et E3 Rehab',
      ids:[['gun-glutes','foam-glutes'],['lb-90-90','hip-90-90'],['glute-med-wall-iso'],['side-lying-abduction','clamshell'],['iso-split','wall-sit'],['single-bridge','bridge']]},
    {id:'kine',title:'Mon bloc kiné',minutes:15,icon:'heart',ids:[['ankle-mob'],['couch-stretch','hip-flexor'],['spanish-squat','wall-sit'],['calf-hold'],['foot-doming','tibialis'],['active-slr','hamstring']]}
  ];
  function quickPlan(PT,PP,state,id,{minutes=null}={}) {
    const base=quick.find(x=>x.id===id); if(!base) return {error:'Séance introuvable.'};
    const q=minutes?{...base,minutes}:base;
    const safety=PT.safety(state);
    if(safety.blocked) return {error:'Douleur importante ou signe inhabituel : pas de séance. Demande un avis médical.'};
    const check={...state.checkIn,equipment:state.owned,focus:'mobility',format:'classic',minutes:q.minutes,date:today(),guided:1};
    const ctx=PT.context(state,check), all=PT.allExercises(state);
    const noImpact=q.impactFromStep&&(state.pathway?.step||1)<q.impactFromStep;
    const ok=x=>x&&PT.allowed(x,state,check,ctx)&&(!PP||PP.tolerates(x,safety.active))&&!(noImpact&&x.impact);
    const AP=q.id==='kine'?athleticLib():null;
    const kine=AP?AP.kineBlock(state,{day:'all',count:6,pains:safety.active,date:check.date,available:id=>ok(all.find(y=>y.id===id))}):[];
    const exercises=[];
    kine.map(x=>[x.id]).concat(q.ids).forEach(options=>{
      const e=options.map(x=>all.find(y=>y.id===x)).find(x=>ok(x)&&!exercises.some(y=>y.id===x.id));
      if(e) exercises.push({...PT.makePrescription(e,'classic',q.minutes,ctx),sets:q.sets||2,rest:Math.min(e.rest,40),...alignSide(e,kine.find(x=>x.id===e.id))});
    });
    if(exercises[0]&&exercises[0].kind==='cardio'){exercises[0].sets=1;exercises[0].seconds=300;}
    while(PT.estimateSeconds(exercises,'classic')>q.minutes*60&&exercises.length>2) exercises.pop();
    if(!exercises.length) return {error:'Aucun mouvement compatible avec ton matériel et tes douleurs actuelles.'};
    const reasons=['Séance courte à la carte, hors parcours : elle ne fait pas avancer ton programme.'];
    if(kine.length) reasons.push(`Construite depuis ton bilan : ${[...new Set(kine.map(x=>x.why))].join(', ')}. Elle ne remplace pas l’avis d’un kiné.`);
    if(noImpact) reasons.push('Pas de départ chronométré avant l’étape 3 du parcours : on prépare le premier pas sans sprint.');
    if(q.id==='iso-tendons') reasons.push('Isométries tenues : on reste dans la position, talon haut, sans laisser descendre. Ça tremble : c’est le signe que ça travaille.');
    if(q.id==='reveil-hanche') reasons.push('Au réveil, 12 minutes, un tour : on relâche la fesse, on tient des positions qui calment le genou, on réveille le moyen fessier. Pistolet et rouleau jamais sur le côté du genou.','Raideur qui dure plus de 30 minutes, douleur la nuit, genou qui gonfle ou qui bloque : montre-le à un kiné.');
    if(q.id==='detente-vitesse') reasons.push('Ton profil : sauteur d’élan. Appuis courts, élan transformé en hauteur. 30 à 40 sauts au plus, arrête dès que tu t’écrases au sol.');
    if(q.id==='explosif') reasons.push('Par paires : d’abord pousser ou tirer de toutes tes forces contre une charge qui ne bouge pas, puis sauter tout de suite. Le saut part plus fort.');
    if(q.source) reasons.push(`D’après ${q.source}.`);
    return groupByPlace(PT,state,{id:uid(),title:q.title,source:'quick',focus:'mobility',format:'classic',exercises,check,reasons,warmupSeconds:q.id==='recovery'?0:120,estimatedMinutes:q.minutes,status:'preview',entries:{},createdAt:new Date().toISOString()},{pull:()=>true});
  }

  return {steps,tests,ladder,quick,group,groupByPlace,placeOf,withVivacite,courtAway,stepById,create,weekOf,weekStatus,sessionPlan,sessionPlanCore,markCompleted,latest,evaluate,gate,advance,jumpTo,stepBack,primers,DEFAULT_MINUTES,recordTest,recordRung,rungFeedback,ladderLevel,validatePathway,quickPlan,parseDose};
});
