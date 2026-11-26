"""Palette-crunch the Shrink bake: python tools/crunch_shrink.py"""
import os
from PIL import Image, ImageEnhance
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(os.path.join(R, 'tools', 'bakes', 'm_shrink_raw.png')).convert('RGB').resize((128, 128), Image.BOX)
im = ImageEnhance.Contrast(im).enhance(1.15)
im = im.quantize(colors=40, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
im.save(os.path.join(R, 'assets', 'tex', 'm_shrink.png'), optimize=True)
print('shrink', os.path.getsize(os.path.join(R, 'assets', 'tex', 'm_shrink.png')))
