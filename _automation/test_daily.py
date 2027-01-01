import os
from datetime import datetime, timedelta
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import daily
from sources import SHANGHAI, Story, parse_feed, allowed, FEEDS


NOW = datetime(2026, 2, 2, 0, 10, tzinfo=SHANGHAI)
BODY = ("The lab released a new artificial intelligence research dataset. "
        "The project documents how the examples were selected. " * 3)
URL = "https://www.theverge.com/test/1"
ITEM = Story("The Verge", URL, NOW, "AI research dataset", BODY)
DRAFT = dict(id=1, zh="实验室发布人工智能研究数据集", en="Lab releases a research dataset",
             summary_zh="实验室发布了一份供人工智能研究使用的新数据集。",
             summary_en="The laboratory published a new dataset for AI research.",
             evidence="a new artificial intelligence research dataset")
NOTE = dict(id=1, note_zh="项目还记录了样本的筛选方法。",
            note_en="The team documented how it chose the examples.",
            evidence="The project documents how the examples were selected")


def compose(draft=DRAFT, note=NOTE, supported=True):
    calls = []
    def call(provider, task, data):
        calls.append(provider)
        return {1: {daily.WRITE: draft, daily.CONTEXT: note, daily.REVIEW: {"supported": supported}}[task]}
    result = daily.compose([ITEM], call)
    return result, calls


class ReportTests(unittest.TestCase):
    def test_streams_must_complete_and_contain_no_error(self):
        events = (b': ping\n\ndata: {"choices":[{"delta":{"content":"hello"}}]}\n'
                  b'data: {"choices":[{"delta":{"content":" world"},"finish_reason":"stop"}]}\n'
                  b'data: {"choices":[],"usage":{}}\n')
        self.assertEqual(daily.completion(events + b'data: [DONE]\n'), "hello world")
        for raw in [events, events + b'data: {"error":{}}\ndata: [DONE]\n',
                    events.replace(b'"stop"', b'"length"') + b'data: [DONE]\n']:
            with self.assertRaises(ValueError):
                daily.completion(raw)
        self.assertEqual(daily.completion(b'{"choices":[{"message":{"content":"json"}}]}'), "json")

    def test_links_are_owned_by_the_publisher(self):
        for url in ["http://www.theverge.com/a", "https://www.theverge.com.example.org/x",
                    "https://www.theverge.com@evil.test/x", "https://www.theverge.com/{%include%}",
                    "https://www.theverge.com/opinion/123", "//www.theverge.com/x"]:
            self.assertFalse(allowed(url, FEEDS[ITEM.outlet]))

    def test_dated_ai_feeds_only(self):
        for tag, link, body in (("entry", f'<link href="{URL}"/>', 'content'),
                                ("item", f'<link>{URL}</link>', 'description')):
            def parse(date, content=BODY):
                xml = f'<{tag}><title>Research</title>{link}<published>{date}</published><{body}>{content}</{body}></{tag}>'
                xml = f"<feed>{xml}</feed>" if tag == "entry" else f"<rss><channel>{xml}</channel></rss>"
                return list(parse_feed(ITEM.outlet, xml.encode(), NOW))
            self.assertEqual(len(parse(NOW.isoformat())), 1)
            for stamp in [NOW - timedelta(hours=49), NOW + timedelta(minutes=1)]:
                self.assertFalse(parse(stamp.isoformat()))
            self.assertFalse(parse("not a date"))
            self.assertFalse(parse(NOW.isoformat(), "unrelated text " * 40))

    def test_requires_agnes_and_both_sources_of_evidence(self):
        rows, calls = compose()
        self.assertEqual(calls, ["FREEAI", "AGNES", "FREEAI"])
        md = daily.markdown("2026-02-02", rows)
        for text in [URL, "Agnes AI", DRAFT["summary_zh"], NOTE["note_en"]]:
            self.assertIn(text, md)
        self.assertNotIn(NOTE["evidence"], md)
        self.assertFalse(compose(note={})[0])
        self.assertFalse(compose(note={**NOTE, "evidence": DRAFT["evidence"]})[0])
        self.assertFalse(compose(draft={**DRAFT, "evidence": "this claim was never in the original"})[0])
        self.assertFalse(compose(supported=False)[0])

    def test_markup_and_urls_are_not_model_controlled(self):
        for text in ["<script>bad()</script>", "{{ site.data }}", "see https://example.org", "line\nbreak"]:
            self.assertFalse(compose(draft={**DRAFT, "en": text})[0])
        self.assertNotIn("[go]", daily.literal("[go](javascript:alert(1))"))

    def test_no_empty_or_overwritten_edition(self):
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, {
            "FREEAI_API_KEY": "dummy-free", "AGNES_API_KEY": "dummy-agnes"
        }), patch.object(daily, "candidates") as feeds:
            folder = Path(directory)
            feeds.return_value = []
            daily.generate(NOW, folder)
            self.assertFalse(list(folder.iterdir()))
            feeds.return_value = [ITEM]
            with patch.object(daily, "compose", return_value=[]), self.assertRaises(RuntimeError):
                daily.generate(NOW, folder)
            with patch.object(daily, "compose", return_value=[(ITEM, DRAFT, NOTE)]), \
                    patch.object(daily, "article_available", return_value=False), self.assertRaises(RuntimeError):
                daily.generate(NOW, folder)
            self.assertFalse(list(folder.iterdir()))
            target = folder / "2026-02-02.md"
            target.write_text("previous edition", encoding="utf-8")
            feeds.reset_mock()
            daily.generate(NOW, folder)
            feeds.assert_not_called()
            self.assertEqual(target.read_text(encoding="utf-8"), "previous edition")


if __name__ == "__main__":
    unittest.main()
