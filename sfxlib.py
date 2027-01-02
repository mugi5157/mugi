# 効果音の部品。add(秒, 音, 大きさ) で置く
import numpy as np,wave,json,sys,subprocess
from scipy.signal import butter,sosfilt,resample_poly
Q=json.load(open('q.json'));globals().update(Q)
SR=48000;DUR=Q.get('END',Q['KE']+2.95);N=int(DUR*SR);out=np.zeros(N);rng=np.random.default_rng(3)
def add(t,s,g=1):
    i=int(t*SR);e=min(N,i+len(s));out[i:e]+=s[:e-i]*g
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,a,b):return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def nz(d):return rng.standard_normal(int(d*SR))
def swp(f0,f1,d,p=1):
    t=T(d);f=f0*(f1/f0)**((t/d)**p);return np.sin(2*np.pi*np.cumsum(f)/SR)
def pop(f=500,d=.09):return swp(f,f*2.2,d)*np.exp(-T(d)*28)
def thud(f=95,d=.3):return swp(f*1.7,f*.6,d,.5)*np.exp(-T(d)*13)+bp(nz(d),200,1500)*np.exp(-T(d)*50)*.35
def bell(f,d=.8):t=T(d);return sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*(4+k*2)) for k,a in((1,1),(2.01,.35),(3.02,.15)))
def clack(f=1900):t=T(.16);return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*1.52*t))*np.exp(-t*42)+bp(nz(.16),1500,7000)*np.exp(-t*160)*.5
def step(f=170):t=T(.07);return np.sin(2*np.pi*f*t)*np.exp(-t*60)+bp(nz(.07),700,3000)*np.exp(-t*110)*.4
def whoosh(d=.3,a=400,b=3000):t=T(d);return bp(nz(d),a,b)*np.sin(np.pi*t/d)**2
def down():
    d=.75;t=T(d);x=np.sign(swp(420,38,d,.8))*.35+swp(420,38,d,.8)*.65;return sosfilt(butter(2,1800,fs=SR,output='sos'),x)*(1-t/d)**.7

def swipe(d=.3):return whoosh(d,500,4500)
def brr(d):t=T(d);return np.sin(2*np.pi*210*t)*(np.sin(2*np.pi*23*t)>0)*np.minimum(1,t*20)*np.minimum(1,(d-t)*20)
def boing(f=260,d=.5):t=T(d);return np.sin(2*np.pi*np.cumsum(f+70*np.sin(2*np.pi*7*t))/SR)*np.exp(-t*7)
def meow(f=620,d=.4):t=T(d);x=np.cumsum(f*(1+.35*np.sin(np.pi*t/d)))/SR;return (np.sin(2*np.pi*x)+.5*np.sin(4*np.pi*x)+.25*np.sin(6*np.pi*x))*np.sin(np.pi*t/d)**.7*.5
def squeak(f=1700):return swp(f,f*1.5,.07)*np.sin(np.pi*T(.07)/.07)
def buzz(d=.5):t=T(d);return np.sign(np.sin(2*np.pi*155*t))*.5*np.minimum(1,t*40)*np.minimum(1,(d-t)*30)
def hum(d,f=52):t=T(d);return (np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t))*np.minimum(1,t*10)*np.minimum(1,(d-t)*8)
def bubbles(d):
    o=np.zeros(int(d*SR))
    for i in range(int(d*14)):
        p=pop(rng.uniform(180,420),.07);k=int(rng.uniform(0,max(.01,d-.08))*SR);o[k:k+len(p)]+=p*.6
    return o
def finish(out_wav='mix.wav'):
    """ナレーション(voice.wav)と効果音を合わせる。声を少し大きめにした割合"""
    w=wave.open('voice.wav');v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768;v=resample_poly(v,2,1);v=np.pad(v,(0,max(0,N-len(v))))[:N];v/=np.abs(v).max()
    m=v*.95+out*.30;wv=wave.open(out_wav,'wb');wv.setnchannels(1);wv.setsampwidth(2);wv.setframerate(SR);wv.writeframes((np.tanh(m*1.05)*.93*32767).astype(np.int16).tobytes());wv.close()
