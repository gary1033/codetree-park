"""Prepare CPython assets and compare them with the release, without modifying it."""
import json, hashlib, sys
import gzip, io, tarfile, zipfile, pathlib

base = pathlib.Path(sys.argv[1])
sources = pathlib.Path(sys.argv[2])
dest = base / "engine"
dest.mkdir(exist_ok=True)
manifest = json.loads(
    (pathlib.Path(__file__).resolve().parents[2] / "src/runtime/assets.json").read_text("utf-8")
)


def write(path, data):
    compressed = gzip.compress(data, compresslevel=9, mtime=0)
    identical = manifest[path + ".gz"]["sha256"] == hashlib.sha256(compressed).hexdigest()
    print(
        path,
        len(data),
        len(compressed),
        "matches pinned release" if identical else "different build: review before use",
    )
    (dest / (path + ".gz")).write_bytes(compressed)


def stdlib():
    files = io.BytesIO()
    exclude = "test tests __pycache__ idlelib tkinter turtledemo turtle.py ensurepip venv webbrowser.py antigravity.py pydoc_data ctypes lib2to3 multiprocessing curses msilib winreg.py distutils".split()
    with zipfile.ZipFile(files, "w") as pack, tarfile.open(sources / "Python-3.13.18.tar.xz") as source:
        prefix = "Python-3.13.18/Lib/"
        for f in source:
            if not f.name.startswith(prefix) or not f.name.endswith(".py"):
                continue
            name = f.name[len(prefix) :]
            if any(w in exclude for w in name.split("/")):
                continue
            content = source.extractfile(f).read()
            if name == "asyncio/selector_events.py":
                # Emscripten has no local socketpair. Keep the loop's wake-up
                # mechanism using two ends of a Worker-local pipe.
                marker = b"self._ssock, self._csock = socket.socketpair()"
                assert content.count(marker) == 1
                content = content.replace(
                    marker,
                    b"""# CodeTree wasm: os.pipe instead of a loopback socket.
        import os
        class PipeEnd:
            def __init__(self, fd):
                self.fd = fd
            def fileno(self):
                return self.fd
            def setblocking(self, flag):
                os.set_blocking(self.fd, flag)
            def recv(self, size):
                return os.read(self.fd, size)
            def send(self, data):
                return os.write(self.fd, data)
            def close(self):
                os.close(self.fd)
        self._ssock, self._csock = map(PipeEnd, os.pipe())""",
                )
            pack.writestr(zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)), content)
    write("python313.zip", files.getvalue())


stdlib()
for name in ("python", "pthread"):
    for ext in (".wasm", ".js"):
        data = (base / (name + ext)).read_bytes()
        if ext == ".js":
            data = (
                b'Object.defineProperty(globalThis,"WebSocket",{value:undefined,writable:false,configurable:false});\n'
                + data
            )
        write(name + ext, data)
