# PretLab — Tests & qualité d'une API existante

Projet ETNA (module TIC-TDD3) : une API Node.js de gestion de prêts de matériel existe déjà, fonctionne, et n'a aucun test. L'objectif n'est pas de la réécrire, mais de décider ce qui mérite d'être testé, écrire les tests, et vérifier trois rumeurs remontées par le service d'exploitation. Le code de l'application se trouve dans `base-de-code/` (voir son propre README pour les routes et les règles métier détaillées).

## Démarche

1. **Analyse de risques** (`gabarits/analyse-risques.md`) : identification des règles métier les plus critiques (quota de prêts, durée selon la fragilité du matériel, pénalités de retard, blocage d'un emprunteur) et des trois rumeurs à vérifier.
2. **Conception des cas de test** (`gabarits/plan-de-test.md`) : partitionnement en classes d'équivalence (par exemple les trois états "déjà prêté / en réparation / perdu" pour un matériel indisponible), puis valeurs limites (par exemple 49, 50 et 51 points de pénalité) — les frontières sont justement là où la majorité des écarts ont été trouvés.
3. **Écriture des tests** (`base-de-code/test/`) avec Jest, puis mesure de la couverture de code.
4. **Extension en TDD strict** : ajout d'une fonctionnalité de prolongation de prêt, test écrit avant le code.

## Résultat

28 tests, dont **6 échecs volontairement documentés** dans `gabarits/journal-ecarts.md` — pas des erreurs de test, mais des écarts réels confirmés entre le code et la règle métier : un emprunteur peut dépasser le quota de prêts actifs, un prêt peut être rendu deux fois, les jours de retard ne sont pas toujours comptés correctement selon les jours ouvrés, et la grâce accordée à un emprunteur prioritaire peut produire une pénalité négative. Une ambiguïté entre deux règles métier a aussi été identifiée et documentée sans être arbitrée à la place du service matériel.

Couverture finale : plus de 95 % des instructions, 88 % des branches. Le détail (pourquoi chaque ligne non couverte est écartée en connaissance de cause, et ce que la couverture ne prouve pas) est dans `gabarits/note-strategie.md`.

## Lancer les tests

```bash
cd base-de-code
npm install
npm test               # 22 verts, 6 rouges attendus (écarts documentés)
npm run test:coverage
```

## Outils

Node.js, Express, Jest.

## 🔗 Perspective Embarqué & Robotique

Un robot ou un système embarqué exécute en continu des règles de décision très proches de celles testées ici : des seuils (une distance, une charge, une durée), des cas limites (juste avant/juste après une valeur critique) et des états exclusifs (disponible/occupé/en panne). La méthode employée — partitionner les cas possibles en catégories, puis tester systématiquement les valeurs limites plutôt que des exemples choisis au hasard — est exactement celle qu'on applique pour vérifier qu'un capteur ou un actionneur réagit correctement aux cas limites, là où une erreur n'est pas qu'un bug mais peut avoir une conséquence physique. Ce projet m'a aussi appris à documenter honnêtement ce qu'une suite de tests ne garantit pas, une discipline indispensable avant de faire confiance à un système qui agit dans le monde réel.
