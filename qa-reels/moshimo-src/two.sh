v=$1;n=$2;port=$3
ffmpeg -y -loglevel error -i a_$v.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 b_$v.wav
python3 rs2.py $port f 0 660 w_$v.mp4 $v | grep -E 'DONE|ERR'
python3 - $v $n <<'P'
import sys,numpy as np
from scipy.io import wavfile
v,n=sys.argv[1:];sr,x=wavfile.read(f'b_{v}.wav');x=x/32768;x=x[:22*sr];N=int(24.2*sr);o=np.zeros((N,2));e=np.ones(len(x));f=int(.4*sr);e[-f:]=np.linspace(1,0,f);o[:len(x)]=x*e[:,None]
_,w=wavfile.read('t.wav');w=w/32768;t=w[int(.1*sr):int(1.5*sr)];t=np.concatenate([t,t[::-1]])[:int(2.6*sr)];g=np.ones(len(t));g[:f]=np.linspace(0,1,f);k=int(1.3*sr);g[-k:]=np.linspace(1,0,k);o[N-len(t):]+=t*g[:,None]*.55
wavfile.write(f'c{n}.wav',sr,(np.clip(o,-.89,.89)*32767).astype(np.int16))
P
ffmpeg -y -loglevel error -i w_$v.mp4 -loop 1 -framerate 30 -t 24.2 -i card$n.png -i c$n.wav -filter_complex "[0:v]tpad=stop_mode=clone:stop_duration=2.2[v];[1:v]format=rgba,fade=t=in:st=21.9:d=0.25:alpha=1[c];[v][c]overlay=enable='gte(t,21.9)',format=yuv420p[o]" -map "[o]" -map 2:a -t 24.2 -r 30 -c:v libx264 -crf 19 -preset veryfast -c:a aac -b:a 192k -movflags +faststart moshimo_${n}_$v.mp4 && echo "OK $v"
