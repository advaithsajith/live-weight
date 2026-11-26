"""THE SHRINK — the meat organism, built in Blender with the same helpers as Part 1's assets.

    blender -b --factory-startup --python live-weight/tools/make_shrink.py
    python live-weight/tools/crunch_shrink.py

Writes assets/models/shrink.json + tools/bakes/m_shrink_raw.png. Parts:
  node    a floor growth about half a metre across
  mass    the big body, about two metres, with a split down the front
  tendril a tapering rope, 1.6 m, built standing up (lay it down in the game)
  bud     a fist-sized lump for faces, walls and jars
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'hanging-weight', 'tools', 'make_assets.py')
code = open(SRC, encoding='utf-8').read()
head = code[:code.index('# ------------------------------------------------------------------ THE GRADER')]
ns = {'__file__': os.path.join(HERE, 'make_assets.py'), '__name__': 'helpers'}
exec(compile(head, SRC, 'exec'), ns)
globals().update(ns)
random.seed(612)


def meat_mat(nt):
    co = objco(nt)
    meat = mix(nt, noise(nt, co, 7.0, 3.0), rgb(nt, (0.30, 0.012, 0.016)), rgb(nt, (0.62, 0.07, 0.06)))
    fat = ramp(nt, noise(nt, mapping(nt, co, loc=(4, 1, 2)), 16.0, 2.0), [(0.56, 0.0), (0.62, 1.0)])          # marbling
    vein = ramp(nt, wave(nt, mapping(nt, co, loc=(1, 5, 0)), 5.0, 6.0), [(0.0, 0.0), (0.86, 0.0), (0.95, 1.0)])
    c = mix(nt, math(nt, 'MULTIPLY', fat, 0.75), meat, rgb(nt, (0.78, 0.66, 0.5)))
    c = mix(nt, math(nt, 'MULTIPLY', vein, 0.8), c, rgb(nt, (0.12, 0.02, 0.09)))
    return mix(nt, ramp(nt, noise(nt, mapping(nt, co, loc=(9, 9, 9)), 3.0, 2.0), [(0.55, 0.0), (0.75, 1.0)]), c, rgb(nt, (0.1, 0.004, 0.006)))


def maw_mat(nt):
    co = objco(nt)
    return mix(nt, noise(nt, co, 20.0, 2.0), rgb(nt, (0.03, 0.0, 0.002)), rgb(nt, (0.16, 0.01, 0.012)))


MAT['meat'] = material('M_shrinkmeat', meat_mat)
MAT['maw'] = material('M_shrinkmaw', maw_mat)
MAT['tooth'] = material('M_shrinktooth', lambda nt: grime(nt, rgb(nt, (0.72, 0.66, 0.5)), (0.3, 0.12, 0.08), 14.0, 0.7))

s = Asset('shrink', ['meat', 'maw', 'tooth'])


def lump(part, cx, cy, z0, r, h, sides=7, jit=0.3):
    s.loft(part, 'meat', [(z0, r * 0.75, r * 0.75, cx, cy), (z0 + h * 0.3, r, r * 0.95, cx, cy), (z0 + h * 0.7, r * 0.85, r * 0.8, cx * 0.9, cy * 0.9), (z0 + h, r * 0.3, r * 0.3, cx * 0.8, cy * 0.8)], sides, random.random(), jit)


def rope(part, x, y, z0, length, r, lean=(0, 0), sides=5, seg=6):
    rings = []
    for i in range(seg + 1):
        t = i / seg; w = sin(t * 7 + x * 9) * 0.05 * t
        rings.append((z0 + t * length, r * (1 - t * 0.85), r * (1 - t * 0.85), x + lean[0] * t + w, y + lean[1] * t - w))
    s.loft(part, 'meat', rings, sides, 0.3, 0.12)


# node: a low pile of lumps with feelers
node = s.part('node', (0, 0, 0))
lump(node, 0, 0, 0, 0.26, 0.3)
for a in range(5):
    ang = a * 1.257 + 0.4; d = 0.2 + random.random() * 0.08
    lump(node, cos(ang) * d, sin(ang) * d, 0, 0.11 + random.random() * 0.06, 0.14 + random.random() * 0.1, 6)
for a in range(4):
    ang = a * 1.571 + 0.9
    rope(node, cos(ang) * 0.2, sin(ang) * 0.2, 0.02, 0.5, 0.045, (cos(ang) * 0.5, sin(ang) * 0.5), 4, 4)

# bud
bud = s.part('bud', (3, 0, 0))
s.loft(bud, 'meat', [(-0.07, 0.04, 0.04, 3, 0), (-0.03, 0.085, 0.08, 3, 0), (0.03, 0.09, 0.08, 3.01, 0), (0.08, 0.04, 0.04, 3, 0.01)], 6, 0.2, 0.3)

# tendril, standing up
ten = s.part('tendril', (6, 0, 0))
rope(ten, 6, 0, 0, 1.6, 0.07, (0, 0), 5, 8)

# mass: the big body
mass = s.part('mass', (10, 0, 0))
s.loft(mass, 'meat', [(0, 0.95, 0.8, 10, 0), (0.35, 1.05, 0.9, 10, 0), (0.9, 0.9, 0.78, 10, 0.03), (1.4, 0.7, 0.62, 10, 0.05), (1.8, 0.42, 0.4, 10, 0.06), (2.0, 0.15, 0.15, 10, 0.06)], 10, 0.1, 0.22)
for a in range(9):
    ang = a * 0.698; d = 0.75 + random.random() * 0.2
    lump(mass, 10 + cos(ang) * d, sin(ang) * d, 0, 0.25 + random.random() * 0.15, 0.4 + random.random() * 0.5)
for a in range(6):
    ang = a * 1.047 + 0.3
    rope(mass, 10 + cos(ang) * 0.6, sin(ang) * 0.6, 0.9 + random.random() * 0.5, 1.3, 0.09, (cos(ang) * 0.9, sin(ang) * 0.9), 5, 6)
# the split down the front (-y is the front), with teeth
s.loft(mass, 'maw', [(0.75, 0.05, 0.05, 10, -0.8), (0.95, 0.22, 0.12, 10, -0.83), (1.3, 0.26, 0.12, 10, -0.74), (1.6, 0.06, 0.05, 10, -0.6)], 6, 0.0, 0.1)
for i in range(7):
    z = 0.88 + i * 0.1; side = -1 if i % 2 else 1
    s.loft(mass, 'tooth', [(z, 0.022, 0.022, 10 + side * (0.16 + 0.03 * sin(i)), -0.86 + i * 0.03), (z + 0.03, 0.012, 0.012, 10 + side * 0.08, -0.9 + i * 0.03), (z + 0.05, 0.003, 0.003, 10 + side * 0.03, -0.92 + i * 0.03)], 4)

s.finish(); unwrap(s.ob, 0.02); bake(s.ob, 256, 'shrink'); export(s)
print('SHRINK DONE')
