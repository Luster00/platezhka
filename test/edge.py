from playwright.sync_api import sync_playwright
import pathlib
url=pathlib.Path('assets/index.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':320,'height':640},has_touch=True); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); ev=pg.evaluate; pg.goto(url)
    for bad in ['{oops','{"subs":[{"name":"x","next":"9999-99-99"}]}','{"subs":[{"name":"d","next":"2000-01-01","unit":"day","auto":true,"every":1e9,"price":1e30}]}','{"settings":{"theme":"нет","days":"x","time":"99:99","hero":{"c1":"red"}},"subs":[null,{"name":"<img src=x onerror=alert(1)>","next":"2027-01-01"}]}']:
        ev('r=>{localStorage.setItem("d",r)}',bad); pg.reload(); pg.wait_for_timeout(500); print('ok',ev('S.subs.length'),ev('S.settings.time'))
    ev("""(()=>{S=clean({settings:{onboarded:true,budget:100},subs:[{id:'a',name:'Очень длинное название платежа за что-то важное в доме',next:toIso(today()+40),price:999999999}]});save();endGuide()})()""")
    pg.wait_for_timeout(1500); pg.screenshot(path='out/n.png'); print('overflow',ev("document.querySelector('#view').scrollWidth>320"),'errors',errs); b.close()
