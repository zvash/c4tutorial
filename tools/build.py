"""Assemble the offline reader and the original lesson entry points with Python 3."""
import base64
import json
from pathlib import Path
import re
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
COURSE = ROOT / "course"
shell = (COURSE / "shell.html").read_text(encoding="utf-8")
lessons = {p.stem: p for p in (COURSE / "lessons").glob("*.html")}
order = re.findall(r'<li><a href="#/([\w-]+)"', shell)
if set(order) != set(lessons) or len(order) != len(lessons):
    raise ValueError("The course navigation must contain each lesson exactly once.")


def image_dimensions(match):
    path = ROOT / match[1]
    _, _, width, height = ElementTree.parse(path).getroot().attrib["viewBox"].split()
    return f'{match[0]} width="{round(float(width))}" height="{round(float(height))}"'


templates = []
for lesson in order:
    source = lessons[lesson].read_text(encoding="utf-8").strip()
    main = re.fullmatch(r"<main\b[^>]*>(.*)</main>", source, re.DOTALL)
    if not main:
        raise ValueError(f"{lesson} must contain one main region")
    content = main[1]

    def route(match):
        page, fragment = match.groups()
        if page and page not in lessons:
            raise ValueError(f"Unknown link to {page} from {lesson}")
        suffix = "/" + fragment if fragment else ""
        return f'href="#/{page or lesson}{suffix}"'

    content = re.sub(r'href="(?:([\w-]+)\.html)?(?:#([\w-]+))?"', route, content)
    content = re.sub(r'<img\s+src="(diagrams/[^"]+\.svg)"', image_dimensions, content)
    templates.append(f'<template data-lesson="{lesson}">{content}</template>')
    if lesson != "index":
        legacy = f'''<!doctype html>
<html lang="fa" dir="rtl">
<meta charset="utf-8">
<title>راهنمای به‌کارگیری C4 Model</title>
<script>location.replace("index.html#/{lesson}" + (location.hash ? "/" + location.hash.slice(1) : ""));</script>
<a href="index.html#/{lesson}">رفتن به درس</a>
</html>
'''
        (ROOT / f"{lesson}.html").write_text(legacy, encoding="utf-8")

(ROOT / "index.html").write_text(
    shell.replace("<!-- COURSE_TEMPLATES -->", "\n".join(templates)), encoding="utf-8"
)


# Local file origins cannot reliably download other file: URLs with <a download>.
# Generate an on-demand script per diagram; the canonical SVG/PNG stay editable.
downloads = ROOT / "assets" / "downloads"
downloads.mkdir(exist_ok=True)
for png in sorted((ROOT / "diagrams").glob("*.png")):
    pair = {
        file.suffix[1:]: base64.b64encode(file.read_bytes()).decode("ascii")
        for file in (png, png.with_suffix(".svg"))
    }
    script = f'document.currentScript.payload = {json.dumps(pair, separators=(",", ":"))};\n'
    (downloads / (png.stem + ".js")).write_text(script, encoding="ascii")
