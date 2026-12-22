"""PE04　只為已取得的資源登記清理工作。"""
from contextlib import contextmanager, ExitStack
from io import StringIO


@contextmanager
def resource(name, fail, released):
    if name == fail:
        raise OSError("無法取得 " + name)
    handle = StringIO(name)
    try:
        yield handle
    finally:
        handle.close()
        released.append(name)


for fail, expected in [("A", ""), ("C", "BA"), (None, "CBA")]:
    handles, released = [], []
    try:
        with ExitStack() as stack:
            for name in "ABC":
                obj = stack.enter_context(resource(name, fail, released))
                handles.append(obj)
            print("全部取得", [f.read() for f in handles])
    except OSError as error:
        print(error)
    print("關閉順序", released)
    assert "".join(released) == expected
    assert all(f.closed for f in handles)
