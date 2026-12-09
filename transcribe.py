"""Turn the speech in a video into word-level timestamps (captions.json).

usage: python transcribe.py <video> <captions.json> [language|auto] [small|base]
"""
import json
import os
import subprocess
import sys
import tempfile

video, out = sys.argv[1], sys.argv[2]
language = sys.argv[3] if len(sys.argv) > 3 else "auto"
model_name = sys.argv[4] if len(sys.argv) > 4 else "small"

from faster_whisper import WhisperModel  # noqa: E402  (installed by the workflow)

with tempfile.TemporaryDirectory() as tmp:
    wav = os.path.join(tmp, "audio.wav")
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", wav],
            check=True,
        )
    except subprocess.CalledProcessError:
        sys.exit("Could not read audio from the video. Does it have a sound track?")

    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        wav,
        language=None if language == "auto" else language,
        word_timestamps=True,
        vad_filter=True,
    )

    words = []
    for segment in segments:
        for w in segment.words or []:
            text = w.word.strip()
            if text:
                words.append({"word": text, "start": round(w.start, 2), "end": round(w.end, 2)})

with open(out, "w", encoding="utf-8") as f:
    json.dump({"language": info.language, "words": words}, f, ensure_ascii=False, indent=1)

print(f"Language: {info.language}. {len(words)} words written to {out}")
