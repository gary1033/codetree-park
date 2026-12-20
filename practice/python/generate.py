"""Generate deterministic TSV with unique IDs. Run with python generate.py 1000 --seed 42 --out many.tsv."""
import argparse
import random
from pathlib import Path

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("rows", type=int)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    if not 0 <= args.rows <= 1_000_000:
        parser.error("rows must be between 0 and 1000000")
    rand = random.Random(args.seed)
    with args.out.open("x", encoding="utf-8", newline="") as out:
        out.write("id\tcase\tstatus\tms\n")
        for i in range(1, args.rows + 1):
            case = rand.choice(["login", "save", "search", "upload", "query"])
            status = "FAIL" if rand.randrange(5) == 0 else "PASS"
            out.write(f"{i}\t{case}\t{status}\t{rand.randrange(1000)}\n")

if __name__ == "__main__":
    main()
