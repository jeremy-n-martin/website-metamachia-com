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
$S pas > pas.jsonl
$S fidele 200 20000 > fidele-200.jsonl
$S fidele 800 40000 ligue > fidele-ligue-800.jsonl
# Exploré après le plan.
$S lot "$(dirname "$LOT")/explore.txt"
# Vérifications : l'attaquante cherche quatre fois plus longtemps dans 24 mondes.
mkdir -p Aconv
for c in aucune-q0 passe-q0.25 vivante-q0.25; do for s in 1 2 3 4 5 6 7 8; do cp A/$c-p3-m1-100$s.bin A/$c-p3-m1-100$s.json Aconv/; done; done
$S attaque Aconv 1600 3
# verif2.json : la sortie de `study check` après study/verifie.mjs. Puis : python study/analyse.py <données>
