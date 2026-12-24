# Zes inslagen uit echte opnames (CC0, freesound.org 62455 en 540132), vier tegen het draad, twee naast het bord
import subprocess,numpy as np,soundfile as sf,os
SR=44100;rng=np.random.default_rng(180)
def laad(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout,np.float32).astype(float)
def filt(x,lo=None,hi=None):
    X=np.fft.rfft(x,len(x)*2);f=np.fft.rfftfreq(len(x)*2,1/SR)
    if lo: X*=1/(1+(lo/np.maximum(f,1))**4)
    if hi: X*=1/(1+(f/hi)**4)
    return np.fft.irfft(X)[:len(x)]
A,B=laad('darts/62455.mp3'),laad('darts/540132.mp3')
def hap(x,t,d=.32):
    s=int((t-.05)*SR);y=x[s:s+int(.2*SR)];p=s+np.abs(filt(y,300)).argmax();b=x[p-int(.012*SR):p-int(.012*SR)+int(d*SR)].copy()
    b=filt(b,75);n=len(b);b[:200]*=np.linspace(0,1,200);k=int(.12*SR);b[-k:]*=np.linspace(1,0,k)**2;return b
def helder(b,g):   # droge tik van de punt in de sisal: hoort je op een telefoon, waar lage tonen wegvallen
    n=len(b);t=np.arange(n)/SR-.012;e=np.where(t>=0,np.exp(-np.maximum(t,0)/.007),0);ruis=filt(rng.standard_normal(n),900,5200)
    lijf=np.where(t>=0,np.exp(-np.maximum(t,0)/.028)*np.sin(2*np.pi*rng.uniform(290,400)*np.maximum(t,0)),0)
    b=b/abs(b).max();b=b+.9*filt(b,500)/max(abs(filt(b,500)).max(),1e-9)*.6
    return b+g*(e*ruis*.35)+.30*lijf
def tik(f,t,d,hi):   # echt, kort tikje metaal op metaal, precies op het moment van de inslag
    x=laad(f'metaal/{f}.mp3');s=int(t*SR);y=x[max(0,s-int(.02*SR)):s+int(.08*SR)];p=np.where(abs(y)>.3*abs(y).max())[0][0]
    y=y[max(0,p-40):][:int(d*3*SR)].copy();y=filt(np.pad(y,(0,400)),700,hi);y*=np.exp(-np.arange(len(y))/SR/d);y[-300:]*=np.linspace(1,0,300);return y/abs(y).max()
def draad(b,lagen,g):   # de punt schampt het draad en gaat dan alsnog de sisal in
    y=b/abs(b).max();s=int(.0095*SR)
    for w,z,na in lagen: k=s+int(na*SR);y[k:k+len(w)]+=g*z*w[:len(y)-k]
    return y
STERK=float(os.environ.get('STERK','.45'))
os.makedirs('pijl',exist_ok=True);uit={}
H=[hap(A,.54),hap(A,1.67),hap(A,4.36),hap(A,6.84),hap(B,.37),hap(B,2.27)]
for i,h in enumerate(H): uit[f'raak_{i+1}']=helder(h,rng.uniform(.7,1.2))
T=lambda *l:[(tik(f,t,d,hi),z,na) for f,t,d,hi,z,na in l]
DR=[(1,T(('698136',.07,.012,7500,.8,0),('450874',.45,.02,5000,.6,0))),(4,T(('738634',.6,.012,7000,.8,0),('450874',1.08,.018,4500,.7,.001))),
    (3,T(('259553',.16,.016,7000,1,0))),(5,T(('139652',0,.014,6500,.7,0),('450874',1.49,.02,5000,.7,0)))]
for i,(j,l) in enumerate(DR): uit[f'draad_{i+1}']=draad(helder(H[j],.5),l,STERK)
for i,j in enumerate((0,2)): # rubber rand of muur: doffer, zonder tik
    uit[f'naast_{i+1}']=filt(H[j]/abs(H[j]).max(),110,700)+.25*filt(H[j]/abs(H[j]).max(),500,1800)
import json
bin=b'';ix={}
for k,y in uit.items():
    y=np.tanh(1.3*y/abs(y).max());y*=.85/abs(y).max();sf.write(f'pijl/{k}.wav',y,SR)
    b=subprocess.run(['ffmpeg','-v','error','-i',f'pijl/{k}.wav','-ac','1','-ar','44100','-b:a','96k','-map_metadata','-1','-id3v2_version','0','-write_xing','1','-f','mp3','-'],capture_output=True).stdout
    ix[k]=[len(bin),len(b)];bin+=b
    S=np.abs(np.fft.rfft(y))**2;f=np.fft.rfftfreq(len(y),1/SR);print(k,'%.2fs'%(len(y)/SR),'rms %.3f'%np.sqrt((y**2).mean()),' '.join('%d-%d:%.2f'%(l,u,S[(f>=l)&(f<u)].sum()/S.sum()) for l,u in((0,200),(200,800),(800,2500),(2500,9000))),hex(b[0]))
open('pijl/pijlen.bin','wb').write(bin);json.dump(ix,open('pijl/pijlen.json','w'));print(len(bin))
