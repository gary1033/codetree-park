// 先預測，再執行。加上 --check 可檢查自己的 snapshot。
#include <iostream>
#include <string_view>
#include <vector>

using Rows = std::vector<std::vector<int>>;

// TODO 目前只有空的結果。補完函式，讓呼叫端取得可獨立修改的快照。
Rows snapshot([[maybe_unused]] const Rows& rows) {
    return {};
}

int main(int argc, char** argv) {
    if (argc > 1 && std::string_view{argv[1]} == "--check") {
        const std::vector<Rows> cases = {
            {}, {{}}, {{1}, {2}}, {{7}, {7}}, {{1, 2}, {}, {4}}
        };
        for (const auto& expected : cases) {
            Rows original = expected;
            Rows got = snapshot(original);
            if (got != expected) {
                std::cerr << "FAIL: snapshot should preserve all values and rows.\n";
                return 1;
            }
            for (auto& row : got) row.push_back(9);
            got.emplace_back();
            if (original != expected) {
                std::cerr << "FAIL: source changed.\n";
                return 1;
            }
        }
        std::cout << "PASS: 5 cases\n";
        return 0;
    }
    Rows a = {{1}, {2}};
    auto b = a;
    b[0].push_back(9);
    std::cout << "auto b = a    -> a[0].size() = " << a[0].size() << '\n';
    auto& c = a;
    c[0].push_back(9);
    std::cout << "auto& c = a   -> a[0].size() = " << a[0].size() << '\n';
}
