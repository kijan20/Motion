# Success — Birthday Motion Graphics

A premium 9:16 birthday film renderer for the supplied portrait video.
It adds animated editorial typography, gold/rose graphic framing, moving
lines, light accents, scene cards and a closing birthday title. Original
video audio is retained.

## Files
- `.github/workflows/success-birthday.yml` — separate manual GitHub Actions workflow.
- `render-success.mjs` — creates transparent motion-graphics frames and composites them with FFmpeg.
- `input/success.mp4` — add the private source video here.

## Run on GitHub Actions
1. Put the source video at `input/success.mp4` (or enter another repository path).
2. Open the repository's **Actions** tab.
3. Select **Success Birthday Motion Graphics**.
4. Tap **Run workflow**.
5. Keep `input/success.mp4` as the video path and run.
6. Open the completed run and download the `success-birthday-film` artifact ZIP.

The workflow is separate from the existing Birthday video workflow; it does not replace it.

## Termux upload
From Termux, after installing Git:
```sh
pkg update -y
pkg install git -y
termux-setup-storage
cd ~
git clone https://github.com/kijan20/Motion.git
cd Motion
```
Copy this project's files into the matching paths in the cloned repository.
Then place the video in `input/success.mp4`:
```sh
mkdir -p input .github/workflows
cp /sdcard/Download/VID-20261207-WA0003.mp4 input/success.mp4
```
Copy the supplied `render-success.mjs`, `.gitignore`,
`README-SUCCESS-BIRTHDAY.md`, and `.github/workflows/success-birthday.yml`
into the repository, preserving the workflow path.

Commit and push:
```sh
git add render-success.mjs README-SUCCESS-BIRTHDAY.md .github/workflows/success-birthday.yml input/success.mp4
git commit -m "Add Success birthday motion graphics workflow"
git push origin main
```

If Git asks for a password, use a GitHub Personal Access Token when prompted
for the password; never paste the token into chat or save it in the repository.
