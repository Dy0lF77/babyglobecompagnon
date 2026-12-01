import sys, os, json, shutil; sys.path.insert(0,'.')
from babyglobe import draw, ANIMS, DUR, W, H
from PIL import Image
D='pack'; shutil.rmtree(D,ignore_errors=True)
for d in ('frames','gif_transparent','gif_white'): os.makedirs(f'{D}/{d}')
S=6; maxn=max(len(v) for v in ANIMS.values())
sheet=Image.new('RGBA',(W*maxn,H*len(ANIMS)),(0,0,0,0)); meta={'frameWidth':W,'frameHeight':H,'animations':{}}
for r,(name,frames) in enumerate(ANIMS.items()):
    imgs=[draw(**f) for f in frames]
    meta['animations'][name]={'row':r,'frames':len(imgs),'frameDurationMs':DUR[name]}
    for i,im in enumerate(imgs):
        sheet.paste(im,(i*W,r*H)); im.save(f'{D}/frames/{name}_{i}.png')
        im.resize((W*S,H*S),Image.NEAREST).save(f'{D}/frames/{name}_{i}_x{S}.png')
    big=[im.resize((W*S,H*S),Image.NEAREST) for im in imgs]
    white=[Image.alpha_composite(Image.new('RGBA',b.size,(255,255,255,255)),b).convert('P',palette=Image.ADAPTIVE) for b in big]
    white[0].save(f'{D}/gif_white/{name}.gif',save_all=True,append_images=white[1:],duration=DUR[name],loop=0)
    tr=[]
    for b in big:
        p=b.convert('RGB').convert('P',palette=Image.ADAPTIVE,colors=255)
        mask=b.split()[3].point(lambda a:255 if a<128 else 0)
        p.paste(255,mask=mask); tr.append(p)
    tr[0].save(f'{D}/gif_transparent/{name}.gif',save_all=True,append_images=tr[1:],duration=DUR[name],loop=0,transparency=255,disposal=2)
sheet.save(f'{D}/babyglobe_spritesheet.png')
sheet.resize((sheet.width*4,sheet.height*4),Image.NEAREST).save(f'{D}/babyglobe_spritesheet_x4.png')
json.dump(meta,open(f'{D}/babyglobe_spritesheet.json','w'),indent=2)
shutil.copy('babyglobe.py',f'{D}/babyglobe.py')
