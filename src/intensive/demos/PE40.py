"""PE40　將固定的二元分類器表示為 ONNX 圖，核對同一批十筆資料。"""
from statistics import median
from time import perf_counter_ns

import numpy as np
import onnx
import onnxruntime as ort
from onnx import TensorProto, helper, numpy_helper

columns = ("hours", "attempts")
weights = np.array([[0.7], [-0.21]], dtype=np.float32)
bias = np.array([-0.2], dtype=np.float32)


def validate(names, rows):
    if names != columns or rows.dtype != np.float32 or rows.shape != (10, 2):
        raise ValueError("請核對欄名、次序、型別和形狀")
    if not np.isfinite(rows).all():
        raise ValueError("資料必須是有限數值")
    return rows


def reference(x):
    return 1 / (1 + np.exp(-(x @ weights + bias)))


def export():
    nodes = [
        helper.make_node("MatMul", ["x", "W"], ["product"]),
        helper.make_node("Add", ["product", "b"], ["logit"]),
        helper.make_node("Sigmoid", ["logit"], ["score"]),
    ]
    graph = helper.make_graph(
        nodes, "tiny",
        [helper.make_tensor_value_info("x", TensorProto.FLOAT, [None, 2])],
        [helper.make_tensor_value_info("score", TensorProto.FLOAT, [None, 1])],
        [numpy_helper.from_array(weights, name="W"), numpy_helper.from_array(bias, name="b")],
    )
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 17)], ir_version=9)
    onnx.checker.check_model(model)
    return model.SerializeToString()


data = np.array([[0, 2], [1, 5], [1, 3], [0.58, 1], [0.59, 1],
                 [1, 2], [2, 3], [1, 0], [3, 4], [4, 0]], dtype=np.float32)
validate(columns, data)
try:
    validate(columns[::-1], data[:, ::-1])
except ValueError as error:
    print("交換欄位時拒絕", error)
else:
    raise AssertionError("漏掉次序錯誤")

packed = export()
start = perf_counter_ns()
session = ort.InferenceSession(packed, providers=["CPUExecutionProvider"])
print("建立工作階段 ms", (perf_counter_ns() - start) / 1e6)


def inference(x):
    return session.run(["score"], {"x": x})[0]


a = reference(data).ravel()
start = perf_counter_ns()
b = inference(data).ravel()
print("第一次 ONNX 推論 ms", (perf_counter_ns() - start) / 1e6)
for i, (left, right) in enumerate(zip(a, b, strict=True)):
    print(i, f"{left:.7f} {right:.7f}", int(left >= 0.5), int(right >= 0.5))
print("最大絕對差", np.max(abs(a - b)), "排序", np.argsort(-b))
np.testing.assert_allclose(a, b, atol=1e-6, rtol=0)
np.testing.assert_array_equal(a >= 0.5, b >= 0.5)
np.testing.assert_array_equal(np.argsort(-a), np.argsort(-b))

for fn in (reference, inference):
    for _ in range(20):
        fn(data)
    times = []
    for _ in range(300):
        start = perf_counter_ns()
        fn(data)
        times.append((perf_counter_ns() - start) / 1000)
    print(fn.__name__, "每批微秒，中位數", median(times), "第 95 百分位", np.percentile(times, 95))
