"""Separate public course output from a learner's local Obsidian installation."""
from pathlib import Path
from urllib.parse import quote
import json
import sys
from catalog import ROOT

PUBLIC = '--pages' in sys.argv
SITE = 'https://gary1033.github.io/codetree-park/'
REPO = 'https://github.com/gary1033/codetree-park'
COURSE = 'Python 與 C++ 精進之路'
LOCAL = ROOT / '.codetree.local.json'

# Public builds never open the optional local configuration or any external notes.
settings = {} if PUBLIC or not LOCAL.is_file() else json.loads(LOCAL.read_text('utf-8-sig'))
VAULT = Path(settings.get('vault', ROOT / '.local' / 'CodeTree'))
CS = VAULT / settings.get('section', '')
DEST = CS / COURSE
RELATED = settings.get('related', {})
if not VAULT.is_absolute() or not CS.resolve().is_relative_to(VAULT.resolve()):
    raise ValueError('The course location must be inside the configured vault.')

def site_path(name):
    return SITE+quote(name,safe='/') if PUBLIC else (ROOT/name).as_uri()
