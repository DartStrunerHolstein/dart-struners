# Onduidelijke zinnen van omroeper 2 rechtstreeks opnieuw maken: python herstel.py 4 6 yr_115 ...
import sys,re,torch,numpy as np,soundfile as sf,librosa
from num2words import num2words
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
torch.set_num_threads(4);torch.manual_seed(5)
m=ChatterboxTTS.from_pretrained('cpu');W=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=4)
no=lambda t:re.sub(r'[^a-z]','',re.sub(r'\d+',lambda q:num2words(int(q[0])),t.lower()).replace(' and ',' ').replace('a hundred','one hundred'))
for k in sys.argv[1:]:
    v=num2words(int(k.replace('yr_',''))).replace('-',' ');t=f'You require {v}.' if k.startswith('yr_') else v.capitalize()+'!'
    for i in range(10):
        w=m.generate(t,exaggeration=.5,cfg_weight=.5)[0].numpy();w,_=librosa.effects.trim(w,top_db=36);x=librosa.resample(w,orig_sr=24000,target_sr=16000)
        h=' '.join(s.text for s in W.transcribe(np.concatenate([np.zeros(4000,np.float32),x,np.zeros(4000,np.float32)]),language='en',beam_size=3)[0]);d=len(w)/24000
        ok=no(h)==no(t) and .35<d<3.2;print(k,ok,repr(h),'%.2f'%d,flush=True)
        if ok: sf.write(f'kalm2/{k}.wav',w,24000);break
print('KLAAR')
