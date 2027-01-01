# Rehaab — direction sportive

## Atmosphère
Application de training, dense et visuelle. Charbon neutre, photographie sportive, titres condensés inclinés. Les références du dossier `ui inspiration-fonction` priment sur les recettes de landing page : pas de longs chapitres marketing, pas de statistiques inventées, pas de défilement bloqué.

## Palette
- Canvas #111212, surfaces #1b1d1c, relief #272a28.
- Texte #f6f7f2, secondaire #a9afaa, séparateurs #ffffff0d.
- Accent lime #c3e65a : actions, sélection, progression. Danger réservé aux erreurs réelles.

## Système photo
- Photos prises sur le web (Pexels, YouTube pour les démos), hommes uniquement, même en arrière-plan ; dans le doute, refusées. Sources dans `media/ui/SOURCES.json`.
- Étalonnage commun (sharp : saturation 0,88, contraste 0,94, WebP), recadrage 960×600 pour les tuiles, 720×960 pour la carte joueur.
- Voile sombre en dégradé sur chaque photo pour garder le texte lisible (AA) ; repli sur le fond charbon si l'image manque.
- Accueil : la séance du jour en grande photo, une seule grande action ; coach en ligne compacte ; QI et carte joueur en tuiles côte à côte. Plan (lot 69) : un seul écran « Mon programme », trois onglets (Ma semaine, Mon étape, Réglages) ; la semaine est une liste de sept lignes, le jour ouvert montre les exercices, les séries et la charge. Ne pas recréer d'écran de planning ou de réglages à part. « Moi » : carte joueur (poste, profil, qualités en 3 niveaux tirées des tests et réponses, jamais de note inventée).

## Typographie
- Barlow Condensed 700/800 italic : titres sportifs, 2 lignes maximum sur l'accueil.
- Cabinet Grotesk 400/500/700 : interface et formulaires.
- Chiffres tabulaires pour chronos et résultats.
- Titres fluides avec clamp ; contrôles et texte courant 14–16 px.

## Composants et interactions
Grande carte de séance photographique, rail de séances, calendrier sélectionnable, reprise avec progression réelle, filtres rapides et carte musculaire face/dos. Démonstrations visibles dans le programme, repos et exercice suivant pendant la séance. Consignes détaillées à la demande.
Boutons d'au moins 44 px, focus visible, pression scale(.98), retour immédiat. Nav flottante ; panneau de saisie natif dialog. Aucun bouton factice.

## Layout
Mobile en premier, grille dense. Deux petites colonnes réservées aux contrôles et mesures ; cartes de contenu en une colonne sur petit écran. Bureau : 1080 px maximum. Aucune zone vide dans les grilles. Démonstrations (vidéos, positions) affichées entièrement à leur ratio, sur fond sombre. Vignettes et cartes : image fixe plein cadre recadrée (poster de la démo), jamais de vidéo ni de fond clair. Aucune image générée par IA : un mouvement sans démo réelle garde son icône et ses consignes.

## Mouvement
Courbe cubic-bezier(.23,1,.32,1), pression 140 ms, entrées 240 ms, cascade 40 ms. Changement d’écran par View Transitions (motion.css) : glissement de 32 px dans le sens de la navigation (onglet à droite ou écran ouvert = vers l’avant, retour = vers l’arrière), 280 ms en entrée, 180 ms en sortie ; la barre du bas et l’en-tête ne bougent pas. Barre du bas : une seule pastille citron qui glisse vers l’onglet actif (ralenti exponentiel 420 ms, sans rebond), la barre garde transform:none (bug iOS 26). Pression : scale(.97) sur les boutons, .985 sur les grandes cartes. Barres et anneaux de progression se remplissent à l’apparition. Toute nouvelle animation va dans motion.css et reste sous 450 ms. GSAP ScrollTrigger pour les apparitions du contenu uniquement. Nettoyage au démontage. Aucun mouvement imposé pendant les entrées clavier. Respect de prefers-reduced-motion.
Vidéos réservées à la présentation d'un exercice (bibliothèque dépliée, séance en direct) ; aucune vidéo dans les cartes et vignettes. Lecteurs muets, playsInline, autoplay, loop ; pause hors écran et onglet masqué. Échec : repli vers les positions exactes disponibles, sinon consignes explicites. Ne jamais substituer une variante différente à une démonstration manquante.

## Feuille de match (lot 21, 23/10/2026)
Brief : `~/.claude/skills/design-scout/bibliotheque/app-mobile-fitness-rehaab-2026-10-23.md`. Styles dans `scoreboard.css` (chargé avant `motion.css`).
- Un chiffre géant par écran : Barlow Condensed 800 italique, chiffres tabulaires, clamp(5.25rem, 27vw, 7.25rem), aligné à gauche, libellé en capitales 11–12 px dessous. Valeurs secondaires grisées (#5d625e), comme un score perdant.
- Chrono : jauge horizontale de 4 px qui se vide, plus de cadran.
- Citron en aplat seulement aux moments forts : exercice en cours dans « Ta séance » (bande pleine largeur, texte #111212) et fin de séance (écran citron, « Bien joué. » qui déborde du cadre). Ailleurs, citron sur les actions.
- Haut d'écran teinté par la phase (citron en travail, bleu #8fc3ff en repos), qui fond vers le charbon.
- Lecteur (lot 58) : une seule page, sans défilement dès 320×568. Dans l'ordre : vidéo pleine largeur, nom, chiffre géant, consigne courte (avertissement de sécurité avant le chiffre). Dock fixe : ce qui reste, commandes, bouton principal « Fait » toujours visible. Étapes, conseils et liste « Ta séance » dans la feuille « Consignes ». Au repos : vidéo et objectif du prochain exercice. Lot 63 : la vidéo est toujours le plus grand bloc ; l'en-tête est posé dessus, les commandes sont sur la ligne de « Fait » ; la charge se choisit dans une bande de paliers, sans texte.
- À ne pas faire : orange ballon et interface de jeu vidéo (territoire HomeCourt), tuiles de stats toutes de même taille, confettis ou lueurs.

## Vérification
Parcours à 320/390/1440 px, lecture réelle des vidéos, pause/reprise, séries et historique persistés, filtres musculaires clavier, création de séance sans perdre un brouillon actif, erreurs médias, mode hors connexion. Les nouveaux comptes doivent restaurer les données réelles, isoler les utilisateurs et refuser les conflits de synchronisation.
