"""View the custom park assets at a fixed time with no remote requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'.artifacts/screenshots'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page(viewport={'width':1400,'height':1080},offline=True)
    page.set_content('<style>body{margin:0}canvas{width:1400px;height:1080px;image-rendering:pixelated}</style><canvas width="700" height="540"></canvas>')
    page.add_script_tag(path=str(root/'src'/'park-art.js'))
    page.evaluate("""()=>{
        let c=document.querySelector("canvas").getContext("2d");
        c.fillStyle='#66ddef';c.fillRect(0,0,700,540);c.imageSmoothingEnabled=false;
        for(let b=0;b<2;b++)ParkArt.island(!!b).draw(c,.8,5+b*350,0);
        for(let i=0;i<6;i++)ParkArt.island(i%2===1,i).draw(c,0.8,202*(i%3)+50,240+Math.floor(i/3)*148,.77)
    }""")
    page.screenshot(path=out/'atlas.png')
    browser.close()
