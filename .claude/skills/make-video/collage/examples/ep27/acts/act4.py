# Act 4 (lines 25-29): previs ragdolls, the $0 cartoon vs the real Hemsworth, "APPLE PIE 1", the units on the radar,
# Tatum tags his double, the wrap party sucked into the green void.
import numpy as np
ID = 'a4'
PLATE_SPECS = [('a45_city.jpg', 'a4_city.jpg', .42, 3), ('a45_brick.jpg', 'a4_brick.jpg', .42, 4), ('a45_filmset.jpg', 'a4_stage.jpg', .36, 4),
               ('a45_airport.jpg', 'a4_airport.jpg', .5, 4), ('a45_radar.jpg', 'a4_radar.jpg', .32, 6), ('crew.jpg', 'a4_crew.jpg', .45, 4),
               ('a45_gs2.jpg', 'a4_void.jpg', .55, 2)]
SOUNDS = {'bowling': {'file': 'a4_bowling.mp3'}, 'cheer': {'file': 'a4_cheer.mp3', 'start': 1.5, 'dur': 3.6}, 'champagne': {'file': 'a4_champagne.mp3', 'dur': .9},
          'jet': {'file': 'a4_jet.mp3', 'start': 1.6, 'dur': 3.2}, 'bell': {'file': 'a4_bell.mp3', 'dur': 1.8}, 'timer': {'file': 'a4_timer.mp3', 'dur': 1.4},
          'bricks': {'file': 'a4_bricks.mp3', 'dur': 1.6}, 'bodyfall': {'file': 'a4_bodyfall.mp3'}, 'eject': {'file': 'a4_eject.mp3', 'start': 1.5, 'dur': 1.2}}

def times(W, L, LE, END):
    return dict(
        s=L(25) - .02, previs=W(25, 'previs'), before=W(25, 'before'), script=W(25, 'script'), artists=W(25, 'artists'), cartoon=W(25, 'cartoon'),
        battle=W(25, 'battle'), infinity=W(25, 'infinity'), third=W(25, 'third'), three=W(25, '3'), shots=W(25, 'shots'),
        l26=L(26), simple=W(26, 'simple'), mannequin=W(26, 'mannequin'), fall=W(26, 'fall'), forty=W(26, '40'), lunch=W(26, 'lunch'), free=W(26, 'free'),
        thor=W(26, 'thor'), hemsworth=W(26, 'hemsworth'), building=W(26, 'building'), forty2=W(26, '40', k=2), cancelled=W(26, 'cancelled'),
        so=W(26, 'so'), fights=W(26, 'fights'), argued=W(26, 'argued'), cartoons=W(26, 'cartoons'), letting=W(26, 'letting'), april=W(26, 'april'),
        l27=L(27), hide=W(27, 'hide'), n27=W(27, '27'), pinewood=W(27, 'pinewood'), classified=W(27, 'classified'), apple=W(27, 'apple'),
        endgame=W(27, 'endgame'), mary=W(27, 'mary'), satellites=W(27, 'satellites'), multiverse=W(27, 'multiverse'), grandma=W(27, 'grandmas'),
        dessert=W(27, 'dessert'),
        l28=L(28), bahrain=W(28, 'bahrain'), whilst=W(28, 'while'), desert=W(28, 'desert', end=True), england=W(28, 'england'), same=W(28, 'same'), gambit=W(28, 'gambit'),
        injured=W(28, 'injured'), tagged=W(28, 'tagged'), tin=W(28, 'in', k=2), heavy=W(28, 'heavy'), which=W(28, 'which'), paid=W(28, 'paid'),
        l29=L(29), september=W(29, 'september'), everybody=W(29, 'everybody'), wraps=W(29, 'wraps'), andd=W(29, 'and'), almost=W(29, 'almost'),
        le29=LE(29), end=L(30) - .02)

r = np.random.default_rng(404)

# ---------- grey previs mannequins: jointed CSS puppets (1em = h/30 px) ----------
def man(i, x, y, h=300, kind='', tag=''):
    hammer = '<s class="hm"></s>' if kind == 'thor' else ''
    cape = '<u class="cape"></u>' if kind in ('thor', 'doom') else ''
    hood = '<u class="hood"></u>' if kind == 'doom' else ''
    blast = '<u class="bl"></u>' if kind == 'doom' else ''
    t = f'<em class="mtag">{tag}</em>' if tag else ''
    return (f'<div class="a4m" id="a4-{i}" style="left:{x}px;top:{y}px;font-size:{h / 30:.2f}px">{cape}'
            f'<i class="ul l"><b></b></i><i class="ul r"><b></b></i><i class="pv"></i><i class="tr"></i>'
            f'<i class="ua l"><b>{blast}</b></i><i class="ua r"><b>{hammer}</b></i><i class="hd">{hood}</i>{t}</div>')

def bld(x, w, h, top=1080):
    return f'<div class="a4b" style="left:{x}px;top:{top - h}px;width:{w}px;height:{h}px"><i class="tp"></i><i class="sd"></i></div>'

CITY = ''.join(bld(x, w, h) for x, w, h in [(-140, 260, 300), (140, 300, 440), (420, 300, 580), (690, 300, 380), (960, 300, 620), (1230, 300, 420), (1500, 300, 520), (1800, 260, 340)])
PV_MEN = (man('m1', 238, 360, 260, 'thor', 'THOR_v2??') + man('m2', 518, 220, 260, '', 'HERO_07') + man('m3', 788, 420, 260, 'doom', 'DOOM_rig')
          + man('m4', 1058, 180, 260, '', 'TBD') + man('m5', 1328, 380, 260, '', 'HERO_12') + man('m6', 1598, 280, 260, '', 'CAMEO?'))
# MS-Paint red laser lines that bounce between the buildings
LASERS = [[(150, 300), (700, 640), (1110, 280), (1500, 620), (1900, 330)], [(1840, 230), (1300, 560), (980, 250), (420, 520), (20, 360)],
          [(400, 120), (820, 760), (1260, 120), (1760, 700)], [(60, 700), (520, 260), (900, 640), (1380, 210), (1880, 600)],
          [(700, 60), (980, 420), (640, 760), (1200, 960)], [(1600, 80), (1100, 380), (1600, 700), (1000, 1000)]]
LSVG = ('<svg class="a4las" viewBox="0 0 1920 1080">' + ''.join(f'<polyline id="a4-lz{i}" pathLength="1" points="{" ".join(f"{x},{y}" for x, y in p)}"/>'
                                                              for i, p in enumerate(LASERS)) + '</svg>')
VP = ('<div class="a4vp" id="a4-vp"><div class="bar"><b>PREVIS</b> &#9679; REC &nbsp;&middot;&nbsp; PERSP &middot; SHADED &middot; LOW-RES</div>'
      '<div class="file">previs_DOOMSDAY_battle_v047_FINAL_final2.ma</div><div class="fps">12 FPS (ON A GOOD DAY)</div></div>')

# ---------- split: the $0 cartoon vs the real Hemsworth ----------
WALLS = ''
for k in range(6):
    x = 440 + k * 78
    WALLS += f'<div class="a4wall" id="a4-w{k}" style="left:{x}px"></div>'
    for j in range(7):
        WALLS += f'<i class="a4brk" id="a4-bk{k}_{j}" style="left:{x}px;top:{300 + j * 80}px"></i>'
PAPERS = ''.join(f'<i class="a4pp" id="a4-pp{i}" style="bottom:{i * 34}px;--r:{r.uniform(-4, 4):.1f}deg;--dx:{r.uniform(-14, 14):.0f}px"></i>' for i in range(16))

# ---------- the slates ----------
def slate(i, title, date, cls='', dr='RUSSO &times;2 &middot; CAMERA: ROLLING (FINALLY)'):
    return (f'<div class="a4sl {cls}" id="a4-{i}"><div class="stick" id="a4-{i}s"><i></i></div><div class="bd"><i class="top"></i>'
            f'<div class="row"><span>PROD.</span><b class="tt">{title}</b></div><div class="row three"><span>ROLL<br><b>A1</b></span><span>SCENE<br><b>1</b></span><span>TAKE<br><b>1</b></span></div>'
            f'<div class="row"><span>DATE</span><b>{date}</b></div><div class="row"><span>DIR.</span><b class="sm">{dr}</b></div></div></div>')
SLATES = slate('sl1', '<em class="a4wt" id="a4-wt0">??????</em><em class="a4wt" id="a4-wt1">APPLE PIE 1</em>', 'APRIL 28, 2025') + slate('sl2', 'MARY LOU 2', '&mdash;', 'old', 'RUSSO &times;2')

# ---------- customs: trench coats ----------
# one real trench coat + fedora (1930s photo, CC0) and one pair of real sunglasses, duplicated and varied under each head
SNEAK = ''.join(f'<div class="a4sn" id="a4-sn{i}" style="left:{x}px;top:{y}px"><img class="bd" src="assets/props/a4_trench.png" style="filter:brightness({.85 + (i % 3) * .1:.2f}) drop-shadow(0 14px 16px rgba(0,0,0,.6))" alt="">'
                f'<img class="hd" src="assets/stickers/{k}.png" alt=""><img class="ht" src="assets/props/a4_fedora.png" style="transform:rotate({(i % 3 - 1) * 5}deg)" alt=""><img class="sg" src="assets/props/a4_shades.png" alt=""></div>'
                for i, (k, x, y) in enumerate([('rdj', 120, 250), ('kirby', 400, 290), ('pascal', 680, 240), ('mackie', 960, 285), ('rudd', 1240, 250), ('stewart', 1520, 290)]))

# ---------- radar ----------
BLIPS = [('pw', 'PINEWOOD', 680, 300), ('sf', 'SHINFIELD', 600, 400), ('wi', 'WINDSOR', 770, 450), ('bh', 'BAHRAIN DESERT &mdash; LATE MAY', 1080, 700)]
RADAR = (''.join(f'<div class="a4blip" id="a4-b{k}" style="left:{x}px;top:{y}px"><i></i><span>{n}</span></div>' for k, n, x, y in BLIPS)
         + '<svg class="a4route" viewBox="0 0 1920 1080"><path id="a4-rt" pathLength="1" d="M1080 700 Q 1000 330 690 300"/></svg>'
         + '<svg id="a4-jet" viewBox="0 0 120 60"><path d="M4 30 L40 26 L62 4 L74 4 L64 26 L104 24 Q118 30 104 36 L64 34 L74 56 L62 56 L40 34 L4 30 Z" fill="#e8eef4"/></svg>')

# ---------- wrap party ----------
CONF = ''.join(f'<i class="a4cf" id="a4-cf{i}" style="left:{r.uniform(0, 1920):.0f}px;background:{c};--w:{r.integers(10, 22)}px"></i>'
               for i, c in enumerate(['#ffd24a', '#ff4f6d', '#4fb6ff', '#5dff9b', '#ffffff', '#ff9a3c'] * 10))
CREW = ''.join(f'<img class="stk a4cr" id="a4-cr{i}" src="assets/stickers/{k}.png" style="left:{x}px;top:{y}px;width:300px" alt="">'
               for i, (k, x, y) in enumerate([('hemsworth', 60, 520), ('pugh', 360, 560), ('mackie', 660, 520), ('pascal', 960, 560), ('kirby', 1260, 520), ('rdj', 1560, 560)]))
MONTHS = ['MAY', 'JUNE', 'JULY', 'AUGUST']

PLATES = ''.join(f'<img class="plate" id="a4-p-{n}" src="assets/plates/a4_{n}.jpg" alt="">' for n in ('city', 'brick', 'stage', 'airport', 'radar', 'crew', 'void'))

OVL = VP
SCENES = f'''
<div class="sc" id="a4-pv"><div class="a4grid"></div>{CITY}{PV_MEN}{LSVG}
 <div class="tape" id="a4-note" style="left:1180px;top:800px;transform:rotate(4deg)">SCRIPT.PDF: NOT FOUND &#9888;</div>
 <div class="a4err" id="a4-err"><b>&#9888; ERROR</b>HERO_12 HAS NO ANIMATION.<br>T-POSING INSTEAD.<span>OK</span></div>
 <div id="a4-tf"><small>INFINITY WAR &middot; PREVIS BY</small><b>THE THIRD FLOOR</b><div id="a4-cnt">0</div><em>SHOTS</em></div>
</div>
<div class="sc" id="a4-pv2"><div class="a4grid"></div>{bld(-40, 420, 520)}{bld(1500, 480, 600)}
 {man('d1', 520, 360, 420, 'doom', 'DOOM_rig')}{man('t1', 1130, 360, 420, 'thor', 'THOR_v2??')}
 <div class="a4bub" id="a4-bub1" style="left:360px;top:200px">NO, *I* BLAST *YOU*</div><div class="a4bub r" id="a4-bub2" style="left:1170px;top:200px">@#$%&amp;!!</div>
 <svg class="a4scrib" viewBox="0 0 1920 1080"><path id="a4-arw1" pathLength="1" d="M720 760 C 860 840 1000 840 1150 760 L1120 735 M1150 760 L1118 790"/><path id="a4-arw2" pathLength="1" d="M300 980 C 600 900 1300 900 1700 980"/></svg>
 <div class="a4ms" id="a4-ms1" style="left:760px;top:700px">MORE LASER?</div><div class="a4ms" id="a4-ms2" style="left:1240px;top:770px;transform:rotate(-6deg)">ADD A DUCK??</div>
 </div>
<div class="sc" id="a4-split">
 <div class="a4half" id="a4-L"><div class="lab">CGI CARTOON &mdash; <b>$0</b></div>{WALLS}
  {man('dm', 150, 420, 330, 'doom', 'DOOM_rig')}{man('th', 280, 420, 330, 'thor', 'THOR_v2??')}
  <div class="a4tower"></div>{man('fl', 730, 120, 200, 'thor', '')}<div id="a4-fc">FALL #<b id="a4-fcn">1</b></div>
  <div id="a4-clock"><i class="hh"></i><i class="mh"></i><span>LUNCH</span></div><div class="stamp" id="a4-zero" style="left:360px;top:600px;transform:rotate(-8deg);font-size:72px">COST: $0</div></div>
 <div class="a4half r" id="a4-R"><div class="lab rr">REAL CHRIS HEMSWORTH<br>&mdash; <b>LAWSUIT</b></div>
  <div id="a4-pile">{PAPERS}<div class="ins">INSURANCE</div></div>
  <img class="stk" id="a4-hem" src="assets/stickers/hemsworth.png" style="left:10px;top:300px;width:440px" alt="">
  <img class="prop" id="a4-law" src="assets/props/a4_lawyer.png" style="left:520px;top:370px;height:700px" alt="">
  <div class="tape" id="a4-lawtag" style="left:460px;top:330px;transform:rotate(-5deg)">LEGAL DEPT.</div>
  <div class="plateN" id="a4-hname" style="left:40px;top:860px">CHRIS HEMSWORTH <b>(THOR)</b></div>
  <div class="stamp" id="a4-canc" style="left:40px;top:470px;transform:rotate(-10deg);font-size:60px">MOVIE CANCELLED</div></div>
 <i class="a4div"></i></div>
<div class="sc" id="a4-slate">{SLATES}<div class="tape" id="a4-egtag" style="left:1320px;top:250px;transform:rotate(4deg)">ENDGAME&rsquo;S SLATE</div>
 <div id="a4-sat"><i class="pn l"></i><i class="bx"></i><i class="pn r"></i><i class="beam"></i></div>
 <div class="monitor" id="a4-scan" style="left:220px;top:110px;width:560px">SATELLITE SCAN<br><small>RESULT:</small>DESSERT. IGNORE.</div>
 <div id="a4-pie"><i class="stm s1"></i><i class="stm s2"></i><i class="stm s3"></i><img src="assets/props/a4_pie.png" alt=""><i class="pick"></i><b class="flag">TOP SECRET</b><span>GRANDMA&rsquo;S DESSERT</span></div></div>
<div class="sc" id="a4-cust">
 <div id="a4-gate"><b>PINEWOOD STUDIOS</b><span>ARRIVALS &middot; NOTHING TO DECLARE</span></div>
 <div class="monitor" id="a4-xray" style="left:1220px;top:230px;width:460px;height:250px;z-index:30"><small>BAGGAGE X-RAY</small>1 HAMMER<br>1 SHIELD<br>40 KG OF SPANDEX</div>
 {SNEAK}<div id="a4-sign"><i class="pole l"></i><i class="pole r"></i><b>DEFINITELY JUST A<br>BAKING DOCUMENTARY</b></div></div>
<div class="sc" id="a4-radar"><div id="a4-scope"><i class="sweep" id="a4-sweep"></i><i class="ring"></i></div>{RADAR}
 <div class="a4sun" id="a4-sun">&#9728;</div><div class="stamp" id="a4-multi" style="left:520px;top:790px;font-size:70px;transform:rotate(-3deg)">MULTIPLE UNITS AT ONCE</div></div>
<div class="sc" id="a4-tat">
 <div class="a4tt" id="a4-tat1" style="left:330px;top:220px"><img class="hd" src="assets/props/a4_tatum_head.png" alt=""><img class="bd" src="assets/props/a4_trench_solid.png" alt=""><i class="ice">ICE</i></div>
 <div class="a4tt dbl" id="a4-tat2" style="left:1060px;top:220px"><img class="hd" src="assets/props/a4_tatum_head.png" alt=""><img class="bd" src="assets/props/a4_trench_solid.png" alt=""><i class="band"></i></div>
 <div class="tape" id="a4-dtag" style="left:1180px;top:180px;transform:rotate(5deg)">STUNT DOUBLE</div>
 <div class="plateN" id="a4-tname" style="left:250px;top:900px">CHANNING TATUM <b>(GAMBIT)</b></div>
 <div class="a4pow" id="a4-pow">SLAP!</div><div class="a4ouch" id="a4-ouch">&#10022; &#10022; &#10022;</div>
 <div class="solved" id="a4-paid" style="left:1320px;top:820px">PAID &#10003;</div></div>
<div class="sc" id="a4-wrap"><div id="a4-wbox">{CREW}
 <div id="a4-cal"><div class="yr">2025</div>{"".join(f'<div class="pg" id="a4-cm{i}" style="z-index:{20 - i}"><b>{m}</b></div>' for i, m in enumerate(MONTHS))}
  <div class="pg sep" id="a4-csep"><b>SEPTEMBER</b><span>19</span></div></div>
 <div id="a4-ban">IT&rsquo;S A WRAP!</div>{CONF}</div></div>
<div class="sc" id="a4-void"><img class="prop" id="a4-vsuit" src="assets/props/suitA.png" style="left:1420px;top:300px;height:700px;opacity:.85" alt=""><div id="a4-gl1"></div><div id="a4-gl2"></div></div>
'''
CAPS = '''<div class="cap" id="a4-c1">ROUGH <b>3D CARTOONS</b></div>
<div class="cap" id="a4-c2">WHY? <b>SIMPLE MATH.</b></div><div class="cap" id="a4-c3"><b>40 TIMES</b> BEFORE LUNCH</div>
<div class="cap" id="a4-c4">ARGUED OVER AS <b>CARTOONS</b></div><div class="cap" id="a4-c5"><b>27</b> SUPERHEROES</div>
<div class="cap" id="a4-c6">A <em>CLASSIFIED</em> TITLE</div><div class="cap" id="a4-c7">FIVE MONTHS LATER&hellip;</div>
<div class="cap mid" id="a4-capX" style="top:300px;left:192px;right:192px;font-size:100px;line-height:1.05">AND ALMOST <em>NONE</em> OF THE MOVIE<br><b>ACTUALLY EXISTS.</b></div>'''

CSS = '''
.cap[id^="a4-c"]:not(.mid) { bottom:124px; }
.a4m { position:absolute; width:12em; height:30em; transform-origin:50% 55%; filter:drop-shadow(0 .9em .7em rgba(0,0,0,.55)); }
.a4m i, .a4m b { position:absolute; display:block; background:linear-gradient(100deg, #c3c8cd 0 46%, #8e949a 46% 100%); border:.16em solid #464b51; }
.a4m .hd { left:3.7em; top:0; width:4.6em; height:5.2em; border-radius:46% 46% 40% 40%; z-index:3; }
.a4m .tr { left:2.9em; top:5.2em; width:6.2em; height:9.8em; border-radius:1.4em 1.4em .7em .7em; z-index:2; }
.a4m .pv { left:3.2em; top:14.4em; width:5.6em; height:2.8em; border-radius:.7em; z-index:2; }
.a4m .ua { top:5.6em; width:2.1em; height:5.4em; transform-origin:50% .9em; border-radius:1em; z-index:4; } .a4m .ua.l { left:1em; } .a4m .ua.r { left:8.9em; }
.a4m .ua > b { left:-.16em; top:4.7em; width:2.1em; height:5.3em; transform-origin:50% .6em; border-radius:1em; }
.a4m .ul { top:16.3em; width:2.5em; height:7.2em; transform-origin:50% .8em; border-radius:1em; z-index:1; } .a4m .ul.l { left:3.4em; } .a4m .ul.r { left:6.1em; }
.a4m .ul > b { left:-.16em; top:6.4em; width:2.5em; height:7em; transform-origin:50% .6em; border-radius:1em; }
.a4m .hm { position:absolute; left:-1.2em; top:4.2em; width:4.4em; height:2.6em; background:linear-gradient(100deg, #aab0b6 0 50%, #7a8087 50%); border:.16em solid #464b51; text-decoration:none; }
.a4m .hm::before { content:''; position:absolute; left:1.6em; top:-3.6em; width:.9em; height:3.6em; background:#8e949a; border:.16em solid #464b51; }
.a4m .cape { position:absolute; left:2.2em; top:6em; width:7.6em; height:15em; background:linear-gradient(100deg, #a3a9af 0 50%, #7d838a 50%); clip-path:polygon(18% 0, 82% 0, 100% 100%, 0 100%); z-index:0; }
.a4m .hood { position:absolute; left:-.6em; top:-1.2em; width:5.4em; height:6.6em; background:linear-gradient(100deg, #9da3a9 0 50%, #6f757c 50%); clip-path:polygon(50% 0, 100% 40%, 92% 100%, 72% 100%, 72% 34%, 28% 34%, 28% 100%, 8% 100%, 0 40%); }
.a4m .bl { position:absolute; left:.2em; top:4.6em; width:1.6em; height:1.6em; border-radius:50%; background:#7dff9a; box-shadow:0 0 1.6em .8em rgba(110,255,150,.85); opacity:0; }
.a4m .mtag { position:absolute; left:50%; top:-2.8em; transform:translateX(-50%); padding:.1em .6em; font:700 22px 'JetBrains Mono', monospace; font-style:normal; color:#fff; background:#d42b2b; white-space:nowrap; }
.a4b { position:absolute; background:linear-gradient(90deg, #8b9096, #7b8086); border:3px solid #4a4f55; }
.a4b .tp { position:absolute; left:-3px; top:-46px; width:calc(100% + 6px); height:46px; background:#a8adb3; border:3px solid #4a4f55; transform:skewX(-40deg); transform-origin:0 100%; }
.a4b .sd { position:absolute; right:-42px; top:-3px; width:40px; height:100%; background:#5f646a; border:3px solid #4a4f55; transform:skewY(-49deg); transform-origin:0 0; }
.a4grid { position:absolute; left:-400px; right:-400px; bottom:-220px; height:640px; transform:perspective(900px) rotateX(68deg); opacity:.55;
  background:repeating-linear-gradient(90deg, rgba(160,200,230,.5) 0 2px, transparent 2px 90px), repeating-linear-gradient(0deg, rgba(160,200,230,.5) 0 2px, transparent 2px 90px); }
.a4las { position:absolute; inset:0; width:1920px; height:1080px; }
.a4las polyline { fill:none; stroke:#ff0000; stroke-width:7; stroke-linejoin:miter; shape-rendering:crispEdges; stroke-dasharray:1; stroke-dashoffset:1; }
.a4vp { position:absolute; inset:64px 110px; opacity:0; visibility:hidden; border:3px solid rgba(190,205,220,.7); pointer-events:none; }
.a4vp .bar { position:absolute; left:0; top:0; padding:8px 16px; background:rgba(20,24,30,.85); font:700 24px 'JetBrains Mono', monospace; color:#cfd8e2; }
.a4vp .bar b { color:#fff; background:#d42b2b; padding:0 10px; margin-right:8px; font-size:30px; }
.a4vp .file { position:absolute; left:0; bottom:0; padding:6px 14px; background:rgba(20,24,30,.85); font:700 20px 'JetBrains Mono', monospace; color:#9fb0c2; }
.a4vp .fps { position:absolute; right:0; bottom:0; padding:6px 14px; background:rgba(20,24,30,.85); font:700 20px 'JetBrains Mono', monospace; color:#ffd24a; }
.a4err { position:absolute; left:760px; top:360px; width:520px; background:#d9d6cf; border:3px solid #333; box-shadow:6px 6px 0 #000; padding:16px 20px 60px; font:700 26px/1.3 'JetBrains Mono', monospace; color:#111; }
.a4err b { display:block; background:#1d3fa8; color:#fff; margin:-16px -20px 12px; padding:6px 14px; }
.a4err span { position:absolute; right:20px; bottom:14px; border:3px solid #333; padding:0 26px; background:#eee; }
#a4-tf { position:absolute; left:520px; top:230px; width:880px; padding:30px 40px; background:rgba(8,10,14,.92); border:4px solid #fff; text-align:center; box-shadow:0 30px 60px rgba(0,0,0,.7); }
#a4-tf small { display:block; font:700 26px 'JetBrains Mono', monospace; color:#9fb0c2; letter-spacing:.12em; } #a4-tf b { display:block; font:700 84px/1.1 Oswald, sans-serif; color:#fff; letter-spacing:.04em; }
#a4-cnt { font:700 190px/1 Oswald, sans-serif; color:var(--hl); } #a4-tf em { display:block; font:700 46px Oswald, sans-serif; font-style:normal; color:#fff; letter-spacing:.3em; }
.a4bub { position:absolute; padding:18px 26px; background:#fff; border:4px solid #111; border-radius:30px; font:700 44px Oswald, sans-serif; color:#111; white-space:nowrap; }
.a4bub::after { content:''; position:absolute; left:60px; bottom:-34px; border:18px solid transparent; border-top:18px solid #111; }
.a4bub.r::after { left:auto; right:60px; }
.a4scrib { position:absolute; inset:0; width:1920px; height:1080px; } .a4scrib path { fill:none; stroke:#ff0000; stroke-width:8; stroke-dasharray:1; stroke-dashoffset:1; stroke-linecap:round; }
.a4ms { position:absolute; font:700 50px Poppins, sans-serif; font-style:italic; color:#ff2020; text-shadow:0 3px 0 #000; white-space:nowrap; }
.a4half { position:absolute; top:0; bottom:0; left:0; width:950px; overflow:hidden; }
.a4half.r { left:970px; width:950px; background:linear-gradient(180deg, rgba(40,26,18,.82), rgba(20,12,8,.9)); }
.a4half .lab { position:absolute; left:150px; top:170px; z-index:9; padding:8px 20px; background:var(--ink); font:700 50px Oswald, sans-serif; color:#fff; white-space:nowrap; }
.a4half .lab b { color:#5dff9b; } .a4half .lab.rr { left:60px; font-size:44px; line-height:1.05; white-space:normal; width:560px; } .a4half.r .lab b { color:var(--red); }
.a4div { position:absolute; left:950px; top:0; width:20px; height:1080px; background:#f1ece0; box-shadow:0 0 30px rgba(0,0,0,.8); }
.a4wall { position:absolute; top:300px; width:50px; height:560px; background:repeating-linear-gradient(0deg, #a5462c 0 34px, #d9c7b0 34px 40px); border:3px solid #4a1e12; }
.a4brk { position:absolute; width:50px; height:34px; background:#a5462c; border:2px solid #4a1e12; opacity:0; visibility:hidden; }
.a4tower { position:absolute; left:700px; top:240px; width:220px; height:900px; background:linear-gradient(90deg, #8b9096, #6f747a); border:3px solid #4a4f55; }
#a4-fc { position:absolute; left:340px; top:290px; padding:8px 22px; background:#111; font:700 64px 'JetBrains Mono', monospace; color:#fff; } #a4-fc b { color:var(--hl); }
#a4-clock { position:absolute; left:150px; top:270px; width:200px; height:200px; border-radius:50%; background:#f1ece0; border:10px solid #222; }
#a4-clock i { position:absolute; left:92px; width:12px; background:#111; transform-origin:50% 100%; } #a4-clock .hh { top:40px; height:56px; } #a4-clock .mh { top:16px; height:80px; width:8px; left:94px; }
#a4-clock span { position:absolute; left:0; right:0; top:120px; text-align:center; font:700 30px Oswald, sans-serif; color:var(--red); }
#a4-pile { position:absolute; left:400px; bottom:170px; width:230px; height:600px; }
.a4pp { position:absolute; left:0; width:230px; height:30px; background:#f4f1e8; border:2px solid #b8b2a2; transform:translateX(var(--dx)) rotate(var(--r)); box-shadow:0 3px 4px rgba(0,0,0,.35); }
#a4-pile .ins { position:absolute; left:-10px; bottom:-60px; width:250px; text-align:center; background:var(--red); color:#fff; font:700 34px Oswald, sans-serif; letter-spacing:.1em; }
.a4sl { position:absolute; left:470px; top:250px; width:800px; filter:drop-shadow(0 30px 40px rgba(0,0,0,.75)); }
.a4sl .stick { position:absolute; left:0; top:0; width:800px; height:90px; transform-origin:4% 100%; background:repeating-linear-gradient(-55deg, #111 0 60px, #f4f4f4 60px 120px); border:5px solid #111; z-index:2; }
.a4sl .bd { position:absolute; left:0; top:96px; width:800px; height:430px; background:#151515; border:5px solid #333; padding:20px 26px; }
.a4sl .top { display:block; height:16px; margin:-20px -26px 16px; background:repeating-linear-gradient(-55deg, #111 0 60px, #f4f4f4 60px 120px); }
.a4sl .row { border-bottom:3px solid #ddd; padding:10px 0 12px; display:flex; gap:24px; align-items:baseline; font:700 28px 'JetBrains Mono', monospace; color:#aaa; position:relative; }
.a4sl .row b { font:700 62px/1 Poppins, sans-serif; color:#fff; } .a4sl .three { justify-content:space-between; } .a4sl .row b.sm { font-size:34px; color:#ffd24a; } .a4sl .three b { font-size:52px; }
.a4wt { position:absolute; left:150px; top:6px; font-style:normal; white-space:nowrap; }
#a4-wt1 { color:var(--hl); }
.a4sl.old { left:1270px; top:330px; width:800px; transform:scale(.6) rotate(6deg); transform-origin:0 0; filter:sepia(.9) brightness(.75) drop-shadow(0 20px 30px rgba(0,0,0,.7)); }
#a4-sat { position:absolute; left:820px; top:-40px; width:300px; height:120px; }
#a4-sat .bx { position:absolute; left:110px; top:30px; width:80px; height:60px; background:#c9c9c9; border:4px solid #333; }
#a4-sat .pn { position:absolute; top:44px; width:110px; height:34px; background:repeating-linear-gradient(90deg, #1d4fa8 0 18px, #9ab 18px 21px); border:3px solid #333; } #a4-sat .l { left:0; } #a4-sat .r { left:190px; }
#a4-sat .beam { position:absolute; left:70px; top:90px; width:160px; height:620px; background:linear-gradient(180deg, rgba(120,255,160,.55), rgba(120,255,160,0)); clip-path:polygon(40% 0, 60% 0, 100% 100%, 0 100%); }
#a4-pie { position:absolute; left:200px; top:540px; width:420px; height:330px; filter:drop-shadow(0 20px 20px rgba(0,0,0,.7)); }
#a4-pie img { position:absolute; left:10px; top:40px; width:400px; }
#a4-pie .stm { position:absolute; top:0; width:70px; height:150px; border-radius:50%; background:radial-gradient(ellipse, rgba(255,255,255,.5), rgba(255,255,255,0) 70%); filter:blur(6px); }
#a4-pie .s1 { left:110px; } #a4-pie .s2 { left:180px; } #a4-pie .s3 { left:250px; }
#a4-pie .pick { position:absolute; left:262px; top:-6px; width:5px; height:120px; background:#d9b27a; transform:rotate(8deg); }
#a4-pie .flag { position:absolute; left:268px; top:-8px; padding:4px 12px; background:#f4f1e8; border:3px solid var(--red); font:700 26px Oswald, sans-serif; color:var(--red); transform:rotate(8deg); white-space:nowrap; }
#a4-pie span { position:absolute; left:-40px; right:-40px; top:290px; text-align:center; font:700 42px Oswald, sans-serif; color:#fff; text-shadow:0 4px 0 #000; }
#a4-gate { position:absolute; left:240px; top:150px; z-index:25; padding:14px 30px; background:#0e2a4a; border:4px solid #c9d6e4; color:#fff; font:700 60px Oswald, sans-serif; }
#a4-gate span { display:block; font:700 24px 'JetBrains Mono', monospace; color:#ffd24a; letter-spacing:.08em; }
.a4sn { position:absolute; width:300px; height:620px; transform-origin:50% 100%; }
.a4sn img { position:absolute; } .a4sn .hd { left:20px; top:0; width:260px; z-index:2; filter:drop-shadow(0 10px 14px rgba(0,0,0,.6)); }
.a4sn .bd { left:15px; top:228px; width:300px; z-index:1; } .a4sn .ht { left:52px; top:-46px; width:200px; z-index:3; filter:drop-shadow(0 6px 8px rgba(0,0,0,.5)); }
.a4sn .sg { left:90px; top:58px; width:120px; z-index:3; transform:rotate(10deg); }
#a4-sign { position:absolute; left:410px; top:600px; width:1100px; height:420px; z-index:20; }
#a4-sign b { position:absolute; left:0; top:0; width:1100px; height:270px; padding:32px 30px; background:#c8a66b; border:6px solid #8a6a36; text-align:center;
  font:700 74px/1.1 Poppins, sans-serif; color:#1b1b1b; transform:rotate(-2deg); box-shadow:0 20px 30px rgba(0,0,0,.6); clip-path:polygon(0 3%, 40% 0, 70% 4%, 100% 1%, 99% 97%, 60% 100%, 20% 96%, 1% 100%); }
#a4-sign .pole { position:absolute; top:250px; width:26px; height:200px; background:#7a5a2c; } #a4-sign .l { left:200px; } #a4-sign .r { left:880px; }
#a4-scope { position:absolute; left:460px; top:40px; width:1000px; height:1000px; border-radius:50%; overflow:hidden; background:radial-gradient(circle, rgba(10,40,20,.75), rgba(4,16,8,.9));
  border:4px solid rgba(80,255,140,.6); box-shadow:0 0 60px rgba(60,255,120,.25); }
#a4-scope .ring { position:absolute; inset:0; border-radius:50%; background:repeating-radial-gradient(circle, transparent 0 118px, rgba(80,255,140,.35) 118px 121px),
  linear-gradient(0deg, transparent 49.9%, rgba(80,255,140,.35) 49.9% 50.1%, transparent 50.1%), linear-gradient(90deg, transparent 49.9%, rgba(80,255,140,.35) 49.9% 50.1%, transparent 50.1%); }
#a4-scope .sweep { position:absolute; inset:0; border-radius:50%; background:conic-gradient(from 0deg, rgba(80,255,140,.55), rgba(80,255,140,0) 60deg, rgba(0,0,0,0) 360deg); }
.a4blip { position:absolute; } .a4blip i { position:absolute; left:-18px; top:-18px; width:36px; height:36px; border-radius:50%; background:#ff3b30; box-shadow:0 0 24px 8px rgba(255,59,48,.8); }
.a4blip i::after { content:''; position:absolute; inset:-30px; border:4px solid rgba(255,59,48,.8); border-radius:50%; }
.a4blip span { position:absolute; left:34px; top:-26px; padding:4px 14px; background:rgba(5,10,8,.9); border:2px solid #ff3b30; font:700 34px Oswald, sans-serif; color:#fff; white-space:nowrap; }
.a4route { position:absolute; inset:0; width:1920px; height:1080px; } .a4route path { fill:none; stroke:#ffd24a; stroke-width:5; stroke-dasharray:.02 .015; }
#a4-jet { position:absolute; left:0; top:0; width:150px; height:75px; filter:drop-shadow(0 0 12px rgba(255,255,255,.7)); }
.a4sun { position:absolute; left:1150px; top:760px; font:700 140px/1 serif; color:#ffb52e; text-shadow:0 0 40px #ff8a00; }
.a4tt { position:absolute; width:440px; height:900px; transform-origin:50% 100%; }
.a4tt img { position:absolute; } .a4tt .hd { left:127px; top:46px; width:202px; z-index:2; filter:drop-shadow(0 8px 10px rgba(0,0,0,.55)); }
.a4tt .ice { position:absolute; left:150px; top:-36px; width:150px; height:84px; border-radius:30px; background:#7cc8ff; border:5px solid #1a5f9a; z-index:3; font:700 40px/74px Oswald, sans-serif; color:#0b3a66; text-align:center; transform:rotate(-12deg); font-style:normal; }
.a4tt .bd { left:-13px; top:290px; width:520px; z-index:1; filter:drop-shadow(0 22px 18px rgba(0,0,0,.75)) drop-shadow(0 0 2px rgba(0,0,0,.6)); } .a4tt.dbl .bd { left:-67px; } .a4tt.dbl img { transform:scaleX(-1); } .a4tt .band { position:absolute; left:110px; top:52px; width:230px; height:34px; background:var(--red); z-index:3; transform:rotate(-4deg); }
.a4pow { position:absolute; left:740px; top:270px; width:340px; height:240px; padding-top:76px; text-align:center; font:700 84px/1 Oswald, sans-serif; color:#111; background:#ffd24a;
  clip-path:polygon(50% 0, 61% 24%, 88% 8%, 78% 36%, 100% 46%, 78% 58%, 92% 88%, 62% 74%, 50% 100%, 38% 74%, 8% 90%, 22% 58%, 0 46%, 22% 36%, 12% 8%, 39% 24%); }
.a4ouch { position:absolute; left:780px; top:240px; font:700 70px/1 serif; color:#ffd24a; text-shadow:0 0 18px #ffb000; letter-spacing:.2em; }
#a4-cal { position:absolute; left:660px; top:120px; width:600px; height:440px; }
#a4-cal .yr { position:absolute; left:0; top:0; width:600px; height:80px; background:var(--red); color:#fff; font:700 54px/80px Oswald, sans-serif; text-align:center; z-index:30; box-shadow:0 10px 20px rgba(0,0,0,.5); }
#a4-cal .pg { position:absolute; left:0; top:76px; width:600px; height:360px; background:#f4f1e8; border:3px solid #bbb; text-align:center; transform-origin:50% 0; box-shadow:0 20px 40px rgba(0,0,0,.6); }
#a4-cal .pg b { display:block; margin-top:120px; font:700 90px Oswald, sans-serif; color:var(--ink); }
#a4-cal .sep { z-index:1; } #a4-cal .sep b { margin-top:24px; font-size:76px; color:var(--red); } #a4-cal .sep span { display:block; font:700 200px/1 Oswald, sans-serif; color:var(--ink); }
#a4-ban { position:absolute; left:360px; top:430px; width:1200px; text-align:center; padding:16px 0 22px; background:var(--hl); font:700 130px/1 Oswald, sans-serif; color:var(--ink); transform:rotate(-3deg); box-shadow:0 20px 40px rgba(0,0,0,.6); z-index:40; }
.a4cf { position:absolute; top:-60px; width:var(--w); height:calc(var(--w) * .6); z-index:50; }
#a4-wbox { position:absolute; inset:0; transform-origin:50% 50%; }
#a4-void { background:radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 30%, rgba(0,0,0,.5) 100%); }
#a4-gl1, #a4-gl2 { position:absolute; left:0; right:0; height:90px; background:rgba(255,0,180,.35); mix-blend-mode:screen; } #a4-gl1 { top:240px; } #a4-gl2 { top:700px; height:40px; background:rgba(0,255,255,.35); }
'''

JS = '''
// ---- title-safe guard (this act): every framing scales the scene about its origin; a text card that framing would cut is
// removed for exactly that framing (a jump cut), so no text ever runs off the title-safe box (x 96-1824, y 54-1026)
const SEG = [];
const fr = (list, until) => { frames(list, until); list.forEach((f, i) => SEG.push([f[0], i + 1 < list.length ? list[i + 1][0] : until, f[1], f[2], f[3] || '50% 50%', f[4] || 0])); };
const guard = pre => {
  const midL = document.querySelector('#midL'), m = midL.getBoundingClientRect(), k = m.width / 1920, M = 10, cards = new Set();
  document.querySelectorAll('.sc[id^="' + pre + '-"]').forEach(sc => sc.querySelectorAll('*').forEach(el => {
    if (el.closest('svg') || el.closest('[data-noguard]') || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    let c = el;
    while (c.parentElement !== sc && !c.parentElement.matches('.a4m,.a4tt,.a5pj,.a4sn')) {
      const p = c.parentElement.getBoundingClientRect(); if (p.width / k > 900 || p.height / k > 600) break; c = c.parentElement; }
    cards.add(c); }));
  const hid = window.__hid || (window.__hid = []);
  cards.forEach(c => { const cs0 = getComputedStyle(c), solid = cs0.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs0.backgroundImage !== 'none' || parseFloat(cs0.borderTopWidth) > 0;
    let r = c.getBoundingClientRect(); if (!solid) { const g = document.createRange(); g.selectNodeContents(c); r = g.getBoundingClientRect(); } if (!r.width) return;   // bare text: measure the glyphs, not the block
    const bx = [(r.left - m.left) / k, (r.top - m.top) / k, (r.right - m.left) / k, (r.bottom - m.top) / k];
    SEG.forEach(([a, b, s0, s1, o, rot]) => { const [ox, oy] = o.split(' ').map((v, j) => parseFloat(v) / 100 * (j ? 1080 : 1920));
      const cs = Math.cos(rot * Math.PI / 180), sn = Math.sin(rot * Math.PI / 180);
      const cut = [s0, s1].some(s => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        [[bx[0], bx[1]], [bx[2], bx[1]], [bx[0], bx[3]], [bx[2], bx[3]]].forEach(([x, y]) => { const dx = (x - ox) * s, dy = (y - oy) * s, X = ox + dx * cs - dy * sn, Y = oy + dx * sn + dy * cs;
          x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); });
        return x0 < 96 + M || y0 < 54 + M || x1 > 1824 - M || y1 > 1026 - M; });
      if (cut) { tl.set(c, { display: 'none' }, a); tl.set(c, { display: '' }, b); hid.push([c.closest('.sc').id, (c.id || c.className || c.tagName) + ':' + c.textContent.trim().slice(0, 24), +a.toFixed(2), +(b - a).toFixed(2)]); } }); });
};
// ---- puppet helpers (this act) ----
const pose = (id, t, ang) => { const L = [' .ua.l', ' .ua.r', ' .ul.l', ' .ul.r', ' .ua.l>b', ' .ua.r>b', ' .ul.l>b', ' .ul.r>b'];
  L.forEach((s, i) => { if (ang[i] !== undefined) tl.set(id + s, { rotation: ang[i] }, t); }); };
const TPOSE = [90, -90, 0, 0, 0, 0, 0, 0];
const flail = (id, t0, dur, amp = 80) => { const L = [' .ua.l', ' .ua.r', ' .ul.l', ' .ul.r', ' .ua.l>b', ' .ua.r>b', ' .ul.l>b', ' .ul.r>b'];
  const n = Math.max(1, Math.floor(dur / .13)); L.forEach(s => { for (let k = 0; k < n; k++) tl.to(id + s, { rotation: (rnd() - .5) * 2 * amp, duration: .13, ease: 'sine.inOut' }, t0 + k * .13); }); };
// a ragdoll fall: arcs out by dx, drops dy, spins, limbs flailing; a hard bounce at the bottom
const rag = (id, t0, dur, dx, dy, spin) => { tl.set(id + ' .mtag', { autoAlpha: 0 }, t0); tl.to(id, { x: dx, duration: dur, ease: 'none' }, t0); tl.to(id, { y: dy, duration: dur, ease: 'power2.in' }, t0);
  tl.to(id, { rotation: spin, duration: dur, ease: 'power1.in' }, t0); flail(id, t0, dur, 95);
  tl.to(id, { y: dy - 60, duration: .12, ease: 'power2.out' }, t0 + dur); tl.to(id, { y: dy + 30, duration: .14, ease: 'power2.in' }, t0 + dur + .12); };
const laser = (i, t, hold = .5) => { tl.fromTo('#a4-lz' + i, { strokeDashoffset: 1, autoAlpha: 1 }, { strokeDashoffset: 0, duration: .22, ease: 'none', immediateRender: false }, t);
  tl.set('#a4-lz' + i, { autoAlpha: 0 }, t + .22 + hold); };
const draw = (id, t, d = .35) => tl.fromTo(id, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, ease: 'power1.inOut', immediateRender: false }, t);

shot('#a4-pv', '#a4-p-city', t.s, t.l26 - .02); shot('#a4-split', '#a4-p-brick', t.l26 - .02, t.so - .02); shot('#a4-pv2', '#a4-p-city', t.so - .02, t.letting - .05);
shot('#a4-slate', '#a4-p-stage', t.letting - .05, t.hide - .1); shot('#a4-cust', '#a4-p-airport', t.hide - .1, t.classified - .1);
shot('#a4-slate', '#a4-p-stage', t.classified - .1, t.l28 - .02); shot('#a4-radar', '#a4-p-radar', t.l28 - .02, t.gambit - .1);
shot('#a4-tat', '#a4-p-crew', t.gambit - .1, t.l29 - .05); shot('#a4-wrap', '#a4-p-crew', t.l29 - .05, t.andd + .32); shot('#a4-void', '#a4-p-void', t.andd + .32, t.end);

// 1. PREVIS: grey mannequins T-pose on the blocks, then ragdoll off them; MS-Paint lasers; THE THIRD FLOOR counter
fr([[t.s, 1.0, 1.05], [t.previs - .05, 1.3, 1.36, '18% 12%', -1.5], [t.before, 1.0, 1.04], [t.script, 1.3, 1.36, '78% 82%', 1.5],
        [t.artists, 1.05, 1.1], [t.cartoon, 1.4, 1.46, '38% 45%', -2], [t.battle, 1.0, 1.06], [t.infinity, 1.1, 1.16], [t.three - .05, 1.32, 1.4, '50% 42%', 2]], t.l26 - .02);
['#a4-m1', '#a4-m2', '#a4-m3', '#a4-m4', '#a4-m5', '#a4-m6'].forEach((m, i) => { pose(m, 0, TPOSE); tl.fromTo(m, { y: -160, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .22, ease: 'bounce.out', immediateRender: false }, t.s + .05 + i * .1); });
hidden('#a4-note', '#a4-err', '#a4-tf'); tl.set('.a4las polyline', { autoAlpha: 0 }, 0);
rag('#a4-m2', t.before + .05, .75, 160, 820, 380); rag('#a4-m4', t.script - .2, .8, -220, 860, -420);
pop('#a4-note', t.script + .1, { y: 80 }); pop('#a4-err', t.previs + .4, { scale: .3 }); off('#a4-err', t.cartoon - .05);
[0, 1, 2, 3, 4, 5].forEach(i => laser(i, t.artists + .2 + i * .33, .35));
rag('#a4-m1', t.cartoon + .05, .85, 260, 700, 520); rag('#a4-m3', t.cartoon + .5, .8, -180, 660, -470);
[3, 0, 5, 1, 4, 2, 0, 3].forEach((i, k) => laser(i, t.battle + k * .2, .25)); rag('#a4-m5', t.battle + .25, .8, 200, 690, 600); rag('#a4-m6', t.battle + .5, .75, -260, 840, -380);
tl.fromTo('#a4-tf', { autoAlpha: 0, y: -120, rotation: -6 }, { autoAlpha: 1, y: 0, rotation: 0, duration: .26, ease: 'back.out(1.4)', immediateRender: false }, t.infinity + .05);
const cnt = { v: 0 }; tl.to(cnt, { v: 3000, duration: t.three - t.third + .35, ease: 'power3.out', onUpdate: () => { document.querySelector('#a4-cnt').textContent = (Math.round(cnt.v / 10) * 10).toLocaleString('en-US'); } }, t.third);
tl.set('#a4-cnt', { textContent: '3,000+' }, t.three + .4); tl.fromTo('#a4-cnt', { scale: 1.5 }, { scale: 1, duration: .2, ease: 'back.out(2)', immediateRender: false }, t.three + .4);
shake(t.three + .4, 14); flash(t.three + .4, .3); cap('#a4-c1', t.cartoon - .02, t.battle + .9);

// 2. SPLIT: the $0 cartoon (Doom blasts Thor through six brick walls, a mannequin falls 40 times) vs the real Hemsworth and his lawyer
fr([[t.l26 - .02, 1.0, 1.04], [t.simple, 1.55, 1.6, '0% 52%'], [t.fall, 1.6, 1.66, '30% 30%', -2], [t.lunch, 1.5, 1.56, '6% 40%', 1.5],
        [t.thor - .1, 1.0, 1.05], [t.hemsworth + .3, 1.3, 1.36, '82% 45%', 2], [t.cancelled - .05, 1.2, 1.26, '76% 50%', -1.5]], t.so - .02);
cap('#a4-c2', t.l26 + .05, t.mannequin - .1);
['#a4-dm', '#a4-th', '#a4-fl'].forEach(m => pose(m, 0, [10, -10, 0, 0, 0, 0, 0, 0]));
pose('#a4-dm', t.mannequin - .2, [10, -95, -12, 12, 0, -10, 0, 0]); tl.set('#a4-dm .bl', { opacity: 1 }, t.mannequin); tl.set('#a4-dm .bl', { opacity: 0 }, t.mannequin + .3);
tl.to('#a4-dm', { x: -20, duration: .08 }, t.mannequin); tl.to('#a4-dm', { x: 0, duration: .2 }, t.mannequin + .08);
tl.fromTo('#a4-th', { x: 0, rotation: 0 }, { x: 860, rotation: 30, duration: .75, ease: 'power1.in', immediateRender: false }, t.mannequin + .04); flail('#a4-th', t.mannequin + .04, .75, 70);
tl.set('.a4brk', { autoAlpha: 0 }, 0);
for (let k = 0; k < 6; k++) { const hit = t.mannequin + .04 + .75 * Math.sqrt((440 + k * 78 - 280) / 860);
  off('#a4-w' + k, hit);
  for (let j = 0; j < 7; j++) { const a = (rnd() - .5) * 1.6, v = 260 + rnd() * 380;
    tl.fromTo('#a4-bk' + k + '_' + j, { autoAlpha: 1, x: 0, y: 0, rotation: 0 }, { x: Math.cos(a) * v + 140, y: Math.sin(a) * v + 380, rotation: (rnd() - .5) * 700, duration: .7, ease: 'power1.in', immediateRender: false }, hit); } }
hidden('#a4-fl', '#a4-fc', '#a4-clock', '#a4-zero'); on('#a4-fl', t.fall - .1); on('#a4-fc', t.fall - .1);
for (let i = 0; i < 5; i++) { const a = t.fall - .05 + i * (t.lunch - t.fall + .4) / 5;
  tl.fromTo('#a4-fl', { y: 0, x: 0, rotation: 0 }, { y: 760, x: 60, rotation: 200, duration: .42, ease: 'power2.in', immediateRender: false }, a); flail('#a4-fl', a, .4, 90);
  tl.set('#a4-fcn', { textContent: [1, 2, 3, 17, 40][i] }, a + .42); }
pop('#a4-clock', t.lunch - .1); tl.fromTo('#a4-clock .mh', { rotation: 0 }, { rotation: 720, duration: 1.2, ease: 'none', immediateRender: false }, t.lunch - .1);
tl.fromTo('#a4-zero', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.free - .05); shake(t.free + .1, 12);
cap('#a4-c3', t.forty - .05, t.free - .1);
hidden('#a4-hem', '#a4-hname', '#a4-law', '#a4-lawtag', '#a4-canc'); tl.set('.a4pp', { autoAlpha: 0 }, 0); tl.set('#a4-pile .ins', { autoAlpha: 0 }, 0);
slideIn('#a4-hem', t.thor - .1, -500); on('#a4-hem', t.thor - .1); pop('#a4-hname', t.hemsworth, { y: 60 }); bob('#a4-hem', t.thor + .2, t.so - .2, 3, .4);
slideIn('#a4-law', t.hemsworth + .2, 600); on('#a4-law', t.hemsworth + .2); pop('#a4-lawtag', t.hemsworth + .4); bob('#a4-law', t.hemsworth + .5, t.so - .2, 2, .5);
for (let i = 0; i < 16; i++) tl.fromTo('#a4-pp' + i, { autoAlpha: 0, y: -400 }, { autoAlpha: 1, y: 0, duration: .12, ease: 'power3.in', immediateRender: false }, t.hemsworth + .5 + i * .12);
on('#a4-pile .ins', t.hemsworth + .5);
tl.fromTo('#a4-canc', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.cancelled - .05); shake(t.cancelled + .1, 18); flash(t.cancelled + .08, .3);

// 3. PREVIS 2: the fights argued over as cartoons
fr([[t.so - .02, 1.0, 1.05], [t.fights, 1.3, 1.36, '30% 45%', -1.5], [t.argued, 1.3, 1.36, '68% 42%', 1.5]], t.letting - .05);
pose('#a4-d1', 0, [20, -100, -6, 6, 0, -10, 0, 0]); pose('#a4-t1', 0, [70, -20, 6, -6, -40, 0, 0, 0]);
hidden('#a4-bub1', '#a4-bub2', '#a4-ms1', '#a4-ms2');
bob('#a4-d1', t.so + .2, t.letting - .2, 4, .3); bob('#a4-t1', t.so + .35, t.letting - .2, 5, .26);
for (let i = 0; i < 8; i++) { const a = t.so + .2 + i * .6; pose('#a4-d1', a, [20 + (i % 2) * 20, -100 - (i % 2) * 30]); pose('#a4-t1', a + .3, [70 - (i % 2) * 40, -20 - (i % 2) * 40, undefined, undefined, -40 + (i % 2) * 50]); }
pop('#a4-bub1', t.fights - .1, { x: -100 }); pop('#a4-bub2', t.argued - .1, { x: 100 }); draw('#a4-arw1', t.argued + .2); draw('#a4-arw2', t.so + .3, .5);
pop('#a4-ms1', t.argued + .5); pop('#a4-ms2', t.cartoons + .1); cap('#a4-c4', t.argued - .02, t.letting - .06);

// 4. THE SLATE: cameras roll April 28, 2025; the working title APPLE PIE 1 next to Endgame's MARY LOU 2; the satellite scan; grandma's pie
fr([[t.letting - .05, 1.0, 1.06], [t.april - .06, 1.32, 1.4, '50% 40%', -2]], t.hide - .1);
fr([[t.classified - .1, 1.0, 1.05], [t.apple, 1.3, 1.38, '42% 36%', -1.5], [t.endgame - .05, 1.0, 1.05], [t.mary, 1.25, 1.32, '84% 42%', 1.5],
        [t.satellites - .1, 1.08, 1.12, '50% 30%'], [t.grandma - .05, 1.24, 1.3, '10% 70%', -1.5]], t.l28 - .02);
tl.fromTo('#a4-sl1', { y: 160, rotation: 8 }, { y: 0, rotation: 0, duration: .3, ease: 'back.out(1.3)', immediateRender: false }, t.letting - .05);
tl.set('#a4-sl1s', { rotation: -24 }, 0); tl.to('#a4-sl1s', { rotation: 0, duration: .07, ease: 'power4.in' }, t.april - .07); shake(t.april, 20); flash(t.april, .35);
tl.set('#a4-wt1', { autoAlpha: 0 }, 0); hidden('#a4-sl2', '#a4-egtag', '#a4-sat', '#a4-scan', '#a4-pie');
tl.set('#a4-sl1s', { rotation: -24 }, t.classified - .1); tl.to('#a4-sl1s', { rotation: 0, duration: .07, ease: 'power4.in' }, t.apple - .07);
tl.set('#a4-wt0', { autoAlpha: 0 }, t.apple); tl.fromTo('#a4-wt1', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.apple - .02);
shake(t.apple + .05, 16); cap('#a4-c6', t.classified, t.apple - .05);
tl.fromTo('#a4-sl2', { autoAlpha: 0, x: -100 }, { autoAlpha: 1, x: 0, duration: .26, ease: 'back.out(1.4)', immediateRender: false }, t.endgame - .05); pop('#a4-egtag', t.endgame + .2);
tl.fromTo('#a4-sat', { autoAlpha: 1, x: -1100, y: 0 }, { x: 0, duration: .5, ease: 'power2.out', immediateRender: false }, t.satellites - .4);
tl.fromTo('#a4-sat .beam', { scaleY: 0, transformOrigin: '50% 0' }, { scaleY: 1, duration: .3, immediateRender: false }, t.satellites + .1);
pop('#a4-scan', t.multiverse - .1, { x: -200 }); off('#a4-sat', t.grandma - .05);
tl.fromTo('#a4-pie', { autoAlpha: 0, y: 120, rotation: -10 }, { autoAlpha: 1, y: 0, rotation: 0, duration: .22, ease: 'back.out(1.8)', immediateRender: false }, t.grandma - .05);
bob('#a4-pie', t.grandma + .2, t.l28 - .1, 3, .3);
['.s1', '.s2', '.s3'].forEach((c, i) => tl.fromTo('#a4-pie ' + c, { y: 60, autoAlpha: 0, scaleX: .6 }, { y: -90, autoAlpha: 1, scaleX: 1.2, duration: .9, repeat: 1, ease: 'sine.out', immediateRender: false }, t.grandma + .1 + i * .3));

// 5. CUSTOMS: stars in trench coats sneak past behind the cardboard sign
fr([[t.hide - .1, 1.0, 1.04], [t.n27, 1.12, 1.16, '50% 60%', 1.5], [t.pinewood - .05, 1.12, 1.16, '50% 40%', -1.5]], t.classified - .1);
for (let i = 0; i < 6; i++) { tl.fromTo('#a4-sn' + i, { x: -600 }, { x: 260, duration: t.classified - t.hide, ease: 'none', immediateRender: false }, t.hide - .1);
  for (let k = 0; k < 14; k++) tl.to('#a4-sn' + i, { rotation: k % 2 ? -4 : 4, y: k % 2 ? 0 : -14, duration: .27, ease: 'sine.inOut' }, t.hide - .1 + k * .27 + i * .05); }
hidden('#a4-sign'); tl.fromTo('#a4-sign', { autoAlpha: 0, y: 120 }, { autoAlpha: 1, y: 0, duration: .25, ease: 'back.out(1.4)', immediateRender: false }, t.pinewood - .05);
hidden('#a4-xray'); pop('#a4-xray', t.n27 + .2, { x: 200 }); cap('#a4-c5', t.n27 - .05, t.pinewood - .1);

// 6. THE RADAR: Bahrain in late May, three units across England at once; the jet
fr([[t.l28 - .02, 1.0, 1.05], [t.bahrain - .05, 1.32, 1.4, '72% 70%', -1.5], [t.whilst, 1.0, 1.04], [t.england - .05, 1.32, 1.4, '30% 34%', 1.5], [t.same - .05, 1.08, 1.12]], t.gambit - .1);
tl.fromTo('#a4-sweep', { rotation: 0 }, { rotation: 1080, duration: t.gambit - t.l28 + .2, ease: 'none', immediateRender: false }, t.l28 - .02);
hidden('#a4-bbh', '#a4-bpw', '#a4-bsf', '#a4-bwi', '#a4-sun', '#a4-multi', '#a4-jet'); tl.set('#a4-rt', { strokeDashoffset: 1 }, 0);
pop('#a4-bbh', t.bahrain - .05, { scale: .2 }); pop('#a4-sun', t.bahrain + .3, { y: 80 }); tl.to('#a4-sun', { rotation: 360, duration: 3, ease: 'none' }, t.bahrain + .3);
tl.fromTo('#a4-rt', { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power1.inOut', immediateRender: false }, t.whilst);
tl.fromTo('#a4-jet', { autoAlpha: 1, x: 1010, y: 660, rotation: -70 }, { x: 610, y: 260, rotation: -175, duration: 1.2, ease: 'power1.inOut', immediateRender: false }, t.whilst);
off('#a4-jet', t.whilst + 1.25);
['#a4-bpw', '#a4-bsf', '#a4-bwi'].forEach((b, i) => pop(b, t.england + i * .22, { scale: .2 }));
tl.fromTo('#a4-multi', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.england + .6); shake(t.england + .72, 12);
for (let i = 0; i < 10; i++) tl.set('.a4blip i', { scale: i % 2 ? 1 : 1.25 }, t.bahrain + i * .4);

// 7. TATUM hobbles in with an ice pack and tags in his stunt double (the same cut-out, flipped)
fr([[t.gambit - .1, 1.0, 1.05], [t.injured - .05, 1.32, 1.4, '30% 30%', -2], [t.tagged - .05, 1.0, 1.05], [t.heavy - .05, 1.28, 1.34, '66% 40%', 1.5], [t.which, 1.0, 1.06]], t.l29 - .05);
hidden('#a4-tname', '#a4-tat2', '#a4-dtag', '#a4-pow', '#a4-ouch', '#a4-paid');
tl.fromTo('#a4-tat1', { x: -420 }, { x: 0, duration: t.injured - t.gambit, ease: 'none', immediateRender: false }, t.gambit - .1);
for (let k = 0; k < 18; k++) tl.to('#a4-tat1', { rotation: k % 2 ? -7 : 3, y: k % 2 ? 0 : 22, duration: .2, ease: 'power1.inOut' }, t.gambit - .1 + k * .2);
pop('#a4-tname', t.gambit + .2, { y: 60 }); tl.set('#a4-tat1 .ice', { autoAlpha: 0 }, 0); on('#a4-tat1 .ice', t.gambit + .35); pop('#a4-ouch', t.injured + .05); tl.to('#a4-ouch', { rotation: 30, duration: 1.2, ease: 'none' }, t.injured + .05); off('#a4-ouch', t.tagged - .05);
tl.fromTo('#a4-tat2', { autoAlpha: 1, x: 900 }, { x: 0, duration: .24, ease: 'back.out(1.4)', immediateRender: false }, t.tagged - .1); pop('#a4-dtag', t.tagged + .2);
tl.to('#a4-tat1', { rotation: 14, x: 60, duration: .12 }, t.tin - .1); tl.to('#a4-tat2', { rotation: -14, x: -60, duration: .12 }, t.tin - .1);
pop('#a4-pow', t.tin); off('#a4-pow', t.tin + .6); shake(t.tin + .02, 14); flash(t.tin + .02, .3);
tl.to('#a4-tat1', { rotation: 0, x: -120, duration: .3 }, t.tin + .4); tl.to('#a4-tat2', { rotation: 0, x: 0, duration: .3 }, t.tin + .4);
tl.to('#a4-tat2', { y: -380, duration: .35, ease: 'power2.out' }, t.heavy); tl.to('#a4-tat2', { rotation: -360, duration: .7, ease: 'none' }, t.heavy);
tl.to('#a4-tat2', { y: 0, duration: .35, ease: 'power2.in' }, t.heavy + .35); tl.set('#a4-tat2', { rotation: 0 }, t.heavy + .71); shake(t.heavy + .72, 12);
pop('#a4-paid', t.paid - .1); bob('#a4-tat2', t.heavy + .8, t.l29 - .1, 4, .3);

// 8. THE WRAP: the calendar rips to September 19, confetti, IT'S A WRAP!; then the glitch sucks it all into the green void and the music dies
fr([[t.l29 - .05, 1.0, 1.05], [t.september - .05, 1.3, 1.36, '50% 22%', -1.5], [t.everybody - .05, 1.0, 1.06], [t.wraps - .05, 1.2, 1.26, '50% 45%', 1.5],
        [t.andd - .02, 1.0, 1.0], [t.andd + .32, 1.0, 1.0], [t.almost, 1.0, 1.1]], t.end);
cap('#a4-c7', t.l29 + .05, t.september - .1);
for (let i = 0; i < 4; i++) tl.to('#a4-cm' + i, { rotationX: -100, autoAlpha: 0, duration: .14, ease: 'power2.in' }, t.l29 + .3 + i * .3);
tl.fromTo('#a4-csep', { scale: 1.15 }, { scale: 1, duration: .2, ease: 'back.out(2)', immediateRender: false }, t.september); shake(t.september + .05, 12);
tl.set('.a4cr', { autoAlpha: 0 }, 0); hidden('#a4-ban'); tl.set('.a4cf', { autoAlpha: 0 }, 0);
for (let i = 0; i < 6; i++) { tl.fromTo('#a4-cr' + i, { autoAlpha: 1, y: 500 }, { y: 0, duration: .25, ease: 'back.out(1.6)', immediateRender: false }, t.everybody - .1 + i * .06);
  for (let k = 0; k < 7; k++) tl.to('#a4-cr' + i, { y: k % 2 ? 0 : -40, rotation: k % 2 ? -5 : 5, duration: .2, ease: 'sine.inOut' }, t.everybody + .2 + k * .2 + i * .03); }
for (let i = 0; i < 60; i++) tl.fromTo('#a4-cf' + i, { autoAlpha: 1, y: 0, rotation: 0 }, { y: 1200 + rnd() * 200, x: (rnd() - .5) * 300, rotation: (rnd() - .5) * 1440, duration: 2 + rnd(), ease: 'power1.in', immediateRender: false }, t.everybody + rnd() * .5);
tl.fromTo('#a4-ban', { autoAlpha: 0, scale: 1.4, rotation: -12 }, { autoAlpha: 1, scale: 1, rotation: -3, duration: .16, ease: 'power4.in', immediateRender: false }, t.wraps - .05);
shake(t.wraps + .08, 16); flash(t.wraps + .06, .3);
// the glitch: freeze, RGB tear, then everything is sucked backward into the green void
const g0 = t.andd - .02;
for (let i = 0; i < 8; i++) tl.set('#a4-wbox', { x: (i % 2 ? -1 : 1) * (20 + i * 6), skewX: i % 2 ? 8 : -6, filter: i % 3 ? 'hue-rotate(90deg) saturate(3)' : 'invert(1)' }, g0 + i * F);
tl.set('#a4-wbox', { x: 0, skewX: 0, filter: 'none' }, g0 + 8 * F);
tl.to('#a4-wbox', { scale: 0, rotation: 200, duration: .32 - 8 * F, ease: 'power3.in' }, g0 + 8 * F);
tl.set('#a4-gl1', { y: 0 }, 0); for (let i = 0; i < 6; i++) { tl.set('#a4-gl1', { y: (i * 173) % 500 - 200 }, t.andd + .32 + i * 2 * F); tl.set('#a4-gl2', { y: (i * 97) % 300 - 150 }, t.andd + .32 + i * 2 * F); }
tl.set('#a4-gl1, #a4-gl2', { autoAlpha: 0 }, t.andd + .32 + 12 * F); for (let i = 0; i < 6; i++) tl.set('#a4-vsuit', { x: i % 2 ? -14 : 10, skewX: i % 2 ? 4 : -3 }, t.andd + .32 + i * 2 * F); tl.set('#a4-vsuit', { x: 0, skewX: 0 }, t.andd + .32 + 12 * F); flash(t.andd + .32, .6);
tl.fromTo('#a4-capX', { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 5 * F, ease: 'power3.out', immediateRender: false }, t.almost); off('#a4-capX', t.end); tl.fromTo('#a4-capX', { scale: 1 }, { scale: 1.05, duration: t.end - t.almost - 5 * F, ease: 'none', immediateRender: false }, t.almost + 5 * F);
flash(t.almost + .02, .5); shake(t.almost + .03, 18);
on('#a4-vp', t.s); off('#a4-vp', t.l26 - .02); on('#a4-vp', t.so - .02); off('#a4-vp', t.letting - .05);
guard('a4');
'''

def hud(t):
    return [dict(t=t['apple'], av=2, bpm=215, st='STATUS: DANGER')]

def cues(t):
    c = [('whoosh', t['s'] + .02, .5)]
    c += [('slap', t['s'] + .25 + i * .1, .3, (i - 3) * .25) for i in range(6)]           # six mannequins drop onto the roofs
    c += [('beep:988:0.09', t['previs'] + .1, .2), ('beep:740:0.14', t['previs'] + .2, .2)]  # error-ding (two sines)
    for a, d in [(t['before'] + .05, .75), (t['script'] - .2, .8), (t['cartoon'] + .05, .85), (t['cartoon'] + .5, .8), (t['battle'] + .25, .8), (t['battle'] + .5, .75)]:
        c += [('whoosh2', a, .3), ('bodyfall', a + d, .6), ('slap', a + d + .26, .35)]
    c += [('beep:988:0.09', t['previs'] + .45, .22), ('beep:740:0.14', t['previs'] + .55, .22), ('marker', t['script'] + .1, .35)]
    c += [('impact', t['three'] + .4, .5), ('sub', t['three'] + .4, .6), ('whoosh', t['infinity'] + .05, .45)]
    c += [('whoosh', t['l26'] - .1, .5), ('impact', t['mannequin'], .45), ('bowling', t['mannequin'] + .8, .8)]
    c += [('bricks', t['mannequin'] + .1 + k * .12, .35, -.3 + k * .12) for k in range(6)]
    c += [('bodyfall', t['fall'] - .05 + i * (t['lunch'] - t['fall'] + .4) / 5 + .42, .45) for i in range(5)]
    c += [('typewriter', t['lunch'] - .1, .3), ('metal', t['free'] - .05, .55), ('whoosh', t['thor'] - .15, .5), ('slap', t['thor'] - .05, .45)]
    c += [('page2', t['hemsworth'] + .5 + i * .24, .3) for i in range(8)]
    c += [('metal', t['cancelled'] - .05, .7), ('impact', t['cancelled'], .5)]
    c += [('whoosh', t['so'] - .1, .5), ('slap', t['fights'], .4), ('marker', t['argued'] + .2, .5), ('marker', t['cartoons'], .4)]
    c += [('whoosh2', t['letting'] - .05, .45), ('clapper', t['april'] - .02, .9), ('sub', t['april'], .6)]
    c += [('whoosh', t['hide'] - .15, .45), ('beep:1500:0.06', t['pinewood'] + .1, .2), ('beep:1500:0.06', t['pinewood'] + .25, .2)]
    c += [('whoosh', t['classified'] - .2, .45), ('clapper', t['apple'] - .03, .8), ('impact', t['apple'], .4), ('page', t['endgame'] - .05, .5)]
    c += [('whoosh2', t['satellites'] - .4, .4)] + [('beep:1200:0.05', t['satellites'] + .2 + i * .15, .15) for i in range(6)]
    c += [('slap', t['grandma'] - .03, .4), ('timer', t['dessert'] + .1, .7)]
    c += [('whoosh', t['l28'] - .15, .45)] + [('beep:1046:0.08', x, .22) for x in (t['bahrain'], t['england'], t['england'] + .22, t['england'] + .44)]
    c += [('jet', max(t['desert'] + .05, t['whilst'] - .5), .28), ('impact', t['same'], .35)]
    c += [('bodyfall', t['gambit'] - .1 + k * .4, .18) for k in range(5)]
    c += [('whoosh', t['tagged'] - .1, .45), ('slap', t['tin'], .9), ('bell', t['tin'] + .05, .7), ('bell', t['tin'] + .45, .6), ('whoosh2', t['heavy'], .5),
          ('bodyfall', t['heavy'] + .72, .6), ('marker', t['paid'] - .1, .3)]
    c += [('page2', t['l29'] + .3 + i * .3, .4) for i in range(4)] + [('tear', t['september'] - .05, .7)]
    c += [('champagne', t['everybody'] - .1, .8), ('cheer', t['everybody'], .55), ('impact', t['wraps'], .35)]
    c += [('eject', t['andd'] - .05, .8), ('rewind', t['andd'], .5), ('sub', t['almost'], .9)]
    return c

def music(t, M):
    # playful percussion under the ragdolls: xylophone + woodblock on the groove's grid
    b = M.beat / 2; tt = t['s']; i = 0
    XY = ['D5', 'F5', 'A5', 'G5', 'F5', 'D5', 'E5', 'C5']
    while tt < t['l26'] - .1:
        if i % 2 == 0: M.ev(tt, 'xylophone', XY[(i // 2) % 8], .2, .5, .2, .55)
        if i % 4 == 1: M.ev(tt, 'woodblock', 'a', .1, .6, -.3, .6)
        if i % 8 == 4: M.ev(tt, 'cowbell', None, .1, .35, .3, .35)
        i += 1; tt += b
    M.ev(t['s'], 'contrabass_pizz', 'D2', .3, .7, 0, .9)
    M.groove(t['s'], t['l26'] - .1, vel=.6)
    M.hit(t['three'] + .4, .75)
    M.groove(t['l26'], t['letting'] - .1, vel=.68); M.stab(t['mannequin'] + .8, .7); M.stab(t['cancelled'], .8)
    M.spy(t['letting'] - .05, t['l28'] - .1, vel=.6)
    for p in ('D5', 'A4', 'F4'): M.ev(t['apple'], 'trumpet_stac', p, .35, .8, .1, .7)   # the spy brass hit
    M.hit(t['apple'], .85); M.ev(t['april'], 'drum_kit', 'crash_left', 1.5, .6, -.3, .6)
    M.groove(t['l28'], t['l29'] - .1, vel=.72)
    M.ev(t['whilst'] + 1.2, 'drum_kit', 'crash_right', 2.0, .75, .3, .7); M.hit(t['whilst'] + 1.2, .75)   # the jet whoosh lands on a crash
    M.stab(t['tin'], .75)
    for p in ('D4', 'F#4', 'A4', 'D5'): M.ev(t['everybody'], 'horn', p, t['andd'] - t['everybody'], .6, 0, .55)   # the party fanfare
    for p in ('D5', 'F#5', 'A5'): M.ev(t['wraps'], 'trumpet', p, t['andd'] - t['wraps'], .7, .1, .55)
    M.ev(t['everybody'], 'drum_kit', 'crash_left', 2.0, .8, -.3, .7); M.groove(t['l29'], t['andd'] - .05, vel=.75)

def silences(t):
    # the music dies on the glitch; after the whispered line everything is muted until act 5
    return [(t['andd'] + .02, t['end'] - t['andd'] - .02, 'music'), (t['le29'] + .02, t['end'] - t['le29'] - .02)]
