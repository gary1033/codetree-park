"""P13　入列時登記前驅，第一次到達就是最少邊數。"""
from collections import deque


def search(edges, start):
    previous = {start: None}
    todo = deque([start])
    while todo:
        node = todo.popleft()
        for other in edges.get(node, []):
            if other not in previous:
                previous[other] = node
                todo.append(other)
    return previous


def restore(previous, goal):
    if goal not in previous:
        return None
    path = []
    while goal is not None:
        path.append(goal)
        goal = previous[goal]
    return path[::-1]


for neighbors in [["B", "C"], ["C", "B"]]:
    graph = {"A": neighbors, "B": ["D"], "C": ["D"], "D": []}
    prev = search(graph, "A")
    route = restore(prev, "D")
    print("前驅", prev, "路徑", route)
    assert len(route) - 1 == 2
    assert all(b in graph[a] for a, b in zip(route, route[1:]))
    assert restore(search(graph, "D"), "A") is None
    assert restore(prev, "A") == ["A"]
