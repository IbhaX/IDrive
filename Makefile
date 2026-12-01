.PHONY: install dev test extract extract-localized lint smoke

PY ?= python
PIP ?= pip
UVICORN ?= uvicorn

install:
	$(PIP) install -r requirements-dev.txt

extract:
	node tools/extract_data.mjs

# Rebuild all five regional-language overlays after extracting the English/ML source.
extract-localized: extract
	python tools/translate_tamil_all.py
	python tools/translate_hindi_all.py
	python tools/translate_indic_all.py kn 4
	python tools/translate_indic_all.py te 5

dev:
	$(UVICORN) app.main:app --reload --host 127.0.0.1 --port 8000

test:
	$(PY) -m pytest -q

lint:
	$(PY) -m compileall -q app tests tools

smoke:
	$(PY) tools/smoke.py
