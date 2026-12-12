#!/usr/bin/env python3
"""リール1本を作る: テーマ選び → 台本(Haiku) → 検品 → 描画 → Storageへ → ig_reels に記録。
投稿はしない（投稿は SalonRink 側の soccer-ig 関数が、承認フラグを見て行う）。

必要な環境変数: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY
"""
import json, os, random, re, sys, urllib.request, uuid
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from render_reel import render  # noqa: E402

SB = os.environ["SUPABASE_URL"].rstrip("/")
SRK = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
AK = os.environ["ANTHROPIC_API_KEY"]
MODEL = "claude-haiku-4-5-20251001"
BUCKET = "life-posts"
HASHTAGS = "#少年サッカー #ジュニアサッカー #サッカー練習 #ジュニアユース #サッカー上達"
BANNED = ["絶対", "必ず", "確実", "No.1", "日本一", "最強", "100%", "プロになれる", "保証"]


def http(method, url, body=None, headers=None, raw=False):
    data = body if (raw or body is None) else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    with urllib.request.urlopen(req, timeout=120) as r:
        t = r.read()
        return json.loads(t) if t and not raw else t


def sb_headers(extra=None):
    h = {"apikey": SRK, "Authorization": f"Bearer {SRK}", "Content-Type": "application/json"}
    h.update(extra or {})
    return h


def pick_topic():
    topics = json.loads((HERE / "topics.json").read_text())
    recent = http("GET", f"{SB}/rest/v1/ig_reels?select=topic_id&status=neq.failed&order=created_at.desc&limit=30", headers=sb_headers())
    used = [r["topic_id"] for r in recent]
    fresh = [t for t in topics if t["id"] not in used]
    return random.choice(fresh or topics)


PROMPT = """あなたは少年サッカー（小学生〜中学生）のコーチ経験がある解説者です。
Instagramリール用の「上から見たピッチの図解アニメ」の台本を、JSONだけで出力してください。

テーマ: {topic}
対象ポジション: {position}

ルール:
- 読者は小学4年〜中学2年の選手と保護者。やさしい言葉で、1つのことだけを伝える。
- 構成: steps は3〜4個。最初の1〜2個は "NG"（よくある失敗）、残りは "OK"（正しいやり方）。
- 座標は x,y とも 0〜100。y=0 が攻める側の相手ゴール、y=100 がハーフウェーライン。
- 味方は team "us"（背番号を label に1〜2文字）、相手は team "them"（label は空）。1ステップの人数は2〜7人。
- 同じ選手は全ステップで同じ id。前のステップから自然に動く位置にする。
- 主役の選手は "hl": true。ball はボールを持つ選手のすぐ近く。
- arrows: type は "run"（走る）か "pass"（パス）。from/to は座標。1ステップ0〜2本。
- 文字数: hook 20字以内（問いかけで、見た人が「自分のことだ」と思う一言）、title 12字以内、各 caption 30字以内、points は3つで各12字以内。
- 実在の選手名・チーム名・人名は書かない。「絶対」「必ず」「確実」「最強」などの断定はしない。
- caption_text: 投稿本文。1行目は hook と同じ問いかけ、そのあと3〜6行でポイントを説明、最後に「保存して次の練習で試そう」。ハッシュタグは書かない。200〜400字。

出力形式（このキーだけ。前後に文章やコードブロック記号を付けない）:
{example}
"""


def gen_script(t, feedback=""):
    ex = json.loads((HERE / "example.json").read_text())
    ex["caption_text"] = "2対1なのに、なぜ取られる？\n\n…（本文）…\n\n保存して次の練習で試そう"
    msg = PROMPT.format(topic=t["topic"], position=t["position"], example=json.dumps(ex, ensure_ascii=False))
    if feedback:
        msg += "\n\n前回の出力には次の問題がありました。直して出力し直してください:\n" + feedback
    r = http("POST", "https://api.anthropic.com/v1/messages",
             {"model": MODEL, "max_tokens": 3000, "messages": [{"role": "user", "content": msg}]},
             {"content-type": "application/json", "x-api-key": AK, "anthropic-version": "2023-06-01"})
    raw = "".join(c.get("text", "") for c in r.get("content", [])).strip()
    raw = re.sub(r"^```(json)?|```$", "", raw, flags=re.M).strip()
    return json.loads(raw[raw.find("{"): raw.rfind("}") + 1])


def lint(sc):
    errs = []
    def L(k, n):
        v = sc.get(k, "")
        if not isinstance(v, str) or not v.strip():
            errs.append(f"{k} が空")
        elif len(v) > n:
            errs.append(f"{k} が{len(v)}字（{n}字以内）")
    L("hook", 22); L("title", 14)
    steps = sc.get("steps") or []
    if not 3 <= len(steps) <= 4:
        errs.append(f"steps が{len(steps)}個（3〜4個）")
    tags = [s.get("tag") for s in steps]
    if "NG" not in tags or "OK" not in tags:
        errs.append("NG と OK の両方が必要")
    ids = None
    for i, s in enumerate(steps):
        c = s.get("caption", "")
        if not c or len(c) > 32:
            errs.append(f"steps[{i}].caption の文字数（{len(c)}字、32字以内）")
        ps = s.get("players") or []
        if not 2 <= len(ps) <= 8:
            errs.append(f"steps[{i}] の人数 {len(ps)}")
        for p in ps:
            if p.get("team") not in ("us", "them"):
                errs.append(f"steps[{i}] team が不正")
            for k in ("x", "y"):
                v = p.get(k)
                if not isinstance(v, (int, float)) or not 1 <= v <= 99:
                    errs.append(f"steps[{i}] {p.get('id')} の{k}={v}（1〜99）")
        cur = {p.get("id") for p in ps}
        if ids is not None and cur != ids:
            errs.append(f"steps[{i}] の選手idが前のステップと違う")
        ids = cur
        for a in s.get("arrows") or []:
            for k in ("from", "to"):
                v = a.get(k)
                if not (isinstance(v, list) and len(v) == 2 and all(isinstance(z, (int, float)) and 0 <= z <= 100 for z in v)):
                    errs.append(f"steps[{i}] 矢印の{k}が不正")
            if a.get("type") not in ("run", "pass"):
                errs.append(f"steps[{i}] 矢印のtypeが不正")
        b = s.get("ball")
        if b is not None and not (isinstance(b, list) and len(b) == 2):
            errs.append(f"steps[{i}] ball が不正")
    pts = sc.get("points") or []
    if len(pts) != 3 or any(len(p) > 13 for p in pts):
        errs.append("points は3つ・各13字以内")
    cap = sc.get("caption_text", "")
    if not 120 <= len(cap) <= 600:
        errs.append(f"caption_text が{len(cap)}字（200〜400字）")
    text_all = json.dumps(sc, ensure_ascii=False)
    for w in BANNED:
        if w in text_all:
            errs.append(f"使わない言葉「{w}」がある")
    if re.search(r"https?://", cap):
        errs.append("本文にURLを書かない")
    return errs


def main():
    t = pick_topic()
    sc, errs, tries = None, ["未生成"], 0
    while errs and tries < 3:
        tries += 1
        try:
            sc = gen_script(t, "\n".join(errs) if sc else "")
            errs = lint(sc)
        except Exception as e:  # JSONが壊れているなど
            errs = [f"JSONとして読めない: {e}"]
    rid = str(uuid.uuid4())
    row = {"id": rid, "topic_id": t["id"], "position": t["position"], "title": (sc or {}).get("title"), "script": sc or {}, "lint": {"errors": errs, "tries": tries}}
    if errs:
        row.update(status="rejected", error="検品不合格: " + " / ".join(errs)[:900])
        http("POST", f"{SB}/rest/v1/ig_reels", row, sb_headers({"Prefer": "return=minimal"}))
        print("rejected:", errs); sys.exit(1)
    sc["tag"] = f"ポジション別のコツ｜{t['position']}"
    caption = sc["caption_text"].strip() + "\n\n" + HASHTAGS
    out = HERE / f"{rid}.mp4"
    secs = render(sc, str(out))
    path = f"reels/{rid}.mp4"
    http("POST", f"{SB}/storage/v1/object/{BUCKET}/{path}", out.read_bytes(),
         {"apikey": SRK, "Authorization": f"Bearer {SRK}", "Content-Type": "video/mp4", "x-upsert": "true"}, raw=True)
    row.update(script=sc, caption=caption, status="rendered", video_url=f"{SB}/storage/v1/object/public/{BUCKET}/{path}")
    http("POST", f"{SB}/rest/v1/ig_reels", row, sb_headers({"Prefer": "return=minimal"}))
    print(f"rendered {rid} {t['id']} {secs:.1f}s tries={tries}")


if __name__ == "__main__":
    main()
