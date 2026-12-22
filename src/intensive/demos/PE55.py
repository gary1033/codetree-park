"""PE55　以固定的教學字串做靜態分析，不用 exec 或 eval。"""
import ast
import dis
from types import CodeType


class Calls(ast.NodeVisitor):
    def __init__(self):
        self.positions = []

    def visit_Call(self, node):
        if isinstance(node.func, ast.Name) and node.func.id == "print":
            self.positions.append((node.lineno, node.col_offset))
        self.generic_visit(node)


cases = [
    ('s = "print(1)"', 0), ("# print(2)", 0),
    ("obj.print(3)", 0), ("show = print\nshow(4)", 0),
    ("print(print(3))", 2), ("print(", None),
    ("if False:\n    print(5)", 1),
]
for source, count in cases:
    try:
        tree = ast.parse(source)
    except SyntaxError as exc:
        print("語法錯誤在第", exc.lineno, "行")
        assert count is None
        continue
    visitor = Calls()
    visitor.visit(tree)
    print(repr(source), visitor.positions)
    assert len(visitor.positions) == count

sample = "def add_one(n):\n    return n + 1"
module = compile(sample, "demo.py", "exec")
function = next(x for x in module.co_consts if isinstance(x, CodeType))
print("函式指令", [ins.opname for ins in dis.get_instructions(function)])
