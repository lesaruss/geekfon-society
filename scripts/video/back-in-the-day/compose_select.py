import sys, os
from PIL import Image, ImageDraw, ImageFont
D=sys.argv[1]; OUT=sys.argv[2]
W,H=1920,1080
FONT=None
for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf','/usr/share/fonts/dejavu/DejaVuSansMono-Bold.ttf']:
    if os.path.exists(p): FONT=p
def ptext(txt, px, scale, color, shadow=(0,0,0)):
    f=ImageFont.truetype(FONT, px)
    l,t,r,b=f.getbbox(txt); w,h=r-l+2,b-t+2
    im=Image.new('RGBA',(w+1,h+1),(0,0,0,0)); d=ImageDraw.Draw(im); d.fontmode='1'
    d.text((1-l,1-t),txt,font=f,fill=shadow); d.text((-l,-t),txt,font=f,fill=color)
    return im.resize((im.width*scale,im.height*scale),Image.NEAREST)
bg=Image.new('RGB',(W,H),(14,12,38)); d=ImageDraw.Draw(bg)
for y in range(0,H,8):  # scanline bands
    if (y//8)%2==0: d.rectangle([0,y,W,y+3],fill=(18,16,48))
import random; random.seed(7)
for _ in range(160):
    x,y=random.randrange(W),random.randrange(H); s=random.choice([4,4,8]); d.rectangle([x,y,x+s-1,y+s-1],fill=random.choice([(90,90,160),(140,140,220),(200,200,255)]))
title=ptext('CHOOSE YOUR ARTIST',14,5,(255,214,64),(120,40,90)); bg.paste(title,((W-title.width)//2,36),title)
# left preview panel
d.rectangle([60,160,640,1020],fill=(8,8,24),outline=(255,214,64),width=8)
full=Image.open(os.path.join(D,'logan-full.png')).convert('RGB')
full=full.resize((full.width//4,full.height//4),Image.NEAREST)
small=full.copy()
for pt in [(0,0),(small.width-1,0),(0,small.height-1),(small.width-1,small.height-1),(small.width//2,0)]:
    ImageDraw.floodfill(small,pt,(8,8,24),thresh=34)
full=small.resize(full.size,Image.NEAREST)
px=full.load()
for yy in range(full.height):
    for xx in range(full.width):
        r,g,b=px[xx,yy]
        if max(r,g,b)<52 and b>=r: px[xx,yy]=(8,8,24)
full=full.resize((540,int(540*full.height/full.width)),Image.LANCZOS)
fy=180; crop=full.crop((0,0,540,min(full.height,700))); bg.paste(crop,(80,fy))
nm=ptext('LOGAN RUSSELL',12,4,(255,255,255)); bg.paste(nm,(60+(580-nm.width)//2,900),nm)
tag=ptext('HIP-HOP',10,3,(120,230,220)); bg.paste(tag,(60+(580-tag.width)//2,960),tag)
order=[('logan','LOGAN'),('lola','LOLA'),('roxanne','ROXANNE'),('riku','RIKU'),('lex','LEX'),('likkle-bro','LIKKLE BRO'),('likkle-sis','LIKKLE SIS'),('nilo-wave','NILO WAVE'),('vuka','VUKA'),('shamanic-resin','SHAMANIC RESIN'),('straight-and-narrow','STRAIGHT & NARROW'),('rustblood-prophets','RUSTBLOOD PROPHETS')]
T=228; GX=40; GY=72; X0=640+(1280-(4*228+3*40))//2; Y0=176
for k,(slug,name) in enumerate(order):
    c,r=k%4,k//4; x=X0+c*(T+GX); y=Y0+r*(T+GY)
    im=Image.open(os.path.join(D,slug+'.png')).convert('RGB').resize((T,T),Image.LANCZOS)
    d.rectangle([x-6,y-6,x+T+5,y+T+5],fill=(0,0,0)); bg.paste(im,(x,y))
    d.rectangle([x-6,y-6,x+T+5,y+T+5],outline=(90,90,150),width=4)
    lbl=ptext(name,8 if len(name)>12 else 9,3,(255,255,255))
    if lbl.width>T+GX-4: lbl=lbl.resize((T+GX-4,lbl.height),Image.NEAREST)
    bg.paste(lbl,(x+(T-lbl.width)//2,y+T+26),lbl)
    if slug=='logan':
        for i in range(3): d.rectangle([x-14-i*4,y-14-i*4,x+T+13+i*4,y+T+13+i*4],outline=(255,214,64) if i!=1 else (255,90,40),width=4)
        p1=ptext('1P',10,3,(255,90,40),(0,0,0)); bg.paste(p1,(x-18,y-50),p1)
bg.save(OUT,quality=92)
print(bg.size)
