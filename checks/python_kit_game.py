import os,sys
from pathlib import Path
os.environ.update(SDL_VIDEODRIVER="dummy", SDL_AUDIODRIVER="dummy")
path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'src/intensive/demos'
sys.path.insert(0, str(path))
import pygame as pg
import PE43
PE43.check()
frames = 0
flip = pg.display.flip
def step():
    global frames
    frames += 1
    flip()
    if frames==22:
        pg.event.post(pg.event.Event(pg.KEYDOWN, key=pg.K_r))
    if frames==60:
        pg.event.post(pg.event.Event(pg.QUIT))
pg.display.flip=step
PE43.play()
print(frames)
