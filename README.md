# Caption render kit

Adds word-by-word pop captions to a client's video. It runs in the cloud on GitHub Actions, so your phone only starts the job and downloads the result.

## Files

- `.github/workflows/render.yml` is the job
- `render.mjs` draws the captions and joins them to the video
- `captions.html` is the GSAP caption style (edit `CONFIG` at the top to change it)
- `transcribe.py` turns speech into word timings with Whisper
- `input/` is where client videos go

## Keep this repo private

Client videos go in `input/`, and anything in a public repo is visible to everyone. Never make this repo public, and delete a client's video from it when the job is done.

## Run a job

1. Upload the client's video to `input/` (browser uploads are limited to short clips), or have a direct download link ready.
2. Open the repo's **Actions** tab, pick **Add captions to a video**, tap **Run workflow**, and fill in the video path (like `input/clip.mp4`) or the link.
3. When it finishes, open the run and download the **captioned-video** file. It is a zip, so extract it in your Files app. It holds `captioned.mp4` and `captions.json`.
4. Delete the client's video from the repo when the job is done.

## Fix a wrong word

Whisper can miss words, especially with strong accents or Pidgin. Open `captions.json`, correct the `word` values, upload it to the repo (for example `input/clip.json`), and run the job again with that path in the **captions** box. It skips transcription and uses your corrected words.

## Preview the style

Open `captions.html?demo` in a browser to see the caption style animate without any video. With the file in Homedroid's `www/` folder, open it at your phone's address.

## Notes

- Output is capped at 1080p on the short side so renders stay quick.
- Each job takes a few minutes. Private repos have a monthly free allowance, so check your GitHub billing page.
