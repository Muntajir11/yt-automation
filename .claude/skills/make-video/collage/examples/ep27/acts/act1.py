# Act 1 (lines 6-14): the Kang card carried off by ants, the boardroom skit, the Doom unmask, the RDJ loadout, the Russo airlift.
import numpy as np
ID = 'a1'
PLATE_SPECS = [('hallh2.jpg', 'a1_hall.jpg', .5, 2), ('a1_board2.jpg', 'a1_boardF.jpg', .5, 3), ('a1_board3.jpg', 'a1_boardA.jpg', .45, 4),
               ('a1_board2.jpg', 'a1_boardT.jpg', .36, 7), ('hallh1.jpg', 'a1_doom.jpg', .42, 3), ('a1_lot.jpg', 'a1_lot.jpg', .32, 7),
               ('a1_lot.jpg', 'a1_camp.jpg', .45, 3), ('a1_beach.jpg', 'a1_beach.jpg', .62, 2), ('a1_screen.jpg', 'a1_stage.jpg', .42, 3),
               ('a1_conf2.jpg', 'a1_stage_dk.jpg', .3, 6)]

SOUNDS = {'a1_heli': {'file': 'a1_heli.mp3', 'dur': 5.0}, 'a1_cash': {'file': 'a1_cash.mp3'}, 'a1_scratch': {'file': 'a1_scratch.mp3', 'dur': 1.0},
          'a1_murmur': {'file': 'a1_crowd.mp3', 'dur': 3.0}, 'a1_roar': {'file': 'a1_crowd.mp3', 'start': 2.8, 'dur': 4.0},
          'a1_lid': {'file': 'a1_lid.mp3', 'start': 2.25, 'dur': .9}, 'a1_paper': {'file': 'a1_paper.mp3', 'dur': 1.0},
          'a1_choir': {'file': 'a1_choir.mp3', 'dur': 2.6}, 'a1_choir2': {'file': 'a1_choir.mp3', 'start': 3.6, 'dur': 2.0},
          'a1_click': {'file': 'a1_click.mp3'}, 'a1_ants': {'file': 'a1_ants.mp3', 'dur': 3.0}, 'a1_teeth': {'file': 'a1_teeth.mp3', 'dur': 1.5},
          'a1_hiss': {'file': 'a1_hiss.mp3', 'dur': 1.4}, 'a1_thud': {'file': 'sub.mp3', 'dur': .32, 'band': False}, 'a1_stamp': {'file': 'a1_stamp.mp3', 'dur': .5}}

def times(W, L, LE, END):
    return dict(
        t0=L(6) - .02, locked=W(6, 'locked'), kang=W(6, 'kang'), then=W(6, 'then'), secret=W(6, 'secret'), but=W(6, 'but'), december=W(6, 'december'),
        marvel=W(6, 'marvel'), massive=W(6, 'massive'), marvel2=W(6, 'marvel', k=2), kevin=W(6, 'kevin'), reportedly=W(6, 'reportedly'),
        kang2=W(6, 'kang', k=2), big=W(6, 'big'), thanos=W(6, 'thanos'),
        l7=L(7), firing=W(7, 'firing'), time=W(7, 'time'), nobody=W(7, 'nobodys'), of=W(7, 'of'), lost=W(7, 'lost'), paul=W(7, 'paul'), ants=W(7, 'ants'),
        l8=L(8), le8=LE(8), principal=W(8, 'principal'), corner=W(8, 'corner'), who=W(8, 'who'), replace=W(8, 'replace'), twelve=W(8, '12'),
        l9=L(9), guy=W(9, 'guy'), died=W(9, 'died'), universe=W(9, 'universe'), is_=W(9, 'is'), evil=W(9, 'evil'), wizard=W(9, 'wizard'),
        a=W(9, 'a'), titanium=W(9, 'titanium'),
        l10=L(10), le10=LE(10), small=W(10, 'small'), l11=L(11), two=W(11, 'two'), countries=W(11, 'countries'),
        l12=L(12), comic=W(12, 'comic'), robert=W(12, 'robert'), unmasks=W(12, 'unmasks'), new=W(12, 'new'), therefore=W(12, 'therefore'),
        doomsday=W(12, 'doomsday'), secret12=W(12, 'secret'), signed=W(12, 'signed'), two12=W(12, 'two'), hollywood=W(12, 'hollywood'),
        l13=L(13), variety=W(13, 'variety'), downeys=W(13, 'downeys'), significantly=W(13, 'significantly'), eighty=W(13, '80'), it=W(13, 'it'),
        jet=W(13, 'jet'), dedicated=W(13, 'dedicated'), and_=W(13, 'and'), own=W(13, 'own'), encampment=W(13, 'encampment'), not_=W(13, 'not'),
        an=W(13, 'an'), man=W(13, 'man'), gated=W(13, 'gated'), zip=W(13, 'zip'),
        l14=L(14), but14=W(14, 'but'), refused=W(14, 'refused'), unless=W(14, 'unless'), russo=W(14, 'russo'), came=W(14, 'came'), so=W(14, 'so'),
        wired=W(14, 'wired'), eighty14=W(14, '80'), both=W(14, 'both'), todirect=W(14, 'to', k=2), secretp=W(14, 'secret'), hooked=W(14, 'hooked'),
        started=W(14, 'started'), next=W(14, 'next'), ending=W(14, 'ending'), which=W(14, 'which'), villain=W(14, 'villain'), two14=W(14, 'two'),
        and14=W(14, 'and', k=3), zero=W(14, 'zero'), finished=W(14, 'finished'),
        end=L(15) - .02)

r = np.random.default_rng(271)
def torn(n=26, jag=10, seed=1):
    g = np.random.default_rng(seed); top = [(i / n * 100, g.uniform(0, jag / 6)) for i in range(n + 1)]; bot = [(100 - i / n * 100, 100 - g.uniform(0, jag / 6)) for i in range(n + 1)]
    return 'polygon(' + ','.join(f'{x:.1f}% {y:.1f}%' for x, y in top + bot) + ')'

# cut-paper ants (the legs are uneven, so flipping .a1leg reads as walking)
ANT = ('<svg class="a1leg" viewBox="0 0 30 20"><path d="M11 8 L6 2 M14 8 L16 1 M17 8 L22 3 M11 12 L9 19 M14 12 L12 19 M17 12 L20 18 M23 8 L28 3 M23 9 L29 6" stroke="#111" stroke-width="1.6" fill="none"/>'
       '<g fill="#111"><ellipse cx="6" cy="10" rx="5.5" ry="4.2"/><ellipse cx="14" cy="10" rx="3.2" ry="2.8"/><circle cx="21.5" cy="10" r="3.8"/></g></svg>')
CARRY = ''.join(f'<i class="a1ant a1car" id="a1-ca{i}" style="left:{i * 43 + r.uniform(-5, 5):.0f}px;top:{230 + r.uniform(-4, 6):.0f}px">{ANT}</i>' for i in range(16))
SCOUT_POS = [(r.uniform(420, 1480), r.uniform(150, 640)) for _ in range(18)]
SCOUTS = ''.join(f'<i class="a1ant a1sc" id="a1-sc{i}" style="left:{x:.0f}px;top:{y:.0f}px;transform:rotate({r.uniform(-120, -60):.0f}deg)">{ANT}</i>' for i, (x, y) in enumerate(SCOUT_POS))
WBANTS = ''.join(f'<i class="a1ant a1wa" style="left:{30 + i * 46}px;top:262px">{ANT}</i>' for i in range(6))
BIN = ('<svg viewBox="0 0 260 300" class="a1binb"><path d="M18 40 H242 L222 300 H38 Z" fill="#8d949c"/>'
       + ''.join(f'<path d="M{48 + i * 33} 52 L{58 + i * 26} 288" stroke="#b9c0c7" stroke-width="9"/>' for i in range(6))
       + '<path d="M18 40 H242 L238 62 H22 Z" fill="#6f767e"/></svg>')
LID = '<svg viewBox="0 0 280 60"><path d="M6 44 Q140 -6 274 44 Z" fill="#7d848c"/><rect x="0" y="40" width="280" height="16" rx="6" fill="#646b73"/><rect x="118" y="2" width="44" height="14" rx="6" fill="#4f555c"/></svg>'

def feige(i, style, cap=1.25):
    return (f'<div class="stk a1fg" id="{i}" style="{style}"><img src="assets/stickers/feige2.png" alt="">'
            f'<img class="a1cap" src="assets/stickers/feige2_cap.png" style="transform:scale({cap})" alt=""></div>')

DROP = 'M0 0 q9 15 0 22 q-9 -7 0 -22'
def acc(pre=''):   # DISNEY'S ACCOUNTANT as a full puppet: the same face as the HUD avatar (glasses, comb-over, red tie, sweat)
    i = (lambda n: f' id="{pre}{n}"') if pre else (lambda n: '')
    return (f'<svg viewBox="0 0 400 560" class="a1accsvg"><path d="M40 560 L70 390 Q200 330 330 390 L360 560 Z" fill="#2b3448"/>'
            '<path d="M120 372 L200 470 L170 560 L110 560 Z" fill="#232b3c"/><path d="M280 372 L200 470 L230 560 L290 560 Z" fill="#232b3c"/>'
            '<path d="M160 356 L200 470 L240 356 Z" fill="#f4f4f0"/><path d="M190 372 L210 372 L218 480 L200 500 L182 480 Z" fill="#c4281f"/>'
            '<rect x="175" y="318" width="50" height="46" fill="#e2b48e"/>'
            f'<g{i("head")} class="a1head"><circle cx="88" cy="232" r="22" fill="#f1c9a5" stroke="#9a7456" stroke-width="4"/><circle cx="312" cy="232" r="22" fill="#f1c9a5" stroke="#9a7456" stroke-width="4"/>'
            '<circle cx="200" cy="222" r="115" fill="#f1c9a5" stroke="#9a7456" stroke-width="5"/>'
            '<path d="M88 196 Q96 92 200 98 Q304 92 312 196 Q272 140 200 146 Q128 140 88 196 Z" fill="#3b2a1f"/><path d="M130 130 Q200 100 290 150" stroke="#2a1d15" stroke-width="6" fill="none"/>'
            '<path d="M118 176 L186 158" stroke="#3b2a1f" stroke-width="9" stroke-linecap="round"/><path d="M214 158 L282 176" stroke="#3b2a1f" stroke-width="9" stroke-linecap="round"/>'
            '<circle cx="155" cy="214" r="21" fill="#fff"/><circle cx="245" cy="214" r="21" fill="#fff"/><circle cx="148" cy="216" r="8" fill="#111"/><circle cx="238" cy="216" r="8" fill="#111"/>'
            '<circle cx="155" cy="214" r="38" fill="rgba(200,230,255,.18)" stroke="#222" stroke-width="7"/><circle cx="245" cy="214" r="38" fill="rgba(200,230,255,.18)" stroke="#222" stroke-width="7"/>'
            '<path d="M193 212 H207" stroke="#222" stroke-width="7"/><path d="M196 236 Q190 262 204 266" stroke="#b98b68" stroke-width="5" fill="none"/>'
            f'<path{i("mc")} d="M160 294 q10 -9 20 0 q10 9 20 0 q10 -9 20 0" stroke="#111" stroke-width="5" fill="none"/>'
            f'<ellipse{i("mo")} class="a1mo" cx="200" cy="296" rx="24" ry="30" fill="#3a0d0d"/>'
            + ''.join(f'<path class="{"a1drop" if pre else ""}" d="{DROP}" transform="translate({x} {y})" fill="#7fd0ff" stroke="#3a8fc0" stroke-width="2"/>' for x, y in [(112, 132), (296, 140), (96, 252), (300, 262)])
            + '</g></svg>')
HANDS = ('<svg viewBox="0 0 420 90" class="a1hands"><g fill="#f1c9a5" stroke="#9a7456" stroke-width="3"><rect x="10" y="20" width="110" height="56" rx="26"/><rect x="300" y="20" width="110" height="56" rx="26"/></g>'
         '<g stroke="#9a7456" stroke-width="3"><path d="M40 24 V52 M65 22 V52 M90 24 V52 M330 24 V52 M355 22 V52 M380 24 V52"/></g>'
         '<rect x="0" y="4" width="130" height="24" rx="4" fill="#2b3448"/><rect x="290" y="4" width="130" height="24" rx="4" fill="#2b3448"/></svg>')
CAL = ''.join(f'<i{" id=a1-day1" if n == 17 else ""}>{"X" if n < 17 else n}</i>' for n in range(1, 29))
HOOD = ('<svg viewBox="0 0 330 432" class="a1over" id="a1-hood"><path fill-rule="evenodd" d="M-30 445 C-36 150 16 -48 165 -48 C314 -48 366 150 360 445 Z M165 52 a92 128 0 1 0 0.1 0 Z" fill="#2f5a2a" stroke="#1b3818" stroke-width="8"/>'
        '<path d="M60 120 Q90 20 165 10" stroke="#47803f" stroke-width="10" fill="none" opacity=".7"/></svg>')
def mask(i):
    return (f'<svg viewBox="0 0 330 432" class="a1over" id="{i}"><defs><linearGradient id="{i}g" x1="0" x2="1"><stop offset="0" stop-color="#e3e7ec"/><stop offset=".55" stop-color="#9aa2ab"/><stop offset="1" stop-color="#5d646c"/></linearGradient></defs>'
            '<path d="M95 95 Q165 60 235 95 L248 220 Q240 300 165 330 Q90 300 82 220 Z" fill="url(#' + i + 'g)" stroke="#3e444b" stroke-width="6"/>'
            '<path d="M112 170 H150 L146 184 H114 Z M180 184 L184 170 H218 L216 184 Z" fill="#0c0d0f"/><path d="M135 262 H195" stroke="#0c0d0f" stroke-width="9"/>'
            '<path d="M165 92 V170" stroke="#5d646c" stroke-width="5"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="5" fill="#4a5057"/>' for x, y in [(100, 130), (230, 130), (100, 230), (230, 230)]) + '</svg>')
SIG = '<svg viewBox="0 0 420 90" class="a1sig"><path id="{0}" d="M10 60 C40 10 60 80 90 40 S140 10 150 60 S200 70 210 30 C220 10 240 80 270 50 S330 20 350 55 L410 40" stroke="#1c2f8a" stroke-width="5" fill="none" stroke-dasharray="900" stroke-dashoffset="900"/></svg>'
SMOKE = ''.join(f'<i class="a1smk" id="a1-sm{i}" style="left:{x}px;top:{y}px;--d:{d}px"></i>' for i, (x, y, d) in enumerate(
    [(560, 640, 900), (980, 600, 980), (300, 720, 760), (1280, 700, 820), (760, 300, 700), (1100, 260, 640), (420, 380, 600), (1360, 420, 620)]))
FLASH = ''.join(f'<i class="a1fl" id="a1-fl{i}" style="left:{x:.0f}px;top:{y:.0f}px"></i>' for i, (x, y) in enumerate([(r.uniform(80, 1800), r.uniform(560, 1000)) for _ in range(8)]))
CASH = ('<svg viewBox="0 0 220 130">' + ''.join(f'<g transform="translate({20 + k * 8} {70 - k * 16}) rotate({-4 + k * 3})"><rect width="150" height="64" rx="4" fill="#2f7d45" stroke="#fff" stroke-width="3"/>'
        f'<circle cx="75" cy="32" r="18" fill="none" stroke="#fff" stroke-width="3"/><text x="75" y="42" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="700" font-size="28" fill="#fff">$</text></g>' for k in range(4)) + '</svg>')
GUARDS = ('<svg viewBox="0 0 220 130">' + ''.join(f'<g transform="translate({x} {y})"><circle cx="30" cy="26" r="20" fill="#0b1220" stroke="#fff" stroke-width="3"/><rect x="14" y="20" width="32" height="8" rx="3" fill="#fff"/>'
          '<path d="M0 110 L6 56 Q30 44 54 56 L60 110 Z" fill="#0b1220" stroke="#fff" stroke-width="3"/><path d="M26 54 L30 80 L34 54" stroke="#fff" stroke-width="3" fill="none"/></g>' for x, y in [(8, 16), (80, 6), (152, 16)]) + '</svg>')
ITEMS = [('a1-it1', f'<div class="ic">{CASH}</div>', 'SIGNIFICANTLY MORE THAN $80M', '(2 FILMS) &middot; REPORTED'),
         ('a1-it2', '<div class="ic ph"><img src="assets/props/a1_jet.png" alt=""></div>', 'PRIVATE JET', 'TRAVEL INCLUDED'),
         ('a1-it3', f'<div class="ic">{GUARDS}</div>', 'SECURITY SQUAD', 'DEDICATED'),
         ('a1-it4', '<div class="ic ph"><img src="assets/props/a1_rv.png" alt=""></div>', '&ldquo;TRAILER ENCAMPMENT&rdquo;', 'PRIVATE')]
GHOST = ''.join(f'<p>SLOT {n} &middot; LOCKED</p>' for n in range(1, 5))
LOADOUT = ''.join(f'<div class="a1row" id="{i}">{ic}<div class="tx"><b>{a}</b><small>{b}</small></div><span class="unl">UNLOCKED</span></div>' for i, ic, a, b in ITEMS)
ROPE = ('<svg viewBox="0 0 720 240" class="a1rope"><path d="M40 70 Q200 200 360 80 Q520 200 680 70" stroke="#7d0c18" stroke-width="22" fill="none" stroke-linecap="round"/>'
        '<path d="M40 64 Q200 190 360 74 Q520 190 680 64" stroke="#c2263a" stroke-width="8" fill="none" opacity=".7"/>'
        + ''.join(f'<g transform="translate({x} 0)"><circle cx="0" cy="40" r="20" fill="#e5b54a" stroke="#8a6512" stroke-width="3"/><rect x="-9" y="56" width="18" height="160" fill="#d6a43a" stroke="#8a6512" stroke-width="3"/>'
                  '<ellipse cx="0" cy="222" rx="46" ry="14" fill="#c4932c" stroke="#8a6512" stroke-width="3"/></g>' for x in (40, 360, 680)) + '</svg>')
CLAUSE = ''.join(f'<span class="ch" id="a1-cl{i}">{c if c != " " else "&nbsp;"}</span>' for i, c in enumerate('UNLESS THE RUSSO BROTHERS COME BACK TOO.'))
HOOK = ('<svg viewBox="0 0 300 470" class="a1hooksvg"><path d="M150 0 V380" stroke="#ddd" stroke-width="3"/><path d="M150 380 V430 Q150 462 122 462 Q96 462 96 436" stroke="#c9ced4" stroke-width="9" fill="none" stroke-linecap="round"/>'
        '<path d="M96 436 L86 450 M96 436 L108 446" stroke="#c9ced4" stroke-width="7"/></svg>')
TICK = '<svg viewBox="0 0 100 100" class="a1tick"><path d="M12 55 L40 82 L90 18" stroke="#25a35a" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'

PLATES = ''.join(f'<img class="plate" id="a1-p-{n}" src="assets/plates/a1_{n}.jpg" alt="">' for n in ('hall', 'boardF', 'boardA', 'boardT', 'doom', 'lot', 'camp', 'beach', 'stage', 'stage_dk'))

SCENES = f'''
<div class="sc" id="a1-hall">
 <div id="a1-screen"><small class="lv">LIVE &middot; HALL H</small><div class="nf" id="a1-nf">VILLAIN NOT FOUND</div></div>
 {SCOUTS}
 <div class="tape" id="a1-y22" style="left:150px;top:150px;transform:rotate(-6deg)">COMIC-CON 2022</div>
 <div class="stamp" id="a1-lock" style="left:620px;top:720px;transform:rotate(-5deg)">PLAN: LOCKED</div>
 <div id="a1-swc"><small>THEN:</small>SECRET WARS</div>
 <div id="a1-ruler"><p>MUST BE THIS TALL<br>TO FOLLOW <b>THANOS</b></p><i class="mk"></i><i class="pole"></i></div>
 <div id="a1-bin"><div id="a1-lid">{LID}</div>{BIN}</div>
 <div id="a1-carry"><div id="a1-kcard"><small>AVENGERS:</small>THE KANG<br>DYNASTY</div>{CARRY}</div>
 {feige('a1-feigeH', 'left:30px;top:390px;width:520px', 1.0)}
 <div class="plateN" id="a1-fname" style="left:160px;top:840px">KEVIN FEIGE <b>(MARVEL STUDIOS PRESIDENT)</b></div>
 <div id="a1-dec"><b>DECEMBER</b> 2023</div>
</div>
<div class="sc" id="a1-skF">
 <div id="a1-wb"><h3>PHASE 6 MASTER PLAN:</h3><p id="a1-wb1">1. Kang<i class="a1strike" id="a1-st1"></i></p><p id="a1-wb2">2. Ant-Man?<i class="a1strike" id="a1-st2"></i></p>
  <p id="a1-wb3">3. CALL ROBERT &amp; PRAY</p>{WBANTS}<span class="tray"></span></div>
 <div class="btag" id="a1-amtag" style="left:1290px;top:528px;font-size:26px">(ANT-MAN)</div>
 {feige('a1-feigeF', 'left:220px;top:230px;width:650px')}
 <div class="a1table"></div>
 <div id="a1-mug"><span>PHASE 6<br>FUEL</span></div>
 <div id="a1-lap"><div id="a1-sticky">PASSWORD:<br>BringBackTony<br>Please123</div></div>
</div>
<div class="sc" id="a1-skA">
 <div id="a1-cal"><h4>SHOOT SCHEDULE</h4><div class="g">{CAL}</div><i id="a1-circ"></i><div class="lb">PRINCIPAL PHOTOGRAPHY &rarr;</div></div>
 <div id="a1-accA">{acc('a1-')}</div>
 <div class="a1table"></div>
 <div id="a1-handsA">{HANDS}</div>
 <div id="a1-calc"><div id="a1-calcd">BUDGET OK</div><div class="keys">{''.join('<i></i>' for _ in range(12))}</div></div>
</div>
<div class="sc" id="a1-skT">
 {feige('a1-feigeT', 'left:10px;top:130px;width:540px')}
 <div id="a1-acc2">{acc()}</div>
 <div class="a1table" style="top:600px"></div>
 <i id="a1-rays"></i>
 <div id="a1-tonyF"><div class="in"><img src="assets/props/a1_tony.jpg" alt="">{HOOD}{mask('a1-mask')}</div><i class="rib"></i><div class="plq">IN LOVING MEMORY</div></div>
 <div id="a1-chq"><div class="bk">FIRST NATIONAL BANK OF PHASE 6</div><div class="no">No. 0006</div>
  <div class="pay">PAY TO THE ORDER OF <u>THE GUY UNDER THE MASK</u></div><div class="amt" id="a1-amt">$1,000,000,000,000,000,000</div>
  <div class="memo">MEMO: <u>TWO COUNTRIES</u></div>{SIG.format('a1-sig1')}</div>
</div>
<div class="sc" id="a1-doom">{SMOKE}{FLASH}
 <div class="tape" id="a1-y24" style="left:150px;top:130px;transform:rotate(-5deg)">COMIC-CON 2024 &middot; HALL H</div>
 <div class="a1post" id="a1-pdd" style="left:220px;top:230px;transform:rotate(-6deg)"><small>AVENGERS:</small>DOOMSDAY</div>
 <div class="a1post" id="a1-psw" style="left:1410px;top:250px;transform:rotate(5deg);background:#16264d"><small>AVENGERS:</small>SECRET WARS</div>
 <img id="a1-doomF" src="assets/props/a1_doom.png" alt=""><img id="a1-doomB" src="assets/props/a1_doombody.png" alt="">
 <img class="stk" id="a1-rdjU" src="assets/props/a1_rdjhead.png" alt="">
 <img id="a1-mfly" src="assets/props/a1_doommask.png" alt="">
 <div class="plateN" id="a1-rname" style="left:610px;top:900px">ROBERT DOWNEY JR. <b>(DOCTOR DOOM)</b></div>
 <div id="a1-con"><h4>TWO-FILM STAR PACKAGE</h4><i></i><i></i><i style="width:60%"></i><div class="sl">SIGNED:</div>{SIG.format('a1-sig2')}</div>
</div>
<div class="sc" id="a1-load">
 <div class="art" id="a1-var"><div class="mast"><b>VARIETY</b><span>29 JULY 2024</span></div>
  <div class="hd">Robert Downey Jr.&rsquo;s two-film Avengers deal</div>
  <div class="q">&ldquo;<span class="hl" id="a1-hlv">significantly north of $80 million</span>&rdquo;</div></div>
 <div id="a1-bp"><div class="hd">HEIST LOADOUT // RDJ &times; DOOMSDAY + SECRET WARS</div><div class="ghost">{GHOST}</div>{LOADOUT}<div class="ft">SOURCE: VARIETY, 29 JULY 2024 (REPORTED)</div></div>
</div>
<div class="sc" id="a1-camp">
 <img class="prop" id="a1-rv1" src="assets/props/a1_rv.png" alt=""><img class="prop" id="a1-rv2" src="assets/props/a1_rv.png" alt=""><img class="prop" id="a1-rv3" src="assets/props/a1_rv.png" alt="">
 <div id="a1-fence"></div>
 <div id="a1-gate">PRIVATE TRAILER ENCAMPMENT<small>RESIDENTS: 1 &middot; GUESTS: NO</small></div>
 <div id="a1-zip"><small>ZIP CODE</small>9-DOOM-0</div>
 <img class="stk" id="a1-thor" src="assets/stickers/hemsworth.png" alt=""><img class="stk" id="a1-ant" src="assets/stickers/rudd.png" alt="">
 <div id="a1-rope">{ROPE}</div>
 <div class="plateN" id="a1-tname" style="left:170px;top:300px">CHRIS HEMSWORTH <b>(THOR)</b> &amp; PAUL RUDD <b>(ANT-MAN)</b></div>
 <img class="stk" id="a1-rdjC" src="assets/stickers/rdj.png" alt="">
 <div class="stamp" id="a1-deal" style="left:330px;top:250px;transform:rotate(-6deg)">DEALBREAKER CLAUSE</div>
 <div id="a1-cl">{CLAUSE}</div>
</div>
<div class="sc" id="a1-beach">
 <div id="a1-ooo">OUT OF<br>OFFICE</div>
 <div class="a1chair" id="a1-ch1"><img class="stk" src="assets/stickers/anthonyrusso.png" alt=""><img class="ch" src="assets/props/a1_chair.png" alt=""></div>
 <div class="a1chair" id="a1-ch2"><img class="stk" src="assets/stickers/joerusso.png" alt=""><img class="ch" src="assets/props/a1_chair.png" alt=""></div>
 <div id="a1-rig"><i class="cab" id="a1-cb1"></i><i class="cab" id="a1-cb2"></i><i class="cab" id="a1-cb3"></i>
  <img id="a1-heli" src="assets/props/a1_heli.png" alt="">
  <div id="a1-ban">$80M ACROSS<br>BOTH FILMS<b>$40M EACH</b></div><i class="rot" id="a1-rot1"></i><i class="rot" id="a1-rot2"></i></div>
 <div class="plateN" id="a1-rsname" style="left:460px;top:900px">JOE &amp; ANTHONY RUSSO <b>(ENDGAME DIRECTORS)</b></div>
</div>
<div class="sc" id="a1-pitch">
 <img class="stk" id="a1-rA" src="assets/stickers/anthonyrusso.png" alt=""><img class="stk" id="a1-rJ" src="assets/stickers/joerusso.png" alt="">
 <div id="a1-hook">{HOOK}<div class="pg">THE PITCH<small>TOP SECRET</small></div></div>
 <div id="a1-strip"><div class="fr" id="a1-frA"><small>AVENGERS: ENDGAME</small>THE END</div>
  <svg viewBox="0 0 120 80" id="a1-arr"><path d="M6 40 H86 M70 14 L104 40 L70 66" stroke="#FFE14D" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <div class="fr" id="a1-frB"><small>THE VERY NEXT SCENE</small>?<span class="cls">CLASSIFIED</span></div></div>
</div>
<div class="sc" id="a1-tally"><div id="a1-led"><h3>MARVEL&rsquo;S SHOPPING LIST</h3>
 <div class="ln" id="a1-ln1"><span>1. A VILLAIN</span><img src="assets/stickers/rdj.png" alt=""><b id="a1-tk1">{TICK}</b></div>
 <div class="ln" id="a1-ln2"><span>2. TWO DIRECTORS</span><img src="assets/stickers/anthonyrusso.png" alt=""><img src="assets/stickers/joerusso.png" alt=""><b id="a1-tk2">{TICK}</b></div>
 <div class="ln" id="a1-ln3"><span>3. FINISHED SCRIPTS</span><em id="a1-zero">0</em></div></div>
</div>
'''
CAPS = '''<div class="cap" id="a1-c1">MASSIVE <em>PROBLEM</em></div>
<div class="cap" id="a1-c2"><b>12 MONTHS?!</b></div>
<div class="cap mid" id="a1-cI1" style="top:330px;font-size:170px;line-height:.98">NEW MASK.<br><b>SAME TASK.</b></div>
<div class="cap" id="a1-c4"><i>THEREFORE</i></div>
<div class="cap" id="a1-c5"><b>2-FILM</b> STAR PACKAGE</div>
<div class="cap" id="a1-c6">NOT A <em>TRAILER.</em></div><div class="cap" id="a1-c7">AN <b>ENCAMPMENT.</b></div>
<div class="cap mid" id="a1-cI2" style="top:380px;font-size:150px"><em>ZERO</em> FINISHED SCRIPTS.</div>'''

CSS = f'''
@font-face {{ font-family:'A1Hand'; src:url('assets/fonts/a1_hand.ttf') format('truetype'); font-weight:400 900; }}
.a1ant {{ position:absolute; width:58px; height:39px; filter:drop-shadow(0 0 1.5px #f1ece0) drop-shadow(0 0 1px #f1ece0); }}
.a1ant svg {{ width:100%; height:100%; display:block; }}
#a1-screen {{ position:absolute; left:380px; top:120px; width:1160px; height:560px; background:radial-gradient(ellipse at 50% 45%, #22263a, #07080d 75%); border:18px solid #15171c;
  box-shadow:0 0 0 3px #2b2f38, 0 0 90px rgba(120,140,255,.35), 0 40px 80px rgba(0,0,0,.7); }}
#a1-screen small {{ position:absolute; left:0; right:0; text-align:center; bottom:14px; font:700 22px 'JetBrains Mono', monospace; color:#ff5a4f; letter-spacing:.12em; }}
#a1-screen .nf {{ position:absolute; left:380px; right:0; top:220px; text-align:left; font:700 54px 'JetBrains Mono', monospace; color:#5c6577; letter-spacing:.1em; }}
#a1-carry {{ position:absolute; left:610px; top:230px; width:700px; height:270px; transform-origin:50% 50%; }}
#a1-kcard {{ position:absolute; inset:0 0 20px 0; background:linear-gradient(160deg, #3b1d6e, #1b0c38 60%, #4a1f7a); border:6px solid #c9a2ff; text-align:center; padding-top:30px;
  font:700 92px/0.92 Oswald, sans-serif; color:#ffd56a; letter-spacing:.02em; text-shadow:0 0 30px rgba(255,190,80,.6), 0 5px 0 #000; box-shadow:0 0 60px rgba(160,110,255,.6); }}
#a1-kcard small {{ display:block; font:700 32px Oswald, sans-serif; color:#e8dcff; letter-spacing:.3em; margin-bottom:6px; text-shadow:none; }}
#a1-swc {{ position:absolute; left:1110px; top:495px; width:320px; padding:22px 26px; background:var(--paper); transform:rotate(5deg); box-shadow:0 20px 40px rgba(0,0,0,.6);
  font:700 64px/1 Oswald, sans-serif; color:#1e3f9a; text-align:center; }}
#a1-swc small {{ display:block; font:700 26px 'JetBrains Mono', monospace; color:#555; letter-spacing:.2em; }}
#a1-dec {{ position:absolute; left:560px; top:80px; width:800px; text-align:center; background:var(--paper); padding:14px 0 8px; font:700 90px/1 Oswald, sans-serif; color:var(--ink);
  box-shadow:0 20px 40px rgba(0,0,0,.6); transform:rotate(-2deg); }} #a1-dec b {{ color:var(--red); }}
#a1-ruler {{ position:absolute; left:400px; top:230px; width:300px; height:640px; }}
#a1-ruler p {{ position:absolute; left:0; top:0; width:300px; background:#ffd23a; border:5px solid #1b1b1b; padding:12px; text-align:center; font:700 34px/1.05 Oswald, sans-serif; color:#111; box-shadow:0 12px 24px rgba(0,0,0,.5); }}
#a1-ruler p b {{ color:#6b2fb3; }}
#a1-ruler .mk {{ position:absolute; left:-60px; top:150px; width:420px; height:10px; background:var(--red); box-shadow:0 0 12px rgba(255,40,40,.7); }}
#a1-ruler .pole {{ position:absolute; left:138px; top:130px; width:24px; height:510px; background:repeating-linear-gradient(180deg, #f4f1ea 0 40px, #1b1b1b 40px 44px); border:3px solid #1b1b1b; }}
#a1-bin {{ position:absolute; left:1440px; top:640px; width:260px; height:320px; filter:drop-shadow(0 22px 22px rgba(0,0,0,.65)); }}
.a1binb {{ position:absolute; left:0; top:20px; width:260px; height:300px; }}
#a1-lid {{ position:absolute; left:-10px; top:-10px; width:280px; height:60px; transform-origin:4% 90%; z-index:2; }} #a1-lid svg {{ width:100%; height:100%; }}
.a1fg img {{ display:block; width:100%; }} .a1fg .a1cap {{ position:absolute; left:0; top:0; transform-origin:48.9% 24.8%; }}
#a1-wb {{ position:absolute; left:880px; top:210px; width:640px; height:400px; background:linear-gradient(170deg, #fbfbf8, #e9ebe8); border:14px solid #b8bcc2; box-shadow:0 26px 50px rgba(0,0,0,.6);
  padding:26px 40px; font-family:A1Hand, cursive; transform:rotate(1deg); }}
#a1-wb h3 {{ font:700 38px/1.1 A1Hand, cursive; color:#1d3f9a; margin-bottom:10px; }}
#a1-wb p {{ position:relative; display:inline-block; clear:both; float:left; white-space:nowrap; font:700 40px/1.45 A1Hand, cursive; color:#1b1b1b; }}
#a1-wb3 {{ color:#c4281f !important; }}
#a1-wb .tray {{ position:absolute; left:-14px; right:-14px; bottom:-30px; height:18px; background:#9aa0a8; }}
.a1strike {{ position:absolute; left:-8px; right:-8px; top:52%; height:9px; background:#d12a20; border-radius:4px; transform-origin:0 50%; }}
.a1wa {{ width:44px; height:30px; }}
.a1table {{ position:absolute; left:-200px; top:800px; width:2320px; height:520px; background:linear-gradient(180deg, #5a3a22 0, #3e2615 18%, #2a190d 100%);
  box-shadow:0 -6px 0 #7a5233, 0 -30px 60px rgba(0,0,0,.5); background-image:repeating-linear-gradient(178deg, rgba(255,220,170,.05) 0 3px, rgba(0,0,0,0) 3px 23px), linear-gradient(180deg, #5a3a22 0, #3e2615 18%, #2a190d 100%); }}
#a1-lap {{ position:absolute; left:700px; top:560px; width:390px; height:270px; background:linear-gradient(160deg, #e2e5e9, #b4b9c0); border:4px solid #8e949c; border-radius:14px 14px 4px 4px;
  box-shadow:0 24px 30px rgba(0,0,0,.6); }}
#a1-lap::after {{ content:''; position:absolute; left:-40px; right:-40px; bottom:-26px; height:22px; background:#9aa0a8; border-radius:0 0 10px 10px; }}
#a1-sticky {{ position:absolute; left:40px; top:44px; width:310px; height:170px; background:#ffe45c; padding:14px 16px; transform:rotate(-4deg); box-shadow:0 8px 12px rgba(0,0,0,.35);
  font:700 29px/1.12 A1Hand, cursive; color:#1a1a1a; }}
#a1-mug {{ position:absolute; left:520px; top:700px; width:150px; height:170px; background:#c4281f; border-radius:8px 8px 18px 18px; box-shadow:0 16px 20px rgba(0,0,0,.5);
  text-align:center; padding-top:42px; font:700 26px/1 Oswald, sans-serif; color:#fff; }}
#a1-mug::after {{ content:''; position:absolute; right:-44px; top:36px; width:44px; height:70px; border:12px solid #c4281f; border-left:none; border-radius:0 30px 30px 0; }}
#a1-cal {{ position:absolute; left:560px; top:170px; width:360px; padding:18px 20px 24px; background:var(--paper); box-shadow:0 20px 40px rgba(0,0,0,.55); transform:rotate(-3deg); }}
#a1-cal h4 {{ font:700 34px Oswald, sans-serif; color:var(--red); margin-bottom:10px; }}
#a1-cal .g {{ display:grid; grid-template-columns:repeat(7, 1fr); gap:4px; }}
#a1-cal .g i {{ font:700 22px/40px 'JetBrains Mono', monospace; text-align:center; color:#333; font-style:normal; border:1px solid #c9c2b2; height:40px; }}
#a1-day1 {{ background:#ffe14d; }}
#a1-circ {{ position:absolute; left:96px; top:140px; width:92px; height:76px; border:7px solid var(--red); border-radius:50%; transform:rotate(-8deg); }}
#a1-cal .lb {{ margin-top:12px; font:700 22px 'JetBrains Mono', monospace; color:#222; }}
#a1-accA {{ position:absolute; left:1000px; top:280px; width:540px; transform-origin:50% 100%; }}
#a1-accA svg, #a1-acc2 svg {{ width:100%; display:block; }}
.a1head {{ transform-box:fill-box; transform-origin:50% 90%; }}
.a1mo {{ opacity:0; }}
#a1-handsA {{ position:absolute; left:1060px; top:770px; width:420px; }} #a1-handsA svg {{ width:100%; display:block; }}
#a1-calc {{ position:absolute; left:640px; top:700px; width:280px; height:230px; background:#2a2d33; border-radius:18px; padding:20px; transform:rotate(-6deg); box-shadow:0 20px 30px rgba(0,0,0,.6); }}
#a1-calcd {{ height:66px; background:#b9c7a8; border:4px solid #111; font:700 26px/58px 'JetBrains Mono', monospace; color:#1b2412; text-align:right; padding-right:10px; white-space:nowrap; overflow:hidden; }}
#a1-calc .keys {{ display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-top:14px; }} #a1-calc .keys i {{ height:36px; background:#4b5058; border-radius:6px; }}
#a1-bud {{ position:absolute; left:1540px; top:840px; width:300px; height:110px; background:#f4f1ea; padding:14px 16px; transform:rotate(4deg); box-shadow:0 14px 20px rgba(0,0,0,.5);
  font:700 30px/1 Oswald, sans-serif; color:#222; }} #a1-bud span {{ display:block; font:700 20px 'JetBrains Mono', monospace; color:var(--red); margin-top:10px; }}
#a1-acc2 {{ position:absolute; left:1310px; top:190px; width:470px; transform-origin:50% 100%; }}
#a1-rays {{ position:absolute; left:360px; top:-80px; width:1200px; height:1200px; border-radius:50%;
  background:repeating-conic-gradient(from 0deg, rgba(255,226,140,.34) 0 7deg, rgba(255,226,140,0) 7deg 18deg);
  -webkit-mask:radial-gradient(circle, #000 18%, rgba(0,0,0,0) 62%); mask:radial-gradient(circle, #000 18%, rgba(0,0,0,0) 62%); mix-blend-mode:screen; }}
#a1-tonyF {{ position:absolute; left:770px; top:250px; width:380px; padding:22px; background:linear-gradient(135deg, #e0b04a, #8a6118 50%, #d9a842); box-shadow:0 30px 40px rgba(0,0,0,.7); }}
#a1-tonyF .in {{ position:relative; width:336px; height:440px; overflow:hidden; border:4px solid #4a3410; }}
#a1-tonyF .in img {{ width:100%; height:100%; object-fit:cover; display:block; }}
.a1over {{ position:absolute; left:0; top:0; width:100%; height:100%; }}
#a1-tonyF .rib {{ position:absolute; right:-6px; top:30px; width:150px; height:26px; background:#111; transform:rotate(45deg); transform-origin:100% 0; }}
#a1-tonyF .plq {{ margin-top:12px; text-align:center; background:#2a1d08; color:#f0d48a; font:700 22px 'JetBrains Mono', monospace; letter-spacing:.12em; padding:6px 0; }}
#a1-chq {{ position:absolute; left:550px; top:610px; width:820px; height:320px; background:#e3efdc; border:4px solid #5f7f56; padding:22px 30px; transform:rotate(-3deg);
  box-shadow:0 26px 40px rgba(0,0,0,.7); background-image:repeating-linear-gradient(45deg, rgba(95,127,86,.08) 0 6px, rgba(0,0,0,0) 6px 14px); }}
#a1-chq .bk {{ font:700 26px Oswald, sans-serif; color:#244a1e; letter-spacing:.06em; }} #a1-chq .no {{ position:absolute; right:30px; top:24px; font:700 20px 'JetBrains Mono', monospace; color:#444; }}
#a1-chq .pay {{ margin-top:22px; font:600 24px Inter, sans-serif; color:#222; }} #a1-chq u {{ font:700 26px A1Hand, cursive; color:#1c2f8a; }}
#a1-amt {{ margin-top:16px; padding:6px 14px; border:3px solid #333; background:#fff; font:700 44px 'JetBrains Mono', monospace; color:#111; white-space:nowrap; letter-spacing:-.02em; }}
#a1-chq .memo {{ margin-top:14px; font:600 22px Inter, sans-serif; color:#222; }}
.a1sig {{ position:absolute; right:24px; bottom:14px; width:330px; }}
.a1smk {{ position:absolute; width:var(--d); height:var(--d); margin:calc(var(--d) / -2) 0 0 calc(var(--d) / -2); border-radius:50%;
  background:radial-gradient(circle, rgba(90,255,130,.42) 0%, rgba(40,190,90,.22) 38%, rgba(20,120,60,0) 70%); filter:blur(16px); mix-blend-mode:screen; }}
.a1fl {{ position:absolute; width:340px; height:340px; margin:-170px 0 0 -170px; border-radius:50%; background:radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,255,255,.35) 18%, rgba(255,255,255,0) 60%); mix-blend-mode:screen; }}
.a1post {{ position:absolute; width:290px; height:440px; padding:40px 20px; background:#5a0d0d; border:6px solid #f1ece0; box-shadow:0 26px 40px rgba(0,0,0,.65); text-align:center;
  font:700 56px/0.98 Oswald, sans-serif; color:#f1ece0; }}
.a1post small {{ display:block; font:700 30px Oswald, sans-serif; letter-spacing:.25em; color:#ffb7a8; margin-bottom:24px; }}
#a1-doomF, #a1-doomB {{ position:absolute; left:590px; top:150px; height:880px; filter:drop-shadow(0 0 40px rgba(60,255,120,.45)) drop-shadow(0 30px 30px rgba(0,0,0,.7)); transform-origin:50% 100%; }}
#a1-rdjU {{ left:888px; top:95px; width:145px; transform-origin:50% 92%; filter:drop-shadow(0 8px 10px rgba(0,0,0,.6)); }}
#a1-mfly {{ position:absolute; left:919px; top:162px; width:89px; filter:drop-shadow(0 10px 12px rgba(0,0,0,.6)); }}
#a1-con {{ position:absolute; left:520px; top:690px; width:880px; height:250px; background:var(--paper); padding:22px 34px; box-shadow:0 26px 40px rgba(0,0,0,.65); transform:rotate(-2deg); }}
#a1-con h4 {{ font:700 40px Oswald, sans-serif; color:var(--ink); margin-bottom:12px; }} #a1-con i {{ display:block; height:12px; background:#cfc8b8; margin:10px 0; width:90%; }}
#a1-con .sl {{ position:absolute; left:34px; bottom:30px; font:700 26px 'JetBrains Mono', monospace; color:#444; }} #a1-con .a1sig {{ right:40px; bottom:10px; width:420px; }}
#a1-var {{ left:160px; top:300px; width:620px; clip-path:{torn(seed=7)}; transform:perspective(1400px) rotateX(7deg) rotateY(6deg) rotate(-2deg); }}
#a1-var .mast b {{ font-size:54px; letter-spacing:.04em; }}
#a1-bp {{ position:absolute; left:820px; top:200px; width:920px; height:740px; background:#1c4c97; border:6px solid #e8f0ff; box-shadow:0 30px 60px rgba(0,0,0,.7);
  background-image:repeating-linear-gradient(0deg, rgba(255,255,255,.12) 0 2px, rgba(0,0,0,0) 2px 40px), repeating-linear-gradient(90deg, rgba(255,255,255,.12) 0 2px, rgba(0,0,0,0) 2px 40px);
  padding:20px 30px; transform:rotate(1deg); }}
#a1-bp .hd {{ font:700 28px 'JetBrains Mono', monospace; color:#fff; letter-spacing:.04em; border-bottom:3px solid #e8f0ff; padding-bottom:12px; margin-bottom:12px; }}
#a1-bp .ghost {{ position:absolute; left:30px; right:30px; top:82px; }} #a1-bp .ghost p {{ height:150px; border-bottom:2px dashed rgba(232,240,255,.3); font:700 30px/150px 'JetBrains Mono', monospace; color:rgba(232,240,255,.35); padding-left:240px; }}
#hudlab {{ max-width:none; }}
#a1-bp .ft {{ position:absolute; left:30px; bottom:16px; font:700 18px 'JetBrains Mono', monospace; color:#b9d0ff; }}
.a1row {{ position:relative; height:150px; background:#1d4e99; display:flex; align-items:center; gap:30px; border-bottom:2px dashed rgba(232,240,255,.5); }}
.a1row .ic {{ width:200px; height:126px; border:3px solid #e8f0ff; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.06); flex:none; }}
.a1row .ic svg {{ width:180px; height:108px; }} .a1row .ic.ph img {{ max-width:186px; max-height:112px; filter:drop-shadow(0 6px 8px rgba(0,0,0,.5)); }}
.a1row .tx b {{ display:block; font:700 42px/1 Oswald, sans-serif; color:#fff; }} .a1row .tx small {{ display:block; margin-top:8px; font:700 22px 'JetBrains Mono', monospace; color:#ffe14d; letter-spacing:.08em; }}
.a1row .unl {{ position:absolute; right:0; bottom:14px; padding:4px 12px; border:4px solid #39ff88; color:#39ff88; font:700 22px 'JetBrains Mono', monospace; transform:rotate(6deg); }}
#a1-rv1 {{ left:560px; top:300px; width:560px; }} #a1-rv2 {{ left:1110px; top:340px; width:500px; }} #a1-rv3 {{ left:1500px; top:390px; width:400px; }}
#a1-fence {{ position:absolute; left:420px; top:470px; width:1560px; height:320px; border-top:12px solid #9aa1a8;
  background:repeating-linear-gradient(90deg, #8a9098 0 14px, rgba(0,0,0,0) 14px 300px), repeating-linear-gradient(45deg, rgba(205,210,216,.55) 0 3px, rgba(0,0,0,0) 3px 26px), repeating-linear-gradient(-45deg, rgba(205,210,216,.55) 0 3px, rgba(0,0,0,0) 3px 26px); }}
#a1-gate {{ position:absolute; left:820px; top:560px; width:560px; padding:14px 0 10px; background:#f4f1ea; border:6px solid var(--red); text-align:center; font:700 40px/1 Oswald, sans-serif; color:var(--red);
  box-shadow:0 14px 24px rgba(0,0,0,.6); }} #a1-gate small {{ display:block; font:700 22px 'JetBrains Mono', monospace; color:#333; margin-top:8px; }}
#a1-zip {{ position:absolute; left:1300px; top:190px; width:340px; padding:14px 0; background:#0f6b3a; border:6px solid #fff; border-radius:14px; text-align:center; font:700 70px/1 Oswald, sans-serif; color:#fff;
  box-shadow:0 18px 30px rgba(0,0,0,.6); transform:rotate(3deg); }} #a1-zip small {{ display:block; font:700 26px 'JetBrains Mono', monospace; letter-spacing:.2em; margin-bottom:6px; }}
#a1-thor {{ left:20px; top:400px; width:380px; }} #a1-ant {{ left:330px; top:430px; width:370px; }}
#a1-rope {{ position:absolute; left:-10px; top:690px; width:760px; }} #a1-rope svg {{ width:100%; display:block; filter:drop-shadow(0 16px 16px rgba(0,0,0,.6)); }}
#a1-rdjC {{ left:1400px; top:330px; width:380px; }}
#a1-cl {{ position:absolute; left:440px; top:790px; width:1040px; padding:22px 30px; background:var(--paper); box-shadow:0 20px 40px rgba(0,0,0,.6); transform:rotate(-1deg);
  font:700 40px 'Courier New', monospace; color:#111; white-space:nowrap; }} #a1-cl .ch {{ opacity:0; }}
.a1chair {{ position:absolute; width:420px; }} .a1chair .ch {{ position:relative; width:100%; display:block; filter:drop-shadow(0 20px 18px rgba(0,0,0,.45)); }}
.a1chair .stk {{ left:60px; top:-110px; width:330px; z-index:3; }} .a1chair .ch {{ z-index:2; }}
#a1-ch1 {{ left:460px; top:560px; }} #a1-ch2 {{ left:1010px; top:575px; }}
#a1-ooo {{ position:absolute; left:870px; top:600px; width:170px; padding:10px 0; background:#d9b77a; border:5px solid #6b4a22; text-align:center; font:700 32px/1 Oswald, sans-serif; color:#3a2610;
  transform:rotate(-5deg); box-shadow:0 14px 20px rgba(0,0,0,.45); }} #a1-ooo::after {{ content:''; position:absolute; left:75px; top:100%; width:20px; height:140px; background:#6b4a22; }}
#a1-rig {{ position:absolute; left:380px; top:-90px; width:900px; height:600px; }}
#a1-heli {{ position:absolute; left:0; top:0; width:900px; filter:drop-shadow(0 30px 30px rgba(0,0,0,.5)); }}
.a1rot {{ }} #a1-rig .rot {{ position:absolute; top:14px; width:560px; height:34px; margin-left:-280px; border-radius:50%; background:radial-gradient(ellipse, rgba(40,44,50,.55), rgba(40,44,50,0) 70%); }}
#a1-rot1 {{ left:120px; }} #a1-rot2 {{ left:760px; }}
#a1-rig .cab {{ position:absolute; width:5px; background:#222; transform-origin:50% 0; }}
#a1-cb1 {{ left:300px; top:470px; height:190px; }} #a1-cb2 {{ left:840px; top:470px; height:205px; }} #a1-cb3 {{ display:none; left:-100px; top:330px; width:160px !important; height:5px; transform:rotate(-14deg); }}
#a1-ban {{ position:absolute; left:-180px; top:300px; width:330px; padding:14px 10px; white-space:nowrap; background:#f4f1ea; border:6px solid var(--red); text-align:center; font:700 31px/1.05 Oswald, sans-serif; color:#111;
  box-shadow:0 16px 26px rgba(0,0,0,.55); transform-origin:50% 0; }} #a1-ban b {{ display:block; color:var(--red); font-size:60px; margin-top:6px; }}
#a1-rA {{ left:220px; top:600px; width:360px; }} #a1-rJ {{ left:1340px; top:600px; width:360px; }}
#a1-hook {{ position:absolute; left:810px; top:0; width:300px; height:680px; }} #a1-hook .a1hooksvg {{ width:300px; height:470px; display:block; }}
#a1-hook .pg {{ position:absolute; left:20px; top:440px; width:260px; height:220px; background:#F6F2E8; padding:40px 10px; text-align:center; font:700 54px/1 Oswald, sans-serif; color:var(--ink);
  box-shadow:0 18px 30px rgba(0,0,0,.6); transform:rotate(4deg); }} #a1-hook .pg small {{ display:block; margin:18px auto 0; width:200px; border:5px solid var(--red); color:var(--red); font-size:30px; padding:4px; transform:rotate(-6deg); }}
#a1-strip {{ position:absolute; left:240px; top:290px; width:1440px; height:480px; background:#0b0b0d; box-shadow:0 30px 60px rgba(0,0,0,.7);
  border-top:34px solid #0b0b0d; border-bottom:34px solid #0b0b0d; }}
#a1-strip::before, #a1-strip::after {{ content:''; position:absolute; left:0; right:0; height:18px; background:repeating-linear-gradient(90deg, rgba(0,0,0,0) 0 22px, #d8d4c8 22px 44px, rgba(0,0,0,0) 44px 66px); }}
#a1-strip::before {{ top:-26px; }} #a1-strip::after {{ bottom:-26px; }}
#a1-strip .fr {{ position:absolute; top:20px; width:600px; height:372px; background:#e9e2d2; text-align:center; padding-top:70px; font:700 110px/1 Oswald, sans-serif; color:var(--ink); }}
#a1-strip .fr small {{ display:block; font:700 32px 'JetBrains Mono', monospace; letter-spacing:.14em; color:#555; margin-bottom:40px; }}
#a1-frA {{ left:40px; background:#111 !important; color:#f1ece0 !important; }} #a1-frB {{ right:40px; font-size:160px !important; padding-top:40px !important; }}
#a1-frB small {{ margin-bottom:6px !important; }} #a1-frB .cls {{ position:absolute; left:70px; top:268px; width:460px; padding:6px 0; background:var(--red); color:#fff; font:700 54px Oswald, sans-serif; transform:rotate(-8deg); }}
#a1-arr {{ position:absolute; left:660px; top:150px; width:120px; height:80px; }}
#a1-led {{ position:absolute; left:360px; top:180px; width:1200px; height:690px; background:var(--paper); padding:34px 60px; box-shadow:0 30px 60px rgba(0,0,0,.7); transform:rotate(-1.5deg);
  background-image:repeating-linear-gradient(180deg, rgba(0,0,0,0) 0 58px, rgba(60,110,200,.25) 58px 60px); }}
#a1-led h3 {{ font:700 60px Oswald, sans-serif; color:var(--red); margin-bottom:16px; }}
#a1-led .ln {{ position:relative; height:170px; display:flex; align-items:center; gap:22px; }}
#a1-led .ln span {{ font:700 66px Oswald, sans-serif; color:var(--ink); width:640px; flex:none; }}
#a1-led .ln img {{ width:170px; filter:drop-shadow(0 8px 10px rgba(0,0,0,.4)); }}
#a1-led .ln b {{ width:110px; height:110px; }} .a1tick {{ width:110px; height:110px; }}
#a1-zero {{ font:700 220px/1 Oswald, sans-serif; color:var(--red); font-style:normal; margin-left:40px; }}
#a1-blank {{ position:absolute; left:1440px; top:-500px; width:300px; height:390px; background:#F6F2E8; box-shadow:0 20px 30px rgba(0,0,0,.6); padding:30px; text-align:center;
  font:700 26px 'JetBrains Mono', monospace; color:#555; }}
'''

JS = '''
// ---- 1. Hall H 2022: the Kang screen, ants carry the logo into a bin ----
shot('#a1-hall', '#a1-p-hall', t.t0, t.l7 - .02);
hidden('#a1-y22', '#a1-lock', '#a1-swc', '#a1-ruler', '#a1-feigeH', '#a1-fname', '#a1-dec', '.a1car', '.a1sc');
tl.fromTo('#a1-screen', { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .3, ease: 'back.out(1.4)', immediateRender: false }, t.t0);
tl.fromTo('#a1-carry', { scale: 1.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .25, ease: 'power3.out', immediateRender: false }, t.t0 + .15);
pop('#a1-y22', t.t0 + .35, { x: -200 }); off('#a1-y22', t.locked - .12);
tl.fromTo('#a1-lock', { autoAlpha: 0, scale: 2.2 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.locked - .1); shake(t.locked + .05, 12); off('#a1-lock', t.but - .02);
slideIn('#a1-swc', t.secret - .12, 700); on('#a1-swc', t.secret - .12);
tl.fromTo('#a1-dec', { autoAlpha: 0, y: -300, rotation: -12 }, { autoAlpha: 1, y: 0, rotation: -2, duration: .16, ease: 'power4.in', immediateRender: false }, t.december - .1);
shake(t.december + .08, 18); flash(t.but, .25); off('#a1-dec', t.marvel - .02); off('#a1-swc', t.marvel2 - .05);
cap('#a1-c1', t.massive - .05, t.marvel2 - .05);
// scouts climb the screen, then the carriers swarm under the logo
for (let i = 0; i < 18; i++) tl.fromTo('#a1-sc' + i, { autoAlpha: 1, y: 520 + i * 9 }, { y: 0, duration: 1.3 + (i % 5) * .15, ease: 'none', immediateRender: false }, t.marvel - .2 + i * .07);
tl.to('.a1sc', { autoAlpha: 0, duration: .2 }, t.kang2 + .3);
hidden('#a1-nf'); tl.to('#a1-nf', { autoAlpha: 1, duration: .25 }, t.kang2 + .7);  // only once the Kang card has been carried off
for (let i = 0; i < 16; i++) tl.fromTo('#a1-ca' + i, { autoAlpha: 1, y: 380 + (i % 4) * 30, x: (i % 2 ? 1 : -1) * 120 }, { y: 0, x: 0, duration: .5, ease: 'power2.out', immediateRender: false }, t.kang2 - .9 + i * .02);
for (let k = 0; t.marvel - .2 + k * 2 * F < t.l7; k++) tl.set('.a1leg', { scaleY: k % 2 ? -1 : 1 }, t.marvel - .2 + k * 2 * F);
slideIn('#a1-feigeH', t.marvel2 - .02, -620); on('#a1-feigeH', t.marvel2 - .02); bob('#a1-feigeH', t.marvel2 + .3, t.kang2 - .1, 3, .45);
pop('#a1-fname', t.kevin - .05, { y: 60 }); off('#a1-fname', t.kang2);
turn('#a1-feigeH', t.kang2 + .1, 1); turn('#a1-feigeH', t.thanos, 1, 12);
tl.to('#a1-carry', { y: -36, rotation: -5, duration: .22, ease: 'power2.out' }, t.kang2);
tl.to('#a1-carry', { x: 590, y: 250, scale: .38, rotation: 8, duration: t.thanos + .12 - (t.kang2 + .3), ease: 'power1.inOut' }, t.kang2 + .3);
tl.to('#a1-lid', { rotation: -80, duration: .2, ease: 'power2.out' }, t.big);
tl.to('#a1-carry', { y: 400, autoAlpha: 0, duration: .2, ease: 'power2.in' }, t.thanos + .15);
tl.to('#a1-lid', { rotation: 0, duration: .07, ease: 'power3.in' }, t.thanos + .38); jitter('#a1-bin', t.thanos + .45, 8, 10, 6);
pop('#a1-ruler', t.big - .1, { y: -200 });
frames([[t.t0, 1.0, 1.05], [t.locked, 1.12, 1.16, '50% 55%', -1], [t.then, 1.15, 1.2, '60% 46%'], [t.but, 1.0, 1.04, '50% 40%', 1.5],
  [t.marvel, 1.25, 1.32, '50% 36%'], [t.marvel2, 1.05, 1.1, '25% 62%'], [t.reportedly, 1.3, 1.36, '16% 52%', -1.5], [t.kang2, 1.0, 1.06],
  [t.big, 1.2, 1.26, '52% 48%', 1.5], [t.thanos, 1.06, 1.0, '80% 70%']], t.l7 - .02);
// ---- 2. the boardroom skit: Feige (cap 1.25) vs the trembling accountant, cutting on every line ----
const SK = [['F', t.l7 - .02, t.of], ['A', t.of, t.lost], ['F', t.lost, t.l8 - .02], ['A', t.l8 - .02, t.who], ['F', t.who, t.replace], ['A', t.replace, t.l9 - .02],
  ['F', t.l9 - .02, t.guy - .02], ['T', t.guy - .02, t.is_], ['A', t.is_, t.evil - .1], ['T', t.evil - .1, t.wizard], ['F', t.wizard, t.a], ['T', t.a, t.l10 - .02],
  ['A', t.l10 - .02, t.l11 - .02], ['F', t.l11 - .02, t.two - .02], ['T', t.two - .02, t.l12 - .02]];
SK.forEach(([k, a, b]) => { shot('#a1-sk' + k, '#a1-p-board' + k, a, b); if (k === 'A') jitter('#a1-accA', a, Math.round((b - a) / F), 5, 3); });
hidden('#a1-amtag', '#a1-wb3', '#a1-circ', '.a1wa', '#a1-rays', '#a1-hood', '#a1-mask', '#a1-chq', '#a1-c2');
tl.set('#a1-wb3', { autoAlpha: 1, clipPath: 'inset(0% 100% 0% 0%)' }, 0); tl.set('.a1strike', { scaleX: 0, rotation: -3 }, 0);
tl.to('#a1-st1', { scaleX: 1, rotation: -3, duration: .25, ease: 'none' }, t.firing);
tl.to('#a1-st2', { scaleX: 1, rotation: -3, duration: .25, ease: 'none' }, t.ants);
tl.fromTo('.a1wa', { autoAlpha: 1, x: -300 }, { x: 420, duration: 1.4, ease: 'none', immediateRender: false }, t.paul - .1); pop('#a1-amtag', t.paul + .25, { y: 40 });
off('#a1-wb, #a1-mug', t.nobody - .03); on('#a1-wb, #a1-mug', t.of);
tl.to('#a1-wb3', { clipPath: 'inset(0% 0% 0% 0%)', duration: .55, ease: 'none' }, t.l9 + .02);
bob('#a1-feigeF', t.l7 + .1, t.of, 3, .42); bob('#a1-feigeF', t.lost, t.l8 - .1, 3, .42); bob('#a1-feigeF', t.l9, t.guy - .05, 3.5, .3);
turn('#a1-feigeF', t.who, 1, 5); tl.to('#a1-feigeF', { rotation: 0, x: 0, duration: .2 }, t.replace - .1);
bob('#a1-feigeF', t.wizard + .05, t.a - .05, 3, .35); bob('#a1-feigeF', t.l11, t.two - .05, 4, .3);
tl.to('#a1-mug', { y: -150, x: 40, rotation: -18, duration: .3, ease: 'power2.out' }, t.who + .2); tl.to('#a1-mug', { y: 0, x: 0, rotation: 0, duration: .25 }, t.replace - .4);
// the accountant: mouth flaps on his lines, sweat drips, the calendar and calculator gags
const flap = (a, b) => { for (let x = a; x < b - .1; x += .26) { tl.set('#a1-mo', { opacity: 1 }, x); tl.set('#a1-mc', { opacity: 0 }, x); tl.set('#a1-mo', { opacity: 0 }, x + .13); tl.set('#a1-mc', { opacity: 1 }, x + .13); } };
flap(t.l8, t.le8); flap(t.l10, t.le10);
tl.fromTo('#a1-skA .a1drop', { y: 0, opacity: 1 }, { y: 70, opacity: 0, duration: .7, ease: 'power1.in', repeat: 26, stagger: .18, immediateRender: false }, t.of);
tl.fromTo('#a1-circ', { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: .2, ease: 'back.out(2)', immediateRender: false }, t.corner - .1);
tl.set('#a1-calcd', { textContent: 'ERROR' }, t.replace); tl.set('#a1-calcd', { textContent: '1 SMALL COUNTRY' }, t.small);
cap('#a1-c2', t.twelve - .05, t.l9 - .02);
tl.to('#a1-acc2', { rotation: 4, duration: .2 }, t.guy); jitter('#a1-acc2', t.guy, 30, 4, 2);
// the framed photo slides over, glows, gets the hood and the mask; then the cheque
tl.fromTo('#a1-tonyF', { x: -620, rotation: -6 }, { x: 0, rotation: 0, duration: .8, ease: 'power2.out', immediateRender: false }, t.guy);
tl.fromTo('#a1-rays', { autoAlpha: 0, scale: .6 }, { autoAlpha: 1, scale: 1, duration: .4, immediateRender: false }, t.died - .05);
tl.fromTo('#a1-rays', { rotation: 0 }, { rotation: 40, duration: t.is_ - t.died + 1, ease: 'none', immediateRender: false }, t.died - .05); off('#a1-rays', t.evil - .1);
tl.fromTo('#a1-hood', { autoAlpha: 0, y: -260, scale: 1.3 }, { autoAlpha: 1, y: 0, scale: 1, duration: .12, ease: 'power4.in', immediateRender: false }, t.evil - .06); shake(t.evil + .06, 14);
tl.fromTo('#a1-mask', { autoAlpha: 0, scale: 2.2, rotation: -20 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: .14, ease: 'power4.in', immediateRender: false }, t.titanium - .04); shake(t.titanium + .1, 10);
tl.to('#a1-tonyF', { x: -420, y: -120, scale: .75, duration: .25, ease: 'power2.out' }, t.two - .02);
tl.fromTo('#a1-chq', { autoAlpha: 1, x: -900, rotation: -12 }, { x: 0, rotation: -3, duration: .3, ease: 'power3.out', immediateRender: false }, t.two - .02);
tl.to('#a1-sig1', { strokeDashoffset: 0, duration: .4, ease: 'none' }, t.two + .3);
tl.to('#a1-acc2', { rotation: 82, y: 120, duration: .35, ease: 'power2.in' }, t.countries + .25);
frames([[t.l7 - .02, 1.0, 1.05, '40% 50%'], [t.time, 1.2, 1.26, '66% 25%', -1.5], [t.nobody - .03, 1.85, 1.9, '46% 63%'], [t.of, 1.05, 1.1, '50% 50%'],
  [t.lost, 1.12, 1.18, '35% 50%', 1], [t.paul, 1.3, 1.35, '62% 32%', 1.5], [t.l8 - .02, 1.0, 1.05, '50% 50%'], [t.principal, 1.3, 1.35, '38% 31%', -1],
  [t.who, 1.15, 1.2, '36% 45%'], [t.replace, 1.3, 1.38, '60% 44%', 2], [t.l9 - .02, 1.15, 1.2, '62% 45%'], [t.guy - .02, 1.0, 1.04],
  [t.universe - .2, 1.35, 1.4, '50% 46%'], [t.is_, 1.05, 1.12, '55% 48%', -1], [t.evil - .1, 1.25, 1.3, '50% 44%', -1.5], [t.wizard, 1.22, 1.28, '30% 38%', 1],
  [t.a, 1.32, 1.38, '50% 42%'], [t.l10 - .02, 1.05, 1.1, '55% 48%'], [t.small - .1, 1.45, 1.5, '41% 35%', -1], [t.l11 - .02, 1.12, 1.18, '36% 50%'],
  [t.two - .02, 1.0, 1.04], [t.countries, 1.22, 1.25, '50% 70%', -1.5]], t.l12 - .02);
// ---- 3. Comic-Con 2024: green smoke, Doom unmasks into Downey ----
shot('#a1-doom', '#a1-p-doom', t.l12 - .02, t.l13 - .02);
hidden('#a1-y24', '#a1-pdd', '#a1-psw', '#a1-rdjU', '#a1-mfly', '#a1-doomB', '#a1-rname', '#a1-con', '.a1fl');
flash(t.l12, .7); shake(t.l12 + .05, 20);
for (let i = 0; i < 8; i++) tl.fromTo('#a1-sm' + i, { scale: .4, x: 0, y: 80 }, { scale: 1.5, x: (i % 2 ? 1 : -1) * 120, y: -120, duration: t.l13 - t.l12, ease: 'power1.out', immediateRender: false }, t.l12 - .02 + i * .05);
tl.fromTo('#a1-doomF', { y: 260, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, ease: 'power3.out', immediateRender: false }, t.l12);
pop('#a1-y24', t.comic + .05, { x: -200 }); off('#a1-y24', t.robert - .05);
pop('#a1-rdjU', t.unmasks + .02, { y: -70, rotation: 6 }); bob('#a1-rdjU', t.unmasks + .3, t.l13 - .2, 3, .42);
off('#a1-doomF', t.unmasks - .02); on('#a1-doomB', t.unmasks - .02);   // the body without its mask: no metal behind his chin
tl.fromTo('#a1-doomB', { rotation: -4 }, { rotation: 0, duration: .35, ease: 'back.out(3)', immediateRender: false }, t.unmasks - .02);
tl.fromTo('#a1-mfly', { autoAlpha: 1, x: 0, y: 0, rotation: 0, scale: 1 }, { x: 420, y: -60, rotation: 460, scale: .7, duration: .55, ease: 'power2.out', immediateRender: false }, t.unmasks - .02);
tl.to('#a1-mfly', { y: 520, rotation: 700, duration: .5, ease: 'power2.in' }, t.unmasks + .53); off('#a1-mfly', t.unmasks + 1.0);
for (let i = 0; i < 16; i++) { const a = t.unmasks - .02 + i * .11 + (i % 3) * .03; tl.set('#a1-fl' + (i % 8), { autoAlpha: 1 }, a); tl.set('#a1-fl' + (i % 8), { autoAlpha: 0 }, a + 2 * F); }
flash(t.unmasks + .02, .6); shake(t.unmasks + .05, 16);
pop('#a1-rname', t.unmasks + .3, { y: 60 }); off('#a1-rname', t.therefore);
impact('#a1-cI1', t.new, t.therefore - .03); shake(t.new + .05, 14);
cap('#a1-c4', t.therefore, t.doomsday - .05);
[['#a1-pdd', t.doomsday], ['#a1-psw', t.secret12]].forEach(([id, a]) => tl.fromTo(id, { autoAlpha: 0, y: -150, scale: 1.15 }, { autoAlpha: 1, y: 0, scale: 1, duration: 7 * F, ease: 'back.out(2)', immediateRender: false }, a + .02));
tl.fromTo('#a1-con', { autoAlpha: 1, y: 500, rotation: 6 }, { y: 0, rotation: -2, duration: .3, ease: 'power3.out', immediateRender: false }, t.signed - .25);
tl.to('#a1-sig2', { strokeDashoffset: 0, duration: .7, ease: 'none' }, t.signed + .1);
cap('#a1-c5', t.two12 - .05, t.l13 - .03); tl.to('#a1-pdd, #a1-psw', { autoAlpha: 0, scale: .8, duration: .15 }, t.hollywood - .1); tl.to('#a1-con', { y: 520, rotation: 8, duration: .25, ease: 'power2.in' }, t.two12 - .2);
frames([[t.l12 - .02, 1.0, 1.06], [t.robert, 1.2, 1.26, '50% 36%', 1.5], [t.unmasks, 1.0, 1.05, '50% 45%'], [t.new, 1.05, 1.12, '50% 45%'],
  [t.therefore, 1.15, 1.2, '50% 38%', -1], [t.doomsday, 1.0, 1.04], [t.signed - .1, 1.06, 1.1, '50% 65%'], [t.two12, 1.08, 1.12, '50% 50%', 1.5],
  [t.hollywood, 1.25, 1.3, '50% 36%']], t.l13 - .02);
// ---- 4. the Variety card and the GTA heist loadout ----
shot('#a1-load', '#a1-p-lot', t.l13 - .02, t.encampment - .02);
hidden('#a1-it1', '#a1-it2', '#a1-it3', '#a1-it4', '#a1-bp');
tl.fromTo('#a1-var', { autoAlpha: 0, y: 700, rotation: 14 }, { autoAlpha: 1, y: 0, rotation: -2, duration: .26, ease: 'power3.out', immediateRender: false }, t.variety - .12);
tl.fromTo('#a1-bp', { autoAlpha: 0, scaleY: .02, scaleX: .3 }, { autoAlpha: 1, scaleY: 1, scaleX: 1, duration: .3, ease: 'back.out(1.3)', immediateRender: false }, t.downeys - .05);
highlight('#a1-hlv', t.significantly - .05, 1.2);
tl.to('#a1-var', { autoAlpha: 0, scale: .85, duration: .15 }, t.eighty - .22); pop('#a1-it1', t.significantly - .05, { x: 300 }); pop('#a1-it2', t.jet - .1, { x: 300 }); pop('#a1-it3', t.dedicated - .05, { x: 300 }); pop('#a1-it4', t.own - .05, { x: 300 });
frames([[t.l13 - .02, 1.0, 1.05], [t.downeys - .05, 1.0, 1.04], [t.eighty - .05, 1.14, 1.18, '70% 43.5%'], [t.it, 1.0, 1.04, '66% 50%'],
  [t.jet - .05, 1.12, 1.15, '68% 48%', -1], [t.dedicated - .05, 1.12, 1.15, '72% 49%', 1], [t.and_, 1.05, 1.12, '66% 56%']], t.encampment - .02);
// ---- 5. the trailer encampment; freeze frame; the dealbreaker clause ----
shot('#a1-camp', '#a1-p-camp', t.encampment - .02, t.russo - .06);
hidden('#a1-zip', '#a1-tname', '#a1-rdjC', '#a1-deal', '#a1-c6', '#a1-c7', '#a1-cl'); off('#a1-zip', t.but14 - .02);
[['#a1-rv1', -900], ['#a1-rv2', 900], ['#a1-rv3', 1000]].forEach(([s, dx], i) => slideIn(s, t.encampment - .02 + i * .08, dx, 0, .3));
slideIn('#a1-thor', t.encampment + .25, -500); slideIn('#a1-ant', t.encampment + .35, -500); slideIn('#a1-rope', t.encampment + .5, 0, 400, .2);
bob('#a1-thor', t.encampment + .6, t.man - .1, 3, .5); bob('#a1-ant', t.encampment + .7, t.man - .1, 4, .36);
turn('#a1-ant', t.man, 1); turn('#a1-thor', t.man + .1, 1);
pop('#a1-tname', t.encampment + .4, { y: -60 }); off('#a1-tname', t.not_ - .05);
cap('#a1-c6', t.not_ - .03, t.an - .03); cap('#a1-c7', t.an - .03, t.man - .05);
pop('#a1-zip', t.zip - .08, { y: -200 });
const GREY = '#a1-p-camp, #a1-rv1, #a1-rv2, #a1-rv3, #a1-fence, #a1-gate, #a1-thor, #a1-ant, #a1-rope';
tl.set(GREY, { filter: 'grayscale(1) contrast(1.2) brightness(.8)' }, t.but14 - .02); tl.set(GREY, { clearProps: 'filter' }, t.russo - .06);
tl.fromTo('#a1-deal', { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: .14, ease: 'power4.in', immediateRender: false }, t.refused - .1); shake(t.refused + .05, 22);
pop('#a1-rdjC', t.but14 + .2, { y: 300 }); [-1, 1, -1, 1, 0].forEach((d, i) => tl.to('#a1-rdjC', { rotation: d * 7, x: d * 16, duration: .1 }, t.refused + .2 + i * .12));
on('#a1-cl', t.unless - .1); typeOn('#a1-cl .ch', t.unless, .036);
frames([[t.encampment - .02, 1.0, 1.05], [t.not_, 1.25, 1.3, '45% 45%', -1], [t.an, 1.1, 1.0], [t.man, 1.25, 1.3, '18% 62%', 1.5],
  [t.gated, 1.3, 1.35, '76% 19%'], [t.but14 - .02, 1.0, 1.0], [t.refused - .05, 1.08, 1.12, '50% 40%'], [t.unless, 1.22, 1.27, '50% 64%', -1]], t.russo - .06);
// ---- 6. the beach: the Russos airlifted on their chairs ----
shot('#a1-beach', '#a1-p-beach', t.russo - .06, t.secretp - .3);
hidden('#a1-rig', '#a1-ban', '#a1-rsname'); tl.set('#a1-rig .cab', { scaleY: 0 }, 0); tl.set('#a1-cb3', { scaleX: 0, scaleY: 1 }, 0);
slideIn('#a1-ch1', t.russo - .06, -900, 0, .3); slideIn('#a1-ch2', t.russo + .05, 900, 0, .3); pop('#a1-rsname', t.russo + .3, { y: 60 }); off('#a1-rsname', t.wired);
bob('#a1-ch1 .stk', t.russo + .3, t.so, 3, .4); bob('#a1-ch2 .stk', t.russo + .4, t.so, 3, .5);
tl.fromTo('#a1-rig', { autoAlpha: 1, x: 1100, y: -500, rotation: 8 }, { x: 0, y: 0, rotation: 0, duration: .7, ease: 'power2.out', immediateRender: false }, t.so - .25);
for (let k = 0; t.so - .25 + k * 2 * F < t.secretp; k++) tl.set('#a1-rig .rot', { scaleX: k % 2 ? .55 : 1 }, t.so - .25 + k * 2 * F);
tl.to('#a1-cb1, #a1-cb2', { scaleY: 1, duration: .25, ease: 'power2.out' }, t.wired - .05);
tl.to('#a1-cb3', { scaleX: 1, duration: .15 }, t.eighty14 - .25);
tl.fromTo('#a1-ban', { autoAlpha: 1, scaleY: 0 }, { scaleY: 1, duration: .25, ease: 'back.out(1.6)', immediateRender: false }, t.eighty14 - .1);
tl.to('#a1-rig', { y: -120, duration: t.secretp - t.eighty14 - .5, ease: 'sine.inOut' }, t.eighty14 + .2);
tl.to('#a1-ch1, #a1-ch2', { y: -120, duration: t.secretp - t.eighty14 - .5, ease: 'sine.inOut' }, t.eighty14 + .2);
[0, 1, 2, 3, 4, 5].forEach(i => tl.to('#a1-ch1, #a1-ch2', { rotation: i % 2 ? -4 : 4, duration: .5, ease: 'sine.inOut' }, t.eighty14 + .2 + i * .5));
frames([[t.russo - .06, 1.0, 1.05], [t.came, 1.25, 1.3, '48% 70%', 1], [t.so - .25, 1.0, 1.04], [t.eighty14 - .1, 1.18, 1.23, '10% 40%', -1.5],
  [t.both, 1.04, 1.08, '30% 45%'], [t.todirect, 1.0, 1.03]], t.secretp - .3);
// ---- 7. the pitch that hooked them: the very next scene after Endgame ----
shot('#a1-pitch', '#a1-p-stage', t.secretp - .3, t.which - .05);
hidden('#a1-strip', '#a1-arr');
tl.fromTo('#a1-hook', { y: -700 }, { y: 0, duration: .35, ease: 'back.out(1.3)', immediateRender: false }, t.secretp - .2);
slideIn('#a1-rA', t.secretp - .3, 0, 500); slideIn('#a1-rJ', t.secretp - .2, 0, 500);
tl.to('#a1-rA', { x: 160, y: -90, rotation: 10, duration: .2, ease: 'back.out(2)' }, t.hooked); tl.to('#a1-rJ', { x: -160, y: -90, rotation: -10, duration: .2, ease: 'back.out(2)' }, t.hooked + .05);
tl.to('#a1-hook', { y: -900, duration: .25, ease: 'power2.in' }, t.started - .2); tl.to('#a1-rA, #a1-rJ', { y: 600, duration: .25, ease: 'power2.in' }, t.started - .2);
tl.fromTo('#a1-strip', { autoAlpha: 1, x: 1900 }, { x: 0, duration: .3, ease: 'power3.out', immediateRender: false }, t.started - .1);
pop('#a1-arr', t.next - .05, { x: -100 });
frames([[t.secretp - .3, 1.0, 1.05], [t.hooked, 1.25, 1.3, '50% 42%', 1.5], [t.started - .1, 1.0, 1.05], [t.next, 1.1, 1.14, '56% 50%', -1],
  [t.ending, 1.1, 1.14, '44% 50%']], t.which - .05);
// ---- 8. the tally: a villain, two directors... zero finished scripts ----
shot('#a1-tally', '#a1-p-stage_dk', t.which - .05, t.end);
hidden('#a1-ln1', '#a1-ln2', '#a1-ln3', '#a1-tk1', '#a1-tk2', '#a1-zero');
tl.fromTo('#a1-led', { y: 800, rotation: 6 }, { y: 0, rotation: -1.5, duration: .3, ease: 'power3.out', immediateRender: false }, t.which - .05);
pop('#a1-ln1', t.villain - .1, { x: -200 }); pop('#a1-tk1', t.villain + .3); pop('#a1-ln2', t.two14 - .1, { x: -200 }); pop('#a1-tk2', t.two14 + .35);
pop('#a1-ln3', t.and14 - .05, { x: -200 });
tl.fromTo('#a1-zero', { autoAlpha: 0, scale: 3 }, { autoAlpha: 1, scale: 1, duration: .12, ease: 'power4.in', immediateRender: false }, t.zero - .1);
impact('#a1-cI2', t.zero + .05, t.end); shake(t.zero + .02, 22); flash(t.zero, .3);
frames([[t.which - .05, 1.0, 1.05], [t.villain, 1.14, 1.18, '45% 28%'], [t.two14, 1.08, 1.12, '45% 37%', 1], [t.and14, 1.0, 1.03], [t.zero, 1.05, 1.14, '50% 36%']], t.end);
'''

def hud(t):
    return [dict(t=t['unmasks'], av=1, bpm=145, st='STATUS: SWEATING'),
            dict(t=t['variety'], label='$80M+ (REPORTED) TWO-FILM RDJ DEAL + TRAILER VILLAGE', labelFor=4.0),
            dict(t=t['wired'], av=2, bpm=175, st='STATUS: PANICKING', label='$80M ACROSS BOTH FILMS', labelFor=3.6)]

def cues(t):
    c = [('a1_choir', t['t0'], .25), ('whoosh', t['t0'] - .15, .45), ('a1_stamp', t['locked'] - .02, .7), ('slap', t['locked'], .45),
         ('page', t['secret'] - .12, .5), ('a1_thud', t['but'] - .14, .3), ('slap', t['december'] - .02, .6), ('impact', t['december'], .35),
         ('a1_ants', t['marvel'] - .2, .45), ('whoosh', t['marvel2'] - .1, .45), ('slap', t['kevin'], .3), ('a1_ants', t['kang2'] - .9, .5),
         ('whoosh2', t['kang2'] + .3, .35), ('metal', t['big'], .3), ('slap', t['big'] - .05, .4), ('a1_lid', t['thanos'] + .38, .8)]
    # the skit
    c += [('whoosh2', t['l7'] - .1, .3), ('marker', t['firing'], .5), ('a1_teeth', t['of'], .45), ('a1_ants', t['paul'] - .1, .3), ('marker', t['ants'], .5),
          ('a1_teeth', t['l8'], .4), ('marker', t['corner'] - .1, .45), ('page2', t['who'] + .2, .2), ('a1_teeth', t['replace'], .45),
          ('beep:1400:0.06', t['replace'] + .05, .25), ('beep:900:0.18', t['replace'] + .15, .25), ('marker', t['l9'] + .02, .55),
          ('a1_paper', t['guy'], .75), ('a1_choir2', t['died'] - .05, .7), ('a1_teeth', t['is_'], .45), ('slap', t['evil'] - .02, .8), ('impact', t['evil'], .3),
          ('metal', t['titanium'] + .08, .65), ('a1_teeth', t['l10'], .4)]
    c += [('beep:1500:0.05', t['small'] - .25 + j * .1, .22) for j in range(3)]
    c += [('a1_paper', t['two'] - .02, .8), ('marker', t['two'] + .3, .4), ('a1_cash', t['countries'], .6), ('slap', t['countries'] + .55, .5), ('impact', t['countries'] + .55, .25)]
    # Doom
    c += [('sub', t['l12'], .9), ('impact', t['l12'], .5), ('a1_hiss', t['l12'] - .05, .6), ('slap', t['comic'] + .05, .4), ('a1_hiss', t['robert'], .4),
          ('whoosh', t['unmasks'] - .12, .55), ('a1_roar', t['unmasks'], .85), ('a1_cash', t['unmasks'] + .08, .75), ('metal', t['unmasks'] + .05, .4)]
    for j in range(7): c += [('shutter', t['unmasks'] - .02 + j * .24, .38), ('flash', t['unmasks'] - .02 + j * .24, .28)]
    c += [('impact', t['new'], .55), ('sub', t['new'], .8), ('slap', t['doomsday'] - .05, .55), ('slap', t['secret12'] - .05, .55),
          ('page', t['signed'] - .25, .5), ('marker', t['signed'] + .1, .6)]
    # loadout + encampment
    c += [('page2', t['variety'] - .12, .55), ('whoosh', t['downeys'] - .1, .5), ('riffle', t['downeys'] - .05, .3), ('marker', t['significantly'], .35)]
    for k in ('significantly', 'jet', 'dedicated', 'own'):
        c += [('whoosh2', t[k] - .08, .4), ('beep:1320:0.08', t[k] + .05, .25)]
    c += [('a1_cash', t['eighty'], .5), ('whoosh', t['jet'] - .1, .35), ('a1_click', t['dedicated'] + .1, .4)]
    c += [('whoosh', t['encampment'] - .12, .5), ('slap', t['encampment'] + .3, .35), ('a1_click', t['encampment'] + .62, .8), ('slap', t['not_'], .3),
          ('a1_stamp', t['zip'] - .05, .5), ('a1_scratch', t['but14'] - .06, .8), ('a1_stamp', t['refused'] - .02, .8), ('impact', t['refused'], .5),
          ('sub', t['refused'], .7), ('typewriter', t['unless'], .45)]
    # beach, pitch, tally
    c += [('whoosh', t['russo'] - .15, .45), ('a1_heli', t['so'] - .5, .75), ('a1_heli', t['so'] + 3.5, .6), ('metal', t['wired'] + .15, .45),
          ('a1_cash', t['eighty14'], .85), ('whoosh2', t['eighty14'] - .1, .35), ('whoosh', t['secretp'] - .3, .45), ('page', t['secretp'] + .1, .4),
          ('whoosh2', t['hooked'], .4), ('whoosh', t['started'] - .15, .5), ('slap', t['next'], .4), ('marker', t['ending'], .35),
          ('page2', t['which'] - .05, .5), ('marker', t['villain'] + .3, .55), ('marker', t['two14'] + .35, .55), ('slap', t['and14'], .35),
          ('sub', t['zero'], 1.0), ('impact', t['zero'], .6), ('a1_stamp', t['zero'] - .02, .7), ]
    return c

def music(t, M):
    # 0:32 the 2022 plan: a big held chord, cut dead by the record scratch on "but"
    M.swell(t['t0'], t['but'] - .03, ('D3', 'A3', 'D4', 'F#4'), 'horn', .5); M.ev(t['t0'], 'timpani', 'D2', 1.6, .6, 0, .8)
    M.ev(t['t0'], 'violins', 'A4', t['but'] - t['t0'] - .03, .35, .2, .45)
    M.spy(t['december'], t['l7'] - .1, .52); M.hit(t['december'], .65); M.ev(t['thanos'] + .38, 'timpani', 'D2', .8, .5, 0, .6)
    # the skit: a pizzicato sneak, a heavenly sting on Tony, a villain stab on the hood
    BASS = ['D3', 'D3', 'A2', 'A2', 'A#2', 'A#2', 'A2', 'C#3']; TOP = ['A4', 'D5', 'F5', 'E5', 'D5', 'A4', 'C#5', 'E5']
    i, x = 0, t['l7'] - .02
    while x < t['l12'] - .1:
        if not (t['died'] - .1 < x < t['evil'] + .3):
            M.ev(x, 'cellos_pizz', BASS[i % 8], .3, .5, -.2, .8)
            if i % 2: M.ev(x + M.beat / 2, 'violins_pizz', TOP[(i // 2) % 8], .2, .36, .25, .55)
        i += 1; x += M.beat
    for a, b in (('l8', 'le8'), ('l10', 'le10')): M.ev(t[a], 'violins_trem', 'C#5', t[b] - t[a], .22, .3, .3)
    for k, p in enumerate(('D4', 'F#4', 'A4', 'D5', 'F#5', 'A5')): M.ev(t['died'] - .05 + k * .05, 'harp', p, 1.8, .55, .1, .6)
    M.swell(t['died'], t['is_'], ('D4', 'F#4', 'A4'), 'horn', .5); M.ev(t['died'], 'vibraphone_bowed', 'A4', 1.6, .5, 0, .5)
    M.ev(t['evil'], 'tuba', 'D2', 1.0, .65, 0, .8); M.ev(t['evil'], 'trombone', 'G#2', 1.0, .6, 0, .7); M.ev(t['titanium'], 'horn_stac', 'D3', .3, .6, 0, .6)
    M.stab(t['countries'], .6)
    # 0:57-1:25 the heist groove, with brass hits on the HUD jumps; the freeze frame drops it; the zero ends it
    M.groove(t['l12'] - .02, t['but14'] - .03); M.hit(t['l12'], .9); M.ev(t['l12'], 'drum_kit', 'crash_left', 2.0, .7, -.3, .7)
    M.stab(t['unmasks'], .9); M.ev(t['unmasks'], 'drum_kit', 'crash_right', 2.0, .8, .3, .7); M.hit(t['new'], .8)
    M.stab(t['variety'], .5); M.stab(t['encampment'], .55)
    M.hit(t['refused'], .9); M.groove(t['refused'], t['zero'] - .05)
    M.stab(t['wired'], .9); M.ev(t['wired'], 'drum_kit', 'crash_left', 2.0, .7, -.3, .65)
    M.hit(t['zero'], 1.0); M.ev(t['zero'], 'drum_kit', 'crash_right', 2.5, .9, .3, .8); M.ev(t['zero'], 'contrabass', 'D2', 1.4, .5, 0, .6)

def silences(t):
    return [(t['but'] - .03, .3, 'music'), (t['but14'] - .03, t['refused'] - t['but14'] - .02, 'music')]
