from playwright.sync_api import sync_playwright
C={1:('次回','もし<br><b>オフサイド</b><br>がなかったら？'),4:('次回','もしゴールの<br><b>幅が2倍</b><br>だったら？'),2:('次回','もし小6が<br><b>大人のピッチ</b><br>で試合したら？'),5:('次回','もし<br><b>全員GK</b><br>だったら？'),3:('次回','もしW杯が<br><b>フットサルの広さ</b><br>だったら？'),6:('募集中','次の<br><b>「もしも」</b>は<br>コメントで')}
css='''html,body{margin:0;width:1080px;height:1920px;background:transparent;font-family:"Noto Sans CJK JP";font-weight:900;color:#fff}
#w{position:absolute;inset:0;background:rgba(9,26,46,.94);text-align:center;padding-top:400px;box-sizing:border-box}
.k{display:inline-block;background:#ff7a1a;font-size:72px;padding:8px 44px;border-radius:20px}
.t{font-size:%dpx;line-height:1.22;margin-top:44px;text-shadow:0 8px 0 #0d2a4a}.t b{color:#ffd34d;font-weight:900}
.f{margin:90px auto 0;width:800px;background:linear-gradient(90deg,#f58529,#dd2a7b,#8134af);border-radius:28px;padding:32px 0;font-size:54px;line-height:1.35}.f span{font-size:46px}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');g=b.new_page(viewport={'width':1080,'height':1920})
    for n,(k,t) in C.items():
        m=max(len(x.replace('<b>','').replace('</b>','')) for x in t.split('<br>'))
        g.set_content(f'<style>{css%min(136,980//m)}</style><div id=w><div class=k>{k}</div><div class=t>{t}</div><div class=f>フォローで<br>次の「もしも」を見逃さない<br><span>@soccer_kanto_jp</span></div></div>')
        g.screenshot(path=f'card{n}.png',omit_background=True)
    b.close()
