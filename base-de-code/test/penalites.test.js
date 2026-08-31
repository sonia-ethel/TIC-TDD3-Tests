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