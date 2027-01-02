"""Check the public links created by the Pages build, independently of Google."""
from datetime import datetime
from http.client import HTTPException
import json
import re
import sys
import time
from xml.etree import ElementTree as ET

from sources import SHANGHAI, fetch


SITE = "https://galok.cn"
ARCHIVE = "/ai-daily-report/"


def verify(day, read):
    sitemap = ET.fromstring(read("/sitemap.xml"))
    records = {entry.findtext("{*}loc"): entry for entry in sitemap.findall("{*}url")}
    feed = ET.fromstring(read(ARCHIVE + "feed.xml"))
    url = SITE + ARCHIVE + day + "/"
    if feed.findtext("channel/item/link") != url or feed.findtext("channel/item/guid") != url:
        raise ValueError("The latest RSS item does not match the edition")
    paths = ("/", ARCHIVE, ARCHIVE + day + "/")
    for prefix, language in (("", "zh-CN"), ("/en", "en")):
        urls = [SITE + prefix + path for path in paths]
        for path, location in zip(paths, urls):
            item = records.get(location)
            if item is None or item.findtext("{*}lastmod") != day:
                raise ValueError(f"Sitemap is missing the current date for {location}")
            expected = {"zh-CN": SITE + path, "en": SITE + "/en" + path, "x-default": SITE + path}
            alternates = {link.get("hreflang"): link.get("href") for link in item.findall("{*}link")}
            if alternates != expected:
                raise ValueError(f"Incorrect sitemap alternates for {location}")
            html = read(prefix + path).decode("utf-8")
            if f'<html lang="{language}">' not in html or f'rel="canonical" href="{location}"' not in html:
                raise ValueError(f"Wrong language or canonical URL on {location}")
            if any(f'hreflang="{lang}" href="{href}"' not in html for lang, href in expected.items()):
                raise ValueError(f"Missing language links on {location}")
            if path != paths[-1] and f'href="{prefix + paths[-1]}"' not in html:
                raise ValueError(f"Missing edition link on {location}")
        verify_article(html, urls, day, language)


def verify_article(html, urls, day, language):
    block = re.search(r'<script type="application/ld\+json">(.+?)</script>', html, re.S)
    if not block:
        raise ValueError("Missing structured data")
    graph = json.loads(block[1])["@graph"]
    article = next((node for node in graph if node["@type"] == "Article"), {})
    crumbs = next((node for node in graph if node["@type"] == "BreadcrumbList"), {})
    if (article.get("url") != urls[-1] or article.get("datePublished") != day
            or article.get("inLanguage") != language):
        raise ValueError("Article metadata does not match the edition")
    if [item["item"] for item in crumbs.get("itemListElement", [])] != urls:
        raise ValueError("Invalid breadcrumb links")


if __name__ == "__main__":
    day = datetime.now(SHANGHAI).date().isoformat()
    for attempt in range(4):
        try:
            verify(day, lambda path: fetch(SITE + path, 6_000_000, timeout=8))
            print(f"Verified bilingual home, archive, sitemap, RSS and structured data for {day}.")
            break
        except (OSError, HTTPException, ValueError, ET.ParseError, KeyError, TypeError) as error:
            reason = str(error) if type(error) is ValueError else type(error).__name__
            print(f"Discovery check {attempt + 1} failed ({reason}).", flush=True)
            if attempt == 3:
                sys.exit("::error::Check the live edition, home, archive, sitemap and RSS feed.")
            time.sleep(12)
