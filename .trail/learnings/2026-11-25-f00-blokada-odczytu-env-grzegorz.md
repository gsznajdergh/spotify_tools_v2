---
title: "F00: blokada odczytu .env w Claude Code"
author: Grzegorz
date: 2026-11-25
branch: master
id: l-020352e0
scope: repo
status: active
src: agent
touches:
  - .claude/settings.json
---

## Decided
Blokadę sekretów w `.claude/settings.json` zapisujemy jako reguły `Read(.env)`, `Read(.env.*)`, `Edit(.env)` i `Edit(.env.*)`, a obok nich `Read(!.env.example)` i `Edit(!.env.example)`. Powód: wzorzec `.env.*` dopasowuje także `.env.example`, który ma zostać czytelny dla agenta, a reguły z wykrzyknikiem działają jak negacja we wzorcach gitignore i wycinają ten jeden plik z reguł wypisanych wyżej w tej samej liście. Reguła `Edit` jest potrzebna osobno, bo `Read` nie zasłania narzędzia `NotebookEdit`.

## Tried and ruled out
Dokładanie reguł `Bash(...)` na polecenia czytające plik, na przykład `Bash(cat .env*)`. Dokumentacja Claude Code sama ostrzega, że wzorce ograniczające argumenty polecenia są kruche: `/usr/bin/cat .env` ani `sh -c 'cat .env'` już do nich nie pasują. Reguły `Read` i `Edit` i tak obejmują rozpoznawane polecenia plikowe (`cat`, `head`, `tail`, `sed`, `tee`) oraz przekierowania `> plik` i `< plik`, więc dodatkowe wzorce dawałyby złudzenie szczelności.

## Watch out
Blokada nie obejmuje programu, który sam otwiera plik — skrypt w Node albo Pythonie przeczyta `.env` mimo reguł. To nie jest bariera systemowa, tylko ograniczenie narzędzi agenta; szczelność daje dopiero piaskownica systemowa. Drugie: folderu `.claude` nie da się zapisać narzędziami zdalnymi (odmowa „Writing to .claude is not permitted via remote tools”), więc ten plik zawsze podmienia właściciel ręcznie.
