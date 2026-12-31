#!/bin/sh
# Refait toute l'étude. Chaque monde fini est écrit : relancer reprend où l'on en était.
# Usage : study/lance.sh <programme study> <dossier des données>
# 10 fils au plus, priorité basse. Compter 2 à 3 heures sur une machine libre.
set -e
S=$1
LOT=$(cd "$(dirname "$0")" && pwd)/mondes.txt
cd "$2"
$S lot "$LOT"
for d in jury A B C; do $S attaque $d; done
for d in A B C; do $S jury $d jury $d-jury.jsonl; done
$S bruit A A-bruit.jsonl
$S repere > repere.jsonl
$S fidele 24 > fidele.jsonl
