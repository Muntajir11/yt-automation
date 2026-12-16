# Act 5 (lines 30-36): Cumming alone on the green, 27 millionaires in polka-dot pajamas, ten VFX studios around one globe,
# the sniper-scope shot counts on Thanos, dead silence, the duck, the 17-frame blink challenge (loop 2 paid), the artist at 4:12 AM.
import numpy as np
ID = 'a5'
PLATE_SPECS = [('cyc.jpg', 'a5_cyc.jpg', .72, 1.5), ('a45_mocapst.jpg', 'a5_stage.jpg', .62, 3), ('a45_server.jpg', 'a5_server.jpg', .35, 5),
               ('a45_theatre.jpg', 'a5_dark.jpg', .24, 7), ('howard3.png', 'a5_casino.jpg', .38, 6), ('a45_office.jpg', 'a5_office.jpg', .26, 9)]
SOUNDS = {'hiss': {'file': 'a5_hiss.mp3', 'dur': 4.5}, 'servers': {'file': 'a5_servers.mp3', 'start': 2, 'dur': 9.5},
          'espresso': {'file': 'a5_espresso.mp3', 'start': 7.6, 'dur': 2.2}}

def times(W, L, LE, END):
    return dict(
        s=L(30) - .02, remember=W(30, 'remember'), fake=W(30, 'fake'), green=W(30, 'green'), without=W(30, 'without'), n27=W(30, '27'),
        polka=W(30, 'polka'), yelling=W(30, 'yelling'), broom=W(30, 'broomsticks'), endgame=W(30, 'endgame'), three=W(30, '3'),
        l31=L(31), ten=W(31, '10'), ilm=W(31, 'ilm'), weta=W(31, 'weta'), framestore=W(31, 'framestore'), planet=W(31, 'planet'),
        shadow=W(31, 'shadow'), one=W(31, 'one'), look=W(31, 'look'), math=W(31, 'math'),
        l32=L(32), dd400=W(32, '400'), brolin=W(32, 'brolin'), purple=W(32, 'purple'), weta2=W(32, 'weta'), n200=W(32, '200'),
        fs=W(32, 'framestore'), n253=W(32, '253'), new=W(32, 'new'), cinesite=W(32, 'cinesite'), n215=W(32, '215'), spaceship=W(32, 'spaceship'),
        every=W(32, 'every'), blood=W(32, 'blood'), sweat=W(32, 'sweat'), overtime=W(32, 'overtime'), le32=LE(32),
        l33=L(33), duck=W(33, 'duck'), l34=L(34), blink=W(34, 'blink'), le34=LE(34),
        l35=L(35), late=W(35, 'late'), somebody=W(35, 'somebody'), added=W(35, 'added'), n17=W(35, '17'), less=W(35, 'less'),
        second=W(35, 'second'), sneeze=W(35, 'sneeze'),
        l36=L(36), rig=W(36, 'rig'), feathers=W(36, 'feathers'), lighting=W(36, 'lighting'), talking=W(36, 'talking'), n99=W(36, '99'),
        nacho=W(36, 'nacho'), andyet=W(36, 'nacho', end=True) + .12,   # robust to the re-voiced 'And yet,'
        whilst=W(36, 'while'), lasers=W(36, 'lasers'), two=W(36, 'two'), end=L(37) - .02)

r = np.random.default_rng(55)
DOTS = ''.join(f'<i class="dot" style="left:{x:.1f}%;top:{y:.1f}%"></i>' for x, y in [(40, 22), (50, 20), (60, 22), (38, 30), (62, 30), (45, 33), (55, 33), (50, 38), (42, 42), (58, 42), (50, 46), (36, 38), (64, 38)])

# 27 millionaires in polka-dot pajamas (mocap suits), yelling at broomsticks
PJ = ''.join(f'<div class="a5pj" id="a5-pj{i}" style="left:{x}px;top:{y}px"><img class="bd" src="assets/props/a5_mocap_body.png" alt=""><i class="mk" style="left:66px;top:232px"></i><i class="mk" style="left:196px;top:232px"></i><i class="mk" style="left:130px;top:280px"></i><i class="mk" style="left:92px;top:350px"></i><i class="mk" style="left:168px;top:350px"></i><i class="mk" style="left:40px;top:400px"></i><i class="mk" style="left:220px;top:400px"></i><i class="mk" style="left:100px;top:470px"></i><i class="mk" style="left:160px;top:470px"></i><i class="mk" style="left:104px;top:610px"></i><i class="mk" style="left:158px;top:610px"></i><i class="mk" style="left:106px;top:760px"></i><i class="mk" style="left:156px;top:760px"></i><img class="hd" src="assets/stickers/{k}.png" alt=""><b class="yl">{w}</b></div>'
             for i, (k, x, y, w) in enumerate([('hemsworth', 30, 330, 'RAAAH!'), ('rdj', 300, 250, 'TAKE THAT!'), ('pugh', 560, 340, '!!!'),
                                                ('mackie', 820, 260, 'NOOO!'), ('kirby', 120, 610, 'HYAH!'), ('pascal', 420, 620, 'ARGH!')]))
BROOMS = ''.join(f'<div class="a5br" id="a5-br{i}" style="left:{x}px;top:{y}px"><i class="ball"></i><i class="stick"></i><i class="base"></i><span>{n}</span></div>'
                 for i, (n, x, y) in enumerate([('THANOS', 1240, 150), ('HULK', 1460, 260), ('A DRAGON?', 1080, 380)]))

# ten studios around one globe, red cables into one timeline (seven names stay classified: the script names three)
STUDIOS = [('ILM', 220, 200), ('WETA FX', 1360, 230), ('FRAMESTORE', 200, 520), ('DIGITAL DOMAIN', 470, 110), ('CINESITE', 1000, 140), ('DNEG', 1300, 470),
           ('LOLA VFX', 200, 760), ('SCANLINE VFX', 1150, 790), ('SONY PICTURES IMAGEWORKS', 200, 400), ('RISE FX', 1180, 360)]
WMARKS = ''.join(f'<div class="a5wm{" k" if i < 3 else ""}" id="a5-wm{i}" style="left:{x}px;top:{y}px">{n}</div>' for i, (n, x, y) in enumerate(STUDIOS))
CABLES = ('<svg class="a5cab" viewBox="0 0 1920 1080">' + ''.join(
    f'<path id="a5-cb{i}" pathLength="1" d="M{x + 170} {y + 40} C {x + 170} {y + 300}, {960 + (x - 860) * .3:.0f} {700}, {960 + (x - 860) * .25:.0f} 905"/>' for i, (n, x, y) in enumerate(STUDIOS)) + '</svg>')

# sniper-scope shot counts
STILLS = [('thanos1', 50, 32), ('thanos2', 43, 30), ('nyc', 50, 36), ('ship', 50, 52)]
DATA = [('400+', 'SHOTS', 'DIGITAL DOMAIN', 'JUST THANOS&rsquo;S PURPLE FACE'), ('200+', 'MORE', 'WETA', 'MORE THANOS'),
        ('253', 'SHOTS', 'FRAMESTORE', 'ONE NEW YORK STREET FIGHT'), ('215', 'SHOTS', 'CINESITE', 'INSIDE ONE SPACESHIP')]
RET = ('<svg id="a5-ret" viewBox="0 0 300 300"><circle cx="150" cy="150" r="110" fill="none" stroke="#ff3b30" stroke-width="5"/><circle cx="150" cy="150" r="5" fill="#ff3b30"/>'
       '<path d="M150 10 V90 M150 210 V290 M10 150 H90 M210 150 H290" stroke="#ff3b30" stroke-width="5"/><path d="M40 40 h40 M40 40 v40 M260 40 h-40 M260 40 v40 M40 260 h40 M40 260 v-40 M260 260 h-40 M260 260 v-40" stroke="#fff" stroke-width="4" fill="none"/></svg>')
STRIP = ''.join(f'<i id="a5-fr{i}"><b>{i + 1:02d}</b></i>' for i in range(17))
CUPS = ''.join(f'<img class="a5cup" src="assets/props/a5_cup.png" style="left:{660 + k * 72}px;transform:rotate({(k % 3 - 1) * 4}deg)" alt="">' for k in range(9))
FEATH = ''.join(f'<i class="a5fe" id="a5-fe{i}" style="left:{r.uniform(900, 1600):.0f}px;top:{r.uniform(250, 600):.0f}px"></i>' for i in range(14))
BONES = ('<svg class="a5bones" id="a5-bones" viewBox="0 0 900 520"><g stroke="#39c0ff" stroke-width="5" fill="#39c0ff">'
         '<path d="M440 120 L470 230 L430 330 M470 230 L560 250 L640 300 M470 230 L380 260 L300 330 M430 330 L380 450 M430 330 L500 450" fill="none"/>'
         + ''.join(f'<circle cx="{x}" cy="{y}" r="10"/>' for x, y in [(440, 120), (470, 230), (430, 330), (560, 250), (640, 300), (380, 260), (300, 330), (380, 450), (500, 450)]) + '</g></svg>')

WALL = '<div id="a5-wall">' + ''.join(f'<div class="a5wmon" style="left:{230 + (i % 3) * 500}px;top:{150 + (i // 3) * 330}px"><img src="assets/props/a5_{k}.jpg" alt=""><i class="scan"></i><div class="bar"><i id="a5-wb{i}"></i></div><span>SHOT {n} &middot; RENDERING</span></div>'
    for i, (k, n) in enumerate([('thanos1', '0412'), ('nyc', '1187'), ('ship', '2203'), ('army', '2961'), ('thanos2', '0388'), ('howardEG', '3017')])) + '</div>'

PLATES = ''.join(f'<img class="plate" id="a5-p-{n}" src="assets/plates/a5_{n}.jpg" alt="">' for n in ('cyc', 'stage', 'server', 'dark', 'casino', 'office'))

SCENES = f'''
<div class="sc" id="a5-cum">
 <img class="a5suit" id="a5-sA" src="assets/props/suitA.png" alt="">
 <div class="tape a5old" id="a5-ft1" style="left:1200px;top:250px">FAKE NAME #1</div><div class="tape a5old" id="a5-ft2" style="left:1230px;top:300px">FAKE NAME #2</div>
 <div class="tape a5old" id="a5-ft3" style="left:1190px;top:350px">FAKE NAME #3</div>
 <div class="tape" id="a5-ft4" style="left:1180px;top:420px;font-size:50px;transform:rotate(-6deg)">FAKE NAME #4</div>
 <div class="a5sign" id="a5-ins" style="left:1100px;top:640px">INSERT<br>AVENGER<br>HERE</div>
 <div class="stk" id="a5-cumm" style="left:330px;top:200px;width:640px"><img src="assets/stickers/cumming.png" style="width:100%;display:block" alt="">{DOTS}</div>
 <div class="plateN" id="a5-cname" style="left:360px;top:870px">ALAN CUMMING <b>(NIGHTCRAWLER)</b></div>
 <div class="stamp" id="a5-rem" style="left:200px;top:150px;font-size:64px;transform:rotate(-8deg)">REMEMBER?</div></div>
<div class="sc" id="a5-pjs">{BROOMS}{PJ}
 <div class="stamp" id="a5-3k" style="left:470px;top:340px;transform:rotate(-6deg);font-size:96px">3,000+ VFX SHOTS<small>ENDGAME</small></div></div>
<div class="sc" id="a5-globe">{CABLES}
 <div id="a5-gl"><div class="map" id="a5-mer"><img src="assets/props/a5_world.png" alt=""><img src="assets/props/a5_world.png" alt=""></div><i class="lat"></i><i class="shine"></i></div>{WMARKS}
 <div id="a5-tline"><b>ONE TIMELINE &middot; DOOMSDAY</b>{''.join(f'<i style="left:{x}%;width:{w}%"></i>' for x, w in [(1, 12), (14, 7), (22, 18), (41, 9), (51, 14), (66, 6), (73, 11), (85, 14)])}</div>
 <div id="a5-shad"><small>SHADOW CHECK</small><i class="pw a"></i><i class="pw b"></i><i class="sh a"></i><i class="sh b" id="a5-shb"></i>
  <b id="a5-bad">&#9888; SHADOWS DON&rsquo;T MATCH</b><b class="ok" id="a5-good">&#10003; ONE CAMERA</b></div></div>
<div class="sc" id="a5-scope">
 <div id="a5-frame">{''.join(f'<img class="a5st" id="a5-st{i}" src="assets/props/a5_{k}.jpg" alt="">' for i, (k, x, y) in enumerate(STILLS))}{RET}
  <div class="tape" id="a5-brol" style="left:1060px;top:110px;transform:rotate(4deg)">THANOS (JOSH BROLIN)</div>
  <div id="a5-lock" data-noguard>LOCKED</div></div>
 {''.join(f'<div class="a5dc" id="a5-d{i}"><b>{n}</b><em>{u}</em><span>{s}</span><small>{sub}</small></div>' for i, (n, u, s, sub) in enumerate(DATA))}
 {WALL}<div class="a5bso" id="a5-bso">{''.join(f'<div class="stamp" id="a5-bs{i}">{w}</div>' for i, w in enumerate(['BLOOD', 'SWEAT', 'OVERTIME']))}</div>
 <div id="a5-tgt">TARGET: THE SHEER MATH</div></div>
<div class="sc" id="a5-duck"><div id="a5-spot"></div><img id="a5-dk" src="assets/props/howard1.png" alt=""></div>
<div class="sc" id="a5-blink"><div id="a5-db">DON&rsquo;T BLINK <span>&rarr;</span></div></div>
<div class="sc" id="a5-17"><img id="a5-real" src="assets/props/a5_howardEG.jpg" alt=""><div id="a5-fc">FRAME <b id="a5-fcn">01</b> / 17</div><div id="a5-gone">GONE!</div></div>
<div class="sc" id="a5-rev">
 <div class="art" id="a5-clipR"><img src="assets/props/a5_howardEG.jpg" alt=""><i id="a5-ring"></i><div id="a5-here">HE WAS RIGHT THERE</div></div>
 <div id="a5-call"><small>INCOMING CALL</small><b>MARVEL</b><span>&rarr; VFX VENDOR</span><i>&#9742;</i></div>
 <div class="stamp" id="a5-plus" style="left:1000px;top:640px;transform:rotate(-7deg)">+1 DUCK</div>
 <div id="a5-strip">{STRIP}<em>17 FRAMES</em></div>
 <div class="cap mid a5inl" id="a5-lt" style="font-size:118px">&lt; &frac34; OF A <b>SECOND</b></div>
 <div id="a5-sol"><img src="assets/props/howard1.png" alt=""><div class="lab"><b>0.7 SECONDS</b><br>OF A DUCK</div><div class="solved" id="a5-solv">MYSTERY 2/3 SOLVED</div></div>
 <div class="a5pow" id="a5-achoo">ACHOO!</div></div>
<div class="sc" id="a5-artist">
 <div id="a5-mon"><div class="scr" id="a5-scr"><img id="a5-dz" src="assets/props/howard1.png" alt="">{BONES}<i id="a5-boom"></i>{FEATH}</div>
  <div class="ui">duck_FINAL_v212_USE_THIS_ONE.exr &middot; ZOOM: <b id="a5-zm">100%</b></div><div class="nos" id="a5-nos">NOSTRIL (LEFT)</div></div>
 <div id="a5-desk"></div>{CUPS}<div class="tape" id="a5-c9" style="left:1250px;top:680px;transform:rotate(6deg)">#9</div>
 <div id="a5-clk">4:12 AM</div><img id="a5-art" src="assets/props/a5_artist_desk.png" alt="">
 <div id="a5-pie"><div class="bar"><i id="a5-miss"></i></div><b>MISSED IT: 99%</b><span>SAW THE DUCK: 1%</span></div>
 <div id="a5-fg"><img src="assets/stickers/feige2.png" alt=""><img id="a5-cap" src="assets/stickers/feige2_cap.png" alt=""></div>
 <div id="a5-door"><small>EDIT BAY &middot; DO NOT DISTURB</small><i class="ey" style="left:120px"></i><i class="ey" style="left:170px"></i><i class="ey" style="left:330px"></i><i class="ey" style="left:380px"></i></div></div>
'''
CAPS = '''<div class="cap" id="a5-c1">WITHOUT <b>CGI:</b></div><div class="cap" id="a5-c2"><b>27</b> MILLIONAIRES</div>
<div class="cap" id="a5-c3">IN <b>POLKA-DOT</b> PAJAMAS</div><div class="cap" id="a5-c4">YELLING AT <em>BROOMSTICKS</em></div>
<div class="cap" id="a5-c5">DID YOU <b>CATCH HIM?!</b></div><div class="cap" id="a5-c6"><b>99%</b> OF EARTH</div>
<div class="cap mid" id="a5-capY" style="font-size:220px;top:360px"><em>AND YET</em></div>
<div class="cap" id="a5-c7"><b>TWO GUYS</b> IN A DARK ROOM</div>'''

CSS = '''
.cap[id^="a5-c"]:not(.mid) { bottom:124px; }
#a5-sA { position:absolute; left:1250px; top:150px; height:900px; filter:drop-shadow(0 26px 20px rgba(0,0,0,.45)); transform-origin:50% 100%; }
.a5old { transform:rotate(3deg); opacity:.85; text-decoration:line-through 5px var(--red); font-size:30px; }
.a5sign { position:absolute; padding:16px 22px; background:#f4f1e8; border:5px solid #111; font:700 40px/1.05 Oswald, sans-serif; color:#111; text-align:center; transform:rotate(5deg); box-shadow:0 10px 20px rgba(0,0,0,.5); }
.a5pj { position:absolute; width:300px; height:420px; transform-origin:50% 100%; }
.a5pj img { position:absolute; } .a5pj .hd { left:20px; top:0; width:260px; z-index:2; filter:drop-shadow(0 10px 14px rgba(0,0,0,.6)); }
.a5pj .bd { left:36px; top:200px; width:260px; z-index:1; filter:brightness(2.3) contrast(.9) saturate(.3) drop-shadow(0 0 3px rgba(215,235,255,.95)) drop-shadow(0 0 14px rgba(160,200,255,.45)) drop-shadow(0 14px 16px rgba(0,0,0,.6)); }
.a5pj .mk { position:absolute; width:16px; height:16px; margin:-8px; border-radius:50%; background:#fff; box-shadow:0 0 8px 2px rgba(255,255,255,.9); z-index:1; }
.a5pj .yl { position:absolute; left:200px; top:-40px; padding:6px 16px; background:#fff; border:4px solid #111; border-radius:20px; font:700 36px Oswald, sans-serif; color:var(--red); white-space:nowrap; z-index:3; }
.a5br { position:absolute; width:200px; height:700px; }
.a5br .ball { position:absolute; left:60px; top:0; width:80px; height:80px; border-radius:50%; background:radial-gradient(circle at 35% 35%, #f3ff7a, #c6d920 60%, #8f9e10); border:3px solid #555; }
.a5br .stick { position:absolute; left:94px; top:76px; width:14px; height:560px; background:linear-gradient(90deg, #c79a5b, #8a6430); }
.a5br .base { position:absolute; left:30px; top:630px; width:140px; height:30px; border-radius:6px; background:#333; }
.a5br span { position:absolute; left:110px; top:110px; padding:4px 14px; background:#efe6c8; font:700 32px Oswald, sans-serif; color:#111; white-space:nowrap; transform:rotate(-6deg); box-shadow:0 4px 8px rgba(0,0,0,.4); }
#a5-3k small { display:block; font-size:44px; letter-spacing:.3em; margin-top:6px; }
#a5-gl { position:absolute; left:710px; top:240px; width:500px; height:500px; border-radius:50%; overflow:hidden;
  background:radial-gradient(circle at 38% 34%, #2b6fd8, #0d2a66 62%, #06142f); border:4px solid #9fd0ff; box-shadow:0 0 80px rgba(80,160,255,.5); }
#a5-gl .map { position:absolute; left:0; top:0; width:2000px; height:500px; display:flex; } #a5-gl .map img { width:1000px; height:500px; }
#a5-gl .lat { position:absolute; inset:0; background:repeating-linear-gradient(0deg, transparent 0 60px, rgba(190,225,255,.45) 60px 62px); }
#a5-gl .shine { position:absolute; inset:0; border-radius:50%; background:radial-gradient(circle at 50% 50%, transparent 55%, rgba(0,0,0,.6) 100%); }
.a5wm { position:absolute; padding:10px 24px; background:rgba(8,10,14,.9); border:3px solid #fff; font:700 50px Oswald, sans-serif; color:#fff; letter-spacing:.04em; white-space:nowrap; z-index:4; }
.a5wm s { text-decoration:none; color:#555; } .a5wm.k { font-size:64px; border-color:var(--hl); color:var(--hl); }
.a5wm:not(.k) { font-size:34px; color:#cfd6de; }
.a5cab { position:absolute; inset:0; width:1920px; height:1080px; } .a5cab path { fill:none; stroke:#ff3b30; stroke-width:5; stroke-dasharray:1; stroke-dashoffset:1; filter:drop-shadow(0 0 6px rgba(255,60,48,.9)); }
#a5-tline { position:absolute; left:360px; top:905px; width:1200px; height:80px; background:#11141a; border:4px solid #ff3b30; z-index:5; }
#a5-tline b { position:absolute; left:0; top:-46px; font:700 32px 'JetBrains Mono', monospace; color:#ff8a80; } #a5-tline i { position:absolute; top:12px; height:52px; background:#4f7cff; border-radius:4px; opacity:.85; }
#a5-shad { position:absolute; left:1340px; top:560px; width:400px; height:320px; background:rgba(6,8,12,.9); border:4px solid #fff; z-index:6; }
#a5-shad small { position:absolute; left:16px; top:10px; font:700 24px 'JetBrains Mono', monospace; color:#9fb0c2; }
#a5-shad .pw { position:absolute; top:90px; width:60px; height:130px; border-radius:30px 30px 8px 8px; background:linear-gradient(90deg, #c3c8cd 50%, #8e949a 50%); border:3px solid #464b51; z-index:2; } #a5-shad .pw.a { left:100px; } #a5-shad .pw.b { left:280px; }
#a5-shad .sh { position:absolute; top:205px; width:150px; height:30px; border-radius:50%; background:rgba(0,0,0,.85); transform-origin:10% 50%; } #a5-shad .sh.a { left:120px; transform:rotate(20deg); } #a5-shad .sh.b { left:300px; transform:rotate(160deg); }
#a5-shad b { position:absolute; left:16px; right:16px; bottom:14px; font:700 30px Oswald, sans-serif; color:#ff4a3d; } #a5-shad .ok { color:#2ecc71; }
#a5-frame { position:absolute; left:160px; top:170px; width:1600px; height:666px; overflow:hidden; border:6px solid #e9e2d2; box-shadow:0 40px 80px rgba(0,0,0,.8); background:#000; }
.a5st { position:absolute; left:0; top:0; width:1600px; height:666px; object-fit:cover; }
#a5-ret { position:absolute; left:0; top:0; width:300px; height:300px; margin:-150px 0 0 -150px; z-index:3; }
#a5-lock { position:absolute; left:0; top:0; padding:4px 14px; background:#ff3b30; font:700 30px 'JetBrains Mono', monospace; color:#fff; z-index:4; }
.a5dc { position:absolute; left:420px; top:600px; width:760px; padding:14px 30px 18px; background:rgba(6,8,12,.92); border-left:12px solid var(--hl); box-shadow:0 20px 40px rgba(0,0,0,.7); z-index:5; }
.a5dc b { font:700 120px/1 Oswald, sans-serif; color:var(--hl); } .a5dc em { font:700 60px Oswald, sans-serif; font-style:normal; color:#fff; margin-left:16px; }
.a5dc span { display:block; font:700 44px Oswald, sans-serif; color:#fff; letter-spacing:.04em; } .a5dc small { display:block; font:700 30px 'JetBrains Mono', monospace; color:#ff8a80; margin-top:6px; }
.a5bso { position:absolute; left:0; right:0; top:330px; display:flex; justify-content:center; gap:30px; z-index:6; }
.a5bso .stamp { position:relative; font-size:74px; transform:rotate(-6deg); background:rgba(20,6,6,.85); }
#a5-wall { position:absolute; inset:0; }
.a5wmon { position:absolute; width:460px; height:290px; background:#05070a; border:12px solid #1c1f25; border-radius:8px; overflow:hidden; box-shadow:0 0 40px rgba(80,160,255,.3), 0 20px 40px rgba(0,0,0,.7); }
.a5wmon img { width:100%; height:190px; object-fit:cover; opacity:.8; } .a5wmon .scan { position:absolute; left:0; right:0; top:0; height:6px; background:rgba(120,200,255,.6); }
.a5wmon .bar { position:absolute; left:14px; right:14px; bottom:44px; height:14px; background:#222; } .a5wmon .bar i { display:block; height:100%; background:#39c0ff; }
.a5wmon span { position:absolute; left:14px; bottom:8px; font:700 22px 'JetBrains Mono', monospace; color:#9fd0ff; }
#a5-tgt { position:absolute; left:200px; top:110px; padding:6px 18px; background:#ff3b30; font:700 40px 'JetBrains Mono', monospace; color:#fff; }
#a5-spot { position:absolute; left:760px; top:280px; width:400px; height:520px; border-radius:50%; background:radial-gradient(ellipse, rgba(255,250,235,.55), rgba(255,250,235,.12) 55%, rgba(0,0,0,0) 72%); }
#a5-dk { position:absolute; left:850px; top:400px; width:220px; filter:drop-shadow(0 16px 14px rgba(0,0,0,.9)); }
#a5-db { position:absolute; left:0; right:0; top:420px; text-align:center; font:700 180px/1 Oswald, sans-serif; color:#fff; letter-spacing:.02em; text-shadow:0 10px 0 #000; }
#a5-db span { color:var(--red); }
#a5-real { position:absolute; left:-10px; top:136px; width:1940px; }
#a5-fc { position:absolute; left:130px; top:90px; padding:6px 18px; background:rgba(0,0,0,.8); border:3px solid #ff3b30; font:700 48px 'JetBrains Mono', monospace; color:#fff; z-index:3; } #a5-fc b { color:#ff3b30; }
#a5-gone { position:absolute; left:0; right:0; top:380px; text-align:center; font:700 260px/1 Oswald, sans-serif; color:var(--red); text-shadow:0 10px 0 #000; }
#a5-17 { background:#000; }
#a5-clipR { left:150px; top:170px; width:1300px; padding:18px; transform:perspective(1600px) rotateY(6deg) rotate(-1.5deg); }
#a5-clipR img { display:block; width:100%; }
#a5-ring { position:absolute; left:calc(18px + 1264px * .729 - 70px); top:calc(18px + 1264px * .4167 * .775 - 70px); width:140px; height:140px; border:8px solid #ff3b30; border-radius:50%; box-shadow:0 0 20px rgba(255,59,48,.8); }
#a5-here { position:absolute; left:600px; top:-56px; padding:6px 18px; background:#ff3b30; font:700 44px Oswald, sans-serif; color:#fff; white-space:nowrap; transform:rotate(3deg); }
#a5-call { position:absolute; left:1380px; top:200px; width:380px; height:520px; border-radius:46px; background:#0b0d12; border:8px solid #2a2f38; text-align:center; padding-top:60px; box-shadow:0 30px 60px rgba(0,0,0,.8); }
#a5-call small { display:block; font:700 24px 'JetBrains Mono', monospace; color:#9fb0c2; } #a5-call b { display:block; font:700 76px Oswald, sans-serif; color:#fff; margin-top:16px; }
#a5-call span { display:block; font:700 40px Oswald, sans-serif; color:var(--hl); } #a5-call i { display:block; margin:60px auto 0; width:130px; height:130px; border-radius:50%; background:#2ecc71; font:700 80px/130px serif; color:#fff; font-style:normal; }
#a5-strip { position:absolute; left:140px; top:690px; width:1640px; height:200px; padding:20px 20px 0; background:#111; border-top:14px dotted #eee; border-bottom:14px dotted #eee; display:flex; gap:8px; z-index:6; }
#a5-strip i { flex:1; height:110px; background:#2a2f38; position:relative; } #a5-strip i b { position:absolute; left:0; right:0; bottom:-36px; text-align:center; font:700 22px 'JetBrains Mono', monospace; color:#aaa; }
#a5-strip em { position:absolute; left:0; right:0; top:-120px; text-align:center; font:700 110px/1 Oswald, sans-serif; font-style:normal; color:var(--hl); text-shadow:0 6px 0 #000; }
.a5inl { z-index:7; }
#a5-sol { position:absolute; left:1200px; top:170px; width:540px; height:520px; background:rgba(8,10,14,.92); border:4px solid #fff; z-index:8; box-shadow:0 30px 60px rgba(0,0,0,.7); }
#a5-sol img { position:absolute; left:20px; top:150px; width:280px; } #a5-sol .lab { position:absolute; left:300px; top:190px; font:700 66px/0.95 Oswald, sans-serif; color:#fff; } #a5-sol .lab b { color:var(--hl); }
#a5-solv { left:24px; top:40px; font-size:46px; }
.a5pow { position:absolute; left:760px; top:300px; width:480px; height:320px; padding-top:110px; text-align:center; font:700 96px/1 Oswald, sans-serif; color:#111; background:#ffd24a; z-index:9;
  clip-path:polygon(50% 0, 61% 24%, 88% 8%, 78% 36%, 100% 46%, 78% 58%, 92% 88%, 62% 74%, 50% 100%, 38% 74%, 8% 90%, 22% 58%, 0 46%, 22% 36%, 12% 8%, 39% 24%); }
#a5-mon { position:absolute; left:760px; top:110px; width:1000px; height:590px; background:#05070a; border:22px solid #1c1f25; border-radius:16px; box-shadow:0 0 120px rgba(80,160,255,.35), 0 40px 80px rgba(0,0,0,.8); }
#a5-mon .scr { position:absolute; inset:0 0 56px 0; overflow:hidden; background:#1a1f28; }
#a5-dz { position:absolute; left:300px; top:20px; width:380px; transform-origin:56% 52%; }
.a5bones { position:absolute; left:40px; top:0; width:900px; height:520px; }
#a5-boom { position:absolute; inset:0; background:radial-gradient(circle at 70% 40%, rgba(255,170,60,.8), rgba(255,90,20,.3) 40%, transparent 70%); mix-blend-mode:screen; }
.a5fe { position:absolute; width:26px; height:60px; border-radius:50% 50% 50% 50% / 80% 80% 20% 20%; background:#f4f1e8; border:2px solid #b8b2a2; }
#a5-mon .ui { position:absolute; left:0; right:0; bottom:0; height:56px; padding:10px 20px; background:#11141a; font:700 26px 'JetBrains Mono', monospace; color:#9fb0c2; white-space:nowrap; overflow:hidden; }
#a5-mon .ui b { color:var(--hl); }
.a5nos, #a5-nos { position:absolute; left:560px; top:160px; padding:4px 14px; background:#ff3b30; font:700 32px 'JetBrains Mono', monospace; color:#fff; }
#a5-desk { position:absolute; left:-100px; right:-100px; top:800px; height:400px; background:linear-gradient(180deg, #3a2a1c, #1d140c); border-top:6px solid #5a4330; }
.a5cup { position:absolute; top:740px; width:92px; filter:drop-shadow(0 6px 6px rgba(0,0,0,.6)); }
#a5-clk { position:absolute; left:170px; top:140px; z-index:3; padding:6px 20px; background:#000; border:4px solid #333; font:700 70px 'JetBrains Mono', monospace; color:#ff2a2a; text-shadow:0 0 16px #ff2a2a; }
#a5-art { position:absolute; left:40px; top:250px; height:780px; transform-origin:50% 100%; filter:drop-shadow(0 20px 20px rgba(0,0,0,.7)); }
#a5-pie { position:absolute; left:780px; top:180px; width:960px; padding:30px 40px; background:rgba(6,8,12,.94); border:4px solid #fff; z-index:5; }
#a5-pie .bar { height:70px; background:#2ecc71; border:3px solid #fff; } #a5-pie .bar i { display:block; height:100%; width:0; background:var(--red); }
#a5-pie b { display:block; margin-top:16px; font:700 76px Oswald, sans-serif; color:var(--red); } #a5-pie span { font:700 40px Oswald, sans-serif; color:#2ecc71; }
#a5-fg { position:absolute; left:1290px; top:560px; width:440px; height:528px; z-index:7; transform-origin:50% 100%; }
#a5-fg img { position:absolute; left:0; top:0; width:440px; filter:drop-shadow(0 16px 20px rgba(0,0,0,.65)); }
#a5-cap { transform-origin:48.9% 24.8%; }
#a5-door { position:absolute; left:660px; top:160px; width:600px; height:700px; background:#06070a; border:16px solid #2a1d12; box-shadow:0 0 0 4px #000, 0 40px 80px rgba(0,0,0,.9); z-index:8; }
#a5-door small { position:absolute; left:0; right:0; top:40px; text-align:center; font:700 34px 'JetBrains Mono', monospace; color:#ff4a3d; }
#a5-door .ey { position:absolute; top:330px; width:34px; height:18px; border-radius:50%; background:#fff6c8; box-shadow:0 0 14px #fff2a0; }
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
const draw5 = (id, t, d = .3) => tl.fromTo(id, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, ease: 'power2.out', immediateRender: false }, t);
const t17 = t.le34 + .06, tGone = t17 + 17 * F, tRev = t.l35 + .32;
shot('#a5-cum', '#a5-p-cyc', t.s, t.without - .05); shot('#a5-pjs', '#a5-p-stage', t.without - .05, t.l31 - .02); shot('#a5-globe', '#a5-p-server', t.l31 - .02, t.look - .05);
shot('#a5-scope', '#a5-p-dark', t.look - .05, t.le32 + .02); shot('#a5-duck', '#a5-p-dark', t.le32 + .02, t.l34 - .1); shot('#a5-blink', '#a5-p-dark', t.l34 - .1, t17);
shot('#a5-17', null, t17, tRev); shot('#a5-rev', '#a5-p-casino', tRev, t.l36 - .02); shot('#a5-artist', '#a5-p-office', t.l36 - .02, t.end);

// 1. Cumming, alone on the green cyc, acting his heart out opposite FAKE NAME #4
fr([[t.s, 1.0, 1.05], [t.fake - .05, 1.32, 1.4, '74% 36%', -1.5], [t.green - .1, 1.15, 1.2, '40% 30%', 1.5]], t.without - .05);
tl.fromTo('#a5-cumm', { y: 700 }, { y: 0, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.s); slideIn('#a5-sA', t.s + .1, 700);
hidden('#a5-cname', '#a5-ft1', '#a5-ft2', '#a5-ft3', '#a5-ft4', '#a5-ins', '#a5-rem');
tl.fromTo('#a5-rem', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.remember); off('#a5-rem', t.fake - .05);
pop('#a5-cname', t.remember + .5, { y: 60 }); [1, 2, 3].forEach(i => pop('#a5-ft' + i, t.remember + .2 + i * .15)); pop('#a5-ft4', t.fake - .05, { scale: 2.4 }); pop('#a5-ins', t.green - .3);
[[t.remember + .6, 1], [t.fake + .2, 1], [t.green, -1], [t.green + .5, 1]].forEach(([a, d]) => turn('#a5-cumm', a, d, 10));
tl.to('#a5-cumm', { rotation: -12, x: -30, duration: .15, ease: 'power3.out' }, t.fake + .7); tl.to('#a5-cumm', { rotation: 0, x: 0, duration: .25 }, t.green + .9);
bob('#a5-sA', t.s + .4, t.without - .2, 1.5, .6);

// 2. without CGI: 27 millionaires in polka-dot pajamas yelling at broomsticks; Endgame needed 3,000+ VFX shots
fr([[t.without - .05, 1.0, 1.05], [t.n27 - .05, 1.22, 1.28, '35% 45%', -1.5], [t.polka - .05, 1.38, 1.44, '30% 62%', 1.5], [t.yelling - .05, 1.0, 1.05],
        [t.broom - .05, 1.35, 1.42, '76% 30%', -2], [t.endgame - .1, 1.0, 1.05], [t.three - .05, 1.28, 1.34, '50% 45%', 2]], t.l31 - .02);
tl.set('.a5pj .yl', { autoAlpha: 0 }, 0); hidden('#a5-3k');
for (let i = 0; i < 6; i++) { tl.fromTo('#a5-pj' + i, { y: 700 }, { y: 0, duration: .24, ease: 'back.out(1.5)', immediateRender: false }, t.without + i * .08);
  bob('#a5-pj' + i, t.without + .4 + i * .05, t.l31 - .2, 5, .22 + i * .02);
  tl.fromTo('#a5-pj' + i + ' .yl', { autoAlpha: 0, scale: .3 }, { autoAlpha: 1, scale: 1, duration: .12, ease: 'back.out(2)', immediateRender: false }, t.yelling + i * .1);
  jitter('#a5-pj' + i + ' .hd', t.yelling + i * .05, 10, 6, 4); }
['#a5-br0', '#a5-br1', '#a5-br2'].forEach((b, i) => { tl.fromTo(b, { autoAlpha: 0, x: 150 }, { autoAlpha: 1, x: 0, duration: .24, ease: 'back.out(1.5)', immediateRender: false }, t.without + .2 + i * .1); jitter(b, t.yelling + .3 + i * .2, 10, 4, 2); });
cap('#a5-c1', t.without, t.n27 - .1); cap('#a5-c2', t.n27 - .05, t.polka - .1); cap('#a5-c3', t.polka - .05, t.yelling - .1); cap('#a5-c4', t.yelling - .05, t.endgame - .15);
tl.fromTo('#a5-3k', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.three - .05);
shake(t.three + .1, 16); flash(t.three + .08, .3);

// 3. ten VFX studios slam around a spinning globe; red cables fire into one timeline; the shadow check
fr([[t.l31 - .02, 1.0, 1.05], [t.ten - .05, 1.18, 1.24, '50% 45%', -1.5], [t.ilm - .05, 1.32, 1.38, '18% 26%', 1.5], [t.weta - .05, 1.25, 1.3, '82% 26%', -1.5], [t.framestore - .05, 1.0, 1.04],
        [t.planet - .1, 1.22, 1.28, '50% 60%'], [t.shadow - .05, 1.45, 1.5, '86% 70%', -2], [t.one - .05, 1.16, 1.2, '80% 80%', 1.5]], t.look - .05);
tl.fromTo('#a5-mer', { x: 0 }, { x: -700, duration: t.look - t.l31, ease: 'none', immediateRender: false }, t.l31 - .02);
tl.fromTo('#a5-gl', { scale: .2, rotation: -40 }, { scale: 1, rotation: 0, duration: .4, ease: 'back.out(1.4)', immediateRender: false }, t.l31);
tl.set('.a5wm', { autoAlpha: 0 }, 0); hidden('#a5-bad', '#a5-good', '#a5-shad');
const slams = [t.ilm - .03, t.weta - .03, t.framestore - .03].concat([0, 1, 2, 3, 4, 5, 6].map(k => t.ten + .1 + k * .2));
slams.forEach((a, i) => { tl.fromTo('#a5-wm' + i, { autoAlpha: 0, scale: 1.4, rotation: (i % 2 ? 8 : -8) }, { autoAlpha: 1, scale: 1, rotation: 0, duration: .12, ease: 'power4.in', immediateRender: false }, a);
  draw5('#a5-cb' + i, a + .1, .35); });
[t.ilm, t.weta, t.framestore].forEach(a => shake(a + .1, 10));
pop('#a5-shad', t.planet + .3); pop('#a5-bad', t.shadow); tl.set('#a5-bad', { autoAlpha: 0 }, t.one - .05);
tl.to('#a5-shb', { rotation: 20, duration: .2, ease: 'back.out(2)' }, t.one - .05); pop('#a5-good', t.one);

// 4. the sniper scope: shot counts locked onto the stills; blood, sweat and overtime
fr([[t.look - .05, 1.0, 1.05], [t.l32 - .02, 1.0, 1.04], [t.dd400 - .05, 1.26, 1.3, '50% 50%', -1.5], [t.brolin - .05, 1.15, 1.2, '62% 40%'],
        [t.purple - .05, 1.28, 1.32, '50% 50%', 1.5], [t.weta2 - .05, 1.0, 1.05], [t.fs - .05, 1.0, 1.05], [t.n253 - .05, 1.28, 1.34, '40% 50%', -1.5],
        [t.new - .05, 1.28, 1.32, '55% 50%', 1.5], [t.cinesite - .05, 1.0, 1.05], [t.n215 - .05, 1.26, 1.3, '50% 50%', 2], [t.spaceship - .05, 1.28, 1.32, '50% 52%', -1.5],
        [t.every - .05, 1.0, 1.06], [t.sweat - .05, 1.12, 1.16, '50% 45%', -1.5]], t.le32 + .02);
const STP = ''' + str([[x, y] for k, x, y in STILLS]) + ''';
const sw = [t.l32 - .02, t.weta2 - .05, t.fs - .05, t.cinesite - .05, t.le32 + .02];
tl.set('.a5st', { autoAlpha: 0 }, 0); tl.set('.a5dc', { autoAlpha: 0 }, 0); hidden('#a5-brol', '#a5-lock', '#a5-bso', '#a5-tgt'); tl.set('.a5bso .stamp', { autoAlpha: 0 }, 0);
on('#a5-st0', t.look - .05);
tl.fromTo('#a5-tgt', { autoAlpha: 0, x: -80 }, { autoAlpha: 1, x: 0, duration: .2, ease: 'back.out(1.6)', immediateRender: false }, t.look); off('#a5-tgt', t.l32 - .02);
tl.fromTo('#a5-ret', { x: 200, y: 120 }, { x: 1300, y: 500, duration: t.l32 - t.look, ease: 'sine.inOut', immediateRender: false }, t.look - .05);
[0, 1, 2, 3].forEach(i => { const a = sw[i], b = sw[i + 1], lockT = [t.dd400, t.n200, t.n253, t.n215][i];
  if (i) { on('#a5-st' + i, a); off('#a5-st' + (i - 1), a); }
  tl.fromTo('#a5-st' + i, { scale: 1.12 }, { scale: 1.0, duration: b - a, ease: 'none', immediateRender: false }, a);
  const px = STP[i][0] / 100 * 1600, py = STP[i][1] / 100 * 666;
  tl.fromTo('#a5-ret', { x: px + 380, y: py + 220, scale: 1.6, rotation: 40 }, { x: px, y: py, scale: 1, rotation: 0, duration: lockT - a - .05, ease: 'power3.out', immediateRender: false }, a + .02);
  tl.set('#a5-lock', { x: px + 120, y: py - 140 }, lockT - .05); tl.fromTo('#a5-lock', { autoAlpha: 0 }, { autoAlpha: 1, duration: .05, immediateRender: false }, lockT - .05); off('#a5-lock', lockT + .5);
  tl.fromTo('#a5-d' + i, { autoAlpha: 0, x: -120 }, { autoAlpha: 1, x: 0, duration: .2, ease: 'back.out(1.5)', immediateRender: false }, lockT - .05); off('#a5-d' + i, Math.min(b, t.every - .05));
  shake(lockT + .05, 8); });
pop('#a5-brol', t.brolin - .05); off('#a5-brol', t.weta2 - .05); off('#a5-st3', t.every - .05); off('#a5-ret', t.every - .05);
on('#a5-bso', t.every - .05); [t.blood, t.sweat, t.overtime].forEach((a, i) => { tl.fromTo('#a5-bs' + i, { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .12, ease: 'power4.in', immediateRender: false }, a - .04); shake(a + .06, 12); });
off('#a5-frame', t.every - .05); tl.set('#a5-frame', { autoAlpha: 1 }, t.le32 + .02);
// the render farm behind the stamps: six monitors still rendering, a scanline running, the wall drifting
off('#a5-p-dark', t.every - .05); on('#a5-p-server', t.every - .05); off('#a5-p-server', t.le32 + .02); hidden('#a5-wall'); on('#a5-wall', t.every - .05);
tl.fromTo('#a5-wall', { x: 30 }, { x: -30, duration: t.le32 - t.every + .07, ease: 'none', immediateRender: false }, t.every - .05);
for (let i = 0; i < 6; i++) tl.fromTo('#a5-wb' + i, { width: (10 + i * 13) + '%' }, { width: (40 + i * 9) + '%', duration: t.le32 - t.every, ease: 'none', immediateRender: false }, t.every - .05);
tl.fromTo('.a5wmon .scan', { y: 0 }, { y: 250, duration: .9, repeat: 3, ease: 'none', immediateRender: false }, t.every - .05);

// 5. DEAD SILENCE: black, then a tiny spotlight on a small duck, one squeak
fr([[t.le32 + .02, 1.0, 1.0], [t.l33 - .08, 1.0, 1.1]], t.l34 - .1);
on('#black', t.le32 + .02); off('#black', t.l33 - .08);
tl.fromTo('#a5-spot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 2 * F, immediateRender: false }, t.l33 - .08); hidden('#a5-dk'); on('#a5-dk', t.l33 - .08);
tl.to('#a5-dk', { rotation: -8, y: -10, duration: .08 }, t.duck + .4); tl.to('#a5-dk', { rotation: 0, y: 0, duration: .2 }, t.duck + .48);

// 6. THE BLINK CHALLENGE: DON'T BLINK ->, then the real moment for exactly 17 frames with a frame counter, GONE!
fr([[t.l34 - .1, 1.12, 1.0], [t17, 1.0, 1.0], [tGone, 1.0, 1.04]], tRev);
tl.fromTo('#a5-db', { scale: 1.1, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .12, ease: 'power4.in', immediateRender: false }, t.l34 - .1); shake(t.l34 + .02, 10);
tl.fromTo('#a5-db span', { x: 0 }, { x: 30, duration: .25, yoyo: true, repeat: 5, ease: 'sine.inOut', immediateRender: false }, t.l34 + .1);
hidden('#a5-real', '#a5-fc', '#a5-gone');
on('#a5-real', t17); off('#a5-real', t17 + 17 * F); on('#a5-fc', t17); off('#a5-fc', t17 + 17 * F);   // exactly 17 frames
for (let i = 0; i < 17; i++) tl.set('#a5-fcn', { textContent: String(i + 1).padStart(2, '0') }, t17 + i * F);
flash(t17 - 2 * F, .7);   // ends exactly as the first duck frame appears
tl.fromTo('#a5-gone', { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: 3 * F, ease: 'power4.in', immediateRender: false }, tGone); shake(tGone + .05, 14);

// 7. the reveal: he was right there; a phone call added him; 17 frames; MYSTERY 2/3 SOLVED; a sneeze
fr([[tRev, 1.0, 1.05], [t.late - .05, 1.45, 1.52, '68% 56%', -1.5], [t.somebody - .05, 1.0, 1.05], [t.added - .05, 1.3, 1.36, '55% 55%', 1.5],
        [t.n17 - .05, 1.0, 1.04], [t.less - .05, 1.2, 1.26, '50% 42%', -1.5], [t.second - .05, 1.0, 1.05], [t.sneeze - .05, 1.3, 1.36, '50% 50%', 2]], t.l36 - .02);
tl.fromTo('#a5-clipR', { y: 120, rotation: -5 }, { y: 0, rotation: -1.5, duration: .22, ease: 'power3.out', immediateRender: false }, tRev);
hidden('#a5-ring', '#a5-here', '#a5-call', '#a5-plus', '#a5-strip', '#a5-lt', '#a5-sol', '#a5-solv', '#a5-achoo');
tl.fromTo('#a5-ring', { autoAlpha: 0, scale: 3 }, { autoAlpha: 1, scale: 1, duration: .16, ease: 'power3.in', immediateRender: false }, tRev + .25); pop('#a5-here', tRev + .5);
cap('#a5-c5', tRev + .02, t.late - .05);
tl.fromTo('#a5-call', { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.somebody - .05);
jitter('#a5-call', t.somebody + .2, 18, 6, 2); off('#a5-call', t.n17 - .05);
tl.fromTo('#a5-plus', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.added); shake(t.added + .1, 10); off('#a5-plus', t.n17 - .05);
tl.fromTo('#a5-strip', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: .2, ease: 'back.out(1.4)', immediateRender: false }, t.n17 - .1);
for (let i = 0; i < 17; i++) tl.set('#a5-fr' + i, { backgroundColor: '#ffd24a' }, t.n17 + .1 + i * .04);
off('#a5-strip', t.less - .05); cap('#a5-lt', t.less - .05, t.second - .1);
tl.fromTo('#a5-sol', { autoAlpha: 0, x: 40, rotation: 4 }, { autoAlpha: 1, x: 0, rotation: 0, duration: .24, ease: 'back.out(1.4)', immediateRender: false }, t.second - .05);
tl.fromTo('#a5-solv', { autoAlpha: 0, scale: 1.4, rotation: -20 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: .14, ease: 'power4.in', immediateRender: false }, t.second + .45);
shake(t.second + .55, 14); flash(t.second + .55, .3);
pop('#a5-achoo', t.sneeze - .05); shake(t.sneeze + .05, 20); off('#a5-achoo', t.l36 - .02);

// 8. the artist at 4:12 AM, 9th espresso, 4,000% into a duck nostril; 99% missed it; AND YET; Feige's sombrero cap; two guys in a dark room
fr([[t.l36 - .02, 1.0, 1.05], [t.rig - .05, 1.3, 1.36, '66% 40%', -1.5], [t.feathers - .05, 1.45, 1.5, '68% 38%', 1.5], [t.lighting - .05, 1.0, 1.05],
        [t.talking - .05, 1.5, 1.56, '70% 36%'], [t.n99 - .05, 1.0, 1.05], [t.nacho - .1, 1.3, 1.36, '30% 72%', -2], [t.andyet - .05, 1.0, 1.0],
        [t.whilst - .05, 1.0, 1.05], [t.lasers - .05, 1.3, 1.36, '86% 74%', 1.5], [t.two - .1, 1.22, 1.3, '50% 48%']], t.end);
slideIn('#a5-art', t.l36 - .02, -600); bob('#a5-art', t.l36 + .2, t.end - .2, 2, .5);
tl.set('#a5-bones', { autoAlpha: 0 }, 0); tl.set('.a5fe', { autoAlpha: 0 }, 0); hidden('#a5-boom', '#a5-nos', '#a5-pie', '#a5-fg', '#a5-door', '#a5-c9');
pop('#a5-c9', t.l36 + .6);
tl.fromTo('#a5-bones', { autoAlpha: 0, scale: 1.3 }, { autoAlpha: 1, scale: 1, duration: .2, ease: 'back.out(1.6)', immediateRender: false }, t.rig - .05);
for (let i = 0; i < 14; i++) tl.fromTo('#a5-fe' + i, { autoAlpha: 1, y: 0, rotation: 0 }, { y: 300 + rnd() * 200, x: (rnd() - .5) * 200, rotation: (rnd() - .5) * 400, duration: 1.4, ease: 'sine.in', immediateRender: false }, t.feathers - .1 + i * .05);
tl.set('.a5fe', { autoAlpha: 0 }, t.lighting); tl.set('#a5-bones', { autoAlpha: 0 }, t.talking - .05);
for (let i = 0; i < 6; i++) tl.set('#a5-boom', { autoAlpha: i % 2 ? .25 : 1 }, t.lighting + i * .14); off('#a5-boom', t.talking - .05);
tl.to('#a5-dz', { scale: 14, duration: t.n99 - t.talking + .2, ease: 'power3.in' }, t.talking - .05); pop('#a5-nos', t.talking + .5);
const zm = { v: 100 }; tl.to(zm, { v: 4000, duration: t.n99 - t.talking + .2, ease: 'power3.in', onUpdate: () => { document.querySelector('#a5-zm').textContent = Math.round(zm.v).toLocaleString('en-US') + '%'; } }, t.talking - .05);
tl.fromTo('#a5-pie', { autoAlpha: 0, y: -80 }, { autoAlpha: 1, y: 0, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.n99 - .05);
tl.fromTo('#a5-miss', { width: '0%' }, { width: '99%', duration: .8, ease: 'power2.out', immediateRender: false }, t.n99 + .1); off('#a5-pie', t.andyet - .05);
cap('#a5-c6', t.n99 - .02, t.nacho - .15);
impact('#a5-capY', t.andyet, t.whilst - .05); shake(t.andyet + .05, 18); flash(t.andyet + .02, .45);
tl.fromTo('#a5-fg', { autoAlpha: 1, y: 600 }, { y: 0, duration: .26, ease: 'back.out(1.6)', immediateRender: false }, t.whilst);
tl.set('#a5-cap', { scale: 3 }, 0); bob('#a5-fg', t.whilst + .3, t.two - .2, 3, .45);
tl.fromTo('#a5-door', { autoAlpha: 0, scale: .4 }, { autoAlpha: 1, scale: 1, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.two - .1);
tl.set('#a5-door .ey', { scaleY: 1 }, 0); [0, 1].forEach(k => { tl.set('#a5-door .ey', { scaleY: .1 }, t.two + .6 + k * .8); tl.set('#a5-door .ey', { scaleY: 1 }, t.two + .7 + k * .8); });
cap('#a5-c7', t.two - .05, t.end);
guard('a5');
'''

def hud(t):
    return [dict(t=t['ten'], av=3, bpm=240, st='STATUS: CRITICAL', label='10 VFX STUDIOS'),
            dict(t=t['l36'], label='VFX ARTIST SLEEP: 0 HRS', labelFor=5.0)]

def cues(t):
    t17 = t['le34'] + .06; tRev = t['l35'] + .32
    c = [('hiss', t['s'], .5), ('impact', t['remember'], .35), ('slap', t['fake'] - .05, .5), ('slap', t['s'] + .1, .35), ('whoosh2', t['green'] - .1, .35)]
    c += [('whoosh', t['without'] - .15, .5)] + [('slap', t['without'] + i * .08, .25, (i - 3) * .25) for i in range(6)]
    c += [('whoosh2', t['polka'] - .05, .35), ('slap', t['broom'] - .05, .4), ('metal', t['three'] - .05, .7), ('impact', t['three'], .5)]
    c += [('servers', t['l31'] - .02, .35), ('whoosh', t['l31'] - .1, .5)]
    c += [('impact', t['ten'] + .1 + k * .2, .25, (k - 3) * .2) for k in range(7)] + [('metal', x, .55) for x in (t['ilm'] - .03, t['weta'] - .03, t['framestore'] - .03)]
    c += [('beep:880:0.12', t['shadow'], .2), ('beep:660:0.16', t['shadow'] + .14, .2), ('beep:1320:0.1', t['one'], .22)]
    c += [('whoosh', t['look'] - .1, .45)]
    for a in (t['dd400'], t['n200'], t['n253'], t['n215']): c += [('beep:1760:0.06', a - .2, .25), ('beep:1760:0.06', a - .1, .25), ('beep:2349:0.12', a - .02, .3)]
    c += [('shutter', x, .45) for x in (t['weta2'] - .05, t['fs'] - .05, t['cinesite'] - .05)]
    c += [('metal', x - .04, .6) for x in (t['blood'], t['sweat'], t['overtime'])]
    c += [('duck', t['duck'] + .4, .9)]                                      # the one rubber squeak after "the duck"
    c += [('impact', t['l34'] - .1, .4), ('flash', t17, .7), ('shutter', t17, .4), ('whoosh2', t17 + 17 / 24, .5), ('impact', t17 + 17 / 24 + .05, .4)]
    c += [('tear', tRev, .4), ('marker', tRev + .25, .5)] + [('beep:1400:0.05', t['somebody'] + .2 + k * .09, .14) for k in range(8)]
    c += [('metal', t['added'], .55), ('whoosh', t['n17'] - .1, .45)] + [('beep:1046:0.03', t['n17'] + .1 + i * .04, .1) for i in range(17)]
    c += [('whoosh', t['second'] - .1, .45), ('metal', t['second'] + .45, .7), ('impact', t['second'] + .5, .4), ('slap', t['sneeze'], .6)]
    c += [('espresso', t['l36'] - .02, .35), ('whoosh', t['l36'] - .1, .4), ('marker', t['rig'], .4), ('riffle', t['feathers'] - .1, .35),
          ('impact', t['lighting'], .35), ('sub', t['lighting'], .4), ('riser', t['talking'] - .1, .35), ('whoosh2', t['n99'] - .05, .4), ('slap', t['nacho'], .45),
          ('sub', t['andyet'], .9), ('impact', t['andyet'], .5), ('slap', t['whilst'] + .05, .45), ('whoosh', t['two'] - .15, .4)]
    return c

def music(t, M):
    # lonely low strings under the empty green room, then the groove back for the pajamas
    M.ev(t['s'], 'cellos', 'D3', t['without'] - t['s'], .3, 0, .4); M.ev(t['s'], 'violins_trem', 'A4', t['without'] - t['s'], .18, .3, .25)
    M.groove(t['without'] - .05, t['l31'] - .1, vel=.72); M.stab(t['three'], .8)
    # ten orchestral stabs on the ten studio names
    for a in [t['ten'] + .1 + k * .2 for k in range(7)] + [t['ilm'] - .03, t['weta'] - .03, t['framestore'] - .03]: M.stab(a, .72)
    M.ev(t['ten'], 'violins_trem', 'D5', t['look'] - t['ten'], .28, .3, .35); M.ev(t['ten'], 'contrabass', 'D2', t['look'] - t['ten'], .35, 0, .5)
    # the scope: pulsing timpani and tremolo, a hit on every lock
    tt = t['look'] - .05
    while tt < t['le32'] - .2: M.ev(tt, 'timpani', 'D2', .5, .45, 0, .55); tt += M.beat
    M.ev(t['look'], 'violins_trem', 'A4', t['le32'] - t['look'], .25, .3, .35); M.ev(t['look'], 'cellos', 'D3', t['le32'] - t['look'], .3, -.2, .4)
    for a in (t['dd400'], t['n200'], t['n253'], t['n215']): M.hit(a, .65)
    for a in (t['blood'], t['sweat'], t['overtime']): M.stab(a - .04, .85)
    # the reveal: a pizzicato sneak back in
    M.ev(t['l35'], 'drum_kit', 'crash_left', 1.6, .7, -.3, .6); M.hit(t['l35'], .8)
    PZ = ['D4', 'F4', 'A4', 'F4', 'G4', 'E4', 'C#4', 'E4']; tt, i = t['l35'] + .3, 0
    while tt < t['l36'] - .2: M.ev(tt, 'violins_pizz', PZ[i % 8], .2, .5, .2, .6); M.ev(tt, 'contrabass_pizz', 'D2' if i % 4 < 2 else 'A1', .25, .55, 0, .7) if i % 2 == 0 else None; tt += M.beat; i += 1
    M.stab(t['second'] + .45, .8)
    # a tragic solo violin over the artist
    MEL = [('A4', 1.2), ('D5', 1.6), ('F5', 1.2), ('E5', .8), ('D5', 1.2), ('C#5', 1.6), ('D5', 1.0), ('A5', 2.2), ('G5', .8), ('F5', 1.2), ('E5', 2.0)]
    tt = t['l36'] + .1
    for p, d in MEL:
        if tt > t['andyet'] - .2: break
        M.ev(tt, 'violin', p, d * .95, .55, .15, .7); tt += d
    M.ev(t['l36'], 'cellos', 'D3', t['andyet'] - t['l36'], .28, -.2, .45); M.ev(t['l36'], 'contrabass', 'D2', t['andyet'] - t['l36'], .3, 0, .45)
    M.hit(t['andyet'], .95); M.ev(t['andyet'], 'drum_kit', 'crash_right', 2.0, .8, .3, .7)
    M.spy(t['whilst'], t['end'] - .1, vel=.55)

def silences(t):
    # dead silence: black from the end of line 32 until line 33; nothing under the 17 frames but the flash zing
    return [(t['le32'] + .02, t['l33'] - t['le32'] - .08), (t['l34'] - .15, t['l35'] - t['l34'] + .15, 'music')]
