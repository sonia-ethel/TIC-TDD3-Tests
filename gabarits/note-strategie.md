# Note de stratégie de test — PretLab
 
## Comment lancer la suite
 
```
npm install
npm test
```
 
La suite doit afficher **28 tests** au total : **22 réussis (verts)** et **6 échoués (rouges)**. Les 6 échecs sont attendus et documentés dans `journal-ecarts.md` : ce sont des écarts entre le code et la règle métier, pas des erreurs dans les tests eux-mêmes. Si le compte affiché diffère de ce total, quelque chose a changé côté code applicatif ou côté tests depuis la rédaction de cette note.
 
Pour mesurer la couverture :
```
npm run test:coverage
```
 
## Ce que nous avons testé, et pourquoi
 
Les 10 comportements identifiés dans l'analyse de risques comme priorité haute ou moyenne, plus la nouvelle fonctionnalité de prolongation développée en TDD strict (étape 4). Le choix de ce qui mérite d'être testé découle directement de l'analyse de risques initiale : priorité aux règles dont la violation a le plus fort impact (perte de matériel, iniquité entre emprunteurs) et/ou dont on avait une raison concrète de douter (les 3 rumeurs remontées par l'exploitation).
 
Deux techniques structurent la construction des cas de test :
- le **partitionnement en classes d'équivalence** : tester un représentant de chaque catégorie censée produire le même effet (par exemple les 3 états `prete`, `reparation` et `perdu` pour "matériel indisponible"), plutôt que d'empiler des cas redondants ;
- les **valeurs limites** : tester juste en dessous, exactement à la limite, et juste au-dessus d'un seuil (par exemple 49, 50 et 51 points de pénalité), parce que c'est aux frontières que le code casse le plus souvent, et c'est effectivement là que 6 des écarts documentés ont été trouvés.
Pour l'étape 4 (prolongation), le même principe a été appliqué à un cas plus délicat : construire un test qui isole une seule contrainte à la fois, sans en déclencher une autre par accident. Par exemple, le test de la durée totale maximale (matériel fragile, prêt initial de 5 jours, prolongation demandée de 3 jours) a été construit précisément pour rester sous la limite "prolongation ne dépasse pas la durée initiale" (3 ≤ 5), afin d'être certaine que l'échec observé provient bien de la contrainte de durée max, et d'aucune autre.
 
## Ce que nous avons écarté, et pourquoi
 
- **Les erreurs triviales** (emprunteur, matériel ou prêt inconnu, y compris dans la nouvelle méthode `prolonger()`) : ce sont de simples `if (!x) throw`, sans logique métier à proprement parler. Impact et probabilité d'un écart jugés faibles dans l'analyse de risques initiale, et ce choix a été gardé cohérent tout au long du projet, y compris pour la fonctionnalité ajoutée en TDD.
- **Le comportement précis du `catch` dans `rendre()`** : filet défensif, dont aucun scénario métier réaliste ne permet de le déclencher avec les données actuelles (il faudrait que `calculerPenalite` lève une erreur, ce qu'elle ne fait jamais avec des dates valides).
- **Toute combinaison exhaustive de règles** (tester toutes les combinaisons possibles entre fragilité, pénalités, quota, état du matériel, réservation, en même temps) : le partitionnement en classes d'équivalence rend cette exhaustivité inutile, chaque règle est déjà testée isolément avec un cas représentatif.
- **Une deuxième lecture de l'ambiguïté grâce prioritaire / seuil de perte** : plutôt que de choisir arbitrairement laquelle des deux interprétations est correcte, on a préféré documenter le comportement actuel sans le trancher (voir section suivante).
## Ce que notre suite ne garantit pas
 
Les angles morts assumés, à ne pas croire protégés par cette suite :
 
- **Les erreurs triviales** ne sont couvertes par aucun test : si `emprunter()`, `rendre()` ou `prolonger()` se comportaient mal avec un login, une référence de matériel ou un identifiant de prêt inconnus, la suite ne le détecterait pas.
- **Le comportement défensif** (`catch` de `rendre()`, branche `materiel.etat === 'reparation'` dans `rendre()`) est suspecté mort d'après la couverture, mais ce n'est pas formellement prouvé. Un lecteur ne doit pas croire cette zone testée ni sûre.
- **L'ambiguïté grâce prioritaire / seuil de perte n'est pas résolue.** Le code applique la grâce avant de comparer au seuil de perte (32 jours de retard bruts pour un prioritaire donnent 60 points, pas le forfait de 100). Un test de caractérisation documente ce comportement, il ne prouve pas que c'est la bonne réponse métier. Un lecteur ne doit pas lire "test vert" comme "conforme à la règle" sur ce point précis.
- **Aucune garantie de non-régression au-delà de ce qui est testé explicitement.** Par exemple, un enchaînement complet emprunt puis prolongation puis retour puis nouvel emprunt sur le même matériel n'est pas testé bout en bout.
- **Aucun test de performance, de concurrence, ni de validation stricte des types d'entrée** (une date malformée passée à `emprunter()` ou `prolonger()`, par exemple) : hors périmètre du module.
## Ce que la couverture dit, et ne dit pas
 
Couverture globale finale (après l'étape 4) : **95,86% instructions, 88% branches, 100% fonctions, 95,58% lignes.**
 
**Détail par fichier :**
 
`penalites.js` : 100% lignes, 91,66% branches. Une seule ligne de branche non couverte, ligne 34 (`const opts = options || {};`) : le cas où `calculerPenalite` serait appelée sans argument `options` n'est jamais testé, volontairement, car ce cas est trivial et non prévu dans l'usage réel de la fonction (toujours appelée avec un objet `options` explicite dans `prets.js`).
 
`prets.js` : 95,04% instructions, 86,84% branches, 94,64% lignes. Six lignes non couvertes, chacune justifiée :
- lignes 40 et 45 : les erreurs triviales `emprunteur inconnu` et `matériel inconnu` dans `emprunter()`, écartées du plan de test dès l'analyse de risques ;
- ligne 89 : l'erreur triviale `prêt inconnu` dans `rendre()`, même famille ;
- ligne 102 : le `catch` de `rendre()`, filet défensif jamais déclenché ;
- ligne 110 : la branche `materiel.etat === 'reparation'` dans `rendre()`, qui ne fait que réaffecter le même état, comportement suspecté mort ;
- ligne 121 : l'erreur triviale `prêt inconnu` dans la nouvelle méthode `prolonger()` (étape 4), écartée pour la même raison que les trois premières, par cohérence avec le choix initial.
**Ce que ce pourcentage prouve** : chaque ligne comptée a été exécutée au moins une fois par la suite. C'est un signal fiable dans un sens : une ligne non couverte n'a jamais été vérifiée du tout.
 
**Ce que ce pourcentage ne prouve pas** : qu'une ligne est *correcte*. Passer sur une ligne ne garantit pas que le résultat qu'elle produit a été comparé à la bonne valeur attendue. La preuve la plus parlante dans cette suite : `penalites.js` est couvert à 100% en lignes, et pourtant contient 3 des 6 écarts documentés (grâce prioritaire sans plancher à 0, jours ouvrés mal comptés, comparaison d'horodatages au lieu de dates calendaires). La couverture seule ne les aurait jamais révélés : seule la confrontation systématique entre le résultat obtenu et la règle métier écrite les a trouvés. La couverture mesure l'exécution du code, pas sa justesse par rapport à la règle métier.
 
## Si nous avions eu deux fois plus de temps
 
- Faire trancher par le service matériel l'ambiguïté grâce prioritaire / seuil de perte, puis remplacer le test de caractérisation actuel par un vrai test de conformité une fois la règle précisée.
- Tester les erreurs triviales et les chemins défensifs actuellement écartés, pour confirmer ou infirmer formellement qu'ils sont bien morts (plutôt que suspectés).
- Ajouter des tests d'intégration bout en bout plus longs : plusieurs emprunts, retours et prolongations enchaînés sur le même matériel et le même emprunteur, pour détecter d'éventuelles interactions non couvertes par des tests isolés.
- Tester la validation des entrées (dates malformées, durées négatives ou nulles), actuellement hors périmètre du module.
- Écrire les tests bonus sur `scripts/sauvegarde.sh`.