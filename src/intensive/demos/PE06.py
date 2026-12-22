"""PE06　檢查順序獨立的測試與三種格式錯誤。"""
import csv
import pytest


def read_table(path):
    with path.open(encoding="utf-8", newline="") as stream:
        rows = csv.reader(stream, delimiter="\t")
        header = next(rows, [])
        if not header:
            raise ValueError("空檔")
        if len(set(header)) != len(header):
            raise ValueError("欄名重複")
        return [dict(zip(header, row, strict=True)) for row in rows]


def test_a(tmp_path):
    path = tmp_path / "sample.tsv"
    assert not path.exists()
    path.write_text("id\tname\n1\t雲\n", encoding="utf-8")
    assert read_table(path) == [{"id": "1", "name": "雲"}]


def test_b(tmp_path):
    path = tmp_path / "sample.tsv"
    assert not path.exists()
    path.write_text("id\tname\n", encoding="utf-8")
    assert read_table(path) == []


@pytest.mark.parametrize("value, pattern", [
    ("", "空檔"),
    ("id\tid\n", "欄名重複"),
    ("id\tname\n1\n", "zip"),
], ids=["empty", "duplicate", "short-row"])
def test_bad(tmp_path, value, pattern):
    path = tmp_path / "sample.tsv"
    path.write_text(value, encoding="utf-8")
    with pytest.raises(ValueError, match=pattern):
        read_table(path)
