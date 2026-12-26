"""Independently authored Python units. Builds parse the examples without executing them."""
import ast
from hashlib import sha256
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent / 'curriculum'
LEVELS = ('入門', '實作', '進階', '整合專題')
FOLDER = 'Python/09 分級課程'
INDEX = FOLDER + '/00 Python 分級課程索引'


def note_name(unit):
    # Stable paths even if the headline gets revised.
    return f"{FOLDER}/{unit['district']}/{unit['noteLabel']}"


def fields(text, size):
    parts = text.split('|')
    assert len(parts) == size and all(s and s == s.strip() for s in parts), text
    assert not any(s.count(chr(96)) % 2 for s in parts), text
    return parts


def decode_io(text):
    return text.replace(r'\n', '\n').replace(r'\p', '|').replace(r'\s', ' ')


def source(text):
    lines, segments = [], []
    for line in text.rstrip().splitlines():
        code, sep, why = line.partition(' #> ')
        lines.append(code.rstrip())
        if sep:
            assert len(why) >= 10 and why.count(chr(96)) % 2 == 0, line
            segments.append([len(lines), why.strip()])
    result = '\n'.join(lines) + '\n'
    ast.parse(result)
    return result, segments


def parse(raw):
    header, program = raw.strip().split('\n---\n')
    meta, lead, concept, worked, error, test, challenge, cases, *rubric = header.splitlines()
    key, title, format_hint = fields(meta, 3)
    project = key.startswith('PR')
    parent = '' if project else key[:-1]
    level = 3 if project else 'ABC'.index(key[-1])
    assert len(title) >= 5 and len(lead) >= 25 and lead.count(chr(96)) % 2 == 0
    sections = [fields(text, 2) for text in (concept, worked)]
    assert min(len(s[1]) for s in sections) >= 45, (key, sections)
    assert error.startswith('! ') and test.startswith('? ') and challenge.startswith('+ ') and cases.startswith('= ')
    assert len(error) >= 25 and error.count(chr(96)) % 2 == 0
    q, answer, b, c, reason = fields(test[2:], 5)
    assert len({answer, b, c}) == 3 and len(reason) >= 18
    slot = int(sha256(key.encode()).hexdigest()[:8], 16) % 3
    choices = [b, c]
    choices.insert(slot, answer)
    task, tip, why = fields(challenge[2:], 3)
    assert len(task) >= 15 and len(tip) >= 10 and len(why) >= 20, (task, tip, why)
    table = [decode_io(v) for v in fields(cases[2:], 9)]
    inputs, sample, answers = table[::3], table[1::3], table[2::3]
    assert len(set(inputs)) == 3 and all(len(set(x)) > 1 for x in (sample, answers)) and sample != answers
    assert all(len(v) < 200 and not v.endswith('\n') for v in table)
    milestones = []
    if project:
        assert len(rubric) == 1 and rubric[0].startswith('& ')
        milestones = fields(rubric[0][2:], 3)
    else:
        assert not rubric
    prefix, switch = program.split('>>>\n')
    example, after = switch.split('\n===\n')
    solution, _, suffix = after.partition('\n<<<\n')
    def compose(middle):
        return source(prefix + middle + ('\n' + suffix if suffix else ''))
    demo, steps = compose(example)
    full, _ = compose(solution)
    pad = re.match(r' *', example)[0]
    # Keep the initial program executable. The two contracts differ on a checked case.
    stub, _ = compose(pad + '# TODO 從這裡開始改寫\n' + example)
    assert 'input(' in demo and 'input(' in full and demo != full
    assert len(steps) >= 2 and steps[-1][0] == len(demo.splitlines()), (key, steps)
    return dict(id=key, parent=parent, level=level, title=title, format=format_hint, lead=lead,
                sections=sections, error=error[2:], steps=steps, task=task, tip=tip, why=why,
                quiz=dict(question=q, choices=choices, correct=slot, reason=reason),
                inputs=inputs, sample=sample, answers=answers, code=demo, stub=stub, solution=full,
                milestones=milestones)


def area_book(index, land, partial=False):
    path = HERE / f"{index:02}-{land['id']}.txt"
    keys = [code + s for p in land['parts'] for code in p['codes'] for s in 'ABC'] + [f'PR{index:02}']
    units = {}
    for block in path.read_text(encoding='utf-8-sig').split('@@ ')[1:]:
        try:
            entry = parse(block)
            key = entry['id']
            assert key not in units and key in keys
            units[key] = entry
        except Exception as err:
            raise ValueError(f'{path.name} {block.splitlines()[0]} {err}') from err
    if not partial:
        assert list(units) == keys, (path.name, list(units), keys)
    extra = HERE / f'extra-{index:02}.psv'
    seen = []
    for line in extra.read_text('utf-8-sig').splitlines():
        if line and not line.startswith('#'):
            key, text, expected, why = fields(line, 4)
            if partial and key not in units:
                continue
            u = units[key]
            stdin, stdout = decode_io(text), decode_io(expected)
            assert key not in seen and len(why) >= 35 and stdin not in u['inputs'], key
            assert '\n' not in stdin and not stdout.endswith('\n'), key
            u['extra'] = dict(stdin=stdin, stdout=stdout, why=why)
            seen.append(key)
    assert seen == [k for k in primary_ids(index, land) if k in units], extra
    return units


def curriculum(data):
    all_units = {}
    for i, land in enumerate(data['trails']['lands'], 1):
        all_units.update(area_book(i, land))
    assert len(all_units) == 270
    for field in ('title', 'code', 'solution', 'lead', 'task'):
        assert len({s[field] for s in all_units.values()}) == len(all_units), field
    assert not set(x['source'] for x in data['lessons'].values()) & {s['code'] for s in all_units.values()}
    assert len({u['extra']['why'] for u in all_units.values()}) == len(all_units)
    learning_paths(data['trails']['lands'], all_units)
    worked_examples(data['trails']['lands'], all_units)
    add_terms(data['lessons'], all_units)
    return all_units


def add_terms(cases, units):
    """Keep the on-page definition and its sources identical across web, Markdown and downloads."""
    refs = {k: lesson['guide']['reference'] for k, lesson in cases.items()}
    extra = set()
    for line in (HERE / 'readings.psv').read_text('utf-8-sig').splitlines():
        if line and not line.startswith('#'):
            key, title, url = fields(line, 3)
            assert key not in refs and url.startswith('https://') and ' ' not in url, key
            refs[key] = [title, url]
            extra.add(key)
    seen = []
    for line in (HERE / 'glossary.psv').read_text('utf-8-sig').splitlines():
        if line and not line.startswith('#'):
            key, name, text, sources = fields(line, 4)
            links = sources.split(',')
            assert key not in seen and len(text) >= 36 and len(set(links)) == len(links), key
            units[key]['term'] = dict(name=name, text=text, readings=[refs[s] for s in links])
            seen.append(key)
            extra.difference_update(links)
    assert seen == ordered_ids(units) and not extra, (len(seen), extra)
    for field in ('name', 'text'):
        assert len({u['term'][field] for u in units.values()}) == len(units), field


def worked_examples(lands, units):
    """Each trace explains one real example input. The expected output comes from the tested contract."""
    questions = set()
    for index, land in enumerate(lands, 1):
        path = HERE / f'trace-{index:02}.psv'
        seen = []
        for line in path.read_text('utf-8-sig').splitlines():
            if not line or line.startswith('#'):
                continue
            key, index_text, question, *steps = fields(line, 6)
            u = units[key]
            assert key not in seen and u['area'] == land['id'] and index_text in ('1', '2', '3'), key
            assert len(question) >= 8 and question not in questions and min(map(len, steps)) >= 15, key
            u['worked'] = dict(index=int(index_text) - 1, question=question, steps=steps)
            seen.append(key)
            questions.add(question)
        assert seen == primary_ids(index, land), (path, seen)
    assert len(questions) == len(units)
    assert len({s for u in units.values() for s in u['worked']['steps']}) == len(units)*3


RECORDINGS = HERE / 'replays.json'


def walk_signature(unit):
    import json
    return sha256(json.dumps([unit[k] for k in ('code', 'inputs', 'sample')], ensure_ascii=False,
                             separators=(',', ':')).encode('utf-8')).hexdigest()


def expand_walk(walk):
    latest, out = {}, []
    for line, scope, count, diff, skip in walk:
        values = latest.setdefault(scope, {})
        for k, value in diff.items():
            if value is None:
                del values[k]
            else:
                values[k] = value
        out.append([line, scope, count, values.copy(), skip])
    return out


def recorded_walks(units):
    import json
    data = json.loads(RECORDINGS.read_text('utf-8'))
    assert data.keys() == units.keys()
    result = {}
    for key, (digest, *walks) in data.items():
        u = units[key]
        assert digest == walk_signature(u), f'Run checks/record_courses.py --record --only {key}'
        assert len(walks) == 3
        for walk, output in zip(walks, u['sample'], strict=True):
            count = len(output.split('\n'))
            assert len(walk) >= 2 and walk[-1][:3] == [0, '主程式', count], key
            assert all(0 < n <= len(u['code'].splitlines()) and scope and 0 <= used <= count
                       and isinstance(diff, dict) and skip >= 0 for n, scope, used, diff, skip in walk[:-1]), key
            assert all(a[2] <= b[2] for a, b in zip(walk, walk[1:]))
        result[key] = walks
    return result

# The first six topics are interleaved to introduce control flow before
# containers, generic testing, nested copying and advanced syntax.
FOUNDATION = ('P01A P05A P04A P02A P01B P03A P06A P02B P03B P04B P05B P06B '
              'P01C P02C P03C P04C P05C P06C PR01').split()
# Suggested study blocks for a reader to try, not a measured completion time.
BLOCKS = (30, 45, 75, 150)


def primary_ids(index, land):
    codes = [c for p in land['parts'] for c in p['codes']]
    all_ids = [c + letter for c in codes for letter in 'ABC'] + [f'PR{index:02}']
    if index == 1:
        assert sorted(all_ids) == sorted(FOUNDATION)
        return FOUNDATION.copy()
    return all_ids


def learning_paths(lands, units):
    table = {}
    for line in (HERE / 'paths.psv').read_text('utf-8-sig').splitlines():
        if not line or line.startswith('#'):
            continue
        key, topic, intro, practice, advanced, transfer = fields(line, 6)
        assert key not in table and len(transfer) > 30, key
        table[key] = (topic, [intro, practice, advanced], transfer)
    assert len(table) == len({v[2] for v in table.values()}) == 102
    visited = set()
    for i, land in enumerate(lands, 1):
        for seq, uid in enumerate(primary_ids(i, land), 1):
            u = units[uid]
            p, level = u['parent'], u['level']
            topic, prior, transfer = table[p or uid]
            extra = prior[level if p else 0]
            needs = ([p + 'ABC'[level - 1]] if p and level else []) + ([] if extra == '–' else extra.split())
            assert all(k in visited for k in needs), (uid, needs)
            assert len(needs) == len(set(needs)) and (bool(needs) == (uid != 'P01A')), uid
            u.update(area=land['id'], topic=topic, prior=needs, order=seq, minutes=BLOCKS[level])
            u['district'] = f"{i:02} {land['name']}"
            u['noteLabel'] = f"{uid} {topic} · {LEVELS[level]}"
            if level >= 2:
                u['extension'] = transfer
            assert uid not in visited
            visited.add(uid)
    assert visited == set(units)


def path_to(units, targets):
    """Topological course order, with each shared prerequisite included once."""
    need = set(targets)
    pending = list(targets)
    while pending:
        for key in units[pending.pop()]['prior']:
            if key not in need:
                pending.append(key)
                need.add(key)
    return sorted(need, key={k: index for index, k in enumerate(ordered_ids(units))}.__getitem__)


def ordered_ids(units):
    areas = list(dict.fromkeys(u['area'] for u in units.values()))
    return sorted(units, key=lambda k: (areas.index(units[k]['area']), units[k]['order']))
