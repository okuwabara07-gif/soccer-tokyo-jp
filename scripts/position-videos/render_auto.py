#!/usr/bin/env python3
"""auto.html（台本JSON→3D）を書き出す。
使い方:
  python3 render_auto.py script.json preview 1.5,5,10      # 確認用の静止画
  python3 render_auto.py script.json full out.mp4           # 1080x1920・30fps
環境変数: CHROME=ブラウザの実行ファイル（なければ Playwright の chromium）, PR=画素倍率（既定1）
"""
import http.server, json, os, shutil, socketserver, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PORT = 8765


def serve():
    os.chdir(HERE)
    h = http.server.SimpleHTTPRequestHandler
    h.log_message = lambda *a: None
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    src, mode = sys.argv[1], sys.argv[2]
    shutil.copy(src, HERE / "_script.json")
    srv = serve()
    pr = os.environ.get("PR", "1")
    args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    with sync_playwright() as pw:
        kw = {"args": args}
        if os.environ.get("CHROME"):
            kw["executable_path"] = os.environ["CHROME"]
        b = pw.chromium.launch(**kw)
        p = b.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        p.on("pageerror", lambda e: print("pageerror:", e))
        p.goto(f"http://127.0.0.1:{PORT}/auto.html?s=_script.json&pr={pr}&aa=1")
        p.wait_for_function("window.ready===true", timeout=60000)
        dur = p.evaluate("window.DURATION")
        if mode == "preview":
            for t in [float(x) for x in sys.argv[3].split(",")]:
                p.evaluate("t=>window.render(t)", t)
                p.screenshot(path=f"prev_{t}.jpg", type="jpeg", quality=85)
                print("t", t)
        else:
            out = sys.argv[3]
            ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-",
                                   "-f", "lavfi", "-t", f"{dur:.2f}", "-i", "anullsrc=r=44100:cl=stereo", "-shortest",
                                   "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-tune", "animation", "-pix_fmt", "yuv420p",
                                   "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
            t0 = time.time(); n = int(dur * 30)
            for i in range(n):
                p.evaluate("t=>window.render(t)", i / 30)
                ff.stdin.write(p.screenshot(type="jpeg", quality=90))
                if i % 150 == 0:
                    print("frame", i, "/", n, f"{time.time() - t0:.0f}s", flush=True)
            ff.stdin.close(); ff.wait()
            if ff.returncode:
                raise SystemExit("ffmpeg failed")
            print(f"DONE {out} {dur:.1f}s in {time.time() - t0:.0f}s")
        b.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
