#!/bin/sh
# Sauvegarde des données de PretLab.
# Usage : ./sauvegarde.sh <dossier_destination> [nombre_de_sauvegardes_a_conserver]
#
# Comportement annoncé par l'exploitation :
#  - crée une archive horodatée des données dans le dossier de destination ;
#  - conserve les N sauvegardes les plus récentes (10 par défaut) ;
#  - ne doit rien casser si on le relance plusieurs fois de suite ;
#  - doit échouer proprement si la destination n'est pas accessible en écriture.

DESTINATION=$1
CONSERVER=${2:-10}
SOURCE="$(dirname "$0")/../data"

if [ -z "$DESTINATION" ]; then
  echo "Usage: $0 <dossier_destination> [nombre_a_conserver]"
  exit 1
fi

mkdir -p $DESTINATION

HORODATAGE=$(date +%Y%m%d-%H%M)
ARCHIVE="$DESTINATION/pretlab-$HORODATAGE.tar.gz"

tar czf $ARCHIVE -C $SOURCE .

NB=$(ls $DESTINATION/pretlab-*.tar.gz | wc -l)
if [ $NB -gt $CONSERVER ]; then
  ls -t $DESTINATION/pretlab-*.tar.gz | tail -n +$CONSERVER | xargs rm
fi

echo "Sauvegarde effectuée : $ARCHIVE"
exit 0
