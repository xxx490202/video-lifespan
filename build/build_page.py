#!/usr/bin/env python3
"""把 style.css / body.html / audio.js / app.js 合成自包含的 index.html。

内嵌内容：
- 手写字体（HanziPenSC 按用到的字裁子集 + Caveat）
- 灵感文件夹里 20 秒纸艺短片的逐帧绘制脚本（只截取画面部分，不含原页面的播放器外壳）
- 短片自带的 soundtrack.mp3（data URI）
- 竖屏取景关键帧 film_view.json
"""
import base64, json, pathlib, re, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
FONT_SRC = pathlib.Path.home() / "Library/Fonts" / "BL-HanziPen-Bold.otf"
CAVEAT_SRC = HERE.parent.parent / "数据新闻长图" / "assets" / "fonts" / "Caveat-400.woff2"
INSPIRATION = pathlib.Path("/Users/xx/Desktop/Design/Opendesign/灵感")
FDIR = HERE / "fonts"; FDIR.mkdir(exist_ok=True)

css = (HERE / "style.css").read_text(encoding="utf-8")
body_src = (HERE / "body.html").read_text(encoding="utf-8")
js = (HERE / "app.js").read_text(encoding="utf-8")
audio_js = (HERE / "audio.js").read_text(encoding="utf-8") if (HERE / "audio.js").exists() else ""

# ---- 20 秒纸艺短片：抽出逐帧绘制脚本（截到 GSAP 时间轴之前），包进独立作用域 ----
insp = (INSPIRATION / "index.html").read_text(encoding="utf-8", errors="ignore")
scripts = re.findall(r"<script[^>]*>([\s\S]*?)</script>", insp)
film = next(s for s in scripts if "function render(t)" in s and "What Can You Design?" in s)
cut = film.find("/* ---------- master timeline: the only clock ---------- */")
assert cut > 0, "film timeline marker not found"
film_head = film[:cut].replace("</script", "<\\/script")
film_js = (
    "(function(){\n" + film_head +
    "\nwindow.__film = { render: render, duration: CFG.duration, w: W, h: H };\n"
    "try{ document.fonts.load('10px Stack'); }catch(e){}\n})();"
)

# ---- 短片配乐（data URI） ----
mp3 = (INSPIRATION / "assets" / "soundtrack.mp3").read_bytes()
body = body_src.replace("__FILM_AUDIO__", "data:audio/mpeg;base64," + base64.b64encode(mp3).decode())

# ---- 桌边的 Clawd（Clawd on Desk 官方角色 SVG，自带 CSS 动效） ----
CLAWD_DIR = pathlib.Path("/Users/xx/Desktop/Design/clawdondesk/assets/svg")
def clawd_uri(name):
    return "data:image/svg+xml;base64," + base64.b64encode((CLAWD_DIR / name).read_bytes()).decode()
CLAWD_FILES = {
    "typing": "clawd-working-typing.svg", "juggling": "showcase/clawd-working-juggling.svg",
    "reading": "showcase/clawd-idle-reading.svg", "groove": "showcase/clawd-headphones-groove.svg",
    "wizard": "showcase/clawd-working-wizard.svg", "thinking": "showcase/clawd-working-thinking.svg",
    "shades": "clawd-shades.svg",
}
body = (body.replace("__CLAWD_TYPING__", clawd_uri("clawd-working-typing.svg"))
            .replace("__CLAWD_READING__", clawd_uri("showcase/clawd-idle-reading.svg"))
            .replace("__CLAWD_GROOVE__", clawd_uri("showcase/clawd-headphones-groove.svg")))
assert "/*__CLAWD_VARIANTS__*/null" in js, "clawd variants placeholder missing in app.js"
js = js.replace("/*__CLAWD_VARIANTS__*/null", json.dumps({k: clawd_uri(v) for k, v in CLAWD_FILES.items()}, separators=(",", ":")))

# ---- 竖屏取景关键帧 ----
view_path = HERE / "film_view.json"
view = json.loads(view_path.read_text(encoding="utf-8")) if view_path.exists() else {
    "duration": 20, "aspect": 0.9198, "bandBlend": 0.3, "bands": [],
    "keys": [[0, 960, 1080], [20, 960, 1080]]}
assert "/*__FILM_VIEW__*/null" in js, "film view placeholder missing in app.js"
js = js.replace("/*__FILM_VIEW__*/null", json.dumps(view, separators=(",", ":")))

# ---- 人群网络数据（t26 / t28 / t29 生成，见 make_networks.py） ----
net_path = HERE / "networks.json"
if not net_path.exists():
    subprocess.run([sys.executable, str(HERE / "make_networks.py")], check=True)
assert "/*__NET_DATA__*/null" in js, "net data placeholder missing in app.js"
js = js.replace("/*__NET_DATA__*/null", net_path.read_text(encoding="utf-8"))

# ---- 字体子集（以源码文本为准，不含 data URI） ----
chars = "".join(sorted(set(body_src + js + css + audio_js)))
with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
    f.write(chars); txt = f.name
hanzi = FDIR / "HanziPenSC-page.woff2"
subprocess.run([sys.executable, "-m", "fontTools.subset", str(FONT_SRC), f"--text-file={txt}",
                "--flavor=woff2", "--layout-features=*", "--desubroutinize",
                f"--output-file={hanzi}"], check=True)
caveat = FDIR / "Caveat-400.woff2"
if not caveat.exists():
    caveat.write_bytes(CAVEAT_SRC.read_bytes())

def uri(p): return "data:font/woff2;base64," + base64.b64encode(p.read_bytes()).decode()
css = css.replace("__FONT_HANZI__", uri(hanzi)).replace("__FONT_CAVEAT__", uri(caveat))


html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#F6F5F1">
<title>一个视频能热闹多久 · 交互版</title>
<style>
{css}
</style>
</head>
<body>
{body}
<script>
{film_js}
</script>
<script>
{audio_js}
</script>
<script>
{js}
</script>
</body>
</html>
"""
out = ROOT / "index.html"
out.write_text(html, encoding="utf-8")
print(f"wrote {out} ({out.stat().st_size/1024:.0f} KB), hanzi subset {hanzi.stat().st_size/1024:.0f} KB, glyphs requested {len(set(chars))}, film view keys {len(view.get('keys', []))}")
