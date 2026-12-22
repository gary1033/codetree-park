"""PE32　以 CPU 核對一次梯度，接著訓練一個兩層網路。"""
from io import BytesIO

import torch
from torch import nn

torch.manual_seed(2026)
torch.set_num_threads(1)
w = torch.tensor(4.0, requires_grad=True)
loss = (w * 2 - 4).square() / 2
loss.backward()
print("損失", loss.item(), "梯度", w.grad.item())
assert w.grad.item() == 8
with torch.no_grad():
    w -= 0.125 * w.grad
assert w.item() == 3


def net():
    return nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 2))


def points(n):
    # 在 (-1, -1) 和 (1, 1) 附近各取一群點。
    labels = torch.arange(n) % 2
    offsets = (2 * labels - 1).float().unsqueeze(1)
    return torch.randn(n, 2) * 0.85 + offsets, labels


train, y = points(16)
valid, truth = points(128)
model = net()
criterion = nn.CrossEntropyLoss()
optimizer = torch.optim.SGD(model.parameters(), lr=0.15)

for step in range(121):
    optimizer.zero_grad()
    batch_loss = criterion(model(train), y)
    if step in (0, 20, 60, 120):
        print("步數", step, "損失", round(batch_loss.item(), 5))
    batch_loss.backward()
    optimizer.step()

# 用記憶體緩衝區模擬權重檔，只載入自己剛剛存下的狀態。
buf = BytesIO()
torch.save(model.state_dict(), buf)
buf.seek(0)
copy = net()
copy.load_state_dict(torch.load(buf, map_location="cpu", weights_only=True))
model.eval()
copy.eval()
with torch.inference_mode():
    train_hits = (model(train).argmax(dim=1) == y).sum().item()
    result = model(valid)
    valid_hits = (result.argmax(dim=1) == truth).sum().item()
    print(f"訓練 {train_hits}/16，驗證 {valid_hits}/128")
    torch.testing.assert_close(result, copy(valid))
    print("還原權重後，128 筆驗證分數相符。")
