"""Временный профиль SayType с придуманными данными — для снимков интерфейса на страницу сайта (T-845).

Ничего личного: тексты диктовок и созвонов придуманы здесь же. Профиль — в папке сессии.
"""
import json
import os
import shutil
import struct
import sys
import time
import wave
from datetime import datetime, timedelta
from pathlib import Path

BASE = Path(sys.argv[1])
PROFILE = BASE / "profile"
HIST = BASE / "history"
CALLS = HIST / "Calls"
DEV = Path(os.environ["LOCALAPPDATA"]) / "saytype-dev"

if BASE.exists():
    shutil.rmtree(BASE)
CALLS.mkdir(parents=True)
PROFILE.mkdir(parents=True)

settings = f"""[General]
hotkey=<ctrl>+<shift>+q
history_dir={HIST.as_posix()}
rotation_count=5
start_minimized=false
autostart=false
pre_roll_enabled=false
processing_mode=auto
keep_call_audio=false
call_audio_keep=1
model=large-v3-turbo
custom_model=
speaker_self=Я
speaker_other=Собеседник
cuda_layer_declined=true
check_updates=false
wizard_done=true
call_consent_acknowledged=true
sound_notifications_dictation=false
sound_notifications_call=false
hifi_sample_rate=48000
mic_device=
hifi_enabled=false
ui_animations=true
custom_models=[]
auto_threshold_sec=10
"""
(PROFILE / "settings.ini").write_text(settings, encoding="utf-8")
(PROFILE / "dictionary.txt").write_text("", encoding="utf-8")
(PROFILE / "replacements.json").write_text("[]", encoding="utf-8")

# модель берём из тестового профиля (копия: качать ничего не должно)
src_models = DEV / "models" / "models--mobiuslabsgmbh--faster-whisper-large-v3-turbo"
shutil.copytree(src_models, PROFILE / "models" / src_models.name)


def silent_wav(path: Path, seconds: float) -> None:
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * int(16000 * seconds))


now = datetime.now().replace(second=0, microsecond=0)
# (минут назад, длительность, ускорение ×, текст) — старые первыми
DICT = [
    (95, 64, 7.8, "Давай разберём ошибку с формой письма. Когда нажимаю «Отправить» два раза подряд, письмо уходит дважды. "
                  "Нужно, чтобы кнопка после первого нажатия становилась неактивной и показывала загрузку, а повторный "
                  "щелчок ничего не делал. Сначала напиши, как воспроизвести, потом почини и покажи, что второе письмо не уходит."),
    (62, 9, 4.1, "Заметка: в пятницу созвон с дизайнером по иконкам, подготовить три варианта."),
    (31, 18, 6.2, "Напиши клиенту, что макет главной будет в четверг к обеду, а правки по меню внесём после нашего созвона."),
    (4, 42, 7.1, "Сделай на странице раздач фильтр по формату: PDF, шаблон, программа. Фильтр сверху, по умолчанию — все. "
                 "Когда выбираешь формат, остальные постеры прячутся, а рядом видно, сколько осталось. "
                 "Проверь на телефоне, что фильтр не наезжает на постеры."),
]
for ago, dur, ratio, text in DICT:
    t = now - timedelta(minutes=ago)
    stem = t.strftime("%Y-%m-%dT%H-%M-%S")
    wav = HIST / f"{stem}.wav"
    silent_wav(wav, dur)
    (HIST / f"{stem}.txt").write_text(text, encoding="utf-8")
    meta = {"duration_sec": float(dur), "elapsed_sec": round(dur / ratio, 2), "ratio_x": ratio, "chars": len(text)}
    (HIST / f"{stem}.meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    ts = t.timestamp()
    for p in (wav, HIST / f"{stem}.txt", HIST / f"{stem}.meta.json"):
        os.utime(p, (ts, ts))

# журнал скорости для страницы статистики — те же записи
with open(HIST / "_stats.jsonl", "w", encoding="utf-8") as f:
    for ago, dur, ratio, text in DICT:
        t = now - timedelta(minutes=ago)
        f.write(json.dumps({"ts": t.isoformat(timespec="seconds"), "duration_sec": float(dur),
                            "elapsed_sec": round(dur / ratio, 2), "ratio_x": ratio, "device": "cpu",
                            "mode": "full", "chars": len(text)}, ensure_ascii=False) + "\n")

CALLS_DEMO = [
    (26 * 60, 1388, [
        ("00:02", "Собеседник", "Привет! Слышно хорошо? Я открыл макет главной, давай пройдёмся по нему сверху вниз."),
        ("00:09", "Я", "Да, слышно. Начнём с первого экрана: заголовок оставляем, кнопку делаем одну — «Начать»."),
        ("00:21", "Собеседник", "Согласен. А блок с отзывами переносим ниже, под тарифы?"),
        ("00:27", "Я", "Да, под тарифы. И ещё — фото команды заменим на живые, сейчас там заглушки."),
    ]),
    (3 * 60, 612, [
        ("00:01", "Я", "Добрый день! Я посмотрел ваш список правок, по всем пунктам есть ответ."),
        ("00:07", "Собеседник", "Отлично. Самое срочное — форма заявки на телефоне, она уезжает за край экрана."),
        ("00:15", "Я", "Понял, это поправлю первым. Дальше — цвета кнопок и шрифт в подвале."),
        ("00:24", "Собеседник", "Хорошо, тогда созвонимся в среду и посмотрим всё вместе."),
    ]),
]
for ago, dur, lines in CALLS_DEMO:
    t = now - timedelta(minutes=ago)
    stem = t.strftime("%Y-%m-%d %H-%M-%S")
    h, rem = divmod(dur, 3600)
    m, s = divmod(rem, 60)
    human = f"{h:02d}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"
    body = "\n\n".join(f"[{ts}] **[{who}]:** {txt}" for ts, who, txt in lines)
    md = (f"---\ndate: {t.isoformat(timespec='seconds')}\nduration_sec: {dur}\nduration_human: \"{human}\"\n"
          f"channels: 2\nspeaker_attribution: channel\n---\n\n{body}\n")
    p = CALLS / f"{stem}.md"
    p.write_text(md, encoding="utf-8")
    os.utime(p, (t.timestamp(), t.timestamp()))

print("profile:", PROFILE)
print("history:", HIST)
