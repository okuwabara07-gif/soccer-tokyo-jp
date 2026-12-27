#!/usr/bin/env python3
"""リール1本を描画する: 検品済みの台本を受け取る → 3Dで描画（position-videos/auto.html） → Storageへ → ig_reels(status=rendered) に記録。
台本づくりと投稿は SalonRink 側の soccer-ig-reel 関数が行う。

必要な環境変数: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
"""
import json, os, sys, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import subprocess  # noqa: E402
RENDER3D = HERE.parent / "position-videos" / "render_auto.py"  # 3D（既存のポジション別動画と同じ見た目）

SB = os.environ["SUPABASE_URL"].rstrip("/")
SRK = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
BUCKET = "ig-reels"  # 公開バケット（video/mp4・50MBまで）


def http(method, url, body=None, headers=None, raw=False):
    data = body if (raw or body is None) else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method=method, headers={"User-Agent": "soccer-selection-reel/1.0", **(headers or {})})
    with urllib.request.urlopen(req, timeout=120) as r:
        t = r.read()
        return json.loads(t) if t and not raw else t


def sb_headers(extra=None):
    h = {"apikey": SRK, "Authorization": f"Bearer {SRK}", "Content-Type": "application/json"}
    h.update(extra or {})
    return h


NEXT = "https://fmpmgilgvvfezursmyic.supabase.co/functions/v1/soccer-ig-reel?action=next_script"


def main():
    # 台本は SalonRink 側（soccer-ig-reel）で Haiku が作って検品済み。ここでは受け取って描画するだけ。
    nx = http("GET", NEXT)
    if not nx.get("id"):
        print("台本の待ちなし"); return False
    rid, sc = nx["id"], nx["script"]
    out = HERE / f"{rid}.mp4"
    src = HERE / f"{rid}.json"
    src.write_text(json.dumps(sc, ensure_ascii=False))
    subprocess.run([sys.executable, str(RENDER3D), str(src), "full", str(out)], check=True)
    secs = 0.0
    path = f"{rid}.mp4"
    http("POST", f"{SB}/storage/v1/object/{BUCKET}/{path}", out.read_bytes(),
         {"apikey": SRK, "Authorization": f"Bearer {SRK}", "Content-Type": "video/mp4", "x-upsert": "true"}, raw=True)
    row = {"id": rid, "topic_id": sc.get("tag", ""), "position": sc.get("tag", "").split("｜")[-1], "title": sc.get("title"), "script": sc,
           "status": "rendered", "video_url": f"{SB}/storage/v1/object/public/{BUCKET}/{path}"}
    http("POST", f"{SB}/rest/v1/ig_reels?on_conflict=id", row, sb_headers({"Prefer": "return=minimal,resolution=merge-duplicates"}))  # 作り直し（表紙の修正など）も rendered に戻す
    print(f"rendered {rid} {secs:.1f}s")
    return True


if __name__ == "__main__":
    try:
        for _ in range(3):  # 1日3本に対応: 待っている台本を最大3本まで続けて描画する
            if not main():
                break
    except Exception:
        import traceback
        tb = traceback.format_exc()
        print(tb)
        try:  # Actions のログが見られなくても原因が分かるように、失敗をDBに残す
            import uuid
            http("POST", f"{SB}/rest/v1/ig_reels", {"id": str(uuid.uuid4()), "topic_id": "(error)", "script": {}, "status": "failed", "error": tb[-1800:]},
                 sb_headers({"Prefer": "return=minimal"}))
        finally:
            sys.exit(1)
