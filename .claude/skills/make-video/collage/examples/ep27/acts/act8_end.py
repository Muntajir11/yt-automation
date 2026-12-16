# End screen (the last line, then 20 s to END): the user's short funny credits, one bold card at a time up the centre,
# over a cut-out battle at the sides — Avengers vs Thanos and Doom with puppet physics (a hammer thrown and returning,
# a shield ricochet, Hulk shaking a snapping Thanos, Spider-Man's swing kick, a Doom blast), whip-pans between the
# mini-fights, dust and debris. The centre is darkened so the credits read. No video slots, no beeps, no HUD.
import numpy as np
ID = 'a8'
PLATE_SPECS = [('a8_nyc.jpg', 'a8_nyc_d.jpg', .34, 7)]

def times(W, L, LE, END):
    return dict(start=LE(45) + .6, end=END)

CREDITS = [(None, 'A CURIOSAURUS INVESTIGATION'), ('DIRECTED BY', 'MUNTAJIR'),
           ('DISNEY&rsquo;S ACCOUNTANT', 'PEAKED AT 260 BPM. FLATLINED. (RIP)'), ('KEVIN FEIGE&rsquo;S HAT', 'PLAYED BY A SOMBRERO'),
           ('HOWARD THE DUCK', 'ALL 17 FRAMES OF HIM'), ('SCRIPTS HARMED', '1 (WOODCHIPPER)'), ('CHAIRS LIVESTREAMED', '27'),
           (None, 'NO STUNTMEN WERE HARMED.<br>40 MANNEQUINS WERE.'), (None, 'NOW GO BUY THE $19 POPCORN.')]
CARDS = ''.join(f'<div class="a8cr" id="a8-cr{i}">' + (f'<small>{a}</small>' if a else '') + f'<b>{b}</b></div>' for i, (a, b) in enumerate(CREDITS))
r = np.random.default_rng(808)
DUST = ''.join(f'<i class="a8dust" style="left:{r.uniform(0, 1920):.0f}px;top:{r.uniform(0, 1080):.0f}px;--s:{r.uniform(3, 9):.1f}px;--o:{r.uniform(.25, .6):.2f}"></i>' for _ in range(70))
DEBRIS = ''.join(f'<i class="a8deb" id="a8-db{i}" style="--x:{260 if i % 2 else 1660}px;--w:{r.uniform(14, 40):.0f}px;--h:{r.uniform(10, 26):.0f}px"></i>' for i in range(16))
def pow_(i, word, x, y, c='#ffe14d'):
    pts = ' '.join(f'{100 + (96 if k % 2 == 0 else 58) * np.cos(k * np.pi / 8):.0f},{80 + (76 if k % 2 == 0 else 46) * np.sin(k * np.pi / 8):.0f}' for k in range(16))
    return (f'<svg class="a8pow" id="a8-pw{i}" viewBox="0 0 200 160" style="left:{x}px;top:{y}px"><polygon points="{pts}" fill="{c}" stroke="#111" stroke-width="6"/>'
            f'<text x="100" y="94" text-anchor="middle" font-family="Oswald" font-weight="700" font-size="40" fill="#111">{word}</text></svg>')
POWS = (pow_(0, 'BONK!', 1410, 260) + pow_(1, 'CLANG!', 1410, 220, '#9fe8ff') + pow_(2, 'SNAP?', 130, 190, '#d8b6ff')
        + pow_(3, 'THWIP!', 150, 200) + pow_(4, 'ZZAP!', 140, 330, '#7dff9a') + pow_(5, 'KA-BOOM!', 1410, 230, '#ff8a4a') + pow_(6, 'BOOM!', 150, 190, '#ff8a4a'))
WEB = '<svg id="a8-web" viewBox="0 0 400 600"><path d="M20 0 L300 560" stroke="#eef2f5" stroke-width="5"/></svg>'
BEAM = '<div id="a8-beam"></div>'
PLATES = '<img class="plate" id="a8-p-nyc" src="assets/plates/a8_nyc_d.jpg" alt="">'
SCENES = f'''
<div class="sc" id="a8-end"><div id="a8-dustA">{DUST}</div>
 <img class="stk a8f" id="a8-thor" src="assets/stickers/a8_thor.png" alt=""><img class="prop a8f" id="a8-ham" src="assets/props/a8_hammer.png" alt="">
 <img class="stk a8f" id="a8-thanos" src="assets/stickers/a8_thanos.png" alt="">
 <img class="stk a8f" id="a8-cap" src="assets/stickers/a8_cap.png" alt=""><img class="prop a8f" id="a8-shield" src="assets/props/a8_shield.png" alt="">
 <img class="a8f" id="a8-doom" src="assets/props/a7_doom.png" alt="">{BEAM}
 <img class="stk a8f" id="a8-hulk" src="assets/stickers/a8_hulk.png" alt="">
 <img class="stk a8f" id="a8-spidey" src="assets/stickers/a8_spidey.png" alt="">{WEB}
 {DEBRIS}{POWS}<div id="a8-boom"></div>
 <div id="a8-band"></div><div id="a8-win">{CARDS}</div>
</div>'''
CSS = '''
.a8dust { position:absolute; width:var(--s); height:var(--s); border-radius:50%; background:rgba(255,226,190,var(--o)); filter:blur(1px); }
.a8deb { position:absolute; left:var(--x); top:780px; width:var(--w); height:var(--h); background:#5a4a3c; clip-path:polygon(0 30%, 40% 0, 100% 20%, 80% 100%, 10% 90%); opacity:0; visibility:hidden; }
#a8-band { position:absolute; left:380px; top:-200px; width:1160px; height:1480px; background:linear-gradient(90deg, rgba(0,0,0,0), rgba(0,0,0,.55) 22%, rgba(0,0,0,.6) 50%, rgba(0,0,0,.55) 78%, rgba(0,0,0,0)); }
#a8-win { position:absolute; left:560px; top:0; width:800px; height:1080px; }
.a8cr { position:absolute; left:0; right:0; top:390px; text-align:center; opacity:0; visibility:hidden; }
.a8cr small { display:block; font:700 46px/1.1 Oswald, sans-serif; color:#ffe14d; letter-spacing:.06em; text-shadow:0 5px 0 #000; }
.a8cr b { display:block; margin-top:10px; font:700 84px/1.04 Oswald, sans-serif; color:#fff; text-shadow:0 7px 0 #000, 0 0 30px rgba(0,0,0,.9); }
#a8-cr0 b { color:#ffe14d; } #a8-cr8 b { color:#ff6a5f; } #a8-cr7 b { font-size:66px; white-space:nowrap; }
#a8-thor { left:30px; top:500px; width:440px; } #a8-ham { left:270px; top:640px; width:220px; }
#a8-thanos { left:1450px; top:480px; width:430px; }
#a8-cap { left:40px; top:500px; width:430px; } #a8-shield { left:220px; top:700px; width:270px; }
#a8-doom { position:absolute; left:1480px; top:240px; height:820px; filter:drop-shadow(0 20px 26px rgba(0,0,0,.7)); transform-origin:50% 100%; }
#a8-beam { position:absolute; left:420px; top:520px; width:1100px; height:44px; border-radius:22px; background:linear-gradient(90deg, rgba(90,255,140,0), rgba(120,255,160,.95) 30%, #eafff0 60%, rgba(120,255,160,.9));
  box-shadow:0 0 40px rgba(90,255,140,.9); transform-origin:100% 50%; opacity:0; visibility:hidden; }
#a8-hulk { left:10px; top:420px; width:480px; }
#a8-spidey { left:60px; top:420px; width:420px; } #a8-web { position:absolute; left:-80px; top:-120px; width:400px; height:600px; opacity:0; visibility:hidden; }
.a8pow { position:absolute; width:260px; height:208px; opacity:0; visibility:hidden; filter:drop-shadow(0 10px 14px rgba(0,0,0,.6)); }
#a8-boom { position:absolute; inset:0; background:radial-gradient(circle at 12% 70%, rgba(255,200,120,.75), rgba(255,120,40,.25) 18%, rgba(0,0,0,0) 32%), radial-gradient(circle at 88% 70%, rgba(255,200,120,.75), rgba(255,120,40,.25) 18%, rgba(0,0,0,0) 32%); mix-blend-mode:screen; opacity:0; visibility:hidden; }
'''
JS = '''
shot('#a8-end', '#a8-p-nyc', t.start, t.end); on('#fgL', t.start);
// the credit cards set the clock: T(k) is the hand-over between card k-1 and card k. Fighters stay outside x 520-1400;
// only the hammer, the shield and Doom's blast cross the middle, and only at a hand-over.
const s = t.start, cards = document.querySelectorAll('.a8cr'), gap = (t.end - s - 2.4) / (cards.length - .4), T = k => s + .5 + k * gap;
cards.forEach((c, i) => { const a = T(i);
  tl.fromTo(c, { autoAlpha: 0, y: 220, scale: 1.08 }, { autoAlpha: 1, y: 0, scale: 1, duration: .28, ease: 'back.out(1.6)', immediateRender: false }, a);
  if (i < cards.length - 1) tl.to(c, { autoAlpha: 0, y: -220, duration: .26, ease: 'power2.in' }, a + gap - .3); });
const X = k => T(k) - .15;                                   // the instant no card is up
hidden('.a8f', '.a8pow', '.a8deb'); flash(s, .5);
const F1 = s, F2 = T(2), F3 = T(4), F4 = T(6), F5 = T(8);
frames([[s, 1.0, 1.04], [T(1), 1.14, 1.18, '50% 50%', 1.5], [F2, 1.0, 1.04], [T(3), 1.14, 1.18, '50% 50%', -1.5], [F3, 1.0, 1.04], [T(5), 1.16, 1.2, '50% 50%', 1.5],
  [F4, 1.0, 1.04], [T(7), 1.14, 1.18, '50% 50%', -1.5], [F5, 1.0, 1.04], [F5 + 2.6, 1.12, 1.16, '50% 50%', 1]], t.end);
[F2, F3, F4, F5].forEach((x, k) => whip(x, k % 2 ? -1 : 1));
tl.fromTo('#a8-dustA', { x: 0, y: 0 }, { x: -80, y: -160, duration: t.end - s, ease: 'none', immediateRender: false }, s);
const boomAt = (sel, t0, k = 1) => { pop(sel, t0, { scale: .4, rotation: -20 }); tl.to(sel, { rotation: 8, duration: .2, yoyo: true, repeat: 1 }, t0 + .25); off(sel, t0 + .9 * k); };
const show = (ids, a, b) => ids.forEach(id => { on(id, a); off(id, b); tl.set(id, { x: 0, y: 0, rotation: 0, scale: 1 }, a); });
// 1. Thor's hammer crosses at Thanos on the hand-over, BONK, then flies out the right edge and back in at the left
show(['#a8-thor', '#a8-ham', '#a8-thanos'], F1, F2); slideIn('#a8-thor', F1, -500); slideIn('#a8-thanos', F1, 500);
bob('#a8-thor', F1 + .3, X(1) - .4, 3, .4); bob('#a8-thanos', F1 + .3, X(1) - .1, 3, .45);
tl.to('#a8-thor', { rotation: -14, x: -20, duration: .2 }, X(1) - .45); tl.to('#a8-thor', { rotation: 4, x: 0, duration: .12 }, X(1) - .25);
tl.to('#a8-ham', { x: 1160, rotation: 540, duration: .32, ease: 'power1.in' }, X(1) - .2);
tl.to('#a8-thanos', { x: 120, rotation: 18, duration: .15, ease: 'power3.out' }, X(1) + .12); tl.to('#a8-thanos', { x: 0, rotation: 0, duration: .5, ease: 'elastic.out(1,.4)' }, X(1) + .3);
boomAt('#a8-pw0', X(1) + .1); shake(X(1) + .12, 14);
tl.to('#a8-ham', { x: 1700, y: -300, rotation: 900, duration: .3, ease: 'power1.out' }, X(1) + .14);
tl.set('#a8-ham', { x: -500, y: -200 }, X(1) + .5); tl.to('#a8-ham', { x: 0, y: 0, rotation: 1440, duration: .5, ease: 'power2.out' }, X(1) + .6);
tl.to('#a8-thor', { rotation: -8, duration: .15, yoyo: true, repeat: 1 }, X(1) + 1.1); bob('#a8-thor', X(1) + 1.5, F2 - .1, 3, .4);
// 2. Cap's shield crosses on the hand-over, CLANG off Doom, out the top and back in from the top-left
show(['#a8-cap', '#a8-shield', '#a8-doom'], F2, F3); slideIn('#a8-cap', F2, -500); slideIn('#a8-doom', F2, 600);
bob('#a8-cap', F2 + .3, X(3) - .4, 3, .4); bob('#a8-doom', F2 + .3, F3 - .1, 2, .5);
tl.to('#a8-shield', { x: 1230, y: -280, rotation: 900, duration: .3, ease: 'none' }, X(3) - .2);
tl.to('#a8-doom', { x: 40, rotation: 6, duration: .12 }, X(3) + .1); tl.to('#a8-doom', { x: 0, rotation: 0, duration: .4, ease: 'elastic.out(1,.4)' }, X(3) + .22);
boomAt('#a8-pw1', X(3) + .08); shake(X(3) + .1, 12);
tl.to('#a8-shield', { x: 1500, y: -900, rotation: 1300, duration: .3, ease: 'none' }, X(3) + .1);
tl.set('#a8-shield', { x: -500, y: -800 }, X(3) + .5); tl.to('#a8-shield', { x: 0, y: 0, rotation: 2160, duration: .5, ease: 'power2.out' }, X(3) + .6);
bob('#a8-cap', X(3) + 1.2, F3 - .1, 3, .4);
// 3. Hulk shakes Thanos (both on the left), who snaps... and nothing happens
show(['#a8-hulk', '#a8-thanos'], F3, F4); tl.set('#a8-thanos', { x: -1380, y: 20, scale: .85 }, F3); slideIn('#a8-hulk', F3, -600);
tl.fromTo('#a8-thanos', { x: -1380 - 500 }, { x: -1380, duration: .3, ease: 'back.out(1.5)', immediateRender: false }, F3 + .1);
boomAt('#a8-pw2', F3 + 1.0, 1.3); flash(F3 + 1.0, .5);
for (let k = 0; k < 22; k++) tl.set('#a8-thanos', { x: -1380 + (k % 2 ? -14 : 14), y: 20 + (k % 3 - 1) * 12, rotation: (k % 2 ? -10 : 10) }, F3 + 1.8 + k * .07);
tl.set('#a8-thanos', { x: -1380, y: 20, rotation: 0 }, F3 + 1.8 + 22 * .07); bob('#a8-hulk', F3 + .4, F4 - .1, 4, .3); shake(F3 + 1.9, 10); shake(F3 + 2.6, 10);
// 4. Spider-Man swings in on the left (THWIP), Doom's blast crosses on the hand-over (ZZAP)
show(['#a8-spidey', '#a8-doom'], F4, F5); slideIn('#a8-doom', F4, 500);
tl.fromTo('#a8-web', { autoAlpha: 0 }, { autoAlpha: 1, duration: .1, immediateRender: false }, F4 + .2); off('#a8-web', F4 + .9);
tl.fromTo('#a8-spidey', { x: -300, y: -500, rotation: -40 }, { x: -40, y: 0, rotation: 4, duration: .6, ease: 'power2.in', immediateRender: false }, F4 + .2);
boomAt('#a8-pw3', F4 + .8); bob('#a8-spidey', F4 + 1, X(7) - .1, 4, .35); bob('#a8-doom', F4 + .4, X(7) - .3, 2, .5);
tl.to('#a8-doom', { rotation: -6, duration: .15 }, X(7) - .3);
tl.fromTo('#a8-beam', { autoAlpha: 0, scaleX: .1 }, { autoAlpha: 1, scaleX: 1, duration: .1, immediateRender: false }, X(7) - .15); off('#a8-beam', X(7) + .15);
boomAt('#a8-pw4', X(7) + .05); shake(X(7) + .05, 20); flash(X(7) + .05, .35);
tl.to('#a8-spidey', { y: -80, rotation: -25, duration: .2, yoyo: true, repeat: 1 }, X(7) + .1); tl.to('#a8-doom', { rotation: 0, duration: .3 }, X(7) + .2);
// 5. the pile-up at both sides, two booms, debris flying outwards
const b5 = F5; ['#a8-thor', '#a8-cap', '#a8-hulk', '#a8-spidey', '#a8-thanos', '#a8-doom'].forEach(id => { on(id, b5); off(id, t.end + 1); tl.set(id, { x: 0, y: 0, rotation: 0, scale: 1 }, b5 - .01); });
tl.set('#a8-hulk', { x: 1440, y: 80, scale: .75 }, b5); tl.set('#a8-thanos', { x: -1380, y: 160, scale: .75 }, b5); tl.set('#a8-spidey', { x: 0, y: -260, scale: .75 }, b5);
tl.set('#a8-cap', { x: 0, y: -40, scale: .8 }, b5); tl.set('#a8-thor', { x: 0, y: 220, scale: .8 }, b5);
document.querySelectorAll('#a8-end .stk.a8f, #a8-doom').forEach((e, i) => tl.to(e, { rotation: i % 2 ? 8 : -8, duration: .18, yoyo: true, repeat: 7, ease: 'sine.inOut' }, b5 + .2 + i * .05));
tl.fromTo('#a8-boom', { autoAlpha: 0 }, { autoAlpha: 1, duration: .15, yoyo: true, repeat: 1, immediateRender: false }, b5 + 1.0); boomAt('#a8-pw5', b5 + 1.0, 1.6); boomAt('#a8-pw6', b5 + 1.1, 1.6); shake(b5 + 1.05, 24);
document.querySelectorAll('.a8deb').forEach((e, i) => { const left = i % 2 === 1, a = left ? -Math.PI + rnd() * .9 : -rnd() * .9, v = 300 + rnd() * 300;
  tl.fromTo(e, { autoAlpha: 1, x: 0, y: 0, rotation: 0 }, { x: Math.cos(a) * v, y: Math.sin(a) * v + 300, rotation: (rnd() - .5) * 900, duration: 1.2 + rnd() * .4, ease: 'power1.out', immediateRender: false }, b5 + 1.05);
  off(e, b5 + 2.8); });
'''

def cues(t):
    s, e = t['start'], t['end']; gap = (e - s - 2.4) / 8.6; T = lambda k: s + .5 + k * gap; X = lambda k: T(k) - .15
    c = [('impact', s, .55), ('sub', s, .6)] + [('whoosh', T(k) - .12, .45) for k in (2, 4, 6, 8)]
    c += [('whoosh2', X(1) - .2, .5), ('metal', X(1) + .1, .7), ('impact', X(1) + .12, .4), ('whoosh2', X(1) + .6, .45), ('slap', X(1) + 1.1, .5),
          ('whoosh2', X(3) - .2, .5), ('metal', X(3) + .08, .85), ('whoosh', X(3) + .6, .35), ('slap', X(3) + 1.1, .45),
          ('slap', T(4) + .1, .5), ('flash', T(4) + 1.0, .4)]
    c += [('slap', T(4) + 1.8 + k * .28, .35, (k % 2 - .5) * .6) for k in range(6)]
    c += [('whoosh', T(6) + .2, .5), ('slap', T(6) + .8, .5), ('sub', X(7) - .1, .7), ('impact', X(7) + .05, .55),
          ('impact', T(8) + 1.0, .8), ('sub', T(8) + 1.0, .9), ('glass', T(8) + 1.05, .5), ('metal', T(8) + 1.3, .4)]
    return c

def music(t, M):   # heist-outro: brass and drums kick back in right after the popcorn line
    s, e = t['start'], t['end']
    M.hit(s, .95); M.ev(s, 'drum_kit', 'crash_left', 2.0, .85, -.3, .8)
    for p in ('D4', 'F#4', 'A4'): M.ev(s, 'trumpet', p, .9, .8, .2, .55)
    M.groove(s + .2, e - 1.6, .85)
    gap = (e - s - 2.4) / 8.6
    for k in (2, 4, 6, 8): M.stab(s + .5 + k * gap, .8)
    M.hit(e - 1.6, 1.0); M.ev(e - 1.6, 'drum_kit', 'crash_right', 2.5, .85, .3, .8)
    for p in ('D3', 'A3', 'D4', 'F#4'): M.ev(e - 1.6, 'horn', p, 1.5, .8, 0, .7)
