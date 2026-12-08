# 画像生成AI用プロンプト集（参考動画と同じ品質の見た目を作る）

画像生成AI（ChatGPT / Gemini / Midjourney など）に英語のまま貼ってください。
`[common style]` は下の「共通の絵柄指定」に置き換えます。
※「CoComelon」などの作品名は入れないでください（似すぎた画像になり、著作権の問題になりやすいため）。

## 使い方
1. プロンプトを画像生成AIに貼る
2. 気に入った画像を保存する
3. バス・キャラの画像を Meshy / Tripo（画像→3D）に入れて .glb を作る
4. `kurukuru-bus/assets/models/` にアップロードする

## 共通の絵柄指定
```
high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, 16:9
```

## 1. バス
```
A cute but realistic yellow school bus driving on a sunny suburban street, detailed headlights, side mirrors, chrome bumpers, black rubber tires, clear glass windows with reflections, folding front door, small roof lights, front three-quarter view, colorful houses and green lawns in the background, [common style]
```
3D化用：
```
A cute but realistic yellow school bus, front three-quarter view, isolated on a plain white background, even studio lighting, no shadows on background, full vehicle visible, [common style]
```

## 2. キャラクター（3D化用・全身）
- うさぎ（ぴょん）
```
A cute toddler bunny character, white fluffy fur, long ears with pink insides, big pink glossy eyes, rosy cheeks, wearing a pink dress, standing in a T-pose, front view, isolated on plain white background, full body, [common style]
```
- ひよこ（ぴよ）
```
A cute baby chick character, round yellow fluffy body, small orange beak, three feather tufts on head, big brown glossy eyes, tiny wings, standing in a T-pose, front view, isolated on plain white background, full body, [common style]
```
- ねこ（みけ）
```
A cute toddler kitten character, orange fur with darker stripes on the forehead, big green glossy eyes, pink nose, wearing a green t-shirt, standing in a T-pose, front view, isolated on plain white background, full body, [common style]
```
- ぶた（ぶぅ）
```
A cute toddler piglet character, soft pink skin, round snout, big blue glossy eyes, wearing yellow overalls, standing in a T-pose, front view, isolated on plain white background, full body, [common style]
```
- くまの運転手
```
A friendly bear bus driver character, brown fur, light tan muzzle, big dark glossy eyes, blue driver cap with a yellow badge, light blue shirt, standing in a T-pose, front view, isolated on plain white background, full body, [common style]
```

## 3. 表情シート（キャラごと）
`[キャラ名]` を上のキャラ説明文に置き換えます。
```
Expression sheet of [キャラ名], 8 head close-ups in a grid: neutral, blinking, big smile, laughing with open mouth, surprised, singing mouth shapes "a", "i", "o", consistent character design, plain white background, [common style]
```

## 4. 動き（ポーズ）シート
```
Pose sheet of [キャラ名], 4 full-body poses in a row: sitting on a bus seat relaxed, sitting and clapping hands, waving one hand happily, standing and swaying happily with arms up, consistent character design, plain white background, [common style]
```
