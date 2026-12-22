"""PE13　用獨立的記憶體 SQLite 實測兩種 Django ORM 查詢。"""
import django
from django.conf import settings

settings.configure(
    DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
    INSTALLED_APPS=[],
    DEFAULT_AUTO_FIELD="django.db.models.AutoField",
)
django.setup()

from django.db import connection, models
from django.test.utils import CaptureQueriesContext


class Author(models.Model):
    name = models.CharField(max_length=32)

    class Meta:
        app_label = "shelf"


class Book(models.Model):
    title = models.CharField(max_length=32)
    author = models.ForeignKey(Author, on_delete=models.PROTECT)

    class Meta:
        app_label = "shelf"


def read_rows(count, joined):
    # 每次新建查詢，避免上一輪評估好的 QuerySet 影響測量。
    query = Book.objects.order_by("pk")
    if joined:
        query = query.select_related("author")
    with CaptureQueriesContext(connection) as logged:
        pairs = [(b.title, b.author.name) for b in query[:count]]
    return pairs, len(logged)


def main():
    # 僅為單檔示範在記憶體建表。持久化專案請使用遷移紀錄。
    with connection.schema_editor() as editor:
        editor.create_model(Author)
        editor.create_model(Book)
    li = Author.objects.create(name="Li")
    wu = Author.objects.create(name="Wu")
    for title, author in [("A", li), ("B", wu), ("C", li), ("D", li)]:
        Book.objects.create(title=title, author=author)
    for n in (1, 2, 4):
        before, slow = read_rows(n, False)
        after, fast = read_rows(n, True)
        print(n, before, "查詢次數", slow, fast)
        assert before == after and slow == 1 + n and fast == 1


if __name__ == "__main__":
    try:
        main()
    finally:
        connection.close()
