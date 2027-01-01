"""Снимает настоящие экраны приложения для ролика. Запуск из корня проекта."""
from playwright.sync_api import sync_playwright
import pathlib, json
out = pathlib.Path('/tmp/claude-0/v'); out.mkdir(parents=True, exist_ok=True)
url = pathlib.Path('assets/index.html').resolve().as_uri()
info = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--lang=ru-RU'], env={'LANG':'ru_RU.UTF-8','LANGUAGE':'ru'})
    c = b.new_context(viewport={'width': 360, 'height': 760}, device_scale_factor=2.5, has_touch=True, is_mobile=True, locale='ru-RU')
    pg = c.new_page(); ev = pg.evaluate; W = pg.wait_for_timeout
    pg.clock.set_fixed_time('2027-01-02T09:30:00')
    pg.goto(url); W(600)
    ev("""(()=>{document.querySelector('#guide').classList.remove('on');const t=today();
    const mk=(i,n,icon,col,cat,price,d)=>({id:'i'+i,name:n,icon,color:col,cat,price,start:toIso(t+d),next:toIso(t+d),unit:'month',every:1});
    const subs=[mk(1,'Яндекс Плюс','🎬','#ffb020','Подписки',399,1),mk(2,'Мобильная связь','📱','#00b894','Связь',600,3),mk(3,'Домашний интернет','🌐','#2f80ff','Интернет',650,5),mk(4,'Квартира и ЖКУ','🏠','#7c5cff','Жильё',4200,8),mk(5,'Облачное хранилище','☁️','#7c5cff','Подписки',169,14),mk(6,'Спортзал','🏋️','#ff6b35','Другое',1900,19)];
    const h=[];for(let m=1;m<=12;m++){const d=x=>`2026-${String(m).padStart(2,'0')}-${x}`;
      h.push({sid:'i1',name:'Яндекс Плюс',price:399,date:d('03'),cat:'Подписки'},{sid:'i2',name:'Мобильная связь',price:600,date:d('05'),cat:'Связь'},{sid:'i3',name:'Домашний интернет',price:650,date:d('07'),cat:'Интернет'},{sid:'i4',name:'Квартира и ЖКУ',price:3600+[900,800,600,300,0,-200,-300,-200,0,300,600,900][m-1],date:d('10'),cat:'Жильё'},{sid:'i6',name:'Спортзал',price:1900,date:d('21'),cat:'Другое'})}
    S=clean({settings:{onboarded:true,askedName:true,name:'Саша',budget:10000},subs,history:h});save();render()})()""")
    ev("N.canNotify=()=>true; render()")
    def shot(name, wait=900):
        W(wait); ev("document.querySelector('#toast').classList.remove('on')"); W(350)
        pg.screenshot(path=str(out / f'{name}.png'))
    def top(name, sel):
        info[name] = ev(f"document.querySelector('{sel}').getBoundingClientRect().top") * 2.5
    info['nav'] = ev("document.querySelector('nav').getBoundingClientRect().top") * 2.5 - 10
    shot('home', 1500)
    pg.locator('#p-home .swipe').first.tap(); shot('detail'); top('detail', '#detail .dcard, #detail > *:last-child')
    ev("closeDetail()"); W(700)
    pg.tap('#fab'); W(600); shot('form0', 300); top('form', '#sheet > *:last-child, #sheet')
    pg.fill('[data-f=name]', 'Онлайн-кинотеатр'); pg.fill('[data-f=price]', '299')
    pg.fill('[data-f=next]', '2027-01-06'); ev("document.activeElement.blur()"); shot('form1', 300)
    pg.tap('[data-act=ftrial]'); W(300)
    ev("document.querySelector('[data-act=ftrial]').scrollIntoView({block:'center'})"); shot('form2', 400)
    pg.tap('[data-act=fsave]'); shot('added', 1200)
    ev("goTab('cal')"); shot('cal', 1200)
    ev("goTab('stats')"); shot('stats', 1500)
    ev("document.querySelector('#p-stats .report').click()"); ev("[...document.querySelectorAll('[data-act=ryear]')].find(e=>e.textContent.trim()==='2026').click()"); shot('report', 1200)
    ev("closeSheet()"); W(600)
    ev("goTab('set')"); shot('set', 1200)
    for name, code in (('ocean', "S.settings.theme='ocean';S.settings.accent=THEMES.ocean.accent"), ('forest', "S.settings.theme='forest';S.settings.accent=THEMES.forest.accent"),
                       ('light', "S.settings.theme='light';S.settings.accent='#e84393'"), ('glass', "S.settings.theme='ocean';S.settings.accent=THEMES.ocean.accent;S.settings.glass=true")):
        ev(f"{code};save();applyTheme();render()"); ev("goTab('home')"); shot(name, 1400)
    ev("Object.assign(S.settings,{theme:'system'})")
    print(ev("Object.keys(THEMES)"))
    b.close()
(out / 'info.json').write_text(json.dumps(info))
print(info)
