"""PE12　使用 FastAPI 的測試用戶端，不開啟對外服務。"""
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field, field_validator


class Book(BaseModel):
    id: int = Field(gt=0)
    title: str

    @field_validator("title")
    @classmethod
    def nonempty(cls, text: str) -> str:
        text = text.strip()
        if not text:
            raise ValueError("請提供非空書名")
        return text


def create_app() -> FastAPI:
    # 每次建立應用程式就取得一份獨立資料，供循序測試使用。
    app = FastAPI()
    books: dict[int, Book] = {}

    @app.post("/books", status_code=201)
    def add(book: Book) -> Book:
        if book.id in books:
            raise HTTPException(status_code=409, detail="id exists")
        books[book.id] = book
        return book

    @app.get("/books")
    def listing() -> list[Book]:
        return list(books.values())

    @app.get("/books/{key}")
    def get(key: int) -> Book:
        if key not in books:
            raise HTTPException(status_code=404, detail="not found")
        return books[key]

    return app


def test_catalog():
    with TestClient(create_app()) as client:
        assert client.get("/books").json() == []
        for key, title, status in [(1, " Dune ", 201), (1, "Solaris", 409),
                                   (2, " ", 422), (-1, "Bad", 422), (2, "Dune", 201)]:
            before = client.get("/books").json()
            response = client.post("/books", json={"id": key, "title": title})
            after = client.get("/books").json()
            print(key, repr(title), response.status_code, after)
            assert response.status_code == status
            if status == 201:
                assert len(after) == len(before) + 1
                assert client.get(f"/books/{key}").json() == {"id": key, "title": title.strip()}
            else:
                assert after == before
        assert client.get("/books/999").status_code == 404
        assert len(client.get("/books").json()) == 2


if __name__ == "__main__":
    test_catalog()
