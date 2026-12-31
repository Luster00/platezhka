from playwright.sync_api import sync_playwright
import pathlib
from PIL import Image
url=pathlib.Path('assets/index.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True,locale='ru-RU'); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    ev=pg.evaluate; W=pg.wait_for_timeout; cdp=c.new_cdp_session(pg)
    def touch(t,x=0,y=0): cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    def swipe(x1,y1,x2,y2,step=16,n=8):
        touch('touchStart',x1,y1)
        for i in range(1,n+1): touch('touchMove',x1+(x2-x1)*i/n,y1+(y2-y1)*i/n); W(step)
        touch('touchEnd'); W(700)
    on=lambda q:ev(f"document.querySelector('{q}').classList.contains('on')")
    def center(q):
        pg.locator(q).scroll_into_view_if_needed(); W(100); r=pg.locator(q).bounding_box(); return r['x']+r['width']/2, r['y']+r['height']/2
    def tap(q): x,y=center(q); touch('touchStart',x,y); W(40); touch('touchEnd'); W(600)
    pg.goto(url); W(900)
    tap('[data-g=next]'); pg.screenshot(path='out/h0.png'); pg.fill('#gname','Алексей'); tap('[data-g=next]'); tap('[data-g=end]'); print('name',ev('S.settings.name'),'guide',on('#guide'))
    pg.reload(); W(900); print('asked again',on('#guide'))
    ev("localStorage.setItem('d',JSON.stringify({settings:{onboarded:true},subs:[]}))"); pg.reload(); W(900); print('upgrade user asked name',on('#guide'),ev('nameOnly')); tap('[data-g=end]')
    ev("""(()=>{const t=today();const mk=(i,n,ic,col,cat,price,d)=>({id:'i'+i,name:n,icon:ic,color:col,cat,price,start:toIso(t+d),next:toIso(t+d),unit:'month',every:1,active:true,note:'Лицевой счёт 1'});
    S=clean({settings:{onboarded:true,askedName:true,name:'Алексей'},subs:[mk(1,'Мобильная связь','📱','#00b894','Связь',600,-2),mk(2,'Кино и сериалы','🎬','#ffb020','Подписки',399,0),mk(3,'Облако','☁️','#7c5cff','Подписки',199,2),mk(4,'Домашний интернет','🌐','#2f80ff','Интернет',650,4),mk(5,'Музыка','🎵','#e8438b','Подписки',169,9),mk(6,'ЖКУ','🏠','#ff6b35','Жильё',4200,14)],history:[]});save();render()})()""")
    W(900); pg.screenshot(path='out/h1.png')
    # страницы
    swipe(320,200,40,200); print('left ->',ev('tab')); swipe(320,200,40,200); print('left ->',ev('tab')); pg.screenshot(path='out/h3.png')
    swipe(100,400,160,400,step=80); print('short slow drag keeps',ev('tab')); swipe(40,200,320,200); swipe(40,200,320,200); print('back',ev('tab'))
    swipe(40,200,320,200); print('edge stays',ev('tab'))
    swipe(200,650,200,300); print('scrolled',ev("panel('home').scrollTop")>50); ev("panel('home').scrollTop=0"); W(400)
    # карточка: крестик касанием
    for i in range(3):
        tap('.swipe >> nth=1'); a=on('#detail'); tap('#detail .x'); print('x close',a,'->',on('#detail'))
    tap('.swipe >> nth=1'); pg.screenshot(path='out/h2.png'); swipe(180,120,180,500); print('detail swipe down closed',not on('#detail'))
    tap('.swipe >> nth=1'); ev("document.querySelector('.dcard').scrollTop=0"); swipe(180,450,180,720); print('detail body swipe closed',not on('#detail'))
    tap('.swipe >> nth=1'); touch('touchStart',180,120); touch('touchMove',180,150); W(200); touch('touchMove',180,160); W(200); touch('touchEnd'); W(500); print('small drag keeps',on('#detail')); tap('#detail .x')
    # шторка
    tap('#fab'); print('sheet',on('#sheet')); pg.screenshot(path='out/h4.png')
    y=pg.locator('#sheet .grip').bounding_box()['y']+14; swipe(180,y,180,y+300); print('sheet grip closed',not on('#sheet'))
    tap('#fab'); swipe(180,300,180,650); print('sheet body closed',not on('#sheet'))
    tap('#fab'); swipe(180,650,180,300); s=ev("document.querySelector('#sheet').scrollTop"); swipe(180,300,180,450); print('scroll inside keeps open',on('#sheet'),s>0); ev('closeSheet()'); W(500)
    tap('.swipe >> nth=1'); tap('#detail [data-act=dedit]'); print('edit opens',on('#sheet'),ev('F.name')); ev('closeSheet()'); W(500)
    # оплата свайпом
    r=pg.locator('.swipe').nth(1).bounding_box(); swipe(40,r['y']+30,300,r['y']+30); print('paid',ev('S.history.length'),ev('tab'))
    tap('#nav [data-tab=set]'); W(300); pg.screenshot(path='out/h5.png'); print('set height',ev("panel('set').scrollHeight"))
    print('pages x-scroll',ev("[...document.querySelectorAll('.panel')].map(p=>p.scrollWidth-p.clientWidth)"),ev("document.querySelector('#view').scrollLeft"))
    for k,t in enumerate(('cal','stats')): tap(f'#nav [data-tab={t}]'); W(600); pg.screenshot(path=f'out/h{6+k}.png')
    ev("S.settings.glass=true;applyTheme();goTab('home')"); W(600); pg.screenshot(path='out/h8.png')
    ev("S.settings.glass=false;S.settings.theme='sakura';S.settings.anim=false;applyTheme()"); tap('.swipe >> nth=1'); tap('#detail .x'); print('noanim close',not on('#detail'))
    print('errors',errs); b.close()
m=Image.new('RGB',(1810,1570),'white')
for k in range(9):
    if k<10: m.paste(Image.open(f'out/h{k}.png').resize((360,780)),((k%5)*362,(k//5)*788))
m.save('out/m5.png')
