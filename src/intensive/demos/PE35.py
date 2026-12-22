"""PE35　小型、確定性的走廊環境。索引 4 是終點，0 為左邊界。"""
import random

limit = 6
episodes = 100


def move(s, action):
    new = max(0, min(4, s + action))
    return new, 1.0 if new == 4 else -0.02, new == 4


def greedy(q, s):
    return max([-1, 1], key=lambda action: q[s, action])


def train(seed):
    rng = random.Random(seed)
    q = {(s, a): 0.0 for s in range(5) for a in [-1, 1]}
    for _ in range(180):
        s = 2
        for _ in range(limit):
            a = rng.choice([-1, 1]) if rng.random() < 0.25 else greedy(q, s)
            new, reward, terminal = move(s, a)
            # 步數上限屬於外部限制，唯有真正到站才把後續價值設成零。
            future = 0 if terminal else q[new, greedy(q, new)]
            q[s, a] += 0.4 * (reward + 0.9 * future - q[s, a])
            s = new
            if terminal:
                break
    return q


def evaluate(policy):
    hits = total_steps = 0
    for _ in range(episodes):
        s = 2
        for _ in range(limit):
            s, _, terminal = move(s, policy(s))
            total_steps += 1
            if terminal:
                hits += 1
                break
    return hits, episodes - hits, total_steps / episodes


print("種子　策略　成功　截斷　平均步數")
for seed in (3, 6, 9):
    table = train(seed)
    before = table.copy()
    test_rng = random.Random(seed + 100)
    print(seed, "隨機", *evaluate(lambda s: test_rng.choice([-1, 1])))
    print(seed, "學習", *evaluate(lambda s: greedy(table, s)))
    assert before == table
