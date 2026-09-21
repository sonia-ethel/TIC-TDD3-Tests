'use strict';

const { calculerPenalite } = require('./penalites');

/**
 * RÃ¨gles de prÃªt annoncÃ©es par le service matÃ©riel :
 *  - un emprunteur ne peut pas dÃ©tenir plus de 3 prÃªts simultanÃ©s ;
 *  - un matÃ©riel "fragile" ne peut Ãªtre empruntÃ© que pour 7 jours maximum,
 *    les autres pour 30 jours maximum ;
 *  - un matÃ©riel dÃ©jÃ  prÃªtÃ©, en rÃ©paration ou perdu ne peut pas Ãªtre empruntÃ© ;
 *  - un emprunteur ayant plus de 50 points de pÃ©nalitÃ© est bloquÃ©.
 */

const MAX_PRETS_SIMULTANES = 3;
const DUREE_MAX_FRAGILE = 7;
const DUREE_MAX_STANDARD = 30;
const SEUIL_BLOCAGE_PENALITES = 50;

class ErreurPret extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

class RegistrePrets {
  constructor(materiels, emprunteurs) {
    this.materiels = materiels;
    this.emprunteurs = emprunteurs;
    this.prets = [];
  }

  pretsActifs(loginEmprunteur) {
    return this.prets.filter((p) => p.login === loginEmprunteur && !p.dateRetour);
  }

  emprunter(login, referenceMateriel, dureeJours, dateDebut) {
    const emprunteur = this.emprunteurs.find((e) => e.login === login);
    if (!emprunteur) {
      throw new ErreurPret('Emprunteur inconnu', 'EMPRUNTEUR_INCONNU');
    }

    const materiel = this.materiels.find((m) => m.reference === referenceMateriel);
    if (!materiel) {
      throw new ErreurPret('MatÃ©riel inconnu', 'MATERIEL_INCONNU');
    }
/*il aurait fallu inclure le cas ou le matériel est perdu*/
    if (materiel.etat === 'prete' || materiel.etat === 'reparation') {
      throw new ErreurPret('MatÃ©riel indisponible', 'INDISPONIBLE');
    }

    if (emprunteur.penalites > SEUIL_BLOCAGE_PENALITES) {
      throw new ErreurPret('Emprunteur bloquÃ©', 'BLOQUE');
    }
/*il aurait fallu >=*/
    if (this.pretsActifs(login).length > MAX_PRETS_SIMULTANES) {
      throw new ErreurPret('Trop de prÃªts simultanÃ©s', 'QUOTA_ATTEINT');
    }

    const dureeMax = materiel.fragile ? DUREE_MAX_FRAGILE : DUREE_MAX_STANDARD;
    if (dureeJours > dureeMax) {
      throw new ErreurPret('DurÃ©e trop longue pour ce matÃ©riel', 'DUREE_INVALIDE');
    }

    const debut = new Date(dateDebut);
    const echeance = new Date(debut);
    echeance.setDate(echeance.getDate() + dureeJours);

    const pret = {
      id: `PR-${this.prets.length + 1}`,
      login,
      reference: referenceMateriel,
      dateDebut: debut.toISOString(),
      dateEcheance: echeance.toISOString(),
      dateRetour: null,
      penalite: 0,
      prolonge: false,
      dureeJours: dureeJours
    };

    materiel.etat = 'prete';
    this.prets.push(pret);
    return pret;
  }

  rendre(idPret, dateRetour) {
    const pret = this.prets.find((p) => p.id === idPret);
    if (!pret) {
      throw new ErreurPret('PrÃªt inconnu', 'PRET_INCONNU');
    }

    const emprunteur = this.emprunteurs.find((e) => e.login === pret.login);
    const materiel = this.materiels.find((m) => m.reference === pret.reference);

    pret.dateRetour = new Date(dateRetour).toISOString();

    try {
      pret.penalite = calculerPenalite(pret.dateEcheance, pret.dateRetour, {
        prioritaire: emprunteur.prioritaire
      });
    } catch (err) {
      pret.penalite = 0;
    }

    emprunteur.penalites += pret.penalite;

    if (pret.penalite >= 100) {
      materiel.etat = 'perdu';
    } else if (materiel.etat === 'reparation') {
      materiel.etat = 'reparation';
    } else {
      materiel.etat = 'disponible';
    }

    return pret;
  }

  prolonger(idPret, dureeSupplementaireJours) {
    const pret = this.prets.find((p) => p.id === idPret);
    if (!pret) {
      throw new ErreurPret('Prêt inconnu', 'PRET_INCONNU');
    }

    if (pret.prolonge) {
      throw new ErreurPret('Prêt déjà prolongé', 'DEJA_PROLONGE');
    }

    if (dureeSupplementaireJours > pret.dureeJours) {
      throw new ErreurPret('Durée de prolongation trop longue', 'PROLONGATION_TROP_LONGUE');
    }

    const materiel = this.materiels.find((m) => m.reference === pret.reference);
    if (materiel && materiel.reserve) {
      throw new ErreurPret('Matériel réservé par un tiers', 'MATERIEL_RESERVE');
    }

    const dureeMax = materiel.fragile ? DUREE_MAX_FRAGILE : DUREE_MAX_STANDARD;
    const dureeTotale = pret.dureeJours + dureeSupplementaireJours;
    if (dureeTotale > dureeMax) {
      throw new ErreurPret('Durée totale trop longue pour ce matériel', 'DUREE_TOTALE_INVALIDE');
    }

    const nouvelleEcheance = new Date(pret.dateEcheance);
    nouvelleEcheance.setDate(nouvelleEcheance.getDate() + dureeSupplementaireJours);
    pret.dateEcheance = nouvelleEcheance.toISOString();
    pret.prolonge = true;

    return pret;
  }
}

module.exports = { RegistrePrets, ErreurPret, MAX_PRETS_SIMULTANES, DUREE_MAX_FRAGILE, DUREE_MAX_STANDARD, SEUIL_BLOCAGE_PENALITES };


describe('RegistrePrets.prolonger - cas nominal', () => {
  test('prolonger un prêt repousse l\'échéance de la durée demandée', () => {
    const materiels = [
      { reference: 'RPI-014', libelle: 'Raspberry Pi 5 + kit', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'martin_a', nom: 'Alice MARTIN', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    const pret = registre.emprunter('martin_a', 'RPI-014', 10, '2026-09-01T00:00:00.000Z');
    // échéance initiale : 2026-09-11

    const pretProlonge = registre.prolonger(pret.id, 2);
    // demande : +2 jours seulement

    expect(pretProlonge.dateEcheance).toBe('2026-09-13T00:00:00.000Z');
  });
});

describe('RegistrePrets.prolonger - une seule prolongation par prêt', () => {
  test('un prêt déjà prolongé ne peut pas être prolongé une seconde fois', () => {
    const materiels = [
      { reference: 'RPI-014', libelle: 'Raspberry Pi 5 + kit', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'martin_a', nom: 'Alice MARTIN', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    const pret = registre.emprunter('martin_a', 'RPI-014', 10, '2026-09-01T00:00:00.000Z');
    registre.prolonger(pret.id, 2); // première prolongation, acceptée

    expect(() => {
      registre.prolonger(pret.id, 2);
    }).toThrow(ErreurPret);
  });
});

describe('RegistrePrets.prolonger - limite de la durée initiale', () => {
  test('la prolongation ne peut pas dépasser la durée initiale du prêt', () => {
    const materiels = [
      { reference: 'RPI-014', libelle: 'Raspberry Pi 5 + kit', fragile: false, etat: 'disponible' },
    ];
    const emprunteurs = [
      { login: 'martin_a', nom: 'Alice MARTIN', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    const pret = registre.emprunter('martin_a', 'RPI-014', 10, '2026-09-01T00:00:00.000Z');
    // durée initiale : 10 jours

    expect(() => {
      registre.prolonger(pret.id, 11);
    }).toThrow(ErreurPret);
  });
});

describe('RegistrePrets.prolonger - matériel réservé par un tiers', () => {
  test('un prêt sur un matériel réservé par un tiers ne peut pas être prolongé', () => {
    const materiels = [
      { reference: 'RPI-014', libelle: 'Raspberry Pi 5 + kit', fragile: false, etat: 'disponible', reserve: false },
    ];
    const emprunteurs = [
      { login: 'martin_a', nom: 'Alice MARTIN', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    const pret = registre.emprunter('martin_a', 'RPI-014', 10, '2026-09-01T00:00:00.000Z');

    // un tiers réserve le matériel APRÈS l'emprunt, pendant que le prêt est en cours
    const materiel = registre.materiels.find((m) => m.reference === 'RPI-014');
    materiel.reserve = true;

    expect(() => {
      registre.prolonger(pret.id, 2);
    }).toThrow(ErreurPret);
  });
});

describe('RegistrePrets.prolonger - durée totale plafonnée par le type de matériel', () => {
  test('la durée totale après prolongation ne peut pas dépasser la durée max du type de matériel (fragile = 7j)', () => {
    const materiels = [
      { reference: 'CAM-003', libelle: 'Caméra thermique', fragile: true, etat: 'disponible', reserve: false },
    ];
    const emprunteurs = [
      { login: 'martin_a', nom: 'Alice MARTIN', penalites: 0, prioritaire: false },
    ];
    const registre = new RegistrePrets(materiels, emprunteurs);

    const pret = registre.emprunter('martin_a', 'CAM-003', 5, '2026-09-01T00:00:00.000Z');
    // durée initiale : 5 jours (fragile, max 7j)

    expect(() => {
      registre.prolonger(pret.id, 3);
      // 5 + 3 = 8 jours au total > 7 jours max pour un matériel fragile
      // et 3 ≤ 5 (donc ne déclenche PAS la contrainte "prolongation ≤ durée initiale")
    }).toThrow(ErreurPret);
  });
});
