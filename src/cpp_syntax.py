"""Line references for the fixed C++20 programs in the coursebook.

These are lexical cues in reviewed examples, not a parser for learner code.
Only the first occurrence in the original is used. Extra entries in the
solution are listed separately so opening a hint cannot reveal the answer.
"""
from difflib import SequenceMatcher
from pathlib import Path
import re

SOURCE = Path(__file__).with_name('cpp_courses')/'syntax.txt'
# A label for a compound cue is independent from its key in syntax.txt.
SPECIAL = {
    'include': ('#include', r'^\s*#include\b'),
    'main': ('main()', r'\bmain\s*\('),
    'for': ('for', r'\bfor\s*\((?:[^;:]|::)*;'),
    'range-for': ('for (… : …)', r'\bfor\s*\([^;)]*?(?<!:):(?!:)'),
    'conditional': ('? :', r'\?'),
    'remainder': ('%', r'%(?!=)'),
    'binding': ('auto […]', r'\bauto\s*&?\s*\['),
    'lambda': ('lambda', r'(?<![\w\]])\[(?!\d)[\w,&= ]*\]\s*(?=[({])'),
    'reference': ('T&', r'\b(?:int|auto|char|bool|double|std::\w+|[A-Z]\w*)\s*&(?!&)(?=\s*[a-zA-Z_\[),])'),
    'rvalue': ('T&&', r'\b(?:int|std::string|T|F|Args|P)&&'),
    'pointer': ('T*', r'\b(?:void|int|char|auto)\s*\*(?!=)'),
    'destructor': ('~T()', r'~[A-Z]\w*\s*\('),
    'increment': ('++ 與 --', r'\+\+|--'),
    'compound': ('+= 等', r'[+*/-]='),
}
# The approved single-file snippets use ordinary quoted string and character
# literals. Mask them and single-line comments while keeping column positions.
OMIT = re.compile(r"""//.*|/\*.*?\*/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'""")
WORD = re.compile(r'(?<!\w)std::\w+|\.\w+(?=\s*\()|\b[a-zA-Z_]\w*')
CUES = {key: re.compile(rx) for key, (_, rx) in SPECIAL.items()}


def definitions():
    out = {}
    group = ''
    for row in SOURCE.read_text(encoding='utf-8-sig').splitlines():
        if row.startswith('# '):
            group = row[2:]
        elif row:
            word, title, detail = row.split('|',2)
            label = SPECIAL[word][0] if word in SPECIAL else word+'()' if word.startswith('.') else word
            assert word not in out and group and re.fullmatch(r'[a-zA-Z_.][\w:.-]*',word), word
            assert detail.count(chr(96)) % 2 == 0 and len(detail) >= 35 and title, word
            out[word] = dict(label=label, title=title, text=detail, group=group)
    assert SPECIAL.keys() <= out.keys()
    assert len(set(v['title'] for v in out.values())) == len(out) == 180
    return out


def occurrences(code, entries, seen):
    rows = []
    for n, original in enumerate(code.splitlines(), 1):
        line = OMIT.sub(lambda m:' '*len(m[0]), original)
        if line.lstrip().startswith('#include'):
            if 'include' not in seen:
                rows.append([n, 'include'])
                seen.add('include')
            continue
        terms = []
        for part in WORD.finditer(line):
            word = part[0]
            if word.startswith('std::'):
                assert word in entries, (word, original)
            if word in entries and word not in SPECIAL:
                terms.append((part.start(),word))
        for key, rx in CUES.items():
            if key not in seen and (match := rx.search(line)):
                terms.append((match.start(),key))
        for _, key in sorted(terms):
            if key not in seen:
                seen.add(key)
                rows.append([n,key])
    return rows


def annotate(book):
    entries = definitions()
    for uid, u in book.items():
        original, answer = u['code'].splitlines(), u['solution'].splitlines()
        diff = SequenceMatcher(None, original, answer, autojunk=False)
        u['edits'] = [[a, b, c, d] for op, a, b, c, d in diff.get_opcodes() if op != 'equal']
        assert u['edits']
        seen = set()
        for field, target in [('code','syntax'), ('solution','answerSyntax')]:
            u[target] = occurrences(u[field], entries, seen)
            for line, word in u[target]:
                item = entries[word]
                item.setdefault('use', [uid, line, field])
                if field == 'code' and item['use'][2] != field:
                    item['use'] = [uid, line, field]
        assert u['syntax'] and {'std::cin','std::cout','main','return'} <= seen
    # A real class declaration is a clearer starting example than template<class T>.
    entries['class']['use'] = ['C23B', next(n for n,w in book['C23B']['syntax'] if w=='class'), 'code']
    assert all('use' in item for item in entries.values()), [k for k,v in entries.items() if 'use' not in v]
    return entries


def hints(u, entries, answer=False):
    rows = []
    for line, word in u['answerSyntax' if answer else 'syntax']:
        v = entries[word]
        rows.append(f"- 第 {line} 行　`{v['label']}` **{v['title']}**　{v['text']}")
    return '\n'.join(rows)


def changes(u):
    # One-based display boundaries. Empty slices are pure insertions/deletions.
    def span(start, end):
        return str(end) if start+1 == end else f'{start+1}–{end}'
    for a,b,c,d in u['edits']:
        if a == b:
            yield f'在解法第 {span(c,d)} 行加入新敘述。'
        elif c == d:
            yield f'刪去原始範例第 {span(a,b)} 行。'
        else:
            yield f'原始範例第 {span(a,b)} 行改為解法第 {span(c,d)} 行。'


def reference_rows(data, link_to_unit):
    rows = ['請用搜尋找出語法或函式名稱。各條目可回到使用它的課程，行號依原始檔計算。'
            '標成「參考解法」的寫法只會在展開答案後看到。', '']
    current = ''
    for word, item in data['cppSyntax'].items():
        if current != item['group']:
            current = item['group']
            rows += ['## '+current, '']
        uid, line, field = item['use']
        label = '原始範例' if field == 'code' else '參考解法'
        rows += ['### '+item['title'], '', '`'+item['label']+'`　'+item['text'], '',
                 link_to_unit(uid, word, f'{uid} · {label}第 {line} 行'), '']
    return rows
