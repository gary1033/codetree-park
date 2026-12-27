"""Shared formatting for the exercise pack and Obsidian."""
import re

TICK=chr(96)


def text(v):
    # Literal mathematical brackets, comparison operators and symbols in prose
    # should not be interpreted as empty wiki-links, formatting or HTML.
    return re.sub(r'([\\\[\]*_<>])',r'\\\1',v)


def simple(expression):
    return TICK+expression+TICK
