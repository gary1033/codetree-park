"""PE44　只計算訊號，不播放聲音，也不使用麥克風。"""
import numpy as np

fs, n = 8000, 800
t = np.arange(n) / fs
frequencies = np.fft.rfftfreq(n, d=1 / fs)


def tone(hz):
    return np.sin(2 * np.pi * hz * t)


def peak(signal):
    if np.sqrt(np.mean(signal ** 2)) < 1e-6:
        return None
    spectrum = np.abs(np.fft.rfft(signal * np.hanning(len(signal))))
    return float(frequencies[np.argmax(spectrum)])


for value in (220, 440, 443):
    result = peak(tone(value))
    print("合成頻率", value, "最大峰", result, "Hz")
    assert abs(result - value) <= fs / n
assert peak(np.zeros(n)) is None
print("靜音", peak(np.zeros(n)))
mixture = 0.2 * tone(220) + 0.8 * tone(440)
print("已知基頻 220 Hz，最大峰卻在", peak(mixture), "Hz")
assert peak(mixture) == 440
