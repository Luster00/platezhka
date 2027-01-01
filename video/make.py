"""Ролик о приложении: озвучка RHVoice, голос Aleksandr-HQ (CC BY-SA 4.0), кадры в браузере, звук numpy, сборка ffmpeg.
   Сначала python3 video/capture.py, потом python3 video/make.py [--preview]"""
import base64, json, pathlib, subprocess, sys, wave
import numpy as np
from playwright.sync_api import sync_playwright

V = pathlib.Path('/tmp/claude-0/v'); FPS = 30; SR = 48000
info = json.loads((V / 'info.json').read_text())

# (имя, подпись, что говорит диктор)
SCENES = [
    ('intro', '', 'Забыли оплатить интернет? Знакомьтесь: Платёжка.'),
    ('home', 'Все платежи\nна одном экране', 'Все ближайшие платежи на одном экране.'),
    ('notify', 'Напомнит\nзаранее', 'Приложение напомнит заранее, а оплату можно отметить прямо из уведомления.'),
    ('detail', 'Всё о платеже\nв одном касании', 'Нажмите на подписку, и откроется её карточка.'),
    ('add', 'Пробный период\nне спишет врасплох', 'Добавить новую можно за несколько секунд. Приложение даже проследит за пробным периодом.'),
    ('cal', 'Календарь\nплатежей', 'Календарь покажет, что ждёт впереди.'),
    ('stats', 'Расходы\nи отчёт за год', 'А здесь видно, куда уходят деньги. Есть и отчёт за год.'),
    ('themes', 'Оформление\nпод ваш вкус', 'Темы, цвета и жидкое стекло, на ваш вкус.'),
    ('end', '', 'Платёжка. Бесплатно и без рекламы. Ссылка в посте.'),
]

def read(path):
    with wave.open(str(path)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768

voices, timeline, t = [], [], 0.0
for i, (name, cap, text) in enumerate(SCENES):
    raw, wav = V / f'v{i}r.wav', V / f'v{i}.wav'
    subprocess.run(['RHVoice-test', '-p', 'aleksandr-hq', '-r', '108', '-o', str(raw)], input=text.encode(), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'highpass=f=80,acompressor=ratio=2.5:threshold=0.1', '-ar', str(SR), '-ac', '1', str(wav)], check=True)
    a = read(wav); a = a / max(1e-6, np.abs(a).max()) * 0.85
    d = len(a) / SR + (1.3 if name in ('themes', 'end') else 0.8)
    if name == 'add': d = max(d, 7.0)
    voices.append((t + 0.3, a))
    timeline.append({'name': name, 'cap': cap, 't0': t, 'd': d}); t += d
TOTAL = t

imgs = {p.stem: 'data:image/png;base64,' + base64.b64encode(p.read_bytes()).decode() for p in V.glob('*.png') if p.stem not in ('m', 'm2', 'pm')}
icon = 'data:image/png;base64,' + base64.b64encode(pathlib.Path('store/icon-512.png').read_bytes()).decode()

HTML = r'''<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1920px;overflow:hidden;background:#1b1546;font-family:'Inter Display','Inter',sans-serif;color:#f3f1ff}
canvas{position:absolute;left:0;top:0}</style><canvas id="c" width="1080" height="1920"></canvas>'''

JS = r'''
async([imgs,icon,info,TL,TOTAL])=>{
const I={};await Promise.all(Object.entries({...imgs,icon}).map(([k,v])=>new Promise(r=>{const i=new Image();i.onload=r;i.src=v;I[k]=i})));
await document.fonts.load('800 80px "Inter Display"');
const g=document.getElementById('c').getContext('2d'),W=1080,H=1920,SW=900,SH=1900;
const cl=x=>Math.max(0,Math.min(1,x)),out=x=>1-Math.pow(1-cl(x),3),io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},back=x=>{x=cl(x);return 1+2.4*Math.pow(x-1,3)+1.4*Math.pow(x-1,2)};
const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
function text(s,x,y,size,weight,color='#f3f1ff',align='center'){g.font=`${weight} ${size}px "Inter Display","Inter",sans-serif`;g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)}
function bg(t){g.fillStyle='#1b1546';g.fillRect(0,0,W,H);
  [[200,300,620,'124,92,255',0],[900,1200,700,'195,92,207',2],[250,1750,560,'47,128,255',4]].forEach(([x,y,r,c,p])=>{const cx=x+Math.sin(t*.35+p)*120,cy=y+Math.cos(t*.28+p)*140;
    const q=g.createRadialGradient(cx,cy,0,cx,cy,r);q.addColorStop(0,`rgba(${c},.42)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(0,0,W,H)});
  for(let i=0;i<34;i++){const x=(i*317)%W,y=H-((t*(18+i%5*9)+i*211)%H);g.fillStyle=`rgba(255,255,255,${.06+(i%4)*.03})`;g.beginPath();g.arc(x,y,2+i%3,0,7);g.fill()}}
const PW=660,PS=PW/SW,PH=SH*PS,PX=(W-PW)/2,PY=430;
function tap(x,y,p){if(p<=0||p>=1)return;g.save();g.globalAlpha=1-p;g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.arc(x,y,20+out(p)*80,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x,y,34*(1-p*.5),0,7);g.fill();g.restore()}
// всё рисуется в координатах снимка экрана
const full=(n,x=0,y=0)=>g.drawImage(I[n],x,y,SW,SH);
function slide(a,b,p){const e=io(p),nav=info.nav;if(p<=0)return full(a);if(p>=1)return full(b);
  g.save();g.beginPath();g.rect(0,0,SW,nav);g.clip();full(a,-e*SW);full(b,(1-e)*SW);g.restore();
  g.save();g.beginPath();g.rect(0,nav,SW,SH-nav);g.clip();full(a);g.globalAlpha=e;full(b);g.restore()}
function sheet(base,top,p,y0){const e=out(p);full(base);if(p<=0)return;g.fillStyle=`rgba(0,0,0,${.55*e})`;g.fillRect(0,0,SW,SH);
  const dy=(1-e)*(SH-y0);g.save();g.beginPath();g.roundRect(0,y0+dy,SW,SH-y0,60);g.clip();full(top,0,dy);g.restore()}
function fade(a,b,p){full(a);if(p>0){g.save();g.globalAlpha=cl(p);full(b);g.restore()}}
function confetti(p){if(p<=0||p>=1)return;const col=['#7c5cff','#ffb020','#3dd6a5','#ff5d8f','#2f80ff'];
  for(let i=0;i<90;i++){const a=i*2.399,v=260+(i*97)%520,x=W/2+Math.cos(a)*v*out(p),y=1300+Math.sin(a)*v*out(p)+700*p*p;g.save();g.translate(x,y);g.rotate(a+p*9);g.globalAlpha=1-p*p;g.fillStyle=col[i%5];g.fillRect(-9,-5,18,10);g.restore()}}
function screen(name,u,d){
  if(name==='home'){full('home')}
  else if(name==='notify'){full('home');const p=back((u-.5)/.6),done=u>d*.68;g.fillStyle=`rgba(0,0,0,${.45*cl(p)})`;g.fillRect(0,0,SW,SH);
    const y=-340+p*430;g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=50;g.fillStyle='#f1eefc';rr(30,y,840,300,48);g.fill();g.restore();
    text('Платёжка · сейчас',84,y+58,30,600,'#6b6690','left');text('🎬 Яндекс Плюс',84,y+122,44,700,'#17132e','left');
    text(done?'Отмечено как оплаченное':'399 ₽ · Оплатить завтра',84,y+180,38,500,'#3b3660','left');text(done?'✓ Готово':'✓ Оплачено',84,y+246,36,700,done?'#0a8f62':'#5b3fe0','left');
    tap(190,y+246,(u-d*.66)/.5)}
  else if(name==='detail'){const s=1.1;sheet('home','detail',(u-s)/.55,info.detail);tap(450,1143,(u-s+.45)/.5)}
  else if(name==='add'){const k=d/7;const x=u/k;
    if(x<2.2)sheet('home','form0',(x-.7)/.5,info.form);else if(x<3.5)fade('form0','form1',(x-2.2)/.3);else if(x<5.2)fade(x<4.2?'form1':'form2','form2',x<4.2?(x-3.5)/.35:1);
    else fade('form2','added',(x-5.2)/.35);
    tap(774,1593,(x-.25)/.5);if(x>4.35&&x<5.2)tap(795,1077,(x-4.35)/.5);tap(450,1776,(x-4.85)/.5)}
  else if(name==='cal'){slide('added','cal',(u-.35)/.5);tap(348,1800,(u-.15)/.5)}
  else if(name==='stats'){const r=d*.6;if(u<r){slide('cal','stats',(u-.25)/.5);tap(549,1800,(u-.05)/.5)}else sheet('stats','report',(u-r)/.55,info.form)}
  else if(name==='themes'){const L=['home','ocean','forest','light','glass'],step=(d-.4)/L.length,i=Math.min(L.length-1,Math.floor(u/step)),p=(u-i*step)/.35;
    if(i===0){slide('stats','added',u/.35);return}
    const a=i===1?'added':L[i-1];full(a);g.save();g.beginPath();g.arc(SW,0,out(p)*2200,0,7);g.clip();full(L[i]);g.restore()}
}
window.seek=t=>{
  let i=TL.findIndex(s=>t<s.t0+s.d);if(i<0)i=TL.length-1;const s=TL[i],u=t-s.t0;bg(t);
  if(s.name==='intro'||s.name==='end'){
    const end=s.name==='end',p=back((u-.1)/.7),cy=end?640:760,sz=360*p;
    g.save();g.translate(W/2,cy);g.rotate((1-out(u/.9))*-.25);g.shadowColor='rgba(124,92,255,.9)';g.shadowBlur=90;if(sz>1){g.beginPath();g.roundRect(-sz/2,-sz/2,sz,sz,sz*.23);g.fillStyle='#7c5cff';g.fill();g.clip();g.drawImage(I.icon,-sz/2,-sz/2,sz,sz)}g.restore();
    g.globalAlpha=out((u-.5)/.5);text('Платёжка',W/2,cy+320+(1-out((u-.5)/.5))*50,130,800);
    g.globalAlpha=out((u-.9)/.5);text(end?'Бесплатно и без рекламы':'Все платежи под контролем',W/2,cy+440,52,500,'#cfc9f5');
    if(end){g.globalAlpha=1;const q=back((u-1.4)/.6);if(q>0){g.save();g.translate(W/2,1390);g.scale(q*(1+Math.sin(u*5)*.015),q*(1+Math.sin(u*5)*.015));g.fillStyle='#f3f1ff';rr(-380,-75,760,150,48);g.fill();text('Скачать для Android',0,3,56,700,'#1b1546');g.restore()}
      g.globalAlpha=out((u-2)/.5);text('luster00.github.io/platezhka',W/2,1560,44,600,'#cfc9f5')}
    g.globalAlpha=1}
  else{
    const first=s.name==='home',rise=first?out(u/.8):1,zoom=1+.025*Math.sin(cl(u/s.d)*Math.PI);
    g.save();g.translate(W/2,PY+PH/2+(1-rise)*1500);g.scale(zoom,zoom);if(first)g.rotate((1-rise)*.12);g.translate(-W/2,-(PY+PH/2));
    g.save();g.shadowColor='rgba(8,5,32,.8)';g.shadowBlur=90;g.shadowOffsetY=40;g.fillStyle='#0d0e14';rr(PX-18,PY-18,PW+36,PH+36,72);g.fill();g.restore();
    g.save();rr(PX,PY,PW,PH,56);g.clip();g.translate(PX,PY);g.scale(PS,PS);screen(s.name,u,s.d);g.restore();g.restore();
    const a=out(u/.45)*(1-cl((u-s.d+.2)/.2));g.globalAlpha=a;s.cap.split('\n').forEach((l,k)=>text(l,W/2,170+k*92+(1-out((u-k*.08)/.5))*60,78,800));g.globalAlpha=1;
    if(s.name==='add')confetti((u-s.d/7*5.25)/1.2)
  }
  // вспышка на стыке сцен
  if(i>0&&u<.22){g.fillStyle=`rgba(190,170,255,${(1-u/.22)*.28})`;g.fillRect(0,0,W,H)}
};}'''

# ---------- звук: тихая подложка и эффекты, всё синтезировано здесь ----------
N = int(TOTAL * SR) + SR // 2
rng = np.random.default_rng(1)
music, sfx, voice = np.zeros(N, np.float32), np.zeros(N, np.float32), np.zeros(N, np.float32)
def put(buf, at, a):
    i = int(at * SR)
    if i < N: buf[i:i + len(a)] += a[:N - i]
def tone(f, d, vol, attack=.005, decay=6.0):
    x = np.arange(int(d * SR)) / SR
    return (np.sin(2 * np.pi * f * x) * np.minimum(1, x / attack) * np.exp(-decay * x) * np.minimum(1, (d - x) / .05) * vol).astype(np.float32)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
beat = 60 / 100
chords = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]]
for bar in range(int(TOTAL / (4 * beat)) + 1):
    ch, at = chords[bar % 4], bar * 4 * beat
    for n in ch: put(music, at, tone(hz(n), 4 * beat, .055, attack=.5, decay=.25))
    put(music, at, tone(hz(ch[0] - 12), 4 * beat, .09, attack=.05, decay=.6))
    for k in range(8): put(music, at + k * beat / 2, tone(hz(ch[[0, 1, 2, 1, 0, 2, 1, 2][k]] + 12), .35, .045, decay=11))
def whoosh(d=.4, vol=.22):
    n = int(d * SR); x = rng.standard_normal(n).astype(np.float32)
    k = 40; x = np.convolve(x, np.ones(k) / k, 'same') * 3
    return (x * np.sin(np.linspace(0, np.pi, n)) ** 2 * vol).astype(np.float32)
click = lambda: tone(1500, .08, .22, attack=.001, decay=70)
def chime(at, notes=(84, 88, 91)):
    for k, n in enumerate(notes): put(sfx, at + k * .09, tone(hz(n), .7, .12, decay=6))
S = {s['name']: s for s in timeline}
for s in timeline[1:]: put(sfx, s['t0'] - .18, whoosh())
put(sfx, 0.1, whoosh(.6)); chime(.35)
chime(S['notify']['t0'] + .65, (88, 93))
put(sfx, S['notify']['t0'] + S['notify']['d'] * .66, click())
put(sfx, S['detail']['t0'] + .7, click())
a, k = S['add']['t0'], S['add']['d'] / 7
for x in (.3, 4.4, 4.9): put(sfx, a + x * k, click())
for j in range(14): put(sfx, a + (2.25 + j * .075) * k, tone(2200 + rng.integers(-300, 300), .03, .07, attack=.001, decay=150))
chime(a + 5.25 * k, (79, 83, 86, 91))
put(sfx, S['cal']['t0'] + .2, click()); put(sfx, S['stats']['t0'] + .1, click()); put(sfx, S['stats']['t0'] + S['stats']['d'] * .6, whoosh())
step = (S['themes']['d'] - .4) / 5
for j in range(1, 5): put(sfx, S['themes']['t0'] + j * step, whoosh(.3, .18)); put(sfx, S['themes']['t0'] + j * step, tone(hz(76 + j * 3), .4, .1, decay=9))
chime(S['end']['t0'] + 1.45)
for at, a in voices: put(voice, at, a)
# приглушаем музыку, пока говорит диктор
env = np.convolve((np.abs(voice) > .02).astype(np.float32), np.ones(SR // 3) / (SR // 3), 'same')
music *= 1 - .6 * np.clip(env * 2, 0, 1)
fade = np.minimum(1, np.minimum(np.arange(N) / (SR * .4), (N - np.arange(N)) / (SR * 1.5)))
mix = np.clip((music + sfx) * fade + voice, -1, 1)
with wave.open(str(V / 'mix.wav'), 'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())

# ---------- кадры ----------
preview = '--preview' in sys.argv
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1080, 'height': 1920})
    pg.set_content(HTML); pg.evaluate(JS, [imgs, icon, info, timeline, TOTAL])
    grab = 'async t=>{seek(t);return document.getElementById("c").toDataURL("image/jpeg",.92).split(",")[1]}'
    frame = lambda t: base64.b64decode(pg.evaluate(grab, t))
    if preview:
        at = {'intro': .8, 'home': .7, 'notify': .5, 'detail': .8, 'add': .82, 'cal': .8, 'stats': .9, 'themes': .93, 'end': .9}
        for s in timeline: (V / f"p_{s['name']}.jpg").write_bytes(frame(s['t0'] + s['d'] * at[s['name']]))
    else:
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(FPS), '-i', '-', '-i', str(V / 'mix.wav'),
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-af', 'loudnorm=I=-15:TP=-1.5', '-ar', str(SR),
            '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', str(V / 'demo.tmp.mp4')], stdin=subprocess.PIPE)
        for i in range(int(TOTAL * FPS)): ff.stdin.write(frame(i / FPS))
        ff.stdin.close(); assert ff.wait() == 0
        (V / 'demo.tmp.mp4').rename(V / 'demo.mp4')
    b.close()
print('длительность', round(TOTAL, 1), [(s['name'], round(s['d'], 1)) for s in timeline])
