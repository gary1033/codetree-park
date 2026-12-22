"""PE20　用記憶體中的合成文件示範頁碼、索引和複核。"""
from io import BytesIO
from PIL import Image
from pypdf import PdfReader
from pypdf.errors import PdfReadError
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas


def document():
    data = BytesIO()
    pdf = canvas.Canvas(data)
    pdf.drawString(50, 700, "Part one: Python practice")
    pdf.showPage()
    image = Image.new("RGB", (40, 30), color=(30, 100, 90))
    pdf.drawImage(ImageReader(image), 50, 650, 120, 90)
    pdf.showPage()
    pdf.drawString(50, 700, "Part three: Python summary")
    pdf.showPage()
    pdf.save()
    return data.getvalue()


def scan(name, data, term):
    reader = PdfReader(BytesIO(data))
    for number, page in enumerate(reader.pages, 1):
        try:
            text = (page.extract_text() or "").strip()
        except (PdfReadError, UnicodeError):
            yield name, number, "擷取失敗", ""
            continue
        at = text.find(term)
        if not text:
            yield name, number, "待複核", ""
        elif at < 0:
            yield name, number, "無命中", ""
        else:
            yield name, number, "命中", text[max(0, at-10):at+len(term)+10]


rows = []
for name, data in [("empty.pdf", b""), ("lesson.pdf", document())]:
    try:
        rows.extend(list(scan(name, data, "Python")))
    except PdfReadError:
        print(name, "檔案錯誤")
for row in rows:
    print(*row)
assert [(n, status) for _, n, status, _ in rows] == [(1, "命中"), (2, "待複核"), (3, "命中")]
