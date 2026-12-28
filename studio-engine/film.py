"""Local 9:16 production. Inputs are structured data, never commands."""
from pathlib import Path
import json, math, subprocess, sys, wave, random
from functools import lru_cache
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from piper_tts import PiperVoice,SynthesisConfig
import imageio_ffmpeg as ff
from city import urban

data=Path(__file__).resolve().parents[1]/'data'/'cinema'
story=json.loads(Path('info.json').read_text(encoding='utf-8-sig'))
scenes=story['scenes']
fps=24
rate=48000
samples=rate//fps
total=story['seconds']*fps
exe=ff.get_ffmpeg_exe()
def command(*args):
    return subprocess.check_output([exe,'-nostdin','-loglevel','error','-y',*args])

def narrate():
    print('Recording English narration',flush=True)
    voice=PiperVoice.load(data/'speech.onnx')
    lengths=[]
    for i,scene in enumerate(scenes):
        with wave.open(f'{i}.wav','wb') as w:
            voice.synthesize_wav(scene['text'],w,SynthesisConfig(speaker_id=3,length_scale=1.16,noise_scale=.38,noise_w_scale=.4))
        with wave.open(f'{i}.wav','rb') as w:
            lengths.append(w.getnframes()/w.getframerate())
    # Allocate frames by measured speech. Use integer boundaries to eliminate cumulative drift.
    gap=min(9,int(total*.13/len(scenes)))
    spans=np.rint(np.cumsum([0]+lengths)/sum(lengths)*(total-gap*len(scenes))).astype(int)
    counts=np.diff(spans)+gap
    speed=sum(lengths)*fps/(total-len(scenes)*gap)
    if speed>1.55: raise ValueError('Too much narration for the selected duration')
    speed=max(.84,speed)
    audio=np.zeros(total*samples,'f')
    starts=np.cumsum([0]+counts.tolist())
    cues=[]
    def stamp(frame):
        ms=round(frame*1000/fps)
        return f'00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}'
    for i,count in enumerate(counts):
        raw=command('-i',f'{i}.wav','-af',f'atempo={speed:.5f},highpass=f=75,acompressor=threshold=0.11:ratio=3:attack=5:release=100','-ar',str(rate),'-f','f32le','-')
        y=np.frombuffer(raw,'<f4').copy()
        length=min(len(y),(count-2)*samples)
        y=y[:length]
        y*=min(.15/max(.001,np.std(y)),.84/max(.001,abs(y).max()))
        y[-400:]*=np.linspace(1,0,len(y[-400:]))
        start=starts[i]+2
        audio[start*samples:start*samples+len(y)]=y
        scenes[i]['speechFrames']=max(1,round(len(y)/samples))
        cues.append(f"{i+1}\n{stamp(start)} --> {stamp(start+len(y)/samples)}\n{scenes[i]['text']}\n")
        Path(f'{i}.wav').unlink()
    Path('captions.srt').write_text('\n'.join(cues),encoding='utf8')
    rng=np.random.default_rng(3)
    seconds=story['seconds']
    x=np.arange(len(audio))/rate
    def noise(hz):
        return np.interp(x,np.arange(hz*seconds+1)/hz,rng.standard_normal(hz*seconds+1))
    bed=.019*noise(100)+.008*noise(380)
    wind=noise(1800)
    for i,start in enumerate(starts[:-1]):
        a=start*samples
        b=min(a+rate,len(audio))
        t=x[:b-a]
        bed[a:b]+=.085*np.sin(2*np.pi*(45*t+2*(1-np.exp(-20*t))))*np.exp(-5*t)
        if scenes[i]['shot'] in ('wind','clouds','wave'):
            bed[a:b]+=.032*wind[a:b]*np.sin(t*np.pi)
    audio+=bed*np.clip((seconds-x)*2,0,1)
    with wave.open('mix.wav','wb') as w:
        w.setparams((1,2,rate,0,'NONE','not compressed'))
        w.writeframes((np.clip(audio,-.98,.98)*32767).astype('<i2').tobytes())
    return counts

@lru_cache(None)
def font(size):
    for f in ['C:/Windows/Fonts/arialbd.ttf','/System/Library/Fonts/Supplemental/Arial Bold.ttf','DejaVuSans-Bold.ttf']:
        try:return ImageFont.truetype(f,size)
        except OSError:pass
    raise RuntimeError('Missing font')
def text(d,y,phrase,size,color='white'):
    size=min(size,int(55500/max(1,font(100).getlength(phrase))))
    d.text((348,y),phrase,anchor='mm',font=font(max(9,size)),fill=color,stroke_width=2,stroke_fill='#0c1320')
def wrap(src):
    rows=[]
    for token in src.split():
        for k in range(0,len(token),20):
            word=token[k:k+20]
            if rows and len(rows[-1])+len(word)<20:rows[-1]+=' '+word
            else:rows.append(word)
    return rows
gold='#ffbf61'
mask=Image.fromarray(np.uint8(215*np.clip((np.arange(1280)-610)/305,0,1)+150*np.clip((350-np.arange(1280))/185,0,1))).resize((720,1280))
black=Image.new('RGB',(720,1280),(4,10,19))
def landscape(i):
    rng=random.Random(i)
    arr=np.linspace([12,18,52],[253,155,91],760,dtype=np.uint8)
    sky=Image.fromarray(arr.reshape(760,1,3)).resize((720,1280))
    layers=[]
    for k in range(5):
        y=620+k*71
        layers.append([(x,y+rng.randint(-38,32)+66*math.sin(x/90+k)) for x in range(-180,980,18)])
    def get(t):
        im=sky.copy()
        d=ImageDraw.Draw(im)
        d.ellipse((330,396-47*t,564,630-47*t),'#ffe9b7')
        for k,points in enumerate(layers):
            d.polygon([(x-k*26*t,y) for x,y in points]+[(790,1280),(-100,1280)],['#965873','#653c63','#473459','#30274a','#171f3a'][k])
        return im
    return get
def backgrounds(i,s,count):
    shot=s['shot']
    if shot in ('city','wave','wind'):
        draw=urban({'city':4,'wave':7,'wind':6}[shot])
        for j in range(count):yield draw(j/count)
    elif shot in ('type','mountains'):
        draw=landscape(i)
        for j in range(count):yield draw(j/count)
    else:
        base={'earth':0,'equator':1,'orbit':2,'stop':3,'clouds':5,'gravity':10}[shot]
        f=data/f'base{base}.mp4'
        # Stretch one complete shot to the narration instead of looping the action.
        n=ff.count_frames_and_secs(str(f))[0]
        reader=ff.read_frames(str(f),output_params=['-vf',f'setpts={count/n:.7f}*PTS,fps=24,tpad=stop_mode=clone:stop_duration=10'])
        next(reader)
        try:
            for j in range(count):yield Image.frombytes('RGB',(720,1280),next(reader))
        finally:reader.close()

def paint(im,i,s,j,count,frame):
    t=j/count
    im.paste(black,mask=mask)
    d=ImageDraw.Draw(im,'RGBA')
    label=s['label'] or (story['title'] if i==0 else '')
    if s['shot']=='type':
        rows=wrap(label or ' '.join(s['text'].split()[:4]))
        for k,row in enumerate(rows[:4]):text(d,395+k*70-18*t,row.upper(),62,gold if k==0 else 'white')
    elif label:text(d,192,label.upper(),35)
    d.line((304,129,392,129),gold,4)
    if s['shot']=='equator':
        d.line((0,497,720,497),(254,193,96,166),3)
        a=60+580*t
        d.ellipse((a-10,487,a+10,507),gold,'white',2)
    if s['shot']=='gravity':
        for a in [-.8,0,.8]:
            x,y=math.sin(a),-math.cos(a)
            d.line((360+x*335,535+y*335,360+x*218,535+y*218),gold,5)
            for b in [-.5,.5]:
                d.line((360+x*218,535+y*218,360+x*218+20*math.sin(a+b),535+y*218-20*math.cos(a+b)),gold,4)
    rows=wrap(s['text'])
    weights=np.cumsum([len(row.split()) for row in rows])
    pos=(j-2)/s['speechFrames']*weights[-1]
    active=min(len(rows)-1,np.searchsorted(weights,pos,side='right'))
    first=active//2*2
    for k,row in enumerate(rows[first:first+2]):
        text(d,925+62*k,row,51,gold if first+k==active else 'white')
    d.line((88,1070,608,1070),(255,255,255,90),2)
    d.line((88,1070,88+int(520*frame/total),1070),gold,3)
    return im

counts=narrate()
writer=ff.write_frames('movie.mp4',(720,1280),fps=24,codec='libx264',macro_block_size=1,quality=None,
    audio_path='mix.wav',audio_codec='aac',output_params=['-preset','veryfast','-crf','17','-threads','4','-movflags','+faststart'])
writer.send(None)
frame=0
try:
    for i,(s,n) in enumerate(zip(scenes,counts)):
        print('Rendering scene',i+1,'of',len(scenes),flush=True)
        for j,image in enumerate(backgrounds(i,s,int(n))):
            writer.send(paint(image,i,s,j,n,frame).tobytes())
            frame+=1
finally:writer.close()
print('Checking the MP4',flush=True)
if ff.count_frames_and_secs('movie.mp4')[0]!=total:raise ValueError('Unexpected frame count')
command('-xerror','-i','movie.mp4','-map','0:v:0','-map','0:a:0','-f','null','-')
Path('mix.wav').unlink()
