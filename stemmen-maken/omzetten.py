# Rustige zinnen en namen naar de stem van omroeper 2 (Chatterbox stemomzetting): uitspraak blijft, stem verandert
import torch,os,glob,sys,numpy as np,soundfile as sf,librosa
torch.set_num_threads(4)
from chatterbox.vc import ChatterboxVC
from chatterbox.tts import ChatterboxTTS
vc=ChatterboxVC.from_pretrained('cpu');vc.ref_dict=ChatterboxTTS.from_pretrained('cpu').conds.gen
os.makedirs('kalm2',exist_ok=True);F=[f for f in sorted(glob.glob('rustig/2-*.wav')) if not os.path.exists('kalm2/'+os.path.basename(f)[2:])]
P=np.zeros(int(.35*24000),np.float32);b=[];n=0;groep=[]
for f in F:
    a,sr=sf.read(f,dtype='float32');a,_=librosa.effects.trim(a,top_db=40)
    if n+len(a)+len(P)>18*24000: groep.append(b);b=[];n=0
    b.append((f,a));n+=len(a)+len(P)
if b: groep.append(b)
if len(sys.argv)>1: groep=groep[:int(sys.argv[1])]
import time
for gi,b in enumerate(groep):
    t=time.time();x=np.concatenate([P]+[y for f,a in b for y in(a,P)]);sf.write('kalm2.tmp.wav',x,24000);w=vc.generate('kalm2.tmp.wav')[0].numpy();q=len(P)
    for f,a in b:
        s=w[max(0,q-int(.12*24000)):q+len(a)+int(.16*24000)];s,_=librosa.effects.trim(s,top_db=36);sf.write('kalm2/'+os.path.basename(f)[2:],s,24000);q+=len(a)+len(P)
    print(gi+1,len(groep),'%.0fs'%(time.time()-t),len(x),len(w),flush=True)
print('KLAAR')
