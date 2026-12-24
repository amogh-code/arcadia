#!/bin/sh
# Takes the pictures for the start page and the story page.
cd "$(dirname "$0")/.."
W='await new Promise(r=>setTimeout(r,900));const wait=ms=>new Promise(r=>setTimeout(r,ms)),done=async(n=12)=>{for(let i=0;i<n;i++)arc.w.frame(arc.s,.25,{pace:0});arc.run(8);await wait(900);arc.shot();await wait(200)};arc.run(8);'
BARE="$W document.head.insertAdjacentHTML('beforeend','<style>body>:not(canvas){display:none!important}</style>');arc.w.pad.b=0;arc.w.fit();"
PLUG="$W arc.plug.toggle('scrubber');await wait(1600);arc.run(260);await done()"
STORM="$W arc.go('dust');await wait(700);arc.dust.at(230);await done(3);arc.dust.play();arc.run(112);arc.w.clock=.46;await done()"
RUN="$W location.hash='mission=5';await wait(300);for(let i=0;i<300&&!document.querySelector('#pins button');i++)arc.run(10);await wait(900);arc.run(2);await done()"
LOOP="$W arc.go('loop');await done()"; FIELD="$W arc.go('field');arc.field.set(43);await done()"
shot() { node tools/shot.mjs 'play.html?test' "$@" >/dev/null; }
shot /tmp/hero.jpg 1600x1000 "$BARE arc.w.clock=.37;await done()" /tmp/hero-p.jpg 412x620x2 "$BARE arc.w.clock=.37;await done()" /tmp/p-loop.jpg 1440x900 "$LOOP" &
shot /tmp/1.jpg 1280x800x1.25 "$PLUG" /tmp/1-p.jpg 390x610x2 "$PLUG" /tmp/p-field.jpg 1440x900 "$FIELD" &
shot /tmp/2.jpg 1280x800x1.25 "$STORM" /tmp/2-p.jpg 390x610x2 "$STORM" &
shot /tmp/3.jpg 1280x800x1.25 "$RUN" /tmp/3-p.jpg 390x610x2 "$RUN" & wait
python3 - <<'P'
from PIL import Image
for n in ['hero','hero-p','1','1-p','2','2-p','3','3-p']: Image.open(f'/tmp/{n}.jpg').save(f'start/{n}.webp', quality=84, method=5)
for a, b in [('1','plug'),('2','storm'),('3','mission'),('p-loop','loop'),('p-field','field')]:
    im = Image.open(f'/tmp/{a}.jpg'); im.resize((1440, 900), Image.LANCZOS).save(f'shots/{b}.jpg', quality=86)
P
