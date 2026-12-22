"""PE33　將原圖、二值圖和保留的外接框並排畫出。"""
import cv2
import numpy as np
import matplotlib.pyplot as plt

base = np.zeros((40, 80), dtype=np.uint8)
base[10:30, 10:30] = 200
base[10:30, 50:70] = 180
dark = base // 2
noise = base.copy()
noise[3, 4] = 255
bridge = base.copy()
bridge[20, 30:50] = 160

fig, axes = plt.subplots(4, 3, figsize=(8, 6), layout="constrained")
for row, (name, image, expected) in enumerate([
    ("base", base, (2, 2)), ("dark", dark, (0, 0)),
    ("noise", noise, (3, 2)), ("bridge", bridge, (1, 1))
]):
    _, mask = cv2.threshold(image, 140, 255, cv2.THRESH_BINARY)
    count, labels, stats, centers = cv2.connectedComponentsWithStats(mask, connectivity=8)
    boxes = []
    canvas = np.repeat(image[..., None], 3, axis=2)
    for x, y, w, h, area in stats[1:]:  # 第 0 列屬於背景
        if area >= 10:
            boxes.append((int(x), int(y), int(w), int(h)))
            cv2.rectangle(canvas, (x, y), (x+w-1, y+h-1), (255, 80, 30), 1)
    print(name, "原始數量", count-1, "過濾後", len(boxes), "框", boxes)
    assert (count-1, len(boxes)) == expected
    if name in {"base", "noise"}:
        assert sorted(boxes) == [(10, 10, 20, 20), (50, 10, 20, 20)]
    for ax, picture, title in zip(axes[row], [image, mask, canvas],
                                  [name, "mask", "boxes"], strict=True):
        ax.imshow(picture, cmap="gray", vmin=0, vmax=255)
        ax.set_title(title)
        ax.axis("off")
if plt.get_backend().lower() == "agg":
    fig.canvas.draw()  # 在沒有圖形桌面的環境也完成一次繪製。
else:
    plt.show()
