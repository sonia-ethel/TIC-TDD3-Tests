'use strict';

/**
 * Calcul des pénalités de retard sur un prêt de matériel.
 *
 * Règles annoncées par le service matériel :
 *  - aucune pénalité si le matériel est rendu au plus tard le jour de l'échéance ;
 *  - 2 points de pénalité par jour de retard entamé ;
 *  - les samedis et dimanches ne comptent pas comme jours de retard ;
 *  - au-delà de 30 jours de retard, le matériel est déclaré perdu et la pénalité
 *    est forfaitaire (100 points) ;
 *  - un emprunteur signalé "prioritaire" bénéficie de 2 jours de grâce.
 */

const PENALITE_PAR_JOUR = 2;
const SEUIL_PERTE_JOURS = 30;
const FORFAIT_PERTE = 100;
const JOURS_GRACE_PRIORITAIRE = 2;

function joursOuvres(debut, fin) {
  let compte = 0;
  const curseur = new Date(debut);
  while (curseur < fin) {
    const jour = curseur.getDay();
    if (jour !== 0 && jour !== 6) {
      compte++;
    }
    curseur.setDate(curseur.getDate() + 1);
  }
  return compte;
}

function calculerPenalite(dateEcheance, dateRetour, options) {
  const opts = options || {};
  const echeance = new Date(dateEcheance);
  const retour = new Date(dateRetour);

  if (retour <= echeance) {
    return 0;
  }

  let retard = joursOuvres(echeance, retour);

  if (opts.prioritaire) {
    retard = retard - JOURS_GRACE_PRIORITAIRE;
  }

  if (retard > SEUIL_PERTE_JOURS) {
    return FORFAIT_PERTE;
  }

  return retard * PENALITE_PAR_JOUR;
}

module.exports = { calculerPenalite, joursOuvres, PENALITE_PAR_JOUR, SEUIL_PERTE_JOURS, FORFAIT_PERTE };
