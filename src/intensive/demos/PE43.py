"""PE43　星夜收集。左右鍵控制籃子，R 重新開始，Esc 結束。"""
from dataclasses import dataclass, field
from math import cos, sin, tau
import sys

WIDTH, HEIGHT = 640, 400
STEP = 1 / 120
SPEED = 240
BASKET_Y = 350


@dataclass
class World:
    x: float = WIDTH / 2
    ticks: int = 0
    score: int = 0
    stars: list = field(default_factory=list)


def touch(basket, x, y):
    # 籃子半寬 36，高度 16。星星用 16 × 16 的小方框近似。
    return abs(basket - x) <= 44 and abs(BASKET_Y - y) <= 16


def advance(world, direction):
    world.x = min(WIDTH-36, max(36, world.x + direction * SPEED * STEP))
    if world.ticks % 90 == 0:
        lane = (world.ticks // 90 * 137 + 290) % 580
        world.stars.append((30 + lane, -10, 0))
    keep = []
    for x, y, v in world.stars:
        v += 210 * STEP
        y += v * STEP
        if touch(world.x, x, y):
            world.score += 1
        elif y < HEIGHT + 10:
            keep.append((x, y, v))
    world.stars = keep  # 接到的星星不再參與下一步。
    world.ticks += 1


def replay(fps):
    world = World()
    # 測試固定的輸入序列。用整數步數排定每個畫面的模擬量。
    assert 120 % fps == 0
    for _ in range(4 * fps):
        for _ in range(120 // fps):
            direction = 1 if 240 <= world.ticks < 300 else 0
            advance(world, direction)
    return world


def check():
    a = replay(30)
    assert a == replay(120) == replay(30)
    assert (a.ticks, a.x, a.score) == (480, 440, 2)
    single = World(ticks=1, stars=[(320, BASKET_Y, 0)])
    advance(single, 0)
    advance(single, 0)
    assert single.score == 1 and not single.stars
    print("重播一致，步數", a.ticks, "位置", a.x, "得分", a.score)


def play():
    import pygame as pg
    pg.display.init()
    pg.font.init()
    screen = pg.display.set_mode((WIDTH, HEIGHT))
    pg.display.set_caption("Night Catch")
    clock = pg.time.Clock()
    font = pg.font.Font(None, 30)
    world, accumulated = World(), 0.0
    while True:
        elapsed = min(clock.tick(60) / 1000, 0.1)
        for event in pg.event.get():
            if event.type == pg.QUIT or (event.type == pg.KEYDOWN and event.key == pg.K_ESCAPE):
                pg.quit()
                return
            if event.type == pg.KEYDOWN and event.key == pg.K_r:
                world, accumulated = World(), 0.0
        keys = pg.key.get_pressed()
        direction = int(keys[pg.K_RIGHT]) - int(keys[pg.K_LEFT])
        accumulated += elapsed
        while accumulated >= STEP:
            advance(world, direction)
            accumulated -= STEP
        screen.fill("#101931")
        for i in range(36):
            pg.draw.circle(screen, "#4f688a", ((i * 197) % WIDTH, (i * 97) % HEIGHT), 1)
        for x, y, _ in world.stars:
            points = []
            for i in range(10):
                angle = tau * (i / 10 - 0.25)
                r = 5 if i % 2 else 10
                points.append((x + r*cos(angle), y + r*sin(angle)))
            pg.draw.polygon(screen, "#ffda71", points)
        pg.draw.rect(screen, "#7fdfcb", (world.x - 36, BASKET_Y - 8, 72, 16), border_radius=7)
        screen.blit(font.render(f"Stars  {world.score}", True, "#f4f9ff"), (20, 18))
        pg.display.flip()


if __name__ == "__main__":
    check()
    if "--test" not in sys.argv:
        play()
