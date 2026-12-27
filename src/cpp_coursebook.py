"""C++20 graded curriculum. Parse text at build time, never execute authored code here."""
from hashlib import sha256
import json
from pathlib import Path
import re
from coursebook import fields, decode_io, ordered_ids, path_to

HERE = Path(__file__).with_name('cpp_courses')
FOLDER = 'C++/09 分級課程'
INDEX = FOLDER + '/00 C++ 分級課程索引'
SYNTAX = FOLDER + '/01 C++ 語法速查'
LEVELS = ('入門', '實作', '進階', '方向專題', '整合專題')
BLOCKS = (30, 45, 75, 90, 150)
RECORDINGS = HERE / 'replays.json'
ARCHIVE = 'practice/CodeTree-cpp-coursebook.zip'


def note_name(unit):
    return f"{FOLDER}/{unit['district']}/{unit['noteLabel']}"


def primary_ids(index, land):
    return [c + s for p in land['parts'] for c in p['codes'] for s in 'ABCD'] + [f'CR{index:02}']


def references(data):
    refs = {k: [r['title'], r['url']] for k, r in data['res'].items()}
    for line in (HERE / 'readings.psv').read_text('utf-8-sig').splitlines():
        if not line or line.startswith('#'):
            continue
        key, title, url = fields(line, 3)
        assert key not in refs and url.startswith('https://') and ' ' not in url
        refs[key] = [title, url]
    return refs


def input_block(spec):
    """Generate visible declarations and range checks for the editable program."""
    lines, names, tests, labels, captions = [], [], [], [], []
    for entry in spec.split(','):
        var, *bounds = entry.split(':')
        assert var.isidentifier() and var not in names
        names.append(var)
        if len(bounds) == 2:
            low, high = map(int, bounds)
            assert -2147483647 <= low <= high <= 2147483647
            lines.append(f'int {var}{{}};')
            tests.extend([f'{var} < {low}', f'{var} > {high}'])
            labels.append(f'{var} = {low}..{high}')
            captions.append(f'{var} = {low} 至 {high}')
        else:
            assert not bounds
            lines.append(f'std::string {var};')
            tests.append(f'{var}.size() > 256')
            labels.append(var + ' (1..256 bytes)')
            captions.append(var + ' (1 至 256 位元組)')
    stream = '!(std::cin >> ' + ' >> '.join(names) + ')'
    lines.append('if (' + stream + ' ||')
    for i in range(0, len(tests), 2):
        lines.append('    ' + ' || '.join(tests[i:i+2]) + (' ||' if i+2 < len(tests) else ') {'))
    lines += [r'    std::cerr << "Expected ' + ', '.join(labels) + r'\n";',
              '    return 1;', '}']
    return lines, names, ', '.join(captions)


def program(spec, source):
    head, rest = source.split('\n:: ', 1) if '\n:: ' in source else ('', source.removeprefix(':: '))
    inputs, names, label = input_block(spec)
    includes = ['iostream']
    if any('std::string' in line for line in inputs) or re.search(r'std::(?:string|to_string)\b', source):
        includes.append('string')
    if head.startswith('% '):
        extra, _, head = head.partition('\n')
        includes.extend(extra[2:].split())
    intro, rest = rest.split('\n', 1)
    code = '\n'.join(f'#include <{h}>' for h in dict.fromkeys(includes)) + '\n\n'
    if head:
        code += head.rstrip() + '\n\n'
    code += 'int main() {\n' + '\n'.join('    ' + line for line in inputs)
    code += ' @ ' + ' '.join(names) + ' #> ' + intro + '\n'
    code += '\n'.join('    std::cout << ' + line[2:].split(' #> ')[0] + r" << '\n'; #> " +
                      line.split(' #> ')[1] if line.startswith('= ') else
                      ('    ' if line.strip() and line not in ('>>>','===','<<<') else '') + line
                      for line in rest.splitlines())
    before, switch = code.split('>>>\n')
    example, switch = switch.split('\n===\n')
    answer, after = switch.split('\n<<<\n')
    assert example != answer

    def compose(change):
        lines, steps, watches = [], [], {}
        for n, line in enumerate((before + change + '\n' + after + '\n}').splitlines(), 1):
            part, _, why = line.partition(' #> ')
            statement, _, watch = part.partition(' @ ')
            lines.append(statement.rstrip())
            if watch:
                # One expression without spaces per displayed variable. Only read stable values.
                watches[n] = watch.split()
            if why:
                assert len(why) >= 10 and why.count(chr(96)) % 2 == 0, line
                steps.append([n, why])
        return '\n'.join(lines) + '\n', steps, watches

    demo, steps, watches = compose(example)
    answer, _, _ = compose(answer)
    draft, _, _ = compose(re.match(r' *', example)[0] + '// TODO 從這裡開始改寫\n' + example)
    assert len(steps) >= 3 and len(watches) >= 2, (steps, watches)
    assert steps[-1][0] == len(demo.splitlines()) - 1
    steps[-1][0] += 1
    return dict(code=demo, stub=draft, solution=answer, steps=steps, watches=watches, bounds=label)


def check_inputs(spec, inputs):
    parts = spec.split(',')
    assert len(inputs) == len(set(inputs)), inputs
    for stdin in inputs:
        assert len(parts) == len(stdin.split()) and '\n' not in stdin
        for arg, val in zip(parts, stdin.split()):
            if ':' in arg:
                _, low, high = arg.split(':')
                assert re.fullmatch(r'-?[0-9]+', val) and int(low) <= int(val) <= int(high), (arg, val)
            else:
                assert 1 <= len(val.encode()) <= 256


def project_scenarios(data):
    required = {k for i, area in enumerate(data['trails']['lands'], 1)
                for k in primary_ids(i, area) if k.endswith('D') or k.startswith('CR')}
    by_key, explanations = {}, set()
    for line in (HERE / 'projects.psv').read_text('utf-8-sig').splitlines():
        if not line or line.startswith('#'):
            continue
        key, title, stdin, stdout, why = fields(line, 5)
        assert key in required and len(title) >= 3 and len(why) >= 18 and why not in explanations, line
        explanations.add(why)
        by_key.setdefault(key, []).append(dict(title=title, stdin=decode_io(stdin),
                                               stdout=decode_io(stdout), why=why))
    assert set(by_key) == required and len(explanations) == 306, required - set(by_key)
    for key, group in by_key.items():
        assert len(group) == len({row['title'] for row in group}) == 3, key
    return by_key


def parse(text, refs, scenarios):
    header, code = text.strip().split('\n---\n')
    meta, lead, glossary, a, b, error, test, task, cases, predict, *rubric = header.splitlines()
    uid, title, spec, hint, reading, *extra = fields(meta, len(meta.split('|')))
    regional = uid.startswith('CR')
    parent = '' if regional else uid[:-1]
    level = 4 if regional else 'ABCD'.index(uid[-1])
    assert len(extra) <= 1
    prior = ([parent + 'ABC'[level-1]] if 0 < level < 4 else []) + (extra[0].split() if extra else [])
    assert len(set(prior)) == len(prior) and bool(prior) == (uid != 'C01A'), (uid, prior)
    name, text = fields(glossary, 2)
    term = dict(name=name, text=text, readings=[refs[k] for k in reading.split()])
    sections = [fields(line, 2) for line in [a, b]]
    assert min(map(len, (a, b))) >= 38 and len(text) >= 26 and len(lead) >= 18, (a, b, text, lead)
    assert len(error) >= 20 and all(l.count(chr(96)) % 2 == 0 for l in [lead, error])
    q, answer, wrong1, wrong2, reason = fields(test, 5)
    assert len(reason) >= 15 and len({answer, wrong1, wrong2}) == 3
    correct = sha256(uid.encode()).digest()[0] % 3
    choices = [wrong1, wrong2]
    choices.insert(correct, answer)
    change, tip, why = fields(task, 3)
    assert len(change) >= 12 and len(tip) >= 7 and len(why) >= 18
    data = [decode_io(v) for v in fields(cases, 12)]
    inputs, sample, answers = data[:9:3], data[1:9:3], data[2:9:3]
    assert len(set(inputs + [data[9]])) == 4 and len(data[11]) >= 23
    assert sample != answers and len(set(sample)) >= 2 and len(set(answers)) >= 2
    challenges = scenarios.get(uid, [])
    assert bool(challenges) == (level >= 3), uid
    check_inputs(spec, inputs + [data[9]] + [item['stdin'] for item in challenges])
    question, *reasons = fields(predict, 4)
    assert min(map(len, reasons)) >= 9
    assert len(rubric) == int(level >= 3)
    milestones = fields(rubric[0], 3) if rubric else []
    if milestones:
        assert min(map(len, milestones)) >= 10 and len(set(milestones)) == 3
    body = program(spec, code)
    if challenges:
        body['scenarios'] = challenges
    fmt = hint + '。以空白分隔，依序讀取 ' + body.pop('bounds') + '。'
    return dict(id=uid, level=level, parent=parent, title=title, prior=prior, format=fmt,
                minutes=BLOCKS[level], lead=lead, term=term, sections=sections, error=error,
                quiz=dict(question=q, choices=choices, correct=correct, reason=reason),
                task=change, tip=tip, why=why, inputs=inputs, sample=sample, answers=answers,
                extra=dict(stdin=data[9], stdout=data[10], why=data[11]),
                worked=dict(index=0, question=question, steps=reasons), milestones=milestones, **body)


def area_book(index, land, data, partial=False, scenarios=None):
    refs = references(data)
    if scenarios is None:
        scenarios = project_scenarios(data)
    path = HERE / f"{index:02}-{land['id']}.txt"
    units = {}
    for row in path.read_text('utf-8-sig').split('@@ ')[1:]:
        try:
            unit = parse(row, refs, scenarios)
            uid = unit['id']
            topic = data['trails']['stations'][unit['parent']]['label'] if unit['parent'] else land['name']
            assert uid not in units
            unit.update(topic=topic, order=len(units)+1, area=land['id'], district=f"{index:02} {land['name']}",
                        noteLabel=f"{uid} {topic} · {LEVELS[unit['level']]}")
            units[uid] = unit
        except Exception as e:
            raise ValueError(f'{path.name} {row.splitlines()[0]} {e}') from e
    keys = primary_ids(index, land)
    assert list(units) == (keys[:len(units)] if partial else keys), (path.name, list(units), keys)
    return units


def curriculum(data):
    units = {}
    scenarios = project_scenarios(data)
    for i, land in enumerate(data['trails']['lands'], 1):
        for key, u in area_book(i, land, data, scenarios=scenarios).items():
            assert key not in units and set(u['prior']) <= units.keys(), (key, u['prior'])
            units[key] = u
    assert len(units) == 354
    for key in ('title','code','solution','task','lead'):
        assert len({u[key] for u in units.values()}) == len(units), key
    for group, field in [('term','name'),('term','text'),('extra','why'),('worked','question')]:
        values = [u[group][field] for u in units.values()]
        assert len(set(values)) == len(values), [v for v in set(values) if values.count(v) > 1]
    assert list(units) == ordered_ids(units)
    return units


def signature(u):
    return sha256(json.dumps([u[k] for k in ('code','inputs','sample','watches')],
                             ensure_ascii=False,separators=(',',':')).encode()).hexdigest()


def recorded_walks(units):
    data = json.loads(RECORDINGS.read_text('utf-8'))
    assert set(data) == set(units)
    out = {}
    for key, u in units.items():
        digest, *walks = data[key]
        assert digest == signature(u), 'Re-record ' + key
        assert len(walks) == 3
        for walk, output in zip(walks, u['sample']):
            assert len(walk) >= 3 and walk[-1][:3] == [0, '主程式', len(output.splitlines())], key
            for n, scope, count, values, skip in walk[:-1]:
                assert n in u['watches'] and scope and count == skip == 0 and isinstance(values, dict), key
        out[key] = walks
    return out
