'use strict';

const { RegistrePrets, ErreurPret } = require('../src/prets');

function creerRegistreTest() {
  const materiels = [
    { reference: 'MAT-1', libelle: 'Materiel test 1', fragile: false, etat: 'disponible' },
    { reference: 'MAT-2', libelle: 'Materiel test 2', fragile: false, etat: 'disponible' },
    { reference: 'MAT-3', libelle: 'Materiel test 3', fragile: false, etat: 'disponible' },
    { reference: 'MAT-4', libelle: 'Materiel test 4', fragile: false, etat: 'disponible' },
  ];
  const emprunteurs = [
    { login: 'test_user', nom: 'Test User', penalites: 0, prioritaire: false },
  ];
  return new RegistrePrets(materiels, emprunteurs);
}

describe('RegistrePrets.emprunter - quota de prêts simultanés', () => {
  test('un emprunteur ne peut pas dépasser 3 prêts simultanés', () => {
    const registre = creerRegistreTest();
    const dateDebut = '2026-09-01T00:00:00.000Z';

    registre.emprunter('test_user', 'MAT-1', 5, dateDebut);
    registre.emprunter('test_user', 'MAT-2', 5, dateDebut);
    registre.emprunter('test_user', 'MAT-3', 5, dateDebut);

    expect(() => {
      registre.emprunter('test_user', 'MAT-4', 5, dateDebut);
    }).toThrow(ErreurPret);
  });
});

describe('RegistrePrets.emprunter - disponibilité du matériel', () => {
  test.each([
    ['prete'],
    ['reparation'],
    ['perdu'],
  ])('un matériel dans l\'état "%s" ne peut pas être emprunté', (etat) => {
    const materiels = [
      { reference: 'MAT-X', libelle: 'Materiel test', fragile: false, etat },
    ];
    const emprunteurs = [
      { login: 'test_user', nom: 'Test User', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    expect(() => {
      registre.emprunter('test_user', 'MAT-X', 5, '2026-09-01T00:00:00.000Z');
    }).toThrow(ErreurPret);
  });
});

describe('RegistrePrets.rendre - double validation de retour', () => {
  test('un même prêt ne peut pas être rendu deux fois', () => {
    const materiels = [
      { reference: 'MAT-Y', libelle: 'Materiel test', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'test_user', nom: 'Test User', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    const pret = registre.emprunter('test_user', 'MAT-Y', 5, '2026-09-01T00:00:00.000Z');
    registre.rendre(pret.id, '2026-09-01T00:00:00.000Z'); // premier retour, accepté normalement

    expect(() => {
      registre.rendre(pret.id, '2026-09-01T00:00:00.000Z');
    }).toThrow(ErreurPret);
  });
});

describe('RegistrePrets.emprunter - durée maximale selon la fragilité', () => {
  test.each([
    [6, true],
    [7, true],
    [8, false],
  ])('matériel fragile, durée %i jours : accepté = %s', (duree, doitReussir) => {
    const materiels = [
      { reference: 'MAT-F', libelle: 'Materiel fragile test', fragile: true, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'test_user', nom: 'Test User', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    if (doitReussir) {
      expect(() => registre.emprunter('test_user', 'MAT-F', duree, '2026-09-01T00:00:00.000Z')).not.toThrow();
    } else {
      expect(() => registre.emprunter('test_user', 'MAT-F', duree, '2026-09-01T00:00:00.000Z')).toThrow(ErreurPret);
    }
  });

  test.each([
    [29, true],
    [30, true],
    [31, false],
  ])('matériel standard, durée %i jours : accepté = %s', (duree, doitReussir) => {
    const materiels = [
      { reference: 'MAT-S', libelle: 'Materiel standard test', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'test_user', nom: 'Test User', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    if (doitReussir) {
      expect(() => registre.emprunter('test_user', 'MAT-S', duree, '2026-09-01T00:00:00.000Z')).not.toThrow();
    } else {
      expect(() => registre.emprunter('test_user', 'MAT-S', duree, '2026-09-01T00:00:00.000Z')).toThrow(ErreurPret);
    }
  });
});

describe('RegistrePrets.emprunter - blocage selon les pénalités', () => {
  test.each([
    [49, true],
    [50, true],
    [51, false],
  ])('emprunteur avec %i points de pénalité : accepté = %s', (penalites, doitReussir) => {
    const materiels = [
      { reference: 'MAT-P', libelle: 'Materiel test', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'test_user', nom: 'Test User', penalites, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    if (doitReussir) {
      expect(() => registre.emprunter('test_user', 'MAT-P', 5, '2026-09-01T00:00:00.000Z')).not.toThrow();
    } else {
      expect(() => registre.emprunter('test_user', 'MAT-P', 5, '2026-09-01T00:00:00.000Z')).toThrow(ErreurPret);
    }
  });
});

describe('RegistrePrets.emprunter - quota, chemin de blocage effectif', () => {
  test('un 5e prêt est refusé une fois que le quota est déjà dépassé (chemin QUOTA_ATTEINT atteint)', () => {
    const materiels = [
      { reference: 'MAT-1', libelle: 'Materiel test 1', fragile: false, etat: 'disponible' },
      { reference: 'MAT-2', libelle: 'Materiel test 2', fragile: false, etat: 'disponible' },
      { reference: 'MAT-3', libelle: 'Materiel test 3', fragile: false, etat: 'disponible' },
      { reference: 'MAT-4', libelle: 'Materiel test 4', fragile: false, etat: 'disponible' },
      { reference: 'MAT-5', libelle: 'Materiel test 5', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'test_user', nom: 'Test User', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);
    const dateDebut = '2026-09-01T00:00:00.000Z';

    registre.emprunter('test_user', 'MAT-1', 5, dateDebut);
    registre.emprunter('test_user', 'MAT-2', 5, dateDebut);
    registre.emprunter('test_user', 'MAT-3', 5, dateDebut);
    registre.emprunter('test_user', 'MAT-4', 5, dateDebut); // ce 4e prêt passe à cause du bug E-001

    expect(() => {
      registre.emprunter('test_user', 'MAT-5', 5, dateDebut);
    }).toThrow(ErreurPret);
  });
});

describe('RegistrePrets.rendre - déclaration de perte (chemin materiel "perdu")', () => {
  test('le matériel est déclaré "perdu" quand la pénalité atteint 100, via le flux complet de rendre()', () => {
    const materiels = [
      { reference: 'MAT-PERTE', libelle: 'Materiel test', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'test_user', nom: 'Test User', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    const pret = registre.emprunter('test_user', 'MAT-PERTE', 5, '2026-08-26T00:00:00.000Z'); // échéance = 2026-08-31
    registre.rendre(pret.id, '2026-10-13T00:00:00.000Z'); // 31 jours ouvrés de retard → forfait 100

    const materiel = registre.materiels.find((m) => m.reference === 'MAT-PERTE');
    expect(materiel.etat).toBe('perdu');
  });
});

