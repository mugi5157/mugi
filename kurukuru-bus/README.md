# くるくるバス 〜バスのうた〜

An original 2D-animated nursery-rhyme video for toddlers, modeled on the *format* of CoComelon's "Wheels on the Bus" (traditional nursery rhyme × animation × repetition).
No characters, designs, arrangements, or audio from CoComelon are used.

| Deliverable | File |
|---|---|
| Finished video (1920×1080 / 30fps / about 2:55) | `out/kurukuru_bus.mp4` |
| Thumbnail (1280×720) | `out/thumbnail.png` |
| Instrumental track (for vocal recording) | `out/instrumental.m4a` |
| Lyrics timing data | `out/timeline.json` |

---

## 1. Concept

- **Title**: くるくるバス 〜バスのうた〜
- **Target audience**: ages 1–4 (and their parents)
- **Points of difference from the reference video**
  - Mint-green bus with a face (looks nothing like a yellow school bus); **the vehicle itself is a character**
  - Passengers are animals (rabbit, chick, cat, pig, and a bear as the driver)
  - **A Japanese verse that loops one phrase over and over**, plus "everyday Japanese scenes" such as bus stops and traffic lights
  - Karaoke-style lyrics with a bouncing ball, built so a child can sing along
- **Melody**: traditional song "The Wheels on the Bus" (public domain). Key F, 100 BPM
- **Lyrics, arrangement, sound effects, visuals**: all original

## 2. Lyrics (8 verses, same pattern every time)

Pattern: `〇〇〇〇 ◇◇◇ / ◇◇◇ / ◇◇◇ / 〇〇〇〇 ◇◇◇ / まちをいく`
(◇ = the sound word. Kids only need to remember the sound word to sing along.)

| # | Verse | Lyrics | What happens on screen |
|---|---|---|---|
| 1 | タイヤ (tires) | バスのタイヤは くるくるくる | Close-up on the tires; rainbow swirl |
| 2 | ワイパー (wipers) | バスのワイパー シュッシュッシュッ | Switches to a front view in the rain; the wipers move on the beat |
| 3 | ラッパ (horn) | バスのラッパは プップップー | Horn burst lines; the bus squashes and stretches |
| 4 | ドア (door) | バスのドアは プシュップシュップシュー | Stops at the bus stop; the door opens with puffs of air; the cat and pig get on |
| 5 | しんごう (traffic light) | しんごうあかで ピタッピタッピタッ | Stops at the red light; goes again when it turns green |
| 6 | ひよこ (chick) | ちいさなひよこ ピヨピヨピヨ | Zoom on the chick's window |
| 7 | うんてんしゅさん (driver) | うんてんしゅさん ニコニコニコ | Zoom on the bear driver, who waves |
| 8 | みんな (everyone) | みんなでうたう ルンルンルン | Rainbow, confetti, everyone smiles → sunset → 「またね！」 |

Full verse example (verse 1):

```
バスのタイヤは くるくるくる
くるくるくる
くるくるくる
バスのタイヤは くるくるくる
まちをいく
```

## 3. Structure (timeline)

| Time | Section |
|---|---|
| 0:00–0:09 | Intro: the bus drives in, title animation |
| 0:09–2:43 | Verses 1–8 (19.2 seconds each) |
| 2:43–2:55 | Outro: the bus drives off, 「またね！」 |

## 4. Production pipeline (fully reproducible)

```
src/song.py     … melody, lyric timing, audio synthesis (numpy) → out/timeline.json, out/audio.wav
src/scene.js    … Canvas 2D animation (every frame is a pure function of the time t)
src/render.js   … Renders in parallel with Playwright → ffmpeg encodes and adds the audio
assets/fonts/   … M PLUS Rounded 1c (SIL OFL 1.1; commercial use OK)
```

How to rebuild:

```bash
cd kurukuru-bus/src
python3 song.py                 # audio + timeline
node render.js preview 12 50    # check still frames at the given seconds
node render.js thumb            # thumbnail
node render.js video 30 4       # full video (30fps, 4 parallel workers)
```

## 4b. 3D version (Blender)

Same song, lyrics, and timing as the 2D version, recreated in 3DCG.

| Deliverable | File |
|---|---|
| 3D finished video (1080p / 24fps) | `out/kurukuru_bus_3d.mp4` |
| Blender scene (all animation baked) | `out/kurukuru_bus_3d.blend` |

```
blender/build_scene.py    … builds the bus, characters, town, bus stop, traffic light, rain, confetti, and camera work with Python and saves the .blend
blender/render_frames.sh  … renders every frame with Cycles (finished frames are skipped, so it resumes after an interruption)
blender/compose.sh        … upscales the 3D frames to 1080p + composites the lyrics/title overlay + audio → mp4
src/render.js overlay     … writes only the lyrics, title, and sound words, on a transparent background (out/overlay.mov)
```

How to rebuild (Blender 4.2 LTS):

```bash
cd kurukuru-bus
python3 src/song.py                                    # audio + timeline
blender -b -P blender/build_scene.py                   # → out/kurukuru_bus_3d.blend
(cd src && node render.js overlay 24)                  # lyrics overlay
blender/render_frames.sh /path/to/blender 2 2          # frame render
blender/compose.sh                                     # → out/kurukuru_bus_3d.mp4
```

- The render settings are 960×540 / 8 samples + denoise, chosen to fit this cloud environment (no GPU, 4 CPU cores, about 4 seconds per frame). On a PC with a GPU, open the `.blend` and raise it to **1920×1080 / 32 samples** for noticeably better quality.
- In Blender you can freely adjust model shapes, colors, and camera work. The bus is `BusRoot`, the characters are in the `Characters` collection, and the camera is `Cam`.

## 5. Recommended steps before release

The audio is **instrumental only (the melody is played by instruments)**. Adding a vocal makes a big difference to retention.

1. **Add a vocal (strongly recommended)**: sing over `out/instrumental.m4a` with headphones and record. Then mix it into the video:
   ```bash
   ffmpeg -i out/kurukuru_bus.mp4 -i vocal.wav -filter_complex "[0:a][1:a]amix=inputs=2:weights=1 1.4[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out/kurukuru_bus_vocal.mp4
   ```
   Clear, slightly slow singing works best. If you use a singing-voice synthesizer, check that its license allows commercial use.
2. Watch the whole video once and check the volume balance and the timing of the sound effects.

## 6. YouTube upload settings

- **Audience**: be sure to choose **"Yes, it's made for kids"** (COPPA)
- **Title**: `くるくるバス｜バスのうた｜Wheels on the Bus 日本語｜こどものうた・童謡アニメ`
- **Description (example)**:
  ```
  バスのタイヤは くるくるくる♪
  みんなおなじみ「Wheels on the Bus」のメロディーで、くるくるバスとどうぶつのおともだちがまちをはしるよ！
  タイヤ・ワイパー・ラッパ・ドア・しんごう…いっしょにうたってね。

  00:00 はじまり
  00:09 タイヤ
  00:28 ワイパー
  00:47 ラッパ
  01:06 ドア
  01:25 しんごう
  01:45 ひよこ
  02:04 うんてんしゅさん
  02:23 みんな
  ```
- **Tags**: バスのうた, こどものうた, 童謡, 手遊び歌, 乗り物, バス, 幼児向け, 赤ちゃん 喜ぶ, Wheels on the Bus, 日本語 童謡
- **Playlist**: create a 「のりもののうた」 (vehicle songs) playlist and keep adding videos to the series
- **Policy notes**: the "made for kids" setting disables comments and personalized ads. Don't mass-produce videos from one template; change the content of each video in a meaningful way (repetitive content can hurt monetization)

## 7. Ideas for the series

- Same characters, more songs: Twinkle Twinkle (きらきらぼし), Old MacDonald (ゆかいな牧場), Row Row Row Your Boat, and other public-domain songs
- English and bilingual versions of くるくるバス (English lyrics in a smaller line under the Japanese)
- Shorts version: cut out one verse (19 seconds) in vertical format
- A long-play compilation: string several songs together to increase total watch time
