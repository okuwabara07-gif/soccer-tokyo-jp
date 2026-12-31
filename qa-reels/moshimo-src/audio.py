import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
sr=48000;N=22*sr;R=np.random.default_rng(3);L=np.zeros((N,2))
bp=lambda x,a,b:sosfilt(butter(2,[a,b],'band',fs=sr,output='sos'),x)
def put(t,x,g=1,pan=0):
    i=int(t*sr);x=x[:N-i];L[i:i+len(x),0]+=x*g*(1-max(0,pan));L[i:i+len(x),1]+=x*g*(1+min(0,pan))
tt=lambda d:np.arange(int(d*sr))/sr
nz=lambda d:R.standard_normal(int(d*sr))
# 歓声
t=np.arange(N)/sr
env=np.interp(t,[0,.1,1.4,1.75,2.0,2.1,18.8,19,21.0,21.5,22],[.7,1,1,.12,.05,.16,.16,.2,.25,.8,.75])
for ch in(0,1):
    c=bp(R.standard_normal(N),300,1400)+.5*bp(R.standard_normal(N),900,3000)
    m=1+.35*np.interp(t,np.arange(0,23,.25),R.standard_normal(92)); L[:,ch]+=c*env*m*.28
def whoosh(d,up=False):
    x=tt(d);n=nz(d);k=x/d;k=k if up else 1-k
    return (bp(n,300,1200)*(1-k)+bp(n,1500,6000)*k)*np.sin(np.pi*x/d)**1.5
def thud(): x=tt(.4);return np.sin(2*np.pi*(55*x+22*(1-np.exp(-x*30))/5))*np.exp(-x*11)
def clang():
    x=tt(1.1);return sum(a*np.sin(2*np.pi*f*x)*np.exp(-x*q) for f,a,q in[(620,.5,5),(1490,.4,7),(2570,.3,9),(4100,.15,14)])
def pop(f): x=tt(.16);return np.sin(2*np.pi*(f*x+f*2*x*x))*np.exp(-x*26)
def step(): x=tt(.09);return bp(nz(.09),120,900)*np.exp(-x*45)*2
def whistle(d): x=tt(d);w=np.sin(2*np.pi*2350*x+6*np.sin(2*np.pi*32*x));return w*np.minimum(1,np.minimum(x/.02,(d-x)/.05))
for a in(2,7,11,15,19):put(a-.12,whoosh(.3,True),.35)
put(3.0,whoosh(2.0),.9);put(4.95,thud(),1.0)
put(7.9,whoosh(1.2),.6);put(9.05,clang(),.45)
for p,f in zip((12.15,12.8,13.45),(620,520,420)):put(p,pop(f),.75)
put(13.6,thud(),.6)
put(15.7,whoosh(1.0),.7)
s=16.35;g=.24;i=0
while s<17.75:put(s,step(),.5+.5*(s-16.35)/1.4,.4 if i%2 else -.4);s+=g;g=max(.11,g*.9);i+=1
put(17.75,thud(),.7)
put(19.1,whoosh(.4),.3);put(19.95,whoosh(.5,True),.3)
put(21.5,whistle(.42),.16);put(21.62+.0,thud(),.0)
L=np.tanh(L*.9);wavfile.write('a.wav',sr,(L*30000).astype(np.int16))
