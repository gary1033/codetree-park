"""Exercise the worksheet and Canvas Markdown subset without installing Obsidian."""
from html import escape
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from reader.markdown import render


class ReaderMarkdown(unittest.TestCase):
    def setUp(self):
        self.refs = []

    def wiki(self, target, label):
        self.refs.append(('wiki', target, label))
        return '<a href="#note">' + escape(label) + '</a>'

    def link(self, target, label):
        self.refs.append(('link', target, label))
        return f'<a href="{escape(target)}">{escape(label)}</a>'

    def body(self, text):
        return render(text, self.wiki, self.link)

    def test_front_matter_and_canvas(self):
        html = self.body('\ufeff---\r\ntitle: "hidden"\r\n---\r\n# 公開標題\n\n'
                         '## [[學習地圖.canvas|甲 & 乙]]\n'
                         '**[[課程/A#前一步|回顧]]** · [看例子](https://example.org/?a=2&b=3)')
        self.assertNotIn('hidden', html)
        self.assertIn('<h1 data-heading="公開標題">公開標題</h1>', html)
        self.assertIn('<h2 data-heading="甲 &amp; 乙"><a href="#note">甲 &amp; 乙</a></h2>', html)
        self.assertIn('<strong><a href="#note">回顧</a></strong>', html)
        self.assertEqual(self.refs, [
            ('wiki', '學習地圖.canvas', '甲 & 乙'), ('wiki', '課程/A#前一步', '回顧'),
            ('link', 'https://example.org/?a=2&b=3', '看例子')])

    def test_exercise(self):
        html = self.body('> [!tip]- 核對操作\n> 1. `git init`\n> 2. `git status`\n>\n'
                         '> ~~~html\n> <i>[[不要連結]]</i>\n> ~~~\n\n'
                         '> [!warning] 注意\n> 保留紀錄\n\n'
                         '- [ ] 先猜\n  - 比對\n    檢核\n- [x] 完成')
        self.assertIn('<details class="callout tip"><summary>核對操作</summary>', html)
        self.assertIn('<ol><li><code>git init</code></li>', html)
        self.assertIn('<aside class="callout warning">', html)
        self.assertIn('<input type="checkbox"> 先猜', html)
        self.assertIn('<input type="checkbox" checked> 完成', html)
        self.assertIn('<ul><li>比對<br>檢核</li></ul>', html)
        self.assertIn('&lt;i&gt;[[不要連結]]&lt;/i&gt;', html)
        self.assertFalse(self.refs)

    def test_formulas_and_tables(self):
        html = self.body('> [!tip]+ 公式\n> $$\n> \\forall x < y\n> $$\n> $x$ 與 $y$\n\n'
                         '| `a|b` | 下一課 |\n| --- | --- |\n| | [[位置|名稱]] |\n\n'
                         '`$x$` 與 &lt;')
        self.assertIn('<div class="math display">\\forall x &lt; y</div>', html)
        self.assertEqual(html.count('<span class="math">'), 2)
        self.assertIn('<th><code>a|b</code></th>', html)
        self.assertIn('<td></td><td><a href="#note">名稱</a></td>', html)
        self.assertIn('<code>$x$</code> 與 &lt;', html)

    def test_diagram(self):
        html = self.body('```mermaid\nflowchart TD\n S["基礎<br>P1"]\n F["完成"]\n'
                         ' S --> B1["測試"]\n B1 --> F\n```')
        self.assertIn('基礎 P1 → <strong>測試</strong> → 完成', html)
        self.assertIn('<pre>', self.body('~~~mermaid\nother syntax\n~~~'))

    def test_markup_is_not_trusted(self):
        html = self.body('## "><img src=x>\n'
                         '&lt;script&gt; & <iframe src="data:unsafe"></iframe>\n'
                         '[甲](javascript:evil) [乙](data:text/html,abc) '
                         '[丙](file:///private) [[javascript:evil|丁]] '
                         '[戊](java&#x09;script:evil) [己](//example.org)\n'
                         '~~~html" onclick="x\n</code><script>1</script>\n~~~')
        self.assertFalse(self.refs)
        self.assertNotRegex(html, r'<(?:img|script|iframe|a )|onclick=')
        self.assertIn('&lt;script&gt;', html)
        self.assertIn('甲 乙 丙 丁 戊 己', html)


if __name__ == '__main__':
    unittest.main()
