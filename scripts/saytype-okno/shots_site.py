"""Кадры окна SayType для листалки на странице /saytype/ (T-845).

Исполняется внутри приложения через SAYTYPE_BENCH (как tools/shots_v5.py), модуль приложения — `app_module`.
Окно — в размере, в каком программа открывается (Grid.WINDOW_W × WINDOW_H, 760 × 780).
Только UI: запись без микрофона (set_state), плеер не запускается.
Выход: SITE_SHOTS_OUT/<имя>.png — home, home-recording, calls, models, settings-<вкладка>.
"""
import os
from pathlib import Path

from PySide6.QtCore import QTimer
from PySide6.QtWidgets import QApplication

m = app_module  # noqa: F821
W = m.window
OUT = Path(os.environ["SITE_SHOTS_OUT"])
OUT.mkdir(parents=True, exist_ok=True)


def LOG(s):
    m.log(f"[site-shots] {s}")


def shot(name):
    QApplication.processEvents()
    W.grab().save(str(OUT / f"{name}.png"))
    LOG(f"shot {name}")


def steps():
    yield 1500
    W.show_window()
    from saytype.ui.tokens import Grid
    W.resize(Grid.WINDOW_W, Grid.WINDOW_H)
    yield 700
    W.navigate("home")
    yield 1200
    shot("home")
    W.set_state("recording")
    W._rec_started_at -= 12
    yield 1600
    shot("home-recording")
    W.set_state("idle")
    yield 1000
    for pid in ("calls", "notes", "models", "stats"):
        W.navigate(pid)
        yield 1100
        shot(pid)
    W.navigate("settings")
    yield 1100
    page = W.shell.host.page("settings")
    for tab in getattr(page, "TAB_IDS", ["record", "recognition", "calls", "storage", "hifi", "app"]):
        page.show_tab(tab)
        yield 300
        shot(f"settings-{tab}")
    W._overlay.show_recording()
    W._overlay.set_seconds(12)
    yield 300
    W._overlay.grab().save(str(OUT / "overlay-recording.png"))
    W._overlay.hide_overlay()
    finish()


def finish():
    LOG("done")
    q = getattr(W, "_quit", None)
    if callable(q):
        q()
    else:
        QApplication.instance().quit()


gen = steps()


def step():
    try:
        nxt = next(gen)
    except StopIteration:
        return
    except Exception as exc:  # noqa: BLE001
        import traceback
        LOG(f"FAIL {exc!r}\n{traceback.format_exc()}")
        finish()
        return
    QTimer.singleShot(int(nxt), step)


step()
