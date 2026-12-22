"""PE47　用模擬時間區分登記的副本和可服務的副本。"""
def dispatch(nodes, tick):
    ready = [name for name, (version, start) in nodes.items() if start <= tick]
    if not ready:
        return "503"
    return "".join(ready[i % len(ready)] for i in range(6))


nodes = {"A": ("v1", 0), "B": ("v1", 0), "C": ("v1", 0)}
for tick in range(7):
    if tick == 1:
        nodes.pop("C")
        nodes["D"] = ("v2", tick + 2)
    if tick == 4:
        nodes["A"] = ("v2", tick + 1)
    if tick == 6:
        nodes = {name: (version, tick + 1) for name, (version, _) in nodes.items()}
    result = dispatch(nodes, tick)
    print("時間", tick, "副本版本與可用時刻", nodes, "分配", result)
    if tick in (1, 2):
        assert result == "ABABAB"
    if tick == 3:
        assert result == "ABDABD"
    if tick == 4:
        assert result == "BDBDBD"
    if tick == 6:
        assert result == "503"
