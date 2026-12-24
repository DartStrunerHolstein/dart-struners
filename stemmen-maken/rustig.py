# Alle rustige zinnen en namen voor omroeper 1 (Kokoro, stem bm_lewis), onbewerkt
import json,os,sys,re,numpy as np,soundfile as sf
from num2words import num2words
import onnxruntime as ort
o=ort.SessionOptions();o.intra_op_num_threads=int(os.environ.get('T','1'))
from kokoro_onnx import Kokoro
K=Kokoro.from_session(ort.InferenceSession('kok/kokoro-v1.0.onnx',o),'kok/voices-v1.0.bin')
ST={1:'bm_george',2:'bm_lewis',3:'bm_fable'}
ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth']
V=set(K.tokenizer.vocab)
ANG=set('Michael Kevin Mitchell Brian Danny Jimmy Jeffrey Wesley Kelly Ryan Steven Mike Dave Glenn Jack Jerry Jim Johnny John Joey Jennifer Jessica Jordy Harry Eddy Bob Barry Bennie Berry Brenda Britt Charlotte Cindy Debbie Donny Freddy Henny Ian Joyce Justin Kim Melanie Michelle Nancy Nick Nicky Patty Rachel Raymond Richard Rick Ricky Robbie Ronnie Roy Samantha Sharon Sharona Simon Tamara Tim Tommy Tonny Tom Vincent Wendy James Scott Kenny Dennis Dirk Ross Dean Sam Appie Ronny Quincy Roger'.split())
EIGEN={'Dennes':'dˈɛnəs'}
def ph(t,l):
    if l!='en-gb' and any(re.sub(r'\W','',w) in ANG or re.sub(r'\W','',w) in EIGEN for w in t.split()):
        r=[]
        for w in t.split():
            k=re.sub(r'\W','',w);r.append(EIGEN[k]+('!' if '!' in w else '') if k in EIGEN else ph1(w,'en-gb' if k in ANG else l))
        return ' '.join(r)
    return ph1(t,l)
def ph1(t,l):
    p=K.tokenizer.phonemize(t,l) if l in('en-gb',) else __import__('phonemizer').phonemize(t,l,backend='espeak',preserve_punctuation=True,with_stress=True)
    if l!='en-gb':
        for a,b in (('øː','ɜː'),('ø','ɜː'),('œy','aʊ'),('yː','uː'),('y','uː'),('ʏ','ʌ'),('œ','ɜː'),('ɣ','x'),('ʋ','v'),('ç','ʃ'),('ʀ','ɹ'),('ʁ','ɹ'),('ɾ','ɹ'),('r','ɹ'),('ɑ','a'),('ɵ','ʌ'),('ɕ','ʃ'),('ʑ','ʒ'),('ts','ts')): p=p.replace(a,b)
    p=p.replace('g','ɡ');p=re.sub(r'\([a-z-]+\)','',p)
    return ''.join(c for c in p.strip() if c in V)
# duidelijk -teen: de klemtoon achteraan, anders klinkt 115 als 150
tien=lambda p:re.sub(r'ˈ(\w+?)(tˌ?iːn)(?=\W*$)',lambda m:'ˌ'+m[1]+'tˈiːn',p)
J=[]
for n in (2,):
    d={1:0,2:1.5,3:.5}[n]
    J.append((n,'0','No score.','en-gb',.95,0+d,1.1))
    for v in range(1,100): J.append((n,str(v),num2words(v).replace('-',' ').capitalize()+'!','en-gb',1.0,(.7 if v<60 else 1.8)+d,1.15 if v<60 else 1.3))
    for v in range(1,171): J.append((n,f'yr_{v}','You require '+num2words(v).replace('-',' ')+'.','en-gb',1.05,.5+d,1.15))
    for i in range(1,16): J+=[(n,f'leg_{i}',ORD[i].capitalize()+' leg. Game on!','en-gb',1.02,1+d,1.25),(n,f'ln_{i}',ORD[i].capitalize()+' leg,','en-gb',1.0,1+d,1.2)]
    J+=[(n,'start','to throw first. Game on!','en-gb',1.0,1+d,1.25),(n,'gameon','Game on!','en-gb',1.0,1.5+d,1.3),(n,'killer','is a killer!','en-gb',.95,2+d,1.3),(n,'is_eruit','is out!','en-gb',.95,1+d,1.2),(n,'wint','wins the game!','en-gb',.95,2+d,1.3)]
    J=[(a,'is_killer',*r) if b=='killer' else (a,b,*r) for a,b,*r in J]
    J+=[(n,'killer','Killer!','en-gb',.9,2+d,1.3),(n,'eruit',"You're out!",'en-gb',.95,1+d,1.2)]
    for k,t,l in json.load(open('namen.json')): J.append((n,k,t+'!',l,.92,1.6+d,1.25))
os.makedirs('rustig',exist_ok=True)
deel,van=int(sys.argv[1]),int(sys.argv[2])
if len(sys.argv)>3: J=[j for j in J if j[1] in sys.argv[3].split(',')]
for n,k,t,l,s,st,r in J[deel::van]:
    f=f'rustig/{n}-{k}.wav'
    if os.path.exists(f) and len(sys.argv)<4: continue
    a,sr=K.create(tien(ph(t,l)),voice=ST[n],speed=s,is_phonemes=True)
    if len(sys.argv)>3: print(n,k,ph(t,l),len(a)/sr)
    sf.write(f,a,sr)
print('KLAAR')
