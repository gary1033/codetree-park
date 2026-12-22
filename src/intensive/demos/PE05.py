"""PE05　型別檢查器能看見 TYPE_CHECKING 裡的呼叫，Python 執行時會跳過。"""
from io import BytesIO, StringIO
from tempfile import TemporaryFile
from typing import Protocol, TYPE_CHECKING


class TextSink(Protocol):
    def write(self, value: str, /) -> int: ...


def emit(output: TextSink, message: str) -> int:
    return output.write(f"[{message}]\n")


buf = StringIO()
assert emit(buf, "貓") == 4
with TemporaryFile(mode="w+", encoding="utf-8", newline="") as file:
    assert emit(file, "貓") == 4
    file.seek(0)
    assert file.read() == buf.getvalue() == "[貓]\n"
print("內容", repr(buf.getvalue()), "字元數", len(buf.getvalue()))
if TYPE_CHECKING:
    emit(BytesIO(), "貓")  # 刻意的反例，試著只改這裡。
