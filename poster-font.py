"""Rebuild the small offline lettering atlas with Python, Pillow and fonttools[woff].
Run from the repository root after changing any printed poster labels.
"""
import io
import json
from pathlib import Path
import re
import struct
import zlib
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

assets = Path('assets')
src = Path('src')
keys = set('鹈鹕骑行大冒险|谁能打败开发者？|开发者AI|开发者挑战|扫码挑战|扫码开玩|扫码进车库|小鱼|单关得分|用时|打败开发者！|挑战完成|不分胜负|超越我的纪录|载具闯关|金环|贝壳|海星'.split('|'))
keys.update(re.findall(r"name: tr\('([^']+)'\)", (src/'course.js').read_text('utf8').split('export const paints')[0])[:5])
garage = (src/'garage.js').read_text('utf8')
for key in ['models', 'titles']:
    keys.update(re.findall(r"tr\('([^']+)'\)", garage.split('const '+key+' = () => [')[1].split(']')[0]))

def load(name, size):
    font = TTFont(assets/(name+'.woff2'))
    cmap = font.getBestCmap()
    data = io.BytesIO()
    font.flavor = None
    font.save(data)
    data.seek(0)
    return set(cmap), ImageFont.truetype(data, size=size)

fonts = [load(name, 100) for name in ['baloo','ferry','tc','jp','kr']]
alphabet = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,?!:/-+()# %")
for tag in ['zh-CN','en','zh-TW','ko','ja']:
    catalog = {} if tag=='zh-CN' else json.loads((src/'locales'/(tag+'.json')).read_text('utf8'))
    for key in keys:
        alphabet.update(catalog.get(key, key))

# One alpha channel, 100 units per em, bearings relative to the baseline.
output = bytearray()
for char in sorted(alphabet):
    font = next((font for cmap,font in fonts if ord(char) in cmap), None)
    if not font:
        raise ValueError('Missing character '+repr(char))
    x, y, end_x, end_y = font.getbbox(char,anchor='ls')
    width, height = end_x-x,end_y-y
    glyph = Image.new('L', (width,height))
    ImageDraw.Draw(glyph).text((-x,-y),char,font=font,fill=255,anchor='ls')
    output.extend(struct.pack('<HbbBBB',ord(char),x,y,width,height,round(font.getlength(char))))
    output.extend(glyph.tobytes())
file = assets/'poster.bin'
file.write_bytes(zlib.compress(output,9))
print(len(alphabet),'characters',file.stat().st_size,'bytes')
