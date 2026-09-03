'use strict';

const { calculerPenalite } = require('../src/penalites');

describe('calculerPenalite - grâce prioritaire', () => {
  test('un emprunteur prioritaire en retard de 1 jour ouvré ne doit jamais avoir une pénalité négative', () => {
    const dateEcheance = '2026-08-31T00:00:00.000Z'; // lundi
    const dateRetour = '2026-09-01T00:00:00.000Z';   // mardi, 1 jour ouvré de retard

    const penalite = calculerPenalite(dateEcheance, dateRetour, { prioritaire: true });

    expect(penalite).toBeGreaterThanOrEqual(0);
  });
});

describe('calculerPenalite - jours ouvrés (weekends exclus)', () => {
  test('un retour le samedi suivant une échéance le vendredi ne doit générer aucune pénalité', () => {
    const dateEcheance = '2026-08-28T00:00:00.000Z'; // vendredi
    const dateRetour = '2026-08-29T00:00:00.000Z';   // samedi, jour de weekend

    const penalite = calculerPenalite(dateEcheance, dateRetour, { prioritaire: false });

    expect(penalite).toBe(0);
  });
});

describe('calculerPenalite - retour le jour même de l\'échéance', () => {
  test('un retour le jour même de l\'échéance ne doit générer aucune pénalité, peu importe l\'heure', () => {
    const dateEcheance = '2026-08-28T00:00:00.000Z'; // vendredi, minuit
    const dateRetour = '2026-08-28T18:00:00.000Z';   // même jour, 18h

    const penalite = calculerPenalite(dateEcheance, dateRetour, { prioritaire: false });

    expect(penalite).toBe(0);
  });
});

describe('calculerPenalite - seuil de perte à 30 jours de retard', () => {
  test.each([
    ['2026-10-09T00:00:00.000Z', 58],  // 29 jours ouvrés de retard
    ['2026-10-10T00:00:00.000Z', 60],  // 30 jours ouvrés de retard (pile au seuil)
    ['2026-10-13T00:00:00.000Z', 100], // 31 jours ouvrés de retard (forfait perte)
  ])('retour le %s : pénalité attendue = %i', (dateRetour, penaliteAttendue) => {
    const dateEcheance = '2026-08-31T00:00:00.000Z'; // lundi

    const penalite = calculerPenalite(dateEcheance, dateRetour, { prioritaire: false });

    expect(penalite).toBe(penaliteAttendue);
  });
});
