"""PE42　使用短回呼與 after_cancel，讓工作可中止也可重跑。"""
import tkinter as tk
from tkinter import ttk

TOTAL = 500
BATCH = 5


def advance(count):
    return min(TOTAL, count + BATCH)


class Preview:
    def __init__(self, root):
        self.root = root
        self.count = 0
        self.pending = None
        root.title("批次預覽")
        self.message = tk.StringVar(value="按開始執行，Esc 取消")
        ttk.Label(root, textvariable=self.message, width=36).pack(padx=16, pady=10)
        self.bar = ttk.Progressbar(root, maximum=TOTAL, length=280)
        self.bar.pack(pady=6)
        self.start_button = ttk.Button(root, text="開始／重跑", command=self.start)
        self.start_button.pack(pady=6)
        self.stop_button = ttk.Button(root, text="取消 (Esc)", command=self.stop)
        self.stop_button.pack(pady=6)
        root.bind("<Escape>", lambda event: self.stop())
        root.protocol("WM_DELETE_WINDOW", self.close)
        self.start_button.focus_set()

    def clear(self):
        if self.pending is not None:
            self.root.after_cancel(self.pending)
            self.pending = None

    def show(self, state):
        self.message.set(f"{state}　{self.count} / {TOTAL}")
        self.bar["value"] = self.count

    def start(self):
        self.clear()
        self.count = 0
        self.show("處理中")
        self.pending = self.root.after(30, self.tick)

    def tick(self):
        self.pending = None
        self.count = advance(self.count)
        if self.count == TOTAL:
            self.show("已完成")
        else:
            self.show("處理中")
            self.pending = self.root.after(30, self.tick)

    def stop(self):
        if self.pending is not None:
            self.clear()
            self.show("已取消")

    def close(self):
        self.clear()
        self.root.destroy()


if __name__ == "__main__":
    assert advance(TOTAL - 2) == TOTAL
    window = tk.Tk()
    app = Preview(window)
    window.mainloop()
