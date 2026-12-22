"""PE08　最後一次失敗後不應多等，也不能吞掉真正的原因。"""
from unittest.mock import Mock


def fetch(read, pause, attempts=3):
    if attempts < 1:
        raise ValueError("至少嘗試一次")
    for i in range(attempts):
        try:
            return read()
        except TimeoutError:
            if i + 1 == attempts:
                raise
            pause(2 ** i)


tests = [
    (["ok"], "ok", 1, 0),
    ([TimeoutError(), "ok"], "ok", 2, 1),
    ([ValueError("格式錯")], "格式錯", 1, 0),
    ([TimeoutError(str(i)) for i in (1, 2, 3)], "3", 3, 2),
]
for effects, expected, reads, waits in tests:
    read, pause = Mock(side_effect=effects), Mock()
    try:
        result = fetch(read, pause)
    except (ValueError, TimeoutError) as error:
        result = str(error)
    print("結果", result, "讀取", read.call_count, "等待", pause.call_count)
    assert (result, read.call_count, pause.call_count) == (expected, reads, waits)
    assert [c.args[0] for c in pause.call_args_list] == [1, 2][:waits]
