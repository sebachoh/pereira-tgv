#!/bin/bash
# Monta las tomas de graba.cjs: fundidos de medio segundo, también de la última a la primera para que el bucle no se note. monta.sh h|v carpeta
set -e; s() { awk "BEGIN{printf \"%.4f\", $1/24}"; }; f=$1; d=$2/$f; A=$(cd "$(dirname "$0")/../.." && pwd)/assets; T=(aire viaducto tren bolivar catedral cable estadio); n=${#T[@]}; F=12; N=75
in=(); for t in "${T[@]}" "${T[0]}"; do in+=(-framerate 24 -i "$d/$t/%03d.jpg"); done
g="[0]settb=1/24,setpts=N[p0];"; for ((i=1;i<=n;i++)); do g+="[$i]settb=1/24,setpts=N[e$i];"; done
for ((i=1;i<=n;i++)); do g+="[p$((i-1))][e$i]xfade=transition=fade:duration=$(s $F):offset=$(s $((i*(N-F))))[p$i];"; done
# el bucle va del final del primer fundido de entrada al mismo punto de la copia de la primera toma
g+="[p$n]trim=start_frame=$F:end_frame=$((n*(N-F)+F)),setpts=N/24/TB,hqdn3d=1:1:3:3,format=yuv420p[s]"
ffmpeg -v error -y "${in[@]}" -filter_complex "$g" -map "[s]" -r 24 -c:v libx264 -profile:v high -preset veryslow -tune film -crf ${CRF:-30} -maxrate 2200k -bufsize 3500k -g 96 -movflags +faststart "$A/carga-$f.mp4"
ffmpeg -v error -y -i "$A/carga-$f.mp4" -frames:v 1 -q:v 8 "$A/carga-$f.jpg"; ls -l "$A"/carga-$f.*
