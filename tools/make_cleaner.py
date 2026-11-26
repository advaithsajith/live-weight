"""LIVE WEIGHT — the night cleaner, built in Blender with the same helpers as Part 1's assets.

    blender -b --factory-startup --python live-weight/tools/make_cleaner.py

Reuses the helper half of hanging-weight/tools/make_assets.py (materials, Asset, unwrap, bake, export)
and writes assets/models/cleaner.json + tools/bakes/m_cleaner_raw.png. Same part names as the Grader
so the same walk cycle drives it.
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'hanging-weight', 'tools', 'make_assets.py')
code = open(SRC, encoding='utf-8').read()
head = code[:code.index('# ------------------------------------------------------------------ THE GRADER')]
ns = {'__file__': os.path.join(HERE, 'make_assets.py'), '__name__': 'helpers'}
exec(compile(head, SRC, 'exec'), ns)
globals().update(ns)

MAT['coverall'] = material('M_coverall', lambda nt: with_blood(nt, grime(nt, rgb(nt, (0.07, 0.16, 0.3)), (0.03, 0.06, 0.12)), 0.0, 0.5, 0.25))
MAT['face'] = material('M_face', lambda nt: mix(nt, ramp(nt, math(nt, 'MAXIMUM', blob(nt, (-0.055, -0.2, 1.62), 0.04), blob(nt, (0.055, -0.2, 1.62), 0.04)), [(0.0, 0.0), (0.3, 1.0)]),
                                                  mix(nt, noise(nt, objco(nt), 9.0), rgb(nt, (0.55, 0.36, 0.27)), rgb(nt, (0.68, 0.48, 0.38))), rgb(nt, (0.03, 0.02, 0.02))))
MAT['cap'] = material('M_cap', lambda nt: grime(nt, rgb(nt, (0.7, 0.55, 0.05)), (0.3, 0.2, 0.02), 12.0, 0.4))

c = Asset('cleaner', ['coverall', 'face', 'cap', 'glove', 'boot'])
hips = c.part('hips', (0, 0, 0.92))
c.loft(hips, 'coverall', [(0.8, 0.17, 0.12, 0, 0), (0.92, 0.185, 0.13, 0, 0), (1.0, 0.18, 0.125, 0, 0)], 8, pi / 8)
torso = c.part('torso', (0, 0, 0.96))
c.loft(torso, 'coverall', [(0.95, 0.18, 0.125, 0, 0), (1.15, 0.185, 0.135, 0, 0), (1.36, 0.215, 0.14, 0, -0.01), (1.48, 0.22, 0.13, 0, -0.02), (1.54, 0.09, 0.08, 0, -0.03)], 8, pi / 8)
head = c.part('head', (0, -0.03, 1.54))
c.loft(head, 'face', [(1.52, 0.06, 0.065, 0, -0.03), (1.58, 0.095, 0.105, 0, -0.035), (1.66, 0.105, 0.115, 0, -0.035), (1.72, 0.095, 0.105, 0, -0.03)], 8, pi / 8)
c.loft(head, 'cap', [(1.71, 0.108, 0.118, 0, -0.03), (1.77, 0.1, 0.11, 0, -0.03), (1.8, 0.05, 0.06, 0, -0.03)], 8, pi / 8)
c.box(head, 'cap', (0, -0.19, 1.715), (0.16, 0.12, 0.018))                       # cap peak
for sx, nm in ((-1, 'R'), (1, 'L')):
    x = sx * 0.265
    ua = c.part('uarm' + nm, (x, -0.02, 1.46))
    c.loft(ua, 'coverall', [(1.16, 0.052, 0.052, x, -0.02), (1.32, 0.062, 0.06, x, -0.02), (1.47, 0.068, 0.064, x - sx * 0.015, -0.02)], 6)
    fa = c.part('farm' + nm, (x, -0.02, 1.17))
    c.loft(fa, 'coverall', [(1.0, 0.046, 0.046, x, -0.02), (1.18, 0.054, 0.054, x, -0.02)], 6)
    c.loft(fa, 'glove', [(0.84, 0.036, 0.046, x, -0.03), (0.9, 0.046, 0.056, x, -0.03), (1.01, 0.05, 0.05, x, -0.02)], 6)
    lx = sx * 0.095
    th = c.part('thigh' + nm, (lx, 0, 0.92))
    c.loft(th, 'coverall', [(0.47, 0.066, 0.07, lx, 0), (0.7, 0.08, 0.085, lx, 0), (0.92, 0.088, 0.092, lx, 0)], 6)
    sh = c.part('shin' + nm, (lx, 0, 0.48))
    c.loft(sh, 'coverall', [(0.24, 0.06, 0.064, lx, 0.004), (0.5, 0.07, 0.074, lx, 0)], 6)
    c.loft(sh, 'boot', [(0.06, 0.07, 0.078, lx, 0), (0.26, 0.074, 0.08, lx, 0.004)], 6)
    c.box(sh, 'boot', (lx, -0.06, 0.045), (0.14, 0.28, 0.09))
c.finish(); unwrap(c.ob, 0.025); bake(c.ob, 256, 'cleaner'); export(c)
print('CLEANER DONE')
