# Cold open (lines 1-5): the approved pilot-v4, ported into the kit. This file is also the worked example for every act.
import numpy as np
ID = 'a0'
PLATE_SPECS = [('hallh2.jpg', 'open.jpg', .5, 2), ('hallh1.jpg', 'sdcc.jpg', .5, 3), ('hallh1.jpg', 'sdcc_soft.jpg', .42, 7),
               ('cyc.jpg', 'cyc.jpg', .72, 1.5), ('green2.jpg', 'stage.jpg', .55, 2.5), ('green2.jpg', 'stage_dark.jpg', .28, 6),
               ('howard2.png', 'casino.jpg', .45, 5), ('hallh1.jpg', 'hq.jpg', .35, 4)]

def times(W, L, LE, END):
    return dict(
        slam=0.04, ending=W(1, 'ending'), literally=W(1, 'literally'),
        l2=L(2), rebecca=W(2, 'rebecca'), mystique=W(2, 'mystique'), admitted=W(2, 'admitted'), know=W(2, 'know'),
        because=W(2, 'because'), finished=W(2, 'finished'), nightcrawler=W(2, 'nightcrawler'), alan=W(2, 'alan'),
        isolation=W(2, 'isolation'), green=W(2, 'green'), face=W(2, 'face'), fake=W(2, 'fake'), knowing=W(2, 'knowing'), half=W(2, 'half'),
        l3=L(3), five=W(3, 'five', '5'), costs=W(3, 'costs'), billion=W(3, 'billion'), writers=W(3, 'writers'), typing=W(3, 'typing'),
        l4=L(4), ban=W(4, 'ban'), reading=W(4, 'reading'), burn=W(4, 'burn'), animating=W(4, 'animating'), seconds=W(4, 'seconds'),
        duck=W(4, 'duck'), finish=W(4, 'finish'), barely=W(4, 'barely'), still=W(4, 'still'), record=W(4, 'record'),
        l5=L(5), afternoon=W(5, 'afternoon'), master=W(5, 'master'), threw=W(5, 'threw'), inA=W(5, 'in'), wood=W(5, 'wood'),
        end=L(6) - .02)

CAST = ['rdj', 'hemsworth', 'kirby', 'mackie', 'stan', 'wright', 'rudd', 'wrussell', 'huerta', 'mossbachrach', 'liu', 'pugh',
        'grammer', 'pullman', 'ramirez', 'quinn', 'harbour', 'duke', 'johnkamen', 'hiddleston', 'stewart', 'mckellen',
        'cumming', 'romijn', 'marsden', 'tatum', 'pascal']
r = np.random.default_rng(27); order = r.permutation(27); cells = []
for row in range(3):
    for col in range(9): cells.append((40 + col * 205 + r.uniform(-18, 18) + (row % 2) * 60, 70 + row * 240 + r.uniform(-14, 14), r.uniform(-8, 8), row))
PILE = ''.join(f'<img class="a0pile" id="a0-pl{n}" src="assets/stickers/{CAST[n]}.png" style="left:{x:.0f}px;top:{y:.0f}px;width:250px;z-index:{10 + row};--r:{rot:.1f}deg" alt="">'
               for n, (x, y, rot, row) in zip(order, cells))
ORDER = [int(n) for n in order]
GRID = ''.join(f'<img class="g" src="assets/stickers/{k}.png" alt="">' for k in CAST if k != 'rdj')
DUST = ''.join(f'<i class="dust" style="left:{r.uniform(0, 1920):.0f}px;top:{r.uniform(0, 1080):.0f}px;--s:{r.uniform(2, 6):.1f}px"></i>' for _ in range(40))
FLASHES = ''.join(f'<i class="fl" id="a0-fl{i}" style="left:{r.uniform(60, 1800):.0f}px;top:{r.uniform(80, 700):.0f}px"></i>' for i in range(8))
def shard(seed):
    g = np.random.default_rng(seed); n = g.integers(5, 8); ang = np.sort(g.uniform(0, 2 * np.pi, n))
    return 'polygon(' + ','.join(f'{50 + 50 * np.cos(a) * g.uniform(.55, 1):.0f}% {50 + 50 * np.sin(a) * g.uniform(.55, 1):.0f}%' for a in ang) + ')'
SW = ['KANG', 'DYNASTY', 'PHASE 6', 'ACT III', 'KANG', '', '', 'SCENE 1', '', 'THE', '', '']
SHREDS = ''.join(f'<i class="sh" data-layout-ignore id="a0-sh{i}" style="--h:{r.integers(262, 292)};--w:{r.integers(46, 110)}px;--hh:{r.integers(36, 84)}px;clip-path:{shard(i)}">{SW[i % 12]}</i>' for i in range(44))
DOTS = ''.join(f'<i class="dot" style="left:{x:.1f}%;top:{y:.1f}%"></i>' for x, y in [(40, 22), (50, 20), (60, 22), (38, 30), (62, 30), (45, 33), (55, 33), (50, 38), (42, 42), (58, 42), (50, 46), (36, 38), (64, 38)])
def torn(n=26, jag=10, seed=1):
    g = np.random.default_rng(seed); top = [(i / n * 100, g.uniform(0, jag / 6)) for i in range(n + 1)]; bot = [(100 - i / n * 100, 100 - g.uniform(0, jag / 6)) for i in range(n + 1)]
    return 'polygon(' + ','.join(f'{x:.1f}% {y:.1f}%' for x, y in top + bot) + ')'
REDACT = ''.join(f'<p class="{c}">{t}</p>' for c, t in [('sl', 'INT. ████████ — NIGHT'), ('ac', '██████ ███ ███████ ██ ████ ████████. ███ ██████.'), ('ch', 'DOOM'),
    ('dl', '███ ██████ ████ ███████.'), ('ch', '████████'), ('dl', '██ ████, ███ ████ ██████ ███.'), ('sl', 'EXT. ████████████ — CONTINUOUS')])
PAGES = ''.join(f'<div class="pg" id="a0-pg{n}" style="z-index:{200 - n}"><span class="pn">{n}.</span></div>' for n in range(76, 92))
GOLD = ('<svg viewBox="0 0 160 210" class="gold"><path d="M10 6 H120 L150 36 V204 H10 Z" fill="#f6c94b"/><path d="M120 6 V36 H150" fill="#d99f22"/>'
        + ''.join(f'<rect x="30" y="{60 + i * 22}" width="{90 - (i % 3) * 18}" height="8" fill="#b98012"/>' for i in range(6)) + '</svg>')
RETICLE = ('<svg viewBox="0 0 400 400" id="a0-ret"><circle cx="200" cy="200" r="150" fill="none" stroke="#ff3b30" stroke-width="6"/><circle cx="200" cy="200" r="6" fill="#ff3b30"/>'
           '<path d="M200 20 V120 M200 280 V380 M20 200 H120 M280 200 H380" stroke="#ff3b30" stroke-width="6"/></svg>')
BEAMS = ''.join(f'<i class="beam" id="a0-bm{i}" style="left:{x}px;--rot:{rot}deg"></i>' for i, (x, rot) in enumerate([(380, -14), (900, 3), (1420, 16)]))
TIMELINE = ''.join(f'<i style="left:{x}%;width:{w}%;background:{c}"></i>' for x, w, c in [(0, 18, '#4f7cff'), (19, 9, '#7d5bff'), (29, 22, '#4f7cff'), (52, 6, '#ff7a45'), (59, 16, '#7d5bff'), (76, 23, '#4f7cff')])
TYPED = ''.join(f'<span class="ch" id="a0-ty{i}">{c if c != " " else "&nbsp;"}</span>' for i, c in enumerate('IDK BIG LASER BEAM??'))

PLATES = ''.join(f'<img class="plate" id="a0-p-{n}" src="assets/plates/{n}.jpg" alt="">' for n in ('open', 'sdcc', 'sdcc_soft', 'cyc', 'stage', 'stage_dark', 'casino', 'hq'))

SCENES = f'''
<div class="sc" id="a0-open">{BEAMS}{DUST}
 <div id="a0-book"><div id="a0-cover"><h1>AVENGERS:<br>DOOMSDAY</h1><h2>SHOOTING SCRIPT</h2><div class="cstamp">TOP SECRET</div></div>
  <div class="pg" id="a0-pg74"><span class="pn">74.</span>{REDACT}</div><div class="pg" id="a0-pg75"><span class="pn">75.</span>{REDACT}</div>{PAGES}</div>
 <div id="a0-note">TODO: WRITE ENDING??</div></div>
<div class="sc" id="a0-rumor">{FLASHES}</div>
<div class="sc" id="a0-romijn">
 <img class="badge" id="a0-mystq" src="assets/props/mystique.png" style="left:470px;top:120px;width:380px" alt="">
 <div class="btag" id="a0-mtag" style="left:560px;top:96px">MYSTIQUE</div>
 <img class="stk" id="a0-romijnS" src="assets/stickers/romijn.png" style="left:60px;top:170px;width:700px" alt="">
 <div class="plateN" id="a0-rname" style="left:110px;top:920px">REBECCA ROMIJN <b>(MYSTIQUE)</b></div>
 <div class="art" id="a0-clip1"><div class="mast"><b>GAMES<em>RADAR</em>+</b><span>SDCC · JULY 2025</span></div>
  <div class="hd">One returning X-Men actor isn't sure if she has any further Avengers: Doomsday scenes to shoot</div>
  <div class="q">&ldquo;Not quite sure. The script hasn&rsquo;t&hellip; <span class="hl" id="a0-hl1">they haven&rsquo;t finished writing it.</span>&rdquo;</div></div>
 <div class="monitor" id="a0-404" style="left:1060px;top:640px;width:640px;height:250px"><small>DIRECTOR'S MONITOR &middot; SCRIPT STATUS</small>ERROR 404:<br>ENDING NOT FOUND</div>
</div>
<div class="sc" id="a0-cumming">
 <img class="a0suit" id="a0-suitL" src="assets/props/suitA.png" alt=""><img class="a0suit" id="a0-suitR" src="assets/props/suitB.png" alt="">
 <div class="tape" id="a0-tag1" style="left:250px;top:430px;transform:rotate(-9deg)">FAKE NAME #1</div><div class="tape" id="a0-tag2" style="left:1440px;top:470px;transform:rotate(7deg)">AVENGER??</div>
 <div class="stk" id="a0-cumm" style="left:660px;top:170px;width:600px"><img src="assets/stickers/cumming.png" style="width:100%;display:block" alt="">{DOTS}</div>
 <img class="badge" id="a0-nc" src="assets/props/nightcrawler.png" style="left:1150px;top:90px;width:300px" alt="">
 <div class="btag" id="a0-ntag" style="left:1180px;top:70px">NIGHTCRAWLER</div>
 <div class="plateN" id="a0-cname" style="left:690px;top:900px">ALAN CUMMING <b>(NIGHTCRAWLER)</b></div>
 <div class="art" id="a0-clip2"><div class="mast"><b>GOLD DERBY</b><span>AUG 2025</span></div>
  <div class="q">&ldquo;<span class="hl" id="a0-hl2">I don&rsquo;t know who I was acting with half the time.</span>&rdquo;</div></div>
</div>
<div class="sc" id="a0-stars">{PILE}
 <div id="a0-wroom"><img id="a0-tw" src="assets/props/typer.jpg" alt=""><div id="a0-paper1">SCENE 112: ???<br>SCENE 113: {TYPED}</div><div class="lab">&#9679; REC &middot; WRITERS&rsquo; ROOM</div></div>
 <div class="stamp" id="a0-stamp" style="left:360px;top:390px;width:1200px;z-index:50;transform:rotate(-7deg)">~$500,000,000<small>(REPORTED)</small></div>
</div>
<div class="sc" id="a0-class"><div id="a0-grid">{GRID}</div>
 <div class="ctape" id="a0-tape1"><span>CLASSIFIED</span></div><div class="ctape" id="a0-tape2"><span>CLASSIFIED</span></div>
 <div id="a0-goldlab">1 ACTOR ALLOWED TO READ</div>{GOLD}</div>
<div class="sc" id="a0-duck"><img id="a0-howard" src="assets/props/howard1.png" alt="">{RETICLE}<div id="a0-ducklab"><b>0.7 SECONDS</b><br>OF A DUCK</div></div>
<div class="sc" id="a0-export"><div id="a0-mon"><div class="file">EXPORTING &middot; DOOMSDAY_MASTER.mov</div><div class="tl">{TIMELINE}</div>
 <div class="bar"><div id="a0-fill"></div></div><div id="a0-pct">0%</div><div id="a0-alarm">~3 WEEKS TO PREMIERE</div><div id="a0-redwash"></div></div></div>
<div class="sc" id="a0-dec"><div id="a0-slate"><b>DECEMBER</b> 2023</div>
 <img id="a0-chip" src="assets/props/chipper1.png" alt=""><img class="stk" id="a0-feige" src="assets/stickers/feige2.png" alt="">
 <div id="a0-kang"><small>SHOOTING SCRIPT</small>AVENGERS:<br>THE KANG<br>DYNASTY</div>{SHREDS}</div>
'''
CAPS = '''<div class="cap" id="a0-c1">LITERALLY <b>BLANK PAPER.</b></div>
<div class="cap mid" id="a0-c2">THINK THAT&rsquo;S A <em>RUMOR?</em></div>
<div class="cap" id="a0-c3"><b>27</b> STARS</div><div class="cap" id="a0-c4"><b>5 MONTHS</b> OF SHOOTING</div><div class="cap" id="a0-c5">STILL <em>TYPING</em></div>
<div class="cap mid" id="a0-capI" style="top:300px;font-size:160px;line-height:.98">BREAK DISNEY&rsquo;S<br><b>ALL-TIME TRAILER RECORD?</b></div>
<div class="cap" id="a0-c7">&hellip;IN A <em>WOODCHIPPER.</em></div>'''

CSS = f'''
.beam {{ position:absolute; top:-80px; width:520px; height:1300px; margin-left:-260px; transform-origin:50% 0; transform:rotate(var(--rot));
  background:linear-gradient(180deg, rgba(255,236,200,.30), rgba(255,236,200,.04) 75%, rgba(255,236,200,0)); clip-path:polygon(44% 0, 56% 0, 100% 100%, 0 100%); mix-blend-mode:screen; }}
.dust {{ position:absolute; width:var(--s); height:var(--s); border-radius:50%; background:rgba(255,240,215,.55); }}
#a0-book {{ position:absolute; left:640px; top:120px; width:640px; height:840px; perspective:2400px; transform-style:preserve-3d; }}
#a0-book .pg, #a0-cover {{ position:absolute; inset:0; transform-origin:0 50%; backface-visibility:hidden; box-shadow:0 30px 70px rgba(0,0,0,.7); }}
#a0-cover {{ z-index:300; background:#e9e2d2; text-align:center; padding:130px 60px; }}
#a0-cover h1 {{ font:700 118px/0.92 Oswald, sans-serif; color:var(--ink); letter-spacing:.01em; }}
#a0-cover h2 {{ font:700 20px 'JetBrains Mono', monospace; letter-spacing:.32em; color:#555; margin-top:24px; }}
#a0-cover .cstamp {{ display:inline-block; margin-top:90px; border:8px solid var(--red); color:var(--red); padding:10px 30px; font:700 66px Oswald, sans-serif; letter-spacing:.08em; transform:rotate(-8deg); }}
#a0-book .pg {{ background:#F6F2E8; padding:96px 92px 80px 110px; }}
#a0-book .pg p {{ font:400 21px/1.5 'Courier New', 'JetBrains Mono', monospace; color:#222; margin-bottom:16px; }}
#a0-book .pg .ch {{ margin-left:210px; margin-bottom:0; }} #a0-book .pg .dl {{ margin-left:120px; margin-right:90px; }} #a0-book .pg .sl {{ font-weight:700; }}
#a0-book .pn {{ position:absolute; right:60px; top:44px; font:400 22px 'Courier New', monospace; color:#333; }}
#a0-pg74 {{ z-index:290; }} #a0-pg75 {{ z-index:280; }}
#a0-note {{ position:absolute; left:880px; top:470px; width:330px; height:300px; background:#ffe45c; padding:34px 28px; z-index:400; font:700 50px/1.05 Oswald, sans-serif;
  color:#1a1a1a; box-shadow:0 18px 30px rgba(0,0,0,.5); transform:rotate(-7deg); opacity:0; visibility:hidden; }}
.fl {{ position:absolute; width:340px; height:340px; margin:-170px 0 0 -170px; border-radius:50%; background:radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,255,255,.35) 18%, rgba(255,255,255,0) 60%); opacity:0; visibility:hidden; mix-blend-mode:screen; }}
#a0-clip1 {{ left:960px; top:210px; width:860px; clip-path:{torn(seed=1)}; transform:perspective(1400px) rotateX(8deg) rotateY(-6deg) rotate(1.5deg); }}
#a0-clip2 {{ left:70px; top:640px; width:760px; clip-path:{torn(seed=2)}; transform:perspective(1400px) rotateX(6deg) rotateY(5deg) rotate(-2deg); }}
#a0-clip2 .q {{ font-size:36px; }}
.a0suit {{ position:absolute; filter:drop-shadow(0 26px 20px rgba(0,0,0,.45)); transform-origin:50% 100%; }}
#a0-suitL {{ left:150px; top:120px; height:930px; }} #a0-suitR {{ left:1330px; top:170px; height:760px; }}
.a0pile {{ position:absolute; transform:rotate(var(--r)); filter:drop-shadow(0 14px 16px rgba(0,0,0,.6)); }}
.stamp small {{ display:block; font-size:40px; letter-spacing:.3em; margin-top:6px; }}
#a0-wroom {{ position:absolute; right:60px; top:130px; width:660px; height:480px; background:#111; border:12px solid #f4f1ea; box-shadow:0 20px 40px rgba(0,0,0,.6); overflow:hidden; transform:rotate(4deg); opacity:0; visibility:hidden; z-index:60; }}
#a0-tw {{ position:absolute; left:-10px; top:-10px; width:680px; }}
#a0-paper1 {{ position:absolute; left:130px; top:26px; width:420px; height:210px; background:#f2efe6; padding:20px 24px; font:700 30px/1.35 'Courier New', monospace; color:#222; box-shadow:0 10px 20px rgba(0,0,0,.5); }}
#a0-paper1 .ch {{ opacity:0; }}
#a0-wroom .lab {{ position:absolute; left:18px; bottom:14px; font:700 30px 'JetBrains Mono', monospace; color:#ff5a4f; letter-spacing:.1em; }}
#a0-grid {{ position:absolute; left:110px; top:170px; width:1060px; display:grid; grid-template-columns:repeat(7, 140px); gap:14px; }}
#a0-grid .g {{ width:140px; filter:grayscale(1) brightness(.45) drop-shadow(0 8px 10px rgba(0,0,0,.6)); }}
.ctape {{ position:absolute; height:64px; background:repeating-linear-gradient(-45deg, #e5322d 0 40px, #1b0b0b 40px 52px); color:#fff; font:700 38px/64px Oswald, sans-serif; letter-spacing:.3em; text-align:center; transform-origin:0 50%; box-shadow:0 8px 18px rgba(0,0,0,.5); }}
.ctape span {{ background:#e5322d; padding:0 26px; }}
#a0-tape1 {{ left:60px; top:330px; width:1180px; transform:rotate(-9deg); }} #a0-tape2 {{ left:60px; top:620px; width:1180px; transform:rotate(6deg); }}
.gold {{ position:absolute; left:1340px; top:350px; width:320px; height:420px; filter:drop-shadow(0 0 40px rgba(255,205,80,.85)); }}
#a0-goldlab {{ position:absolute; left:1250px; top:200px; width:520px; text-align:center; font:700 64px/1 Oswald, sans-serif; color:#ffd24a; text-shadow:0 4px 0 #000; }}
#a0-howard {{ position:absolute; left:620px; top:130px; width:680px; filter:drop-shadow(0 24px 30px rgba(0,0,0,.7)); }}
#a0-ret {{ position:absolute; left:760px; top:150px; width:400px; height:400px; }}
#a0-ducklab {{ position:absolute; left:330px; top:150px; font:700 86px/0.95 Oswald, sans-serif; color:#fff; text-shadow:0 5px 0 #000; }} #a0-ducklab b {{ color:var(--hl); }}
#a0-mon {{ position:absolute; left:210px; top:110px; width:1500px; height:820px; background:#06080c; border:22px solid #1c1f25; border-radius:18px; box-shadow:0 0 0 2px #2c3038, 0 40px 90px rgba(0,0,0,.8); overflow:hidden; }}
#a0-mon .file {{ position:absolute; left:50px; top:40px; font:700 30px 'JetBrains Mono', monospace; color:#cfd6de; }}
#a0-mon .tl {{ position:absolute; left:50px; right:50px; top:110px; height:90px; background:#11141a; }} #a0-mon .tl i {{ position:absolute; top:12px; height:66px; border-radius:4px; opacity:.85; }}
#a0-mon .bar {{ position:absolute; left:50px; right:50px; top:300px; height:60px; border:3px solid #3a414c; border-radius:6px; overflow:hidden; }}
#a0-fill {{ height:100%; width:0%; background:linear-gradient(90deg, #2c7be5, #39c0ff); }}
#a0-pct {{ position:absolute; left:50px; top:390px; font:700 150px/1 'JetBrains Mono', monospace; color:#fff; }}
#a0-alarm {{ position:absolute; left:50px; right:50px; bottom:60px; font:700 110px/1 Oswald, sans-serif; color:var(--red); opacity:0; visibility:hidden; }}
#a0-redwash {{ position:absolute; inset:0; background:radial-gradient(ellipse at center, rgba(255,30,30,0) 40%, rgba(255,30,30,.45) 100%); opacity:0; visibility:hidden; }}
#a0-slate {{ position:absolute; left:560px; top:60px; width:800px; text-align:center; background:var(--paper); padding:16px 0 10px; font:700 96px/1 Oswald, sans-serif; color:var(--ink); box-shadow:0 20px 40px rgba(0,0,0,.6); transform:rotate(-2deg); }}
#a0-slate b {{ color:var(--red); }}
#a0-feige {{ left:90px; top:240px; width:640px; }}
#a0-chip {{ position:absolute; left:860px; top:470px; width:1000px; filter:drop-shadow(0 28px 30px rgba(0,0,0,.75)); }}
#a0-kang {{ position:absolute; left:520px; top:560px; width:200px; height:260px; background:#efe9dc; padding:32px 14px; text-align:center; z-index:5; font:700 34px/1.05 Oswald, sans-serif; color:#6b2fb3; box-shadow:0 16px 30px rgba(0,0,0,.6); opacity:0; visibility:hidden; }}
#a0-kang small {{ display:block; font:700 15px 'JetBrains Mono', monospace; color:#555; margin-bottom:14px; letter-spacing:.1em; }}
.sh {{ position:absolute; left:1295px; top:486px; width:var(--w); height:var(--hh); background:hsl(var(--h), 62%, 46%); color:#f4ecff; text-align:center; font:700 18px/var(--hh) Oswald, sans-serif; overflow:hidden; opacity:0; visibility:hidden; }}
'''

JS = '''
const ORDER = ''' + str(ORDER) + ''';
shot('#a0-open', '#a0-p-open', 0, t.l2 - .02); shot('#a0-rumor', '#a0-p-sdcc', t.l2 - .02, t.rebecca - .1); shot('#a0-romijn', '#a0-p-sdcc_soft', t.rebecca - .1, t.alan - .06);
shot('#a0-cumming', '#a0-p-cyc', t.alan - .06, t.l3 - .03); shot('#a0-stars', '#a0-p-stage', t.l3 - .03, t.l4 - .04); shot('#a0-class', '#a0-p-stage_dark', t.l4 - .04, t.burn - .06);
shot('#a0-duck', '#a0-p-casino', t.burn - .06, t.finish - .06); shot('#a0-export', '#a0-p-stage_dark', t.finish - .06, t.l5 - .05); shot('#a0-dec', '#a0-p-hq', t.afternoon - .02, t.end);
// 1. the script slams, riffles to blank pages, the sticky note
frame(0, t.ending - .1, 1.0, 1.08);
[0, 1, 2].forEach(i => tl.fromTo('#a0-bm' + i, { rotation: [-14, 3, 16][i] - 3 }, { rotation: [-14, 3, 16][i] + 3, duration: t.l2, ease: 'sine.inOut' }, 0));
tl.to('#a0-open .dust', { y: -90, x: 30, duration: t.l2, ease: 'none' }, 0);
tl.fromTo('#a0-book', { scale: 2.6, rotationX: 38, y: -240, z: 400 }, { scale: 1, rotationX: 0, y: 0, z: 0, duration: .22, ease: 'power4.in' }, 0);
shake(t.slam + .2, 22); flash(t.slam + .2, .35);
frame(t.ending - .1, t.l2 - .02 - (t.ending - .1), 1.35, 1.45, '50% 55%', -1.5);
tl.to('#a0-cover', { rotationY: -175, duration: .14, ease: 'power2.in' }, t.ending - .05);
tl.to('#a0-pg74', { rotationY: -175, duration: .12, ease: 'power2.in' }, t.ending + .2);
tl.to('#a0-pg75', { rotationY: -175, duration: .12, ease: 'power2.in' }, t.ending + .45);
for (let i = 0; i < 15; i++) tl.to('#a0-pg' + (76 + i), { rotationY: -175, duration: .07, ease: 'none' }, t.ending + .62 + i * 2 * F);
tl.fromTo('#a0-note', { autoAlpha: 0, scale: 2.2, rotation: -25 }, { autoAlpha: 1, scale: 1, rotation: -7, duration: .16, ease: 'power4.in' }, t.literally - .05);
shake(t.literally + .12, 10); cap('#a0-c1', t.literally + .05, t.l2 - .03);
// 2a. press line
whip(t.l2, 1); frame(t.l2 - .02, t.rebecca - .1 - (t.l2 - .02), 1.0, 1.06); cap('#a0-c2', t.l2 + .05, t.rebecca - .1, true);
for (let i = 0; i < 8; i++) { const a = t.l2 + .1 + i * (t.rebecca - t.l2 - .2) / 8; tl.set('#a0-fl' + i, { autoAlpha: 1 }, a); tl.set('#a0-fl' + i, { autoAlpha: 0 }, a + 3 * F); }
// 2b. Romijn: wide + Mystique badge -> reaction punch + 404 monitor -> Dutch punch on the quote
frame(t.rebecca - .1, t.know - (t.rebecca - .1), 1.0, 1.06, '30% 50%');
slideIn('#a0-romijnS', t.rebecca - .1, -700); hidden('#a0-mystq', '#a0-mtag', '#a0-rname', '#a0-clip1', '#a0-404');
pop('#a0-rname', t.rebecca + .15, { y: 60 }); pop('#a0-mystq', t.mystique - .1, { x: -200 }); pop('#a0-mtag', t.mystique + .05);
tl.fromTo('#a0-clip1', { autoAlpha: 0, x: 900, rotation: 12 }, { autoAlpha: 1, x: 0, rotation: 1.5, duration: .24, ease: 'power3.out', immediateRender: false }, t.admitted - .1);
shake(t.rebecca + .12, 9); flash(t.rebecca + .02, .3); bob('#a0-romijnS', t.rebecca + .3, t.alan - .2, 3);
frame(t.know, t.because - .05 - t.know, 1.32, 1.4, '22% 42%'); pop('#a0-404', t.know + .1, { x: 300 }); off('#a0-404', t.alan - .06);
frame(t.because - .05, t.alan - .06 - (t.because - .05), 1.35, 1.42, '78% 50%', -2); highlight('#a0-hl1', t.finished - .1);
// 2c. Cumming between two clean full-body green stand-ins on an empty cyclorama
frame(t.alan - .06, t.isolation - (t.alan - .06), 1.0, 1.05);
tl.fromTo('#a0-cumm', { y: 700 }, { y: 0, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.alan - .06);
hidden('#a0-nc', '#a0-ntag', '#a0-cname', '#a0-clip2');
pop('#a0-nc', t.nightcrawler - .05, { x: 220 }); pop('#a0-ntag', t.nightcrawler + .1); pop('#a0-cname', t.alan + .1, { y: 60 });
slideIn('#a0-suitL', t.alan + .05, -600); slideIn('#a0-suitR', t.alan + .2, 700);
bob('#a0-suitL', t.alan + .3, t.l3 - .2, 2.5, .5); bob('#a0-suitR', t.alan + .45, t.l3 - .2, 5, .36); flash(t.alan - .05, .45);
frame(t.isolation, t.face - t.isolation, 1.3, 1.38, '50% 30%', 1.5);
[[t.green, -1], [t.face, -1], [t.fake, 1], [t.knowing, -1]].forEach(([a, d]) => turn('#a0-cumm', a, d));
frame(t.face, t.fake - t.face, 1.5, 1.56, '14% 45%'); frame(t.fake, t.knowing - t.fake, 1.5, 1.56, '82% 50%', -2); frame(t.knowing, t.l3 - .03 - t.knowing, 1.0, 1.06);
tl.to('#a0-cumm', { rotation: 0, x: 0, duration: .2 }, t.half);
tl.fromTo('#a0-clip2', { autoAlpha: 0, y: 500, rotation: -12 }, { autoAlpha: 1, y: 0, rotation: -2, duration: .22, ease: 'power3.out', immediateRender: false }, t.knowing);
highlight('#a0-hl2', t.half - .05, .7);
// 3. the beat drops: 27 faces, the $500M stamp, DISNEY'S ACCOUNTANT pops in then docks
frame(t.l3 - .03, t.five - (t.l3 - .03), 1.06, 1.0); tl.set('.a0pile', { autoAlpha: 0 }, 0);
ORDER.forEach((n, i) => tl.fromTo('#a0-pl' + n, { autoAlpha: 0, scale: 2.1 }, { autoAlpha: 1, scale: 1, duration: 3 * F, ease: 'power3.in', immediateRender: false }, t.l3 + .05 + i * 2 * F));
cap('#a0-c3', t.l3 + .08, t.five - .04); frame(t.five, t.costs - t.five, 1.25, 1.32, '50% 40%'); cap('#a0-c4', t.five + .02, t.billion - .1);
frame(t.costs, t.billion - .05 - t.costs, 1.12, 1.2, '20% 55%', 1.5); frame(t.billion - .05, t.writers - .05 - (t.billion - .05), 1.0, 1.06);
tl.fromTo('#a0-stamp', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.billion - .12);
hidden('#a0-stamp'); shake(t.billion + .03, 16); flash(t.billion + .02, .3); off('#a0-stamp', t.writers - .05);
tl.fromTo('#hud', { autoAlpha: 0, x: -700, y: 560, scale: 1.25 }, { autoAlpha: 1, x: -700, y: 560, scale: 1.25, duration: .12, immediateRender: false }, t.billion + .1);
tl.to('#hud', { x: 0, y: 0, scale: 1, duration: .35, ease: 'power3.inOut' }, t.billion + .75);
tl.fromTo('#a0-wroom', { autoAlpha: 0, x: 600 }, { autoAlpha: 1, x: 0, duration: .2, ease: 'power3.out', immediateRender: false }, t.writers - .05);
frame(t.writers - .05, t.l4 - .04 - (t.writers - .05), 1.12, 1.2, '85% 30%'); typeOn('#a0-paper1 .ch', t.writers + .25, .1);
for (let i = 0; i < 14; i++) tl.set('#a0-tw', { y: i % 2 ? -5 : 3, x: i % 3 - 1 }, t.writers + i * .12);
cap('#a0-c5', t.typing - .25, t.l4 - .05);
// 4. three loops: classified cast vs the golden script; the duck; the editing bay at 99%; impact frame
frame(t.l4 - .04, t.reading - (t.l4 - .04), 1.0, 1.05);
tl.fromTo('#a0-class .ctape', { scaleX: 0 }, { scaleX: 1, duration: .18, ease: 'power3.out', stagger: .1, immediateRender: false }, t.ban); shake(t.ban + .05, 12);
frame(t.reading, t.burn - .06 - t.reading, 1.3, 1.38, '80% 45%', 2);
tl.fromTo('#a0-class .gold', { scale: .92 }, { scale: 1.04, duration: .4, yoyo: true, repeat: 3, ease: 'sine.inOut' }, t.reading);
whip(t.burn - .06, -1); frame(t.burn - .06, t.animating - (t.burn - .06), 1.0, 1.06); frame(t.animating, t.seconds - t.animating, 1.12, 1.18, '50% 40%');
tl.fromTo('#a0-ret', { scale: 2.4, rotation: 40 }, { scale: 1, rotation: 0, duration: t.duck - t.burn, ease: 'power2.inOut', immediateRender: false }, t.burn);
frame(t.seconds, t.finish - .06 - t.seconds, 1.25, 1.33, '50% 32%', -1.5); flash(t.duck + .05, .5); shake(t.duck + .05, 10);
hidden('#a0-ducklab'); tl.fromTo('#a0-ducklab', { autoAlpha: 0, x: -400 }, { autoAlpha: 1, x: 0, duration: .18, ease: 'back.out(1.6)', immediateRender: false }, t.burn + .2);
bob('#a0-howard', t.burn + .1, t.finish - .2, 2, .35);
whip(t.finish - .06, 1); frame(t.finish - .06, t.still - (t.finish - .06), 1.0, 1.1);
tl.to('#a0-fill', { width: '99%', duration: t.barely - t.finish + .8, ease: 'power2.out' }, t.finish + .05);
const pct = { v: 0 }; tl.to(pct, { v: 99, duration: t.barely - t.finish + .8, ease: 'power2.out', onUpdate: () => { document.querySelector('#a0-pct').textContent = Math.round(pct.v) + '%'; } }, t.finish + .05);
on('#a0-alarm', t.barely + .1); on('#a0-redwash', t.barely + .1);
for (let i = 0; i < 8; i++) tl.set('#a0-redwash', { opacity: i % 2 ? .3 : 1 }, t.barely + .1 + i * .25);
impact('#a0-capI', t.still, t.l5 - .05);
tl.fromTo('#midL', { scale: 1.1 }, { scale: 1.3, duration: t.l5 - .05 - t.still, ease: 'none', immediateRender: false }, t.still);
shake(t.record, 22); flash(t.record, .4);
// 5. rewind to December 2023: Feige tosses the Kang script into the woodchipper
rewind(t.l5 - .05, t.afternoon - .02, [['#a0-export', '#a0-p-stage_dark'], ['#a0-duck', '#a0-p-casino'], ['#a0-class', '#a0-p-stage_dark'], ['#a0-stars', '#a0-p-stage'], ['#a0-cumming', '#a0-p-cyc'], ['#a0-romijn', '#a0-p-sdcc_soft'], ['#a0-open', '#a0-p-open']]);
const r1 = t.afternoon - .02; flash(r1, .9); shake(r1 + .02, 26);
frame(r1, t.master - r1, 1.0, 1.06);
tl.fromTo('#a0-slate', { y: -300, rotation: -12 }, { y: 0, rotation: -2, duration: .16, ease: 'power4.in', immediateRender: false }, r1);
slideIn('#a0-feige', r1 + .15, -600, 0, .25); slideIn('#a0-chip', r1 + .3, 1000, 0, .3); bob('#a0-feige', r1 + .5, t.threw - .1, 3, .45);
frame(t.master, t.threw - t.master, 1.16, 1.22, '40% 60%', 1.5);
hidden('#a0-kang'); tl.fromTo('#a0-kang', { autoAlpha: 0, scale: .5, rotation: -20 }, { autoAlpha: 1, scale: 1, rotation: 8, duration: .2, ease: 'back.out(2)', immediateRender: false }, t.master);
frame(t.threw, t.end - t.threw, 1.0, 1.05);
tl.to('#a0-feige', { rotation: 9, x: 40, duration: .18, ease: 'power2.out' }, t.threw - .05); tl.to('#a0-feige', { rotation: 0, x: 0, duration: .3, ease: 'power2.inOut' }, t.threw + .3);
const fly = t.wood - t.threw;
tl.to('#a0-kang', { x: 800, duration: fly, ease: 'none' }, t.threw); tl.to('#a0-kang', { y: -260, duration: fly * .5, ease: 'power2.out' }, t.threw);
tl.to('#a0-kang', { y: -110, duration: fly * .5, ease: 'power2.in' }, t.threw + fly * .5); tl.to('#a0-kang', { rotation: 400, scale: .5, duration: fly, ease: 'none' }, t.threw);
off('#a0-kang', t.wood + .02); jitter('#a0-chip', t.wood, 20, 8, 6);
tl.set('#a0-dec .sh', { autoAlpha: 0 }, 0);
for (let i = 0; i < 44; i++) { const a = -Math.PI / 2 + (rnd() - .5) * 1.7, v = 420 + rnd() * 560;
  tl.fromTo('#a0-sh' + i, { autoAlpha: 1, x: 0, y: 0, rotation: 0 }, { x: Math.cos(a) * v, y: Math.sin(a) * v + 460, rotation: (rnd() - .5) * 900, duration: 1.1 + rnd() * .5, ease: 'power1.out', immediateRender: false }, t.wood + .06 + rnd() * .25); }
shake(t.wood + .1, 24); flash(t.wood + .1, .35); cap('#a0-c7', t.inA - .05, t.end);
'''

def hud(t):
    return [dict(t=t['billion'] + .1, av=0, bpm=72, st='STATUS: CALM'), dict(t=t['billion'] + .45, av=1, bpm=125, st='STATUS: SWEATING'),
            dict(t=t['finish'], av=1, bpm=150, st='STATUS: SWEATING'), dict(t=t['afternoon'], av=2, bpm=175, st='STATUS: PANICKING')]

def cues(t):
    c = [('clapper', t['slam'] + .18, .9), ('sub', t['slam'] + .18, .8), ('page', t['ending'] - .08, .6), ('riffle', t['ending'] + .55, .55), ('slap', t['literally'] + .1, .7)]
    c += [('whoosh', x, .55) for x in (t['l2'] - .2, t['alan'] - .15, t['burn'] - .15, t['finish'] - .15)]
    for j in range(4): c += [('shutter', t['l2'] + .15 + j * .35, .45), ('flash', t['l2'] + .15 + j * .35, .3)]
    c += [('tear', t['rebecca'] + .2, .5), ('slap', t['mystique'], .5), ('whoosh2', t['know'], .45), ('marker', t['finished'] - .1, .45),
          ('impact', t['rebecca'], .35), ('impact', t['alan'], .35), ('whoosh2', t['face'], .4), ('whoosh2', t['fake'], .4), ('slap', t['nightcrawler'], .5), ('tear', t['knowing'], .45),
          ('riser', t['l3'] - 1.95, .6), ('sub', t['l3'], .9)]
    c += [('slap', t['l3'] + .05 + i * 2 / 24, .28, (i % 5 - 2) * .2) for i in range(27)]
    c += [('impact', t['billion'], .55), ('sub', t['billion'], .6), ('typewriter', t['writers'], .55), ('typewriter', t['typing'] - .2, .5),
          ('metal', t['ban'] - .02, .8), ('metal', t['reading'], .4), ('duck', t['duck'] + .05, .8)]
    c += [('beep:880:0.12', t['barely'] + .15 + j * .3, .22) for j in range(6)]
    c += [('sub', t['record'], 1.0), ('impact', t['record'], .5), ('rewind', t['l5'] - .05, .8), ('glass', t['afternoon'], .7), ('sub', t['afternoon'], .8),
          ('whoosh', t['threw'], .5), ('chipper', t['wood'] - .08, .3), ('sub_end', t['wood'] + .1, .9), ('impact_end', t['wood'] + .1, .4)]
    return c

def music(t, M):
    M.hit(t['slam'], .95); M.spy(.5, t['l3'] - .1)
    M.ev(.3, 'contrabass', 'D2', t['l3'] - .5, .22, 0, .45); M.ev(.3, 'cellos', 'D3', t['l3'] - .5, .22, 0, .35)
    M.ev(t['alan'] - .2, 'violins_trem', 'A4', t['l3'] - t['alan'], .2, .3, .32); M.hit(t['rebecca'], .7); M.hit(t['alan'], .7)
    M.ev(t['alan'] + .45, 'trombone', 'Bb2', .45, .55, 0, .6); M.ev(t['alan'] + .95, 'trombone', 'A2', .8, .5, 0, .6)
    M.groove(t['l3'], t['l5'] - .05); M.ev(t['l3'], 'drum_kit', 'crash_left', 2.0, .7, -.3, .7)
    for k in ('l3', 'billion', 'ban', 'burn', 'finish'): M.stab(t[k], .8)
    M.ev(t['barely'], 'violins_trem', 'C#5', t['still'] - t['barely'] + .4, .3, .3, .5)
    for p in ('D3', 'A3', 'D4', 'F4'): M.ev(t['record'], 'horn', p, 1.6, .8, 0, .75)
    M.ev(t['record'], 'trombone', 'D2', 1.6, .8, 0, .85); M.hit(t['record'], 1.0); M.ev(t['record'], 'drum_kit', 'crash_right', 2.5, .9, .3, .8)
    M.ev(t['afternoon'], 'contrabass', 'D2', t['wood'] - t['afternoon'] + 1, .32, 0, .7); M.ev(t['afternoon'], 'horn', 'D3', t['wood'] - t['afternoon'], .35, 0, .55)
    M.ev(t['master'], 'violins_trem', 'G#4', t['wood'] - t['master'] + .3, .25, .3, .45); M.hit(t['afternoon'], .9); M.hit(t['wood'] + .1, 1.0)

def silences(t):
    return [(t['l5'] - .05, t['afternoon'] - t['l5'] + .03, 'music')]   # tape-stop: the score drops out under the rewind (foley rewind rides over it)
