# Plan de test — PretLab

## Partitionnement en classes d'équivalence

| Fonction / entrée | Classe d'équivalence | Représentant choisi | Comportement attendu |
| --- | --- | --- | --- |
| emprunter / état du matériel | disponible | RPI-014 | Prêt créé, matériel passe à "prete" |
| emprunter / état du matériel | déjà prêté | RPI-015 | Refusé, code INDISPONIBLE |
| emprunter / état du matériel | en réparation | OSC-002 | Refusé, code INDISPONIBLE |
| emprunter / état du matériel | perdu | SWI-022 | Refusé, code INDISPONIBLE (attendu métier, absent du code actuel) |
| emprunter / fragilité + durée | fragile, durée ≤ 7j | CAM-003, durée 5 | Prêt créé |
| emprunter / fragilité + durée | fragile, durée > 7j | CAM-003, durée 10 | Refusé, code DUREE_INVALIDE |
| emprunter / fragilité + durée | standard, durée ≤ 30j | SWI-021, durée 20 | Prêt créé |
| emprunter / fragilité + durée | standard, durée > 30j | SWI-021, durée 40 | Refusé, code DUREE_INVALIDE |
| emprunter / pénalités emprunteur | ≤ 50 points | martin_a (0) | Prêt créé |
| emprunter / pénalités emprunteur | > 50 points | nguyen_c (52) | Refusé, code BLOQUE |
| rendre / statut du prêt | actif, jamais rendu | prêt fraîchement créé | Pénalité calculée, matériel repasse disponible (sauf perte) |
| rendre / statut du prêt | déjà rendu | même prêt rappelé une 2ᵉ fois | Devrait être refusé (attendu métier, absent du code actuel) |
| calculerPenalite / retour vs échéance | rendu avant l'échéance | échéance J+10, retour J+5 | Pénalité 0 |
| calculerPenalite / retour vs échéance | rendu exactement le jour de l'échéance | même date | Pénalité 0 |
| calculerPenalite / retour vs échéance | retard en semaine uniquement | échéance lundi, retour mercredi | Pénalité = 2 × nb jours ouvrés |
| calculerPenalite / retour vs échéance | retard incluant un weekend | échéance vendredi, retour lundi suivant | Seuls les jours ouvrés doivent être comptés |
| calculerPenalite / retour vs échéance | retard > 30 jours | échéance J, retour J+35 | Pénalité forfaitaire 100 |
| calculerPenalite / statut prioritaire | prioritaire | kessler_d | Grâce de 2 jours appliquée, jamais négative |
| calculerPenalite / statut prioritaire | non prioritaire | martin_a | Pas de grâce appliquée |

## Valeurs limites

| Frontière | Valeur - | Valeur exacte | Valeur + | Comportement attendu de chaque côté |
| --- | --- | --- | --- | --- |
| Prêts déjà actifs avant une nouvelle demande (max 3 simultanés) | 1 actif (→ total 2) | 2 actifs (→ total 3) | 3 actifs (→ total 4) | -/exacte : accepté ; + : refusé (le code accepte à tort) |
| Durée d'emprunt, matériel fragile (max 7j) | 6 jours | 7 jours | 8 jours | -/exacte : accepté ; + : refusé |
| Durée d'emprunt, matériel standard (max 30j) | 29 jours | 30 jours | 31 jours | -/exacte : accepté ; + : refusé |
| Pénalités de l'emprunteur (blocage au-delà de 50) | 49 points | 50 points | 51 points | -/exacte : autorisé ; + : refusé (fixture dédiée nécessaire) |
| Retard par rapport à l'échéance, même jour | veille de l'échéance | jour même, même heure | jour même, heure plus tardive | pénalité 0 dans les 3 cas (attendu ; le code compare des timestamps complets) |
| Retard ouvré autour d'un weekend (échéance un vendredi) | retour le vendredi | retour le samedi | retour le lundi suivant | -: 0 ; exacte (samedi) : 0 attendu mais le code compte 1 jour à tort ; + (lundi) : 1 jour ouvré |
| Seuil de perte (30 jours de retard) | 29 jours | 30 jours | 31 jours | -/exacte : pénalité normale (retard×2) ; + : forfait 100, matériel perdu |
| Grâce prioritaire vs retard (2 jours de grâce) | 1 jour de retard ouvré | 2 jours de retard ouvré | 3 jours de retard ouvré | -/exacte : pénalité 0 (jamais négative) ; + : (retard-2)×2 |

## Couverture de chemins

Mesurée avec `npm run test:coverage` (Jest/Istanbul) sur la suite finale de 23 tests.

| Fonction | Chemins identifiés | Chemins couverts | Chemins non atteints | Ce que révèle un chemin non atteint |
| --- | --- | --- | --- | --- |
| `emprunter()` (src/prets.js) | emprunteur inconnu, matériel inconnu, matériel indisponible (prêté/réparation/perdu), emprunteur bloqué (>50 pts), quota atteint (>3 prêts actifs), durée > durée max, chemin nominal | matériel indisponible, emprunteur bloqué, quota atteint (throw réellement déclenché), durée > durée max, chemin nominal | emprunteur inconnu, matériel inconnu | Écartés volontairement dans l'analyse de risques (erreurs triviales, faible impact/probabilité) ; la couverture confirme que ce choix n'a pas été oublié |
| `rendre()` (src/prets.js) | prêt inconnu, retour ≤ échéance (pas de pénalité), pénalité ≥ 100 → matériel "perdu", branche `materiel.etat === 'reparation'`, chemin nominal (redevient "disponible") | retour ≤ échéance, pénalité ≥ 100 → "perdu", chemin nominal "disponible" | prêt inconnu (écarté) ; branche "reparation" | La branche "reparation" reste inatteignable même en cherchant à la couvrir délibérément : confirme qu'il s'agit très probablement de code mort |
| `calculerPenalite()` (src/penalites.js) | retour ≤ échéance → 0, retard normal, retard > seuil de perte → forfait, grâce prioritaire, interaction grâce/seuil (ambiguïté), appel sans `options` | tous les chemins ci-contre sauf le dernier | appel sans argument `options` | Cas trivial (comportement par défaut), aucun impact identifié, laissé de côté |

**Couverture globale mesurée** : `penalites.js` 100% lignes / 91,66% branches ; `prets.js` 91,07% lignes / 83,33% branches ; ensemble 90,19% lignes / 86,11% branches.