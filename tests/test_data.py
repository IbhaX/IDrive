"""Data-integrity checks over the extracted JSON datasets (mirrors §3.4)."""

from __future__ import annotations

import json
from pathlib import Path
from xml.etree import ElementTree

import pytest

DATA = Path(__file__).resolve().parent.parent / "app" / "data"
LANGS = ("en", "ml", "ta", "hi", "kn", "te")


def load(name: str):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def signs() -> list[dict]:
    return load("signs.json")


@pytest.fixture(scope="module")
def svgs() -> dict[str, str]:
    return load("sign_svgs.json")


@pytest.fixture(scope="module")
def questions() -> list[dict]:
    return load("questions.json")


def test_counts(signs, svgs, questions) -> None:
    assert len(signs) == 255
    assert len(load("categories.json")) == 9
    assert len(load("topics.json")) == 18
    assert len(list((DATA / "articles").glob("*.json"))) == 18
    assert len(questions) == 471
    assert len(load("glossary.json")) == 83
    assert len(load("primer.json")) == 8


def test_every_sign_complete(signs, svgs) -> None:
    ids = set()
    for d in signs:
        assert d["id"] and d["cat"] and d["name"] and d["meaning"] and d["action"]
        assert d["id"] not in ids, "duplicate id"
        ids.add(d["id"])
        assert len(d["ml"]) >= 3 and all(d["ml"]), f"{d['id']} missing Malayalam"
        assert len(d.get("ta", [])) >= 3 and all(d["ta"]), f"{d['id']} missing Tamil"
        assert len(d.get("hi", [])) >= 3 and all(d["hi"]), f"{d['id']} missing Hindi"
        assert svgs[d["id"]].lstrip().startswith("<svg")


def test_svgs_parse_as_xml(svgs) -> None:
    for sid, svg in svgs.items():
        ElementTree.fromstring(svg)  # raises on malformed markup


def test_questions_valid(questions) -> None:
    topics = {t["id"] for t in load("topics.json")}
    for q in questions:
        assert q["t"] in topics, f"{q['id']} unknown topic {q['t']}"
        assert len(q["q"]) >= 4 and all(q["q"]), "question text missing a supported language"
        assert 0 <= q["a"] < len(q["o"])
        assert len({json.dumps(o, ensure_ascii=False) for o in q["o"]}) == len(q["o"]), "dup options"
        assert len(q["r"]) >= 4 and all(q["r"]), "reasoning missing a supported language"
        for o in q["o"]:
            # options are [en, ml] pairs or shared strings (e.g. numbers)
            if isinstance(o, list):
                assert len(o) >= 4 and all(o), f"{q['id']} option missing a supported language"
            else:
                assert isinstance(o, str) and o, f"{q['id']} bad option"


def test_articles_bilingual() -> None:
    for p in (DATA / "articles").glob("*.json"):
        a = load("articles/" + p.name)
        assert len(a["intro"]) >= 4 and all(a["intro"]), p.name
        assert isinstance(a["sections"], list) and a["sections"], p.name
        for s in a["sections"]:
            assert len(s["h"]) >= 4 and all(s["h"])
            for para in s["p"]:
                assert len(para) >= 4 and all(para)


def test_ui_every_key_has_all_six_languages() -> None:
    for name in ("ui.json", "ui_extra.json"):
        for k, v in load(name).items():
            assert isinstance(v, list) and len(v) == 6 and all(isinstance(x, str) and x.strip() for x in v), f"{name}:{k}"



def test_all_published_content_has_six_complete_languages() -> None:
    """Every learner-facing dataset must contain EN, ML, TA, HI, KN and TE."""
    from app.services import content

    for sign in content.signs():
        for lang in LANGS[1:]:
            values = sign.get(lang)
            assert isinstance(values, list) and len(values) == 3 and all(values), (sign["id"], lang)

    for category in content.categories():
        for lang in LANGS[1:]:
            values = category.get(lang)
            assert isinstance(values, list) and len(values) == 2 and all(values), (category["id"], lang)

    for topic in content.topics():
        assert len(topic["name"]) == 6 and all(topic["name"]), topic["id"]
        for lesson in topic.get("lessons", []):
            assert len(lesson) == 6 and all(lesson), (topic["id"], lesson[0])

    for question in content.questions():
        for field in ("q", "r"):
            assert len(question[field]) == 6 and all(question[field]), (question["id"], field)
        for option in question["o"]:
            if isinstance(option, list):
                assert len(option) == 6 and all(option), (question["id"], option[0])

    for entry in content.glossary():
        assert len(entry) == 12 and all(entry), entry[0]

    ui = content.ui()
    assert ui and all(isinstance(v, list) and len(v) == 6 and all(x.strip() for x in v)
                      for v in ui.values())

    def check_article_arrays(value, path: str) -> None:
        if isinstance(value, list):
            if value and all(isinstance(x, str) for x in value):
                assert len(value) == 6 and all(x.strip() for x in value), path
            for i, child in enumerate(value):
                check_article_arrays(child, f"{path}[{i}]")
        elif isinstance(value, dict):
            for key, child in value.items():
                check_article_arrays(child, f"{path}.{key}")

    for article in (DATA / "articles").glob("*.json"):
        check_article_arrays(load("articles/" + article.name), article.name)

def test_meta_tracks_source() -> None:
    meta = load("meta.json")
    assert meta["contentVersion"]
    assert meta["counts"]["signs"] == 255


def test_six_language_arrays_do_not_silently_fall_back_to_english() -> None:
    import re

    files = [
        DATA / name for name in (
            "ui.json", "ui_extra.json", "topics.json", "questions.json",
            "signs.json", "categories.json", "glossary.json",
        )
    ] + list((DATA / "articles").glob("*.json"))
    fallbacks = []

    def inspect(value, filename: str, path: str = "") -> None:
        if isinstance(value, list):
            if len(value) == 6 and all(isinstance(x, str) for x in value):
                english = value[0].strip()
                if english and re.search(r"[A-Za-z]", english) and not re.fullmatch(r"[A-Z0-9 /().:+_-]+", english) and english != "Google":
                    for lang, translated in zip(LANGS[1:], value[1:]):
                        if translated.strip() == english:
                            fallbacks.append((filename, path, lang, english[:80]))
            else:
                for i, child in enumerate(value): inspect(child, filename, f"{path}[{i}]")
        elif isinstance(value, dict):
            for key, child in value.items(): inspect(child, filename, f"{path}.{key}")

    for path in files:
        inspect(load(str(path.relative_to(DATA))), path.name)
    assert fallbacks == [], f"English fallbacks found: {fallbacks[:20]}"
