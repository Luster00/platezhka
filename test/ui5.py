from playwright.sync_api import sync_playwright
import pathlib, base64
url=pathlib.Path('assets/index.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True,locale='ru-RU'); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    ev=pg.evaluate; W=pg.wait_for_timeout; pg.goto(url); W(500)
    ev("""(()=>{document.querySelector('#guide').classList.remove('on');const t=today();const mk=(i,n,col,cat,price,d)=>({id:'i'+i,name:n,color:col,cat,price,start:toIso(t+d),next:toIso(t+d),unit:'month',every:1});
    const h=[];for(let m=1;m<=12;m++){h.push({sid:'i1',name:'Связь',price:600,date:`2026-${String(m).padStart(2,'0')}-05`,cat:'Связь'});h.push({sid:'i2',name:'Интернет',price:650+m*20,date:`2026-${String(m).padStart(2,'0')}-10`})}
    S=clean({settings:{onboarded:true,askedName:true,name:'А'},subs:[mk(1,'Связь','#00b894','Связь',600,6),mk(2,'Интернет','#2f80ff','Интернет',890,9)],history:h});save();render()})()""")
    W(600); pg.tap('#fab'); W(500); pg.fill('[data-f=name]','Онлайн-кинотеатр'); pg.fill('[data-f=price]','399')
    pg.fill('[data-f=next]',ev("toIso(today()+3)")); pg.tap('[data-act=ftrial]'); print('auto on',ev('F.auto')); pg.tap('[data-act=fsave]'); W(900)
    print('trial saved',ev("S.subs.at(-1).trial"), 'swipe disabled',ev("document.querySelector('#p-home .swipe').dataset.swipe===''")); pg.screenshot(path='out/i1.png')
    pg.locator('#p-home .swipe').first.tap(); W(800); pg.screenshot(path='out/i2.png'); print('no paid btn',ev("!document.querySelector('[data-act=dpaid]')"))
    pg.tap('[data-act=dcancel]'); W(600); print('cancelled',ev("S.subs.at(-1).active===false")); pg.tap('#toast button'); W(400); print('undo',ev("S.subs.at(-1).active&&S.subs.at(-1).trial"))
    print('trial ends',ev("(()=>{const x=S.subs.at(-1);x.next=x.start=toIso(today()-1);rollAuto();return [x.trial,x.next>toIso(today())]})()"))
    ev("goTab('stats')"); W(600); ev("document.querySelector('#p-stats .report').click()"); W(700); pg.screenshot(path='out/i3.png')
    print('report total',ev('yearData(2026).total'), ev('yearData(2026).cats'))
    pathlib.Path('out/report.png').write_bytes(base64.b64decode(ev("drawReport(2026).split(',')[1]")))
    ev('closeSheet();restore("мусор")'); W(300); print('bad file ignored',ev('S.subs.length'))
    ev('restore(JSON.stringify({subs:[],history:[]}))'); W(500); print('not yet replaced',ev('S.subs.length')); pg.tap('[data-act=confirmImport]'); W(600); print('replaced',ev('S.subs.length'))
    ev("goTab('set')"); W(600); ev("panel('set').scrollTop=9999"); W(300); pg.screenshot(path='out/i4.png'); print('errors',errs); b.close()
