# Journal des écarts — PretLab

Un écart est une différence entre la **règle métier annoncée** et le **comportement réel** du code. Décrivez-le assez précisément pour qu'un tiers puisse le reproduire sans vous.

| ID | Règle métier concernée | Entrée | Attendu | Obtenu | Test qui le démontre | Gravité |
| --- | --- | --- | --- | --- | --- | --- |
| E-001 | Un emprunteur ne peut pas détenir plus de 3 prêts simultanés | Emprunteur avec déjà 3 prêts actifs (matériels disponibles distincts), tentative d'un 4ᵉ emprunt | Rejet de la demande, `ErreurPret` levée (quota atteint) | Le 4ᵉ prêt est créé sans erreur, l'emprunteur se retrouve avec 4 prêts actifs simultanés | `test/prets.test.js` › "un emprunteur ne peut pas dépasser 3 prêts simultanés" | Haute (criticité 4/5 dans l'analyse de risques) |
| E-002 | Un matériel déjà prêté, en réparation ou perdu ne peut pas être emprunté | Matériel à l'état "perdu", tentative d'emprunt par un emprunteur valide | Rejet de la demande, `ErreurPret` levée (INDISPONIBLE) | Le prêt est créé sans erreur, le matériel perdu est ré-emprunté | `test/prets.test.js` › "un matériel dans l'état "perdu" ne peut pas être emprunté" | Haute (criticité 4/5 dans l'analyse de risques) |
| E-003 | Un emprunteur prioritaire bénéficie de 2 jours de grâce (la pénalité ne doit jamais être négative) | Échéance lundi 31/08/2026, retour mardi 01/09/2026 (1 jour ouvré de retard), emprunteur prioritaire | Pénalité ≥ 0 | Pénalité = -2 | `test/penalites.test.js` › "un emprunteur prioritaire en retard de 1 jour ouvré ne doit jamais avoir une pénalité négative" | Haute (criticité 4/5 dans l'analyse de risques) |
| E-004 | Un retour ne peut être validé qu'une seule fois | Prêt rendu une première fois avec succès, puis un second appel `rendre()` sur le même id | Rejet du second appel, `ErreurPret` levée | Le second appel réussit sans erreur, aucune protection contre un double retour | `test/prets.test.js` › "un même prêt ne peut pas être rendu deux fois" | Haute (criticité 5/5 dans l'analyse de risques) |
| E-005 | Les samedis et dimanches ne comptent pas comme jours de retard | Échéance vendredi 28/08/2026, retour samedi 29/08/2026, emprunteur non prioritaire | Pénalité = 0 (le seul jour de retard est un jour de weekend) | Pénalité = 2 | `test/penalites.test.js` › "un retour le samedi suivant une échéance le vendredi ne doit générer aucune pénalité" | Haute (criticité 3/5 dans l'analyse de risques) |
| E-006 | Aucune pénalité si le matériel est rendu au plus tard le jour de l'échéance | Échéance vendredi 28/08/2026 à minuit, retour le même jour à 18h, non prioritaire | Pénalité = 0 | Pénalité = 2 | `test/penalites.test.js` › "un retour le jour même de l'échéance ne doit générer aucune pénalité, peu importe l'heure" | Haute (criticité 3/5 dans l'analyse de risques) |




## Remontées de l'exploitation

Les trois observations du service d'exploitation : confirmées, infirmées ou non concluantes.

| Remontée | Verdict | Preuve |
| --- | --- | --- |
| Quota de prêts dépassable | Confirmée | E-001 |
| Pénalité bizarre pour un prioritaire | Non conclusif pour l'instant | Hypothèse identifiée à la lecture de `penalites.js`, pas encore prouvée par un test |
| Retour validable deux fois | Non conclusif pour l'instant | Hypothèse identifiée à la lecture de `prets.js`, pas encore prouvée par un test |
| Pénalité bizarre pour un prioritaire | Confirmée | E-003 |
| Retour validable deux fois | Confirmée | E-004 |


## Comportements testés et confirmés conformes (aucun écart)

| Comportement | Test |
| --- | --- |
| Durée max d'emprunt selon la fragilité (7j fragile / 30j standard) | `test/prets.test.js` › "durée maximale selon la fragilité" |
| locage d'un emprunteur au-delà de 50 points de pénalité | 3 tests verts. penalites > 50 est le bon opérateur : "plus de 50" exclut 50 pile.|
| Déclaration de perte au-delà de 30 jours de retard (forfait 100 pts) | 3 tests verts. retard > 30 est le bon opérateur : "au-delà de 30" exclut 30 pile (29→58 pts, 30→60 pts, 31→forfait 100).|
| Interaction entre les 2 jours de grâce prioritaire et le seuil de perte à 30 jours |