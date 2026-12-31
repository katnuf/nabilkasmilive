# 24 beelden per seconde: waar echte tussenbeelden zijn (h...) die gebruiken, en alleen in de rustige stukken bijrekenen
cd /home/claude/tob; v=$1; W=/tmp/film24_$v; mkdir -p $W/a $W/b
ffmpeg -y -loglevel error -framerate 12 -i decor/uit/film_$v/%03d.png -vf "minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" $W/a/%03d.png
python3 - $v <<'P'
import os,shutil,sys
v=sys.argv[1]; U=f'/home/claude/tob/decor/uit/film_{v}/'; A=f'/tmp/film24_{v}/a/'; B=f'/tmp/film24_{v}/b/'; n=52; k=0; echt=0
for i in range(n):
    shutil.copy(U+f'{i:03d}.png',B+f'{k:03d}.png'); k+=1
    if i==n-1: break
    h=U+f'h{i:03d}.png'
    if os.path.exists(h): shutil.copy(h,B+f'{k:03d}.png'); echt+=1
    else: q=A+f'{2*i+2:03d}.png'; shutil.copy(q if os.path.exists(q) else U+f'{i+1:03d}.png',B+f'{k:03d}.png')
    k+=1
print(v,'beelden',k,'echte tussenbeelden',echt)
P
ffmpeg -y -loglevel error -framerate 24 -i $W/b/%03d.png -vf "tpad=stop_mode=clone:stop_duration=0.3,format=yuv420p" -c:v libx264 -crf 22 -preset veryfast -movflags +faststart -an spel/film/kluis-$v.mp4; ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 spel/film/kluis-$v.mp4; ls -la spel/film | tail -2
