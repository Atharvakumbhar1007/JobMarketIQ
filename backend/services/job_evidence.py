"""Extract bounded, non-authoritative evidence from employer descriptions."""
import re
from html import unescape
from html.parser import HTMLParser

from backend.services.resume import extract_skills

MAX_DESCRIPTION = 60_000
EXPERIENCE = re.compile(
    r"\b(?:(?:at least|minimum(?: of)?|up to)\s+)?\d{1,2}(?:\s*(?:[-–—]|to)\s*\d{1,2}|\s*\+)?\s+years?\s+(?:of\s+)?(?:[\w-]+\s+){0,4}experience\b",
    re.I,
)


class _VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in {'script', 'style'}:
            self.hidden += 1
        if not self.hidden and tag in {'p', 'div', 'br', 'li', 'section', 'h1', 'h2', 'h3', 'tr'}:
            self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag in {'script', 'style'}:
            self.hidden = max(0, self.hidden - 1)
        if not self.hidden and tag in {'p', 'div', 'li', 'section', 'h1', 'h2', 'h3', 'tr'}:
            self.parts.append(' ')

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def description_evidence(content):
    unknown = {'description_status': 'unavailable', 'description_skills': [], 'experience_mentions': []}
    if not isinstance(content, str) or not content.strip():
        return unknown
    if len(content) > MAX_DESCRIPTION:
        return {**unknown, 'description_status': 'over_limit'}
    try:
        parser = _VisibleText()
        parser.feed(unescape(content))
        parser.close()
        text = ' '.join(''.join(parser.parts).split())
    except (ValueError, AssertionError):
        return unknown
    if not text:
        return unknown
    phrases = list(dict.fromkeys(m.group(0) for m in EXPERIENCE.finditer(text)))[:5]
    return {'description_status': 'available', 'description_skills': extract_skills(text),
            'experience_mentions': phrases}
