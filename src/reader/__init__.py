"""Stable reader URLs shared by the course pages, maps, and worksheet compiler."""
from hashlib import sha256
import re

# The first field is the authored folder. Keep it independent of the display name.
ISLANDS = {
    'python': ('Python', 'Python 森林島'),
    'cpp': ('C++', 'C++ 機械島'),
    'math': ('數學島', '數學島'),
    'git': ('Git 時光島', 'Git 時光島'),
    'sql': ('SQL 資料島', 'SQL 資料島'),
    'web': ('Web 前端島', 'Web 前端島'),
    'cpu': ('CPU 晶片島', 'CPU 晶片島'),
    'os': ('OS 調度島', 'OS 調度島'),
    'net': ('Net 通訊島', 'Net 通訊島'),
    'algo': ('Algo 演算島', 'Algo 演算島'),
    'ml': ('AI 智慧島', 'AI 智慧島'),
    'park': ('', '跨島導覽'),
}
FOLDERS = {folder: key for key, (folder, _) in ISLANDS.items()}
GUIDES = {
    '02 逐行圖解教室': 'steps',
    '數學島/02 每週 10 小時的數學島課表': 'math-plan',
    '數學島/03 並行交錯實驗六週計畫': 'math-lab',
}


def address(name):
    """Use the printed course ID when available, and disambiguate index and map names."""
    path = name.removesuffix('.md')
    folder, _, title = path.rpartition('/')
    island = FOLDERS[folder.split('/')[0]]
    match = re.match(r'^([A-Z]{1,2}\d{2}[A-Z]?) ', title)
    if match:
        key = match[1]
    elif path in GUIDES:
        key = GUIDES[path]
    elif '/' not in folder and title.startswith('00 '):
        key = 'start'
    elif title.endswith('.canvas') and '/' not in folder:
        key = 'map'
    else:
        key = 'd' + sha256(path.encode()).hexdigest()[:12]
    return island, key


def href(name):
    return 'reader.html#read/' + '/'.join(address(name))
