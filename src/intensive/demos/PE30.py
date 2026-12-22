"""PE30　以臺北附近的示意點比較平面距離和橢球測地線。"""
from math import hypot

from pyproj import CRS, Geod, Transformer

# 本例限定在北半球 120 至 126 度東經內的小範圍。
stations = {"起點": (121.50, 25.04), "A": (121.51, 25.04),
            "B": (121.50, 25.045), "C": (121.52, 25.06)}
local = CRS.from_epsg(32651)
print(local.name, local.axis_info[0].unit_name, local.area_of_use.bounds)
project = Transformer.from_crs(4326, local, always_xy=True)
unproject = Transformer.from_crs(local, 4326, always_xy=True)
earth = Geod(ellps="WGS84")
origin = stations["起點"]
x0, y0 = project.transform(*origin)
rows = []
for name, (lon, lat) in stations.items():
    x, y = project.transform(lon, lat)
    lon2, lat2 = unproject.transform(x, y)
    assert abs(lon - lon2) < 1e-6 and abs(lat - lat2) < 1e-6
    distance = hypot(x - x0, y - y0)
    _, _, geodesic = earth.inv(*origin, lon, lat)
    rows.append((distance, geodesic, name))

for distance, geodesic, name in sorted(rows):
    print(name, f"平面 {distance:.2f} 公尺，橢球 {geodesic:.2f} 公尺")
assert rows[0][0] == 0
assert [r[2] for r in sorted(rows)] == ["起點", "B", "A", "C"]
