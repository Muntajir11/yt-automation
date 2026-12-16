# Act 3 (lines 20-24): the 5 h 27 min empty-chair livestream (275M views), the wedding seating chart, the dead-silence
# elevator, the secondhand Baxter Building at Pinewood, and the spaceship on the petunias at Windsor Great Park.
import os
import numpy as np
ID = 'a3'
PLATE_SPECS = [('a3_tvstudio.jpg', 'a3_void.jpg', .5, 2.5), ('a3_wedding.jpg', 'a3_wedding.jpg', .45, 4), ('a3_elev.jpg', 'a3_elev.jpg', .55, 3),
               ('a3_pine.jpg', 'a3_pine.jpg', .62, 1.5), ('a3_baxset.jpg', 'a3_baxset.jpg', .55, 2.5), ('a3_wind.jpg', 'a3_wind.jpg', .62, 2)]
SOUNDS = {'a3creak': {'file': 'a3_creak.mp3', 'dur': 1.0}, 'a3ding': {'file': 'a3_ding.mp3'}, 'a3cough': {'file': 'a3_cough.mp3', 'dur': 1.0},
          'a3scrib': {'file': 'a3_scribble.mp3', 'start': 2.5, 'dur': 2.5}, 'a3roller': {'file': 'a3_roller.mp3', 'start': 1.5, 'dur': 2.5},
          'a3tape': {'file': 'a3_tape.mp3'}, 'a3thud': {'file': 'a3_thud.mp3', 'band': False}, 'a3keys': {'file': 'a3_keys.mp3', 'dur': 2.5},
          'a3cheer': {'file': 'a3_cheer.mp3', 'start': 2.0, 'dur': 3.0}}

def times(W, L, LE, END):
    return dict(
        s=L(20) - .02, hours=W(20, 'hours'), minutes=W(20, 'minutes'), every=W(20, 'every'), stagehand=W(20, 'stagehand'), placed=W(20, 'placed'),
        chair=W(20, 'chair'), thats=W(20, 'thats'), no=W(20, 'no'), n26=W(20, '26'), downey=W(20, 'downey'), n27=W(20, '27', k=2), n275=W(20, '275'),
        views=W(20, 'views'), furniture=W(20, 'furniture'), peak=W(20, 'peak'),
        l21=L(21), call=W(21, 'call'), wedding=W(21, 'wedding'), cape=W(21, 'cape'), top=W(21, 'top'), captain=W(21, 'captain'), evans=W(21, 'evans'),
        teasers=W(21, 'teasers'), downie=W(21, 'downie'), villain=W(21, 'villain'), every21=W(21, 'every', k=2), stitched=W(21, 'stitched'), ready=W(21, 'ready'),
        sil=L(22) - .55, l22=L(22), built=W(22, 'built'), le22=LE(22),
        l23=L(23), pinewood=W(23, 'pinewood'), budget=W(23, 'budget'), took=W(23, 'took'), baxter=W(23, 'baxter'), reused=W(23, 'reused'),
        updates=W(23, 'updates'), meaning=W(23, 'meaning'), marvel23=W(23, 'marvel'), secondhand=W(23, 'secondhand'),
        l24=L(24), british=W(24, 'british'), windsor=W(24, 'windsor'), built24=W(24, 'built'), spaceship=W(24, 'spaceship'), y1960=W(24, '1960s'),
        luke=W(24, 'luke'), planning=W(24, 'planning'), exc=W(24, 'except'), kings=W(24, 'kings'), cameras=W(24, 'cameras'), because=W(24, 'because'),
        playstation=W(24, 'playstation'),
        end=L(25) - .02)

g = np.random.default_rng(2033)
PLATES = ''.join(f'<img class="plate" id="a3-p-{n}" src="assets/plates/a3_{n}.jpg" alt="">' for n in ('void', 'wedding', 'elev', 'pine', 'baxset', 'wind'))
CAST = ['rdj', 'hemsworth', 'kirby', 'mackie', 'stan', 'wright', 'rudd', 'wrussell', 'huerta', 'mossbachrach', 'liu', 'pugh', 'grammer', 'pullman', 'ramirez',
        'quinn', 'harbour', 'duke', 'johnkamen', 'hiddleston', 'stewart', 'mckellen', 'cumming', 'romijn', 'marsden', 'tatum', 'pascal']

def torn(n=24, jag=10, seed=1):
    r = np.random.default_rng(seed); top = [(i / n * 100, r.uniform(0, jag / 6)) for i in range(n + 1)]; bot = [(100 - i / n * 100, 100 - r.uniform(0, jag / 6)) for i in range(n + 1)]
    return 'polygon(' + ','.join(f'{x:.1f}% {y:.1f}%' for x, y in top + bot) + ')'

# 1. the livestream: chairs, a fake live chat
CHAT = [('marvelfan_88', 'first'), ('k1ngofhell', 'is it starting??'), ('popcorn_jen', 'its a chair'), ('xX_wolvie_Xx', 'CHAIR #2 OMG'),
        ('dad_of_3', 'my wifi lagging or is this the same chair'), ('mutant4life', "IS THAT MEPHISTO'S CHAIR??"), ('nerdalert', 'chair reveal of the year'),
        ('screenjunkie', 'where are the explosions'), ('quinjet_q', 'CHAIR #14 MOVED!!'), ('loki_variant', 'not leaving till chair 27'),
        ('sleepless_tony', "BRO I'VE BEEN WATCHING FURNITURE FOR 4 HOURS"), ('mcu_mom', 'whose chair is the gold one'), ('thor_odinson_fan', 'peak'),
        ('fan_4ever', 'CHAIR #19 IS LEANING'), ('n0spoilers', 'i can hear the chair breathing'), ('venom_snack', 'GOLD CHAIR GOLD CHAIR'),
        ('multiverse_mike', 'hour 5 and i regret nothing'), ('aunt_may_be', 'this is cinema')]
CHATH = ''.join(f'<p><b style="color:hsl({(i * 47) % 360},70%,62%)">{u}</b> {m}</p>' for i, (u, m) in enumerate(CHAT * 2))
ROWS = ''.join(f'<img class="a3rc" id="a3-rc{i}" src="assets/props/a3_chair.png" style="left:{x:.0f}px;top:{y:.0f}px;width:{w:.0f}px;z-index:{z}" alt="">'
               for i, (x, y, w, z) in enumerate([(130 + j * 120 + (k % 2) * 60, 250 + k * 120, 90 + k * 14, k) for k in range(3) for j in range(8)]))
# 2. the seating chart: five tables, 27 faces, red string
TAB = [(250, 270, 'TABLE 1: TOP BILLING'), (640, 255, 'TABLE 2: ALSO TOP BILLING'), (1020, 280, 'TABLE 3: CAPES ONLY'), (420, 530, 'TABLE 4: TOP BILLING (AGAIN)'), (860, 540, "KIDS' TABLE")]
SEATS = []
for ti, (cx, cy, _) in enumerate(TAB):
    n = [6, 6, 5, 5, 5][ti]
    for k in range(n): a = -np.pi / 2 + k * 2 * np.pi / n + ti * .3; SEATS.append((cx + 150 * np.cos(a), cy + 120 * np.sin(a)))
SEATH = ''.join(f'<img class="a3seat" id="a3-se{i}" src="assets/stickers/{CAST[i]}.png" style="left:{x - 56:.0f}px;top:{y - 67:.0f}px" alt="">' for i, (x, y) in enumerate(SEATS))
TABH = ''.join(f'<div class="a3tab" style="left:{cx - 90}px;top:{cy - 90}px"></div><div class="a3tl" style="left:{cx - 160}px;top:{cy + 168}px">{lab}</div>' for cx, cy, lab in TAB)
PAIRS = [(0, 14), (3, 25), (7, 20), (11, 2), (16, 9), (22, 5), (24, 12), (1, 18), (26, 8), (19, 13), (6, 23), (15, 21), (10, 17), (4, 26)]
STR = ''.join(f'<path class="a3str" d="M{SEATS[a][0]:.0f} {SEATS[a][1]:.0f} Q{(SEATS[a][0] + SEATS[b][0]) / 2:.0f} {(SEATS[a][1] + SEATS[b][1]) / 2 + 60:.0f} {SEATS[b][0]:.0f} {SEATS[b][1]:.0f}" pathLength="1"/>' for a, b in PAIRS)
DOOM = ('<svg viewBox="0 0 300 300" class="a3doom"><g fill="none" stroke="#222" stroke-width="5" stroke-linecap="round">'
        '<path pathLength="1" d="M50 270 Q40 120 80 60 Q150 0 220 60 Q260 120 250 270"/><path pathLength="1" d="M95 85 H205 V220 Q150 262 95 220 Z"/>'
        '<path pathLength="1" d="M110 125 H142 M158 125 H190"/><path pathLength="1" d="M150 100 V180"/><path pathLength="1" d="M118 195 H182 M122 210 H178 M128 225 H172"/>'
        '<path pathLength="1" d="M40 280 Q150 300 260 280"/></g></svg>')
CHK = ''.join(f'<p id="a3-ck{i}"><i id="a3-tk{i}">&#10003;</i>{s}</p>' for i, s in enumerate(['SUITS: STITCHED', 'CAPES: PRESSED', 'READY TO SHOOT', '27 STARS SIGNED']))
# 3. the elevator: all 27 crammed in
ELEV = ''.join(f'<img class="a3el" id="a3-el{i}" src="assets/stickers/{CAST[n]}.png" style="left:{x:.0f}px;top:{y:.0f}px;z-index:{row}" alt="">'
               for i, (n, (x, y, row)) in enumerate(zip(g.permutation(27), [(10 + c * 118 + (r % 2) * 40 + g.uniform(-10, 10), 40 + r * 190 + g.uniform(-12, 12), r) for r in range(3) for c in range(9)])))
SMOKE = ''.join(f'<i class="a3smk" id="a3-smk{i}" style="left:{x}px;top:{y}px"></i>' for i, (x, y) in enumerate([(960, 900), (1060, 880), (1180, 905), (1300, 890), (1010, 850), (1240, 850), (1120, 830), (1340, 910)]))
PETALS = ''.join(f'<i class="a3pt" id="a3-pt{i}" style="left:{1130 + g.uniform(-170, 170):.0f}px;top:{905 + g.uniform(-15, 15):.0f}px;background:{c};width:{g.uniform(16, 34):.0f}px"></i>' for i, c in enumerate(['#5a4128', '#6e5233', '#4a3520', '#7d6343'] * 4))
CROWN = ('<svg viewBox="0 0 120 90" class="a3crown"><path d="M10 80 L4 22 L34 48 L60 8 L86 48 L116 22 L110 80 Z" fill="#d9a521" stroke="#6b4a12" stroke-width="4"/>'
         '<circle cx="60" cy="8" r="7" fill="#c0392b"/><circle cx="4" cy="22" r="6" fill="#c0392b"/><circle cx="116" cy="22" r="6" fill="#c0392b"/><rect x="10" y="70" width="100" height="10" fill="#6b4a12"/></svg>')

SCENES = f'''
<div class="sc" id="a3-void">
 <div class="a3spot"></div><div class="a3floor"></div>{ROWS}
 <img class="a3chair" id="a3-ch0" src="assets/props/a3_chair.png" style="left:560px;top:330px;width:290px" alt="">
 <img class="a3chair" id="a3-ch1" src="assets/props/a3_chair.png" style="left:900px;top:340px;width:280px" alt="">
 <div class="a3sh" id="a3-sh"><img src="assets/props/suitA.png" alt=""><div class="tape">CREW</div></div>
 <img class="a3chair a3gold" id="a3-gch" src="assets/props/a3_chair.png" style="left:720px;top:380px;width:330px" alt="">
 <div class="tape" id="a3-dtag" style="left:760px;top:392px;z-index:30;transform:rotate(-4deg)">RESERVED: DOWNEY</div>
 <div class="tape" id="a3-12" style="left:420px;top:270px;transform:rotate(-3deg)">1 CHAIR EVERY 12 MINUTES</div>
 <div class="monitor" id="a3-exp" style="left:920px;top:190px;width:460px;font-size:44px"><small>LIVESTREAM STATS</small>EXPLOSIONS: 0</div>
 <div class="art" id="a3-dl"><div class="mast"><b>DEADLINE</b><span>MARCH 2025</span></div>
  <div class="hd">Marvel&rsquo;s Avengers: Doomsday cast reveal livestream</div><div class="q"><span class="hl" id="a3-hl">275 million views</span></div></div>
</div>
<div class="sc" id="a3-chart">
 <div class="a3board" id="a3-board"><h3>DOOMSDAY WEDDING &middot; SEATING PLAN</h3>{TABH}
  <svg class="a3strs" viewBox="0 0 1240 800">{STR}</svg>{SEATH}
  <div class="a3chk" id="a3-chk"><h4>COSTUME DEPT.</h4>{CHK}<p class="no" id="a3-ck4"><i>&#9744;</i>A UNIVERSE TO SHOOT IN</p></div></div>
 <div class="a3win" id="a3-win"><img class="stk" id="a3-evans" src="assets/stickers/evans.png" alt=""><i class="bar1"></i><i class="bar2"></i></div>
 <div class="tape" id="a3-shh" style="left:1490px;top:250px;transform:rotate(5deg)">LATE ARRIVAL</div>
 <div class="plateN" id="a3-nev" style="left:1110px;top:850px">CHRIS EVANS <b>(CAPTAIN AMERICA)</b></div>
 <img class="stk" id="a3-rdj" src="assets/stickers/rdj.png" style="left:-10px;top:560px;width:350px" alt="">
 <div class="a3pad" id="a3-pad"><small>MY VILLAIN COSTUME IDEAS</small>{DOOM}</div>
</div>
<div class="sc" id="a3-elev">
 <div class="a3fl" id="a3-fl">FLOOR: <b>NOT BUILT</b></div>
 <div class="a3box" id="a3-box">{ELEV}</div>
</div>
<div class="sc" id="a3-pine">
 <div class="a3vf"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><b>&#9679; REC</b><span>DRONE CAM &middot; APPROACHING SOUNDSTAGES</span><em>+</em></div>
 <div class="plateN" id="a3-loc" style="left:130px;top:860px">PINEWOOD STUDIOS <b>(ENGLAND)</b></div>
 <div class="a3idea" id="a3-idea">BUDGET IDEA #1:<br>REUSE THE<br>SKYSCRAPER?</div>
</div>
<div class="sc" id="a3-bax">
 <div class="a3paint" id="a3-pt0" style="left:140px"></div><div class="a3paint" id="a3-pt1" style="left:1500px"></div>
 <img class="stk" id="a3-pa0" src="assets/props/a3_painter.png" style="left:40px;top:250px;width:330px" alt="">
 <img class="stk" id="a3-pa1" src="assets/props/a3_painter.png" style="left:1530px;top:300px;width:300px;transform:scaleX(-1)" alt="">
 <div class="a3ban" id="a3-ban"><b>SECONDHAND SET</b><small>LIGHTLY USED BY THE FANTASTIC FOUR</small><i class="dt" style="left:-30px;top:-14px;--r:-28deg"></i>
  <i class="dt" style="right:-30px;top:-14px;--r:28deg"></i><i class="dt" style="left:-30px;bottom:-14px;--r:28deg"></i><i class="dt" style="right:-30px;bottom:-14px;--r:-28deg"></i></div>
 <div class="plateN" id="a3-bxn" style="left:560px;top:760px">THE BAXTER BUILDING SET <b>(FANTASTIC FOUR)</b></div>
 <div class="a3tag" id="a3-tag">PRE-OWNED<br><b>1 CAREFUL FAMILY OF 4</b></div>
 <div class="a3sale" id="a3-sale"><b>FOR SALE</b><span>SECONDHAND SKYSCRAPER</span><small>FAMOUS ADDRESS &middot; FRESH PAINT</small></div>
</div>
<div class="sc" id="a3-wind">
 <div class="a3crest" id="a3-crest">{CROWN}<b>WINDSOR GREAT PARK</b><span>CROWN ESTATE PARKLAND</span></div>
 <img class="prop" id="a3-bung" src="assets/props/a3_bung.png" alt="">
 <div class="tape" id="a3-lc" style="left:300px;top:470px;transform:rotate(-3deg)">&ldquo;LUKE CAGE HOUSE&rdquo;<small>ITS NAME IN THE PLANNING PAPERS</small></div>
 <div class="a3cred" id="a3-cred">PROD. DESIGN: GAVIN BOCQUET / COSTUMES: JUDIANNA MAKOVSKY</div>
 <div class="a3sign" id="a3-sign"><div class="bd">PLEASE KEEP OFF<br>THE LAWN<small id="a3-exc">(EXCEPT INTERGALACTIC DREADNOUGHTS)</small></div><i></i></div>
 {SMOKE}
 <div class="a3pet"></div><div class="a3ufo" id="a3-ufo"><img src="assets/props/a3_qj.png" alt=""></div>
 <i class="a3dust" id="a3-dust"></i>{PETALS}
</div>
'''
CAPS = f'''<div id="a3-ui"><div class="a3live"><b>&#9679; LIVE</b><span id="a3-vw">VIEWERS: 1,204</span></div>
 <div class="a3tick" id="a3-tick"><b id="a3-num">0</b> VIEWS</div>
 <div class="a3clk" id="a3-clk"><i id="a3-hand"></i><i class="m" id="a3-mhand"></i></div><div class="a3hr" id="a3-hr">HOUR 1</div>
 <div class="a3chat"><div class="h">LIVE CHAT</div><div class="l" id="a3-chl">{CHATH}</div></div></div>
<div class="cap" id="a3-c1" style="right:430px"><b>5 HOURS 27 MINUTES</b></div><div class="cap" id="a3-c2" style="right:430px">THAT&rsquo;S <b>IT.</b></div><div class="cap" id="a3-c3" style="right:430px"><b>27</b> CHAIRS</div>
<div class="cap mid" id="a3-capI" style="top:330px;font-size:190px">PEAK <b>CINEMA!</b></div>
<div class="cap" id="a3-c4">NOT A <b>CALL SHEET</b></div><div class="cap" id="a3-c5"><b>TOP BILLING.</b> ALL OF THEM.</div>
<div class="cap" id="a3-c6" style="font-size:84px">&hellip;NOBODY HAD BUILT <b>THE UNIVERSE</b> YET.</div>
<div class="cap" id="a3-c7"><b>BUDGET HACK</b></div><div class="cap" id="a3-c8"><b>SECONDHAND</b> REAL ESTATE</div>
<div class="cap" id="a3-c9">STILL <em>NOT ROLLING</em></div><div class="cap" id="a3-c10">FIRST: <b>PS2 FIGHTS</b></div>'''

CSS = f'''
.a3live {{ position:absolute; left:110px; top:66px; }} #a3-ui {{ position:absolute; inset:0; opacity:0; visibility:hidden; }} .a3live b {{ display:inline-block; padding:6px 18px; background:#e5322d; color:#fff; font:700 40px Oswald, sans-serif; }}
.a3live span {{ display:block; margin-top:10px; font:700 28px 'JetBrains Mono', monospace; color:#eef1f4; text-shadow:0 2px 6px #000; }}
.a3floor {{ position:absolute; left:160px; top:600px; width:1200px; height:360px; border-radius:50%; background:radial-gradient(ellipse, rgba(255,236,200,.34), rgba(255,236,200,.08) 45%, rgba(0,0,0,0) 70%); }}
.a3spot {{ position:absolute; left:260px; top:-80px; width:1000px; height:1100px; background:linear-gradient(180deg, rgba(255,240,210,.30), rgba(255,240,210,.05) 80%, rgba(0,0,0,0)); clip-path:polygon(44% 0, 56% 0, 100% 100%, 0 100%); mix-blend-mode:screen; }}
.a3chair {{ position:absolute; filter:brightness(.55) contrast(1.15) drop-shadow(0 30px 24px rgba(0,0,0,.6)); }}
.a3gold {{ filter:sepia(1) saturate(4) brightness(1.15) hue-rotate(-8deg) drop-shadow(0 0 30px rgba(255,200,60,.9)); }}
.a3rc {{ position:absolute; filter:brightness(.42) drop-shadow(0 12px 10px rgba(0,0,0,.5)); }}
.a3sh {{ position:absolute; left:620px; top:250px; width:250px; transform-origin:50% 100%; }} .a3sh img {{ width:100%; display:block; filter:brightness(.16) contrast(1.3) drop-shadow(0 24px 20px rgba(0,0,0,.6)); }}
.a3sh .tape {{ left:40px; top:250px; font-size:30px; transform:rotate(-4deg); }}
.a3clk {{ position:absolute; left:130px; top:640px; width:230px; height:230px; border-radius:50%; background:#fff; border:12px solid #1b1d22; box-shadow:0 20px 30px rgba(0,0,0,.35); }}
.a3clk i {{ position:absolute; left:50%; top:50%; width:10px; height:80px; margin-left:-5px; margin-top:-80px; background:#1b1d22; transform-origin:50% 100%; border-radius:4px; }}
.a3clk i.m {{ height:100px; margin-top:-100px; width:6px; margin-left:-3px; background:var(--red); }}
.a3hr {{ position:absolute; left:390px; top:700px; font:700 84px/1 Oswald, sans-serif; color:#fff; text-shadow:0 5px 0 #000; white-space:nowrap; }}
.a3tick {{ position:absolute; left:470px; top:84px; font:700 44px/1 Oswald, sans-serif; color:#fff; text-shadow:0 4px 0 #000; white-space:nowrap; }}
.a3tick b {{ font-size:104px; color:#ff4a3d; }}
#a3-dl {{ z-index:10; left:360px; top:500px; width:820px; clip-path:{torn(seed=7)}; transform:perspective(1400px) rotateX(7deg) rotateY(-6deg) rotate(1.5deg); }}
.a3chat {{ position:absolute; left:1430px; top:190px; width:390px; height:830px; background:rgba(15,15,18,.9); border-radius:12px; overflow:hidden; box-shadow:0 20px 40px rgba(0,0,0,.4); }}
.a3chat .h {{ padding:14px 20px; font:700 26px Oswald, sans-serif; color:#fff; border-bottom:2px solid #333; background:#181a1f; position:relative; z-index:2; }}
.a3chat .l {{ padding:12px 18px; }} .a3chat p {{ font:500 23px/1.3 Inter, sans-serif; color:#e8e8e8; margin-bottom:14px; }} .a3chat p b {{ font-weight:700; margin-right:6px; }}
.a3board {{ position:absolute; left:150px; top:80px; width:1240px; height:800px; background:#f4efe3; box-shadow:0 30px 60px rgba(0,0,0,.7); transform:rotate(-1deg); }}
.a3board h3 {{ position:absolute; left:0; right:0; top:22px; text-align:center; font:700 50px Oswald, sans-serif; color:#5a1f1a; letter-spacing:.04em; }}
.a3tab {{ position:absolute; width:180px; height:180px; border-radius:50%; background:#fff; border:5px solid #c9b88f; box-shadow:inset 0 0 0 10px #efe6cf; }}
.a3tl {{ position:absolute; width:320px; text-align:center; font:700 24px 'JetBrains Mono', monospace; color:#5a1f1a; }}
.a3strs {{ position:absolute; left:0; top:0; width:1240px; height:800px; z-index:3; }}
.a3str {{ fill:none; stroke:#d0202a; stroke-width:4; stroke-dasharray:1; stroke-dashoffset:1; }}
.a3seat {{ position:absolute; width:112px; z-index:4; filter:drop-shadow(0 6px 8px rgba(0,0,0,.45)); }}
.a3chk {{ position:absolute; left:640px; top:100px; width:560px; padding:28px 34px; background:#fffdf6; border-top:34px solid #8a6a3a; box-shadow:0 26px 40px rgba(0,0,0,.6); z-index:6;
  transform:rotate(3deg); }}
.a3chk h4 {{ font:700 40px Oswald, sans-serif; color:#111; margin-bottom:12px; }}
.a3chk p {{ font:700 38px/1.5 Oswald, sans-serif; color:#222; }} .a3chk p i {{ display:inline-block; width:48px; color:#1e9a62; font-style:normal; }} .a3chk p.no {{ color:#b3261e; }}
.a3win {{ position:absolute; left:1440px; top:310px; width:400px; height:480px; overflow:hidden; border:20px solid #6b4a2b; background:linear-gradient(180deg, #1a2c4a, #3d5f8a);
  box-shadow:0 20px 40px rgba(0,0,0,.6), inset 0 0 40px rgba(0,0,0,.5); }}
.a3win .stk {{ position:absolute; left:20px; top:60px; width:340px; }}
.a3win .bar1 {{ position:absolute; left:170px; top:0; width:20px; height:100%; background:#6b4a2b; z-index:3; }} .a3win .bar2 {{ position:absolute; left:0; top:200px; width:100%; height:20px; background:#6b4a2b; z-index:3; }}
.a3pad {{ position:absolute; left:290px; top:650px; width:360px; height:330px; background:#fbfaf3; padding:16px; box-shadow:0 20px 30px rgba(0,0,0,.6); transform:rotate(-4deg); }}
.a3pad small {{ display:block; font:700 20px 'JetBrains Mono', monospace; color:#555; }} .a3doom {{ width:260px; height:260px; display:block; margin:8px auto 0; }}
.a3doom path {{ stroke-dasharray:1; stroke-dashoffset:1; }}
.a3fl {{ position:absolute; left:660px; top:72px; width:600px; text-align:center; background:#0a0c0f; border:6px solid #2b2f36; padding:6px 0; font:700 44px 'JetBrains Mono', monospace; color:#ff9a3d; }}
.a3fl b {{ color:#ff4a3d; }}
.a3box {{ position:absolute; left:400px; top:140px; width:1120px; height:760px; background:linear-gradient(180deg, #ffffff, #e9ebee); border:8px solid #b9bec6;
  box-shadow:0 40px 80px rgba(0,0,0,.7), inset 0 0 60px rgba(0,0,0,.12); overflow:hidden; }}
.a3el {{ position:absolute; width:180px; filter:drop-shadow(0 8px 10px rgba(0,0,0,.4)); transform-origin:50% 60%; }}
.a3vf {{ position:absolute; inset:180px 140px 170px 140px; }}
.a3vf i {{ position:absolute; width:90px; height:90px; border:0 solid rgba(255,255,255,.85); }}
.a3vf .c1 {{ left:0; top:0; border-width:6px 0 0 6px; }} .a3vf .c2 {{ right:0; top:0; border-width:6px 6px 0 0; }} .a3vf .c3 {{ left:0; bottom:0; border-width:0 0 6px 6px; }} .a3vf .c4 {{ right:0; bottom:0; border-width:0 6px 6px 0; }}
.a3vf b {{ position:absolute; left:30px; top:24px; font:700 34px 'JetBrains Mono', monospace; color:#ff3b30; }} .a3vf span {{ position:absolute; right:30px; top:28px; font:700 24px 'JetBrains Mono', monospace; color:#fff; letter-spacing:.06em; }}
.a3vf em {{ position:absolute; left:50%; top:50%; margin:-40px 0 0 -20px; font:400 70px/1 Inter, sans-serif; color:rgba(255,255,255,.8); font-style:normal; }}
.a3idea {{ position:absolute; left:1240px; top:300px; width:400px; padding:26px 28px; background:#ffe45c; font:700 50px/1.05 Oswald, sans-serif; color:#1a1a1a;
  box-shadow:0 18px 30px rgba(0,0,0,.5); transform:rotate(5deg); }}
.a3paint {{ position:absolute; top:220px; width:230px; height:600px; background:linear-gradient(180deg, rgba(246,236,214,.85), rgba(236,222,190,.8)); transform-origin:50% 0; border-bottom:14px solid rgba(246,236,214,.55); filter:blur(1px); opacity:.9; }}
.a3ban {{ position:absolute; left:330px; top:230px; width:1260px; padding:20px 0 16px; text-align:center; background:#14101c; border:6px solid #ff3fa4;
  box-shadow:0 0 40px rgba(255,63,164,.7), 0 30px 50px rgba(0,0,0,.7); transform:rotate(-2deg); }}
.a3ban b {{ display:block; font:700 140px/1 Oswald, sans-serif; color:#fff2a8; text-shadow:0 0 18px #ffd84a, 0 0 40px #ff9d2a; letter-spacing:.04em; }}
.a3ban small {{ display:block; margin-top:8px; font:700 28px 'JetBrains Mono', monospace; color:#ff9fd0; letter-spacing:.1em; }}
.a3ban .dt {{ position:absolute; width:150px; height:46px; background:linear-gradient(180deg, #b9bcc2, #8d9198); opacity:.95; transform:rotate(var(--r));
  background-image:repeating-linear-gradient(90deg, rgba(0,0,0,.08) 0 4px, rgba(0,0,0,0) 4px 9px); }}
.a3tag {{ position:absolute; left:1180px; top:500px; width:300px; padding:18px; background:#fff; border:4px solid #111; border-radius:8px 30px 30px 8px; text-align:center;
  font:700 30px/1.1 Oswald, sans-serif; color:#111; transform:rotate(8deg); box-shadow:0 14px 20px rgba(0,0,0,.6); }} .a3tag b {{ color:var(--red); }}
.a3sale {{ position:absolute; left:1150px; top:470px; width:560px; padding:24px 30px; background:#fff; border:12px solid #c62828; text-align:center; box-shadow:0 26px 40px rgba(0,0,0,.7);
  transform:rotate(-3deg); }}
.a3sale b {{ display:block; font:700 96px/1 Oswald, sans-serif; color:#c62828; }} .a3sale span {{ display:block; font:700 46px/1.1 Oswald, sans-serif; color:#111; }}
.a3sale small {{ display:block; margin-top:8px; font:700 22px 'JetBrains Mono', monospace; color:#555; }}
.a3crest {{ position:absolute; left:130px; top:90px; width:560px; padding:24px 30px; background:#14213d; border:6px solid #d9a521; text-align:center; box-shadow:0 24px 40px rgba(0,0,0,.65); }}
.a3crown {{ width:130px; height:98px; display:block; margin:0 auto 8px; }}
.a3crest b {{ display:block; font:700 60px/1.05 Oswald, sans-serif; color:#f4e3b0; letter-spacing:.03em; }} .a3crest span {{ font:700 24px 'JetBrains Mono', monospace; color:#d9a521; letter-spacing:.1em; }}
#a3-bung {{ left:80px; top:520px; width:900px; filter:drop-shadow(0 20px 20px rgba(0,0,0,.55)); }}
#a3-lc small {{ display:block; font:700 18px 'JetBrains Mono', monospace; color:#555; letter-spacing:.06em; }}
.a3cred {{ position:absolute; left:120px; top:430px; padding:6px 14px; background:rgba(10,12,16,.82); font:700 22px 'JetBrains Mono', monospace; color:#e9e3d6; letter-spacing:.03em; }}
.a3sign {{ position:absolute; left:1360px; top:520px; width:420px; }}
.a3sign .bd {{ position:relative; z-index:2; padding:20px 22px; background:#1f4d2b; border:8px solid #e9e3d6; border-radius:8px; text-align:center; font:700 50px/1.05 Oswald, sans-serif; color:#fff;
  box-shadow:0 18px 26px rgba(0,0,0,.6); }}
.a3sign .bd small {{ display:block; margin-top:10px; font:700 24px/1.15 Oswald, sans-serif; color:#ffe14d; }}
.a3sign i {{ position:absolute; left:190px; top:200px; width:40px; height:300px; background:#5a3c1e; z-index:1; }}
.a3ufo {{ position:absolute; left:1100px; top:170px; width:420px; }} .a3ufo img {{ width:100%; display:block; filter:brightness(.9) contrast(1.15) drop-shadow(0 30px 24px rgba(0,0,0,.7)); }}
.a3dust {{ position:absolute; left:780px; top:850px; width:700px; height:140px; border-radius:50%; background:radial-gradient(ellipse, rgba(120,100,72,.9), rgba(110,92,66,.45) 45%, rgba(100,85,60,0) 70%); z-index:4; }}
.a3smk {{ position:absolute; width:260px; height:260px; margin:-130px; border-radius:50%; background:radial-gradient(circle, rgba(92,80,64,.9), rgba(105,92,74,.5) 45%, rgba(105,92,74,0) 70%); z-index:3; }}
.a3pet {{ position:absolute; left:40px; top:690px; width:1040px; height:230px; background:url(assets/props/a3_petbed.jpg) center 60%/cover;
  -webkit-mask-image:radial-gradient(ellipse 50% 46% at 50% 55%, #000 45%, transparent 100%); mask-image:radial-gradient(ellipse 50% 46% at 50% 55%, #000 45%, transparent 100%); filter:saturate(.85) brightness(.8); }}
.a3pt {{ position:absolute; height:16px; border-radius:45% 55% 40% 60%; z-index:5; }}
'''

JS = open(__file__.replace(os.path.basename(__file__), 'a23_fit.js'), encoding='utf8').read() + '''
const popR = (id, t0, rot = 0, from = {}) => tl.fromTo(id, { autoAlpha: 0, scale: 1.6, rotation: rot - 8, ...from }, { autoAlpha: 1, scale: 1, rotation: rot, x: 0, y: 0, duration: 7 * F, ease: 'back.out(2)', immediateRender: false }, t0);
shot('#a3-void', '#a3-p-void', t.s, t.l21 - .02); on('#a3-ui', t.s); off('#a3-ui', t.peak - .06); shot('#a3-chart', '#a3-p-wedding', t.l21 - .02, t.sil); shot('#a3-elev', '#a3-p-elev', t.sil, t.l23 - .02);
shot('#a3-pine', '#a3-p-pine', t.l23 - .02, t.took - .06); shot('#a3-bax', '#a3-p-baxset', t.took - .06, t.l24 - .02); shot('#a3-wind', '#a3-p-wind', t.l24 - .02, t.end);
const FR = [[t.s, 1.0, 1.04], [t.hours - .1, 1.2, 1.26, '45% 55%', -1.5], [t.every - .05, 1.0, 1.05], [t.placed - .05, 1.3, 1.38, '45% 52%', 1.5],
  [t.no - .05, 1.15, 1.2, '62% 30%'], [t.n26 - .05, 1.0, 1.05], [t.downey - .05, 1.3, 1.36, '48% 50%', -1.5], [t.n275 - .05, 1.15, 1.2, '45% 25%'],
  [t.views - .05, 1.25, 1.3, '45% 60%', 2], [t.peak - .05, 1.0, 1.06],
  [t.l21 - .02, 1.0, 1.05], [t.wedding - .05, 1.15, 1.2, '40% 35%', -1.5], [t.cape - .1, 1.32, 1.38, '62% 35%', 1.5], [t.captain - .1, 1.0, 1.05],
  [t.evans + .3, 1.35, 1.42, '86% 50%', -2], [t.downie - .05, 1.3, 1.38, '14% 82%', 1.5], [t.every21 - .05, 1.15, 1.2, '55% 35%'], [t.ready - .1, 1.3, 1.36, '62% 55%', -1.5],
  [t.sil, 1.0, 1.03], [t.built - .03, 1.14, 1.17, '50% 45%'],
  [t.l23 - .02, 1.0, 1.32, '55% 45%'], [t.pinewood + .5, 1.12, 1.17, '30% 60%', -1.5], [t.budget - .1, 1.0, 1.05],
  [t.took - .06, 1.0, 1.05], [t.baxter - .05, 1.2, 1.26, '50% 30%', -1.5], [t.reused - .05, 1.0, 1.05], [t.updates - .05, 1.3, 1.36, '12% 55%', 1.5],
  [t.meaning - .05, 1.25, 1.3, '88% 55%', -1.5], [t.marvel23 - .05, 1.0, 1.05], [t.secondhand - .05, 1.28, 1.34, '72% 62%', 2],
  [t.l24 - .02, 1.0, 1.05], [t.windsor - .05, 1.25, 1.3, '22% 25%', -1.5], [t.built24 - .05, 1.0, 1.04], [t.y1960 - .05, 1.28, 1.34, '30% 58%', 1.5],
  [t.luke - .05, 1.3, 1.36, '22% 45%', -1], [t.planning - .05, 1.12, 1.16, '35% 50%'], [t.exc - .05, 1.0, 1.06], [t.kings - .05, 1.3, 1.36, '82% 62%', 2],
  [t.because - .05, 1.0, 1.05], [t.playstation - .05, 1.18, 1.24, '50% 50%', -2]];

// 1. 5 h 27 min of empty furniture
flash(t.s + .02, .9); shake(t.s + .05, 20);
hidden('#a3-ch1', '#a3-sh', '#a3-gch', '#a3-dtag', '#a3-12', '#a3-exp', '#a3-tick', '#a3-dl', '#a3-void .a3rc', '#a3-hr', '#a3-clk');
tl.fromTo('#a3-chl', { y: 0 }, { y: -1500, duration: t.l21 - t.s, ease: 'none', immediateRender: false }, t.s);
const vw = { v: 1204 }; tl.to(vw, { v: 9800000, duration: t.n275 - t.s, ease: 'power2.in', onUpdate: () => { document.querySelector('#a3-vw').textContent = 'VIEWERS: ' + Math.round(vw.v).toLocaleString('en-US'); } }, t.s);
tl.to('#a3-ch0', { rotation: 2, duration: .12, yoyo: true, repeat: 3, transformOrigin: '50% 100%' }, t.s + 2.05);
pop('#a3-clk', t.hours - .2, { x: -200 }); on('#a3-hr', t.hours - .1);
tl.to('#a3-hand', { rotation: 360 * 5.45, duration: t.minutes - t.hours + .4, ease: 'power1.inOut' }, t.hours - .1);
tl.to('#a3-mhand', { rotation: 360 * 66, duration: t.minutes - t.hours + .4, ease: 'power1.inOut' }, t.hours - .1);
['HOUR 1', 'HOUR 2', 'HOUR 3', 'HOUR 4', 'HOUR 5'].forEach((h, i) => tl.set('#a3-hr', { textContent: h }, t.hours - .1 + i * (t.minutes - t.hours) / 5));
tl.set('#a3-hr', { textContent: '5:27:00' }, t.minutes + .3); cap('#a3-c1', t.hours - .3, t.every + .5);
popR('#a3-12', t.every + .4, -3); off('#a3-12', t.no - .1);
on('#a3-sh', t.stagehand - .2); hidden('#a3-sh .tape'); on('#a3-sh .tape', t.stagehand + .75); off('#a3-sh .tape', t.placed + .45); on('#a3-ch1', t.stagehand - .2);
tl.fromTo('#a3-sh', { x: -1000 }, { x: 0, duration: t.placed - t.stagehand + .2, ease: 'none', immediateRender: false }, t.stagehand - .2);
tl.fromTo('#a3-ch1', { x: -1000, y: -60, rotation: -10 }, { x: 0, y: -60, rotation: -10, duration: t.placed - t.stagehand + .2, ease: 'none', immediateRender: false }, t.stagehand - .2);
tl.to('#a3-ch1', { y: 0, rotation: 0, duration: .16, ease: 'bounce.out' }, t.placed);
bob('#a3-sh', t.stagehand - .2, t.thats - .1, 5, .2);
tl.to('#a3-sh', { x: -1100, duration: t.thats - t.placed, ease: 'power1.in' }, t.placed + .25); off('#a3-sh', t.thats);
cap('#a3-c2', t.thats - .05, t.no - .1); popR('#a3-exp', t.no - .05, 0, { y: -200 }); off('#a3-exp', t.n26 - .1);
tl.fromTo('#a3-void .a3rc', { autoAlpha: 0, y: -400 }, { autoAlpha: 1, y: 0, duration: .14, ease: 'power3.in', stagger: .035, immediateRender: false }, t.n26 - .1);
tl.fromTo('#a3-gch', { autoAlpha: 0, y: -700 }, { autoAlpha: 1, y: 0, duration: .2, ease: 'bounce.out', immediateRender: false }, t.downey - .1); popR('#a3-dtag', t.downey + .25, -4);
shake(t.downey + .1, 10); cap('#a3-c3', t.n27 - .05, t.n275 - .1); off('#a3-clk', t.n275 - .1); off('#a3-hr', t.n275 - .1);
on('#a3-tick', t.n275 - .1); const vv = { v: 0 };
tl.to(vv, { v: 275000000, duration: t.views - t.n275 + .3, ease: 'power3.out', onUpdate: () => { document.querySelector('#a3-num').textContent = Math.round(vv.v).toLocaleString('en-US'); } }, t.n275 - .1);
tl.fromTo('#a3-dl', { autoAlpha: 0, y: 600, rotation: 12 }, { autoAlpha: 1, y: 0, rotation: 1.5, duration: .22, ease: 'power3.out', immediateRender: false }, t.views - .1);
highlight('#a3-hl', t.views + .1, .6); shake(t.views + .25, 10);
off('#a3-dtag', t.peak - .06); impact('#a3-capI', t.peak, t.l21 - .05); shake(t.peak + .05, 20); flash(t.peak, .45);
// 2. the wedding seating chart: 27 leads, red string, Evans at the window, Downey sketching his villain
whip(t.l21 - .02, 1); hidden('#a3-chart .a3seat', '#a3-chk', '#a3-evans', '#a3-shh', '#a3-nev', '#a3-rdj', '#a3-pad', '#a3-ck0', '#a3-ck1', '#a3-ck2', '#a3-ck3', '#a3-ck4');
tl.fromTo('#a3-board', { y: -1000, rotation: -8 }, { y: 0, rotation: -1, duration: .25, ease: 'power3.in', immediateRender: false }, t.l21); shake(t.l21 + .27, 12);
tl.fromTo('#a3-chart .a3seat', { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: 3 * F, ease: 'power3.in', stagger: 2 * F, immediateRender: false }, t.call - .3);
cap('#a3-c4', t.call - .05, t.wedding - .1);
tl.to('#a3-chart .a3str', { strokeDashoffset: 0, duration: .5, ease: 'power1.inOut', stagger: .3 }, t.wedding);
for (let i = 0; i < 6; i++) tl.to('#a3-se' + [0, 6, 12, 17, 22, 25][i], { y: -26, rotation: i % 2 ? 8 : -8, duration: .1, yoyo: true, repeat: 3 }, t.top - .1 + i * .08);
cap('#a3-c5', t.top - .05, t.captain + .4); tl.to('#a3-chart .a3tl', { autoAlpha: 0, duration: .12 }, t.top - .15); tl.to('#a3-chart .a3tl', { autoAlpha: 1, duration: .2 }, t.captain + .45);
on('#a3-evans', t.captain); tl.fromTo('#a3-evans', { y: 460 }, { y: 40, duration: .5, ease: 'power2.out', immediateRender: false }, t.captain);
tl.to('#a3-evans', { x: -90, y: 10, rotation: -14, duration: .5, ease: 'power1.inOut' }, t.teasers - .3); popR('#a3-shh', t.evans + .2, 5);
pop('#a3-nev', t.evans, { y: 40, scale: 1.15 }); off('#a3-nev', t.downie - .1); turn('#a3-evans', t.evans + .6, -1);
slideIn('#a3-rdj', t.downie - .15, -500); on('#a3-rdj', t.downie - .15); popR('#a3-pad', t.downie, -4, { y: 300 });
tl.to('#a3-pad .a3doom path', { strokeDashoffset: 0, duration: .45, ease: 'none', stagger: .32 }, t.downie + .2); bob('#a3-rdj', t.downie + .1, t.sil - .1, 4, .3);
popR('#a3-chk', t.every21 - .1, 3, { y: -300 }); tl.to('#a3-chart .a3tl', { autoAlpha: 0, duration: .15 }, t.every21 - .1);
[[0, t.every21 + .2], [1, t.stitched - .3], [2, t.ready - .25], [3, t.ready], [4, t.ready + .25]].forEach(([i, a]) => tl.fromTo('#a3-ck' + i, { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: .1, immediateRender: false }, a));
tl.to('#a3-ck4', { scale: 1.08, duration: .15, yoyo: true, repeat: 3, transformOrigin: '0% 50%' }, t.ready + .45);
// 3. DEAD SILENCE: all 27 in an elevator-sized white box, blinking awkwardly
for (let i = 0; i < 27; i++) { const a = t.sil + .2 + rnd() * 2.2; tl.to('#a3-el' + i, { scaleY: .9, duration: F, yoyo: true, repeat: 1 }, a); }
for (let i = 0; i < 8; i++) { const k = Math.floor(rnd() * 27); tl.to('#a3-el' + k, { rotation: (rnd() - .5) * 10, duration: .2 }, t.sil + .3 + i * .3); }
cap('#a3-c6', t.l22 + .02, t.l23 - .05);
// 4. Pinewood: a fast drone push
whip(t.l23 - .02, 1); hidden('#a3-loc', '#a3-idea', '#a3-pine .a3vf'); on('#a3-pine .a3vf', t.l23 + .2); pop('#a3-loc', t.pinewood, { y: 40, scale: 1.15 }); off('#a3-loc', t.budget - .15);
cap('#a3-c7', t.budget - .05, t.took - .1); popR('#a3-idea', t.pinewood + 1.0, 5, { x: 300 });
// 5. the Baxter Building set gets a duct-taped SECONDHAND SET banner while painters repaint
whip(t.took - .06, -1); hidden('#a3-ban', '#a3-bxn', '#a3-tag', '#a3-sale', '#a3-pa0', '#a3-pa1');
pop('#a3-bxn', t.baxter - .05, { y: 60 }); off('#a3-bxn', t.updates - .1);
tl.fromTo('#a3-ban', { autoAlpha: 0, y: -400, rotation: -10 }, { autoAlpha: 1, y: 0, rotation: -2, duration: .16, ease: 'power4.in', immediateRender: false }, t.reused - .1);
shake(t.reused + .06, 14);
tl.fromTo('#a3-ban .dt', { autoAlpha: 0, scaleX: 0 }, { autoAlpha: 1, scaleX: 1, duration: .08, stagger: .14, immediateRender: false }, t.reused + .1);
popR('#a3-tag', t.reused + .8, 8);
slideIn('#a3-pa0', t.updates - .25, -500, 200); on('#a3-pa0', t.updates - .25); slideIn('#a3-pa1', t.meaning - .3, 500, 200); on('#a3-pa1', t.meaning - .3);
tl.fromTo('#a3-pt0', { scaleY: 0 }, { scaleY: 1, duration: t.l24 - t.updates - .4, ease: 'none', immediateRender: false }, t.updates);
tl.fromTo('#a3-pt1', { scaleY: 0 }, { scaleY: 1, duration: t.l24 - t.meaning - .4, ease: 'none', immediateRender: false }, t.meaning);
tl.set('#a3-pt0, #a3-pt1', { scaleY: 0 }, 0);
for (let i = 0; i < 12; i++) { tl.to('#a3-pa0', { y: i % 2 ? 30 : -30, duration: .25, ease: 'sine.inOut' }, t.updates + i * .25); tl.to('#a3-pa1', { y: i % 2 ? -26 : 26, duration: .25, ease: 'sine.inOut' }, t.meaning + i * .25); }
off('#a3-tag', t.secondhand - .1); tl.fromTo('#a3-sale', { autoAlpha: 0, y: 500, rotation: 10 }, { autoAlpha: 1, y: 0, rotation: -3, duration: .2, ease: 'back.out(1.6)', immediateRender: false }, t.secondhand - .1);
cap('#a3-c8', t.secondhand + .1, t.l24 - .05);
// 6. Windsor Great Park: tea-time calm, the Luke Cage House, then a spaceship crash-lands on the petunias
flash(t.l24 - .02, .4); hidden('#a3-crest', '#a3-bung', '#a3-lc', '#a3-cred', '#a3-sign', '#a3-exc', '#a3-ufo', '#a3-wind .a3smk', '#a3-wind .a3pt');
popR('#a3-sign', t.british - .1, 0, { y: 300 }); popR('#a3-crest', t.windsor - .1, 0, { x: -60, scale: 1.15 }); off('#a3-crest', t.built24 - .05);
tl.fromTo('#a3-ufo', { autoAlpha: 0, x: 500, y: -300, scale: .6 }, { autoAlpha: 1, x: 0, y: 0, scale: .6, duration: .4, ease: 'power2.out', immediateRender: false }, t.spaceship - .2);
for (let i = 0; i * .5 + .5 < t.exc - t.spaceship - .65; i++) tl.to('#a3-ufo', { y: i % 2 ? 0 : -24, rotation: i % 2 ? -3 : 3, duration: .5, ease: 'sine.inOut' }, t.spaceship + .2 + i * .5);
tl.fromTo('#a3-bung', { autoAlpha: 0, y: 300 }, { autoAlpha: 1, y: 0, duration: .22, ease: 'back.out(1.5)', immediateRender: false }, t.y1960 - .1);
popR('#a3-lc', t.luke - .05, -3); popR('#a3-cred', t.luke + .3, 0, { y: -60 }); off('#a3-cred', t.exc + 1.2);
const land = t.exc + .05;
tl.to('#a3-ufo', { x: -180, y: 300, scale: 1.0, rotation: -4, duration: .35, ease: 'power3.in' }, land - .35);
hidden('#a3-dust'); tl.fromTo('#a3-dust', { autoAlpha: .95, scaleX: .2, scaleY: .4 }, { scaleX: 1.35, scaleY: 1.1, duration: .5, ease: 'power3.out', immediateRender: false }, land);
tl.to('#a3-dust', { autoAlpha: 0, duration: 2.2, ease: 'power1.in' }, land + .5); flash(land, .55); shake(land, 30); jitter('#a3-ufo img', land + .02, 12, 10, 8);
for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) { const a = land + i * .12 + k * 2.2;
  tl.fromTo('#a3-smk' + i, { autoAlpha: 0, scale: .3, y: 0 }, { autoAlpha: .95, scale: 1, y: -60, duration: .3, ease: 'power1.out', immediateRender: false }, a);
  tl.to('#a3-smk' + i, { autoAlpha: 0, scale: 2.8, y: -300 - i * 20, duration: 1.8, ease: 'power1.out' }, a + .3); }
for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (rnd() - .5) * 2.4, v = 260 + rnd() * 300;
  on('#a3-pt' + i, land + .02); tl.fromTo('#a3-pt' + i, { x: 0, y: 0 }, { x: Math.cos(a) * v, y: Math.sin(a) * v + 380, rotation: rnd() * 720, duration: 1.1, ease: 'power1.out', immediateRender: false }, land + .02); }
popR('#a3-exc', t.kings - .1); shake(t.kings, 8);
cap('#a3-c9', t.cameras - .05, t.playstation - .15); cap('#a3-c10', t.playstation - .1, t.end);
__fitFrames(FR, t.end, '.sc[id^="a3-"]');
'''

def hud(t):
    return [dict(t=t['wedding'], av=2, bpm=195, st='STATUS: PANICKING', label='27 LEADS')]

def cues(t):
    c = [('sub', t['s'] + .02, 1.0), ('impact', t['s'] + .02, .6), ('a3creak', t['s'] + 2.05, .8), ('a3keys', t['s'] + 2.3, .25),
         ('whoosh', t['hours'] - .2, .5), ('riffle', t['hours'], .35), ('marker', t['every'], .35), ('a3creak', t['placed'] + .02, .7), ('slap', t['placed'] + .05, .45),
         ('beep:440:0.2', t['no'] - .03, .3), ('beep:330:0.35', t['no'] + .2, .3)]
    c += [('slap', t['n26'] - .1 + i * .035 * 3, .2, (i % 5 - 2) * .2) for i in range(8)]
    c += [('metal', t['downey'] + .05, .45), ('flash', t['downey'], .4), ('riser', t['n275'] - 1.0, .5), ('a3cheer', t['views'], .45), ('tear', t['views'] - .1, .4),
          ('sub', t['peak'], .9), ('impact', t['peak'], .55), ('whoosh', t['l21'] - .2, .55), ('slap', t['l21'] + .25, .6), ('a3scrib', t['wedding'], .5),
          ('a3scrib', t['wedding'] + 2.4, .4), ('whoosh2', t['captain'], .4), ('a3creak', t['captain'] + .05, .5), ('a3scrib', t['downie'] + .2, .6),
          ('slap', t['every21'] - .1, .5), ('marker', t['every21'] + .3, .4), ('marker', t['stitched'] - .05, .45), ('marker', t['ready'] - .05, .45)]
    c += [('slap', t['top'] - .1 + i * .08, .25, (i - 3) * .2) for i in range(6)]
    c += [('a3ding', t['sil'] + .47, .85), ('a3cough', t['le22'] + .02, .45)]
    c += [('riser', t['l23'] - .1, .4), ('whoosh', t['l23'] - .2, .55), ('marker', t['budget'] + .2, .35), ('whoosh', t['took'] - .2, .55),
          ('slap', t['reused'] + .05, .6)]
    c += [('a3tape', t['reused'] + .1 + i * .14, .55, (i % 2 - .5) * .6) for i in range(4)]
    c += [('a3roller', t['updates'], .55, -.4), ('a3roller', t['meaning'], .5, .4), ('a3roller', t['meaning'] + 2.4, .4, -.3), ('slap', t['secondhand'] - .05, .55),
          ('whoosh2', t['l24'] - .1, .35), ('slap', t['british'], .4), ('slap', t['windsor'] - .05, .45), ('whoosh2', t['spaceship'] - .2, .45),
          ('page', t['y1960'] - .1, .4), ('tear', t['luke'] - .05, .4)]
    c += [('a3thud', t['exc'] + .05, .95), ('sub', t['exc'] + .05, 1.0), ('impact', t['exc'] + .05, .7), ('metal', t['exc'] + .08, .55), ('glass', t['exc'] + .1, .3),
          ('slap', t['kings'] - .1, .45), ('whoosh', t['cameras'] - .1, .4), ('impact', t['playstation'] - .1, .4)]
    return c

def music(t, M):
    s = t['s']
    # BRAAAM-style low brass cluster, cut by 1.2 s of silence
    for inst, p in (('horn', 'A2'), ('horn', 'D3'), ('horn', 'F3'), ('trombone', 'D2'), ('trombone', 'A2'), ('tuba', 'D2'), ('contrabass', 'D2')):
        M.ev(s + .02, inst, p, 1.0, .95, 0, .9)
    M.hit(s + .02, 1.0); M.ev(s + .02, 'gran_cassa', 'hit', 1.5, .9, 0, .8)
    # the bored livestream: the sneaky walking bass, stabs on the chair beats, a crash on PEAK CINEMA
    M.spy(s + 2.4, t['peak'] - .05, .5)
    for k in ('placed', 'n26', 'downey', 'n275'): M.stab(t[k], .55)
    M.hit(t['peak'], 1.0); M.ev(t['peak'], 'drum_kit', 'crash_right', 2.0, .85, .3, .7)
    for p in ('D3', 'A3', 'D4', 'F#4'): M.ev(t['peak'], 'horn', p, 1.2, .7, 0, .6)
    # the seating chart: the groove with chaotic brass stabs
    M.groove(t['l21'], t['sil'] - .03, .8)
    for k in ('call', 'wedding', 'cape', 'top', 'captain', 'downie', 'every21', 'stitched', 'ready'): M.stab(t[k], .62)
    # (dead silence over the elevator) then a British heist groove: bass, kit, muted guitar chops, muted trumpet riff
    M.groove(t['l23'], t['l24'] - .05, .8, bass=('E2', 'E2', 'G2', 'E2', 'A2', 'G2', 'F#2', 'B1'))
    x, i = t['l23'], 0
    while x < t['l24'] - .1:
        M.ev(x + 60 / 144 / 2, 'electric_guitar', ['E3', 'G3', 'B3'][i % 3], .07, .5, -.3, .45); x += 60 / 144; i += 1
    for k, p in enumerate(['E4', 'G4', 'A4', 'B4', 'A4', 'G4', 'E4', 'D4']):
        M.ev(t['pinewood'] + k * .21, 'trumpet_mute', p, .18, .5, .2, .5); M.ev(t['reused'] + k * .21, 'trumpet_mute', p, .18, .5, .2, .5)
    for k in ('l23', 'baxter', 'reused', 'secondhand'): M.stab(t[k], .6)
    # tea-time harp in the royal park... violently crushed by the landing
    x, i = t['l24'], 0; arp = ['G3', 'B3', 'D4', 'G4', 'B4', 'D5', 'B4', 'G4', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'E5', 'C5', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'F#5', 'D5']
    while x < t['exc'] - .05:
        M.ev(x, 'harp', arp[i % 24], min(1.0, t['exc'] - x - .02), .45, (i % 3 - 1) * .3, .65); x += .21; i += 1
    M.ev(t['l24'], 'cellos', 'G2', t['exc'] - t['l24'] - .05, .2, 0, .35)
    M.hit(t['exc'] + .05, 1.0); M.ev(t['exc'] + .05, 'drum_kit', 'crash_left', 2.5, .95, -.3, .8); M.ev(t['exc'] + .05, 'gran_cassa', 'hit', 2.0, 1.0, 0, .9)
    for p in ('D2', 'A2'): M.ev(t['exc'] + .05, 'trombone', p, 1.6, .85, 0, .7)
    M.groove(t['cameras'] - .2, t['end'] - .05, .78); M.stab(t['playstation'] - .1, .8)

def silences(t):
    return [(t['s'] + .85, 1.2),                                   # the BRAAAM is cut to dead silence, then the chair creaks
            (t['sil'], .45), (t['sil'], t['l23'] - .08 - t['sil'], 'music')]   # the elevator: nothing, then one ding and a cough
