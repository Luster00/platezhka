from playwright.sync_api import sync_playwright
import pathlib, json
url=pathlib.Path('assets/index.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.clock.set_fixed_time('2026-12-29T09:10:00+03:00') if False else None
    pg.goto(url); pg.wait_for_timeout(700); pg.screenshot(path='out/0.png')
    def add(i,price,days):
        pg.click('#fab'); pg.wait_for_timeout(600); pg.click(f'[data-act=preset][data-v="{i}"]'); pg.fill('[data-f=price]',str(price))
        pg.fill('[data-f=next]',pg.evaluate(f'toIso(today()+({days}))')); pg.click('[data-act=fsave]'); pg.wait_for_timeout(600)
    add(0,400,1); pg.screenshot(path='out/x.png'); add(1,650,5); add(2,500,-2); add(3,4200,14)
    pg.wait_for_timeout(4500); pg.screenshot(path='out/1.png')
    box=pg.locator('.swipe').first.bounding_box(); y=box['y']+30
    pg.mouse.move(60,y); pg.mouse.down(); pg.mouse.move(260,y,steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
    print('history',pg.evaluate('S.history.length'))
    pg.click('#toast button'); print('after undo',pg.evaluate('S.history.length'))
    pg.locator('.sub').nth(1).click(); pg.wait_for_timeout(700); pg.screenshot(path='out/2.png'); print('back',pg.evaluate('onBack()'))
    for t,n in (('cal',3),('stats',4),('set',5)):
        pg.click(f'[data-tab={t}]'); pg.wait_for_timeout(1500); pg.screenshot(path=f'out/{n}.png')
    pg.click('[data-v=light]'); pg.click('[data-tab=home]'); pg.wait_for_timeout(1500); pg.screenshot(path='out/6.png')
    print('errors',errs); b.close()
