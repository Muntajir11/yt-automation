# Act 2 (lines 15-19): three franchise trains and the writers laying track, the Frankenstein Draft, the baseball cards,
# the interrogation room and the 1-actor rule (loop 1 paid), the livestream countdown with Feige (cap 1.60).
import os
import numpy as np
ID = 'a2'
PLATE_SPECS = [('a2_rail.jpg', 'a2_rail.jpg', .42, 3), ('a2_board.jpg', 'a2_board.jpg', .5, 4), ('a2_cork.jpg', 'a2_cork.jpg', .55, 2.5),
               ('a2_inter.jpg', 'a2_inter.jpg', .45, 3), ('a2_rv.jpg', 'a2_rv.jpg', .5, 3), ('a2_control.jpg', 'a2_control.jpg', .5, 4)]
SOUNDS = {'a2horn': {'file': 'a2_horn.mp3', 'dur': 2.2}, 'a2train': {'file': 'a2_trainpass.mp3', 'start': 31.5, 'dur': 4.5},
          'a2flick': {'file': 'a2_flick.mp3'}, 'a2stamp': {'file': 'a1_stamp.mp3', 'dur': .5}, 'a2stampS': {'file': 'a1_stamp.mp3', 'dur': .16}, 'a2chime': {'file': 'a2_chime.mp3', 'start': 12.9, 'dur': 3.2},
          'a2pol': {'file': 'a2_polaroid.mp3', 'dur': 2.0}, 'a2tack': {'file': 'a2_tack.mp3', 'start': .4, 'dur': .6}}

def times(W, L, LE, END):
    return dict(
        s=L(15) - .02, stephen=W(15, 'stephen'), mcfeely=W(15, 'mcfeely'), michael=W(15, 'michael'), secret=W(15, 'secret'), loose=W(15, 'loose'),
        joe=W(15, 'joe'), three=W(15, 'three'), crashing=W(15, 'crashing'), other=W(15, 'other'), exc=W(15, 'except'), pages=W(15, 'pages'), written=W(15, 'written'),
        l16=L(16), suicide=W(16, 'suicide'), russos=W(16, 'russos'), tuesday=W(16, 'tuesday'), last=W(16, 'last'), early=W(16, 'early'), bloated=W(16, 'bloated'),
        repetitive=W(16, 'repetitive'), frank=W(16, 'frankenstein'),
        l17=L(17), physical=W(17, 'physical'), baseball=W(17, 'baseball'), cards=W(17, 'cards'), every=W(17, 'every'), character=W(17, 'character'),
        franchise=W(17, 'franchise'), writers=W(17, 'writers'), even=W(17, 'even'), infinity=W(17, 'infinity'), theaters=W(17, 'theaters'),
        endgame=W(17, 'endgame'), finished=W(17, 'finished'), le17=LE(17), because_e=W(18, 'because', end=True),
        l18=L(18), holland=W(18, 'holland'), ruffalo=W(18, 'ruffalo'), golden=W(18, 'golden'), marvel=W(18, 'marvel'), enforced=W(18, 'enforced'),
        lockdown=W(18, 'lockdown'), on=W(18, 'on'), only=W(18, 'only'), trusted=W(18, 'trusted'), robert=W(18, 'robert'), jr=W(18, 'jr'),
        everyone=W(18, 'everyone'), fake=W(18, 'fake'), surprised=W(18, 'surprised'),
        l19=L(19), march=W(19, 'march'), n27=W(19, '27'), almost=W(19, 'almost'), allowed=W(19, 'allowed'), so=W(19, 'so'), easy=W(19, 'easy'),
        forced=W(19, 'forced'), furniture=W(19, 'furniture'), five=W(19, '5'), half=W(19, 'half'),
        end=L(20) - .02)

g = np.random.default_rng(1502)
PLATES = ''.join(f'<img class="plate" id="a2-p-{n}" src="assets/plates/a2_{n}.jpg" alt="">' for n in ('rail', 'board', 'cork', 'inter', 'rv', 'control'))

def torn(n=24, jag=10, seed=1):
    r = np.random.default_rng(seed); top = [(i / n * 100, r.uniform(0, jag / 6)) for i in range(n + 1)]; bot = [(100 - i / n * 100, 100 - r.uniform(0, jag / 6)) for i in range(n + 1)]
    return 'polygon(' + ','.join(f'{x:.1f}% {y:.1f}%' for x, y in top + bot) + ')'

# 1. trains: each a wrapper (moves) with the photo (jitters) and a glowing label
TRAINS = ''.join(f'<div class="a2tr" id="a2-t{k}" style="left:{x}px;top:{y}px;width:{w}px;--c:{c}"><img id="a2-ti{k}" src="assets/props/a2_train{k}.png" style="{"transform:scaleX(-1)" if flip else ""}" alt="">'
                 f'<div class="a2lab" style="{lab}">{name}</div></div>'
                 for k, x, y, w, c, name, flip, lab in [('C', 520, 250, 470, '#ff5a4f', 'FOX X-MEN', True, 'left:60px;top:-58px'),
                                                       ('A', 150, 480, 820, '#4f9dff', 'AVENGERS', False, 'right:40px;top:-70px'),
                                                       ('B', 990, 430, 860, '#3dff9a', 'FANTASTIC FOUR', True, 'left:40px;top:-20px')])
TIES = ''.join(f'<div class="a2tie" id="a2-tie{i}" style="left:{640 + i * 92}px;top:{835 + (i % 2) * 10}px;--r:{g.uniform(-6, 6):.1f}deg"></div>' for i in range(8))
SPARK = ''.join(f'<i class="a2sk" id="a2-sk{i}" style="--a:{a}deg;--l:{l}px"></i>' for i, (a, l) in enumerate(zip(range(0, 360, 30), [120, 70, 150, 90, 130, 60, 140, 80, 110, 75, 160, 95])))
# 2. the Frankenstein Draft: a cut-paper monster made of stitched script pages
LINES = ''.join(f'<rect x="88" y="{150 + i * 16}" width="{124 - (i % 3) * 22}" height="5" fill="#2f5a22" opacity=".55"/>' for i in range(8))
FRANK = ('<svg viewBox="0 0 300 450" class="a2fk">'
         '<g id="a2-fkL"><rect x="98" y="290" width="44" height="128" fill="#7db85b" stroke="#24401a" stroke-width="4"/><rect x="88" y="410" width="62" height="26" fill="#22261f"/></g>'
         '<g id="a2-fkR"><rect x="160" y="290" width="44" height="128" fill="#7db85b" stroke="#24401a" stroke-width="4"/><rect x="152" y="410" width="62" height="26" fill="#22261f"/></g>'
         '<rect x="70" y="128" width="164" height="172" fill="#a6d684" stroke="#24401a" stroke-width="4"/>' + LINES +
         '<path d="M70 210 H234 M150 128 V300" stroke="#1d2a17" stroke-width="3" stroke-dasharray="9 7"/>'
         '<text x="152" y="290" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="15" fill="#1d2a17">FINAL_v47</text>'
         '<rect x="6" y="140" width="70" height="30" fill="#8cc56a" stroke="#24401a" stroke-width="4"/><rect x="6" y="186" width="70" height="30" fill="#8cc56a" stroke="#24401a" stroke-width="4"/>'
         '<rect x="96" y="22" width="112" height="106" fill="#8cc56a" stroke="#24401a" stroke-width="4"/><rect x="90" y="12" width="124" height="26" fill="#1f2a1a"/>'
         '<rect x="78" y="76" width="18" height="16" fill="#9aa0a6"/><rect x="208" y="76" width="18" height="16" fill="#9aa0a6"/>'
         '<rect x="118" y="62" width="18" height="12" fill="#111"/><rect x="166" y="62" width="18" height="12" fill="#111"/>'
         '<path d="M120 104 L132 98 L144 104 L156 98 L168 104 L180 98" stroke="#111" stroke-width="4" fill="none"/>'
         '<path d="M104 46 H200" stroke="#1d2a17" stroke-width="3" stroke-dasharray="8 6"/></svg>')
EXTRA = ''.join(f'<div class="a2xp" id="a2-xp{i}" style="left:{x}px;top:{y}px;--r:{r}deg">{txt}</div>'
                for i, (x, y, r, txt) in enumerate([(-40, 150, -14, 'SCENE 12'), (190, 190, 10, 'SCENE 12<br>(AGAIN)'), (60, 300, -6, 'SCENE 12<br>(AGAIN?)')]))
# 3. baseball cards (stickers on a card template)
CARDS = [('stewart', 'PATRICK STEWART', 'HP: 90', '#d8442f'), ('tatum', 'CHANNING TATUM', 'GAMBIT', '#2b6fd6'), ('pascal', 'PEDRO PASCAL', 'STRETCHY', '#1e9a62'),
         ('mckellen', 'IAN McKELLEN', 'MAGNETO', '#7a3bc4'), ('hemsworth', 'CHRIS HEMSWORTH', 'THOR', '#d39a1c'), ('mackie', 'ANTHONY MACKIE', 'CAPTAIN AMERICA', '#c42a4a')]
CPOS = [(300, 110, -5), (650, 150, 4), (1000, 105, -3), (340, 560, 3), (690, 600, -4), (1040, 555, 5)]
CARDH = ''.join(f'<div class="a2cw" style="left:{x}px;top:{y}px;transform:rotate({r}deg)"><div class="a2card" id="a2-cd{i}" style="--c:{c}"><div class="nm">{n}</div>'
                f'<img src="assets/stickers/{k}.png" alt=""><div class="st">{s}</div><i class="pin"></i></div></div>' for i, ((k, n, s, c), (x, y, r)) in enumerate(zip(CARDS, CPOS)))
# 4. interrogation: 26 chairs, each holding a blacked-out page
CHAIRS = ''.join(f'<div class="a2ch" style="left:{x:.0f}px;top:{y}px;width:{w}px;z-index:{z}"><img src="assets/props/a3_chair.png" alt=""><i class="a2rp"></i></div>'
                 for x, y, w, z in [(250 + i * 112, 500, 92, 1) for i in range(13)] + [(200 + i * 122, 610, 118, 2) for i in range(13)])
GOLD = ('<svg viewBox="0 0 160 210" class="a2gold"><path d="M10 6 H120 L150 36 V204 H10 Z" fill="#f6c94b"/><path d="M120 6 V36 H150" fill="#d99f22"/>'
        + ''.join(f'<rect x="30" y="{60 + i * 22}" width="{90 - (i % 3) * 18}" height="8" fill="#b98012"/>' for i in range(6)) + '</svg>')
HEADS = ''.join('<i></i>' for _ in range(10))
STARS = ['rdj', 'hemsworth', 'kirby', 'mackie', 'stan', 'wright', 'rudd', 'wrussell', 'huerta', 'mossbachrach', 'liu', 'pugh', 'grammer', 'pullman', 'ramirez',
         'quinn', 'harbour', 'duke', 'johnkamen', 'hiddleston', 'stewart', 'mckellen', 'cumming', 'romijn', 'marsden', 'tatum', 'pascal']
ROW = ''.join(f'<img class="a2st" id="a2-st{i}" src="assets/stickers/{k}.png" style="left:{150 + i * 60}px" alt="">' for i, k in enumerate(STARS))

SCENES = f'''
<div class="sc" id="a2-rail">{TRAINS}
 <div class="a2sw" id="a2-sw"><small>THE OLD COMICS</small><b>SECRET<br>WARS</b><span>12 ISSUES OF EVERYONE<br>FIGHTING EVERYONE</span></div>
 <div class="tape" id="a2-loose" style="left:270px;top:560px;transform:rotate(-6deg)">&ldquo;LOOSE INSPIRATION&rdquo;</div>
 {TIES}
 <img class="stk" id="a2-mcf" src="assets/stickers/mcfeely.png" style="left:560px;top:600px;width:340px" alt="">
 <img class="stk" id="a2-wal" src="assets/stickers/waldron.png" style="left:1060px;top:600px;width:330px" alt="">
 <div class="plateN" id="a2-nmcf" style="left:420px;top:790px">STEPHEN McFEELY <b>(ENDGAME CO-WRITER)</b></div>
 <div class="plateN" id="a2-nwal" style="left:1010px;top:835px">MICHAEL WALDRON <b>(LOKI WRITER)</b></div>
 <img class="stk" id="a2-joe" src="assets/stickers/joerusso.png" style="left:1460px;top:330px;width:380px" alt="">
 <div class="a2bub" id="a2-bub">&ldquo;THREE GIANT FRANCHISES CRASHING INTO EACH OTHER&rdquo;<small>JOE RUSSO</small></div>
 <div class="a2spark" id="a2-spark"><b></b>{SPARK}</div>
</div>
<div class="sc" id="a2-room">
 <div class="a2polw"><div class="a2pol" id="a2-pol"><img src="assets/props/a2_room.jpg" alt=""><span>THE WRITERS&rsquo; ROOM (LAST TIME)</span></div></div>
 <div class="a2cal" id="a2-cal"><small>TODAY</small><b id="a2-day">MONDAY</b><span>TO DO: FILM A MOVIE<br>WITHOUT AN ENDING</span></div>
 <img class="stk" id="a2-joe2" src="assets/stickers/joerusso.png" style="left:30px;top:690px;width:340px" alt="">
 <img class="stk" id="a2-ant2" src="assets/stickers/anthonyrusso.png" style="left:310px;top:720px;width:330px" alt="">
 <div class="a2frk" id="a2-frk">{FRANK}{EXTRA}</div>
 <div class="a2fklab" id="a2-fklab">THE FRANKENSTEIN DRAFT</div>
</div>
<div class="sc" id="a2-cards">{CARDH}
 <div class="a2cw" style="left:1430px;top:170px;transform:rotate(6deg)"><div class="a2card a2q" id="a2-cd6"><div class="nm">CARD #28</div><b>?</b><div class="st">WHO IS THIS?</div><i class="pin"></i></div></div>
 <img class="stk" id="a2-mcf2" src="assets/stickers/mcfeely.png" style="left:20px;top:640px;width:330px" alt="">
 <div class="a2tix" id="a2-tix"><small>ADMIT ONE</small><b>INFINITY WAR</b><span>IN THEATERS &middot; 2018</span></div>
 <div class="a2idx" id="a2-idx"><b>ENDGAME SCRIPT</b><span>STATUS: ???</span><div class="stamp" id="a2-nf">NOT FINISHED</div></div>
</div>
<div class="sc" id="a2-inter"><div class="a2spot"></div><div class="a2dw" id="a2-dw" data-a="1"><b>&#9733;</b><span>TRAILER #1</span></div>{CHAIRS}
 <div class="a2fold" id="a2-fh" style="left:150px;top:190px">TOM HOLLAND <b>(SPIDER-MAN)</b><span>SPOILER RISK: HIGH</span><div class="a2ops" id="a2-os1">OPSEC: GOOD BOY</div></div>
 <div class="a2fold" id="a2-fr" style="left:1150px;top:190px">MARK RUFFALO <b>(HULK)</b><span>SPOILER RISK: HIGH</span><div class="a2ops" id="a2-os2">OPSEC: GOOD BOY</div></div>
 <img class="prop" id="a2-dog" src="assets/props/a2_dog.png" style="left:820px;top:330px;width:290px;z-index:8" alt="">
 <div class="tape" id="a2-dogtag" style="z-index:9;left:760px;top:640px;transform:rotate(-4deg)">HEAD OF SECURITY</div>
 <div class="a2pg" id="a2-bigpg"><p class="sl">INT. ████████ &mdash; NIGHT</p><p>LINE 1: WATCH OUT! <span>[REDACTED EXPLODES]</span></p><p>██████ ███ ████████ ███.</p><p>LINE 2: ████████████!</p><p>██ ████ ██████ ███████ ██.</p>
  <div class="stamp a2stp" id="a2-sp0" style="left:430px;top:230px;transform:rotate(-10deg)">CLASSIFIED</div><div class="stamp a2stp" id="a2-sp1" style="left:30px;top:270px;transform:rotate(6deg)">REDACTED</div>
  <div class="stamp a2stp" id="a2-sp2" style="left:520px;top:400px;transform:rotate(-4deg)">EYES ONLY</div></div>
 <div class="a2one" id="a2-onelab">ONLY <b>1</b> ACTOR</div>
</div>
<div class="sc" id="a2-trailer">
 <div class="tape" id="a2-door" style="left:1080px;top:270px;transform:rotate(3deg)">TRAILER #1 &middot; DO NOT DISTURB</div>
 <div class="stk" id="a2-rdj" style="left:620px;top:140px;width:470px"><img class="a2robe" src="assets/props/a2_robe.png" alt=""><img class="a2head" src="assets/stickers/rdj.png" alt=""></div>
 {GOLD}
 <div class="a2oc" id="a2-oc"><div class="hd">{HEADS}</div><b>1 ACTOR ALLOWED TO READ</b></div>
 <div class="solved" id="a2-solved" style="left:150px;top:600px">MYSTERY 1/3 SOLVED</div>
 <div class="a2fake" style="left:1150px;top:520px"><img class="stk" id="a2-f0" src="assets/stickers/hemsworth.png" alt=""><div class="a2fp" id="a2-fp0">FAKE SCENE #4</div></div>
 <div class="a2fake" style="left:1350px;top:600px"><img class="stk" id="a2-f1" src="assets/stickers/pugh.png" alt=""><div class="a2fp" id="a2-fp1">FAKE SCENE #9</div></div>
 <div class="a2fake" style="left:1550px;top:540px"><img class="stk" id="a2-f2" src="assets/stickers/rudd.png" alt=""><div class="a2fp" id="a2-fp2">FAKE SCENE #2</div></div>
</div>
<div class="sc" id="a2-count">
 <div class="a2mon" id="a2-mon"><div class="top"><i></i>LIVESTREAM &middot; CAST ANNOUNCEMENT</div><div class="date" id="a2-date">MARCH 26, 2025</div>
  <div class="cd" id="a2-cd">00:00:09</div><img id="a2-mchair" src="assets/props/a3_chair.png" alt=""><div class="lv" id="a2-live">&#9679; LIVE</div></div>
 {ROW}<div class="tape" id="a2-nar" style="left:520px;top:860px;transform:rotate(-2deg)">NOT ALLOWED TO READ THE SCRIPT</div>
 <div class="stk" id="a2-feige" style="left:20px;top:420px;width:430px"><img src="assets/stickers/feige2.png" style="width:100%;display:block" alt=""><img id="a2-fcap" src="assets/stickers/feige2_cap.png" style="position:absolute;left:0;top:0;width:100%;transform-origin:48.9% 24.8%;transform:scale(1.6)" alt=""></div>
</div>
'''
CAPS = '''<div class="cap" id="a2-c2" style="left:120px;right:auto;bottom:120px;font-size:100px"><em>EXCEPT&hellip;</em></div>
<div class="cap" id="a2-c4">NO ENDING?</div><div class="cap" id="a2-c5"><b>PHYSICAL</b> CARDS</div>
<div class="cap" id="a2-c6">TOTAL <em>LOCKDOWN</em></div><div class="cap" id="a2-c7">ACT <b>SURPRISED.</b></div>
<div class="cap" id="a2-c8"><i>THEREFORE</i></div><div class="cap" id="a2-c9">EMPTY <b>FURNITURE</b></div><div class="cap" id="a2-c10"><b>5&frac12;</b> HOURS</div>'''

CSS = f'''
.a2tr {{ position:absolute; }} .a2tr img {{ width:100%; display:block; filter:drop-shadow(0 0 26px var(--c)) drop-shadow(0 24px 22px rgba(0,0,0,.7)); }}
.a2lab {{ position:absolute; padding:4px 18px; background:var(--c); color:#0b0d10; font:700 52px/1.05 Oswald, sans-serif; letter-spacing:.04em; white-space:nowrap;
  box-shadow:0 0 30px var(--c), 0 10px 20px rgba(0,0,0,.5); }}
#a2-tC .a2lab {{ font-size:40px; }} #a2-tB .a2lab {{ font-size:44px; }}
.a2tie {{ z-index:4; position:absolute; width:150px; height:40px; border-radius:3px; transform:rotate(var(--r)); box-shadow:0 10px 12px rgba(0,0,0,.65), inset 0 0 0 2px rgba(40,22,8,.6); background:linear-gradient(180deg, rgba(255,220,170,.18), rgba(0,0,0,.25)), repeating-linear-gradient(90deg, #8a5a2e 0 9px, #7a4c24 9px 13px, #946436 13px 24px);
  }}
.a2spark {{ position:absolute; left:985px; top:700px; width:0; height:0; z-index:6; }}
.a2spark b {{ position:absolute; left:-150px; top:-150px; width:300px; height:300px; border-radius:50%; background:radial-gradient(circle, #fff 0%, #ffe9a0 18%, rgba(255,150,40,.75) 38%, rgba(255,90,20,0) 70%); mix-blend-mode:screen; }}
.a2sk {{ position:absolute; left:0; top:-3px; width:var(--l); height:6px; border-radius:3px; background:linear-gradient(90deg, #fff, #ffcf5a 40%, rgba(255,120,30,0)); transform-origin:0 50%; transform:rotate(var(--a)); }}
.a2sw {{ position:absolute; left:250px; top:150px; width:330px; height:440px; background:linear-gradient(160deg, #f2c230, #e2481f 70%); border:10px solid #111; padding:26px 20px;
  transform:rotate(-6deg); box-shadow:0 26px 40px rgba(0,0,0,.7); text-align:center; }}
.a2sw small {{ display:block; font:700 20px 'JetBrains Mono', monospace; color:#111; letter-spacing:.12em; }}
.a2sw b {{ display:block; margin-top:30px; font:700 104px/.9 Oswald, sans-serif; color:#fff; text-shadow:6px 6px 0 #111; letter-spacing:.02em; }}
.a2sw span {{ display:block; margin-top:40px; font:700 22px/1.2 Oswald, sans-serif; color:#111; }}
.a2bub {{ position:absolute; left:1040px; top:180px; width:420px; padding:22px 26px; background:#fff; border-radius:26px; font:700 34px/1.1 Oswald, sans-serif; color:#111;
  box-shadow:0 16px 30px rgba(0,0,0,.6); }}
.a2bub small {{ display:block; margin-top:10px; font:700 20px 'JetBrains Mono', monospace; color:#6b2522; letter-spacing:.1em; }}
.a2bub:after {{ content:''; position:absolute; right:-30px; top:120px; border:24px solid transparent; border-left:40px solid #fff; }}
.a2polw {{ position:absolute; left:250px; top:70px; transform:rotate(-4deg); }}
.a2pol {{ width:860px; background:#f7f5ef; padding:30px 30px 110px; box-shadow:0 30px 60px rgba(0,0,0,.7); }}
.a2pol img {{ width:100%; display:block; filter:sepia(.35) contrast(1.05) saturate(.8); }}
.a2pol span {{ position:absolute; right:40px; bottom:30px; font:700 46px Oswald, sans-serif; color:#2a2a2a; }}
.a2cal {{ position:absolute; left:1180px; top:280px; width:330px; background:#fff; text-align:center; box-shadow:0 20px 30px rgba(0,0,0,.6); transform:rotate(4deg); }}
.a2cal small {{ display:block; background:var(--red); color:#fff; font:700 30px/52px Oswald, sans-serif; letter-spacing:.2em; }}
.a2cal b {{ display:block; font:700 74px/1.3 Oswald, sans-serif; color:#111; }}
.a2cal span {{ display:block; padding:0 14px 18px; font:700 20px/1.25 'JetBrains Mono', monospace; color:#6b2522; }}
.a2frk {{ position:absolute; left:1240px; top:500px; width:300px; height:450px; }}
.a2fk {{ width:300px; height:450px; display:block; filter:drop-shadow(0 20px 18px rgba(0,0,0,.6)); }}
.a2xp {{ position:absolute; width:120px; padding:8px 6px; background:#f1ece0; border:2px dashed #2d4a22; font:700 17px/1.1 'Courier New', monospace; color:#222; text-align:center;
  transform:rotate(var(--r)); }}
.a2fklab {{ position:absolute; left:690px; top:440px; padding:8px 20px; background:#7db85b; border:4px dashed #1d2a17; font:700 50px Oswald, sans-serif; color:#10160c;
  white-space:nowrap; box-shadow:0 12px 22px rgba(0,0,0,.6); }}
.a2cw {{ position:absolute; }}
.a2card {{ width:300px; height:420px; background:var(--c); border:10px solid #f4efe3; border-radius:14px; padding:10px; box-shadow:0 22px 30px rgba(0,0,0,.65); position:relative; }}
.a2card .nm {{ background:#111; color:#fff; font:700 26px/40px Oswald, sans-serif; text-align:center; letter-spacing:.02em; }}
.a2card img {{ width:100%; height:274px; object-fit:cover; object-position:50% 20%; display:block; background:rgba(255,255,255,.22); }}
.a2card .st {{ margin-top:8px; background:#fff; color:#111; font:700 30px/44px Oswald, sans-serif; text-align:center; }}
.a2card .pin {{ position:absolute; left:50%; top:-14px; width:26px; height:26px; margin-left:-13px; border-radius:50%; background:radial-gradient(circle at 35% 35%, #ff8a80, #c62828);
  box-shadow:0 4px 6px rgba(0,0,0,.6); }}
.a2q {{ --c:#3a3f47; width:240px; height:330px; }} .a2q b {{ display:block; height:208px; font:700 170px/208px Oswald, sans-serif; color:#d0d4da; text-align:center; }}
.a2q .st {{ font-size:24px; }}
.a2tix {{ position:absolute; left:1320px; top:690px; width:400px; padding:18px 24px; background:#f2d36b; border:4px dashed #7a5a12; text-align:center; transform:rotate(-5deg);
  box-shadow:0 18px 28px rgba(0,0,0,.6); }}
.a2tix small {{ display:block; font:700 20px 'JetBrains Mono', monospace; color:#6b4a12; letter-spacing:.2em; }}
.a2tix b {{ display:block; font:700 58px/1.05 Oswald, sans-serif; color:#2a1a05; }} .a2tix span {{ font:700 24px Oswald, sans-serif; color:#2a1a05; }}
.a2idx {{ position:absolute; left:1290px; top:560px; width:460px; height:300px; padding:30px; background:#fbfaf5;
  background-image:repeating-linear-gradient(180deg, rgba(0,0,0,0) 0 46px, rgba(80,120,200,.35) 46px 48px); box-shadow:0 22px 34px rgba(0,0,0,.65); transform:rotate(3deg); }}
.a2idx b {{ display:block; font:700 54px Oswald, sans-serif; color:#111; }} .a2idx span {{ display:block; margin-top:10px; font:700 34px 'JetBrains Mono', monospace; color:#444; }}
#a2-nf {{ left:40px; top:160px; font-size:62px; border-width:9px; transform:rotate(-8deg); }}
.a2spot {{ position:absolute; left:460px; top:-60px; width:1000px; height:1200px; background:radial-gradient(ellipse at 50% 70%, rgba(255,246,220,.32), rgba(255,246,220,0) 60%);
  clip-path:polygon(42% 0, 58% 0, 100% 100%, 0 100%); mix-blend-mode:screen; }}
.a2dw {{ position:absolute; left:905px; top:330px; width:110px; height:170px; background:linear-gradient(180deg, #ffe9a8, #ffb84a); border:6px solid #5a3c1e; box-shadow:0 0 60px 20px rgba(255,200,90,.55); text-align:center; }}
.a2dw b {{ display:block; margin-top:20px; font:700 50px/1 Oswald, sans-serif; color:#8a4b00; }} .a2dw span {{ display:block; font:700 15px 'JetBrains Mono', monospace; color:#5a3c1e; }}
.a2ch {{ position:absolute; }} .a2ch img {{ width:100%; display:block; filter:brightness(.55) drop-shadow(0 12px 10px rgba(0,0,0,.6)); }}
.a2rp {{ position:absolute; left:18%; top:30%; width:64%; height:28%; background:#f1ece0 repeating-linear-gradient(180deg, #f1ece0 0 3px, #111 3px 7px); background-clip:content-box;
  padding:4px; transform:rotate(-8deg); box-shadow:0 4px 6px rgba(0,0,0,.5); }}
.a2fold {{ z-index:10; position:absolute; width:600px; padding:26px 28px 70px; background:#d9b56e; border-radius:0 14px 6px 6px; font:700 40px/1.05 Oswald, sans-serif; color:#2a1a05;
  box-shadow:0 22px 30px rgba(0,0,0,.6); }}
.a2fold b {{ color:#7a2e12; }} .a2fold span {{ display:block; margin-top:8px; font:700 22px 'JetBrains Mono', monospace; color:#5a3a10; }}
.a2ops {{ position:absolute; left:220px; top:118px; padding:6px 16px; border:6px solid var(--red); color:var(--red); font:700 34px Oswald, sans-serif; transform:rotate(-7deg);
  white-space:nowrap; background:rgba(255,240,220,.5); }}
.a2pg {{ z-index:10; position:absolute; left:560px; top:250px; width:800px; height:470px; background:#f6f2e8; padding:60px 64px; box-shadow:0 30px 60px rgba(0,0,0,.75); transform:rotate(-2deg); }}
.a2pg p {{ font:400 30px/1.5 'Courier New', monospace; color:#222; margin-bottom:12px; }} .a2pg .sl {{ font-weight:700; }} .a2pg span {{ background:#111; color:#f6f2e8; padding:0 6px; }}
.a2stp {{ font-size:66px; border-width:9px; padding:6px 22px; }}
.a2one {{ position:absolute; left:0; right:0; top:150px; text-align:center; font:700 96px/1 Oswald, sans-serif; color:#ffd24a; text-shadow:0 6px 0 #000, 0 0 40px rgba(255,200,60,.6); }}
.a2one b {{ font-size:170px; }}
#a2-rdj {{ height:820px; }} #a2-rdj .a2robe {{ position:absolute; left:40px; top:330px; width:390px; }} #a2-rdj .a2head {{ position:absolute; left:0; top:0; width:470px; }}
.a2gold {{ position:absolute; left:930px; top:470px; width:250px; height:330px; filter:drop-shadow(0 0 40px rgba(255,205,80,.9)); transform:rotate(-12deg); }}
.a2oc {{ position:absolute; left:120px; top:560px; width:520px; height:300px; background:#0c0e12; border:6px solid #ffd24a; box-shadow:0 20px 40px rgba(0,0,0,.7); padding:24px; text-align:center; }}
.a2oc .hd {{ display:grid; grid-template-columns:repeat(5, 1fr); gap:10px; margin-bottom:22px; }}
.a2oc .hd i {{ display:block; height:64px; border-radius:50% 50% 12px 12px; background:#2a2f37; }} .a2oc .hd i:first-child {{ background:#ffd24a; }}
.a2oc b {{ font:700 48px/1 Oswald, sans-serif; color:#ffd24a; }}
.a2fake {{ position:absolute; width:250px; }} .a2fake .stk {{ position:relative; width:100%; display:block; }}
.a2fp {{ position:absolute; left:20px; top:200px; width:210px; padding:16px 8px; background:#f6f2e8; font:700 26px/1.1 'Courier New', monospace; color:#b3261e; text-align:center;
  box-shadow:0 10px 18px rgba(0,0,0,.6); transform:rotate(-6deg); border-top:8px solid #b3261e; }}
.a2mon {{ position:absolute; left:360px; top:90px; width:1200px; height:600px; background:#05070a; border:20px solid #1c1f25; border-radius:16px; overflow:hidden;
  box-shadow:0 0 0 2px #2c3038, 0 40px 90px rgba(0,0,0,.8); text-align:center; }}
.a2mon .top {{ margin-top:30px; font:700 30px 'JetBrains Mono', monospace; color:#cfd6de; letter-spacing:.08em; }}
.a2mon .top i {{ display:inline-block; width:20px; height:20px; border-radius:50%; background:#ff3b30; margin-right:14px; }}
.a2mon .date {{ margin-top:30px; font:700 120px/1 Oswald, sans-serif; color:#fff; }}
.a2mon .cd {{ margin-top:30px; font:700 150px/1 'JetBrains Mono', monospace; color:#ff4a3d; }}
#a2-mchair {{ position:absolute; left:440px; top:110px; width:300px; filter:brightness(.75) drop-shadow(0 20px 20px rgba(0,0,0,.6)); }}
.a2mon .lv {{ position:absolute; left:40px; top:24px; padding:4px 16px; background:#e5322d; color:#fff; font:700 34px Oswald, sans-serif; }}
.a2st {{ position:absolute; top:730px; width:100px; filter:drop-shadow(0 8px 10px rgba(0,0,0,.6)); }}
'''

JS = open(__file__.replace(os.path.basename(__file__), 'a23_fit.js'), encoding='utf8').read() + '''
const popR = (id, t0, rot = 0, from = {}) => tl.fromTo(id, { autoAlpha: 0, scale: 1.6, rotation: rot - 8, ...from }, { autoAlpha: 1, scale: 1, rotation: rot, x: 0, y: 0, duration: 7 * F, ease: 'back.out(2)', immediateRender: false }, t0);
shot('#a2-rail', '#a2-p-rail', t.s, t.l16 - .02); shot('#a2-room', '#a2-p-board', t.l16 - .02, t.l17 - .03); shot('#a2-cards', '#a2-p-cork', t.l17 - .03, t.l18 - .03);
shot('#a2-inter', '#a2-p-inter', t.l18 - .03, t.robert - .1); shot('#a2-trailer', '#a2-p-rv', t.robert - .1, t.l19 - .02); shot('#a2-count', '#a2-p-control', t.l19 - .02, t.end);
const FR = [[t.s, 1.0, 1.06], [t.stephen - .05, 1.3, 1.36, '38% 78%', -1.5], [t.michael - .05, 1.3, 1.36, '62% 78%', 1.5], [t.secret - .05, 1.12, 1.18, '40% 40%'],
  [t.joe - .05, 1.22, 1.28, '75% 30%', -1.5], [t.three - .05, 1.0, 1.08], [t.crashing - .05, 1.3, 1.42, '50% 75%', 2], [t.exc - .05, 1.55, 1.62, '45% 85%', -2],
  [t.pages - .05, 1.12, 1.18, '50% 70%'],
  [t.l16 - .02, 1.0, 1.04], [t.suicide - .25, 1.2, 1.25, '45% 40%', -1.5], [t.russos - .25, 1.0, 1.05], [t.last - .05, 1.18, 1.23, '80% 30%', 1.5],
  [t.early - .1, 1.1, 1.16, '70% 70%'], [t.bloated - .05, 1.3, 1.36, '72% 70%', -2], [t.frank - .1, 1.0, 1.06],
  [t.l17 - .03, 1.0, 1.05], [t.cards - .05, 1.3, 1.36, '22% 30%', -1.5], [t.character - .05, 1.28, 1.34, '55% 35%', 1.5], [t.writers - .05, 1.0, 1.05],
  [t.even - .05, 1.3, 1.36, '80% 45%', 2], [t.infinity - .05, 1.15, 1.2, '75% 70%'], [t.theaters - .05, 1.35, 1.42, '82% 72%', -1.5], [t.endgame - .05, 1.28, 1.34, '80% 62%', 1.5],
  [t.l18 - .03, 1.0, 1.05], [t.holland - .1, 1.22, 1.28, '20% 30%', -1.5], [t.ruffalo - .05, 1.22, 1.28, '80% 30%', 1.5], [t.golden - .1, 1.0, 1.06],
  [t.marvel - .05, 1.25, 1.32, '50% 45%', 2], [t.on - .05, 1.12, 1.16, '50% 45%'], [t.only - .05, 1.0, 1.8, '50% 38%'], [t.trusted - .05, 2.2, 3.6, '50% 38%'],
  [t.robert - .1, 1.0, 1.06], [t.jr + .1, 1.25, 1.32, '22% 78%', -1.5], [t.everyone - .05, 1.0, 1.05], [t.fake + .2, 1.25, 1.32, '78% 60%', 2],
  [t.l19 - .02, 1.0, 1.06], [t.march - .05, 1.28, 1.34, '50% 38%', -1.5], [t.n27 - .05, 1.0, 1.05], [t.almost - .05, 1.25, 1.3, '50% 75%', 1.5],
  [t.so - .05, 1.22, 1.28, '15% 62%', -1.5], [t.easy - .05, 1.0, 1.04], [t.forced - .05, 1.3, 1.36, '50% 40%', 1.5], [t.furniture - .05, 1.0, 1.05], [t.five - .05, 1.15, 1.2, '50% 50%', -1]];

// 1. three franchise trains race to one crossing while the writers lay script pages as track
flash(t.s + .02, .5); shake(t.s + .05, 14);
[['#a2-tA', -1100, 0], ['#a2-tB', 1100, 0], ['#a2-tC', 900, -120]].forEach(([id, dx, dy]) => {
  tl.fromTo(id, { x: dx, y: dy }, { x: dx * .12, y: dy * .12, duration: .6, ease: 'power3.out', immediateRender: false }, t.s);
  tl.to(id, { x: dx * .04, y: dy * .04, duration: t.crashing - t.s - .6, ease: 'power1.in' }, t.s + .6);
  tl.to(id, { x: 0, y: 0, duration: .16, ease: 'power4.in' }, t.crashing); });
hidden('#a2-rail .a2lab'); ['A', 'B', 'C'].forEach((k, i) => pop('#a2-t' + k + ' .a2lab', t.s + .62 + i * .1, { scale: 1.3 }));
// they barrel in: a hard rattle, a rocking chassis, and sparks at the crossing before the collision
['A', 'B', 'C'].forEach((k, i) => { jitter('#a2-ti' + k, t.s + i * .1, Math.round((t.crashing - t.s) * 24 * .85), 5, 6); jitter('#a2-ti' + k, t.crashing + .16, 14, 10, 8);
  for (let a = t.s + .6 + i * .07; a < t.crashing - .1; a += .22) tl.to('#a2-t' + k, { rotation: ((a * 7 | 0) % 2 ? 1 : -1) * (.6 + i * .2), duration: .22, ease: 'sine.inOut' }, a);
  tl.to('#a2-t' + k, { rotation: 0, duration: .12 }, t.crashing); });
hidden('#a2-spark'); for (let i = 0; i < 7; i++) { const a = t.crashing - 1.4 + i * .2; tl.set('#a2-spark', { autoAlpha: .8, scale: .25 + (i % 3) * .08, rotation: i * 40 }, a); tl.set('#a2-spark', { autoAlpha: 0 }, a + 2 * F); }
tl.fromTo('#a2-spark', { autoAlpha: 1, scale: .2, rotation: 0 }, { scale: 1.35, rotation: 25, duration: .14, ease: 'power3.out', immediateRender: false }, t.crashing + .16);
tl.to('#a2-spark', { autoAlpha: 0, scale: 1.7, duration: .55, ease: 'power2.in' }, t.crashing + .32);
shake(t.crashing + .16, 22); flash(t.crashing + .16, .4);
hidden('#a2-mcf', '#a2-wal', '#a2-nmcf', '#a2-nwal', '#a2-sw', '#a2-loose', '#a2-joe', '#a2-bub', '#a2-rail .a2tie');
slideIn('#a2-mcf', t.stephen - .1, 0, 500); on('#a2-mcf', t.stephen - .1); pop('#a2-nmcf', t.mcfeely, { y: 60 }); off('#a2-nmcf', t.michael - .08);
// the writers slap wooden planks down just ahead of the wheels, in turn, faster and faster
for (let i = 0; i < 8; i++) { const a = t.mcfeely + .2 + (t.crashing - .25 - t.mcfeely - .2) * Math.pow(i / 7, .8), who = a > t.michael && i % 2 ? '#a2-wal' : '#a2-mcf', d = who === '#a2-wal' ? -1 : 1;
  tl.fromTo('#a2-tie' + i, { autoAlpha: 0, y: -160, rotation: -30 * d }, { autoAlpha: 1, y: 0, rotation: 0, duration: .1, ease: 'power3.in', immediateRender: false }, a);
  tl.to(who, { y: 34, rotation: 9 * d, duration: .08, ease: 'power2.in' }, a - .02); tl.to(who, { y: 0, rotation: 0, duration: .16, ease: 'back.out(2)' }, a + .08); }
jitter('#a2-mcf', t.exc, 30, 7, 5); jitter('#a2-wal', t.exc + .05, 30, 7, 5);
slideIn('#a2-wal', t.michael - .1, 0, 500); on('#a2-wal', t.michael - .1); pop('#a2-nwal', t.michael + .3, { y: 60 }); off('#a2-nwal', t.secret - .05);

popR('#a2-sw', t.secret - .05, -6, { x: -300 }); popR('#a2-loose', t.loose - .05, -6);
slideIn('#a2-joe', t.joe - .15, 600); on('#a2-joe', t.joe - .15); bob('#a2-joe', t.joe + .1, t.crashing - .1, 3, .4); pop('#a2-bub', t.joe - .05, { x: 120 });
off('#a2-bub', t.crashing); off('#a2-sw', t.joe - .1); off('#a2-loose', t.joe - .1); off('#a2-joe', t.crashing);
whip(t.exc - .05, -1); cap('#a2-c2', t.exc, t.l16 - .05);
// 2. sudden calm: a polaroid of the writers' room, the Frankenstein Draft lumbers across the desk
flash(t.l16 - .02, .9);
tl.fromTo('#a2-pol', { y: -700, rotation: -18 }, { y: 0, rotation: 0, duration: .3, ease: 'back.out(1.3)', immediateRender: false }, t.l16);
hidden('#a2-cal', '#a2-joe2', '#a2-ant2', '#a2-frk', '#a2-fklab', '#a2-room .a2xp');
cap('#a2-c4', t.suicide - .15, t.russos - .3);
slideIn('#a2-joe2', t.russos - .2, -600); on('#a2-joe2', t.russos - .2); slideIn('#a2-ant2', t.russos - .05, -700); on('#a2-ant2', t.russos - .05);
bob('#a2-joe2', t.russos + .2, t.l17 - .2, 3, .5); bob('#a2-ant2', t.russos + .35, t.l17 - .2, 3, .44);
pop('#a2-cal', t.russos + .3, { y: -200 });
tl.to('#a2-cal', { rotationX: 90, duration: .08, ease: 'power2.in' }, t.tuesday - .12); tl.set('#a2-day', { textContent: 'TUESDAY' }, t.tuesday - .04);
tl.to('#a2-cal', { rotationX: 0, duration: .12, ease: 'back.out(2)' }, t.tuesday - .04); turn('#a2-joe2', t.tuesday + .1, 1); turn('#a2-ant2', t.tuesday + .15, -1);
tl.fromTo('#a2-frk', { autoAlpha: 0 }, { autoAlpha: 1, duration: .15, immediateRender: false }, t.early - .1); tl.fromTo('#a2-frk', { x: 220 }, { x: -100, duration: t.l17 - t.early, ease: 'none', immediateRender: false }, t.early - .1);
for (let i = 0; i * .3 < t.l17 - t.early; i++) { const a = t.early - .1 + i * .3;
  tl.to('#a2-fkL', { rotation: i % 2 ? 14 : -14, transformOrigin: '50% 0%', duration: .3, ease: 'sine.inOut' }, a); tl.to('#a2-fkR', { rotation: i % 2 ? -14 : 14, transformOrigin: '50% 0%', duration: .3, ease: 'sine.inOut' }, a);
  tl.to('#a2-frk', { y: i % 2 ? 0 : -14, rotation: i % 2 ? 3 : -3, duration: .3, ease: 'sine.inOut' }, a); }
tl.to('#a2-frk .a2fk', { scale: 1.3, transformOrigin: '50% 100%', duration: .25, ease: 'back.out(2)' }, t.bloated);
[0, 1, 2].forEach(i => popR('#a2-xp' + i, t.repetitive + i * .25, [-14, 10, -6][i]));
tl.fromTo('#a2-fklab', { autoAlpha: 0, scale: 2.2, rotation: -10 }, { autoAlpha: 1, scale: 1, rotation: -3, duration: .14, ease: 'power4.in', immediateRender: false }, t.frank - .1);
shake(t.frank + .05, 12);
// 3. baseball cards slapped onto the corkboard
whip(t.l17 - .03, 1); hidden('#a2-cards .a2card', '#a2-mcf2', '#a2-tix', '#a2-idx', '#a2-nf');
slideIn('#a2-mcf2', t.l17, -500); on('#a2-mcf2', t.l17); jitter('#a2-mcf2', t.physical, 30, 5, 4); bob('#a2-mcf2', t.physical + 1.3, t.l18 - .2, 4, .3);
[t.physical, t.baseball, t.cards, t.every, t.character, t.franchise].forEach((a, i) => {
  tl.fromTo('#a2-cd' + i, { autoAlpha: 0, scale: 1.25, x: -120, y: 110, rotation: -14 }, { autoAlpha: 1, scale: 1, x: 0, y: 0, rotation: 0, duration: .11, ease: 'power4.in', immediateRender: false }, a - .1);
  shake(a + .02, 6); });
cap('#a2-c5', t.physical + .05, t.cards - .1);
tl.fromTo('#a2-cd6', { autoAlpha: 0, scale: 1.5, x: 400, rotation: 25 }, { autoAlpha: 1, scale: 1, x: 0, rotation: 0, duration: .11, ease: 'power4.in', immediateRender: false }, t.even - .15);
tl.to('#a2-cd6', { rotation: 6, duration: .1, yoyo: true, repeat: 5 }, t.even + .1);
popR('#a2-tix', t.infinity - .05, -5, { x: 300 }); off('#a2-tix', t.endgame - .1);
popR('#a2-idx', t.endgame - .1, 3, { y: 300 });
tl.fromTo('#a2-nf', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .12, ease: 'power4.in', immediateRender: false }, t.finished - .1); shake(t.finished + .03, 14);
// 4. interrogation room: 26 chairs with blacked-out pages; then the camera rushes to the only actor allowed to read
flash(t.l18 - .03, .4); hidden('#a2-fh', '#a2-fr', '#a2-os1', '#a2-os2', '#a2-dog', '#a2-dogtag', '#a2-bigpg', '#a2-inter .a2stp', '#a2-onelab');
tl.fromTo('#a2-inter .a2ch', { y: -900 }, { y: 0, duration: .2, ease: 'power3.in', stagger: .025, immediateRender: false }, t.l18);
popR('#a2-fh', t.holland - .2, 0, { x: -300 }); popR('#a2-fr', t.ruffalo - .1, 0, { x: 300 });
pop('#a2-dog', t.golden - .1, { y: 300 }); popR('#a2-dogtag', t.golden + .05, -4); bob('#a2-dog', t.golden + .2, t.marvel - .1, 4, .3);
['#a2-os1', '#a2-os2'].forEach((s, i) => tl.fromTo(s, { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .12, ease: 'power4.in', immediateRender: false }, t.golden + .55 + i * .3));
off('#a2-fh', t.marvel - .05); off('#a2-fr', t.marvel - .05); off('#a2-dog', t.marvel - .05); off('#a2-dogtag', t.marvel - .05);
popR('#a2-bigpg', t.marvel - .05, -2, { y: 80, scale: 1.12 });
[t.enforced, t.lockdown - .1, t.on - .05].forEach((a, i) => { tl.fromTo('#a2-sp' + i, { autoAlpha: 0, scale: 2.6 }, { autoAlpha: 1, scale: 1, duration: .1, ease: 'power4.in', immediateRender: false }, a); shake(a + .1, 12); });
cap('#a2-c6', t.lockdown - .05, t.only - .1); off('#a2-bigpg', t.only - .05);
hidden('#a2-dw'); on('#a2-dw', t.only - .05); popR('#a2-onelab', t.only + .3); tl.to('#a2-onelab', { scale: .7, autoAlpha: 0, duration: .3 }, t.trusted - .05);
// 5. the luxury trailer: Downey in a bathrobe with the gold screenplay; loop 1 paid
flash(t.robert - .1, .8); shake(t.robert - .05, 14);
hidden('#a2-door', '#a2-oc', '#a2-solved', '#a2-trailer .a2fp', '#a2-f0', '#a2-f1', '#a2-f2');
slideIn('#a2-rdj', t.robert - .1, 0, 700); bob('#a2-rdj', t.robert + .2, t.l19 - .2, 2.5, .5); popR('#a2-door', t.robert + .2, 3);
tl.fromTo('#a2-trailer .a2gold', { scale: .9, rotation: -12 }, { scale: 1.05, rotation: -8, duration: .5, yoyo: true, repeat: 7, ease: 'sine.inOut', immediateRender: false }, t.robert);
popR('#a2-oc', t.jr - .05, 0, { x: -400 });
tl.fromTo('#a2-solved', { autoAlpha: 0, scale: 2.6, rotation: -20 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: .14, ease: 'power4.in', immediateRender: false }, t.jr + .35);
shake(t.jr + .5, 16); flash(t.jr + .5, .3); off('#a2-oc', t.surprised - .2); off('#a2-solved', t.surprised - .2);
[0, 1, 2].forEach(i => { slideIn('#a2-f' + i, t.everyone - .05 + i * .1, 0, 500); on('#a2-f' + i, t.everyone - .05 + i * .1); popR('#a2-fp' + i, t.fake - .1 + i * .15, -6, { y: -200 }); });
[0, 1, 2].forEach(i => { tl.to('#a2-f' + i, { scale: 1.12, y: -30, duration: .08, ease: 'power3.out' }, t.surprised - .1 + i * .06); tl.to('#a2-f' + i, { scale: 1, y: 0, duration: .25 }, t.surprised + .3 + i * .06); });
cap('#a2-c7', t.surprised - .15, t.l19 - .05);
// 6. smash to the livestream countdown; Feige (cap 1.60) pops into the corner
shake(t.l19, 18); flash(t.l19 - .02, .5); hidden('#a2-count .a2st', '#a2-nar', '#a2-feige', '#a2-mchair', '#a2-live');
cap('#a2-c8', t.l19, t.march - .1);
const cdN = 9; for (let i = 0; i <= cdN; i++) tl.set('#a2-cd', { textContent: '00:00:0' + (cdN - i) }, t.l19 + i * (t.forced - t.l19) / (cdN + 1));
tl.fromTo('#a2-date', { scale: 1.5 }, { scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.march - .05); shake(t.march + .1, 10);
tl.fromTo('#a2-count .a2st', { autoAlpha: 0, y: 200 }, { autoAlpha: 1, y: 0, duration: .12, ease: 'back.out(2)', stagger: 2 * F, immediateRender: false }, t.n27 - .1);
popR('#a2-nar', t.allowed - .1, -2); off('#a2-nar', t.furniture - .15); shake(t.allowed, 8);
slideIn('#a2-feige', t.so - .2, -600); on('#a2-feige', t.so - .2); bob('#a2-feige', t.so + .1, t.easy - .3, 3, .45); turn('#a2-feige', t.easy, 1); bob('#a2-feige', t.easy + .4, t.end - .2, 3, .45);
off('#a2-cd', t.forced - .02); on('#a2-live', t.forced - .02); pop('#a2-mchair', t.forced + .2, { y: -200 }); tl.to('#a2-date', { autoAlpha: 0, duration: .1 }, t.forced - .02);
cap('#a2-c9', t.furniture - .1, t.five - .1); cap('#a2-c10', t.five - .05, t.end);
__fitFrames(FR, t.end, '.sc[id^="a2-"]');
'''

def hud(t):
    return []

def cues(t):
    c = [('a2horn', t['s'] + .02, .75), ('a2train', t['s'] + .3, .7), ('impact', t['s'] + .05, .4), ('a2horn', t['three'] - .3, .45),
         ('sub', t['crashing'] + .16, .9), ('metal', t['crashing'] + .16, .6), ('glass', t['crashing'] + .18, .35), ('impact', t['crashing'] + .16, .5)]
    c += [('slap', t['mcfeely'] + .2 + i * (t['exc'] - t['mcfeely'] - .4) / 7 + .12, .45, (i - 3) * .15) for i in range(7)]
    c += [('whoosh', t['stephen'] - .15, .5), ('whoosh2', t['michael'] - .1, .45), ('slap', t['secret'], .55), ('tear', t['loose'], .5), ('whoosh', t['joe'] - .2, .45),
          ('whoosh', t['exc'] - .2, .6), ('marker', t['pages'], .4),
          ('a2pol', t['l16'] - .05, .8), ('whoosh2', t['russos'] - .2, .4), ('page', t['tuesday'] - .12, .6), ('page2', t['repetitive'], .45),
          ('page', t['repetitive'] + .3, .4), ('slap', t['frank'] - .05, .6), ('impact', t['frank'] - .05, .35), ('whoosh', t['l17'] - .2, .55)]
    c += [x for a in (t['physical'], t['baseball'], t['cards'], t['every'], t['character'], t['franchise']) for x in (('a2flick', a - .1, .8), ('slap', a, .6), ('a2tack', a + .05, .4))]
    c += [('a2flick', t['even'] - .15, .7), ('slap', t['even'] - .05, .5), ('tear', t['infinity'], .45), ('a2stampS', t['le17'] + .01, .8),   # a short thud in the 0.18 s gap between the lines, off the words
          
          ('flash', t['because_e'] + .02, .35), ('metal', t['because_e'] + .1, .4), ('slap', t['holland'] - .2, .5), ('slap', t['ruffalo'] - .1, .5), ('whoosh2', t['golden'] - .1, .45)]
    c += [('a2stamp', t['golden'] + .55 + i * .3, .7) for i in range(2)]
    c += [x for a in (t['enforced'], t['lockdown'] - .1, t['on'] - .05) for x in (('a2stamp', a + .02, 1.0), ('sub', a + .02, .5))]
    c += [('riser', t['only'] - .1, .55), ('whoosh', t['robert'] - .2, .6), ('glass', t['robert'] - .08, .35), ('slap', t['jr'] - .05, .45),
          ('a2stamp', t['jr'] + .37, .9), ('impact', t['jr'] + .4, .45), ('riffle', t['fake'] - .1, .5), ('shutter', t['surprised'] - .1, .4)]
    c += [('a2chime', t['l19'], .8), ('sub', t['l19'], .6), ('impact', t['march'], .4)]
    c += [('slap', t['n27'] + i * .25, .22, (i % 5 - 2) * .2) for i in range(6)]
    c += [('tear', t['allowed'] - .05, .5), ('whoosh2', t['so'] - .2, .45), ('beep:1320:0.25', t['forced'] - .02, .3), ('a2chime', t['forced'] - .05, .55)]
    c += [('beep:880:0.06', t['l19'] + i * (t['forced'] - t['l19']) / 10, .18) for i in range(10)]
    return c

def music(t, M):
    s, e = t['s'], t['l16'] - .05
    # the runaway drumline: 16th-note snare at 150 bpm, bass drum on the beat, toms into the near-crash
    i, x = 0, s
    while x < e:
        acc = i % 4 == 0
        M.ev(x, 'snare', 'on', .1, .5 if acc else .28, .1, .6 if acc else .42)
        if i % 4 == 0: M.ev(x, 'bass_drum', None, .4, .7, 0, .8)
        if i % 2 == 0: M.ev(x, 'contrabass_pizz', ['D2', 'D2', 'F2', 'G2'][(i // 8) % 4], .18, .62, 0, .8)
        i += 1; x += .1
    for k in range(8): M.ev(t['crashing'] - .8 + k * .1, 'drum_kit', f'tom_{1 + k // 2}', .3, .8, (k - 4) * .1, .7)
    M.stab(t['s'], .8); M.hit(t['crashing'] + .16, 1.0); M.ev(t['crashing'] + .16, 'drum_kit', 'crash_left', 2.0, .8, -.3, .7); M.stab(t['exc'], .75)
    # sudden calm: a lo-fi walking bass, lazy kit and soft vibraphone chords (through the cards)
    beat = 60 / 84; walk = ['D2', 'A2', 'C3', 'A2', 'G2', 'D3', 'C3', 'A2', 'F2', 'C3', 'E3', 'C3', 'G2', 'A2', 'C3', 'E3']; j, x = 0, t['l16']
    while x < t['l18'] - .3:
        M.ev(x, 'jazz_bass', walk[j % 16], beat * .9, .6, 0, .9)
        if j % 2 == 0: M.ev(x, 'drum_kit', 'kick_drum_left', .3, .5, 0, .6)
        else: M.ev(x, 'drum_kit', 'snare_2', .3, .35, 0, .45)
        M.ev(x + beat / 2, 'drum_kit', 'hi_hat_closed', .1, .18, .3, .3)
        if j % 4 == 0:
            for p in (['D3', 'F3', 'A3', 'C4', 'E4'] if (j // 4) % 2 == 0 else ['G3', 'B3', 'D4', 'F4']): M.ev(x, 'vibraphone', p, beat * 3.5, .3, (hash(p) % 3 - 1) * .2, .45)
        j += 1; x += beat
    for a in (t['physical'], t['cards'], t['character']): M.ev(a, 'marimba', 'D5', .3, .5, .2, .5)
    M.hit(t['le17'] + .01, .6)
    # the interrogation: low tension strings, three stamp hits, then a harp glissando into the trailer
    M.ev(t['l18'], 'contrabass', 'D2', t['robert'] - t['l18'], .3, 0, .6); M.ev(t['l18'], 'violins_trem', 'A4', t['robert'] - t['l18'], .18, .3, .3)
    for a in (t['enforced'], t['lockdown'] - .1, t['on'] - .05): M.hit(a, .85)
    M.ev(t['only'], 'violins_trem', 'D5', t['robert'] - t['only'], .3, .3, .4); M.swell(t['only'], t['robert'] - .1, ('D3', 'A3', 'D4'), 'horn', .45)
    sc = ['D3', 'E3', 'F#3', 'G3', 'A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5', 'E5', 'F#5', 'A5', 'D6']
    for k, p in enumerate(sc): M.ev(t['robert'] - .1 + k * .035, 'harp', p, 1.5, .55, -.3 + k * .03, .7)
    for k, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'A4', 'F#4'] * 3): M.ev(t['robert'] + .9 + k * .25, 'harp', p, 1.0, .35, .2, .5)
    M.ev(t['robert'], 'violins', 'F#4', t['l19'] - t['robert'], .22, 0, .35); M.ev(t['robert'], 'cellos', 'D3', t['l19'] - t['robert'], .25, 0, .4)
    # THEREFORE: the heist groove builds under the countdown
    M.groove(t['l19'], t['end'] - .05, .72); M.stab(t['l19'], .8); M.stab(t['march'], .6); M.hit(t['forced'] - .05, .8)
    M.ev(t['l19'], 'drum_kit', 'crash_right', 2.0, .7, .3, .6)

def silences(t):
    return []
