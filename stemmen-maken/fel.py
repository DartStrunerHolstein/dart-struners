# Felle zinnen: python fel.py <deel> <rekenkernen> <voorbeeldstem.wav of eigen> <map> <aantal delen>
import sys,os,re,torch,numpy as np,soundfile as sf,librosa,random
part=int(sys.argv[1]);torch.set_num_threads(int(sys.argv[2]));torch.manual_seed(7+part)
from num2words import num2words
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
W=WhisperModel('small.en',compute_type='int8',cpu_threads=2);m=ChatterboxTTS.from_pretrained('cpu')
ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth']
def norm(t):
    t=re.sub(r'(\d+)(st|nd|rd|th)\b',lambda q:num2words(int(q[1]),to='ordinal'),t.lower())
    t=re.sub(r'\d+',lambda q:' '+num2words(int(q[0]))+' ',t);t=re.sub(r'[^a-z ]',' ',t)
    t=re.sub(r'^\s*(a )?hundred','one hundred',t);return ' '.join(w for w in t.split() if w!='and').replace('gameshot','game shot').replace('games shot','game shot')

import time;deel=part;v=sys.argv[3];uitmap=sys.argv[4]
n2w=lambda q:num2words(q).capitalize().replace('-',' ')
J=[('180','One hundred and eighty!',.9)]+[(str(q),n2w(q)+'!',.75 if q>=140 else .7) for q in [140,100,121,125,134,137,135,133,120,101,123,131,105,122]+[q for q in range(101,180) if q not in (121,125,134,137,135,133,120,101,123,131,105,122,140)]]+[('matchshot','Game shot, and the match!',.8),('gameshot','Game shot!',.75),('winnaar','We have a winner!',.75)]+[(f'gs_{i}',f'Game shot, and the {ORD[i]} leg!',.75) for i in range(1,16)]
J=[j for i,j in enumerate(J) if i%int(sys.argv[5])==deel]
if v!='eigen': m.prepare_conditionals(v,exaggeration=.7)
for k,t,e in J:
    out=f'{uitmap}/{k}.wav'
    if os.path.exists(out): continue
    best=None
    for i in range(9):
        w=m.generate(t,exaggeration=e if i<5 else .55,cfg_weight=.3 if i<4 else .5)[0].numpy();w,_=librosa.effects.trim(w,top_db=38);x=librosa.resample(w,orig_sr=24000,target_sr=16000)
        h=' '.join(q.text for q in W.transcribe(x,language='en',beam_size=3)[0]);d=len(w)/24000
        if norm(h)!=norm(t) or d>4 or d<.6: print('  af',k,repr(h),'%.1f'%d,flush=True);continue
        if best is None or len(w)>len(best): best=w
        if k!='180' or i>=3: break
    if best is not None: sf.write(out+'.t.wav',best,24000);os.rename(out+'.t.wav',out);print('OK',k,'%.1fs'%(len(best)/24000),i+1,flush=True)
    else: print('MISLUKT',k,flush=True)
print('KLAAR')
