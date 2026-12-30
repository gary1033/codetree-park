"""Preview or encode the Python and C++ step-through film."""
import argparse
import json
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

from getfilm import LESSON, capture

parser = argparse.ArgumentParser(description=__doc__)
mode = parser.add_mutually_exclusive_group()
mode.add_argument("--check", action="store_true", help="Validate in memory without writing frames or video")
mode.add_argument("--render", action="store_true", help="Encode the complete MP4 instead of preview images")
args = parser.parse_args()
if args.render:
    import imageio_ffmpeg

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

out = LESSON.parent
site = out / "code-steps.html"
film = out / "code-steps.mp4"
if not args.check:
    out.mkdir(parents=True, exist_ok=True)
if LESSON.is_file():
    lesson = LESSON.read_text("utf8")
else:
    lesson = json.dumps(capture(), ensure_ascii=False)
    if not args.check:
        LESSON.write_text(lesson, encoding="utf8")
template = Path(__file__).with_name("film.html").read_text(encoding="utf8")
plan = template.replace("/*DATA*/null", lesson.replace("</", "<\\/"))
if not args.check:
    site.write_text(plan, encoding="utf8", newline="\n")
fps = 24
with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(
        viewport=dict(width=1536, height=864), device_scale_factor=1.25, reduced_motion="no-preference"
    )
    p.set_default_timeout(15000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    if args.check:
        p.set_content(plan)
    else:
        p.goto(site.as_uri())
    assert not errors, errors
    p.evaluate("document.fonts.ready")
    timeline = p.evaluate("steps")
    chapters = p.evaluate("chapters")
    duration = sum(round(row[2] * fps) for row in timeline)
    print("total", duration, round(duration / fps, 3), "seconds", len(timeline), "stops")
    if not args.render:
        for w in (320, 390, 768, 920, 1366):
            p.set_viewport_size(dict(width=w, height=780))
            for i in range(len(timeline)):
                result = p.evaluate(
                    """i=>{show(i);return [document.documentElement.scrollWidth-innerWidth,document.querySelector('#program').scrollWidth-document.querySelector('#program').clientWidth,document.querySelector('#source').scrollHeight-document.querySelector('#source').clientHeight]}""",
                    i,
                )
                if max(result) > 2:
                    print("narrow overflow", w, i, result)
            if not args.check and w == 390:
                p.screenshot(
                    path=out / "demo-mobile.png", scale="css", animations="disabled", full_page=True
                )
        p.set_viewport_size(dict(width=1536, height=864))
    p.evaluate("document.body.classList.add('movie')")
    meta = out / "demo.ffmeta"
    lines = [";FFMETADATA1", "title=一行程式，兩種結果｜CodeTree 逐行圖解教室", "artist=CodeTree"]
    start = 0
    for j, (title, key, desc) in enumerate(chapters):
        end = start + sum(round(row[2] * fps) for row in timeline if row[0] == j)
        lines.extend(["[CHAPTER]", f"TIMEBASE=1/{fps}", f"START={start}", f"END={end}", f"title={title}"])
        print(title, start / fps, end / fps)
        start = end
    if not args.check:
        meta.write_text("\n".join(lines) + "\n", encoding="utf8", newline="\n")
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
    try:
        for i, (_, step, sec, heading, content) in enumerate(timeline):
            result = p.evaluate(
                """i=>{
     show(i);
     const all=[...document.querySelectorAll('main,#source,#program,.line,.topic,#narration,#panes,article,#paper')];
     const bad=all.filter(e=>e.scrollHeight-e.clientHeight>2||e.scrollWidth-e.clientWidth>2).map(e=>e.id+' '+e.className+' '+e.scrollHeight+'/'+e.clientHeight+' '+e.scrollWidth+'/'+e.clientWidth);
     const points=Array.from(document.querySelectorAll('#paper svg text'));
     for(const e of points){let {x,y,width,height}=e.getBBox();if(x<0||x+width>660||y<0||y+height>398)bad.push(e.textContent)}
     window.animated=document.getAnimations();
     for(const a of animated){a.pause();a.currentTime=0}
     return [animated.length,bad,document.querySelector('.line.hot')?.textContent]
   }""",
                i,
            )
            if result[1] or not result[2]:
                print("problem", i, result)
            if args.render or args.check:
                assert not result[1] and result[2], result
            assert not errors, errors
            nframes = round(fps * sec)
            count = 16 if args.render and i else 1
            for j in range(count):
                p.evaluate(
                    "value=>{for(const a of animated)a.currentTime=value}",
                    1000 * j / fps if count > 1 else 800,
                )
                if args.render:
                    shot = p.screenshot(type="jpeg", quality=97)
                    proc.stdin.write(shot)
                elif not args.check and i in (0, 3, 4, 6, 9, 11, 14, 15, 16, 18):
                    p.screenshot(path=out / f"demo-{i}.png", scale="css")
            if proc:
                for _ in range(nframes - count):
                    proc.stdin.write(shot)
                print("encoded", i, heading, flush=True)
    finally:
        if proc:
            proc.stdin.close()
            assert proc.wait() == 0
    if not args.render:
        p.evaluate("document.body.classList.remove('movie')")
        p.locator("#play").click()
        assert p.locator("#play").text_content() == "暫停"
        p.locator("#play").click()
        assert p.locator("#play").text_content() == "播放"
        for j in range(4):
            p.locator("nav button").nth(j).click()
            assert p.locator("h1").text_content() == chapters[j][2]
            p.keyboard.press("ArrowRight")
            assert p.evaluate("steps[index][0]") == j
        print("chapter controls and offline mode", errors)
        assert not errors
    b.close()
print("Verified steps film." if args.check else (film if args.render else site))
