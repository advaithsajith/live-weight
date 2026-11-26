"""One-off: turn the three-shift page into the five-night page (adds the camcorder overlay)."""
import re, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(R, 'index.html'); s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    assert a in s, a[:60]; s = s.replace(a, b, 1)
if 'id="nv"' not in s:
    rep('PART TWO &middot; THE FOREMAN', 'PART TWO &middot; FIVE NIGHTS')
    s = re.sub(r'(<div id="title".*?)<div class="keys">.*?</div>', r'\1<div class="keys"><b>WASD</b>move<b>MOUSE</b>look<b>SHIFT</b>run<b>E</b>use<b>CLICK</b>night vision<b>F</b>torch</div>', s, count=1, flags=re.S)
    s = re.sub(r'<div class="small">.*?</div>', '<div class="small">The week before Hanging Weight. Five nights, two endings. Headphones recommended.<br>Contains blood, gore, flashing lights and loud noises.<div id="seen" style="margin-top:0.6em;color:#8a8474"></div></div>', s, count=1, flags=re.S)
    s = re.sub(r'(<div id="pause".*?)<div class="keys">.*?</div>', r'\1<div class="keys"><b>WASD</b>move<b>SHIFT</b>run<b>E</b>use<b>CLICK / V</b>night vision<b>F</b>torch</div>', s, count=1, flags=re.S)
    rep('<em>R CRANK</em>', '<em>NV BATT</em>')
    rep('<b>WORK ORDER</b>', '<b>FOREMAN</b>')
    rep('>61.2 KG</h2>', '>MAKE WEIGHT</h2>')
    rep('He is exactly what the line is short.', 'It wants sixty-one point two. You, or one that fits.')
    rep('[1] TOO LEAN. SEND HIM HOME. WEIGH HIM AGAIN TOMORROW.', '[1] STEP ONTO THE PLATE YOURSELF.')
    rep('[2] THE LINE IS SHORT TONIGHT.', '[2] PULL THE FEED LEVER. HANS IS ON THE PLATE.')
    rep('  <div id="hud" class="layer">', '  <div id="nv"></div>\n  <div id="hud" class="layer">\n    <div id="rec"></div>')
    rep('</style>', '''  #nv { position: absolute; inset: 0; display: none; cursor: none; background: radial-gradient(ellipse at 50% 50%, rgba(40,255,90,0.8) 0, rgba(20,190,50,0.85) 55%, rgba(0,20,4,0.93) 100%), repeating-linear-gradient(to bottom, rgba(0,0,0,0.22) 0, rgba(0,0,0,0.22) 0.12em, transparent 0.12em, transparent 0.3em); mix-blend-mode: multiply; z-index: 2; }
  #rec { position: absolute; right: 2.2em; top: 1.6em; font-size: 0.8em; letter-spacing: 0.16em; color: #d04030; text-shadow: 0.1em 0.1em 0 #000; }
  #end p span { display: block; margin-top: 1em; }
</style>''')
s = re.sub(r'\?v=\d+', '?v=20', s)
open(p, 'w', encoding='utf-8').write(s); print('ok')
