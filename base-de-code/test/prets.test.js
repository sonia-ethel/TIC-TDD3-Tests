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