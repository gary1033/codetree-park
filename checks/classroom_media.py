"""Check public YouTube metadata without playing or downloading any media.

This independent network check does not guarantee playback. Region settings,
the browser, network policies or the video owner may still restrict a viewer.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import requests

ROOT=Path(__file__).resolve().parents[1]

def inspect(item):
    video,(author,title)=item
    for _ in range(2):
        try:
            result=requests.get('https://www.youtube.com/oembed',timeout=14,
                params={'url':'https://www.youtube.com/watch?v='+video,'format':'json'})
            result.raise_for_status()
            meta=result.json()
            if meta['type']!='video' or '/embed/'+video not in meta['html']:
                return video,'unrecognized embed'
            if (meta['author_name'],meta['title'])!=(author,title):
                return video,'check credit',meta['author_name'],meta['title']
            return None
        except (requests.RequestException,KeyError,ValueError) as e:
            problem=str(e)[:150]
    return video,problem

if __name__=='__main__':
    players=json.loads((ROOT/'src'/'players.json').read_text(encoding='utf-8'))
    assert len(players)==168
    expected={}
    for key,(video,author,title,tip) in players.items():
        assert len(tip)>8 and expected.setdefault(video,(author,title))==(author,title),key
    with ThreadPoolExecutor(max_workers=3) as pool:
        problems=[row for row in pool.map(inspect,expected.items()) if row]
    print(len(players),'lessons,',len(expected),'distinct videos,',len(problems),'metadata issues')
    for problem in problems:print(*problem)
    if problems:raise SystemExit(1)
