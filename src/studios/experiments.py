"""Data contract for parameter experiments. Results are computed by each island's simulator."""
from html import escape
import json
import re

from . import lesson, ROOT


def number(label, value, lo, hi, step=1):
    return dict(label=label, value=value, kind='number', min=lo, max=hi, step=step)


def choice(label, *values):
    assert len(values) == len(set(values)) >= 2
    return dict(label=label, value=values[0], kind='choice', options=values)


def sequence(label, value, guide):
    return dict(label=label, value=value, kind='text', guide=guide)


def scene(engine, context, **fields):
    return dict(engine=engine, context=context, fields=fields)


def exercise(model, title, topic, idea, task, solution, goals, hint, experiment, quiz, **preset):
    """Only the knobs in solution are editable in a lesson. Free mode unlocks the rest."""
    fields = dict(model['fields'])
    assert preset.keys() <= fields.keys(), title
    objectives = []
    for part in goals.split('|') if goals else ():
        field, op, value = re.fullmatch(r'(.+?)(<=|>=|=)(.+)',part).groups()
        if re.fullmatch(r'-?(?:0|[1-9]\d*)(\.\d+)?',value):
            value = float(value) if '.' in value else int(value)
        else:
            assert op == '='
        objectives.append([field, op, value])
    for k in solution:
        if k.startswith('?'):
            fields[k] = dict(label='預測 · '+k[1:], value='', kind='guess')
            objectives.append([k[1:], 'predict', k])
    assert objectives and solution and solution.keys() <= fields.keys(), title
    initial = {k:preset.get(k, f['value']) for k,f in fields.items()}
    answer = {**initial, **solution}
    for values in (initial, answer):
        for k,v in values.items():
            spec = fields[k]
            if spec['kind']=='choice':
                assert v in spec['options'], (title,k,v)
            elif spec['kind']=='number':
                assert spec['min'] <= v <= spec['max'], (title,k,v)
                ticks = (v-spec['min'])/spec['step']
                assert abs(ticks-round(ticks))<1e-8, (title,k,v)
    return lesson(title, topic, idea, task, initial, answer, hint, experiment, quiz,
                  **{**model, 'fields':fields}, knobs=list(solution), goals=objectives)


def describe(u, values):
    return u['context']+'\n'+'\n'.join(
        f"{'◇ ' if k in u['knobs'] else '  '}{f['label']}　{values[k] if values[k]!='' else '待填'}"
        for k,f in u['fields'].items())


def files(model):
    """An independent, offline copy of the same lab is included with the worksheets."""
    units = model['units']
    def read(name):
        return (ROOT/name).read_text('utf8')
    css = '\n'.join(read(f) for f in ('../site.css','common.css','experiment.css'))
    body = json.dumps(dict(units=units,track=model['track']),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    script = '\n'.join([read('progress.js'),read('simulation.js'),read(model['track']+'/lab.js'),
                        read('experiment.js'),read('offline.js')])
    html = read('offline.html').replace('@@TITLE@@',escape(model['name'])).replace('@@CSS@@',css)
    html = html.replace('@@CLASS@@',model['track']).replace('@@DATA@@',body).replace('@@JS@@',script)
    # Keep standalone drafts separate from graded work and do not create a progress record.
    return {'實驗室.html':html,
            '實驗條件.json':json.dumps({k:dict(title=u['title'], engine=u['engine'], settings=u['starter'])
                                          for k,u in units.items()},ensure_ascii=False,indent=2)+'\n'}
