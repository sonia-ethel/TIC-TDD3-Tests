'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const { RegistrePrets, ErreurPret } = require('./prets');

const donnees = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'materiel.json'), 'utf8'));
const registre = new RegistrePrets(donnees.materiels, donnees.emprunteurs);

const app = express();
app.use(express.json());

app.get('/materiels', (req, res) => {
  const etat = req.query.etat;
  if (etat) {
    return res.json(registre.materiels.filter((m) => m.etat === etat));
  }
  res.json(registre.materiels);
});

app.get('/emprunteurs/:login/prets', (req, res) => {
  const prets = registre.pretsActifs(req.params.login);
  res.json(prets);
});

app.post('/prets', (req, res) => {
  const { login, reference, duree, dateDebut } = req.body;
  try {
    const pret = registre.emprunter(login, reference, duree, dateDebut || new Date().toISOString());
    res.status(201).json(pret);
  } catch (err) {
    if (err instanceof ErreurPret) {
      return res.status(400).json({ erreur: err.message, code: err.code });
    }
    res.status(500).json({ erreur: 'Erreur interne' });
  }
});

app.post('/prets/:id/retour', (req, res) => {
  try {
    const pret = registre.rendre(req.params.id, req.body.dateRetour || new Date().toISOString());
    res.json(pret);
  } catch (err) {
    res.status(400).json({ erreur: err.message, code: err.code });
  }
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`PretLab API sur le port ${port}`));
}

module.exports = { app, registre };
