"""Select dated reporting from publishers' own AI desks. No web search or model-supplied URLs."""
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
import re
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree as ET


FEEDS = {
    "The Verge": "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    "MIT Technology Review": "https://www.technologyreview.com/topic/artificial-intelligence/feed/",
    "IEEE Spectrum": "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss",
    "The Guardian": "https://www.theguardian.com/technology/artificialintelligenceai/rss",
    "TechCrunch": "https://techcrunch.com/category/artificial-intelligence/feed/",
    "WIRED": "https://www.wired.com/feed/tag/ai/latest/rss",
}
AI = re.compile(r"\b(ai|artificial intelligence|machine learning|deep learning|llms?|"
                r"chatgpt|openai|deepmind|gemini|claude|anthropic|deepseek|grok|"
                r"generative (models?|tools?)|language models?|chatbots?|neural networks?)\b", re.I)
EXCLUDE = re.compile(r"\b(sponsored|partner content|advertorial|coupon|deals?|quiz|roundup)\b", re.I)
SHANGHAI = timezone(timedelta(hours=8))
USER_AGENT = "GalokDaily/1.0 (+https://galok.cn/ai-daily-report/)"


@dataclass(frozen=True)
class Story:
    outlet: str
    url: str
    published: datetime
    title: str
    body: str


def allowed(url, feed):
    try:
        u = urlsplit(url)
        return (u.scheme == "https" and u.netloc == urlsplit(feed).netloc
                and u.path not in ("", "/") and not u.query and not u.fragment
                and not re.search(r'[\s<>"{}\\\x00-\x1f]', url)
                and not re.search(r'/(opinion|commentisfree|sponsored|advertisement|deals|live)/', u.path))
    except ValueError:
        return False


class Direct(HTTPRedirectHandler):
    def redirect_request(self, *args):
        # Never send an Authorization header or following request to another endpoint.
        return None


def fetch(url, limit, *, headers=None, data=None, timeout=20):
    request = Request(url, data=data, headers={
        "User-Agent": USER_AGENT, **(headers or {})
    })
    with build_opener(Direct).open(request, timeout=timeout) as response:
        raw = response.read(limit + 1)
        if response.status != 200 or len(raw) > limit:
            raise ValueError("Unexpected publisher or API response")
        return raw


def article_available(story):
    """Verify a direct HTML article without following redirects or storing a copy."""
    if not allowed(story.url, FEEDS[story.outlet]):
        return False
    try:
        request = Request(story.url, headers={"User-Agent": USER_AGENT})
        with build_opener(Direct).open(request, timeout=12) as response:
            return (response.status == 200 and response.headers.get_content_type() == "text/html"
                    and bool(response.read(512).strip()))
    except (OSError, ValueError):
        return False


class Extractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "iframe", "noscript", "svg"):
            self.skip += 1
        if tag in ("p", "br", "div", "li"):
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "iframe", "noscript", "svg"):
            self.skip = max(0, self.skip - 1)

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def plain(text):
    parser = Extractor()
    parser.feed(text)
    parser.close()
    return " ".join("".join(parser.parts).split())


def parse_feed(outlet, raw, now):
    if b"<!DOCTYPE" in raw.upper() or b"<!ENTITY" in raw.upper():
        raise ValueError("Unexpected XML declarations")
    root = ET.fromstring(raw)
    for item in root.findall("./channel/item") + root.findall("{*}entry"):
        link = item.find("{*}link")
        if link is None:
            continue
        url = (link.get("href") or link.text or "").strip()
        url = url.split("#")[0].split("?")[0]
        if not allowed(url, FEEDS[outlet]):
            continue
        title = plain(item.findtext("{*}title") or "")
        stamp = item.findtext("{*}pubDate") or item.findtext("{*}published")
        if not title or not stamp:
            continue
        try:
            date = datetime.fromisoformat(stamp) if "T" in stamp[:12] else parsedate_to_datetime(stamp)
            if date.tzinfo is None or not timedelta(0) <= now - date <= timedelta(hours=48):
                continue
        except (ValueError, TypeError, OverflowError):
            continue
        body = max((plain(item.findtext("{*}" + tag) or "")
                    for tag in ("encoded", "content", "description", "summary")), key=len)
        body = re.split(r"Read (?:the )?(?:full|rest of the) (?:article|story)|Continue reading", body, flags=re.I)[0].strip()
        if len(body) < 240 or EXCLUDE.search(title + " " + body[:90]):
            continue
        if AI.search(title + " " + body[:850]):
            yield Story(outlet, url, date, title[:250], body[:4000])


def candidates(now, previous):
    pool = []
    available = 0
    for outlet, feed in FEEDS.items():
        try:
            items = list(parse_feed(outlet, fetch(feed, 4_000_000), now))
            available += 1
            pool.extend(items)
            print(f"{outlet} — {len(items)} recent candidates", flush=True)
        except (OSError, ET.ParseError, ValueError) as exc:
            print(f"{outlet} unavailable ({type(exc).__name__})", flush=True)
    if not available:
        raise RuntimeError("No publisher feeds available")
    pool.sort(key=lambda s: s.published, reverse=True)
    chosen, used = [], set()
    seen = set(previous)
    # Prefer publication diversity. Keep a small reserve for editorial rejections.
    for cap in (1, 2):
        for item in pool:
            key = re.sub(r"\W", "", item.title.lower())
            if item.url in seen or key in used or sum(s.outlet == item.outlet for s in chosen) >= cap:
                continue
            seen.add(item.url)
            used.add(key)
            chosen.append(item)
            if len(chosen) == 5:
                return chosen
    return chosen
