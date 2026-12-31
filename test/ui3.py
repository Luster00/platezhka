from playwright.sync_api import sync_playwright
import pathlib
url=pathlib.Path('assets/index.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':360,'height':780},device_scale_factor=3,has_touch=True,is_mobile=True,locale='ru-RU'); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    ev=pg.evaluate; pg.goto(url); pg.wait_for_timeout(900)
    print('guide shown',ev("document.querySelector('#guide').classList.contains('on')")); pg.screenshot(path='out/g1.png')
    pg.tap('[data-g=next]'); pg.wait_for_timeout(300); print('back in guide',ev('onBack()'), ev('guideStep'))
    pg.tap('[data-g=end]'); pg.wait_for_timeout(500); pg.reload(); pg.wait_for_timeout(600); print('guide again',ev("document.querySelector('#guide').classList.contains('on')"))
    ev("""(()=>{const t=today();const mk=(i,n,ic,col,cat,price,d)=>({id:'i'+i,name:n,icon:ic,color:col,cat,price,start:toIso(t+d),next:toIso(t+d),unit:'month',every:1,active:true});
    S=clean({settings:{onboarded:true,budget:7000},subs:[mk(1,'Мобильная связь','📱','#00b894','Связь',600,-2),mk(2,'Кино и сериалы','🎬','#ffb020','Подписки',399,0),mk(3,'Облако 200 ГБ','☁️','#7c5cff','Подписки',199,2),mk(4,'Домашний интернет','🌐','#2f80ff','Интернет',650,4),mk(5,'Музыка','🎵','#e8438b','Подписки',169,9),mk(6,'ЖКУ','🏠','#ff6b35','Жильё',4200,14)],history:[]});save();render(1)})()""")
    pg.wait_for_timeout(1600); pg.screenshot(path='out/s1.png')
    pg.locator('.sub').nth(3).tap(); pg.wait_for_timeout(1500); pg.screenshot(path='out/s2.png'); ev('onBack()'); pg.wait_for_timeout(500)
    pg.fill('#search','интер'); pg.wait_for_timeout(300); print('search',pg.locator('.swipe:visible').count()); pg.fill('#search','')
    # двойное нажатие «Оплачено»
    pg.wait_for_timeout(300); pg.locator('.sub').first.tap(); pg.wait_for_timeout(900)
    ev("(()=>{const x=document.querySelector('[data-act=dpaid]');x.click();x.click()})()"); print('history after double',ev('S.history.length'))
    pg.tap('[data-tab=cal]'); pg.wait_for_timeout(1200); pg.screenshot(path='out/s3.png')
    pg.tap('[data-tab=stats]'); pg.wait_for_timeout(1500); pg.screenshot(path='out/s4.png')
    pg.tap('[data-tab=set]'); pg.wait_for_timeout(900); pg.tap('[data-v=lavender]'); pg.wait_for_timeout(500); pg.screenshot(path='out/s5.png')
    pg.tap('[data-tab=home]'); pg.wait_for_timeout(1600); pg.screenshot(path='out/s6.png')
    print('errors',errs); b.close()
