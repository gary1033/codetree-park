"""PE51　只接受非負票價，回傳費用與其中一條最便宜路線。"""
from heapq import heappop, heappush
import networkx as nx


def shortest(graph, source, goal):
    if any(price < 0 for edges in graph.values() for _, price in edges):
        raise ValueError("票價必須非負")
    dist, prev, heap = {source: 0}, {}, [(0, source)]
    while heap:
        cost, node = heappop(heap)
        if cost != dist[node]:
            continue
        if node == goal:
            route = [goal]
            while route[-1] != source:
                route.append(prev[route[-1]])
            return cost, route[::-1]
        for nxt, fare in graph[node]:
            new = cost + fare
            if new < dist.get(nxt, float("inf")):
                dist[nxt], prev[nxt] = new, node
                heappush(heap, (new, nxt))
    return None


for fare in [8, 5, 4]:
    network = {"A": [("C", fare), ("B", 2)], "B": [("C", 3)], "C": []}
    ref = nx.DiGraph()
    for node, edges in network.items():
        for nxt, price in edges:
            ref.add_edge(node, nxt, weight=price)
    assert nx.shortest_path_length(ref, "A", "C") == 1
    for start, end in [("A", "C"), ("C", "A"), ("B", "B")]:
        result = shortest(network, start, end)
        print("直達", fare, start, end, result)
        if not nx.has_path(ref, start, end):
            assert result is None
            continue
        cost, route = result
        assert route[0] == start and route[-1] == end
        assert cost == nx.shortest_path_length(ref, start, end, weight="weight")
        assert sum(ref[a][b]["weight"] for a, b in zip(route, route[1:])) == cost
