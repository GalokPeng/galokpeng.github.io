"""Select dated AI reporting from publishers' own feeds. No web search or model-supplied URLs."""
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, replace
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from http.client import HTTPException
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
    "Ars Technica": "https://arstechnica.com/ai/feed/",
    "Engadget": "https://www.engadget.com/rss.xml",
    "The Decoder": "https://the-decoder.com/feed/",
    "SiliconANGLE": "https://siliconangle.com/category/ai/feed/",
    "9to5Google": "https://9to5google.com/feed/",
    "TechRadar": "https://www.techradar.com/feeds/tag/artificial-intelligence",
    "Tech Xplore": "https://techxplore.com/rss-feed/machine-learning-ai-news/",
    "Tom's Hardware": "https://www.tomshardware.com/feeds/tag/artificial-intelligence",
    "CNBC": "https://www.cnbc.com/id/19854910/device/rss/rss.html",
    "TechSpot": "https://www.techspot.com/backend.xml",
    "TechRepublic": "https://www.techrepublic.com/rssfeeds/topic/artificial-intelligence/",
    "Fortune": "https://fortune.com/feed/fortune-feeds/?id=3230629",
    "The Next Web": "https://thenextweb.com/feed",
    "The Hindu": "https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
    "The Japan Times": "https://www.japantimes.co.jp/feed/",
    "Semafor": "https://www.semafor.com/rss.xml",
    "ZDNET": "https://www.zdnet.com/rss/news/",
    "CNET": "https://www.cnet.com/rss/news/",
    "Mashable": "https://mashable.com/feeds/rss/tech",
    "404 Media": "https://www.404media.co/rss/",
    "Silicon Republic": "https://www.siliconrepublic.com/feed/",
    "New Scientist": "https://www.newscientist.com/subject/technology/feed/",
    "BBC News": "https://feeds.bbci.co.uk/news/technology/rss.xml",
    "PBS News": "https://www.pbs.org/newshour/feeds/rss/science",
    "ABC News": "https://abcnews.com/abcnews/technologyheadlines",
    "Los Angeles Times": "https://www.latimes.com/business/technology/rss2.0.xml",
    "South China Morning Post": "https://www.scmp.com/rss/36/feed/",
    "The Indian Express": "https://indianexpress.com/section/technology/feed/",
    "Al Jazeera": "https://www.aljazeera.com/xml/rss/all.xml",
    "MIT News": "https://news.mit.edu/rss/topic/artificial-intelligence2",
    "UC Berkeley News": "https://news.berkeley.edu/feed/",
    "Harvard Gazette": "https://news.harvard.edu/gazette/feed/",
}
# BBC publishes its feed and reporting on different, explicitly named hosts.
ARTICLE_HOSTS = {"feeds.bbci.co.uk": ("www.bbc.co.uk", "www.bbc.com")}
AI = re.compile(r"\b(ai|artificial intelligence|machine learning|deep learning|llms?|"
                r"chatgpt|openai|deepmind|gemini|claude|anthropic|deepseek|grok|"
                r"generative (models?|tools?)|language models?|chatbots?|neural networks?)\b", re.I)
EXCLUDE = re.compile(r"\b(sponsored|partner content|advertorial|coupon|deals|quiz|roundup|"
                     r"opinion|podcast|editorial|letters to the editor)\b", re.I)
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
        host = urlsplit(feed).netloc
        return (u.scheme == "https" and u.netloc in ARTICLE_HOSTS.get(host, (host,))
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


class ArticleText(HTMLParser):
    """Read public paragraphs in article containers, ignoring menus and scripts."""
    container = re.compile(r"article-?body|entry-content|single-post-content|article-contents", re.I)
    ignore = {"script", "style", "iframe", "noscript", "svg", "nav", "aside", "footer", "form"}
    void = set("area base br col embed hr img input link meta param source track wbr".split())

    def __init__(self):
        super().__init__()
        self.stack = []
        self.paragraph = []
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in self.void:
            return
        active, hidden = self.stack[-1][1:] if self.stack else (False, False)
        props = dict(attrs)
        active = active or tag == "article" or self.container.search(props.get("class") or "")
        hidden = hidden or tag in self.ignore or "hidden" in props or props.get("aria-hidden") == "true"
        self.stack.append((tag, bool(active), hidden))
        if tag == "p":
            self.paragraph = []

    def handle_data(self, data):
        if self.stack and self.stack[-1][1:] == (True, False) and any(t == "p" for t, *_ in self.stack):
            self.paragraph.append(data)

    def handle_endtag(self, tag):
        if tag == "p":
            line = " ".join("".join(self.paragraph).split())
            if len(line) >= 60 and not re.search(r"subscribe|newsletter|affiliate links|sign up for", line, re.I):
                self.parts.append(line)
            self.paragraph = []
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break


def verify_article(story):
    """Short RSS teasers need more evidence from the same publisher before drafting."""
    if not allowed(story.url, FEEDS[story.outlet]):
        return None
    try:
        request = Request(story.url, headers={"User-Agent": USER_AGENT})
        with build_opener(Direct).open(request, timeout=12) as response:
            if response.status != 200 or response.headers.get_content_type() != "text/html":
                return None
            raw = response.read(1_500_000 if len(story.body) < 1000 else 512)
            if not raw.strip():
                return None
            if len(story.body) < 1000:
                parser = ArticleText()
                parser.feed(raw.decode("utf-8", "replace"))
                article = " ".join(parser.parts)[:3000]
                if len(article) > len(story.body) and AI.search(story.title + " " + article[:850]):
                    story = replace(story, body=article)
            return story if len(story.body) >= 240 else None
    except (OSError, HTTPException, ValueError):
        return None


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
        # A brief or empty teaser still needs a full, accessible article in verify_article().
        if EXCLUDE.search(title + " " + body[:90]):
            continue
        if AI.search(title + " " + body[:850]):
            yield Story(outlet, url, date, title[:250], body[:4000])


def candidates(now, previous, exclude=()):
    def read(outlet):
        try:
            items = list(parse_feed(outlet, fetch(FEEDS[outlet], 4_000_000), now))
            print(f"{outlet} — {len(items)} recent candidates", flush=True)
            return items
        except (OSError, HTTPException, ET.ParseError, ValueError) as exc:
            print(f"{outlet} unavailable ({type(exc).__name__})", flush=True)
            return []

    with ThreadPoolExecutor(max_workers=6) as workers:
        results = workers.map(read, [name for name in FEEDS if name not in exclude])
        pool = [entry for items in results for entry in items]
    pool.sort(key=lambda s: s.published, reverse=True)
    rounds = [[], [], []]
    seen, titles = set(previous), set()
    counts = {}
    for item in pool:
        key = re.sub(r"\W", "", item.title.casefold())
        slot = counts.get(item.outlet, 0)
        if item.url in seen or key in titles or slot >= len(rounds):
            continue
        seen.add(item.url)
        titles.add(key)
        counts[item.outlet] = slot + 1
        rounds[slot].append(item)
    # Give every publisher a chance before considering its second and third choices.
    return [story for group in rounds for story in group]
