// Deterministic toy inputs. The exclusive create flag protects existing files.
#include <array>
#include <charconv>
#include <cstdio>
#include <iostream>
#include <memory>
#include <random>
#include <string_view>

int main(int argc, char** argv) {
    if (argc != 3) {
        std::cerr << "Usage: generate.exe ROWS NEW_FILE.tsv\n";
        return 2;
    }
    std::string_view arg{argv[1]};
    unsigned rows{};
    auto [end, ec] = std::from_chars(arg.data(), arg.data() + arg.size(), rows);
    if (ec != std::errc{} || end != arg.data() + arg.size() || rows > 1'000'000) {
        std::cerr << "ROWS must be an integer between 0 and 1000000.\n";
        return 2;
    }
    using File = std::unique_ptr<std::FILE, decltype(&std::fclose)>;
    File out(std::fopen(argv[2], "wbx"), &std::fclose);
    if (!out) {
        std::cerr << "Cannot create file. Check whether the path exists or is writable.\n";
        return 1;
    }
    std::mt19937 random{42};
    constexpr std::array names{"login", "save", "search", "upload", "query"};
    if (std::fputs("id\tcase\tstatus\tms\n", out.get()) < 0) return 1;
    for (unsigned id = 1; id <= rows; ++id) {
        const char* name = names[random() % names.size()];
        const char* status = random() % 5 == 0 ? "FAIL" : "PASS";
        const unsigned ms = random() % 1000;
        if (std::fprintf(out.get(), "%u\t%s\t%s\t%u\n", id, name, status, ms) < 0) return 1;
    }
    return std::fclose(out.release()) == 0 ? 0 : 1;
}
