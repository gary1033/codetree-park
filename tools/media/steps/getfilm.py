"""Capture the four step-through examples from the local public course pages."""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "checks"), str(ROOT / "src")]
from runner_check import pages, fresh, sync_playwright

LESSON = ROOT / ".artifacts" / "media" / "steps" / "lesson.json"


def capture():
    records = {}
    with pages(False) as base, sync_playwright() as pw:
        b = pw.chromium.launch()
        for lang, unit, key in [("python", "P01B", "list"), ("cpp", "C01C", "ref")]:
            page, errors, _ = fresh(b, base)
            page.goto(base + lang + ".html#map", wait_until="networkidle")
            for change, prefix in enumerate(["original", "changed"]):
                result = page.evaluate(
                    r"""async ([id,change])=>{
                   const u=DATA.coursebook[id],input=u.inputs[0]+'\n',source=change?(bluePark?u.code.replace('int points,','int& points,'):u.code.replace('gate = desk','gate = desk.copy()')):u.code;
                   const out=change?await StepEngine.trace({source},bluePark?'test.cpp':'test.py',input,new AbortController().signal,()=>{}):
                               {rows:(await StepEngine.records(id))[0],output:u.sample[0]+'\n',errors:[]};
                   if(out.errors.length)throw Error(out.errors[0]);
                   const model=StepModel.model(source,out.output,out.rows);
                   return {id,source,input:input.trim(),frames:model.events.map((e,i)=>{
                     const v=model.view(i);
                     return {i:i+1,line:e.line,kind:e.kind,stack:e.stack.map(s=>StepModel.label(s[1])),caption:StepExplain.story(v).name,output:v.output.trim(),objects:Array.from(v.groups.values(),g=>({id:StepModel.identifier(g.id),type:g.obj[0],value:StepModel.summary(g.obj),cells:g.obj[2],names:g.names.map(s=>[s.owner,s.who,s.flag])}))}
                   })}
                }""",
                    [unit, change],
                )
                assert not errors, errors
                expected = {"list": ["3 宇", "2 宇"], "ref": ["38 50", "38 38"]}[key][change]
                assert result["frames"][-1]["output"] == expected
                records[key + str(change)] = result
                print(prefix, key, unit, expected, [s["kind"] for s in result["frames"]], flush=True)
            page.context.close()
        b.close()
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare the saved lesson without writing it")
    args = parser.parse_args()
    records = capture()
    if args.check:
        if not LESSON.is_file() or json.loads(LESSON.read_text("utf8")) != records:
            raise SystemExit("Missing or outdated lesson.json. Run getfilm.py to refresh it.")
        print("Verified all four examples against lesson.json.")
    else:
        LESSON.parent.mkdir(parents=True, exist_ok=True)
        LESSON.write_text(json.dumps(records, ensure_ascii=False), encoding="utf8")
        print(LESSON)


if __name__ == "__main__":
    main()
