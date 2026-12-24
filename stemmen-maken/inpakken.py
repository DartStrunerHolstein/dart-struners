# Inpakken: volume gelijk, stiltes ingekort, mp3; schrijft public/stem/omroeper-N, namen-N en pijlen
import json,os,sys,subprocess,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
UIT=sys.argv[1];SR=24000;namen=[k for k,_,_ in json.load(open('namen.json'))]
def filt(x,lo,hi=None):
    n=len(x)*2;X=np.fft.rfft(x,n);f=np.fft.rfftfreq(n,1/SR);g=1/(1+(lo/np.maximum(f,1))**4);g*=1+.45/(1+((f-3000)/1400)**2);return np.fft.irfft(X*g,n)[:len(x)]
def zaal(x,g):  # klein beetje zaal, zoals bij een toernooi
    rng=np.random.default_rng(3);n=int(.55*SR);t=np.arange(n)/SR;ir=rng.standard_normal(n)*np.exp(-t/.13);ir[:int(.018*SR)]=0;ir/=np.sqrt((ir**2).sum())
    L=len(x)+n;m=1<<(L-1).bit_length();return np.concatenate([x,np.zeros(n)])+g*np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(ir,m),m)[:L]
FEL=lambda k:k in('180','gameshot','matchshot','winnaar') or k.startswith('gs_') or (k.isdigit() and int(k)>=100)
def korter(a,mx=.2):   # een lange stilte midden in een roep inkorten tot .2 s, met een vloeiende overgang
    n=240;e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]);s=list(e<e.max()*.03)+[False];uit=[];van=b=0
    for i,q in enumerate(s):
        if q: b+=1;continue
        if b*n>mx*SR:
            h=int(mx*SR/2);m0=(i-b)*n+h;m1=i*n-h;f=min(120,h);o=a[m0-f:m0]*np.linspace(1,0,f)+a[m1-f:m1]*np.linspace(0,1,f);uit+=[a[van:m0-f],o];van=m1
        b=0
    return np.concatenate(uit+[a[van:]])
def maak(n,k,src):
    if src.startswith('fel'):   # de roep iets langer aanhouden; niet meer dan dit, anders klinkt het als een robot
        subprocess.run(['ffmpeg','-y','-v','error','-i',src,'-af',f'rubberband=tempo={.72 if k=="180" else .82}:formant=preserved:pitchq=quality','-ar','24000',src+'.lang.wav'],check=True);src+='.lang.wav'
    a,sr=sf.read(src);assert sr==SR;a=filt(a,95)
    e=np.sqrt(np.convolve(a**2,np.ones(240)/240,'same'));w=np.where(e>e.max()*.02)[0];a=a[max(0,w[0]-240):w[-1]+480]
    if FEL(k): a=korter(a)
    a[:120]*=np.linspace(0,1,120);a[-400:]*=np.linspace(1,0,400)
    fel=FEL(k);db=-13.5 if k in('180','matchshot') else -14.5 if fel else -16.5
    if fel: a=zaal(a,.16 if k in('180','matchshot') else .11)
    # compressie: zachte lettergrepen omhoog, zodat ook een telefoonluidspreker alles laat horen
    e=np.sqrt(np.convolve(a**2,np.ones(720)/720,'same'))+1e-5;ref=np.percentile(e,90);a=a*np.clip((ref/np.maximum(e,ref*.12))**.35,.7,2.1)
    luid=lambda x:np.sqrt((x[np.abs(x)>np.abs(x).max()*.03]**2).mean())
    for _ in range(4): a=a*(10**(db/20)/luid(a));a=np.where(abs(a)>.7,np.sign(a)*(.7+.25*np.tanh((abs(a)-.7)/.25)),a)
    voor=400 if k.startswith('leg_') or k.startswith('ln_') else 230 if k.startswith('yr_') else 60 # adempauze voor een nieuwe zin
    if k.startswith('n_') : voor=40
    na=70 if (k.startswith(('gs_','n_')) or k in('matchshot','gameshot')) else 160
    a=np.concatenate([np.zeros(int(voor*24)),a,np.zeros(int(na*24))]).astype(np.float32)
    b=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','24000','-ac','1','-i','-','-b:a','48k','-map_metadata','-1','-id3v2_version','0','-f','mp3','-'],input=a.tobytes(),capture_output=True).stdout
    assert b[0]==0xff,(k,b[:4]);return k,b
def bundel(n,ks,naam):
    with ThreadPoolExecutor(4) as p: r=list(p.map(lambda k:maak(n,k,bron(n,k)),ks))
    ix={};o=b''
    for k,b in r: ix[k]=[len(o),len(b)];o+=b
    open(f'{UIT}/{naam}.bin','wb').write(o);json.dump(ix,open(f'{UIT}/{naam}.json','w'),separators=(',',':'));print(naam,len(ix),len(o))
def bron(n,k):   # omroeper 1 = de diepe Britse stem, 2 = de standaardstem van Chatterbox
    return f"{'felb' if n==1 else 'feld'}/{k}.wav" if FEL(k) else f'rustig/2-{k}.wav' if n==1 else f'kalm2/{k}.wav'
keys=[str(v) for v in range(181)]+[f'yr_{v}' for v in range(1,171)]+[f'{p}_{i}' for i in range(1,16) for p in('gs','leg','ln')]+['gameshot','matchshot','gameon','killer','eruit','winnaar','is_killer','is_eruit','wint','start']
VAAK=[str(v) for v in(0,26,41,45,60,5,7,1,20,21,22,25,30,36,38,40,42,43,44,46,47,50,55,57,58,59,61,65,66,70,76,78,80,81,83,85,95,97,99,100,140,180,121,125,134,137,135,133,120)]+['gs_1','ln_1','start','leg_1','gs_2','ln_2','ln_3','leg_2','leg_3','gameon','yr_40','yr_32','yr_36','yr_20','yr_16','yr_60','yr_80','yr_100']
keys=VAAK+[k for k in keys if k not in VAAK] # wat het meest valt staat vooraan en is dus het eerst binnen
if __name__=='__main__':
    for n in (1,2): bundel(n,keys,f'omroeper-{n}');bundel(n,namen,f'namen-{n}')
    for e in('bin','json'): open(f'{UIT}/pijlen.{e}','wb').write(open(f'pijl/pijlen.{e}','rb').read())
