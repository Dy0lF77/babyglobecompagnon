import sys, os, json, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import babyglobe as B
from PIL import Image
D = 'pack'; shutil.rmtree(D, ignore_errors=True)
for d in ('frames', 'frames256', 'gif_transparent', 'gif_white'): os.makedirs(f'{D}/{d}')
S = 64; maxn = max(len(v) for v in B.ANIMS.values())
sheet = Image.new('RGBA', (S * maxn, S * len(B.ANIMS)), (0, 0, 0, 0))
meta = {'frameWidth': S, 'frameHeight': S, 'animations': {}}
for r, (name, frames) in enumerate(B.ANIMS.items()):
    imgs = [B.frame(**f) for f in frames]
    meta['animations'][name] = {'row': r, 'frames': len(imgs), 'frameDurationMs': B.DUR[name]}
    for i, im in enumerate(imgs):
        sheet.paste(im, (i * S, r * S)); im.save(f'{D}/frames/{name}_{i}.png')
        im.resize((256, 256), Image.NEAREST).save(f'{D}/frames256/{name}_{i}.png')
    big = [im.resize((S * 6, S * 6), Image.NEAREST) for im in imgs]
    white = [Image.alpha_composite(Image.new('RGBA', b.size, (255, 255, 255, 255)), b).convert('P', palette=Image.ADAPTIVE) for b in big]
    white[0].save(f'{D}/gif_white/{name}.gif', save_all=True, append_images=white[1:], duration=B.DUR[name], loop=0)
    tr = []
    for b in big:
        p = b.convert('RGB').convert('P', palette=Image.ADAPTIVE, colors=255)
        p.paste(255, mask=b.split()[3].point(lambda a: 255 if a < 128 else 0)); tr.append(p)
    tr[0].save(f'{D}/gif_transparent/{name}.gif', save_all=True, append_images=tr[1:], duration=B.DUR[name], loop=0, transparency=255, disposal=2)
sheet.save(f'{D}/babyglobe_spritesheet.png')
sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(f'{D}/babyglobe_spritesheet_x4.png')
json.dump(meta, open(f'{D}/babyglobe_spritesheet.json', 'w'), indent=1)
print(json.dumps({k: v['frames'] for k, v in meta['animations'].items()}))
