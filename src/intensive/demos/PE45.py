"""PE45　在新場景建立共用網格的 12 根柱，重跑只更新原本標記的物件。"""
from math import cos, sin, hypot, tau

import bpy

marker = "codetree_column_ring_v1"
scene = bpy.context.scene
n = 12


def column_mesh():
    # 以兩圈頂點建立八角柱，底面和頂面距離為 1。
    sides = 8
    vertices = [(0.22 * cos(tau*i/sides), 0.22 * sin(tau*i/sides), z)
                for z in (-0.5, 0.5) for i in range(sides)]
    faces = [tuple(reversed(range(sides))), tuple(range(sides, 2*sides))]
    for i in range(sides):
        j = (i + 1) % sides
        faces.append((i, j, j + sides, i + sides))
    mesh = bpy.data.meshes.new("CodeTree column")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def generate(radius, height):
    existing = {}
    for obj in scene.objects:
        if obj.get("generator") == marker:
            i = obj.get("column_number")
            if i not in range(n) or i in existing or obj.type != "MESH":
                raise ValueError("欄位、型別或索引衝突，停止更新")
            existing[i] = obj
    if existing and set(existing) != set(range(n)):
        raise ValueError("柱子數量有變，請先檢查場景")
    if not existing:
        collection = bpy.data.collections.new("CodeTree columns")
        scene.collection.children.link(collection)
        mesh = column_mesh()
        for i in range(n):
            obj = bpy.data.objects.new(f"Column {i:02}", mesh)
            obj["generator"] = marker
            obj["column_number"] = i
            collection.objects.link(obj)
            existing[i] = obj

    for i, obj in sorted(existing.items()):
        angle = tau * i / n
        obj.location = (radius * cos(angle), radius * sin(angle), height / 2)
        obj.scale.z = height
        print(i, tuple(round(v, 4) for v in obj.location))
        assert abs(hypot(obj.location.x, obj.location.y) - radius) < 1e-5
    assert len({obj.data.as_pointer() for obj in existing.values()}) == 1
    return [existing[i].as_pointer() for i in range(n)]


first = generate(5, 2)
second = generate(6, 3)
assert first == second
print("兩輪是相同的 12 根柱子，間隔角度", 360 / n)
