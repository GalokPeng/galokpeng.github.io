import os
import json
from dataclasses import replace
from datetime import datetime, timedelta
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import check_discovery
import daily
import illustrate
import sources
from sources import SHANGHAI, Story, parse_feed, allowed, FEEDS, verify_article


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


def sample_pool():
    return [replace(ITEM, outlet=name, url=feed.rsplit("/", 1)[0] + f"/story/{i}",
                    title=f"AI research project {i}") for i, (name, feed) in enumerate(FEEDS.items())]


def accept(batch, call=None, *, covered=()):
    return [(s, dict(DRAFT, en=s.title, zh="项目 " + s.title), NOTE) for s in batch]


class DiscoveryTests(unittest.TestCase):
    def test_english_route_is_stable_without_another_copy_of_the_report(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            day = "2026-02-02"
            daily.ensure_english_route(day, root)
            path = root / "en" / "ai-daily-report" / day / "index.html"
            self.assertEqual(path.read_text(encoding="utf-8"), f'---\nlayout: daily\nsection: daily\nissue: "{day}"\n---\n')
            daily.ensure_english_route(day, root)
            path.write_text("custom content", encoding="utf-8")
            with self.assertRaises(RuntimeError):
                daily.ensure_english_route(day, root)
            self.assertEqual(path.read_text(encoding="utf-8"), "custom content")

    def test_published_edition_must_reach_all_discovery_pages(self):
        day = "2026-02-02"
        site, archive = check_discovery.SITE, check_discovery.ARCHIVE
        path = archive + day + "/"
        url = site + path
        pages = {archive + "feed.xml": f"<rss><channel><item><link>{url}</link><guid>{url}</guid></item></channel></rss>"}
        entries = []
        for prefix, lang in (("", "zh-CN"), ("/en", "en")):
            urls = [site + prefix + p for p in ("/", archive, path)]
            graph = [{"@type": "Article", "datePublished": day, "url": urls[-1], "inLanguage": lang},
                     {"@type": "BreadcrumbList", "itemListElement": [{"item": v} for v in urls]}]
            for p in ("/", archive, path):
                location = site + prefix + p
                links = "".join(f'<link rel="alternate" hreflang="{code}" href="{site + folder + p}"/>'
                                for code, folder in (("zh-CN", ""), ("en", "/en"), ("x-default", "")))
                entries.append(f"<url><loc>{location}</loc><lastmod>{day}</lastmod>{links}</url>")
                pages[prefix + p] = (f'<html lang="{lang}"><link rel="canonical" href="{location}">{links}'
                                     f'<a href="{prefix + path}">Latest</a>')
            pages[prefix + path] += '<script type="application/ld+json">' + json.dumps({"@graph": graph}) + "</script>"
        pages["/sitemap.xml"] = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(entries) + "</urlset>"
        def read(route):
            return pages[route].encode()
        check_discovery.verify(day, read)
        for route, doc in pages.copy().items():
            with self.subTest(route=route), patch.dict(pages, {route: doc.replace(day, "2026-02-01")}):
                with self.assertRaises(ValueError):
                    check_discovery.verify(day, read)


class IllustrationTests(unittest.TestCase):
    @patch.dict(os.environ, {"AGNES_API_KEY": "dummy"})
    @patch("illustrate.fetch")
    def test_agnes_prompt_does_not_send_headline_as_copy(self, fetch):
        fetch.return_value = b'{"data":[{"b64_json":"YWJj"}]}'
        scene = "An open lock beside a plain glass chip."
        entry = daily.story_info(ITEM, DRAFT, dict(NOTE, scene=scene))
        self.assertEqual(illustrate.request_art(entry), b"abc")
        payload = json.loads(fetch.call_args.kwargs["data"])
        self.assertEqual(payload["model"], "agnes-image-2.5-flash")
        self.assertEqual(payload["extra_body"]["response_format"], "b64_json")
        self.assertIn(scene, payload["prompt"])
        self.assertNotIn(DRAFT["en"], payload["prompt"])
        self.assertIn("No words", payload["prompt"])
        self.assertNotIn("scene", daily.story_info(ITEM, DRAFT, dict(NOTE, scene="{{site}}")))

    @patch.dict(os.environ, {"AGNES_API_KEY": "dummy"})
    @patch("illustrate.fetch")
    def test_never_send_key_to_image_storage(self, fetch):
        storage = "https://storage.googleapis.com/agnes-aigc/example.png"
        fetch.side_effect = [json.dumps({"data": [{"url": storage}]}).encode(), b"image"]
        self.assertEqual(illustrate.request_art(DRAFT), b"image")
        self.assertNotIn("headers", fetch.call_args.kwargs)
        fetch.side_effect = [b'{"data":[{"url":"https://storage.googleapis.com.example.com/agnes-aigc/a"}]}']
        with self.assertRaises(RuntimeError):
            illustrate.request_art(DRAFT)
        self.assertEqual(fetch.call_count, 3)

    def test_detects_writing_and_rejects_invalid_files(self):
        header = "level\tconf\ttext\n"
        for word in ("A", "字", "2027", "Agnes", "数字"):
            self.assertEqual(illustrate.detected_marks(header + f"5\t90\t{word}\n"), {word.casefold()})
        self.assertFalse(illustrate.detected_marks(header + "1\t-1\t\n"))
        with self.assertRaises(ValueError):
            illustrate.prepare(b"<svg onload='bad()'>")

    @patch("illustrate.run_tool", return_value=b"bitmap")
    @patch("illustrate.read_marks")
    @patch("illustrate.vision_clear")
    def test_require_visual_review_for_inconsistent_marks(self, vision, read_marks, run):
        read_marks.side_effect = [{"Q"}, {"Q"}, set(), {"Q"}, set(), {"W"}, {"V"}]
        self.assertFalse(illustrate.no_lettering(b"marked"))
        self.assertTrue(illustrate.no_lettering(b"unmarked"))
        vision.assert_not_called()
        vision.side_effect = [False, True]
        self.assertFalse(illustrate.no_lettering(b"uncertain"))
        self.assertTrue(illustrate.no_lettering(b"unmarked"))

    @patch.dict(os.environ, {"AGNES_API_KEY": "dummy"})
    @patch("illustrate.run_tool", return_value=b"bitmap")
    @patch("illustrate.fetch")
    def test_require_unambiguous_vision_answer(self, fetch, run):
        for answer in ("CLEAR", "REJECT", "not CLEAR", "UNSURE"):
            fetch.return_value = json.dumps({"choices": [{"message": {"content": answer}}]}).encode()
            self.assertEqual(illustrate.vision_clear(b"image"), answer == "CLEAR")
        self.assertEqual(fetch.call_args.args[0], daily.APIS["AGNES"][0])

    @patch("illustrate.time.sleep")
    @patch("illustrate.request_art", return_value=b"raw")
    @patch("illustrate.prepare", side_effect=[None, b"previous", b"new"])
    def test_retries_lettering_and_duplicates(self, prepare, request, sleep):
        self.assertEqual(illustrate.generate_image(DRAFT, {b"previous"}), b"new")
        self.assertEqual(request.call_count, 3)
        self.assertTrue(request.call_args.kwargs["retry"])

    @patch("illustrate.time.sleep")
    @patch("illustrate.generate_image", side_effect=[b"first", RuntimeError("offline"), b"second"])
    def test_illustration_interruption_preserves_finished_art(self, generate, sleep):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target = root / "_daily" / "2026-02-02.md"
            target.parent.mkdir()
            target.write_text(daily.markdown(target.stem, accept(sample_pool()[:2])), encoding="utf-8")
            with self.assertRaisesRegex(RuntimeError, "offline"):
                illustrate.illustrate(target.stem, root)
            first, second = daily.read_index(target.read_text(encoding="utf-8"))
            self.assertEqual((root / first["image"].lstrip("/")).read_bytes(), b"first")
            self.assertNotIn("image", second)
            illustrate.illustrate(target.stem, root)
            self.assertEqual(generate.call_count, 3)
            self.assertEqual(target.read_text(encoding="utf-8").count('class="story-art"'), 2)

    @patch("illustrate.time.sleep")
    @patch("illustrate.generate_image", side_effect=[b"first", None, b"second"])
    def test_only_fill_missing_images_and_preserve_bilingual_copy(self, generate, sleep):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target = root / "_daily" / "2026-02-02.md"
            target.parent.mkdir()
            original = daily.markdown(target.stem, accept(sample_pool()[:2]))
            target.write_text(original, encoding="utf-8")
            illustrate.illustrate(target.stem, root)
            self.assertEqual(target.read_text(encoding="utf-8").count('class="story-art"'), 1)
            illustrate.illustrate(target.stem, root)
            result = target.read_text(encoding="utf-8")
            self.assertEqual(result.count('class="story-art"'), 2)
            self.assertEqual(result.count(DRAFT["summary_zh"]), original.count(DRAFT["summary_zh"]))
            self.assertEqual(result.count(NOTE["note_en"]), 2)
            for i, row in enumerate(daily.read_index(result), 1):
                self.assertEqual(row["image"], f"/ai-daily-report/images/2026-02-02/{i:02d}.webp")
                self.assertTrue((root / row["image"].lstrip("/")).is_file())
            illustrate.illustrate(target.stem, root)
            self.assertEqual(generate.call_count, 3)
            self.assertEqual(target.read_text(encoding="utf-8"), result)


class ReportTests(unittest.TestCase):
    @patch("sources.build_opener")
    def test_short_feeds_need_public_article_text(self, opener):
        response = opener.return_value.open.return_value.__enter__.return_value
        response.status = 200
        response.headers.get_content_type.return_value = "text/html"
        teaser = replace(ITEM, body=BODY[:90])
        unrelated = f"<aside><p>{BODY}</p></aside><script>{BODY}</script><p hidden>{BODY}</p>"
        response.read.return_value = f"<nav><p>{BODY}</p></nav><article>{unrelated}</article>".encode()
        self.assertIsNone(verify_article(teaser))
        response.read.return_value = f'<div class="entry-content"><p>{BODY}</p>{unrelated}</div>'.encode()
        self.assertEqual(verify_article(teaser).body, BODY.strip())
        response.status = 403
        self.assertIsNone(verify_article(ITEM))
        self.assertIsNone(verify_article(replace(ITEM, url="https://other.test/item")))

    def test_no_four_story_limit(self):
        def respond(provider, task, data):
            value = {daily.WRITE: DRAFT, daily.CONTEXT: NOTE, daily.REVIEW: {"supported": True}}[task]
            return {s["id"]: value for s in data["candidates"]}
        self.assertEqual(len(daily.compose(sample_pool()[:6], respond)), 6)

    @patch("daily.verify_article", side_effect=lambda s: s)
    def test_refill_rejected_stories_without_repeat_outlets(self, verify):
        pool = sample_pool()[:5]
        pool += [replace(s, url=s.url + "/reserve", title=s.title + " follow up") for s in pool]
        def partial(batch, call, *, covered):
            if not covered:
                return accept(batch[1:])
            self.assertEqual(len(covered), 3)
            self.assertEqual(batch, [pool[4], pool[5]])
            return accept(batch)
        with patch.object(daily, "compose", side_effect=partial):
            selected = daily.select_stories(pool, [])
        self.assertEqual(len(selected), 5)
        self.assertEqual(len({row[0].outlet for row in selected}), 5)
        self.assertEqual(verify.call_count, 6)

    @patch("daily.verify_article", side_effect=lambda s: s)
    @patch("daily.compose", side_effect=accept)
    def test_duplicate_headlines_and_publishers_cannot_make_five(self, compose_mock, verify):
        pool = sample_pool()[:5]
        for duplicate in [dict(title=pool[0].title.upper()), dict(outlet=pool[0].outlet), dict(url=pool[0].url)]:
            with self.subTest(duplicate=duplicate):
                selected = daily.select_stories(pool[:4] + [replace(pool[4], **duplicate)], [])
                self.assertEqual([row[0] for row in selected], pool[:4])

    @patch("daily.verify_article", side_effect=lambda s: s)
    def test_keep_approved_batch_when_next_review_fails(self, verify):
        pool = sample_pool()[:7]
        with patch.object(daily, "compose", side_effect=[accept(pool[:2]), RuntimeError("offline")]):
            self.assertEqual(daily.select_stories(pool, []), accept(pool[:2]))
        self.assertEqual(verify.call_count, 7)
        with patch.object(daily, "compose", side_effect=RuntimeError("offline")), self.assertRaises(RuntimeError):
            daily.select_stories(pool, [])

    @patch("daily.verify_article", side_effect=lambda s: s)
    @patch("daily.compose", side_effect=accept)
    def test_avoid_repeat_news_across_publishers_and_editions(self, compose_mock, verify):
        pool = sample_pool()[:3]
        recent = [pool[0].title.upper()]
        self.assertEqual(daily.select_stories(pool, [], recent), accept(pool[1:]))
        self.assertEqual(compose_mock.call_args.kwargs["covered"], recent)

    @patch.dict(os.environ, {"AGNES_API_KEY": "dummy-agnes"})
    @patch("daily.verify_article", side_effect=lambda s: s)
    @patch("daily.compose", side_effect=accept)
    @patch("daily.candidates")
    def test_publish_short_edition_only_after_checking_available_candidates(self, feeds, compose_mock, verify):
        with tempfile.TemporaryDirectory() as path:
            folder = Path(path)
            target = folder / "2026-02-02.md"
            pool = sample_pool()[:7]
            feeds.return_value = pool
            compose_mock.side_effect = [[], accept(pool[-1:])]
            daily.generate(NOW, folder)
            self.assertEqual(verify.call_count, 7)
            original = target.read_text(encoding="utf-8")
            self.assertEqual([s["url"] for s in daily.read_index(original)], [pool[-1].url])
            feeds.return_value = []
            daily.generate(NOW, folder)
            self.assertEqual(target.read_text(encoding="utf-8"), original)
            self.assertEqual(feeds.call_args.args[1:], ({pool[-1].url}, {pool[-1].outlet}))

    @patch.dict(os.environ, {"AGNES_API_KEY": "dummy-agnes"})
    @patch("daily.verify_article", side_effect=lambda s: s)
    @patch("daily.compose", side_effect=accept)
    @patch("daily.candidates")
    def test_extend_existing_edition_once_and_preserve_edits(self, feeds, compose_mock, verify):
        with tempfile.TemporaryDirectory() as path:
            folder = Path(path)
            target = folder / "2026-02-02.md"
            original = daily.markdown(target.stem, [(ITEM, DRAFT, NOTE)]).replace(NOTE["note_en"], "Edited note.")
            target.write_text(original, encoding="utf-8")
            feeds.return_value = sample_pool()[:4]
            daily.generate(NOW, folder)
            partial = target.read_text(encoding="utf-8")
            self.assertEqual(len(daily.read_index(partial)), 4)
            self.assertIn(original.split("\n---\n")[1], partial)
            feeds.return_value = sample_pool()[:5]
            daily.generate(NOW, folder)
            result = target.read_text(encoding="utf-8")
            self.assertIn(partial.split("\n---\n")[1], result)
            self.assertIn('id="story-5"', result)
            self.assertEqual(len(daily.read_index(result)), 5)
            self.assertEqual(compose_mock.call_args_list[0].kwargs["covered"], [DRAFT["en"]])
            self.assertEqual(len(compose_mock.call_args.kwargs["covered"]), 4)
            feeds.reset_mock()
            daily.generate(NOW, folder)
            feeds.assert_not_called()
            self.assertEqual(target.read_text(encoding="utf-8"), result)

    def test_retry_after(self):
        self.assertEqual(daily.retry_delay("75"), 75)
        self.assertEqual(daily.retry_delay("invalid"), 0)
        self.assertEqual(daily.retry_delay(None), 0)
        with patch("daily.time.time", return_value=0):
            self.assertEqual(daily.retry_delay("Thu, 01 Jan 1970 00:01:00 GMT"), 60)

    @patch.dict(os.environ, {"FREEAI_API_KEY": "dummy"})
    @patch("daily.time.monotonic", return_value=100)
    @patch("daily.time.sleep")
    @patch("daily.fetch", side_effect=TimeoutError)
    def test_provider_retry_cannot_consume_publication_window(self, fetch, sleep, clock):
        with self.assertRaisesRegex(RuntimeError, "window ended"):
            daily.ask("FREEAI", daily.WRITE, [], deadline=103)
        self.assertEqual(fetch.call_args.kwargs["timeout"], 3)
        sleep.assert_not_called()

    @patch.dict(os.environ, {"FREEAI_API_KEY": "dummy"})
    @patch("daily.time.sleep")
    def test_backup_uses_the_same_source_and_provider(self, sleep):
        replies = [b'data: {"error":{"code":"upstream_timeout"}}\n',
                   b'{"choices":[{"message":{"content":"{\\"items\\":[]}"}}]}']
        with patch("daily.fetch", side_effect=replies) as fetch:
            self.assertEqual(daily.ask("FREEAI", daily.WRITE, [{"id": 1}]), {})
        first, retry = [json.loads(c.kwargs["data"]) for c in fetch.call_args_list]
        self.assertEqual(first.pop("model"), "auto/coding:free")
        self.assertEqual(retry.pop("model"), "auto/chat:free")
        self.assertEqual(first, retry)
        self.assertEqual(fetch.call_args_list[0].args[0], fetch.call_args_list[1].args[0])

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
        self.assertTrue(allowed("https://www.bbc.com/news/articles/test", FEEDS["BBC News"]))
        self.assertFalse(allowed("https://www.bbc.com.fake.test/news/articles/test", FEEDS["BBC News"]))
        self.assertFalse(allowed("https://www.bbc.com/news/articles/test", FEEDS[ITEM.outlet]))

    def test_publisher_variety_before_reserve_candidates(self):
        first, second = sample_pool()[:2]
        other = replace(first, url=URL + "/other", title="New AI dataset", published=NOW - timedelta(hours=1))
        older = replace(second, published=NOW - timedelta(hours=2))
        feeds = {s.outlet: FEEDS[s.outlet] for s in (first, second)}
        def parsed(outlet, raw, now):
            return [first, other] if outlet == first.outlet else [older]
        with patch.object(sources, "FEEDS", feeds), patch("sources.fetch"), patch("sources.parse_feed", parsed):
            self.assertEqual(sources.candidates(NOW, set()), [first, older, other])
            self.assertEqual(sources.candidates(NOW, {first.url}, {second.outlet}), [other])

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
        self.assertEqual(calls, ["AGNES", "AGNES", "AGNES"])
        md = daily.markdown("2026-02-02", rows)
        for text in [URL, "Agnes AI", DRAFT["summary_zh"], NOTE["note_en"]]:
            self.assertIn(text, md)
        self.assertNotIn(NOTE["evidence"], md)
        self.assertFalse(compose(note={})[0])
        self.assertFalse(compose(note={**NOTE, "note_en": "Speculation spread on social media."})[0])
        self.assertFalse(compose(note={**NOTE, "note_zh": "网传更多消息。"})[0])
        self.assertFalse(compose(note={**NOTE, "evidence": DRAFT["evidence"]})[0])
        self.assertFalse(compose(note={**NOTE, "note_en": "A new dataset for AI research."})[0])
        self.assertFalse(compose(note={**NOTE, "note_zh": DRAFT["summary_zh"]})[0])
        self.assertFalse(compose(draft={**DRAFT, "evidence": "this claim was never in the original"})[0])
        self.assertFalse(compose(supported=False)[0])

    @patch.dict(os.environ, {"FREEAI_API_KEY": "dummy"})
    def test_only_drafts_and_reviews_can_use_the_backup(self):
        calls = []
        def fail_agnes(provider, task, inputs):
            calls.append(provider)
            if provider == "AGNES":
                raise RuntimeError("API unavailable")
            return {1: {"supported": True}}
        for task in [daily.WRITE, daily.REVIEW]:
            calls.clear()
            daily.editorial(task, [], fail_agnes)
            self.assertEqual(calls, ["AGNES", "FREEAI"])
        calls.clear()
        with self.assertRaises(RuntimeError):
            daily.editorial(daily.CONTEXT, [], fail_agnes)
        self.assertEqual(calls, ["AGNES"])

    def test_markup_and_urls_are_not_model_controlled(self):
        for text in ["<script>bad()</script>", "{{ site.data }}", "see https://example.org", "line\nbreak"]:
            self.assertFalse(compose(draft={**DRAFT, "en": text})[0])
        self.assertNotIn("[go]", daily.literal("[go](javascript:alert(1))"))

    def test_reviewed_highlights_use_only_known_story_links(self):
        rows = accept(sample_pool()[:2])
        past = [{"issue": "2026-02-01", "story": 3, "title": "Lab announces plans"}]
        refs = [{"id": i, "evidence": DRAFT["evidence"]} for i in [1, 2]]
        proposal = {"zh": DRAFT["summary_zh"], "en": DRAFT["summary_en"], "sources": refs,
                    "prior": 1, "current": 2, "url": "https://untrusted.test"}
        def run(row, supported=True, follow=True):
            def call(provider, task, data, *, deadline):
                self.assertEqual(provider, "AGNES")
                if task == daily.BRIEF:
                    return {1: row}
                self.assertEqual(task, daily.CHECK_BRIEF)
                return {1: {"supported": supported, "follow_up": follow}}
            return daily.highlights(rows, past, call=call)
        approved = run(proposal)
        self.assertEqual(approved["sources"], [1, 2])
        self.assertEqual(approved["prior"], {"issue": "2026-02-01", "story": 3, "current": 2})
        self.assertNotIn("prior", run(proposal, follow=False))
        self.assertNotIn("prior", run(dict(proposal, prior=5)))
        self.assertIsNone(run(proposal, supported=False))
        for invalid in [dict(zh="测试数据 {{site}}"), dict(en="See https://other.test"),
                        dict(sources=[refs[0], refs[0]]), dict(sources=[refs[0], {"id": 9}]),
                        dict(sources=[refs[0], {"id": 2, "evidence": "not in the article body"}])]:
            self.assertIsNone(run(dict(proposal, **invalid)))
        text = daily.markdown("2026-02-02", rows, brief=approved)
        self.assertNotIn("untrusted.test", text)
        self.assertNotIn(DRAFT["evidence"], text)
        self.assertEqual(len(daily.read_index(text)), 2)
        filled = daily.markdown("2026-02-02", accept(sample_pool()[2:4]), text)
        self.assertIn("brief: " + json.dumps(approved, ensure_ascii=False), filled)
        self.assertEqual(len(daily.read_index(filled)), 4)

    @patch.dict(os.environ, {"AGNES_API_KEY": "dummy-agnes"})
    @patch("daily.verify_article", side_effect=lambda s: s)
    @patch("daily.compose", side_effect=accept)
    @patch("daily.candidates", side_effect=lambda *args: sample_pool())
    def test_new_complete_edition(self, feeds, compose_mock, verify):
        with tempfile.TemporaryDirectory() as path:
            folder = Path(path)
            def unavailable(*args):
                raise RuntimeError("offline")
            daily.generate(NOW, folder, write_brief=unavailable)
            text = (folder / "2026-02-02.md").read_text(encoding="utf-8")
            stories = daily.read_index(text)
            self.assertNotIn("brief: ", text)
            self.assertEqual([len(c.args[0]) for c in compose_mock.call_args_list], [4, 4])
            self.assertEqual(len(stories), 8)
            self.assertEqual(len({s["outlet"] for s in stories}), 8)
            self.assertEqual(text.count("Context · Agnes AI"), 8)

    def test_no_empty_or_overwritten_edition(self):
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, {
            "FREEAI_API_KEY": "dummy-free", "AGNES_API_KEY": "dummy-agnes"
        }), patch.object(daily, "candidates") as feeds:
            folder = Path(directory)
            feeds.return_value = []
            with self.assertRaises(RuntimeError):
                daily.generate(NOW, folder)
            self.assertFalse(list(folder.iterdir()))
            feeds.return_value = sample_pool()[:5]
            with patch.object(daily, "verify_article", side_effect=lambda s: s), \
                    patch.object(daily, "compose", return_value=[]), self.assertRaises(RuntimeError):
                daily.generate(NOW, folder)
            with patch.object(daily, "verify_article", return_value=None), self.assertRaises(RuntimeError):
                daily.generate(NOW, folder)
            self.assertFalse(list(folder.iterdir()))
            target = folder / "2026-02-02.md"
            target.write_text("previous edition", encoding="utf-8")
            feeds.reset_mock()
            with self.assertRaises(RuntimeError):
                daily.generate(NOW, folder)
            feeds.assert_not_called()
            self.assertEqual(target.read_text(encoding="utf-8"), "previous edition")


if __name__ == "__main__":
    unittest.main()
