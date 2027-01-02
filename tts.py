import json,re,sys,wave,io,numpy as np,glob
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
ort=Onnxruntime.load_once(filename=glob.glob('ort/**/libvoicevox_onnxruntime.so*',recursive=True)[0])
s=Synthesizer(ort,OpenJtalk('dic/open_jtalk_dic_utf_8-1.11'))
with VoiceModelFile.open('15.vvm') as m: s.load_voice_model(m)
SID=13; SP=1.5625
# (id, [ (caption, reading) ], gap after)
L=json.load(open('script.json'))
def moras(q): 
    out=[]
    for a in q.accent_phrases:
        for m in a.moras: out.append(((m.consonant_length or 0)+m.vowel_length,m.text))
        if a.pause_mora: out.append(((a.pause_mora['vowel_length'] if isinstance(a.pause_mora,dict) else a.pause_mora.vowel_length),None))
    return out
SR=24000;t=0.0;parts=[];caps=[];lines=[]
for l in L:
    txt=''.join(r for _,r in l['c'])
    q=s.create_audio_query(txt,SID); q.speed_scale=SP; q.pre_phoneme_length=.05; q.post_phoneme_length=.05
    q.intonation_scale=l.get('into',1.0); q.pitch_scale=l.get('pitch',0.0)
    w=wave.open(io.BytesIO(s.synthesis(q,SID))); a=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    ms=moras(q); tt=t+.05/SP; i=0; kana=''.join(m[1] or '、' for m in ms)
    for c,r in l['c']:
        n=sum(1 for m in moras(s.create_audio_query(r,SID)) if m[1])
        st=None
        while i<len(ms) and (n>0 or ms[i][1] is None):
            if st is None and ms[i][1]: st=tt
            tt+=ms[i][0]/SP; n-=ms[i][1] is not None; i+=1
        caps.append(dict(id=l['id'],s=round(st,3),e=round(tt,3),t=c))
    if i!=len(ms): print('MORA MISMATCH',l['id'],i,len(ms))
    d=len(a)/SR; lines.append(dict(id=l['id'],s=round(t,3),e=round(t+d,3),k=kana)); parts.append(a)
    g=l['gap']; parts.append(np.zeros(int(g*SR),np.int16)); t+=d+int(g*SR)/SR
a=np.concatenate(parts); w=wave.open('voice.wav','wb'); w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(a.tobytes());w.close()
json.dump(dict(caps=caps,lines=lines,total=len(a)/SR),open('timing.json','w'),ensure_ascii=False,indent=0)
for l in lines: print(l)
for c in caps: print(c['s'],c['e'],c['t'])
print(len(a)/SR)
