from PIL import Image,ImageDraw,ImageFilter
import numpy as np,math,random
w,h=720,1280
Y,X=np.mgrid[:h,:w].astype('f')
def fog(seed):
 rng=np.random.default_rng(seed)
 n=0
 for i in range(7):
  a=2**i
  n=n+np.array(Image.fromarray(rng.standard_normal((6*a,4*a)).astype('f')).resize((w,h),Image.Resampling.BILINEAR))*0.69**i
 return n
noise=fog(17)
def sky(i):
 c=np.exp(-((Y-590)/290)**2)
 sun=np.exp(-((Y-511)**2+(X-510)**2)/13500)
 return np.stack([np.clip(x+c*y+sun*s+noise*13,0,255) for x,y,s in zip([19,33,51],[218,151,88] if i==4 else [140,133,116],[100,110,135])],2).astype('uint8')
def skyline(layer,i):
 rand=random.Random(80+layer)
 im=Image.new('RGBA',(w,h))
 d=ImageDraw.Draw(im)
 x=-20
 while x<w:
  width=rand.randint(14,44)+layer*13
  height=rand.randint(90,280)+(120 if rand.random()<.15 else 0)
  y=780-height-layer*13
  if i==7:y+=110
  if 350<x<620 and i==4:y+=85
  base=rand.randrange(5,21)+[106,58,16,0][layer]
  color=(base,base+14,base+23,255)
  face=(base+26,base+30,base+32,255)
  d.rectangle((x,y,x+width,1280),color)
  d.rectangle((x+width*.71,y,x+width,1280),face)
  d.rectangle((x+5,y-8,x+width*.7,y),color)
  if rand.random()<.6:d.line((x+10,y,x+10,y-rand.randint(8,57)),color,2)
  for a in range(x+4,x+width-4,6+layer):
   for b in range(y+4,900,9+layer):
    shade=rand.randint(0,19)
    light=(252,194,108,225) if rand.random()<.12 else (base+shade,base+shade+13,base+shade+18,220)
    d.rectangle((a,b,a+3,b+4),light)
  x+=width+rand.randint(1,6+layer*28)
 return im
def urban(i):
 town=Image.new('RGBA',(w,h))
 for j in range(3):town.alpha_composite(skyline(j,i))
 bg=sky(i)
 spray=fog(40)
 def draw(t):
  im=Image.fromarray(bg)
  im.paste(town,(0,0),town)
  d=ImageDraw.Draw(im,'RGBA')
  if i==7:
   # Breaking crest grows into the foreground, moving east.
   u=(X+160-t*800)/255
   crest=816-419*np.exp(-(u**2)*.71)+44*noise+8*np.sin(X/55+t*6)
   foam=np.clip(1-np.abs(Y-crest)*.012+spray*.18,0,1)
   depth=Y-crest
   water=np.array(im).astype('f')
   for j,v in enumerate([19,84,104]):
    ocean=v+spray*10+noise*6+foam*(232-v)-np.clip(depth/7,0,75)
    alpha=np.clip(depth/55+.4,0,1)
    water[:,:,j]=water[:,:,j]*(1-alpha)+ocean*alpha
   im=Image.fromarray(np.clip(water,0,255).astype('uint8'))
   d=ImageDraw.Draw(im,'RGBA')
  r=random.Random(440)
  for k in range(460 if i!=4 else 138):
   x=(r.random()*1100+t*r.uniform(900,3400))%1100-200
   y=r.uniform(260,890)+math.sin(t*9+k)*22
   l=r.randint(14,148)
   c=(255,229,179,r.randint(30,125)) if i==4 else (216,238,242,r.randint(26,111))
   if i==7:
    y=835-415*math.exp(-.71*((x+160-t*800)/255)**2)+r.gauss(0,62)
    l=l*.12
   d.line((x,y,x+l,y+l*.055*math.cos(t*12+k)),c,r.randint(1,3))
  return im
 return draw
