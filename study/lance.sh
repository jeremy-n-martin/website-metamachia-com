#!/bin/sh
# Refait toute l'étude. Chaque monde fini est écrit : relancer reprend où l'on en était.
# Usage : study/lance.sh <programme study> <dossier des données>
# 10 fils au plus, priorité basse. Compter 2 à 3 heures sur une machine libre.
set -e
S=$1
cd "$2"
# A. La ligue, d'abord les conditions des six comparaisons principales.
$S run dossier=A graine=1001 mondes=24 invitee=aucune,passe,vivante q=0,0.25
$S run dossier=jury graine=9001 mondes=8 invitee=aucune,passe,vivante q=0,0.25
$S run dossier=A graine=1001 mondes=24 invitee=passe,vivante q=0.5
$S run dossier=A graine=1001 mondes=24 invitee=hasard,vide q=0.25
$S attaque jury
$S attaque A
$S jury A jury A-jury.jsonl
$S repere > repere.jsonl
# B. Les lois du monde.
$S run dossier=B graine=3001 mondes=4 portee=1,2,3,4,6,8,12 mutation=0.125,1,8,32
$S attaque B
$S jury B jury B-jury.jsonl
# D. Le réveil des ancêtres.
$S run dossier=D mode=reveil graine=5001 mondes=8 invitee=aucune,passe,vivante q=0,0.25
# C. Le temps long.
$S run dossier=C graine=4001 mondes=8 invitee=aucune,passe,vivante q=0,0.25 duree=960
$S attaque C
$S jury C jury C-jury.jsonl
$S fidele 24 > fidele.jsonl
