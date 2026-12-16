# Act 7 (lines 42-45): the marketing machine (rocket numbers), DUNESDAY (the IMAX lockout and Infinity Vision), the
# Intuit Dome premiere and 150 minutes, the 8-beat taiko rewind, then the blackout: Doom's eye, "150 MINUTES.", $19 popcorn.
import numpy as np
ID = 'a7'
PLATE_SPECS = [('a7_arena.jpg', 'a7_arena.jpg', .5, 2), ('a7_dunes.jpg', 'a7_dunes.jpg', .62, 2), ('a7_dome.jpg', 'a7_dome.jpg', .5, 2.5),
               ('a7_park.jpg', 'a7_park.jpg', .5, 2.5), ('hallh1.jpg', 'a7_hq.jpg', .32, 4), ('green1.jpg', 'a7_green1.jpg', .5, 3),
               ('hallh2.jpg', 'a7_hall.jpg', .4, 3), ('howard2.png', 'a7_casino.jpg', .42, 5), ('a6_pine.jpg', 'a7_pine.jpg', .4, 3),
               ('a6_bay.jpg', 'a7_bay.jpg', .36, 3)]
SOUNDS = {'taiko': {'file': 'a7_taiko.mp3', 'dur': .9, 'band': False}, 'choir': {'file': 'a7_choir.mp3', 'dur': 4.0},
          'throat': {'file': 'a7_throat.mp3', 'start': 1.0, 'dur': 3.5}, 'cheer': {'file': 'a7_cheer.mp3', 'dur': 4.0}, 'rocket': {'file': 'a7_rocket.mp3'}}

def times(W, L, LE, END):
    def W43(word, old):   # shortcut: words.json had only 2 aligned words for the re-voiced line 43; map the old timing onto the new line until it is re-aligned
        try: return W(43, *(word if isinstance(word, tuple) else (word,)))
        except SystemExit: return round(L(43) + (old - 533.67) * (LE(43) - L(43)) / (552.77 - 533.67), 3)
    return dict(
        start=L(42) - .02, look=W(42, 'look'), premium=W(42, 'premium'), july=W(42, 'july'), five=W(42, 'five'), teasers=W(42, 'teasers'),
        billion=W(42, 'billion'), final=W(42, 'final'), n563=W(42, '563'), hours=W(42, 'hours'), shattering=W(42, 'shattering'), record=W(42, 'record'),
        l43=L(43), december=W43('december', 535.81), head=W43('head', 537.15), dune=W43('dune', 537.89), locked=W43('locked', 539.17),
        imax=W43(('imax', 'eyemax', 'eye'), 541.19), forced=W43('forced', 543.31), infinity=W43('infinity', 545.15), after=W43('after', 547.19),
        intuit=W43('intuit', 549.11), squeezed=W43('squeezed', 550.87), two=W43(('2', 'two'), 551.57), half=W43('half', 552.07),
        l44=L(44), firing=W(44, 'firing'), built=W(44, 'built'), private=W(44, 'private'), parked=W(44, 'parked'), threw=W(44, 'threw'), rolled=W(44, 'rolled'), spaceship=W(44, 'spaceship'), n27=W(44, '27'), n10=W(44, '10'),
        nearly=W(44, 'nearly'), n17=W(44, '17'), furnace=W(44, 'furnace'), finished=W(44, 'finished'),
        black=L(45) - .02, d19=W(45, '19'), popcorn=W(45, 'popcorn'), tweet=W(45, 'tweet'), meh=W(45, 'meh'),
        end=LE(45) + .6)

def torn(n=24, jag=10, seed=1):
    g = np.random.default_rng(seed); top = [(i / n * 100, g.uniform(0, jag / 6)) for i in range(n + 1)]; bot = [(100 - i / n * 100, 100 - g.uniform(0, jag / 6)) for i in range(n + 1)]
    return 'polygon(' + ','.join(f'{x:.1f}% {y:.1f}%' for x, y in top + bot) + ')'
r = np.random.default_rng(707)
FLASHES = ''.join(f'<i class="a7fl" id="a7-fl{i}" style="left:{r.uniform(80, 1800):.0f}px;top:{r.uniform(200, 760):.0f}px"></i>' for i in range(10))
STEAM = ''.join(f'<i class="a7steam" id="a7-st{i}" style="left:{300 + i * 90}px"></i>' for i in range(3))
MKCARDS = (
  '<div class="a7mk" id="a7-mk0" style="left:230px;top:170px;width:560px;transform:rotate(-3deg)"><small>BILLBOARD &middot; TIMES SQUARE</small><div class="bb"><img src="assets/props/a7_doomface.jpg" alt=""><b>12.18.26</b></div></div>'
  '<div class="a7mk" id="a7-mk1" style="left:1130px;top:180px;width:520px;transform:rotate(3deg)"><small>COUNTDOWN CLOCK</small><b class="big">150+ DAYS</b><em>TO DOOMSDAY</em></div>'
  '<div class="a7mk" id="a7-mk2" style="left:250px;top:470px;width:470px;transform:rotate(2deg)"><small>COMMENTS</small><b class="big">&ldquo;FIRST&rdquo; &times; 1,000,000</b></div>'
  '<div class="a7mk" id="a7-mk3" style="left:1180px;top:460px;width:480px;transform:rotate(-2deg)"><small>LIKES &middot; SHARES &middot; THEORIES</small><b class="big">YES. ALL OF THEM.</b></div>')
ROCKET = lambda i, lab, num, sub: (f'<div class="a7rk" id="a7-rk{i}"><div class="pill"><small>{lab}</small><b>{num}</b><em>{sub}</em></div>'
                                   f'<div class="flame" id="a7-fm{i}"></div></div>')
SWIRL = ''.join(f'<i class="a7sw" id="a7-sw{i}" style="left:{x}px;top:{y}px;--d:{d}px"></i>' for i, (x, y, d) in enumerate([(-120, 700, 700), (300, 820, 560), (520, 560, 480), (-60, 380, 420)]))
CAST27 = ['rdj', 'hemsworth', 'kirby', 'mackie', 'stan', 'wright', 'rudd', 'wrussell', 'huerta', 'mossbachrach', 'liu', 'pugh', 'grammer', 'pullman', 'ramirez',
          'quinn', 'harbour', 'duke', 'johnkamen', 'hiddleston', 'stewart', 'mckellen', 'cumming', 'romijn', 'marsden', 'tatum', 'pascal']
PILE27 = ''.join(f'<img class="a7pl" src="assets/stickers/{k}.png" style="left:{170 + (i % 9) * 175 + r.uniform(-15, 15):.0f}px;top:{230 + (i // 9) * 220 + r.uniform(-12, 12):.0f}px;--r:{r.uniform(-9, 9):.1f}deg" alt="">'
                 for i, k in enumerate(r.permutation(CAST27)))
PINS = ''.join(f'<i class="a7pin" style="left:{x}%;top:{y}%"></i>' for x, y in [(30, 30), (44, 22), (62, 28), (70, 46), (38, 52), (54, 60), (24, 62), (66, 70), (48, 40), (78, 34)])
IMAX = ''.join(f'<div class="a7imax" id="a7-ix{i}" style="left:{x}px;top:{y}px;transform:rotate({rot}deg)">IMAX</div>' for i, (x, y, rot) in enumerate([(420, 640, -12), (560, 690, 8), (470, 760, -4), (330, 730, 14), (610, 600, -18)]))
LOCK = ('<svg viewBox="0 0 200 220" id="a7-lock"><path d="M50 100 V60 a50 50 0 0 1 100 0 V100" fill="none" stroke="#c9ccd1" stroke-width="22"/>'
        '<rect x="20" y="96" width="160" height="120" rx="14" fill="#e5322d"/><circle cx="100" cy="150" r="16" fill="#1a0505"/></svg>')
IVS = ''.join(f'<div class="a7iv" id="a7-iv{i}" style="left:{x}px;top:{y}px;width:{w}px;height:{w * 9 // 16}px"><span>INFINITY VISION</span></div>' for i, (x, y, w) in enumerate([(1060, 400, 240), (1540, 230, 260), (1060, 570, 240), (1540, 580, 260)]))
CAN = ('<svg viewBox="0 0 300 380" id="a7-can"><path d="M30 80 H270 L240 370 H60 Z" fill="#7d8691"/>' + ''.join(f'<path d="M{80 + k * 40} 110 L{90 + k * 35} 350" stroke="#5c646e" stroke-width="10"/>' for k in range(4))
       + '<rect id="a7-lid" x="10" y="40" width="280" height="36" rx="10" fill="#9aa3ad"/></svg>')
CARDS = ''.join(f'<div class="a7card" style="transform:rotate({rot}deg)">{w}</div>' for w, rot in [('KANG PLAN', -6), ('TRAILER VILLAGE', 5), ('27 STARS', -3), ('SPACESHIP', 7), ('10 VFX ARMIES', -5), ('RESHOOTS', 4), ('1 DUCK', -8)])
POP = ('<svg viewBox="0 0 300 360" id="a7-pop"><path d="M40 120 L260 120 L230 350 L70 350 Z" fill="#f4f1ea"/>' + ''.join(f'<path d="M{60 + k * 44} 120 L{80 + k * 36} 350" stroke="#e5322d" stroke-width="22"/>' for k in range(5))
       + ''.join(f'<circle cx="{60 + (k * 37) % 190}" cy="{70 + (k * 23) % 60}" r="{26 + k % 3 * 5}" fill="#ffefb8"/>' for k in range(9)) + '</svg>')

PLATES = ''.join(f'<img class="plate" id="a7-p-{n}" src="assets/plates/a7_{n}.jpg" alt="">' for n in ('arena', 'dunes', 'dome', 'park', 'hq', 'green1', 'hall', 'casino', 'pine', 'bay'))

SCENES = f'''
<div class="sc" id="a7-mkt">
 <div id="a7-lap"><div class="scr"><div class="fn">DOOMSDAY_MASTER_LOCK.mov</div><div class="ok">100% &middot; EXPORTED</div></div><div class="base"></div>{STEAM}</div>
 <div class="tape" id="a7-warm" style="left:1180px;top:300px;transform:rotate(6deg);background:#ffd8a8">STILL WARM</div>
 <div id="a7-mach">{MKCARDS}<div class="lab">THE MARKETING MACHINE</div></div>
 <div id="a7-tix"><div class="l"><small>PREMIUM BIG-SCREEN TICKETS</small><b>ON SALE: JULY</b><span>AVENGERS: DOOMSDAY &middot; DEC 18</span></div><div class="r">ADMIT<br>ONE</div></div>
 <div id="a7-ivb">INFINITY<br>VISION</div>
 <div class="stamp" id="a7-5mo" style="left:720px;top:712px;transform:rotate(-4deg);font-size:62px">5 MONTHS BEFORE RELEASE</div>
 {ROCKET(1, 'TEASERS', '1,000,000,000+', 'VIEWS')}{ROCKET(2, 'FINAL TRAILER', '563,000,000', 'VIEWS IN 24 HOURS')}
 <div class="art" id="a7-thr"><div class="mast"><b>THE HOLLYWOOD REPORTER</b><span>2026</span></div><div class="hd">&lsquo;Avengers: Doomsday&rsquo; teasers hit 1 billion views</div></div>
 <div class="art" id="a7-var"><div class="mast"><b>VARIETY</b><span>2026</span></div><div class="hd">&lsquo;Avengers: Doomsday&rsquo; trailer: 563M views in 24 hours, a Disney record</div></div>
 <div id="a7-tick"><i></i><b>TRAILER VIEWS &middot; LIVE</b><span id="a7-tnum">0</span></div>
 <div class="tape" id="a7-intern" style="left:1180px;top:190px;transform:rotate(4deg);background:#ffe14d">INTERN REWATCH COUNT: <span id="a7-inum">4,812</span></div>
 <div class="stamp" id="a7-rec" style="left:1100px;top:622px;transform:rotate(6deg);font-size:66px">DISNEY RECORD</div>
</div>
<div class="sc" id="a7-dune"><div id="a7-right"></div><div id="a7-split"></div>
 <div id="a7-title"><b>DUNESDAY</b><span id="a7-dec">DEC 18</span></div><div id="a7-vs">VS</div>
 <div id="a7-orange"></div>{SWIRL}<img id="a7-worm" src="assets/props/a7_worm.png" alt=""><div id="a7-mound"></div><div class="stk" id="a7-tim"><img src="assets/stickers/chalamet.png" alt=""><svg viewBox="0 0 150 44" class="shades"><path d="M2 8 H148 V14 H140 Q138 40 110 40 Q84 40 80 16 H70 Q66 40 40 40 Q12 40 10 14 H2 Z" fill="#0b0b0d"/><path d="M18 16 Q22 30 36 30" stroke="rgba(255,255,255,.5)" stroke-width="3" fill="none"/><path d="M88 16 Q92 30 106 30" stroke="rgba(255,255,255,.5)" stroke-width="3" fill="none"/></svg></div>{IMAX}{LOCK}
 <div class="tape" id="a7-locklab" style="left:540px;top:820px;font-size:30px;transform:rotate(-3deg);background:#ffd8d4">OPENING-WEEKEND IMAX: <span style="color:#c4281f">TAKEN</span></div>
 <div class="plateN" id="a7-tname" style="left:120px;top:150px;font-size:34px;white-space:normal;width:380px;line-height:1.1">TIMOTH&Eacute;E CHALAMET <b>(DUNE: PART THREE)</b></div>
 <img id="a7-doom" src="assets/props/a7_doom.png" alt="">{IVS}<div class="btag" id="a7-dtag" style="left:1060px;top:720px">DOCTOR DOOM</div>
 <div class="art" id="a7-twrap"><div class="mast"><b>THE<em>WRAP</em></b><span>2026</span></div><div class="hd">Marvel&rsquo;s &lsquo;Infinity Vision&rsquo; strategy for Avengers: Doomsday</div></div>
</div>
<div class="sc" id="a7-dome"><div id="a7-stn"></div><div id="a7-carpet"></div>{FLASHES}
 <div id="a7-prem"><small>DEC 14, 2026</small>WORLD PREMIERE &middot; INTUIT DOME</div>
 <div id="a7-press"><div class="pl" id="a7-pL"></div><div id="a7-pile">{CARDS}</div><div class="pl" id="a7-pR"></div></div>
 <div id="a7-150"><b>150 MINUTES</b><span>(2.5 HOURS)</span><small>151m in Infinity Vision</small></div>
</div>
<div class="sc" id="a7-b0"><div id="a7-rw">&#9664;&#9664; 3 YEARS</div></div>
<div class="sc" id="a7-b1"><img class="stk" id="a7-feige" src="assets/stickers/feige2.png" style="left:220px;top:250px;width:560px" alt="">{CAN}
 <div id="a7-kang"><small>SHOOTING SCRIPT</small>THE KANG<br>DYNASTY</div><div class="tape a7lab" style="left:170px;top:140px">DEC 2023: VILLAIN FIRED</div></div>
<div class="sc" id="a7-b2"><img class="a7rv" src="assets/props/a1_rv.png" style="left:60px;top:330px;width:560px" alt=""><img class="a7rv" src="assets/props/a1_rv.png" style="left:1300px;top:300px;width:560px" alt="">
 <img class="a7rv" src="assets/props/a1_rv.png" style="left:700px;top:250px;width:520px" alt=""><img class="stk" id="a7-rdj" src="assets/stickers/rdj.png" style="left:720px;top:470px;width:420px" alt="">
 <div class="tape a7lab" style="left:170px;top:140px">DOOM&rsquo;S PRIVATE TRAILER VILLAGE</div><div class="tape" style="left:1280px;top:620px;transform:rotate(5deg);background:#ffe14d">NO HEMSWORTHS</div></div>
<div class="sc" id="a7-b3"><div id="a7-gbox"><img class="stk" id="a7-cum" src="assets/stickers/cumming.png" style="left:140px;top:60px;width:440px" alt=""><i class="rec"></i><span>REC</span></div>
 <div class="tape a7lab" style="left:170px;top:140px">CAMERAS ROLLING &middot; SCRIPT: NOT FINISHED</div></div>
<div class="sc" id="a7-b4"><img id="a7-ship" src="assets/props/a7_dread.png" alt=""><img id="a7-bung" src="assets/props/a3_bung.png" alt="">
 <div id="a7-sign"><b>ROYAL PARK</b>PLEASE KEEP OFF THE LAWN<br>(EXCEPT DREADNOUGHTS)</div><div class="tape a7lab" style="left:170px;top:140px">THE &ldquo;LUKE CAGE HOUSE&rdquo;</div></div>
<div class="sc" id="a7-b5">{PILE27}<div class="tape a7lab" style="left:170px;top:140px">27 STARS, THROWN IN</div></div>
<div class="sc" id="a7-b6"><div id="a7-earth"><img src="assets/props/a7_earth.jpg" alt="">{PINS}</div><div class="tape a7lab" style="left:560px;top:160px">10 VFX STUDIOS, 1 MOVIE</div><div class="stamp" id="a7-500" style="left:1060px;top:430px;transform:rotate(-8deg);font-size:72px">~$500M<small>(REPORTED)</small></div></div>
<div class="sc" id="a7-b7"><img id="a7-duck" src="assets/props/howard1.png" alt=""><div id="a7-17"><b>17</b> FRAMES</div><div id="a7-furn"><img src="assets/props/a7_furn.jpg" alt=""><i class="glow"></i></div><div class="tape a7lab" id="a7-flab" style="left:300px;top:200px">INTO A FURNACE</div></div>
<div class="sc" id="a7-b8"><div id="a7-mon"><div class="fn">DOOMSDAY_MASTER_LOCK.mov</div><div class="bar"><i></i></div><div class="pc">100%</div></div><div id="a7-rc"></div>
 <div class="tape a7lab" style="left:170px;top:140px">FINISHED: 3 WEEKS BEFORE THE RED CARPET</div></div>
<div class="sc" id="a7-dark"><div class="a7black"></div><div id="a7-face"><img src="assets/props/a7_doomface.jpg" alt=""><i id="a7-glow"></i></div>
 <div id="a7-150b">150 MINUTES.</div>{POP}<div id="a7-price">$19</div>
 <div id="a7-tw"><div class="who"><i></i><b>Literally Everyone</b> <span>@everyone_ever &middot; now</span></div><p>meh, pacing felt a little rushed.</p></div>
</div>
'''
CAPS = '''<div class="cap" id="a7-c1">STILL <b>WARM</b></div>
<div class="cap" id="a7-c2"><b>DEC 18:</b> HEAD TO HEAD</div>
<div class="cap" id="a7-c3">ALL THAT <em>MADNESS&hellip;</em></div>'''

CSS = f'''
#a7-lap {{ position:absolute; left:520px; top:200px; width:880px; height:600px; }}
#a7-lap .scr {{ position:absolute; inset:0 0 50px 0; background:#06080c; border:22px solid #2a2e36; border-radius:16px 16px 0 0; padding:60px 50px; }}
#a7-lap .base {{ position:absolute; left:-60px; right:-60px; bottom:10px; height:44px; background:linear-gradient(#cfd4da, #8d939b); border-radius:0 0 30px 30px; }}
#a7-lap .fn {{ font:700 40px 'JetBrains Mono', monospace; color:#cfd6de; }} #a7-lap .ok {{ margin-top:70px; font:700 110px/1 'JetBrains Mono', monospace; color:#39ff88; }}
.a7steam {{ position:absolute; top:-40px; width:70px; height:180px; border-radius:50%; background:radial-gradient(ellipse, rgba(255,255,255,.45), rgba(255,255,255,0) 70%); filter:blur(6px); }}
.a7mk {{ position:absolute; padding:16px 22px 18px; background:#101318; border:4px solid #ffe14d; border-radius:12px; box-shadow:0 20px 40px rgba(0,0,0,.7); }}
.a7mk small {{ display:block; font:700 24px 'JetBrains Mono', monospace; color:#ffe14d; letter-spacing:.06em; }}
.a7mk .big {{ display:block; margin-top:6px; font:700 56px/1.05 Oswald, sans-serif; color:#fff; }} .a7mk em {{ font:700 30px Oswald, sans-serif; color:var(--red); font-style:normal; }}
.a7mk .bb {{ position:relative; margin-top:8px; height:220px; overflow:hidden; border:6px solid #2a2e36; }} .a7mk .bb img {{ width:100%; margin-top:-80px; filter:brightness(.9); }}
.a7mk .bb b {{ position:absolute; right:14px; bottom:8px; font:700 52px Oswald, sans-serif; color:#3dff8a; text-shadow:0 3px 0 #000; }}
#a7-mach .lab {{ position:absolute; left:560px; top:700px; width:800px; text-align:center; font:700 84px/1 Oswald, sans-serif; color:#fff; text-shadow:0 6px 0 #000; }}
#a7-tix {{ position:absolute; left:340px; top:260px; width:1100px; height:380px; display:flex; background:#f6e7c2; box-shadow:0 30px 60px rgba(0,0,0,.7); transform:rotate(-3deg);
  -webkit-mask:radial-gradient(circle 30px at 0 50%, transparent 98%, #000) , radial-gradient(circle 30px at 100% 50%, transparent 98%, #000); -webkit-mask-composite:source-in; mask-composite:intersect; }}
#a7-tix .l {{ flex:1; padding:40px 56px; border-right:6px dashed #b49a64; }} #a7-tix small {{ font:700 30px 'JetBrains Mono', monospace; color:#6b5222; letter-spacing:.06em; }}
#a7-tix b {{ display:block; font:700 150px/1.05 Oswald, sans-serif; color:#15171b; }} #a7-tix span {{ font:700 30px Oswald, sans-serif; color:#a1281f; letter-spacing:.06em; }}
#a7-tix .r {{ width:220px; padding-top:120px; text-align:center; font:700 54px/1 Oswald, sans-serif; color:#6b5222; }}
#a7-ivb {{ position:absolute; left:230px; top:650px; width:250px; height:250px; border-radius:50%; background:radial-gradient(circle, #0f6b5c, #06352d); border:10px solid #39ffd2; box-shadow:0 0 50px rgba(57,255,210,.7);
  text-align:center; padding-top:66px; font:700 52px/1 Oswald, sans-serif; color:#eafff8; }}
.a7rk {{ position:absolute; left:0; width:860px; height:420px; }} #a7-rk1 {{ left:160px; top:170px; }} #a7-rk2 {{ left:880px; top:330px; }}
.a7rk .pill {{ position:relative; z-index:2; padding:22px 40px; background:#f1ece0; border:8px solid #15171b; border-radius:30px; box-shadow:0 20px 40px rgba(0,0,0,.6); }}
.a7rk small {{ font:700 34px 'JetBrains Mono', monospace; color:#6b2522; letter-spacing:.08em; }} .a7rk b {{ display:block; font:700 124px/1 Oswald, sans-serif; color:#15171b; }}
.a7rk em {{ font:700 40px Oswald, sans-serif; color:var(--red); font-style:normal; letter-spacing:.04em; }}
.a7rk .flame {{ position:absolute; left:40%; top:250px; width:200px; height:330px; background:radial-gradient(ellipse at 50% 10%, #fff7c2, #ffb020 35%, rgba(255,80,20,.8) 60%, rgba(255,40,0,0) 75%); border-radius:50%; transform-origin:50% 0; }}
#a7-tick {{ position:absolute; left:170px; top:880px; padding:10px 24px; background:rgba(8,8,10,.88); border:3px solid #ff3b30; border-radius:10px; display:flex; align-items:center; gap:18px; }}
#a7-tick i {{ width:22px; height:22px; border-radius:50%; background:#ff3b30; }} #a7-tick b {{ font:700 30px Oswald, sans-serif; color:#fff; letter-spacing:.06em; }}
#a7-tick span {{ font:700 52px/1 'JetBrains Mono', monospace; color:#ffe14d; min-width:430px; text-align:right; }}
#a7-thr {{ left:170px; top:620px; width:700px; clip-path:{torn(seed=4)}; transform:perspective(1400px) rotateX(6deg) rotateY(5deg) rotate(-2deg); }}
#a7-var {{ left:1030px; top:740px; width:700px; clip-path:{torn(seed=5)}; transform:perspective(1400px) rotateX(6deg) rotateY(-5deg) rotate(2deg); }}
#a7-thr .mast b, #a7-var .mast b {{ font-size:34px; }} #a7-thr .hd, #a7-var .hd {{ font-size:32px; margin:0; }}
#a7-right {{ position:absolute; left:960px; top:-200px; width:1400px; height:1500px; background:linear-gradient(90deg, rgba(4,22,12,.94), rgba(10,40,22,.9)); }}
#a7-split {{ position:absolute; left:930px; top:-200px; width:60px; height:1500px; background:#f1ece0; clip-path:polygon(40% 0,70% 0,55% 20%,80% 40%,45% 60%,75% 80%,50% 100%,20% 100%,45% 80%,15% 60%,50% 40%,25% 20%); }}
#a7-title {{ position:absolute; left:460px; top:130px; width:1000px; text-align:center; }}
#a7-title b {{ display:block; font:700 170px/1 Oswald, sans-serif; letter-spacing:.06em; color:#ffe14d; text-shadow:0 8px 0 #000, 0 0 40px rgba(0,0,0,.8); }}
#a7-title span {{ display:inline-block; margin-top:6px; padding:6px 24px; background:var(--red); font:700 50px Oswald, sans-serif; color:#fff; letter-spacing:.08em; }}
#a7-vs {{ position:absolute; left:880px; top:470px; width:160px; height:160px; border-radius:50%; background:#15171b; border:8px solid #ffe14d; text-align:center; font:700 84px/144px Oswald, sans-serif; color:#ffe14d; }}
#a7-worm {{ position:absolute; left:-20px; top:510px; width:1000px; filter:drop-shadow(0 20px 30px rgba(0,0,0,.6)) saturate(1.25) brightness(1.3) contrast(1.1); transform-origin:50% 100%; }}
#a7-orange {{ position:absolute; left:-300px; top:-300px; width:1260px; height:1700px; background:linear-gradient(180deg, rgba(255,150,60,.35), rgba(220,90,20,.6) 60%, rgba(150,50,10,.7)); mix-blend-mode:multiply; }}
.a7sw {{ position:absolute; width:var(--d); height:calc(var(--d) * .45); border-radius:50%; background:radial-gradient(ellipse, rgba(255,170,90,.55), rgba(230,120,50,.25) 45%, rgba(0,0,0,0) 70%); filter:blur(8px); }}
#a7-mound {{ position:absolute; left:-260px; top:960px; width:1220px; height:400px; border-radius:50% 50% 0 0; background:radial-gradient(ellipse at 50% 0%, #e39a55, #b8642a 45%, #7a3d17); filter:blur(3px); box-shadow:0 -20px 40px rgba(255,170,90,.35); }}
#a7-tim {{ left:130px; top:300px; width:270px; height:324px; }} #a7-tim img {{ width:100%; display:block; }}
#a7-tim .shades {{ position:absolute; left:34%; top:25.5%; width:32%; height:8%; filter:drop-shadow(0 2px 2px rgba(0,0,0,.5)); }}
.a7imax {{ position:absolute; padding:10px 22px; background:#0a3d8f; border:5px solid #fff; font:700 46px/1 Oswald, sans-serif; color:#fff; letter-spacing:.1em; box-shadow:0 10px 18px rgba(0,0,0,.5); }}
#a7-lock {{ position:absolute; left:470px; top:610px; width:200px; height:220px; filter:drop-shadow(0 14px 20px rgba(0,0,0,.7)); }}
#a7-doom {{ position:absolute; left:1200px; top:250px; height:800px; filter:drop-shadow(0 26px 30px rgba(0,0,0,.7)) drop-shadow(0 0 30px rgba(57,255,140,.25)); transform-origin:50% 95%; }}
.a7iv {{ position:absolute; background:linear-gradient(135deg, #0e6f63, #072d2a); border:6px solid #39ffd2; box-shadow:0 0 40px rgba(57,255,210,.6); }}
.a7iv span {{ position:absolute; left:0; right:0; top:40%; text-align:center; font:700 30px Oswald, sans-serif; color:#eafff8; letter-spacing:.06em; }}
#a7-twrap {{ left:1040px; top:780px; width:740px; clip-path:{torn(seed=7)}; transform:perspective(1400px) rotateX(6deg) rotate(-1.5deg); }} #a7-twrap .hd {{ font-size:30px; margin:0; }}
.a7fl {{ position:absolute; width:340px; height:340px; margin:-170px 0 0 -170px; border-radius:50%; background:radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,255,255,.35) 18%, rgba(255,255,255,0) 60%); opacity:0; visibility:hidden; mix-blend-mode:screen; }}
#a7-stn {{ position:absolute; left:-250px; top:740px; width:2420px; height:420px; background:url(assets/props/a7_stanch.jpg) 50% 70% / 1100px auto repeat-x; -webkit-mask-image:linear-gradient(180deg, rgba(0,0,0,0), #000 35%); mask-image:linear-gradient(180deg, rgba(0,0,0,0), #000 35%); filter:brightness(.8) saturate(1.1); }}
#a7-carpet {{ position:absolute; left:560px; top:820px; width:800px; height:600px; background:repeating-linear-gradient(90deg, rgba(0,0,0,.18) 0 3px, rgba(255,255,255,0) 3px 7px), radial-gradient(ellipse at 50% 0%, rgba(255,120,120,.45), rgba(0,0,0,0) 60%), linear-gradient(#a50f18, #4a0308); box-shadow:inset 0 0 60px rgba(0,0,0,.6); transform:perspective(600px) rotateX(55deg); transform-origin:50% 0; }}
#a7-prem {{ position:absolute; left:360px; top:150px; width:1200px; padding:20px 0; text-align:center; background:rgba(10,10,14,.85); border:6px solid #ffe14d; font:700 76px/1 Oswald, sans-serif; color:#fff; letter-spacing:.03em; }}
#a7-prem small {{ display:block; font:700 32px 'JetBrains Mono', monospace; color:#ffe14d; margin-bottom:10px; }}
#a7-press {{ position:absolute; left:160px; top:380px; width:1600px; height:380px; }} #a7-press .pl {{ position:absolute; top:0; width:120px; height:380px; background:repeating-linear-gradient(0deg, #6b737d 0 30px, #4e555e 30px 60px); border:6px solid #2a2e33; }}
#a7-pL {{ left:0; }} #a7-pR {{ right:0; }}
#a7-pile {{ position:absolute; left:160px; right:160px; top:40px; display:flex; flex-wrap:wrap; justify-content:center; gap:14px; transform-origin:50% 50%; }}
.a7card {{ padding:12px 22px; background:#f1ece0; font:700 44px Oswald, sans-serif; color:#15171b; box-shadow:0 10px 18px rgba(0,0,0,.5); }}
#a7-150 {{ position:absolute; left:0; right:0; top:330px; text-align:center; z-index:5; }} #a7-150 b {{ display:block; font:700 230px/1 Oswald, sans-serif; color:#fff; text-shadow:0 10px 0 #000, 0 0 50px rgba(0,0,0,.9); }}
#a7-150 span {{ display:block; font:700 80px/1.1 Oswald, sans-serif; color:var(--hl); text-shadow:0 6px 0 #000; }} #a7-150 small {{ display:inline-block; margin-top:16px; padding:6px 16px; background:rgba(0,0,0,.7); font:700 30px 'JetBrains Mono', monospace; color:#9fe8d8; }}
#a7-rw {{ position:absolute; left:0; right:0; top:420px; text-align:center; font:700 170px/1 'JetBrains Mono', monospace; color:#fff; text-shadow:0 0 30px rgba(255,255,255,.6); }}
.a7lab {{ font-size:46px; transform:rotate(-3deg); }}
#a7-can {{ position:absolute; left:1240px; top:560px; width:330px; height:420px; filter:drop-shadow(0 20px 20px rgba(0,0,0,.6)); }}
#a7-kang {{ position:absolute; left:720px; top:420px; width:220px; height:290px; background:#efe9dc; padding:36px 14px; text-align:center; font:700 40px/1.05 Oswald, sans-serif; color:#6b2fb3; box-shadow:0 16px 30px rgba(0,0,0,.6); }}
#a7-kang small {{ display:block; font:700 16px 'JetBrains Mono', monospace; color:#555; margin-bottom:16px; }}
.a7rv {{ position:absolute; filter:drop-shadow(0 20px 20px rgba(0,0,0,.6)); }}
#a7-gbox {{ position:absolute; left:560px; top:200px; width:800px; height:760px; background:#1fbf4a; border:14px solid #0d5e22; box-shadow:inset 0 0 120px rgba(0,60,10,.6), 0 30px 60px rgba(0,0,0,.6); overflow:hidden; }}
#a7-gbox .rec {{ position:absolute; left:30px; top:30px; width:36px; height:36px; border-radius:50%; background:#ff2a2a; }} #a7-gbox span {{ position:absolute; left:80px; top:24px; font:700 40px 'JetBrains Mono', monospace; color:#fff; }}
#a7-ship {{ position:absolute; left:-60px; top:-40px; width:1300px; filter:drop-shadow(0 30px 40px rgba(0,0,0,.7)) brightness(1.1); }}
#a7-bung {{ position:absolute; left:340px; top:620px; width:1240px; filter:drop-shadow(0 20px 20px rgba(0,0,0,.6)); }}
#a7-sign {{ position:absolute; left:170px; top:640px; width:360px; padding:16px; background:#1d4d2b; border:6px solid #f1ece0; text-align:center; font:700 30px/1.15 Oswald, sans-serif; color:#f1ece0; transform:rotate(-3deg); }}
#a7-sign b {{ display:block; font-size:40px; color:#ffe14d; }}
#a7-b5 .a7pl {{ position:absolute; width:230px; transform:rotate(var(--r)); filter:drop-shadow(0 12px 14px rgba(0,0,0,.6)); }}
#a7-earth {{ position:absolute; left:330px; top:170px; width:700px; height:700px; border-radius:50%; overflow:hidden; box-shadow:0 0 80px rgba(80,160,255,.45); }} #a7-earth img {{ width:100%; height:100%; object-fit:cover; transform:scale(1.07); }}
.a7pin {{ position:absolute; width:22px; height:22px; margin:-11px; border-radius:50%; background:#ff3b30; box-shadow:0 0 0 6px rgba(255,59,48,.35), 0 0 18px #ff3b30; }}
#a7-duck {{ position:absolute; left:680px; top:160px; width:560px; filter:drop-shadow(0 24px 30px rgba(0,0,0,.7)); }}
#a7-17 {{ position:absolute; left:0; right:0; top:200px; text-align:center; font:700 160px/1 Oswald, sans-serif; color:#fff; text-shadow:0 8px 0 #000; }} #a7-17 b {{ color:var(--hl); }}
#a7-furn {{ position:absolute; left:420px; top:300px; width:1080px; height:640px; overflow:hidden; border:10px solid #1a1410; box-shadow:0 0 90px rgba(255,120,20,.75), 0 30px 60px rgba(0,0,0,.7); }}
#a7-furn img {{ width:100%; height:100%; object-fit:cover; filter:saturate(1.3) brightness(1.1); }} #a7-furn .glow {{ position:absolute; inset:0; background:radial-gradient(ellipse at 45% 55%, rgba(255,200,90,.6), rgba(255,90,20,.2) 45%, rgba(0,0,0,0) 70%); mix-blend-mode:screen; }}
#a7-mon {{ position:absolute; left:360px; top:240px; width:1200px; height:560px; background:#06080c; border:22px solid #1c1f25; border-radius:18px; padding:50px 60px; box-shadow:inset 0 0 120px rgba(46,204,113,.35), 0 40px 80px rgba(0,0,0,.8); }}
#a7-mon .fn {{ font:700 44px 'JetBrains Mono', monospace; color:#cfd6de; }} #a7-mon .bar {{ margin-top:50px; height:60px; border:3px solid #3a414c; border-radius:6px; overflow:hidden; }}
#a7-mon .bar i {{ display:block; height:100%; width:100%; background:linear-gradient(90deg, #2c7be5, #39ff88); }} #a7-mon .pc {{ margin-top:40px; font:700 170px/1 'JetBrains Mono', monospace; color:#39ff88; }}
#a7-rc {{ position:absolute; left:660px; top:860px; width:600px; height:500px; background:linear-gradient(#b3121a, #5a050a); transform:perspective(600px) rotateX(55deg); transform-origin:50% 0; }}
.a7black {{ position:absolute; inset:-400px; background:#000; }}
#a7-face {{ position:absolute; left:720px; top:80px; width:640px; height:727px; transform:scale(1.5); transform-origin:240px 229px; }}
#a7-face img {{ position:absolute; left:0; top:0; width:640px; filter:brightness(.7) contrast(1.2);
  -webkit-mask-image:radial-gradient(ellipse 150px 70px at 240px 229px, #000 30%, rgba(0,0,0,0) 100%); mask-image:radial-gradient(ellipse 150px 70px at 240px 229px, #000 30%, rgba(0,0,0,0) 100%); }}
#a7-glow {{ position:absolute; left:160px; top:179px; width:160px; height:100px; border-radius:50%; background:radial-gradient(ellipse, rgba(90,255,140,.65), rgba(57,255,120,.18) 45%, rgba(0,0,0,0) 70%); mix-blend-mode:screen; }}
#a7-150b {{ position:absolute; left:0; right:0; top:470px; text-align:center; font:700 190px/1 Oswald, sans-serif; color:#eafff0; letter-spacing:.02em; text-shadow:0 0 40px rgba(57,255,120,.35); }}
#a7-pop {{ position:absolute; left:160px; top:700px; width:260px; height:310px; filter:brightness(.8) drop-shadow(0 0 30px rgba(255,220,150,.25)); }}
#a7-price {{ position:absolute; left:360px; top:700px; padding:6px 18px; background:#ffe14d; font:700 70px/1 Oswald, sans-serif; color:#15171b; transform:rotate(10deg); }}
#a7-tw {{ position:absolute; left:1000px; top:700px; width:780px; padding:26px 32px; background:#15181d; border:2px solid #2f353d; border-radius:18px; box-shadow:0 20px 40px rgba(0,0,0,.7); }}
#a7-tw .who {{ font:700 30px Inter, sans-serif; color:#fff; }} #a7-tw .who span {{ color:#8a939e; font-weight:600; }}
#a7-tw .who i {{ display:inline-block; width:46px; height:46px; margin-right:12px; border-radius:50%; background:#4f7cff; vertical-align:middle; }}
#a7-tw p {{ margin-top:14px; font:600 46px/1.2 Inter, sans-serif; color:#e8e8e8; }}
'''

JS = '''
const H = [t.firing, t.private, t.rolled, t.parked, t.threw, t.n10, t.n17, t.finished];
shot('#a7-mkt', '#a7-p-arena', t.start, t.l43 - .02); shot('#a7-dune', '#a7-p-dunes', t.l43 - .02, t.after - .06);
shot('#a7-dome', '#a7-p-dome', t.after - .06, t.l44 - .02); shot('#a7-b0', '#a7-p-hq', t.l44 - .02, H[0] - .02);
const BP = ['hq', 'pine', 'green1', 'park', 'hall', 'bay', 'casino', 'bay'];
H.forEach((h, i) => shot('#a7-b' + (i + 1), '#a7-p-' + BP[i], h - .02, i < 7 ? H[i + 1] - .02 : t.black));
shot('#a7-dark', null, t.black, t.end);
frames([[t.start, 1.000, 1.050, '50% 50%'], [t.look - .04, 1.000, 1.040, '50% 50%'], [t.premium - .04, 1.140, 1.180, '45% 60%', 1.00], [t.five - .04, 1.160, 1.200, '40% 65%', -1.50],
  [t.teasers - .04, 1.000, 1.050, '50% 50%'], [t.n563 - .06, 1.000, 1.040, '60% 50%'], [t.shattering - .04, 1.100, 1.140, '55% 60%', 1.50], [t.l43 - .02, 1.000, 1.050, '50% 45%'],
  [t.december - .06, 1.160, 1.200, '55% 15%', -1.00], [t.head - .04, 1.000, 1.040, '50% 50%'], [t.locked - .04, 1.100, 1.140, '25% 10%', -1.00], [t.imax - .04, 1.140, 1.180, '15% 20%', 1.00],
  [t.forced - .04, 1.100, 1.140, '80% 10%', 1.00], [t.infinity - .06, 1.000, 1.050, '65% 50%'], [t.after - .06, 1.000, 1.060, '50% 50%'], [t.intuit - .04, 1.160, 1.200, '50% 30%', -1.00],
  [t.squeezed - .04, 1.000, 1.040, '50% 50%'], [t.two - .04, 1.160, 1.200, '50% 45%', 1.00], [t.l44 - .02, 1.200, 1.000, '50% 50%', -1.00], [H[0] - .02, 1.200, 1.060, '30% 40%', 1.00],
  [H[1] - .02, 1.160, 1.060, '30% 45%', -1.00], [H[2] - .02, 1.200, 1.060, '30% 35%', 1.00], [H[3] - .02, 1.200, 1.060, '25% 40%', -1.00], [H[4] - .02, 1.120, 1.080, '45% 50%', 1.00],
  [H[5] - .02, 1.200, 1.080, '50% 40%', -1.00], [t.nearly - .04, 1.160, 1.200, '75% 45%', -1.00], [H[6] - .02, 1.200, 1.080, '50% 50%', -1.00], [t.furnace - .04, 1.160, 1.200, '50% 70%', 1.50],
  [H[7] - .02, 1.200, 1.080, '25% 30%', -1.00], [t.black, 1.000, 1.080, '50% 35%'], [t.d19 - .06, 1.000, 1.050, '40% 60%'], [t.tweet - .04, 1.100, 1.140, '60% 60%', -1.00]], t.end);

// 1. the master file still warm, the marketing machine, tickets in July, rocket numbers
hidden('#a7-warm', '#a7-mach', '#a7-tix', '#a7-ivb', '#a7-5mo', '#a7-rk1', '#a7-rk2', '#a7-thr', '#a7-var', '#a7-rec');
tl.fromTo('#a7-lap', { y: 800 }, { y: 0, duration: .22, ease: 'back.out(1.3)', immediateRender: false }, t.start);
[0, 1, 2].forEach(i => tl.fromTo('#a7-st' + i, { y: 0, autoAlpha: .9 }, { y: -260, autoAlpha: 0, duration: 1.1, repeat: 1, ease: 'none', immediateRender: false }, t.start + .2 + i * .35));
pop('#a7-warm', t.start + .5, { x: 200 }); cap('#a7-c1', t.start + .55, t.look - .06);
whip(t.look - .04, 1); off('#a7-lap', t.look - .04); off('#a7-warm', t.look - .04); on('#a7-mach', t.look - .04);
[0, 1, 2, 3].forEach(i => tl.fromTo('#a7-mk' + i, { autoAlpha: 0, scale: 1.3, y: -40 }, { autoAlpha: 1, scale: 1, y: 0, duration: 4 * F, ease: 'back.out(2)', immediateRender: false }, t.look + .05 + i * .26));
off('#a7-mach', t.premium - .06);
tl.fromTo('#a7-tix', { autoAlpha: 0, y: -200, rotation: -10 }, { autoAlpha: 1, y: 0, rotation: -3, duration: .2, ease: 'back.out(1.6)', immediateRender: false }, t.premium - .06);
pop('#a7-ivb', t.july - .1, { scale: 1.2 }); tl.to('#a7-ivb', { rotation: 360, duration: 1.4, ease: 'power2.out' }, t.july + .2);
tl.fromTo('#a7-5mo', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.five - .1); shake(t.five + .04, 14);
off('#a7-tix', t.teasers - .06); off('#a7-ivb', t.teasers - .06); off('#a7-5mo', t.teasers - .06);
const rocket = (i, t0) => { tl.fromTo('#a7-rk' + i, { autoAlpha: 1, y: 1100, rotation: -4 }, { autoAlpha: 1, y: 0, rotation: 0, duration: .45, ease: 'power3.out', immediateRender: false }, t0);
  tl.fromTo('#a7-fm' + i, { scaleY: 1.6 }, { scaleY: .25, autoAlpha: .2, duration: .9, ease: 'power2.out', immediateRender: false }, t0);
  for (let k = 0; k < 10; k++) tl.set('#a7-fm' + i, { scaleX: k % 2 ? .8 : 1.1 }, t0 + k * F * 2); };
rocket(1, t.teasers - .08); shake(t.billion, 10);
tl.fromTo('#a7-thr', { autoAlpha: 0, y: 500, rotation: -10 }, { autoAlpha: 1, y: 0, rotation: -2, duration: .22, ease: 'power3.out', immediateRender: false }, t.billion + .2);
tl.to('#a7-rk1', { scale: .72, x: 0, y: -60, duration: .3, ease: 'power2.inOut' }, t.final - .1); off('#a7-thr', t.n563 - .06);
rocket(2, t.n563 - .1); shake(t.hours, 10);
tl.fromTo('#a7-var', { autoAlpha: 0, y: 150, rotation: 6 }, { autoAlpha: 1, y: 0, rotation: 2, duration: .22, ease: 'power3.out', immediateRender: false }, t.hours);
tl.fromTo('#a7-rec', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.shattering - .06); flash(t.shattering + .06, .6); shake(t.shattering + .1, 20);
hidden('#a7-tick', '#a7-intern'); pop('#a7-tick', t.look + .1, { y: 100 });
const tv = { v: 0 }, fmt = v => Math.round(v).toLocaleString('en-US');
tl.to(tv, { v: 563000000, duration: t.hours - t.look - .1, ease: 'power3.in', onUpdate: () => { document.querySelector('#a7-tnum').textContent = fmt(tv.v); } }, t.look + .1);
tl.to(tv, { v: 571284000, duration: t.l43 - t.hours - .2, ease: 'none', onUpdate: () => { document.querySelector('#a7-tnum').textContent = fmt(tv.v); } }, t.hours + .1);
for (let k = 0; k < 14; k++) tl.set('#a7-tick i', { opacity: k % 2 ? .25 : 1 }, t.look + .2 + k * .5);
pop('#a7-intern', t.teasers + .6, { scale: 1.15 }); const iv = { v: 4812 };
tl.to(iv, { v: 4840, duration: t.l43 - t.teasers - 1, ease: 'none', onUpdate: () => { document.querySelector('#a7-inum').textContent = fmt(iv.v); } }, t.teasers + 1);
// 2. DUNESDAY: Chalamet on a sandworm hoarding IMAX, Doom flexing Infinity Vision screens
hidden('#a7-title', '#a7-dec', '#a7-vs', '#a7-lock', '#a7-locklab', '#a7-tname', '#a7-dtag', '#a7-twrap', '.a7iv'); tl.set('.a7imax', { autoAlpha: 0 }, 0);
tl.set('#a7-worm', { scaleX: -1, scaleY: 1 }, 0); tl.fromTo('#a7-worm', { y: 600 }, { y: 0, duration: .5, ease: 'back.out(1.2)', immediateRender: false }, t.l43 - .02);
document.querySelectorAll('.a7sw').forEach((e, i) => tl.fromTo(e, { x: 0, rotation: 0 }, { x: (i % 2 ? -1 : 1) * 160, rotation: (i % 2 ? -1 : 1) * 40, duration: t.after - t.l43, ease: 'none', immediateRender: false }, t.l43));
tl.fromTo('#a7-tim', { y: 700 }, { y: 0, duration: .35, ease: 'back.out(1.3)', immediateRender: false }, t.l43 + .05);
slideIn('#a7-doom', t.l43 + .1, 900, 0, .3); bob('#a7-tim', t.l43 + .5, t.after - .2, 3, .4);
tl.fromTo('#a7-worm', { rotation: -1.5, scaleX: -1 }, { rotation: 1.5, scaleX: -1, duration: .9, yoyo: true, repeat: Math.floor((t.after - t.l43) / .9), ease: 'sine.inOut', immediateRender: false }, t.l43 + .4);
tl.fromTo('#a7-title', { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: .16, ease: 'power4.in', immediateRender: false }, t.l43 + .3);
pop('#a7-dec', t.december - .05); flash(t.december, .4); shake(t.december + .05, 12);
pop('#a7-vs', t.head - .04); tl.to('#a7-vs', { scale: 1.15, duration: .25, yoyo: true, repeat: 3 }, t.head + .2); cap('#a7-c2', t.head + .05, t.locked - .1);
pop('#a7-tname', t.dune, { y: 60 }); off('#a7-tname', t.forced - .06);
[0, 1, 2, 3, 4].forEach(i => tl.fromTo('#a7-ix' + i, { autoAlpha: 0, x: -250, y: 250, scale: .5 }, { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: .26, ease: 'back.out(1.6)', immediateRender: false }, t.dune + .3 + i * .18));
tl.fromTo('#a7-lock', { autoAlpha: 0, y: -500 }, { autoAlpha: 1, y: 0, duration: .2, ease: 'bounce.out', immediateRender: false }, t.locked); pop('#a7-locklab', t.imax - .1, { y: 100 });

pop('#a7-dtag', t.forced - .1);
for (let k = 0; k < 4; k++) tl.to('#a7-doom', { scaleX: k % 2 ? 1 : 1.06, scaleY: k % 2 ? 1 : 1.03, duration: .18, ease: 'power2.out' }, t.forced + k * .22);
bob('#a7-doom', t.forced + 1, t.after - .2, 2, .5);
[0, 1, 2, 3].forEach(i => tl.fromTo('#a7-iv' + i, { autoAlpha: 0, scale: .2, rotation: 20 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: .2, ease: 'back.out(2)', immediateRender: false }, t.forced + .5 + i * .3));
tl.fromTo('#a7-twrap', { autoAlpha: 0, y: 400, rotation: 8 }, { autoAlpha: 1, y: 0, rotation: -1.5, duration: .22, ease: 'power3.out', immediateRender: false }, t.infinity);
// 3. the Intuit Dome premiere, then all that madness squeezed into 150 minutes
hidden('#a7-prem', '#a7-150', '#a7-press'); tl.set('#a7-dome .a7fl', { autoAlpha: 0 }, 0);
flash(t.after - .06, .7); pop('#a7-prem', t.after + .1, { y: -200 });
for (let i = 0; i < 10; i++) { const a = t.after + .2 + i * (t.squeezed - t.after - .4) / 10; tl.set('#a7-fl' + i, { autoAlpha: 1 }, a); tl.set('#a7-fl' + i, { autoAlpha: 0 }, a + 3 * F); }
off('#a7-prem', t.squeezed - .3); on('#a7-press', t.squeezed - .3); cap('#a7-c3', t.squeezed - .3, t.two - .06);
tl.fromTo('#a7-pL', { x: -400 }, { x: 560, duration: .5, ease: 'power3.in', immediateRender: false }, t.squeezed); tl.fromTo('#a7-pR', { x: 400 }, { x: -560, duration: .5, ease: 'power3.in', immediateRender: false }, t.squeezed);
tl.fromTo('#a7-pile', { scaleX: 1 }, { scaleX: .2, duration: .5, ease: 'power3.in', immediateRender: false }, t.squeezed);
off('#a7-press', t.two - .06);
tl.fromTo('#a7-150', { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.two - .06); flash(t.two, .6); shake(t.two + .04, 20);
// 4. the 8-beat rewind: one 0.35 s VHS hyper-cut per taiko hit, then a beat that holds and moves
on('#rew', t.l44 - .02); on('#osd', t.l44 - .02); on('#trk1', t.l44 - .02); on('#trk2', t.l44 - .02);
for (let k = 0; k < 8; k++) { const a = t.l44 + k * (H[0] - t.l44) / 8; tl.set('#world', { x: (k % 2 ? -1 : 1) * (12 + k * 3), skewX: k % 2 ? 3 : -3 }, a); tl.set('#trk1', { y: (k * 137) % 500 - 200 }, a); tl.set('#trk2', { y: (k * 91) % 300 - 100 }, a); }
tl.fromTo('#a7-rw', { scale: 1 }, { scale: 1.15, duration: H[0] - t.l44, ease: 'none', immediateRender: false }, t.l44);
H.forEach((h, i) => { flash(h - .02, .7); on('#rew', h - .02); on('#trk1', h - .02); if (i) on('#osd', h - .02);
  [0, 1, 2, 3].forEach(k => tl.set('#world', { x: [26, -20, 12, -6][k], skewX: [4, -3, 2, -1][k] }, h + k * .08));
  tl.set('#world', { x: 0, skewX: 0 }, h + .33); off('#rew', h + .33); off('#osd', h + .33); off('#trk1', h + .33); off('#trk2', h + .33); });
// beat contents
tl.fromTo('#a7-kang', { x: 0, y: 0, rotation: 0 }, { x: 560, y: 200, rotation: 380, scale: .6, duration: .8, ease: 'power1.in', immediateRender: false }, H[0] + .3);
tl.to('#a7-lid', { rotation: -40, y: -40, transformOrigin: '10px 40px', duration: .12 }, H[0] + .2); off('#a7-kang', H[0] + 1.1); tl.to('#a7-lid', { rotation: 0, y: 0, duration: .1 }, H[0] + 1.12);
bob('#a7-feige', H[0] + .1, H[1] - .1, 3, .3);
bob('#a7-rdj', H[1] + .1, H[2] - .1, 3, .35); tl.fromTo('#a7-b2 .a7rv', { y: -30 }, { y: 0, duration: .3, ease: 'bounce.out', stagger: .08, immediateRender: false }, H[1]);
bob('#a7-cum', H[2] + .1, H[3] - .1, 4, .3); for (let k = 0; k < 10; k++) tl.set('#a7-gbox .rec', { opacity: k % 2 ? .2 : 1 }, H[2] + k * .25);
tl.fromTo('#a7-ship', { y: -300, x: -300, rotation: 6 }, { y: 0, x: 0, rotation: 0, duration: .5, ease: 'power2.out', immediateRender: false }, H[3]);
tl.to('#a7-ship', { y: -14, duration: .4, yoyo: true, repeat: 2, ease: 'sine.inOut' }, H[3] + .55);
tl.fromTo('#a7-b5 .a7pl', { autoAlpha: 0, scale: 1.8 }, { autoAlpha: 1, scale: 1, duration: 3 * F, ease: 'power3.in', stagger: F, immediateRender: false }, H[4] + .05);
tl.fromTo('#a7-earth', { rotation: -8, scale: .9 }, { rotation: 6, scale: 1, duration: t.n17 - H[5], ease: 'none', immediateRender: false }, H[5]);
tl.fromTo('#a7-b6 .a7pin', { autoAlpha: 0, scale: 3 }, { autoAlpha: 1, scale: 1, duration: 3 * F, stagger: .07, immediateRender: false }, H[5] + .05); hidden('#a7-500');
tl.fromTo('#a7-500', { autoAlpha: 0, scale: 1.5 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.nearly - .04); shake(t.nearly + .1, 14);
// the duck: exactly 17 frames, then the furnace
hidden('#a7-duck', '#a7-17', '#a7-furn', '#a7-flab'); on('#a7-duck', H[6]); off('#a7-duck', H[6] + 17 * F);
pop('#a7-17', H[6] + 17 * F); off('#a7-17', t.furnace - .06);
tl.fromTo('#a7-furn', { autoAlpha: 0, y: 500 }, { autoAlpha: 1, y: 0, duration: .2, ease: 'back.out(1.4)', immediateRender: false }, t.furnace - .06); pop('#a7-flab', t.furnace, { scale: 1.15 });
for (let k = 0; k < 14; k++) tl.set('#a7-furn .glow', { opacity: k % 2 ? .55 : 1 }, t.furnace + k * .07);
tl.fromTo('#a7-furn img', { scale: 1 }, { scale: 1.12, duration: H[7] - t.furnace, ease: 'none', immediateRender: false }, t.furnace);
tl.fromTo('#a7-mon .bar i', { width: '96%' }, { width: '100%', duration: .3, immediateRender: false }, H[7] + .1);
// 5. blackout on the final hit: Doom's eye, "150 MINUTES.", $19 popcorn, the tweet. The HUD dies with the lights.
off('#hud', t.black); off('#hudlab', t.black); off('#fgL', t.black); hidden('#a7-150b', '#a7-pop', '#a7-price', '#a7-tw');
tl.fromTo('#a7-face', { autoAlpha: 0 }, { autoAlpha: 1, duration: .12, immediateRender: false }, t.black + .02);
tl.fromTo('#a7-glow', { opacity: .4, scale: .8 }, { opacity: 1, scale: 1.15, duration: .7, yoyo: true, repeat: Math.floor((t.end - t.black) / .7), ease: 'sine.inOut', immediateRender: false }, t.black + .3);
tl.fromTo('#a7-150b', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: 5 * F, ease: 'back.out(1.7)', immediateRender: false }, t.black + .45);
tl.to('#a7-150b', { autoAlpha: .3, y: 50, scale: .6, duration: .3 }, t.d19 - .1);
pop('#a7-pop', t.d19 - .05, { y: 300 }); pop('#a7-price', t.d19 + .15); tl.to('#a7-price', { rotation: 4, duration: .3, yoyo: true, repeat: 5 }, t.d19 + .4);
tl.fromTo('#a7-tw', { autoAlpha: 0, y: 200 }, { autoAlpha: 1, y: 0, duration: .22, ease: 'back.out(1.6)', immediateRender: false }, t.tweet);
tl.to('#a7-face', { y: -20, scale: 1.6, duration: t.end - t.black, ease: 'none' }, t.black);
'''

def hud(t):
    return []

def cues(t):
    H = [t[k] for k in ('firing', 'private', 'rolled', 'parked', 'threw', 'n10', 'n17', 'finished')]
    c = [('whoosh', t['start'] - .1, .45), ('whoosh', t['look'] - .15, .5), ('metal', t['look'] + .1, .3), ('slap', t['premium'] - .04, .55), ('whoosh2', t['july'] - .1, .4),
         ('metal', t['five'] - .04, .7), ('rocket', t['teasers'] - .15, .8), ('choir', t['teasers'], .55), ('impact', t['billion'], .45), ('tear', t['billion'] + .2, .4),
         ('rocket', t['n563'] - .15, .8), ('impact', t['hours'], .45), ('glass', t['shattering'] - .02, .8), ('sub', t['shattering'], .8), ('choir', t['record'] - .3, .5),
         ('whoosh', t['l43'] - .15, .5), ('impact', t['december'], .5), ('sub', t['december'], .6), ('slap', t['head'], .45), ('throat', t['dune'] - .2, .7)]
    c += [('slap', t['dune'] + .35 + i * .18, .3, -.4) for i in range(5)]
    c += [('metal', t['locked'] + .05, .6), ('metal', t['forced'] - .02, .95), ('sub', t['forced'], .6), ('whoosh2', t['forced'] + .5, .4), ('choir', t['infinity'] - .2, .55),
          ('tear', t['infinity'] + .05, .35), ('cheer', t['after'] - .1, .55), ('impact', t['after'] - .06, .4)]
    c += [('shutter', t['after'] + .25 + j * .45, .4) for j in range(6)]
    c += [('metal', t['squeezed'] + .45, .75), ('impact', t['two'] - .04, .7), ('sub', t['two'] - .04, 1.0), ('rewind', t['l44'] - .02, .8)]
    for h in H: c += [('taiko', h - .03, 1.0), ('sub', h - .02, .45)]
    c += [('choir', t['l44'], .5), ('whoosh', H[0] + .3, .4), ('metal', H[0] + 1.1, .5), ('slap', H[1] + .2, .4), ('beep:900:0.15', H[2] + .3, .2), ('whoosh2', H[3] + .05, .45),
          ('slap', H[4] + .1, .3), ('whoosh2', H[5] + .1, .45), ('metal', t['nearly'] - .02, .6), ('duck', H[6] + .02, .7), ('impact', t['furnace'] - .05, .4),
          ('beep:1320:0.2', H[7] + .35, .3), ('impact', t['black'] - .02, .7), ('sub', t['black'] - .02, 1.0),
          ('slap', t['d19'] - .05, .35), ('beep:1760:0.05', t['tweet'] + .02, .25)]
    return c

def music(t, M):
    M.groove(t['start'], t['l44'] - .1, .92); M.ev(t['start'], 'drum_kit', 'crash_left', 2.0, .8, -.3, .7)
    for k in ('premium', 'five', 'billion', 'hours', 'shattering', 'december', 'locked', 'forced', 'after'): M.stab(t[k], .8)
    for p in ('D3', 'A3', 'D4', 'F#4'): M.ev(t['teasers'], 'horn', p, 2.2, .7, 0, .65); M.ev(t['n563'], 'horn', p, 2.2, .75, 0, .65)
    M.ev(t['shattering'], 'trumpet', 'D5', 1.4, .8, .2, .6); M.ev(t['shattering'], 'trombone', 'D2', 1.6, .85, 0, .8)
    M.ev(t['dune'], 'contrabass', 'D1', 4, .45, 0, .7); M.ev(t['dune'], 'gong', None, None, .5, 0, .5)
    for p in ('D3', 'F3', 'A3'): M.ev(t['infinity'], 'horn', p, 2.0, .7, 0, .6)
    M.hit(t['two'] - .04, 1.0); M.ev(t['two'] - .04, 'drum_kit', 'crash_right', 2.5, .9, .3, .8)
    for p in ('D3', 'A3'): M.ev(t['l44'], 'horn', p, t['black'] - t['l44'], .45, 0, .5)
    M.ev(t['l44'], 'violins_trem', 'D5', t['black'] - t['l44'], .3, .3, .45); M.ev(t['l44'], 'contrabass', 'D2', t['black'] - t['l44'], .4, 0, .6)
    for k in ('firing', 'private', 'rolled', 'parked', 'threw', 'n10', 'n17', 'finished'): M.ev(t[k] - .02, 'timpani', 'D2', 1.0, .9, 0, .8); M.ev(t[k] - .02, 'gran_cassa', None, None, .8, 0, .6)
    for p in ('D3', 'A3', 'D4', 'F4'): M.ev(t['finished'], 'horn', p, t['black'] - t['finished'], .8, 0, .7)
    M.ev(t['finished'], 'trombone', 'D2', t['black'] - t['finished'], .8, 0, .8)

def silences(t):
    return [(t['black'] + .22, .45)]   # dead silence on the blackout, everything muted (room tone too); the voice carries on
