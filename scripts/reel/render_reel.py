#!/usr/bin/env python3
"""台本JSON → 縦型リールMP4（俯瞰ピッチの図解アニメ）。
使い方: python3 render_reel.py script.json out.mp4
"""
import json, math, re, subprocess, sys
import cairocffi as cairo

W, H, FPS = 1080, 1920, 30
FONT = "Noto Sans CJK JP"
C_BG = (0.06, 0.20, 0.13)
C_PITCH = (0.13, 0.47, 0.27)
C_LINE = (0.92, 0.97, 0.93)
C_US = (0.20, 0.55, 1.00)
C_THEM = (0.95, 0.30, 0.30)
C_YEL = (1.00, 0.83, 0.23)
C_WHITE = (1, 1, 1)
PX0, PY0, PX1, PY1 = 70, 430, 1010, 1470  # ピッチ描画範囲


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def P(x, y):  # 0-100座標 → 画面座標（上が相手ゴール）
    return PX0 + (PX1 - PX0) * x / 100.0, PY0 + (PY1 - PY0) * y / 100.0


def text(ctx, s, x, y, size, color=C_WHITE, align="left", weight=cairo.FONT_WEIGHT_BOLD, alpha=1.0):
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, weight)
    ctx.set_font_size(size)
    xb, yb, tw, th, xa, ya = ctx.text_extents(s)
    if align == "center":
        x -= xa / 2
    elif align == "right":
        x -= xa
    ctx.set_source_rgba(*color, alpha)
    ctx.move_to(x, y)
    ctx.show_text(s)


def wrap(s, n):
    """句読点・助詞の後で区切り、1行n文字以内に詰める（単語の途中で切らない）"""
    chunks = re.findall(r"[^、。！？]*[、。！？]?", s)
    parts = []
    for c in chunks:
        if not c:
            continue
        while len(c) > n:  # 長すぎる塊は助詞の後で切る
            cut = max((m.end() for m in re.finditer(r"(?<=[をにがはでとへのも])", c[:n])), default=n)
            parts.append(c[:cut]); c = c[cut:]
        parts.append(c)
    out, cur = [], ""
    for p in parts:
        if len(cur) + len(p) <= n:
            cur += p
        else:
            if cur:
                out.append(cur)
            cur = p
    if cur:
        out.append(cur)
    return out


def rrect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def pitch(ctx):
    ctx.set_source_rgb(*C_PITCH)
    ctx.rectangle(PX0, PY0, PX1 - PX0, PY1 - PY0); ctx.fill()
    # 芝のしま
    for i in range(8):
        if i % 2 == 0:
            ctx.set_source_rgba(1, 1, 1, 0.04)
            y = PY0 + (PY1 - PY0) * i / 8
            ctx.rectangle(PX0, y, PX1 - PX0, (PY1 - PY0) / 8); ctx.fill()
    ctx.set_source_rgb(*C_LINE); ctx.set_line_width(5)
    ctx.rectangle(PX0, PY0, PX1 - PX0, PY1 - PY0); ctx.stroke()
    # ペナルティエリア・ゴールエリア・ゴール
    for (x0, x1, y1) in [(20, 80, 17), (36, 64, 6)]:
        a, b = P(x0, 0); c, d = P(x1, y1)
        ctx.rectangle(a, b, c - a, d - b); ctx.stroke()
    a, b = P(44, 0); c, _ = P(56, 0)
    ctx.set_line_width(10); ctx.move_to(a, b - 4); ctx.line_to(c, b - 4); ctx.stroke()
    ctx.set_line_width(5)
    cx, cy = P(50, 100)
    ctx.arc(cx, cy, (PX1 - PX0) * 0.13, math.pi, 2 * math.pi); ctx.stroke()


def arrow(ctx, a, b, kind, prog):
    (x0, y0), (x1, y1) = P(*a), P(*b)
    if prog <= 0:
        return
    xe, ye = x0 + (x1 - x0) * prog, y0 + (y1 - y0) * prog
    col = C_YEL if kind == "pass" else C_WHITE
    ctx.set_source_rgb(*col); ctx.set_line_width(8)
    if kind == "run":
        ctx.set_dash([22, 16])
    ctx.move_to(x0, y0); ctx.line_to(xe, ye); ctx.stroke(); ctx.set_dash([])
    ang = math.atan2(ye - y0, xe - x0)
    hl = 34
    ctx.move_to(xe, ye)
    ctx.line_to(xe - hl * math.cos(ang - 0.45), ye - hl * math.sin(ang - 0.45))
    ctx.line_to(xe - hl * math.cos(ang + 0.45), ye - hl * math.sin(ang + 0.45))
    ctx.close_path(); ctx.fill()


def player(ctx, x, y, team, label, hl=False):
    px, py = P(x, y)
    if hl:
        ctx.set_source_rgba(*C_YEL, 0.35); ctx.arc(px, py, 58, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgb(*(C_US if team == "us" else C_THEM))
    ctx.arc(px, py, 34, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgb(*C_WHITE); ctx.set_line_width(4)
    ctx.arc(px, py, 34, 0, 2 * math.pi); ctx.stroke()
    if label:
        text(ctx, label, px, py + 13, 34, align="center")


def ball(ctx, x, y):
    px, py = P(x, y)
    ctx.set_source_rgb(1, 1, 1); ctx.arc(px, py, 16, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgb(0, 0, 0); ctx.set_line_width(3); ctx.arc(px, py, 16, 0, 2 * math.pi); ctx.stroke()


def header(ctx, s):
    lines = wrap(s, 13)[:2]
    y = 170 if len(lines) == 1 else 140
    for i, l in enumerate(lines):
        text(ctx, l, W / 2, y + i * 92, 74, align="center")


def footer(ctx):
    text(ctx, "soccer-selection.jp", W / 2, 1870, 34, color=(0.75, 0.88, 0.8), align="center")


def caption_box(ctx, s, alpha=1.0):
    lines = wrap(s, 16)[:3]
    h = 60 + 70 * len(lines)
    ctx.set_source_rgba(0, 0, 0, 0.55 * alpha); rrect(ctx, 60, 1530, W - 120, h, 24); ctx.fill()
    for i, l in enumerate(lines):
        text(ctx, l, W / 2, 1530 + 82 + i * 70, 52, align="center", alpha=alpha)


def lerp(a, b, t):
    return a + (b - a) * t


def build_timeline(sc):
    segs = [("hook", 2.6)]
    for i in range(len(sc["steps"])):
        segs.append(("step%d" % i, 3.8))
    segs += [("points", 5.0), ("cta", 2.6)]
    return segs


def draw(ctx, sc, seg, t, dur):
    ctx.set_source_rgb(*C_BG); ctx.paint()
    if seg == "hook":
        a = ease(t / 0.4)
        tg = sc.get("tag", "ポジション別のコツ")
        ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(38)
        pw = ctx.text_extents(tg)[4] + 80
        ctx.set_source_rgba(*C_YEL, a); rrect(ctx, W / 2 - pw / 2, 560, pw, 76, 38); ctx.fill()
        text(ctx, tg, W / 2, 612, 38, color=C_BG, align="center", alpha=a)
        for i, l in enumerate(wrap(sc["hook"], 10)[:4]):
            text(ctx, l, W / 2, 820 + i * 130, 104, align="center", alpha=a)
        footer(ctx); return
    if seg.startswith("step"):
        i = int(seg[4:]); st = sc["steps"][i]
        prev = sc["steps"][i - 1] if i > 0 else st
        header(ctx, sc["title"])
        pitch(ctx)
        mv = ease(t / 0.7)
        pp = {p["id"]: p for p in prev["players"]}
        for p in st["players"]:
            q = pp.get(p["id"], p)
            player(ctx, lerp(q["x"], p["x"], mv), lerp(q["y"], p["y"], mv), p["team"], p.get("label", ""), p.get("hl", False))
        if st.get("ball"):
            b0 = prev.get("ball") or st["ball"]
            ball(ctx, lerp(b0[0], st["ball"][0], mv), lerp(b0[1], st["ball"][1], mv))
        for k, ar in enumerate(st.get("arrows", [])):
            arrow(ctx, ar["from"], ar["to"], ar.get("type", "run"), ease((t - 0.8 - k * 0.35) / 0.8))
        tag = st.get("tag")
        if tag:
            col = (0.95, 0.3, 0.3) if tag == "NG" else (0.2, 0.75, 0.45)
            ctx.set_source_rgb(*col); rrect(ctx, 80, 300, 150, 76, 16); ctx.fill()
            text(ctx, tag, 155, 354, 48, align="center")
        caption_box(ctx, st["caption"], ease((t - 0.3) / 0.4))
        footer(ctx); return
    if seg == "points":
        text(ctx, "ポイントは3つ", W / 2, 420, 86, color=C_YEL, align="center")
        for k, pt in enumerate(sc["points"][:3]):
            a = ease((t - 0.3 - k * 0.7) / 0.5)
            y = 640 + k * 330
            ls = wrap(pt, 11)[:2]
            bh = 150 + 86 * (len(ls) - 1)
            ctx.set_source_rgba(1, 1, 1, 0.08 * a); rrect(ctx, 70, y - 75, W - 140, bh, 28); ctx.fill()
            text(ctx, "①②③"[k], 115, y + 28, 84, color=C_YEL, alpha=a)
            for j, l in enumerate(ls):
                text(ctx, l, 235, y + 24 + j * 86 - 43 * (len(ls) - 1), 68, alpha=a)
        footer(ctx); return
    if seg == "cta":
        a = ease(t / 0.4)
        text(ctx, sc.get("cta", "保存して練習前に見てね"), W / 2, 880, 78, align="center", alpha=a)
        text(ctx, "ジュニアユースのセレクション情報は", W / 2, 1060, 46, color=(0.8, 0.9, 0.84), align="center", alpha=a)
        text(ctx, "プロフィールのリンクから", W / 2, 1130, 46, color=(0.8, 0.9, 0.84), align="center", alpha=a)
        footer(ctx); return


def render(sc, out):
    segs = build_timeline(sc)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)
    total = sum(d for _, d in segs)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-f", "lavfi", "-t", f"{total:.2f}", "-i", "anullsrc=r=44100:cl=stereo",
                           "-shortest", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS),
                           "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for seg, dur in segs:
        n = int(round(dur * FPS))
        for f in range(n):
            draw(ctx, sc, seg, f / FPS, dur)
            surf.flush()
            ff.stdin.write(bytes(surf.get_data()))
    ff.stdin.close(); ff.wait()
    if ff.returncode:
        raise SystemExit("ffmpeg failed")
    return total


if __name__ == "__main__":
    sc = json.load(open(sys.argv[1]))
    print(f"{render(sc, sys.argv[2]):.1f}s")
