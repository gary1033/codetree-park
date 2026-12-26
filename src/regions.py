"""The high-level itinerary is a partition, independent of course IDs and optional tours."""
import re
from collections import Counter
from catalog import rows


def archipelago(track, stations, routes):
    prefix = track[0].upper()
    chapters = []
    lands = []
    by_route = {r['id']: r for r in routes}

    for row in rows('regions-' + track + '.psv'):
        if row[0].startswith('@'):
            chapters.append(row[0][1:])
            continue
        key, title, art, about, adjacent, featured, *groups = row
        assert chapters and re.fullmatch('[a-z]+', key) and 1 <= len(groups) <= 3, key
        parts = []
        for group in groups:
            name, numbers = group.split(':')
            codes = [prefix + n if n.startswith('E') else f'{prefix}{int(n):02}' for n in numbers.split()]
            assert 2 <= len(codes) <= 4 and all(c in stations for c in codes), group
            parts.append(dict(name=name, codes=codes))
        codes = [code for p in parts for code in p['codes']]
        assert 2 <= len(codes) <= 6, key
        assert set(codes).intersection(by_route[featured]['codes']), (key, featured)
        # The geographic bridges are suggestions. Existing prerequisite edges are authoritative.
        for i, code in enumerate(codes):
            assert not set(stations[code]['needs']).intersection(codes[i:]), (key, code)
        lands.append(dict(id=key, name=title, art=art, about=about, coast=len(chapters)-1,
                          onward=adjacent.split(), featured=featured, parts=parts))

    keys = {land['id'] for land in lands}
    assert len(keys) == len(lands) == 18
    assert len({r['art'] for r in lands}) == len(lands)
    assert len({r['name'] for r in lands}) == len(lands)
    assert len(chapters) == 5 and list(Counter(r['coast'] for r in lands).values()) == [3, 4, 4, 4, 3]
    assert sum(len(r['parts']) for r in lands) == 36
    codes = [c for land in lands for group in land['parts'] for c in group['codes']]
    assert Counter(codes) == Counter(stations.keys()), (set(stations) - set(codes), Counter(codes).most_common(1))
    for land in lands:
        assert len(set(land['onward'])) == 2 and set(land['onward']) <= keys - {land['id']}
    return dict(coasts=chapters, lands=lands)
