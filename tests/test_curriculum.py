"""Curriculum content linter + service behaviour (no HTTP, no database)."""

from __future__ import annotations

import re

from app.services import curriculum


def test_content_is_clean() -> None:
    errs = curriculum.validate()
    assert errs == [], "\n".join(errs)


def test_twelve_modules_in_order() -> None:
    mods = curriculum.modules()
    assert [m.n for m in mods] == list(range(1, 13))
    for m in mods:
        assert m.chapters, m.id
        assert re.match(r"^#[0-9a-f]{6}$", m.accent), m.id


def test_every_lesson_has_the_teaching_parts() -> None:
    for les, _m in curriculum.lessons_by_id().values():
        assert les.objectives and les.intro and les.sections, les.id
        assert les.check, les.id
        assert les.mistakes or les.safety, les.id


def test_no_fine_amounts_in_curriculum() -> None:
    """Content policy: penalties change too often to hard-code."""
    money = re.compile(r"(₹|\bRs\.?\s?\d|\brupees?\b)", re.I)
    for les, _m in curriculum.lessons_by_id().values():
        blob = les.model_dump_json()
        assert not money.search(blob), f"money amount in lesson {les.id}"
    for w in curriculum.warning_lights():
        assert not money.search(w.model_dump_json()), w.id


def test_legal_claims_cite_verified_sources() -> None:
    refs = curriculum.references()
    for les, _m in curriculum.lessons_by_id().values():
        if any(s.note and s.note.kind == "law" for s in les.sections):
            assert les.refs, les.id
            for r in les.refs:
                assert refs[r].verified, r


def test_catalogue_resolves_titles_and_order() -> None:
    cat = curriculum.catalogue()
    assert cat["counts"]["modules"] == 12
    assert cat["counts"]["lessons"] == len(cat["lessonOrder"])
    for m in cat["modules"]:
        for c in m["chapters"]:
            for it in c["items"]:
                assert it["title"] != it["ref"], it["ref"]


def test_lesson_payload_links_neighbours_and_references() -> None:
    order = curriculum.catalogue()["lessonOrder"]
    p = curriculum.lesson_payload(order[1])
    assert p is not None
    assert p["prev"] == order[0]
    assert p["next"] == order[2]
    safety = curriculum.lesson_payload("safety-laws")
    assert safety is not None
    assert {r["id"] for r in safety["references"]} >= {"mvact", "cmvr"}
    assert curriculum.lesson_payload("nope") is None


def test_search_ranks_obvious_hits_first() -> None:
    assert curriculum.search("oil pressure")[0]["id"] == "oil"
    assert curriculum.search("hydroplaning")[0]["kind"] == "lesson"
    assert curriculum.search("x") == []
    kinds = {r["kind"] for r in curriculum.search("brake", limit=40)}
    assert {"lesson", "light", "part"} <= kinds


def test_scenarios_have_one_correct_choice() -> None:
    for s in curriculum.scenarios():
        assert sum(c.ok for c in s.choices) == 1, s.id
        assert s.hazard in {a.id for a in s.actors}


def test_malayalam_translation_is_complete() -> None:
    """Every English string in lessons, modules, chapters, lights, parts and
    scenarios must have a Malayalam counterpart with the same shape."""
    missing = curriculum.ml_coverage()
    assert missing == [], f"{len(missing)} untranslated: {missing[:15]}"


def test_malayalam_has_no_money_and_keeps_legal_numbers() -> None:
    money = re.compile(r"(₹|\brs\.?\s?\d|\d[\d,]*\s*രൂപ)", re.I)
    for les, _m in curriculum.lessons_by_id().values():
        ml = curriculum.ml_lesson(les.id)
        blob = str(ml)
        assert not money.search(blob), f"money amount in Malayalam lesson {les.id}"
    # the legal thresholds must survive translation verbatim
    assert "30 mg" in str(curriculum.ml_lesson("safety-laws"))
    assert "134A" in str(curriculum.ml_lesson("accident-scene"))


def test_trilingual_payload_pairs() -> None:
    p = curriculum.lesson_payload("engine-basics")
    assert p is not None
    title = p["lesson"]["title"]
    assert isinstance(title, list) and len(title) >= 3 and title[0] == "How a combustion engine works" and title[1] and title[2]
    q = p["lesson"]["check"][0]
    assert isinstance(q["a"], int) and all(isinstance(o, list) for o in q["o"])
    lights = curriculum.lights_payload()
    assert all(isinstance(w["name"], list) for w in lights)
    assert curriculum.search("ഹെൽമെറ്റ്"), "Malayalam search returns results"
    assert curriculum.search("பாதுகாப்பு"), "Tamil search returns results"


def test_offline_manifest_and_search_index() -> None:
    from app.services import offline
    m = offline.manifest("b")
    assert m["count"] == len(set(m["urls"])) and m["count"] > 250
    assert not any("/api/exam" in u or "/api/quiz" in u or "/api/progress" in u for u in m["urls"])
    idx = curriculum.search_index()
    assert len(idx) > 300 and all(len(d["body"]) <= 1500 for d in idx)


def test_sign_details_cover_real_signs_and_are_translated() -> None:
    from app.services import content
    ids = {s["id"] for s in content.signs()}
    details = curriculum.sign_details()
    assert set(details) <= ids
    assert curriculum.sign_details_missing_ml() == []


def test_every_sign_has_rich_details() -> None:
    from app.services import content
    details = curriculum.sign_details()
    missing = [s["id"] for s in content.signs() if s["id"] not in details]
    assert missing == []
    for k, v in details.items():
        assert len(v.where) >= 2 and len(v.when) >= 2, k


def test_tamil_translation_is_complete() -> None:
    missing = curriculum.ta_coverage()
    assert missing == [], f"{len(missing)} untranslated: {missing[:15]}"
    for region in curriculum.speed_limits().values():
        for vehicle in region["vehicles"]:
            assert len(vehicle["t"]) == 3 and len(vehicle["sub"]) == 3
        assert all(len(road["t"]) == 3 for road in region["roads"])


def test_tamil_lesson_payload_and_search() -> None:
    payload = curriculum.lesson_payload("engine-basics")
    assert payload is not None
    title = payload["lesson"]["title"]
    assert isinstance(title, list) and len(title) >= 3 and title[2]
    assert curriculum.search("எண்ணெய் அழுத்தம்"), "Tamil search returns results"


def test_tamil_sign_details_are_translated() -> None:
    from app.services import content
    p = curriculum.TA_DIR / "sign_details.json"
    import json
    tamil = json.loads(p.read_text(encoding="utf-8")) if p.is_file() else {}
    assert set(tamil) == set(curriculum.sign_details())
    assert all(v.get("more") and v.get("mistake") for v in tamil.values())
    safety = curriculum.ta_lesson("safety-laws")
    assert "30" in str(safety) and "134A" in str(curriculum.ta_lesson("accident-scene"))


def test_all_six_language_sign_details_and_speed_limit_labels() -> None:
    import json

    base = curriculum.CURRICULUM_DIR
    source_signs = json.loads((base / "sign_details.json").read_text(encoding="utf-8"))
    for lang in ("ta", "hi", "kn", "te"):
        path = base / lang / "sign_details.json"
        assert path.is_file(), lang
        overlay = json.loads(path.read_text(encoding="utf-8"))
        assert set(overlay) == set(source_signs), lang
        def check_nonempty(value, where: str) -> None:
            if isinstance(value, str):
                assert value.strip(), f"{lang}:{where}"
            elif isinstance(value, list):
                for i, child in enumerate(value): check_nonempty(child, f"{where}[{i}]")
            elif isinstance(value, dict):
                for key, child in value.items(): check_nonempty(child, f"{where}.{key}")
        check_nonempty(overlay, "sign_details")

    payload = curriculum.sign_details_payload()
    for sid, detail in payload.items():
        assert len(detail["more"]) == 6 and all(x.strip() for x in detail["more"]), (sid, "more")
        assert len(detail["mistake"]) == 6 and all(x.strip() for x in detail["mistake"]), (sid, "mistake")
        for item in detail["where"]:
            assert len(item) == 6 and all(x.strip() for x in item), (sid, "where")
        for item in detail["when"]:
            for field in ("s", "d"):
                assert len(item[field]) == 6 and all(x.strip() for x in item[field]), (sid, "when", field)

    limits = curriculum.speed_limits_payload()
    for region, data in limits.items():
        for i, road in enumerate(data["roads"]):
            assert len(road["t"]) == 6 and all(x.strip() for x in road["t"]), (region, road["id"])
            for lang, idx in (("hi", 3), ("kn", 4), ("te", 5)):
                overlay = json.loads((base / lang / "speed_limits.json").read_text(encoding="utf-8"))[region]["roads"][i]["t"]
                assert road["t"][idx] == (overlay[3] if lang == "hi" and len(overlay) > 3 else overlay[0]), (region, road["id"], lang)
        for i, vehicle in enumerate(data["vehicles"]):
            for field in ("t", "sub"):
                assert len(vehicle[field]) == 6 and all(x.strip() for x in vehicle[field]), (region, vehicle["id"], field)
                for lang, idx in (("hi", 3), ("kn", 4), ("te", 5)):
                    overlay = json.loads((base / lang / "speed_limits.json").read_text(encoding="utf-8"))[region]["vehicles"][i][field]
                    assert vehicle[field][idx] == (overlay[3] if lang == "hi" and len(overlay) > 3 else overlay[0]), (region, vehicle["id"], field, lang)

    for lang in ("ta", "hi", "kn", "te"):
        assert curriculum.extra_coverage(lang) == [], lang
    assert curriculum.hi_coverage() == []


def test_curriculum_locales_do_not_fall_back_to_english() -> None:
    import json
    import re

    root = curriculum.CURRICULUM_DIR
    skip = {"id", "slug", "level", "minutes", "a", "related", "refs", "verified", "lab", "scenario", "kind", "sign", "colour", "severity", "group", "x", "y", "layout", "cat", "mood", "duration", "actors", "hazard", "ok", "lesson", "dot", "svg", "url", "href", "icon", "code", "key", "type", "version", "date", "source", "status"}

    def same_english(source, translated, path: str = "", key: str = "") -> list[str]:
        found = []
        if isinstance(source, str) and isinstance(translated, str):
            value = source.strip()
            if value and source == translated and key not in skip and len(value) > 4 and re.search(r"[A-Za-z]{3}", value) and not re.fullmatch(r"[A-Z0-9 /().:+_-]+", value):
                found.append(f"{path}: {value[:70]}")
        elif isinstance(source, list) and isinstance(translated, list):
            for i, item in enumerate(source):
                if i < len(translated): found += same_english(item, translated[i], f"{path}[{i}]", key)
        elif isinstance(source, dict) and isinstance(translated, dict):
            for k, item in source.items():
                if k in translated and k not in skip: found += same_english(item, translated[k], f"{path}.{k}", k)
        return found

    for lang in ("ta", "hi", "kn", "te"):
        gaps = []
        for module in curriculum.modules():
            source_path = next(p for p in (root / "modules").glob("*.json") if p.stem.startswith(module.id + "-"))
            source = json.loads(source_path.read_text(encoding="utf-8"))
            translated = json.loads((root / lang / source_path.name).read_text(encoding="utf-8"))
            projection = {
                "module": {"title": source["title"], "summary": source["summary"]},
                "chapters": {c["id"]: c["title"] for c in source.get("chapters", [])},
                "lessons": {lesson["id"]: {k: v for k, v in lesson.items() if k not in skip} for lesson in source.get("lessons", [])},
            }
            gaps += same_english(projection, translated, module.id)

        library = json.loads((root / lang / "library.json").read_text(encoding="utf-8"))
        for filename, key in (("warning_lights.json", "lights"), ("vehicle_parts.json", "parts"), ("scenarios.json", "scenarios")):
            for item in json.loads((root / filename).read_text(encoding="utf-8")):
                source = {k: v for k, v in item.items() if k not in skip}
                gaps += same_english(source, library.get(key, {}).get(item["id"], {}), f"{key}:{item['id']}")
        for filename in ("sign_details.json", "speed_limits.json"):
            overlay = root / lang / filename
            if overlay.is_file():
                gaps += same_english(json.loads((root / filename).read_text(encoding="utf-8")), json.loads(overlay.read_text(encoding="utf-8")), filename)
        assert gaps == [], f"{lang} English fallbacks: {gaps[:20]}"
