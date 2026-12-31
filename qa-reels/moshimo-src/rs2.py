import sys,threading,http.server,socketserver,subprocess,time
from playwright.sync_api import sync_playwright
port=int(sys.argv[1]);mode=sys.argv[2]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
socketserver.TCPServer.allow_reuse_address=True
S=socketserver.ThreadingTCPServer(('127.0.0.1',port),H);S.daemon_threads=True;threading.Thread(target=S.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':1080,'height':1920});p.on('pageerror',lambda e:print('ERR',e));p.on('console',lambda m:print('C',m.text) if m.type=='error' else None)
    p.goto(f'http://127.0.0.1:{port}/series2.html?pr=1&v={sys.argv[-1]}');p.wait_for_function('window.ready===true',timeout=60000)
    if mode=='p':
        for t in sys.argv[3].split(','):
            s=time.time();p.evaluate('t=>window.render(t)',float(t));p.screenshot(path=f'p_{t}.jpg',type='jpeg',quality=85);print(t,round(time.time()-s,2))
    else:
        a,z,out=int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-r','30',out],stdin=subprocess.PIPE)
        for i in range(a,z):
            p.evaluate('t=>window.render(t)',i/30);ff.stdin.write(p.screenshot(type='jpeg',quality=93))
        ff.stdin.close();ff.wait();print('DONE',out,ff.returncode)
    b.close()
