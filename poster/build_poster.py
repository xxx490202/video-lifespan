#!/usr/bin/env python3
"""生成「一个视频能热闹多久」分享二维码海报（1080×1440 设计稿，导出 2× PNG）。

- 二维码用 segno 生成（https://video-lifespan.pages.dev，纠错等级 H），直接嵌 SVG，不经过任何滤镜
- 手绘字体 HanziPenSC 按海报用字裁子集内嵌；Caveat 直接内嵌
- Clawd（耳机摇摆款）取 Clawd on Desk 官方 SVG，裁到角色实际占的范围
"""
import base64, pathlib, re, subprocess, sys, tempfile
import segno

HERE = pathlib.Path(__file__).resolve().parent
FONT_SRC = pathlib.Path.home() / "Library/Fonts" / "BL-HanziPen-Bold.otf"
CAVEAT_SRC = HERE.parent / "build" / "fonts" / "Caveat-400.woff2"
CLAWD_SRC = pathlib.Path("/Users/xx/Desktop/Design/clawdondesk/assets/svg/showcase/clawd-headphones-groove.svg")
URL = "https://video-lifespan.pages.dev"
OUT_PNG = HERE / "video-lifespan-poster.png"

# ---------- 二维码 ----------
qr = segno.make(URL, error="h")
qr_svg = qr.svg_inline(dark="#1B2634", light=None, border=0, omitsize=True, scale=1)
qr_svg = qr_svg.replace('class="segno"', 'class="segno" shape-rendering="crispEdges"')

# ---------- Clawd ----------
clawd = CLAWD_SRC.read_text(encoding="utf-8")
clawd = re.sub(r'<svg[^>]*>', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6.6 1.8 23.6 15.4" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">', clawd, count=1)
clawd = clawd.replace("</style>", "svg{overflow:visible}</style>", 1)

# ---------- 字体子集 ----------
TEXT_HANZI = (
    "数据新闻·交互版 一个视频能热闹多久 把一段秒的纸艺短片当成条刚投稿 站图表 三个人群网络 小时"
    "扫码看 扫我！ 条完整曲线 半衰期中位 头部视频 连成同一张网"
)
chars = "".join(sorted(set(TEXT_HANZI)))
FDIR = HERE / "fonts"; FDIR.mkdir(exist_ok=True)
hanzi_path = FDIR / "HanziPenSC-poster.woff2"
with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
    f.write(chars); txt = f.name
subprocess.run([sys.executable, "-m", "fontTools.subset", str(FONT_SRC), f"--text-file={txt}",
                "--flavor=woff2", "--layout-features=*", "--desubroutinize",
                f"--output-file={hanzi_path}"], check=True)
b64 = lambda p: base64.b64encode(pathlib.Path(p).read_bytes()).decode()
FONT_HANZI = "data:font/woff2;base64," + b64(hanzi_path)
FONT_CAVEAT = "data:font/woff2;base64," + b64(CAVEAT_SRC)

HTML = r"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<style>
@font-face{font-family:'HanziPenSC';src:url(__FONT_HANZI__) format('woff2');font-display:block}
@font-face{font-family:'Caveat';src:url(__FONT_CAVEAT__) format('woff2');font-weight:400 700;font-display:block}
:root{--paper:#F6F5F1;--ink:#1B2634;--ink2:#3C4A5A;--pencil:#6E6A62;--red:#E05252;--pink:#FB7299;
  --blue:#497AB7;--blue2:#7EB6D5;--blue3:#BDE2ED;--amber:#FCB567;--orange:#F27144;--yellow:#FEEAA1}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1440px;background:var(--paper);overflow:hidden}
body{font-family:'Caveat','HanziPenSC',cursive;color:var(--ink);-webkit-font-smoothing:antialiased}
.poster{position:relative;width:1080px;height:1440px;background:var(--paper);overflow:hidden}
.noise{position:absolute;inset:0;opacity:.30;pointer-events:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .12 0 0 0 0 .16 0 0 0 0 .22 0 0 0 .08 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E")}
.layer{position:absolute;inset:0;width:1080px;height:1440px;pointer-events:none}

/* 标题区 */
header{position:absolute;left:0;right:0;top:58px;text-align:center;z-index:3}
.kicker{display:inline-flex;align-items:center;gap:14px;font-size:31px;color:var(--pencil);letter-spacing:.12em}
.kicker:before,.kicker:after{content:'';width:38px;height:3px;background:var(--red);border-radius:3px}
h1{margin-top:12px;font-size:132px;line-height:1.02;font-weight:400;letter-spacing:.02em;color:var(--ink)}
h1 .hl{position:relative;display:inline-block;color:var(--red);white-space:nowrap}
h1 .hl svg{position:absolute;left:-6px;right:-6px;bottom:-14px;width:calc(100% + 12px);height:22px}
.sub{margin-top:30px;font-size:31px;color:var(--ink2);letter-spacing:.05em}
.sub b{font-weight:400;color:var(--ink)}

/* 二维码卡片 */
.qr-wrap{position:absolute;left:290px;top:498px;width:500px;height:560px;transform:rotate(-1.6deg);z-index:4}
.card-bg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.qr{position:absolute;left:40px;top:40px;width:420px;height:420px;background:#fff}
.qr svg{display:block;width:100%;height:100%}
.qr-cap{position:absolute;left:0;right:0;top:474px;text-align:center;font-size:31px;color:var(--pencil);letter-spacing:.02em}
.qr-cap b{font-family:'Caveat',cursive;font-weight:700;color:var(--ink);letter-spacing:.03em}

/* Clawd 与气泡 */
.clawd{position:absolute;left:794px;top:368px;width:252px;height:165px;transform:rotate(6deg);z-index:3}
.clawd svg{display:block;width:100%;height:100%;overflow:visible}
.bubble{position:absolute;left:898px;top:306px;z-index:7;transform:rotate(-6deg);background:#fff;border:3.2px solid var(--ink);
  border-radius:24px 24px 24px 6px;padding:1px 14px 6px;font-size:36px;color:var(--red);letter-spacing:.04em;white-space:nowrap;
  box-shadow:4px 5px 0 rgba(27,38,52,.14)}

/* 手写数据便签 */
.note{position:absolute;z-index:5;white-space:nowrap;line-height:1.18}
.note b{display:block;font-weight:400;font-size:34px;color:var(--ink);position:relative;z-index:1}
.note b i{font-style:normal;position:relative;z-index:1;padding:0 6px}
.note b em{position:absolute;left:-2px;right:-4px;top:6px;bottom:-3px;z-index:0;border-radius:8px;transform:skewX(-8deg)}
.note span{display:block;margin-top:6px;font-size:26px;color:var(--ink2);letter-spacing:.01em}
.note.blue{left:30px;top:652px;transform:rotate(-4deg)}
.note.blue em{background:var(--blue3)}
.note.amber{right:34px;top:892px;transform:rotate(3deg);text-align:right}
.note.amber em{background:var(--yellow)}

/* 底部 */
.url{position:absolute;left:0;right:0;top:1168px;text-align:center;z-index:5;font-family:'Caveat',cursive;font-weight:700;font-size:40px;color:var(--ink2);letter-spacing:.04em}
.foot{position:absolute;left:0;right:0;top:1238px;text-align:center;z-index:5}
.foot span{display:inline-block;font-family:'Caveat',cursive;font-weight:700;font-size:60px;line-height:1;letter-spacing:.02em;
  padding:8px 30px 14px;border:3px solid var(--ink);border-radius:22px;background:var(--paper)}
.foot b{color:var(--red);font-weight:700}
</style></head>
<body>
<div class="poster">
  <div class="noise"></div>
  <svg class="layer" id="defs" width="0" height="0">
    <defs>
      <filter id="rough" x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="rough2" x="-14%" y="-14%" width="128%" height="128%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
  </svg>

  <!-- 手绘装饰层：外框、云、小星星、箭头 -->
  <svg class="layer" id="doodles" viewBox="0 0 1080 1440">
    <rect x="26" y="26" width="1028" height="1388" rx="30" fill="none" stroke="#1B2634" stroke-opacity=".30" stroke-width="2.4" filter="url(#rough2)"/>
    <!-- 云 -->
    <g filter="url(#rough2)" fill="#fff" stroke="#1B2634" stroke-width="3" stroke-linejoin="round">
      <path transform="translate(58 580) scale(1.5)" d="M0 18 C-2 6 8 0 18 4 C22-8 42-10 48 2 C60-2 72 6 68 18 Z"/>
      <path transform="translate(872 616) scale(.95)" d="M0 18 C-2 6 8 0 18 4 C22-8 42-10 48 2 C60-2 72 6 68 18 Z"/>
    </g>
    <!-- 四角小星星 -->
    <g fill="#FCB567" stroke="#1B2634" stroke-width="2.4" stroke-linejoin="round" filter="url(#rough2)">
      <path transform="translate(142 190) scale(1.2)" d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z"/>
      <path transform="translate(952 286) scale(.85)" d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="#FEEAA1"/>
      <path transform="translate(104 478) scale(.8)" d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="#BDE2ED"/>
      <path transform="translate(1004 806) scale(1.05)" d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="#F27144"/>
      <path transform="translate(96 1092) scale(.8)" d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="#FCB567"/>
    </g>
    <g fill="none" stroke="#6E6A62" stroke-width="2.4" stroke-linecap="round" opacity=".75">
      <path d="M232 150 q7 -8 14 0"/><path d="M252 140 q6 -7 12 0"/>
      <path d="M76 1218 q8 -9 16 0"/><path d="M96 1208 q6 -7 12 0"/>
    </g>
    <!-- 从气泡指向二维码的手绘箭头 -->
    <g filter="url(#rough2)" fill="none" stroke="#E05252" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M868 398 C 846 432 800 480 752 520"/>
      <path d="M770 512 L750 523 L762 502"/>
    </g>
  </svg>

  <header>
    <div class="kicker">数据新闻 · 交互版</div>
    <h1>一个视频<br>能热闹<span class="hl">多久<svg viewBox="0 0 140 14" preserveAspectRatio="none"><path d="M4 9 C 26 3, 50 12, 76 7 S 118 4, 136 8" fill="none" stroke="#E05252" stroke-width="3.4" stroke-linecap="round"/></svg></span></h1>
    <p class="sub"><b>20 秒纸艺短片</b> · 12 站图表 · 168 小时</p>
  </header>

  <div class="note blue"><b><em></em><i>929 条完整曲线</i></b><span>半衰期中位 13.0 小时</span></div>
  <div class="note amber"><b><em></em><i>714 条头部视频</i></b><span>97.2% 连成同一张网</span></div>

  <div class="qr-wrap">
    <svg class="card-bg" viewBox="0 0 500 560" preserveAspectRatio="none">
      <rect x="9" y="11" width="482" height="540" rx="42" fill="none" stroke="#1B2634" stroke-opacity=".22" stroke-width="3"/>
      <rect x="4" y="4" width="492" height="552" rx="40" fill="#FFFFFF" stroke="#1B2634" stroke-width="4" filter="url(#rough)"/>
    </svg>
    <div class="qr">__QR__</div>
    <div class="qr-cap">扫码看 · <b>video-lifespan.pages.dev</b></div>
  </div>

  <div class="bubble">扫我！</div>
  <div class="clawd">__CLAWD__</div>

  <div class="url">video-lifespan.pages.dev</div>
  <div class="foot"><span>xyc <b>design</b></span></div>
</div>
</body></html>"""

html = (HTML.replace("__FONT_HANZI__", FONT_HANZI).replace("__FONT_CAVEAT__", FONT_CAVEAT)
            .replace("__QR__", qr_svg).replace("__CLAWD__", clawd))
out_html = HERE / "poster.html"
out_html.write_text(html, encoding="utf-8")
print("wrote", out_html, f"{out_html.stat().st_size/1024:.0f} KB")

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1080, "height": 1440}, device_scale_factor=2)
    pg = ctx.new_page()
    pg.goto(out_html.as_uri()); pg.wait_for_timeout(1200)
    pg.evaluate("document.fonts.ready")
    pg.screenshot(path=str(OUT_PNG), clip={"x": 0, "y": 0, "width": 1080, "height": 1440})
    b.close()
print("wrote", OUT_PNG, f"{OUT_PNG.stat().st_size/1024:.0f} KB")

# 用 OpenCV 解码校验二维码可扫
import cv2
img = cv2.imread(str(OUT_PNG))
data, pts, _ = cv2.QRCodeDetector().detectAndDecode(img)
print("QR decode:", repr(data), "OK" if data == URL else "MISMATCH")
