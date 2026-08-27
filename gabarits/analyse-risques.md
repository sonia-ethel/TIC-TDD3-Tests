# Analyse de risques — PretLab

Une ligne par comportement du système. La criticité et la probabilité guident votre priorisation : ce sont elles qui justifient l'ordre dans lequel vous testez, et ce que vous renoncez à tester.

| Comportement | Que se passe-t-il s'il casse ? | Criticité (1-5) | Probabilité d'être déjà cassé (1-5) | Priorité | Testé ? |
| --- | --- | --- | --- | --- | --- |
| Quota de 3 prêts simultanés par emprunteur | Un emprunteur sort plus de matériel que prévu, du stock devient indisponible pour d'autres | 4 | 5 | Haute | Non |
| Matériel prêté, en réparation ou perdu ne peut pas être emprunté | Du matériel censé être indisponible (notamment perdu) est réemprunté, incohérence d'inventaire | 4 | 5 | Haute | Non |
| Un retour ne peut être validé qu'une seule fois | Pénalités comptées en double, état du matériel faussé, historique de prêt incohérent | 5 | 5 | Haute | Non |
| Un emprunteur prioritaire ne peut pas avoir de pénalité négative | Le score de pénalité d'un emprunteur diminue au lieu d'augmenter, confiance dans les pénalités affichées | 4 | 5 | Haute | Non |
| Les samedis et dimanches ne comptent jamais comme jours de retard | Pénalité facturée pour un jour de weekend qui ne devrait rien coûter | 3 | 4 | Haute | Non |
| Aucune pénalité si rendu le jour même de l'échéance, quelle que soit l'heure | Un retour dans les temps est compté en retard à cause de l'heure, pénalité injustifiée | 3 | 4 | Haute | Non |
| Durée max d'emprunt selon la fragilité (7j / 30j) | Un emprunt dépasse la durée prévue sans être bloqué, matériel indisponible plus longtemps que prévu | 3 | 2 | Moyenne | Non |
| Blocage d'un emprunteur au-delà de 50 points de pénalité | Un emprunteur qui devrait être bloqué peut quand même emprunter, ou l'inverse | 4 | 2 | Moyenne | Non |
| Déclaration de perte au-delà de 30 jours de retard (forfait 100 points) | Un matériel n'est jamais déclaré perdu alors qu'il devrait l'être, ou l'inverse | 4 | 2 | Moyenne | Non |
| Interaction entre les 2 jours de grâce prioritaire et le seuil de perte à 30 jours | Ambiguïté métier : on ne sait pas si la grâce doit aussi décaler le seuil de déclaration de perte | 3 | 3 | Moyenne | Non |

## Ce que nous avons décidé de ne pas tester

| Comportement écarté | Pourquoi |
| --- | --- |
| Génération de l'identifiant du prêt (`PR-<n>`) | Aucune suppression de prêt n'existe dans le code actuel, donc aucun risque de collision d'id identifié pour l'instant |
| Filtrage de `GET /materiels?etat=...` | Repose sur un simple `filter()` avec égalité stricte, comportement trivial qu'un test ne peut quasiment pas faire échouer utilement |
| Gestion des erreurs triviales (emprunteur, matériel ou prêt inconnu) | Retourne immédiatement une erreur explicite (`ErreurPret`), logique simple à faible risque |
| Branche `materiel.etat === 'reparation'` dans `rendre()` | Aucun chemin d'exécution identifié dans le fonctionnement actuel n'atteint cette branche, semble être du code mort |