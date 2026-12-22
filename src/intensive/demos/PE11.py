"""PE11　HTTPX 只連到記憶體內的替身，不會發出網路請求。"""
import json

import httpx


def fetch_title(client, book_id):
    try:
        response = client.get(f"/books/{book_id}")
    except httpx.TimeoutException:
        return "TIMEOUT"
    if response.status_code == 404:
        return "NOT_FOUND"
    if response.status_code != 200:
        return "HTTP_ERROR"
    try:
        data = response.json()
    except json.JSONDecodeError:
        return "BAD_JSON"
    title = data.get("title") if isinstance(data, dict) else None
    if not isinstance(title, str) or not title.strip():
        return "BAD_FIELD"
    return title.strip()


def main():
    calls = []

    def handler(request):
        calls.append((request.method, request.url.path))
        if request.url.path == "/books/5":
            raise httpx.ConnectTimeout("測試逾時", request=request)
        return {
            "/books/1": httpx.Response(200, json={"title": " Dune "}),
            "/books/2": httpx.Response(404),
            "/books/3": httpx.Response(200, json={}),
            "/books/4": httpx.Response(200, text="{"),
            "/books/6": httpx.Response(503),
        }[request.url.path]

    expected = ["Dune", "NOT_FOUND", "BAD_FIELD", "BAD_JSON", "TIMEOUT", "HTTP_ERROR"]
    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport, base_url="https://example.invalid") as client:
        for key, answer in enumerate(expected, 1):
            result = fetch_title(client, key)
            print(key, result)
            assert result == answer
    assert calls == [("GET", f"/books/{i}") for i in range(1, 7)]


if __name__ == "__main__":
    main()
