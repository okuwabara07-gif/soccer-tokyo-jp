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

import sys
W=lambda t,d=1.2,g=.7:put(t,whoosh(d),g)
U=lambda t,d=1.2,g=.7:put(t,whoosh(d,True),g)
TH=lambda t,g=.9:put(t,thud(),g)
CL=lambda t,g=.4:put(t,clang(),g)
P=lambda t,f=520,g=.6:put(t,pop(f),g)
def kick(): x=tt(.12);return np.sin(2*np.pi*(150*x-350*x*x))*np.exp(-x*32)+bp(nz(.12),800,3000)*np.exp(-x*70)*.7
K=lambda t,g=.8:put(t,kick(),g)
def S(a,b,g0=.26,g1=.14,v0=.45,v1=.9):
    s=a;i=0
    while s<b:
        q=(s-a)/(b-a);put(s,step(),v0+(v1-v0)*q,.4 if i%2 else -.4);s+=g0+(g1-g0)*q;i+=1
for a in(2,7,11,15,19):put(a-.12,whoosh(.3,True),.35)
v=sys.argv[1]
if v=='goal2':
    U(2.9,1.2);CL(4.1);P(7.5,500);S(8.2,9.6,.2,.15);P(9.2,640)
    for o in(11,12.95):K(o+.75);TH(o+1.38,.45)
    S(15.9,17.2,.24,.2);TH(17.2,.7);S(19.5,20.5,.22,.18)
if v=='allgk':
    for i in range(8):P(2.6+i*.17,420+i*45,.5)
    TH(7.8,.6);P(8.5,300,.6);W(11.6,.9);
    for i in range(10):P(12.2+i*.08,500+i*30,.35)
    for i in range(3):K(15.35+i*1.15)
    K(20.72)
if v=='nooff':
    S(2.9,4.6,.2,.15);P(4.7,640);S(7.5,8.9,.2,.15);TH(9.1,.7);W(11.2,1.2);TH(12.6,.8);U(15.5,1.3);TH(16.8,.8);K(20.1);S(20.15,21.4,.17,.13)
if v=='big':
    U(3,2.0,.9);TH(4.95);S(7.4,10.1,.17,.17,.5,.5);P(9.15,620);P(10.1,760,.75);U(11.9,1.2);CL(13.05);U(15.7,1.0);S(16.3,17.7,.22,.22,.7,.3);U(19.2,1.8,.4)
if v=='futsal':
    W(3,2.0,.9);TH(4.95)
    for i in range(22):P(7.33+i*.07,380+(i*97)%360,.38)
    W(15.0-3.3,1.0);TH(12.7,.7);S(12.3,13.7,.24,.13);S(15.5,17.9,.2,.09,.4,1);TH(18.0,.7);K(20.1,.6);S(20.25,21.5,.18,.13)

def horn(f=440,d=.18): x=tt(d);return sum(np.sin(2*np.pi*f*k*x)/k for k in(1,2,3))*np.minimum(1,np.minimum(x/.01,(d-x)/.04))*.5
def engine(d,f0,f1):
    x=tt(d);f=f0+(f1-f0)*(x/d);p=2*np.pi*np.cumsum(f)/sr;return (np.sin(p)+.6*np.sin(2*p)+.4*np.sin(3*p)+.3*np.sin(.5*p))*np.minimum(1,np.minimum(x/.08,(d-x)/.15))*.35
if v=='haisha':
    put(.1,engine(1.7,90,260),.5);put(3.2,whoosh(.7,True),.5);P(4.0,620);P(4.5,300,.5)
    for d,g in((.4,.7),(1.15,.6),(1.9,.6),(2.5,.7)):TH(7+d+.4,g);P(7+d+.95,260,.4)
    for k in range(6):put(11.1+k*.2,bp(nz(.13),900,2500)*np.linspace(1,0,int(.13*sr)),.5)
    P(12.3,760);P(12.65,420,.5);put(15.1,engine(3.7,70,78),.28);put(17.2,horn(392),.25);put(19.5,horn(523,.12),.3);put(19.68,horn(659,.2),.3)
if v=='class':
    for k in range(40):P(2.3+k*.055,380+k*9,.28)
    S(7.6,8.9,.09,.09,.4,.7);TH(8.9,.6);
    for k in range(4):P(11.3+k*.4,560+k*60,.45)
    P(15.4,820,.7);P(19.4,520,.5);P(19.7,660,.5)
if v=='voice':
    for i in range(5):
        for j in range(3):P(2.35+i*.27+j*1.45,360+(i*137+j*90)%420,.45)
    for i in range(34):P(7.15+i*.075,320+(i*151)%520,.35)
    for i in range(7):P(11.15+i*.22,420+(i*170)%400,.5)
    W(15.15,1.0,.5);K(17.28);P(19.72,660,.6);P(19.86,880,.6)
if v=='fee':
    for i in range(5):U(2.4+i*.25,.8,.35)
    TH(4.3,.5);U(7.3,.6);P(7.95,660)
    for i in range(15):put(11.45+i*.08+(.5 if i>9 else 0),clang()[:int(.25*sr)]*np.linspace(1,0,int(.25*sr)),.22)
    for i in range(36):put(15.42+i*.052,clang()[:int(.2*sr)]*np.linspace(1,0,int(.2*sr)),.2)
    TH(17.4,.8)
    for i in range(4):TH(19.33+i*.32,.6)
put(21.5,whistle(.42),.16)
L=np.tanh(L*.9);wavfile.write(f'a_{v}.wav',sr,(L*30000).astype(np.int16))
