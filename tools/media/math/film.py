"""Preview or encode the math film using the local public math page."""
import argparse
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "checks"), str(ROOT / "src")]
from runner_check import pages
from maths.typesetting import assets

parser = argparse.ArgumentParser(description=__doc__)
mode = parser.add_mutually_exclusive_group()
mode.add_argument("--check", action="store_true", help="Validate in memory without writing frames or video")
mode.add_argument("--render", action="store_true", help="Encode the complete MP4 instead of preview images")
args = parser.parse_args()
if args.render:
    import imageio_ffmpeg

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

out = ROOT / ".artifacts" / "media" / "math"
if not args.check:
    out.mkdir(parents=True, exist_ok=True)
film = out / "math-study.mp4"
css, js = assets()
body = (
    Path(__file__)
    .with_name("film.html")
    .read_text(encoding="utf8")
    .replace("/*TEX*/", css)
    .replace("/*ENGINE*/", js)
)
fps = 30
timeline = []


def shot(n, row, copy, math, param, focus="", fill=0, limit=False, frames=120):
    data = dict(n=n, row=row, copy=copy, math=math, param=param, focus=focus, fill=fill, limit=limit)
    timeline.append((data, frames))


shot(0, 0, "輪心離地 12 公尺，半徑 10 公尺。3 號座艙從最高點出發，先把兩段高度加起來。", "12+10=22", 0, "result", frames=135)
shot(
    0,
    1,
    "一圈是 360 度，也就是兩倍圓周率的弧度。每 60 秒轉一圈，所以每秒轉 6 度。",
    r"\frac{360^\circ}{60\,\mathrm s}=6^\circ/\mathrm s",
    0,
    "equation",
    frames=135,
)
for i in range(1, 16):
    shot(0, 2, "慢慢往右拉時間滑桿。橘色刻度是座艙到地面的距離，看看它怎樣變化。", rf"{i}\times 6^\circ={i*6}^\circ", i, "mark", frames=7)
shot(
    0, 2, "15 秒轉過四分之一圈，座艙和圓心一樣高。程式算出的極小高度差來自浮點近似。", r"90^\circ+90^\circ=180^\circ", 15, "result", frames=115
)
for i in range(16, 31):
    shot(0, 2, "再過 15 秒，座艙會走到最下方。想一想，這時應該加上還是減去半徑？", rf"{i}\times 6^\circ={i*6}^\circ", i, "mark", frames=7)
shot(0, 2, "半圈後，座艙在輪心下方 10 公尺。從輪心的高度扣掉半徑，還離地 2 公尺。", r"12-10=2", 30, "result", frames=135)
shot(1, 0, "先看缺口在零的情況。只要輸入不是零，就能約去分母。圖上少了原點。", r"\frac{x^2}{x}=x,\quad x\ne0", 0, "equation", frames=140)
shot(1, 0, "在原點兩側各退一格。兩個輸入離零一樣遠，輸出也剛好離零一樣遠。", r"f(-1)=-1,\quad f(1)=1", 1, "mark", frames=100)
shot(1, 1, "把左右距離縮小。圖上的藍點和橘點一起往缺口靠近。", r"\lvert f(x)-0\rvert=\lvert x\rvert", 2, "mark", frames=90)
shot(1, 1, "圖上的點快要重疊時，右下角會放大缺口附近，讓你能看清它們的相對位置。", r"\lvert x\rvert=0.1", 3, "mark", frames=105)
shot(1, 2, "可以把距離縮得任意小。左右兩側都逼近零，所以極限是零。空心圈代表原式在零沒有定義。", r"\lim_{x\to 0}f(x)=0", 4, "fill", frames=140)
shot(
    1,
    2,
    "按「補點後」。只把原點的函數值定為零，兩側高度都不變。現在曲線就接起來了。",
    r"\widetilde f(0)=\lim_{x\to0}f(x)=0",
    4,
    "fill",
    1,
    frames=140,
)
shot(
    2,
    0,
    "起始長 2 公分、寬 1 公分。長每秒多 1 公分，寬每秒多 3 公分。先看經過一秒的圖形。",
    r"u=2,\quad v=1,\quad h=1",
    0,
    "mark",
    frames=150,
)
shot(2, 1, "把新面積扣掉原面積。藍色和綠色兩條邊帶多出 1 和 6，右上方橘色多出 3。", r"\Delta A=1+6+3=10", 0, "equation", frames=135)
shot(2, 2, "時間縮成半秒。右上角的兩條邊各縮成一半，面積只剩原來的四分之一。", r"3h^2=3(0.5)^2=0.75", 1, "mark", frames=135)
shot(2, 2, "把角落面積除以時間，剩下 3 倍的時間間隔。現在角落每秒只貢獻 0.3。", r"\frac{3h^2}{h}=3h=0.3", 2, "mark", frames=135)
shot(2, 2, "時間縮到百分之一秒。兩條邊帶每秒仍增加 1 和 6，角落每秒只增加 0.03。", r"1+6+0.03=7.03", 3, "mark", frames=135)
shot(
    2,
    2,
    "間隔趨近零，角落每秒的貢獻也趨近零。只留下兩條邊帶，這就是乘積法則。",
    r"A^\prime=u^\prime v+uv^\prime=1+6=7",
    3,
    "result",
    limit=True,
    frames=165,
)
print("duration", sum(weight for _, weight in timeline) / fps, "seconds", len(timeline), "keyframes")
meta = out / "math-study.ffmeta"
meta_lines = [";FFMETADATA1", "title=數學島圖解教室｜摩天輪、極限與乘積法則", "artist=CodeTree"]
base_t = 0
for i, title in enumerate(["摩天輪的角度與高度", "極限與連續延伸", "面積成長率與乘積法則"]):
    end_t = base_t + sum(weight for row, weight in timeline if row["n"] == i)
    meta_lines += ["[CHAPTER]", "TIMEBASE=1/30", f"START={base_t}", f"END={end_t}", f"title={title}"]
    print(title, round(base_t / fps, 2), round(end_t / fps, 2))
    base_t = end_t
if not args.check:
    meta.write_text("\n".join(meta_lines) + "\n", encoding="utf8", newline="\n")
with pages(False) as base, sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport=dict(width=1920, height=1080), reduced_motion="reduce", device_scale_factor=1)
    errors = []
    p.route(
        base + "film.html",
        lambda r: r.fulfill(status=200, body=body, content_type="text/html; charset=utf-8"),
    )
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(base + "film.html")
    proc = None
    if args.render:
        cmd = [
            ffmpeg,
            "-loglevel",
            "error",
            "-f",
            "image2pipe",
            "-c:v",
            "mjpeg",
            "-framerate",
            str(fps),
            "-i",
            "pipe:0",
            "-f",
            "ffmetadata",
            "-i",
            str(meta),
            "-map",
            "0:v",
            "-map_metadata",
            "1",
            "-map_chapters",
            "1",
            "-vf",
            "scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p",
            "-an",
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-crf",
            "15",
            "-threads",
            "3",
            "-colorspace",
            "bt709",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-movflags",
            "+faststart",
            "-y",
            str(film),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    active = None
    try:
        for idx, (data, weight) in enumerate(timeline):
            if active != data["n"]:
                active = data["n"]
                print("scene", active + 1, p.evaluate("n=>prepare(n)", active))
            a = p.evaluate("data=>render(data)", data)
            assert not errors, errors
            if weight >= 90:
                print(idx, a, flush=True)
            if not args.check and (args.render or weight >= 90):
                shot = p.screenshot(type="jpeg", quality=97)
                if weight >= 90:
                    (out / f"lesson-{idx}.jpg").write_bytes(shot)
                if args.render:
                    for j in range(weight):
                        proc.stdin.write(shot)
    finally:
        if proc:
            proc.stdin.close()
            assert proc.wait() == 0
    b.close()
print("Verified math film." if args.check else (film if args.render else out))
