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
    path = ARCHIVE + day + "/"
    url = SITE + path
    for route in ("/", ARCHIVE):
        if f'href="{path}"' not in read(route).decode("utf-8"):
            raise ValueError(f"Missing edition link on {route}")
    sitemap = ET.fromstring(read("/sitemap.xml"))
    dates = {entry.findtext("{*}loc"): entry.findtext("{*}lastmod") for entry in sitemap.findall("{*}url")}
    if any(dates.get(location) != day for location in (SITE + "/", SITE + ARCHIVE, url)):
        raise ValueError("Sitemap does not list the latest updates")
    feed = ET.fromstring(read(ARCHIVE + "feed.xml"))
    if feed.findtext("channel/item/link") != url or feed.findtext("channel/item/guid") != url:
        raise ValueError("The latest RSS item does not match the edition")
    html = read(path).decode("utf-8")
    block = re.search(r'<script type="application/ld\+json">(.+?)</script>', html, re.S)
    if not block:
        raise ValueError("Missing structured data")
    graph = json.loads(block[1])["@graph"]
    article = next((node for node in graph if node["@type"] == "Article"), {})
    crumbs = next((node for node in graph if node["@type"] == "BreadcrumbList"), {})
    if article.get("url") != url or article.get("datePublished") != day:
        raise ValueError("Article metadata does not match the edition")
    if [item["item"] for item in crumbs.get("itemListElement", [])] != [SITE + "/", SITE + ARCHIVE, url]:
        raise ValueError("Invalid breadcrumb links")


if __name__ == "__main__":
    day = datetime.now(SHANGHAI).date().isoformat()
    for attempt in range(4):
        try:
            verify(day, lambda path: fetch(SITE + path, 6_000_000, timeout=8))
            print(f"Verified home, archive, sitemap, RSS and structured data for {day}.")
            break
        except (OSError, HTTPException, ValueError, ET.ParseError, KeyError, TypeError) as error:
            reason = str(error) if type(error) is ValueError else type(error).__name__
            print(f"Discovery check {attempt + 1} failed ({reason}).", flush=True)
            if attempt == 3:
                sys.exit("::error::Check the live edition, home, archive, sitemap and RSS feed.")
            time.sleep(12)
