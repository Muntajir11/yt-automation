# Act 6 (lines 37-41): the basement geniuses (the editors), the temp score and Silvestri, "I am Iron Man", the June 2026
# Pinewood reshoots (the accountant flatlines) and loop 3 paid: the movie locked in late November.
import numpy as np
ID = 'a6'
PLATE_SPECS = [('a6_bay.jpg', 'a6_bay.jpg', .42, 2.5), ('a6_chair.jpg', 'a6_chair.jpg', .4, 2), ('a6_abbey.jpg', 'a6_abbey.jpg', .5, 2.5),
               ('a6_pine.jpg', 'a6_pine.jpg', .45, 2.5), ('a6_desk.jpg', 'a6_desk.jpg', .34, 4)]
SOUNDS = {'katana': {'file': 'a6_katana.mp3'}, 'snap': {'file': 'a6_snap.mp3'}, 'klaxon': {'file': 'a6_klaxon.mp3', 'dur': 2.6},
          'ding': {'file': 'a6_ding.mp3', 'dur': 2.0}, 'kazoo': {'file': 'a6_kazoo.mp3'}, 'keys': {'file': 'a6_keys.mp3', 'start': 1.0, 'dur': 2.4}}

def times(W, L, LE, END):
    return dict(
        start=L(37) - .02, jeffrey=W(37, 'jeffrey'), doomsday=W(37, 'doomsday'), secret=W(37, 'secret'), when=W(37, 'when'),
        sluggish=W(37, 'sluggish'), tightened=W(37, 'tightened'), and3=W(37, 'and', k=3), late=W(37, 'late'),
        l38=L(38), composer=W(38, 'composer'), older=W(38, 'older'), placeholders=W(38, 'placeholders'), sprinted=W(38, 'sprinted'),
        abbey=W(38, 'abbey'), london=W(38, 'london'), locking=W(38, 'locking'), month=W(38, 'month'), silv2=W(38, 'silvestri', k=2),
        never=W(38, 'never'), editors=W(38, 'editors'),
        l39=L(39), famous=W(39, 'famous'), i=W(39, 'i'), wasnt=W(39, 'wasnt'), editor=W(39, 'editor'), pitched=W(39, 'pitched'), dark=W(39, 'dark'),
        film=W(39, 'film'),
        l40=L(40), lie=W(40, 'lie'), june=W(40, 'june'), avengers=W(40, 'avengers'), hauled=W(40, 'hauled'), healthy=W(40, 'healthy'),
        exact=W(40, 'exact'), thanos=W(40, 'thanos'), inevitable=W(40, 'inevitable'), five=W(40, 'five'), reports=W(40, 'reports'),
        half=W(40, 'half'), billion=W(40, 'billion'),
        l41=L(41), early=W(41, 'early'), anthony=W(41, 'anthony'), revealed=W(41, 'revealed'), doomsday2=W(41, 'doomsday'),
        week=W(41, 'week'), meaning=W(41, 'meaning'), locked=W(41, 'locked'), barely=W(41, 'barely'), three=W(41, 'three'),
        end=L(42) - .02)

r = np.random.default_rng(606)
def bars(n, h=60, seed=1):
    g = np.random.default_rng(seed); v = np.abs(np.sin(np.linspace(0, 9, n))) * .6 + g.uniform(.1, .45, n)
    return ''.join(f'<rect x="{i * 6}" y="{h / 2 - v[i] * h / 2:.1f}" width="4" height="{v[i] * h:.1f}" rx="1"/>' for i in range(n))
def torn(n=24, jag=10, seed=1):
    g = np.random.default_rng(seed); top = [(i / n * 100, g.uniform(0, jag / 6)) for i in range(n + 1)]; bot = [(100 - i / n * 100, 100 - g.uniform(0, jag / 6)) for i in range(n + 1)]
    return 'polygon(' + ','.join(f'{x:.1f}% {y:.1f}%' for x, y in top + bot) + ')'
CLIPS = lambda seed: ''.join(f'<i style="left:{x}%;width:{w}%;background:{c}"></i>' for x, w, c in
                             [(0, 14, '#4f7cff'), (15, 10, '#7d5bff'), (26, 18, '#4f7cff'), (45, 7, '#ff7a45'), (53, 15, '#7d5bff'), (69, 12, '#4f7cff'), (82, 17, '#7d5bff')][seed:])
GRAPH = ('<svg viewBox="0 0 760 240" class="a6g"><path d="M0 200 H760 M0 120 H760 M0 40 H760" stroke="#1d2c44" stroke-width="2"/>'
         '<path id="a6-gline" d="M0 70 L60 60 L120 74 L170 52 L230 66 L280 90 L340 120 L400 150 L450 186 L500 204 L560 210 L610 196 L660 206 L720 214 L760 212" '
         'fill="none" stroke="#39c0ff" stroke-width="7" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>')
KATANA = ('<svg viewBox="0 0 900 90" id="a6-kat"><path d="M10 52 Q420 30 860 22 L890 30 Q470 52 20 66 Z" fill="#dfe6ee" stroke="#8a96a3" stroke-width="3"/>'
          '<rect x="-150" y="44" width="150" height="30" rx="8" fill="#2a1a12"/><rect x="-14" y="34" width="22" height="50" rx="5" fill="#c9a23a"/></svg>')
WAVE = lambda i: f'<div class="a6wave" id="a6-wv{i}"><span>OLD_SCORE_TEMP.mp3</span><svg viewBox="0 0 600 60" preserveAspectRatio="none">{bars(100, 60, i + 3)}</svg></div>'
BATON = '<svg viewBox="0 0 300 40" id="a6-baton"><path d="M0 22 L290 14 L292 22 L0 26 Z" fill="#f4f1ea"/><rect x="-6" y="14" width="40" height="18" rx="8" fill="#3a2a1a"/></svg>'
GAUGE = ('<svg viewBox="0 0 300 180" id="a6-gauge"><path d="M30 160 A120 120 0 0 1 270 160" fill="none" stroke="#2b3340" stroke-width="26"/>'
         '<path d="M30 160 A120 120 0 0 1 270 160" fill="none" stroke="url(#a6gr)" stroke-width="18"/>'
         '<defs><linearGradient id="a6gr"><stop offset="0" stop-color="#39c0ff"/><stop offset=".6" stop-color="#ffd24a"/><stop offset="1" stop-color="#ff3b30"/></linearGradient></defs>'
         '<g id="a6-needle" style="transform-origin:150px 160px"><path d="M146 160 L150 52 L154 160 Z" fill="#fff"/></g><circle cx="150" cy="160" r="12" fill="#fff"/>'
         '<text x="150" y="132" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="20" fill="#fff">TEMPO</text>'
         '<text x="262" y="40" text-anchor="end" font-family="Oswald" font-weight="700" font-size="26" fill="#ff3b30">WARP</text></svg>')
MUG = ('<svg viewBox="0 0 120 120" id="a6-mug"><rect x="14" y="20" width="70" height="86" rx="10" fill="#f4f1ea" stroke="#111" stroke-width="4"/>'
       '<path d="M84 40 q30 4 0 46" fill="none" stroke="#f4f1ea" stroke-width="12"/><text x="49" y="72" text-anchor="middle" font-family="Oswald" font-weight="700" font-size="20" fill="#e5322d">EDIT</text>'
       '<path d="M34 12 q6 -10 0 -18 M54 12 q6 -10 0 -18" stroke="rgba(255,255,255,.6)" stroke-width="4" fill="none"/></svg>')
BULB = ('<svg viewBox="0 0 160 200" id="a6-bulb"><circle cx="80" cy="76" r="70" fill="rgba(255,225,77,.25)"/><circle cx="80" cy="76" r="46" fill="#ffe14d"/>'
        '<rect x="60" y="116" width="40" height="34" rx="6" fill="#9aa3ad"/><path d="M80 10 V-10 M20 30 L4 16 M140 30 L156 16" stroke="#ffe14d" stroke-width="8"/></svg>')
ARROW = ('<svg viewBox="0 0 420 220" id="a6-arrow"><path id="a6-arp" d="M20 30 Q260 10 360 170" fill="none" stroke="#e5322d" stroke-width="14" stroke-linecap="butt" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>'
         '<path id="a6-arh" d="M320 160 L372 196 L384 130 Z" fill="#e5322d" opacity="0"/></svg>')
SLATE = ('<svg viewBox="0 0 420 330" id="a6-slate"><g id="a6-stop" style="transform-origin:10px 80px"><rect x="10" y="40" width="400" height="56" fill="#111"/>'
         + ''.join(f'<path d="M{30 + k * 80} 40 l40 0 l-30 56 l-40 0 Z" fill="#f4f1ea"/>' for k in range(5)) + '</g>'
         '<rect x="10" y="100" width="400" height="220" fill="#151515"/><text x="210" y="190" text-anchor="middle" font-family="Oswald" font-weight="700" font-size="74" fill="#f4f1ea">RESHOOTS</text>'
         '<text x="210" y="268" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="26" fill="#ffe14d">SCENE: "I AM IRON MAN"</text></svg>')
SIREN = ''.join(f'<i class="a6beam" id="a6-sb{i}" style="left:{x}px"></i>' for i, x in enumerate((140, 1780)))
CAST = [('rdj', 360), ('hemsworth', 700), ('mackie', 1040), ('rudd', 1380)]
SUITS = ''.join(f'<div class="a6suit" id="a6-su{i}" style="left:{x}px"><img class="body" src="assets/props/suitA.png" alt="">'
                f'<img class="head" id="a6-hd{i}" src="assets/stickers/{k}.png" alt=""><i class="rope" id="a6-rp{i}"></i></div>' for i, (k, x) in enumerate(CAST))
MONTHS = ['JUNE', 'JULY', 'AUG', 'SEPT', 'OCT']
CALPAGES = ''.join(f'<div class="a6pg" id="a6-cp{i}" style="z-index:{40 - i}"><b>{m}</b><small>2026</small><div class="grid">{"".join("<i></i>" for _ in range(28))}</div></div>' for i, m in enumerate(MONTHS))
EMBERS = ''.join(f'<i class="a6emb" style="left:{r.uniform(300, 900):.0f}px;top:{r.uniform(250, 700):.0f}px;--s:{r.uniform(4, 11):.1f}px"></i>' for _ in range(28))
TYPED = ''.join(f'<span class="ch" id="a6-ty{i}">{c if c != " " else "&nbsp;"}</span>' for i, c in enumerate('“I AM IRON MAN.”'))
INEV = ''.join(f'<span class="ch">{c if c != " " else "&nbsp;"}</span>' for c in '“I AM INEVITABLE”')

PLATES = ''.join(f'<img class="plate" id="a6-p-{n}" src="assets/plates/a6_{n}.jpg" alt="">' for n in ('bay', 'chair', 'abbey', 'pine', 'desk'))

SCENES = f'''
<div class="sc" id="a6-bay"><div class="a6blue"></div>
 <div class="a6mon" id="a6-monL" style="left:220px;top:210px"><small>AVID &middot; REEL 4</small><b>DOOMSDAY</b><div class="tl">{CLIPS(0)}</div><div class="note">DO NOT SHOW FEIGE</div></div>
 <div class="a6mon" id="a6-monR" style="left:1080px;top:210px"><small>AVID &middot; REEL 1</small><b>SECRET WARS</b><div class="tl">{CLIPS(1)}</div></div>
 <div class="a6desk"></div>
 <img class="a6sil" id="a6-ed1" src="assets/props/a6_ed1.png" style="left:400px;top:560px;width:470px" alt="">
 <img class="a6sil" id="a6-ed2" src="assets/props/a6_ed2.png" style="left:1040px;top:540px;width:560px" alt="">
 <div class="tape" id="a6-mugs" style="left:860px;top:700px;transform:rotate(-4deg);font-size:28px">COFFEE MUGS TODAY: 14</div>
 <div class="plateN" id="a6-name" style="left:330px;top:930px">JEFFREY FORD &amp; MATTHEW SCHMIDT <b>(ENDGAME EDITORS)</b></div>
 <div class="a6big" id="a6-graph"><small>INFINITY WAR &middot; EARLY TEST SCREENING &middot; AUDIENCE PULSE</small>{GRAPH}<div id="a6-zzz">zzz&hellip;</div><div id="a6-dip">SLUGGISH</div></div>
 <div id="a6-tlw"><div class="lab">TIMELINE &middot; INFINITY WAR</div><div class="tl" id="a6-tl1">{CLIPS(0)}</div><div id="a6-chunk">SLUGGISH BITS</div>{KATANA}</div>
 <div class="tape" id="a6-late" style="left:1240px;top:600px;transform:rotate(5deg);background:#ffd8d4">SCORE STATUS: <span style="color:#c4281f">RUNNING LATE</span></div>
</div>
<div class="sc" id="a6-temp"><div class="a6blue"></div>
 <div id="a6-pm"><div class="file">DOOMSDAY_ROUGHCUT_v47_FINAL_final2.prproj</div>
  <div class="a6trk v"><span class="tn">V1</span><i>VFX PENDING</i><i>INSERT HULK HERE</i><i>[EXPLOSION GOES HERE]</i><i>TBD</i></div>
  <div class="a6trk a"><span class="tn">A1</span>{WAVE(0)}{WAVE(1)}{WAVE(2)}</div>
  <div class="ph" id="a6-ph"></div><div class="stamp" id="a6-tmp" style="left:880px;top:610px;transform:rotate(-9deg);font-size:74px">PLACEHOLDER</div></div>
 <img class="a6sil" id="a6-ed3" src="assets/props/a6_ed2.png" style="left:-40px;top:650px;width:520px" alt="">
</div>
<div class="sc" id="a6-abbey"><div class="a6speed" id="a6-spd"></div>
 <div class="a6stand" style="left:210px;top:560px"><p>PLAY<br>FASTER</p></div><div class="a6stand" style="left:1430px;top:560px"><p>TEMPO:<br>YES</p></div>
 <div class="a6arm" id="a6-silvw"><img id="a6-silv" src="assets/props/a6_silvestri_full.png" alt="">{BATON}</div>
 <div class="plateN" id="a6-sname" style="left:170px;top:880px">ALAN SILVESTRI <b>(AVENGERS COMPOSER)</b></div>
 <div class="tape" id="a6-abt" style="left:230px;top:150px;transform:rotate(-3deg)">ABBEY ROAD STUDIOS, LONDON</div>
 <div class="tape" id="a6-lso" style="left:250px;top:225px;transform:rotate(2deg);background:#d9e8ff">+ LONDON SYMPHONY ORCHESTRA</div>
 {GAUGE}
 <div class="stamp" id="a6-lock" style="left:520px;top:300px;transform:rotate(-6deg);font-size:84px">LOCKED: MARCH<small>(30 DAYS BEFORE RELEASE)</small></div>
 <div class="btag" id="a6-back" style="left:1150px;top:250px;font-size:44px">BACK FOR DOOMSDAY</div>
</div>
<div class="sc" id="a6-chair"><div class="a6spot"></div>
 <div id="a6-plaq"><b>THE EDITOR&rsquo;S CHAIR</b><small>PLEASE DO NOT SIT<br>(UNLESS YOU CAN FIX ACT 3)</small></div>
</div>
<div class="sc" id="a6-iron"><div class="a6black"></div><div id="a6-tw"><img id="a6-tony" src="assets/props/a6_tsnap.jpg" alt=""><i id="a6-sglow"></i><i id="a6-sglow2"></i>{EMBERS}</div>
 <div class="a6film">FILM STILL &middot; AVENGERS: ENDGAME (2019)</div>
 <div id="a6-iam">{TYPED}</div>
 <div class="stamp" id="a6-nis" style="left:640px;top:690px;transform:rotate(-7deg);font-size:80px">NOT IN THE SCRIPT</div>
</div>
<div class="sc" id="a6-pitch"><div class="a6blue"></div>
 <div class="a6mon" style="left:1000px;top:160px"><small>AVID &middot; ENDGAME REEL 6</small><b style="font-size:54px">FINAL BATTLE</b><div class="tl">{CLIPS(2)}</div><div class="note" style="left:auto;right:-30px">IDEA: TONY SAYS IT BACK???</div></div>
 <div class="a6desk"></div>
 <div id="a6-fordw"><img class="a6sil" id="a6-ford" src="assets/props/a6_ed1.png" alt="">{MUG}</div>
 {BULB}{ARROW}
 <div class="plateN" id="a6-fname" style="left:260px;top:300px">JEFF FORD <b>(EDITOR)</b></div>
 {SLATE}
</div>
<div class="sc" id="a6-pine"><div id="a6-red"></div>{SIREN}
 <div id="a6-wrap"><i class="ropeL"></i><i class="ropeR"></i><div class="half" id="a6-wrL" style="clip-path:polygon(0 0,52% 0,47% 30%,53% 55%,46% 80%,51% 100%,0 100%)">IT&rsquo;S A WRAP!</div>
  <div class="half" id="a6-wrR" style="clip-path:polygon(52% 0,100% 0,100% 100%,51% 100%,46% 80%,53% 55%,47% 30%)">IT&rsquo;S A WRAP!</div></div>
 <div class="tape" id="a6-sept" style="left:1290px;top:330px;transform:rotate(6deg)">WRAPPED: SEPT 2025</div>
 <div id="a6-june"><b>JUNE 2026:</b> PINEWOOD STUDIOS</div>
 {SUITS}
 <div class="tape" id="a6-hlth" style="left:520px;top:900px;transform:rotate(-3deg);font-size:46px">&ldquo;HEALTHY ADDITIONAL FILMING&rdquo;</div>
 <div id="a6-than"><img src="assets/props/a6_thanos.jpg" alt=""><div class="cap2">{INEV}</div><small>FILM STILL &middot; AVENGERS: ENDGAME (2019)</small></div>
 <div class="tape" id="a6-5wk" style="left:860px;top:770px;transform:rotate(4deg);font-size:40px;background:#ffe14d">ADDED IN 5-WEEK / 4-UNIT RESHOOTS</div>
 <div id="a6-rcpt"><h3>PINEWOOD RESHOOT RECEIPT</h3><h4>(A JOKE. NOT A REAL RECEIPT.)</h4>
  <p><span>RDJ TRAILER VILLAGE</span><span>$$$$</span></p><p><span>27 FOLDING CHAIRS</span><span>$$</span></p><p><span>1 DUCK</span><span>PRICELESS</span></p>
  <p><span>EDITORS&rsquo; COFFEE</span><span>$$$</span></p><p><span>&ldquo;HEALTHY&rdquo; FILMING</span><span>$$$$$</span></p>
  <p class="tot"><span>TOTAL</span><span class="hl" id="a6-tot">~$500M (REPORTED)</span></p></div>
</div>
<div class="sc" id="a6-loop">
 <div id="a6-cal"><div class="rings"></div><div class="a6pg" id="a6-cdec" style="z-index:5"><b>DEC</b><small>2026</small><div class="grid">{"".join("<i></i>" for _ in range(28))}</div><div class="stk2">RUSSO INTERVIEW</div></div>
  <div class="a6pg" id="a6-cnov" style="z-index:30"><b>NOV</b><small>2026</small><div class="grid">{"".join("<i></i>" for _ in range(28))}</div><div id="a6-circ"></div><div class="mk" id="a6-mk">LATE NOVEMBER 2026</div></div>{CALPAGES}</div>
 <img class="stk" id="a6-russo" src="assets/stickers/arusso.png" style="left:1300px;top:250px;width:420px" alt="">
 <div class="plateN" id="a6-rname" style="left:880px;top:200px">ANTHONY RUSSO <b>(CO-DIRECTOR)</b></div>
 <div class="art" id="a6-qc"><div class="mast"><b>GAMES<em>RADAR</em>+</b><span>EARLY DEC 2026</span></div>
  <div class="hd">Anthony Russo on when work on Avengers: Doomsday finished</div>
  <div class="q">&ldquo;&hellip;<span class="hl" id="a6-hlq">maybe a week and a half ago.</span>&rdquo;</div></div>
 <div id="a6-lap"><div class="scr"><div class="fn">DOOMSDAY_MASTER_LOCK.mov</div><div class="bar"><div id="a6-fill"></div></div><div id="a6-pct">0%</div></div><div class="base"></div></div>
 <div id="a6-3wk"><small>DIRECTOR&rsquo;S MONITOR</small>~3 WEEKS TO PREMIERE</div>
 <div class="solved" id="a6-solved" style="left:1060px;top:640px;font-size:66px">MYSTERY 3/3 SOLVED</div>
</div>
'''
CAPS = '''<div class="cap" id="a6-c1">BOTH <b>MOVIES.</b></div>
<div class="cap" id="a6-c2"><em>SLUGGISH?</em> CUT.</div>
<div class="cap" id="a6-c3">ONE <b>SINGLE</b> MONTH</div>
<div class="cap" id="a6-c4">NEVER <em>UNDERESTIMATE</em></div>
<div class="cap" id="a6-c5">THE <em>DARK</em> EDITING ROOM</div>
<div class="cap" id="a6-c6">&ldquo;WRAPPED&rdquo; WAS A <em>LIE.</em></div>
<div class="cap" id="a6-c7">HAULED <em>RIGHT BACK</em></div>
<div class="cap" id="a6-c8">HOW CLOSE <em>DID THEY CUT IT?</em></div>'''

CSS = f'''
.a6blue {{ position:absolute; inset:-200px; background:radial-gradient(ellipse at 50% 40%, rgba(40,110,255,.28), rgba(10,30,90,.35) 60%, rgba(0,0,20,.5)); mix-blend-mode:screen; }}
.a6mon {{ position:absolute; width:620px; height:360px; background:#04070d; border:14px solid #1b1f27; border-radius:10px; padding:20px 26px; box-shadow:0 0 60px rgba(60,140,255,.35), 0 30px 50px rgba(0,0,0,.7); }}
.a6mon small {{ display:block; font:700 20px 'JetBrains Mono', monospace; color:#7f93ad; letter-spacing:.08em; }}
.a6mon b {{ display:block; font:700 76px/1.1 Oswald, sans-serif; color:#cfe3ff; letter-spacing:.03em; text-shadow:0 0 18px rgba(80,160,255,.6); }}
.a6mon .tl, #a6-tlw .tl {{ position:relative; height:70px; margin-top:24px; background:#0e131b; }} .a6mon .tl i, #a6-tlw .tl i {{ position:absolute; top:8px; height:54px; border-radius:4px; opacity:.85; }}
.a6mon .note {{ position:absolute; left:10px; bottom:-40px; width:230px; background:#ffe45c; padding:14px 14px; font:700 30px/1.05 Oswald, sans-serif; color:#1a1a1a; transform:rotate(-6deg); box-shadow:0 10px 18px rgba(0,0,0,.5); }}
.a6desk {{ position:absolute; left:-300px; right:-300px; top:800px; height:500px; background:linear-gradient(#0d1422, #04060b); box-shadow:0 -6px 30px rgba(50,120,255,.25); }}
.a6sil {{ position:absolute; filter:brightness(0) drop-shadow(0 0 3px rgba(110,180,255,.95)) drop-shadow(0 0 14px rgba(60,140,255,.6)); transform-origin:50% 90%; }}
.a6big {{ position:absolute; left:420px; top:120px; width:1080px; height:600px; background:#03060b; border:18px solid #1c2029; border-radius:14px; padding:26px 34px; box-shadow:0 0 80px rgba(60,140,255,.35), 0 40px 80px rgba(0,0,0,.8); }}
.a6big small {{ font:700 24px 'JetBrains Mono', monospace; color:#8fa0b3; letter-spacing:.06em; }}
.a6g {{ position:absolute; left:34px; top:90px; width:980px; height:310px; }}
#a6-zzz {{ position:absolute; left:640px; top:380px; font:700 64px Oswald, sans-serif; color:#8fa0b3; }}
#a6-dip {{ position:absolute; left:120px; bottom:30px; font:700 92px/1 Oswald, sans-serif; color:var(--red); letter-spacing:.04em; }}
#a6-tlw {{ position:absolute; left:220px; top:600px; width:1480px; height:300px; }}
#a6-tlw .lab {{ font:700 30px 'JetBrains Mono', monospace; color:#cfd6de; }} #a6-tlw .tl {{ height:120px; }} #a6-tlw .tl i {{ height:104px; }}
#a6-tl1 i:nth-child(4) {{ visibility:hidden; }}
#a6-lock small {{ display:block; font-size:38px; letter-spacing:.2em; margin-top:6px; }}
#a6-chunk {{ position:absolute; left:{45 * 14.8 + 0:.0f}px; top:64px; width:{7 * 14.8:.0f}px; height:104px; background:#ff7a45; border-radius:4px; font:700 26px/104px Oswald, sans-serif; color:#1a0a04; text-align:center; box-shadow:0 0 0 4px #fff; }}
#a6-kat {{ position:absolute; left:-200px; top:40px; width:1100px; height:110px; filter:drop-shadow(0 0 16px rgba(220,240,255,.9)); }}
.a6wave {{ position:absolute; top:6px; height:96px; background:#123a2a; border:3px solid #39ff88; border-radius:6px; overflow:hidden; }}
.a6wave span {{ position:absolute; left:10px; top:2px; font:700 20px 'JetBrains Mono', monospace; color:#d8ffe8; }} .a6wave svg {{ position:absolute; left:0; top:28px; width:100%; height:62px; fill:#39ff88; }}
#a6-wv0 {{ left:110px; width:420px; }} #a6-wv1 {{ left:540px; width:380px; }} #a6-wv2 {{ left:930px; width:400px; }}
#a6-pm {{ position:absolute; left:160px; top:100px; width:1600px; height:820px; background:#090b10; border:22px solid #1c1f25; border-radius:18px; box-shadow:0 0 0 2px #2c3038, 0 40px 90px rgba(0,0,0,.8); overflow:hidden; }}
#a6-pm .file {{ position:absolute; left:40px; top:30px; font:700 30px 'JetBrains Mono', monospace; color:#cfd6de; }}
#a6-pm .a6trk {{ position:absolute; left:40px; right:40px; height:110px; background:#11141a; }} #a6-pm .v {{ top:150px; }} #a6-pm .a {{ top:330px; }}
#a6-pm .tn {{ position:absolute; left:14px; top:36px; font:700 30px 'JetBrains Mono', monospace; color:#7f93ad; }}
#a6-pm .v i {{ display:inline-block; margin:10px 0 0 10px; height:90px; padding:0 22px; background:repeating-linear-gradient(45deg, #3a3f4a 0 14px, #30343d 14px 28px); border:2px solid #5a6170; font:700 26px/86px Oswald, sans-serif; color:#cfd6de; font-style:normal; }}
#a6-pm .v i:first-of-type {{ margin-left:100px; }}
#a6-pm .ph {{ position:absolute; top:130px; bottom:40px; left:300px; width:4px; background:#ff3b30; box-shadow:0 0 10px #ff3b30; }}
.a6speed {{ position:absolute; inset:-300px; background:repeating-linear-gradient(0deg, rgba(255,255,255,.0) 0 40px, rgba(255,255,255,.10) 40px 43px, rgba(255,255,255,0) 43px 97px); }}
.a6stand {{ position:absolute; width:260px; height:420px; }} .a6stand::after {{ content:''; position:absolute; left:124px; top:170px; width:12px; height:260px; background:#1a1a1a; }}
.a6stand p {{ position:relative; z-index:2; width:260px; height:180px; background:#f1ece0; padding:24px 0; text-align:center; font:700 44px/1.05 Oswald, sans-serif; color:#15171b; transform:rotate(-4deg); box-shadow:0 14px 24px rgba(0,0,0,.6);
  background-image:repeating-linear-gradient(0deg, rgba(0,0,0,0) 0 22px, rgba(0,0,0,.18) 22px 24px); }}
.a6arm {{ position:absolute; left:560px; top:150px; width:800px; height:940px; transform-origin:50% 95%; }}
#a6-silv {{ position:absolute; left:80px; top:150px; width:640px; filter:drop-shadow(0 26px 30px rgba(0,0,0,.7)); }}
#a6-baton {{ position:absolute; left:400px; top:640px; width:360px; height:48px; transform-origin:0 50%; }}
#a6-gauge {{ position:absolute; left:1400px; top:780px; width:330px; height:200px; }}
.a6spot {{ position:absolute; inset:-300px; background:radial-gradient(ellipse 380px 520px at 1450px 760px, rgba(255,240,200,.35), rgba(0,0,0,0) 70%), radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 30%, rgba(0,0,0,.55)); }}
#a6-rope {{ position:absolute; left:1060px; top:860px; width:760px; height:160px; }} #a6-rope i {{ position:absolute; top:20px; width:18px; height:140px; background:#c9a23a; border-radius:8px; }}
#a6-rope i:first-child {{ left:0; }} #a6-rope i:last-child {{ right:0; }} #a6-rope b {{ position:absolute; left:10px; right:10px; top:24px; height:60px; border-bottom:16px solid #9b1b1b; border-radius:0 0 50% 50%; }}
#a6-plaq {{ position:absolute; left:380px; top:360px; width:620px; padding:26px 30px; background:#1b140c; border:6px solid #c9a23a; text-align:center; box-shadow:0 20px 40px rgba(0,0,0,.6); transform:rotate(-2deg); }}
#a6-plaq b {{ display:block; font:700 64px/1 Oswald, sans-serif; color:#f2d27a; }} #a6-plaq small {{ display:block; margin-top:14px; font:700 28px/1.25 'JetBrains Mono', monospace; color:#e8dcc0; }}
.a6black {{ position:absolute; inset:-400px; background:#000; }}
#a6-tw {{ position:absolute; left:340px; top:120px; width:1240px; height:773px; overflow:hidden; box-shadow:0 0 0 10px #0a0a0a; transform-origin:530px 215px; }}
#a6-tony {{ position:absolute; left:0; top:0; width:1240px; filter:brightness(.7) contrast(1.08); }}
#a6-sglow {{ position:absolute; left:430px; top:115px; width:200px; height:200px; border-radius:50%; background:radial-gradient(circle, rgba(255,240,200,.95) 0%, rgba(255,140,60,.6) 22%, rgba(170,60,255,.35) 45%, rgba(0,0,0,0) 70%); mix-blend-mode:screen; }}
#a6-sglow2 {{ position:absolute; left:330px; top:15px; width:400px; height:400px; border-radius:50%; background:radial-gradient(circle, rgba(120,200,255,.3), rgba(255,80,200,.15) 40%, rgba(0,0,0,0) 70%); mix-blend-mode:screen; }}
.a6emb {{ position:absolute; width:var(--s); height:var(--s); border-radius:50%; background:radial-gradient(circle, #fff3c0, #ff8a2a 50%, rgba(255,60,0,0) 75%); mix-blend-mode:screen; }}
.a6film {{ position:absolute; left:380px; top:100px; font:700 22px 'JetBrains Mono', monospace; color:#8a8f96; letter-spacing:.08em; }}
#a6-iam {{ position:absolute; left:0; right:0; top:420px; text-align:center; font:700 170px/1 Oswald, sans-serif; color:#fff; letter-spacing:.02em; text-shadow:0 8px 0 #000, 0 0 40px rgba(0,0,0,.9); }}
#a6-iam .ch, #a6-than .ch {{ opacity:0; }}
#a6-fordw {{ position:absolute; left:380px; top:450px; width:640px; height:620px; transform-origin:50% 95%; }} #a6-ford {{ position:absolute; left:0; top:0; width:640px; }}
#a6-mug {{ position:absolute; left:470px; top:230px; width:150px; height:150px; transform-origin:30% 90%; filter:drop-shadow(0 0 10px rgba(255,255,255,.4)); }}
#a6-bulb {{ position:absolute; left:520px; top:220px; width:200px; height:250px; filter:drop-shadow(0 0 40px rgba(255,225,77,.9)); }}
#a6-arrow {{ position:absolute; left:560px; top:365px; width:300px; height:157px; }}
#a6-slate {{ position:absolute; left:1240px; top:560px; width:520px; height:410px; filter:drop-shadow(0 24px 30px rgba(0,0,0,.7)); }}
#a6-red {{ position:absolute; inset:-300px; background:radial-gradient(ellipse at 50% 40%, rgba(255,30,30,.1), rgba(255,20,20,.45)); mix-blend-mode:screen; }}
.a6beam {{ position:absolute; top:-60px; width:420px; height:1300px; margin-left:-210px; transform-origin:50% 0; background:linear-gradient(180deg, rgba(255,40,40,.55), rgba(255,40,40,0) 80%); clip-path:polygon(44% 0,56% 0,100% 100%,0 100%); mix-blend-mode:screen; }}
#a6-wrap {{ position:absolute; left:420px; top:120px; width:1080px; height:220px; }}
#a6-wrap .half {{ position:absolute; inset:0; background:#f1ece0; border:8px solid #15171b; font:700 140px/204px Oswald, sans-serif; color:var(--red); text-align:center; letter-spacing:.04em; box-shadow:0 20px 40px rgba(0,0,0,.6); }}
#a6-wrap .ropeL, #a6-wrap .ropeR {{ position:absolute; top:-200px; width:6px; height:210px; background:#d8c8a0; }} #a6-wrap .ropeL {{ left:40px; }} #a6-wrap .ropeR {{ right:40px; }}
#a6-wrL {{ transform-origin:4% 0; }} #a6-wrR {{ transform-origin:96% 0; }}
#a6-june {{ position:absolute; left:260px; top:400px; width:1400px; padding:18px 0; text-align:center; background:#c4120c; color:#fff; font:700 96px/1 Oswald, sans-serif; letter-spacing:.03em; box-shadow:0 0 60px rgba(255,30,30,.8), 0 20px 40px rgba(0,0,0,.6); }}
#a6-june b {{ color:#ffe14d; }}
.a6suit {{ position:absolute; top:330px; width:190px; height:780px; transform-origin:50% 100%; }}
.a6suit .body {{ position:absolute; left:0; top:0; width:190px; filter:drop-shadow(0 20px 20px rgba(0,0,0,.6)); }}
.a6suit .head {{ position:absolute; left:-18px; top:-45px; width:226px; filter:drop-shadow(0 10px 14px rgba(0,0,0,.6)); }}
.a6suit .rope {{ position:absolute; left:92px; top:-900px; width:6px; height:800px; background:#d8c8a0; }}
#a6-than {{ position:absolute; left:300px; top:120px; width:1320px; padding:14px; background:#0a0a0a; box-shadow:0 30px 70px rgba(0,0,0,.85); transform:rotate(-2deg); }}
#a6-than img {{ display:block; width:100%; height:640px; object-fit:cover; object-position:50% 30%; filter:brightness(.8) saturate(.9); }}
#a6-than .cap2 {{ position:absolute; left:0; right:0; top:500px; text-align:center; font:700 120px/1 Oswald, sans-serif; color:#d8b6ff; text-shadow:0 6px 0 #000, 0 0 30px rgba(120,40,200,.8); }}
#a6-than small {{ display:block; margin-top:8px; font:700 20px 'JetBrains Mono', monospace; color:#8a8f96; letter-spacing:.08em; }}
#a6-rcpt {{ position:absolute; left:610px; top:170px; width:700px; padding:34px 40px 40px; background:#fbfaf4; box-shadow:0 30px 60px rgba(0,0,0,.7); clip-path:{torn(30, 14, 6)}; transform:rotate(3deg);
  font:700 34px/1.5 'Courier New', 'JetBrains Mono', monospace; color:#222; }}
#a6-rcpt h3 {{ font:700 46px/1 'Courier New', monospace; text-align:center; }} #a6-rcpt h4 {{ font:700 22px 'Courier New', monospace; text-align:center; color:#c4281f; margin:8px 0 18px; }}
#a6-rcpt p {{ display:flex; justify-content:space-between; border-bottom:3px dotted #999; }} #a6-rcpt .tot {{ border:0; border-top:6px double #222; margin-top:14px; padding-top:10px; font-size:40px; }}
#a6-cal {{ position:absolute; left:210px; top:140px; width:520px; height:540px; perspective:2000px; }}
#a6-cal .rings {{ position:absolute; left:40px; right:40px; top:-24px; height:44px; z-index:60; background:repeating-linear-gradient(90deg, #9aa3ad 0 14px, rgba(0,0,0,0) 14px 60px); }}
.a6pg {{ position:absolute; inset:0; background:#f6f2e8; padding:30px 34px; transform-origin:50% 0; box-shadow:0 26px 50px rgba(0,0,0,.65); backface-visibility:hidden; }}
.a6pg b {{ display:block; font:700 150px/1 Oswald, sans-serif; color:var(--red); }} .a6pg small {{ font:700 44px Oswald, sans-serif; color:#333; }}
.a6pg .grid {{ display:grid; grid-template-columns:repeat(7, 1fr); gap:8px; margin-top:24px; }} .a6pg .grid i {{ height:64px; background:#e4ddcc; }}
.a6pg .stk2 {{ position:absolute; right:-20px; top:220px; padding:12px 16px; background:#ffe45c; font:700 30px Oswald, sans-serif; transform:rotate(7deg); box-shadow:0 8px 14px rgba(0,0,0,.4); }}
#a6-circ {{ position:absolute; left:236px; top:450px; width:250px; height:120px; border:10px solid var(--red); border-radius:50%; transform:rotate(-6deg); }}
.a6pg .mk {{ position:absolute; left:20px; bottom:-90px; font:700 54px Oswald, sans-serif; color:#fff; background:var(--red); padding:6px 18px; white-space:nowrap; }}
#a6-qc .hd {{ font-size:26px; margin-bottom:10px; }} #a6-qc .q {{ font-size:34px; }}
#a6-qc {{ left:400px; top:690px; width:860px; padding:24px 34px 22px; clip-path:{torn(seed=3)}; transform:perspective(1400px) rotateX(7deg) rotateY(-5deg) rotate(-1.5deg); }}
#a6-lap {{ position:absolute; left:560px; top:220px; width:820px; height:560px; }}
#a6-lap .scr {{ position:absolute; left:0; top:0; width:820px; height:500px; background:#06080c; border:20px solid #2a2e36; border-radius:16px 16px 0 0; padding:40px 44px; }}
#a6-lap .base {{ position:absolute; left:-60px; right:-60px; top:500px; height:40px; background:linear-gradient(#cfd4da, #8d939b); border-radius:0 0 30px 30px; }}
#a6-lap .fn {{ font:700 34px 'JetBrains Mono', monospace; color:#cfd6de; }}
#a6-lap .bar {{ margin-top:60px; height:56px; border:3px solid #3a414c; border-radius:6px; overflow:hidden; }} #a6-fill {{ height:100%; width:0%; background:linear-gradient(90deg, #2c7be5, #39ff88); }}
#a6-pct {{ margin-top:40px; font:700 140px/1 'JetBrains Mono', monospace; color:#fff; }}
#a6-3wk {{ position:absolute; left:300px; top:250px; width:1320px; padding:40px 50px; background:#06080c; border:22px solid #1c1f25; border-radius:18px; box-shadow:inset 0 0 120px rgba(255,30,30,.45), 0 40px 80px rgba(0,0,0,.8);
  font:700 120px/1 Oswald, sans-serif; color:var(--red); text-align:center; }}
#a6-3wk small {{ display:block; font:700 26px 'JetBrains Mono', monospace; color:#8fa0b3; margin-bottom:24px; letter-spacing:.08em; }}
'''

JS = '''
shot('#a6-bay', '#a6-p-bay', t.start, t.l38 - .02); shot('#a6-temp', '#a6-p-bay', t.l38 - .02, t.sprinted - .06);
shot('#a6-abbey', '#a6-p-abbey', t.sprinted - .06, t.never - .1); shot('#a6-chair', '#a6-p-chair', t.never - .1, t.l39 - .02);
shot('#a6-iron', null, t.l39 - .02, t.editor - .06); shot('#a6-pitch', '#a6-p-bay', t.editor - .06, t.l40 - .02);
shot('#a6-pine', '#a6-p-pine', t.l40 - .02, t.l41 - .02); shot('#a6-loop', '#a6-p-desk', t.l41 - .02, t.end);
frames([[t.start, 1.000, 1.050, '50% 50%'], [t.jeffrey - .05, 1.160, 1.200, '45% 85%', 1.00], [t.doomsday - .1, 1.160, 1.200, '24% 32%', -1.50], [t.secret - .1, 1.160, 1.200, '50% 45%', 1.50],
  [t.when - .06, 1.000, 1.050, '50% 50%'], [t.sluggish - .1, 1.160, 1.200, '40% 50%', -2.00], [t.tightened - .08, 1.000, 1.060, '50% 50%'], [t.and3 - .04, 1.100, 1.140, '55% 60%', 1.50],
  [t.l38 - .02, 1.000, 1.050, '50% 50%'], [t.composer - .06, 1.160, 1.200, '40% 30%', -1.00], [t.older - .06, 1.160, 1.200, '35% 50%', -1.50], [t.placeholders - .04, 1.160, 1.200, '40% 40%', 2.00],
  [t.sprinted - .06, 1.000, 1.060, '50% 50%'], [t.abbey - .04, 1.080, 1.120, '40% 45%', -1.50], [t.london - .04, 1.080, 1.120, '45% 40%', -1.00], [t.locking - .06, 1.100, 1.140, '50% 45%', 1.00],
  [t.month - .06, 1.100, 1.140, '50% 50%', 2.00], [t.silv2 - .06, 1.120, 1.160, '55% 35%', -1.00], [t.never - .1, 1.000, 1.080, '50% 50%'], [t.editors - .05, 1.160, 1.200, '60% 70%', -1.50],
  [t.l39 - .02, 1.000, 1.060, '50% 50%'], [t.famous - .04, 1.160, 1.200, '50% 20%', 1.00], [t.i - .04, 1.000, 1.040, '50% 50%'], [t.wasnt - .04, 1.140, 1.180, '60% 30%', -2.00],
  [t.editor - .06, 1.000, 1.060, '50% 50%'], [t.pitched - .04, 1.160, 1.200, '35% 45%', 1.50], [t.film - .06, 1.080, 1.120, '50% 60%', 1.00], [t.l40 - .02, 1.000, 1.050, '50% 50%'],
  [t.lie - .04, 1.160, 1.200, '50% 20%', -1.50], [t.june - .04, 1.000, 1.040, '50% 50%'], [t.avengers - .04, 1.000, 1.040, '50% 70%'], [t.hauled - .04, 1.140, 1.180, '50% 55%', 1.00],
  [t.healthy - .04, 1.160, 1.200, '50% 75%', 1.50], [t.exact - .04, 1.000, 1.060, '50% 50%'], [t.thanos - .04, 1.160, 1.200, '50% 35%', -1.50], [t.inevitable - .04, 1.160, 1.200, '50% 55%', 1.00],
  [t.five - .04, 1.140, 1.180, '60% 70%', -1.00], [t.reports - .04, 1.000, 1.060, '50% 50%'], [t.half - .04, 1.160, 1.200, '55% 55%', -2.00], [t.l41 - .02, 1.000, 1.060, '30% 50%'],
  [t.early - .06, 1.000, 1.040, '50% 50%'], [t.anthony - .06, 1.120, 1.160, '55% 35%', 1.50], [t.doomsday2 - .06, 1.120, 1.160, '55% 40%', 1.00], [t.week - .06, 1.140, 1.180, '45% 50%', -2.00],
  [t.meaning - .06, 1.000, 1.050, '50% 50%'], [t.barely - .06, 1.000, 1.080, '50% 50%']], t.end);

// 1. the dark blue bay: two silhouettes, two monitors, the test-screening pulse dips, a katana trims the timeline
hidden('#a6-name', '#a6-graph', '#a6-tlw', '#a6-late', '#a6-dip', '#a6-zzz');
slideIn('#a6-ed1', t.start + .05, -500); slideIn('#a6-ed2', t.start + .15, 600);
for (let k = 0; k < 18; k++) { tl.set('#a6-ed1', { y: k % 2 ? -4 : 2 }, t.start + .5 + k * .14); tl.set('#a6-ed2', { y: k % 2 ? 3 : -3 }, t.start + .57 + k * .14); }
bob('#a6-ed1', t.start + 3, t.when - .1, 2.5, .5); bob('#a6-ed2', t.start + 3.2, t.when - .1, 2, .55);
pop('#a6-name', t.jeffrey, { scale: 1.15, y: 40 }); off('#a6-name', t.doomsday - .1); cap('#a6-c1', t.doomsday + .05, t.when - .1);
tl.fromTo('#a6-monL', { scale: 1 }, { scale: 1.06, duration: .12, yoyo: true, repeat: 1 }, t.doomsday); tl.fromTo('#a6-monR', { scale: 1 }, { scale: 1.06, duration: .12, yoyo: true, repeat: 1 }, t.secret);
tl.fromTo('#a6-graph', { autoAlpha: 0, y: 700 }, { autoAlpha: 1, y: 0, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.when - .06);
tl.to('#a6-gline', { strokeDashoffset: 0, duration: t.sluggish - t.when + .9, ease: 'none' }, t.when + .1);
pop('#a6-zzz', t.sluggish + .3); pop('#a6-dip', t.sluggish + .05, { x: -200 }); tl.to('#a6-zzz', { y: -30, duration: .8, yoyo: true, repeat: 2, ease: 'sine.inOut' }, t.sluggish + .5);
off('#a6-graph', t.tightened - .08); cap('#a6-c2', t.sluggish + .05, t.tightened - .1);
tl.fromTo('#a6-tlw', { autoAlpha: 0, y: 300 }, { autoAlpha: 1, y: 0, duration: .18, ease: 'power3.out', immediateRender: false }, t.tightened - .08);
tl.fromTo('#a6-kat', { x: -900, y: -60, rotation: -12 }, { x: 1700, y: 40, rotation: 6, duration: .2, ease: 'power3.in', immediateRender: false }, t.tightened + .25);
flash(t.tightened + .38, .5); shake(t.tightened + .4, 14);
tl.to('#a6-chunk', { y: 640, rotation: 38, duration: .7, ease: 'power2.in' }, t.tightened + .5); off('#a6-chunk', t.tightened + 1.2);
pop('#a6-late', t.and3 + .2, { x: 300 }); tl.to('#a6-late', { rotation: -3, duration: .2, yoyo: true, repeat: 5 }, t.late);
// 2. the rough timeline: OLD_SCORE_TEMP.mp3 pasted under the unfinished VFX
hidden('#a6-wv0', '#a6-wv1', '#a6-wv2', '#a6-tmp');
tl.fromTo('#a6-pm', { y: 900 }, { y: 0, duration: .22, ease: 'back.out(1.3)', immediateRender: false }, t.l38 - .02);
tl.fromTo('#a6-ph', { x: 0 }, { x: 1150, duration: t.sprinted - t.l38, ease: 'none', immediateRender: false }, t.l38);
[0, 1, 2].forEach(i => tl.fromTo('#a6-wv' + i, { autoAlpha: 0, y: -380, rotation: -6 + i * 5 }, { autoAlpha: 1, y: 0, rotation: 0, duration: .16, ease: 'back.out(1.8)', immediateRender: false }, t.older + i * .32));
slideIn('#a6-ed3', t.l38 + .1, -500); bob('#a6-ed3', t.l38 + .4, t.sprinted - .2, 3, .3);
tl.fromTo('#a6-tmp', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.placeholders + .1); shake(t.placeholders + .25, 10);
// 3. smash to Abbey Road: Silvestri conducts at warp speed; LOCKED: MARCH
hidden('#a6-sname', '#a6-abt', '#a6-lso', '#a6-lock', '#a6-back');
flash(t.sprinted - .06, .9); shake(t.sprinted, 20);
tl.fromTo('#a6-silvw', { y: 900 }, { y: 0, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.sprinted - .06);
tl.fromTo('#a6-spd', { y: 0 }, { y: 970, duration: t.never - t.sprinted, ease: 'none', immediateRender: false }, t.sprinted - .06);
for (let k = 0; k * .11 < t.never - t.sprinted - .3; k++) { tl.to('#a6-baton', { rotation: k % 2 ? 28 : -34, duration: .11, ease: 'sine.inOut' }, t.sprinted + .1 + k * .11);
  if (k % 2 === 0) tl.to('#a6-silvw', { rotation: k % 4 ? 2.5 : -2.5, duration: .22, ease: 'sine.inOut' }, t.sprinted + .1 + k * .11); }
tl.fromTo('#a6-needle', { rotation: -80 }, { rotation: 78, duration: 1.2, ease: 'back.out(3)', immediateRender: false }, t.sprinted + .3);
for (let k = 0; k < 30; k++) tl.set('#a6-needle', { rotation: 74 + (k % 2) * 8 }, t.sprinted + 1.6 + k * .2);
pop('#a6-sname', t.sprinted + .2, { y: 60 }); off('#a6-sname', t.locking - .1); pop('#a6-abt', t.abbey, { scale: 1.1 }); pop('#a6-lso', t.london, { scale: 1.1, x: -60 });
tl.fromTo('#a6-lock', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.locking - .1); shake(t.locking + .05, 16); flash(t.locking + .04, .3);
cap('#a6-c3', t.month - .5, t.silv2 - .1); off('#a6-lock', t.silv2 - .06); pop('#a6-back', t.silv2 + .1, { x: 200 });
// the editor's chair under a museum spotlight
hidden('#a6-plaq'); tl.fromTo('#a6-plaq', { autoAlpha: 0, y: -500, rotation: -10 }, { autoAlpha: 1, y: 0, rotation: -2, duration: .2, ease: 'back.out(1.6)', immediateRender: false }, t.never);
cap('#a6-c4', t.never + .05, t.l39 - .04);
tl.to('#a6-plaq', { rotation: 1, duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, t.never + .4);
// 4. "I AM IRON MAN." types across black over the Stark still; then the editor in the dark raises his mug
hidden('#a6-nis');
tl.fromTo('#a6-tw', { scale: 1 }, { scale: 1.06, duration: t.i - 2.5 - t.l39, ease: 'none', immediateRender: false }, t.l39);
tl.fromTo('#a6-tw', { scale: 1.06 }, { scale: 1.6, duration: 2.5, ease: 'power2.in', immediateRender: false }, t.i - 2.5);   // the slow push onto the gauntlet
for (let k = 0, x = t.l39 + .2; x < t.i - .1; k++) { const p = Math.max(.12, .7 - k * .05); tl.fromTo('#a6-sglow', { opacity: .45, scale: .8 }, { opacity: 1, scale: 1.25 + k * .03, duration: p / 2, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, x); x += p; }
tl.fromTo('#a6-sglow2', { opacity: .3 }, { opacity: 1, duration: t.i - t.l39, ease: 'power2.in', immediateRender: false }, t.l39);
document.querySelectorAll('.a6emb').forEach((e, k) => { const a = t.l39 + rnd() * 1.5; tl.fromTo(e, { y: 0, x: 0, opacity: 0 }, { y: -260 - rnd() * 200, x: (rnd() - .5) * 120, opacity: 1, duration: 1.6 + rnd(), repeat: 2, ease: 'none', immediateRender: false }, a); });
flash(t.i - .04, .9); tl.set('#a6-sglow', { opacity: 0 }, t.i - .04); tl.set('.a6emb', { autoAlpha: 0 }, t.i - .04);
tl.set('#a6-tony', { filter: 'brightness(.12) contrast(1.05)' }, t.i - .04);
typeOn('#a6-iam .ch', t.i, .05);
tl.fromTo('#a6-nis', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.wasnt + .2); shake(t.wasnt + .35, 14);
hidden('#a6-bulb', '#a6-arh', '#a6-fname', '#a6-slate');
slideIn('#a6-fordw', t.editor - .06, -700); bob('#a6-fordw', t.editor + .3, t.pitched - .05, 2, .4);
tl.to('#a6-arp', { strokeDashoffset: 0, duration: .3, ease: 'power2.out' }, t.editor + .1); on('#a6-arh', t.editor + .38); pop('#a6-fname', t.editor + .05, { x: -200 });
tl.to('#a6-mug', { y: -170, x: 30, rotation: -18, duration: .3, ease: 'back.out(2)' }, t.pitched); tl.to('#a6-mug', { rotation: -8, duration: .2, yoyo: true, repeat: 5 }, t.pitched + .3);
tl.fromTo('#a6-bulb', { autoAlpha: 0, scale: .3 }, { autoAlpha: 1, scale: 1, duration: .2, ease: 'back.out(3)', immediateRender: false }, t.dark);
for (let k = 0; k < 6; k++) tl.set('#a6-bulb', { opacity: k % 2 ? .75 : 1 }, t.dark + .3 + k * .18);
cap('#a6-c5', t.pitched + .7, t.film - .08);
tl.fromTo('#a6-slate', { autoAlpha: 0, x: 160, rotation: 10 }, { autoAlpha: 1, x: 0, rotation: -4, duration: .2, ease: 'back.out(1.6)', immediateRender: false }, t.film - .1);
tl.fromTo('#a6-stop', { rotation: -22 }, { rotation: 0, duration: .1, ease: 'power4.in', immediateRender: false }, t.film + .5);
// 5. JUNE 2026, Pinewood: the wrap banner torn down, the cast hauled back into mocap suits, Thanos, the receipt; the HUD flatlines
hidden('#a6-june', '#a6-hlth', '#a6-than', '#a6-5wk', '#a6-rcpt', '#a6-sept'); tl.set('.a6suit', { autoAlpha: 0 }, 0);
tl.fromTo('#a6-wrap', { y: -500 }, { y: 0, duration: .25, ease: 'back.out(1.6)', immediateRender: false }, t.l40 - .02);
tl.to('#a6-wrap', { rotation: 1.5, duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, t.l40 + .3); pop('#a6-sept', t.l40 + .4);
tl.to('#a6-wrL', { rotation: -70, y: 700, duration: .55, ease: 'power2.in' }, t.lie - .05); tl.to('#a6-wrR', { rotation: 60, y: 760, duration: .6, ease: 'power2.in' }, t.lie + .05);
off('#a6-wrap', t.june - .1); off('#a6-sept', t.lie + .1); shake(t.lie, 12); cap('#a6-c6', t.l40 + .3, t.june - .06);
for (let k = 0; k < 2; k++) tl.fromTo('#a6-sb' + k, { rotation: -35 }, { rotation: 35, duration: .5, yoyo: true, repeat: Math.floor((t.l41 - t.l40) / .5), ease: 'sine.inOut', immediateRender: false }, t.l40 + k * .25);
for (let k = 0; k * .25 < t.avengers - t.l40; k++) tl.set('#a6-red', { opacity: k % 2 ? .35 : 1 }, t.l40 + k * .25);
tl.set('#a6-red', { opacity: .35 }, t.avengers);
tl.fromTo('#a6-june', { autoAlpha: 0, scale: 1.3 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.june - .08); flash(t.june, .5); shake(t.june + .05, 22);
off('#a6-june', t.avengers - .06);
[0, 1, 2, 3].forEach(i => { const a = t.avengers + i * .22; on('#a6-su' + i, a);
  tl.fromTo('#a6-su' + i, { y: -1200 }, { y: 0, duration: .32, ease: 'bounce.out', immediateRender: false }, a);
  tl.fromTo('#a6-hd' + i, { x: -700 - i * 200, y: -200, rotation: -40 }, { x: 0, y: 0, rotation: 0, duration: .3, ease: 'back.out(1.6)', immediateRender: false }, t.hauled + i * .28);
  bob('#a6-su' + i, t.hauled + 1.3 + i * .1, t.exact - .1, 3, .38 + i * .04); });
cap('#a6-c7', t.hauled + .1, t.healthy - .06); pop('#a6-hlth', t.healthy, { y: 200 });
tl.fromTo('#a6-than', { autoAlpha: 0, scale: 1.6, rotation: 8 }, { autoAlpha: 1, scale: 1, rotation: -2, duration: .16, ease: 'power4.in', immediateRender: false }, t.exact - .06);
flash(t.exact - .04, .8); shake(t.exact + .1, 18); off('#a6-hlth', t.exact - .06);
typeOn('#a6-than .ch', t.inevitable - .2, .045);
pop('#a6-5wk', t.five, { x: 400 }); off('#a6-than', t.reports - .06); off('#a6-5wk', t.reports - .06);
tl.fromTo('#a6-rcpt', { autoAlpha: 0, y: 1000 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'power3.out', immediateRender: false }, t.reports - .04);
tl.to('#a6-rcpt', { y: -20, duration: t.half - t.reports, ease: 'none' }, t.reports + .5);
highlight('#a6-tot', t.half - .05, .5); flash(t.half + .2, .45); shake(t.half + .2, 16);
for (let k = 0; k < 6; k++) tl.set('#a6-red', { opacity: k % 2 ? .3 : 1 }, t.half + .2 + k * .2);
// 6. loop 3 paid: the calendar flips, Russo's quote, the master lock hits 100%, the cold open's "~3 WEEKS" card gets its badge
hidden('#a6-rname', '#a6-qc', '#a6-lap', '#a6-3wk', '#a6-solved', '#a6-circ', '#a6-mk'); pop('#a6-mk', t.locked + .15, { y: 80 });
tl.fromTo('#a6-cal', { autoAlpha: 0, y: -120 }, { autoAlpha: 1, y: 0, duration: .22, ease: 'back.out(1.5)', immediateRender: false }, t.l41 - .02);
for (let i = 0; i < 5; i++) { tl.to('#a6-cp' + i, { rotationX: 175, duration: .12, ease: 'power2.in' }, t.l41 + .3 + i * .22); off('#a6-cp' + i, t.l41 + .43 + i * .22); }
tl.to('#a6-cnov', { rotationX: 175, duration: .12, ease: 'power2.in' }, t.early - .1); off('#a6-cnov', t.early + .03); on('#a6-cnov', t.meaning - .06);
cap('#a6-c8', t.l41, t.early - .1);
slideIn('#a6-russo', t.early - .06, 700); bob('#a6-russo', t.early + .3, t.meaning - .1, 3, .45); pop('#a6-rname', t.anthony, { scale: 1.1, y: 30 }); off('#a6-rname', t.meaning - .06);
tl.fromTo('#a6-qc', { autoAlpha: 0, y: 600, rotation: -10 }, { autoAlpha: 1, y: 0, rotation: -1.5, duration: .22, ease: 'power3.out', immediateRender: false }, t.revealed - .1);
highlight('#a6-hlq', t.week - .2, .9);
off('#a6-qc', t.meaning - .06); tl.to('#a6-cnov', { rotationX: 0, duration: .16, ease: 'power2.out' }, t.meaning - .06);
tl.fromTo('#a6-circ', { autoAlpha: 0, scale: 1.8 }, { autoAlpha: 1, scale: 1, duration: .16, immediateRender: false }, t.locked + .1);
tl.fromTo('#a6-lap', { autoAlpha: 0, x: 900 }, { autoAlpha: 1, x: 400, duration: .22, ease: 'back.out(1.4)', immediateRender: false }, t.meaning);
tl.to('#a6-fill', { width: '100%', duration: t.barely - t.meaning - .6, ease: 'power2.in' }, t.meaning + .2);
const pc = { v: 0 }; tl.to(pc, { v: 100, duration: t.barely - t.meaning - .6, ease: 'power2.in', onUpdate: () => { document.querySelector('#a6-pct').textContent = Math.round(pc.v) + '%'; } }, t.meaning + .2);
tl.set('#a6-pct', { color: '#39ff88' }, t.barely - .4);
off('#a6-lap', t.barely - .08); tl.fromTo('#a6-3wk', { autoAlpha: 0, scale: 1.15 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.barely - .08);
flash(t.barely - .04, .4); off('#a6-cal', t.barely - .08); off('#a6-mk', t.barely - .08);
tl.fromTo('#a6-solved', { autoAlpha: 0, scale: 1.5, rotation: -14 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: .16, ease: 'power4.in', immediateRender: false }, t.three + .1); shake(t.three + .26, 18);
tl.to('#a6-3wk', { boxShadow: 'inset 0 0 160px rgba(46,204,113,.6), 0 40px 80px rgba(0,0,0,.8)', color: '#2ecc71', duration: .3 }, t.three + .3);
tl.to('#a6-solved', { scale: 1.06, duration: .4, yoyo: true, repeat: 3, ease: 'sine.inOut' }, t.three + .5);
'''

def hud(t):
    return [dict(t=t['june'], av=3, bpm=260, st='STATUS: CRITICAL'),
            dict(t=t['half'] + .2, av=4, bpm='FLAT', st='STATUS: FLATLINED', label='REPORTED COST: ~$500,000,000 — ACCOUNTANT FLATLINED', labelFor=4)]

def cues(t):
    c = [('whoosh', t['start'] - .1, .5), ('keys', t['start'] + .3, .4), ('slap', t['jeffrey'] + .02, .45), ('beep:660:0.08', t['doomsday'], .3), ('beep:880:0.08', t['secret'], .3),
         ('whoosh2', t['when'] - .1, .45)]
    c += [('beep:1050:0.06', t['when'] + .2 + k * (.55 + k * .05), .22) for k in range(5)]
    c += [('beep:330:0.5', t['sluggish'] + .05, .3), ('whoosh', t['tightened'] - .1, .4), ('katana', t['tightened'] + .3, .9), ('shutter', t['tightened'] + .42, .6),
          ('impact', t['tightened'] + .42, .35), ('slap', t['tightened'] + 1.15, .4), ('page', t['and3'] + .2, .45),
          ('whoosh', t['l38'] - .15, .45), ('keys', t['l38'] + .2, .35)]
    c += [('slap', t['older'] + i * .32 + .1, .4) for i in range(3)]
    c += [('kazoo', t['placeholders'] - .25, .55), ('metal', t['placeholders'] + .2, .5),
          ('impact', t['sprinted'] - .06, .6), ('sub', t['sprinted'] - .06, .9), ('whoosh2', t['abbey'] - .05, .4), ('slap', t['london'], .35),
          ('metal', t['locking'] - .02, .8), ('sub', t['locking'], .6), ('slap', t['silv2'] + .1, .4), ('whoosh', t['never'] - .2, .45), ('slap', t['never'] + .05, .35)]
    c += [('sub', t['l39'] + k * 1.15, .55) for k in range(3)]
    c += [('snap', t['i'] - .08, .95), ('sub', t['i'], .9), ('typewriter', t['i'] + .02, .45), ('metal', t['wasnt'] + .25, .7),
          ('whoosh', t['editor'] - .15, .45), ('marker', t['editor'] + .1, .3), ('ding', t['dark'] + .02, .175), ('clapper', t['film'] + .5, .8),
          ('klaxon', t['l40'] - .02, .55), ('tear', t['lie'] - .05, .85), ('klaxon', t['june'] - .05, .6), ('impact', t['june'], .55), ('sub', t['june'], .8)]
    c += [('whoosh', t['avengers'] + i * .22, .35) for i in range(4)]
    c += [('slap', t['hauled'] + .25 + i * .28, .5, (i - 1.5) * .3) for i in range(4)]
    c += [('slap', t['healthy'], .5), ('impact', t['exact'] - .05, .6), ('sub', t['exact'] - .05, .8), ('flash', t['exact'] - .04, .4),
          ('typewriter', t['inevitable'] - .2, .4), ('slap', t['five'], .45), ('page2', t['reports'], .55), ('sub', t['half'] + .2, .9),
          ('riffle', t['l41'] + .25, .6), ('page', t['early'] - .1, .5), ('slap', t['anthony'], .4), ('tear', t['revealed'] - .1, .45), ('marker', t['week'] - .2, .45),
          ('page', t['meaning'] - .06, .5), ('whoosh2', t['meaning'], .35), ('keys', t['meaning'] + .1, .3), ('marker', t['locked'] + .1, .4)]
    k, x = 0, t['meaning'] + .3
    while x < t['barely'] - .5: c.append(('beep:1050:0.06', x, .25)); k += 1; x += max(.12, .45 - k * .035)
    c += [('ding', t['barely'] - .45, .75), ('impact', t['barely'] - .06, .5), ('sub', t['barely'] - .06, .6), ('metal', t['three'] + .1, .75)]
    return c

def music(t, M):
    M.spy(t['start'], t['l38'] - .1, .5)
    M.ev(t['when'], 'violins_trem', 'E4', t['tightened'] - t['when'], .22, .3, .4); M.ev(t['sluggish'], 'contrabass', 'C2', 1.6, .3, 0, .6)
    M.stab(t['tightened'] + .38, .75)
    M.ev(t['l38'], 'cellos', 'D3', t['placeholders'] - t['l38'], .25, -.2, .45)
    for p in ('D3', 'A3', 'D4', 'F#4', 'A4'): M.ev(t['sprinted'] - .06, 'horn', p, 2.2, .85, 0, .75)
    for p in ('A4', 'D5'): M.ev(t['sprinted'] - .06, 'trumpet', p, 1.6, .8, .2, .6)
    M.ev(t['sprinted'] - .06, 'trombone', 'D2', 2.2, .85, 0, .85); M.hit(t['sprinted'] - .06, 1.0); M.ev(t['sprinted'] - .06, 'drum_kit', 'crash_left', 2.5, .85, -.3, .8)
    M.groove(t['sprinted'] + .6, t['never'] - .1, .85)
    for k in ('locking', 'silv2'): M.stab(t[k], .8)
    for p in ('D3', 'A3', 'F#4'): M.ev(t['month'], 'horn', p, 1.6, .55, 0, .55)
    M.swell(t['never'], t['l39'] - .1, ('D3', 'A3', 'D4'), 'horn', .35)
    M.ev(t['dark'] + .02, 'vibraphone', 'A5', 1.2, .4, .3, .45); M.ev(t['dark'] + .27, 'vibraphone', 'D6', 1.2, .35, .3, .4)
    M.ev(t['editor'], 'cellos_pizz', 'D3', .3, .5, 0, .6); M.ev(t['editor'] + .42, 'cellos_pizz', 'F3', .3, .5, 0, .6); M.ev(t['film'] - .1, 'timpani', 'D2', 1.2, .6, 0, .7)
    M.groove(t['l40'], t['half'] + .1, .88)
    for k in ('lie', 'june', 'exact', 'five'): M.stab(t[k], .85)
    M.ev(t['reports'], 'violins_trem', 'D5', t['half'] - t['reports'] + .2, .35, .3, .55); M.ev(t['reports'], 'violins_trem', 'G#4', t['half'] - t['reports'] + .2, .3, -.3, .5)
    M.ev(t['l41'], 'contrabass', 'D2', t['barely'] - t['l41'], .3, 0, .6); M.ev(t['l41'], 'violins_trem', 'A4', t['barely'] - t['l41'], .2, .3, .38)
    M.ev(t['meaning'], 'timpani', 'D2', t['barely'] - t['meaning'], .3, 0, .5)
    M.stab(t['barely'] - .06, .85); M.hit(t['three'] + .1, .95)
    for p in ('D3', 'A3', 'D4', 'F#4'): M.ev(t['three'] + .1, 'horn', p, 1.8, .75, 0, .7)

def silences(t):
    return [(t['half'] + .2, 1.6, 'music')]   # the flatline: only the monitor tone under the voice
