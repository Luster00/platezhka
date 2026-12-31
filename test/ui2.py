from playwright.sync_api import sync_playwright
import pathlib, json
url=pathlib.Path('assets/index.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='ru-RU'); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.goto(url)
    # данные версии 1.0 должны читаться
    pg.evaluate("""()=>{const t=today(),mk=(i,n,ic,c,cat,p,d,a)=>({id:'i'+i,name:n,icon:ic,color:c,price:p,cat,start:toIso(t+d),next:toIso(t+d),unit:'month',every:1,auto:!!a,active:true,note:i==1?'Тариф 100 Мбит':''});
    localStorage.setItem('d',JSON.stringify({settings:{theme:'dark',name:'Алексей'},subs:[mk(0,'Яндекс Плюс','🎬','#ffb020','Подписки',400,1),mk(1,'Домашний интернет','🌐','#2f80ff','Интернет',650,5),mk(2,'Мобильная связь','📱','#00b894','Связь',500,-2),mk(3,'ЖКУ','🏠','#ff6b35','Жильё',4200,14)],history:[]}))}""")
    pg.reload(); pg.wait_for_timeout(1500)
    cdp=c.new_cdp_session(pg)
    def swipe(x1,y1,x2,y2):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y1}]})
        for i in range(1,9):
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x1+(x2-x1)*i/8,'y':y1+(y2-y1)*i/8}]}); pg.wait_for_timeout(20)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); pg.wait_for_timeout(900)
    ev=pg.evaluate
    print('theme',ev('S.settings.theme'),'subs',ev('S.subs.length'))
    pg.screenshot(path='out/a.png')
    y=pg.locator('.sub').first.bounding_box()['y']+30
    swipe(60,y,300,y); print('pay-swipe history',ev('S.history.length'),'tab',ev('tab')); ev("document.querySelector('#toast button').click()")
    swipe(340,200,60,200); print('tab after left swipe',ev('tab'))
    swipe(340,600,60,600); swipe(60,200,340,200); print('tab after 2nd left + right',ev('tab'))
    swipe(60,200,340,200); print('home',ev('tab'))
    swipe(200,600,200,250); print('vertical scroll',ev("document.querySelector('#view').scrollTop")>0, ev('tab'))
    ev("document.querySelector('#view').scrollTop=0"); pg.wait_for_timeout(500)
    pg.locator('.sub').nth(1).tap(); pg.wait_for_timeout(1500); print('detail',ev("document.querySelector('#detail').classList.contains('on')")); pg.screenshot(path='out/b.png'); ev('onBack()'); pg.wait_for_timeout(500)
    pg.tap('.hero .edit'); pg.wait_for_timeout(800); pg.tap('[data-act=hstyle][data-v=aurora]'); pg.tap('[data-act=hdeco][data-v=waves]'); pg.wait_for_timeout(500); pg.screenshot(path='out/c.png')
    pg.tap('[data-act=hc][data-v=c1]'); pg.wait_for_timeout(500)
    bx=pg.locator('.sv').bounding_box(); swipe(bx['x']+50,bx['y']+50,bx['x']+260,bx['y']+40); pg.screenshot(path='out/d.png')
    pg.tap('[data-p="1"]'); print('c1',ev('S.settings.hero.c1')); pg.wait_for_timeout(400); ev('onBack()'); pg.wait_for_timeout(600)
    pg.tap('[data-tab=set]'); pg.wait_for_timeout(800); pg.tap('[data-v=ocean]'); pg.wait_for_timeout(600); pg.tap('[data-v=glass]'); pg.wait_for_timeout(600); pg.screenshot(path='out/e.png')
    pg.tap('[data-tab=home]'); pg.wait_for_timeout(1500); pg.screenshot(path='out/f.png')
    # запятая в сумме и автосписание задним числом
    pg.tap('#fab'); pg.wait_for_timeout(700); pg.fill('[data-f=name]','Тест'); pg.fill('[data-f=price]','199,90'); pg.fill('[data-f=next]','2026-01-15'); pg.tap('[data-act=fauto]'); pg.tap('[data-act=fsave]'); pg.wait_for_timeout(500)
    print(ev("(()=>{const x=S.subs.at(-1);return [x.price,x.next>=toIso(today()),S.history.length]})()"))
    print('errors',errs); b.close()
