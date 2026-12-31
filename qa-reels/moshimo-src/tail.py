import numpy as np,sys,subprocess
from scipy.io import wavfile
n=sys.argv[1];S='/home/claude/soccer-tokyo-jp/qa-reels'
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{S}/qa-moshimo-{n}.mp4','-ar','48000','-ac','2','t.wav'],check=True)
sr,x=wavfile.read('t.wav');x=x/32768
x=x[:22*sr];N=int(24.2*sr);o=np.zeros((N,2));e=np.ones(len(x));f=int(.4*sr);e[-f:]=np.linspace(1,0,f);o[:len(x)]=x*e[:,None]
t=x[int(.1*sr):int(1.5*sr)];t=np.concatenate([t,t[::-1]])[:int(2.6*sr)];g=np.ones(len(t));g[:f]=np.linspace(0,1,f);k=int(1.3*sr);g[-k:]=np.linspace(1,0,k)
s=N-len(t);o[s:]+=t*g[:,None]*.55
wavfile.write(f'c{n}.wav',sr,(np.clip(o,-.89,.89)*32767).astype(np.int16))
