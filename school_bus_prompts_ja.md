# スクールバス童謡 画像生成プロンプト集(全14枚)

各プロンプトは省略なしの完全版です。そのままコピーして画像生成AIに貼り付けてください。日本語版と英語版があります。英語版のほうが指示が正確に反映されやすいので、通常は英語版をおすすめします。

`--ar` はMidjourney用の縦横比の指定です。ほかのツールでは削除して、画面上で比率を選んでください。

## キャラクターの見た目を揃えるコツ

- 先に3〜7番(Tポーズ)を生成し、各キャラのベストを1枚ずつ選ぶ。8番以降はその画像を参照画像として添付する(Midjourney:`--cref <画像URL> --cw 100`/ChatGPT・Gemini:画像を添付して「この画像とまったく同じキャラクターで」と書く)。
- バスは2番の画像を参照画像にする。
- シード値を指定できるツールでは、表情シートを同じシードで生成する。
- 13番・14番はキャラが多くてずれやすい。1体だけおかしい場合は、インペイントやバリエーション機能で部分的に直す。13番は1段ずつ生成して後で並べる方法もある。

## 1. 住宅街を走るバス(16:9)

**日本語**

```text
かわいいけれどリアルなクラシックな黄色いスクールバス、丸みのあるプロポーション、細かく描かれた丸いヘッドライト、サイドミラー、クロームのバンパー、反射のあるガラス窓、折りたたみ式の前扉、文字のない無地の側面が、晴れた郊外の住宅街の道を走っている。正面斜め45度のアングル。背景にはカラフルな家々と緑の芝生と木々、柔らかな雲のある青空。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長16:9。
```

**English**

```text
A cute but realistic classic yellow school bus with rounded proportions, detailed round headlights, side mirrors, chrome bumpers, glass windows with reflections, folding front door, plain sides with no lettering, driving on a sunny suburban street, front three-quarter view, colorful houses with green lawns and trees behind, blue sky with soft clouds. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 16:9
```

## 2. バス単体(白背景)

**日本語**

```text
かわいいけれどリアルなクラシックな黄色いスクールバス、丸みのあるプロポーション、細かく描かれた丸いヘッドライト、サイドミラー、クロームのバンパー、反射のあるガラス窓、折りたたみ式の前扉、文字のない無地の側面。正面斜め45度のアングル、車体全体が見える。無地の真っ白な背景に単体で配置、均一で柔らかいスタジオ照明、足元に柔らかい接地影。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長16:9。
```

**English**

```text
A cute but realistic classic yellow school bus with rounded proportions, detailed round headlights, side mirrors, chrome bumpers, glass windows with reflections, folding front door, plain sides with no lettering, front three-quarter view, full vehicle visible, isolated on a plain pure white background, even soft studio lighting, soft contact shadow. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 16:9
```

## 3. うさぎのTポーズ

**日本語**

```text
かわいい幼児のうさぎ、白くふわふわの毛、内側がピンクの長く立った耳、つやのある大きなピンクの目、ばら色のほっぺ、シンプルなピンクのワンピース。全身、両腕を真横にまっすぐ伸ばしたTポーズで立っている、正面から。穏やかで親しみのある表情、キャラクター設定資料用。無地の真っ白な背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 正方形1:1。
```

**English**

```text
A cute toddler bunny, white fluffy fur, long upright ears with pink insides, big pink glossy eyes, rosy cheeks, simple pink dress, full body, standing in a T-pose with arms straight out to the sides, front view, neutral friendly expression, character turnaround reference. Plain pure white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 1:1
```

## 4. ひよこのTポーズ

**日本語**

```text
かわいいひよこの赤ちゃん、丸くて黄色いふわふわの体、小さなオレンジ色のくちばし、頭のてっぺんに3本の羽毛の房、つやのある大きな茶色の目、小さな翼、小さなオレンジ色の足。全身、両腕を真横にまっすぐ伸ばしたTポーズで立っている、正面から。穏やかで親しみのある表情、キャラクター設定資料用。無地の真っ白な背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 正方形1:1。
```

**English**

```text
A cute baby chick, round yellow fluffy body, small orange beak, three feather tufts on top of head, big brown glossy eyes, tiny wings, small orange feet, full body, standing in a T-pose with arms straight out to the sides, front view, neutral friendly expression, character turnaround reference. Plain pure white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 1:1
```

## 5. こねこのTポーズ

**日本語**

```text
かわいい幼児のこねこ、オレンジ色の毛でおでこに濃いオレンジの縞が3本、つやのある大きな緑の目、小さなピンクの鼻、無地の緑のTシャツ。全身、両腕を真横にまっすぐ伸ばしたTポーズで立っている、正面から。穏やかで親しみのある表情、キャラクター設定資料用。無地の真っ白な背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 正方形1:1。
```

**English**

```text
A cute toddler kitten, orange fur with three darker orange stripes on the forehead, big green glossy eyes, small pink nose, plain green t-shirt, full body, standing in a T-pose with arms straight out to the sides, front view, neutral friendly expression, character turnaround reference. Plain pure white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 1:1
```

## 6. こぶたのTポーズ

**日本語**

```text
かわいい幼児のこぶた、やわらかいピンクの肌、丸い鼻、つやのある大きな青い目、黄色のオーバーオール。全身、両腕を真横にまっすぐ伸ばしたTポーズで立っている、正面から。穏やかで親しみのある表情、キャラクター設定資料用。無地の真っ白な背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 正方形1:1。
```

**English**

```text
A cute toddler piglet, soft pink skin, round snout, big blue glossy eyes, yellow overalls, full body, standing in a T-pose with arms straight out to the sides, front view, neutral friendly expression, character turnaround reference. Plain pure white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 1:1
```

## 7. くまの運転手のTポーズ

**日本語**

```text
やさしい大人のくまのバス運転手、茶色の毛、明るい黄褐色の口元、つやのある大きな濃い色の目、丸い黄色のバッジがついた青い運転手帽、半袖の水色のシャツ。全身、両腕を真横にまっすぐ伸ばしたTポーズで立っている、正面から。穏やかで親しみのある表情、キャラクター設定資料用。幼児キャラより背が高く体格の大きい大人の体型。無地の真っ白な背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 正方形1:1。
```

**English**

```text
A friendly adult bear bus driver, brown fur, light tan muzzle, big dark glossy eyes, blue driver cap with a round yellow badge, short-sleeved light blue shirt, full body, standing in a T-pose with arms straight out to the sides, front view, neutral friendly expression, character turnaround reference. Adult proportions, taller and broader than the toddlers. Plain pure white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 1:1
```

## 8. うさぎの表情シート

**日本語**

```text
かわいい幼児のうさぎ、白くふわふわの毛、内側がピンクの長く立った耳、つやのある大きなピンクの目、ばら色のほっぺ、シンプルなピンクのワンピースの表情シート。頭と肩のアップを8つ、横4×縦2のグリッドに配置。すべてのコマでデザイン・照明・カメラアングルを同一にする。各コマ:1 ふつうの表情、2 まばたき(目を閉じる)、3 口を閉じた満面の笑み、4 口を大きく開けて笑う、5 目を見開き口を小さく丸く開けて驚く、6「あ」と歌う(口を大きく縦に開ける)、7「い」と歌う(口を横に平たく広げる)、8「お」と歌う(口を小さく丸める)。白い背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長2:1。
```

**English**

```text
Expression sheet of a cute toddler bunny, white fluffy fur, long upright ears with pink insides, big pink glossy eyes, rosy cheeks, simple pink dress: 8 head-and-shoulders close-ups arranged in a 4x2 grid, identical design, lighting and camera angle in every panel. Panels: 1 neutral, 2 blinking eyes closed, 3 big closed-mouth smile, 4 laughing with open mouth, 5 surprised with wide eyes and small round mouth, 6 singing "ah" with a wide open mouth, 7 singing "ee" with a wide flat smile-shaped mouth, 8 singing "oh" with a small round mouth. Plain white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 2:1
```

## 9. ひよこの表情シート

**日本語**

```text
かわいいひよこの赤ちゃん、丸くて黄色いふわふわの体、小さなオレンジ色のくちばし、頭のてっぺんに3本の羽毛の房、つやのある大きな茶色の目、小さな翼、小さなオレンジ色の足の表情シート。頭と肩のアップを8つ、横4×縦2のグリッドに配置。すべてのコマでデザイン・照明・カメラアングルを同一にする。各コマ:1 ふつうの表情、2 まばたき(目を閉じる)、3 口を閉じた満面の笑み、4 口を大きく開けて笑う、5 目を見開き口を小さく丸く開けて驚く、6「あ」と歌う(口を大きく縦に開ける)、7「い」と歌う(口を横に平たく広げる)、8「お」と歌う(口を小さく丸める)。白い背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長2:1。
```

**English**

```text
Expression sheet of a cute baby chick, round yellow fluffy body, small orange beak, three feather tufts on top of head, big brown glossy eyes, tiny wings, small orange feet: 8 head-and-shoulders close-ups arranged in a 4x2 grid, identical design, lighting and camera angle in every panel. Panels: 1 neutral, 2 blinking eyes closed, 3 big closed-mouth smile, 4 laughing with open mouth, 5 surprised with wide eyes and small round mouth, 6 singing "ah" with a wide open mouth, 7 singing "ee" with a wide flat smile-shaped mouth, 8 singing "oh" with a small round mouth. Plain white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 2:1
```

## 10. こねこの表情シート

**日本語**

```text
かわいい幼児のこねこ、オレンジ色の毛でおでこに濃いオレンジの縞が3本、つやのある大きな緑の目、小さなピンクの鼻、無地の緑のTシャツの表情シート。頭と肩のアップを8つ、横4×縦2のグリッドに配置。すべてのコマでデザイン・照明・カメラアングルを同一にする。各コマ:1 ふつうの表情、2 まばたき(目を閉じる)、3 口を閉じた満面の笑み、4 口を大きく開けて笑う、5 目を見開き口を小さく丸く開けて驚く、6「あ」と歌う(口を大きく縦に開ける)、7「い」と歌う(口を横に平たく広げる)、8「お」と歌う(口を小さく丸める)。白い背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長2:1。
```

**English**

```text
Expression sheet of a cute toddler kitten, orange fur with three darker orange stripes on the forehead, big green glossy eyes, small pink nose, plain green t-shirt: 8 head-and-shoulders close-ups arranged in a 4x2 grid, identical design, lighting and camera angle in every panel. Panels: 1 neutral, 2 blinking eyes closed, 3 big closed-mouth smile, 4 laughing with open mouth, 5 surprised with wide eyes and small round mouth, 6 singing "ah" with a wide open mouth, 7 singing "ee" with a wide flat smile-shaped mouth, 8 singing "oh" with a small round mouth. Plain white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 2:1
```

## 11. こぶたの表情シート

**日本語**

```text
かわいい幼児のこぶた、やわらかいピンクの肌、丸い鼻、つやのある大きな青い目、黄色のオーバーオールの表情シート。頭と肩のアップを8つ、横4×縦2のグリッドに配置。すべてのコマでデザイン・照明・カメラアングルを同一にする。各コマ:1 ふつうの表情、2 まばたき(目を閉じる)、3 口を閉じた満面の笑み、4 口を大きく開けて笑う、5 目を見開き口を小さく丸く開けて驚く、6「あ」と歌う(口を大きく縦に開ける)、7「い」と歌う(口を横に平たく広げる)、8「お」と歌う(口を小さく丸める)。白い背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長2:1。
```

**English**

```text
Expression sheet of a cute toddler piglet, soft pink skin, round snout, big blue glossy eyes, yellow overalls: 8 head-and-shoulders close-ups arranged in a 4x2 grid, identical design, lighting and camera angle in every panel. Panels: 1 neutral, 2 blinking eyes closed, 3 big closed-mouth smile, 4 laughing with open mouth, 5 surprised with wide eyes and small round mouth, 6 singing "ah" with a wide open mouth, 7 singing "ee" with a wide flat smile-shaped mouth, 8 singing "oh" with a small round mouth. Plain white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 2:1
```

## 12. くまの運転手の表情シート

**日本語**

```text
やさしい大人のくまのバス運転手、茶色の毛、明るい黄褐色の口元、つやのある大きな濃い色の目、丸い黄色のバッジがついた青い運転手帽、半袖の水色のシャツの表情シート。頭と肩のアップを8つ、横4×縦2のグリッドに配置。すべてのコマでデザイン・照明・カメラアングルを同一にする。各コマ:1 ふつうの表情、2 まばたき(目を閉じる)、3 口を閉じた満面の笑み、4 口を大きく開けて笑う、5 目を見開き口を小さく丸く開けて驚く、6「あ」と歌う(口を大きく縦に開ける)、7「い」と歌う(口を横に平たく広げる)、8「お」と歌う(口を小さく丸める)。白い背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長2:1。
```

**English**

```text
Expression sheet of a friendly adult bear bus driver, brown fur, light tan muzzle, big dark glossy eyes, blue driver cap with a round yellow badge, short-sleeved light blue shirt: 8 head-and-shoulders close-ups arranged in a 4x2 grid, identical design, lighting and camera angle in every panel. Panels: 1 neutral, 2 blinking eyes closed, 3 big closed-mouth smile, 4 laughing with open mouth, 5 surprised with wide eyes and small round mouth, 6 singing "ah" with a wide open mouth, 7 singing "ee" with a wide flat smile-shaped mouth, 8 singing "oh" with a small round mouth. Plain white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 2:1
```

## 13. 全員のポーズシート

**日本語**

```text
5体のキャラクターのポーズシート。1キャラにつき1段 — 1段目:かわいい幼児のうさぎ、白くふわふわの毛、内側がピンクの長く立った耳、つやのある大きなピンクの目、ばら色のほっぺ、シンプルなピンクのワンピース/2段目:かわいいひよこの赤ちゃん、丸くて黄色いふわふわの体、小さなオレンジ色のくちばし、頭のてっぺんに3本の羽毛の房、つやのある大きな茶色の目、小さな翼、小さなオレンジ色の足/3段目:かわいい幼児のこねこ、オレンジ色の毛でおでこに濃いオレンジの縞が3本、つやのある大きな緑の目、小さなピンクの鼻、無地の緑のTシャツ/4段目:かわいい幼児のこぶた、やわらかいピンクの肌、丸い鼻、つやのある大きな青い目、黄色のオーバーオール/5段目:やさしい大人のくまのバス運転手、茶色の毛、明るい黄褐色の口元、つやのある大きな濃い色の目、丸い黄色のバッジがついた青い運転手帽、半袖の水色のシャツ。各段で同じキャラクターが4つのポーズをとる:黄色いスクールバスの座席に座る、手をたたく、片手を振る、両腕を上げてうれしそうに立つ。デザインは統一、白い背景、均一なスタジオ照明。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 縦長4:5。
```

**English**

```text
Character pose sheet of five characters, one row per character — row 1: a cute toddler bunny, white fluffy fur, long upright ears with pink insides, big pink glossy eyes, rosy cheeks, simple pink dress; row 2: a cute baby chick, round yellow fluffy body, small orange beak, three feather tufts on top of head, big brown glossy eyes, tiny wings, small orange feet; row 3: a cute toddler kitten, orange fur with three darker orange stripes on the forehead, big green glossy eyes, small pink nose, plain green t-shirt; row 4: a cute toddler piglet, soft pink skin, round snout, big blue glossy eyes, yellow overalls; row 5: a friendly adult bear bus driver, brown fur, light tan muzzle, big dark glossy eyes, blue driver cap with a round yellow badge, short-sleeved light blue shirt. Each row shows the same character in 4 poses: sitting on a yellow school bus seat, clapping hands, waving one hand, and standing with both arms raised happily. Consistent designs, plain white background, even studio lighting. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 4:5
```

## 14. 完成シーン(16:9)

**日本語**

```text
やさしい大人のくまのバス運転手、茶色の毛、明るい黄褐色の口元、つやのある大きな濃い色の目、丸い黄色のバッジがついた青い運転手帽、半袖の水色のシャツが、かわいいけれどリアルなクラシックな黄色いスクールバス、丸みのあるプロポーション、細かく描かれた丸いヘッドライト、サイドミラー、クロームのバンパー、反射のあるガラス窓、折りたたみ式の前扉、文字のない無地の側面を運転して晴れた郊外の住宅街を走っている。フロントガラス越しにハンドルを握って笑顔の運転手が見える。開いた側面の窓からは4人の子どもたちがうれしそうに身を乗り出し、口を開けて笑顔で歌っている:かわいい幼児のうさぎ、白くふわふわの毛、内側がピンクの長く立った耳、つやのある大きなピンクの目、ばら色のほっぺ、シンプルなピンクのワンピース/かわいいひよこの赤ちゃん、丸くて黄色いふわふわの体、小さなオレンジ色のくちばし、頭のてっぺんに3本の羽毛の房、つやのある大きな茶色の目、小さな翼、小さなオレンジ色の足/かわいい幼児のこねこ、オレンジ色の毛でおでこに濃いオレンジの縞が3本、つやのある大きな緑の目、小さなピンクの鼻、無地の緑のTシャツ/かわいい幼児のこぶた、やわらかいピンクの肌、丸い鼻、つやのある大きな青い目、黄色のオーバーオール。空中に小さな音符が浮かんでいる。カラフルな家々、緑の芝生、木々、青空、正面斜め45度のアングル。高品質な3Dアニメーションの幼児向け童謡スタイル、柔らかいグローバルイルミネーション、明るく鮮やかな色彩、なめらかで丸みのある形、つやのある大きな表情豊かな目、肌のサブサーフェススキャタリング、映画的な被写界深度、ピクサーのようなレンダリング品質、清潔感があり明るい雰囲気、オリジナルのキャラクターデザイン、既存の番組やキャラクターを元にしない。 横長16:9。
```

**English**

```text
A friendly adult bear bus driver, brown fur, light tan muzzle, big dark glossy eyes, blue driver cap with a round yellow badge, short-sleeved light blue shirt, driving a cute but realistic classic yellow school bus with rounded proportions, detailed round headlights, side mirrors, chrome bumpers, glass windows with reflections, folding front door, plain sides with no lettering, down a sunny suburban street, visible through the windshield with hands on the wheel, smiling. At the open side windows, four children lean out happily, smiling and singing with open mouths: a cute toddler bunny, white fluffy fur, long upright ears with pink insides, big pink glossy eyes, rosy cheeks, simple pink dress; a cute baby chick, round yellow fluffy body, small orange beak, three feather tufts on top of head, big brown glossy eyes, tiny wings, small orange feet; a cute toddler kitten, orange fur with three darker orange stripes on the forehead, big green glossy eyes, small pink nose, plain green t-shirt; a cute toddler piglet, soft pink skin, round snout, big blue glossy eyes, yellow overalls. Small musical notes float in the air. Colorful houses, green lawns, trees, blue sky, front three-quarter view. high-quality 3D animated preschool nursery-rhyme style, soft global illumination, bright saturated colors, smooth rounded shapes, glossy big expressive eyes, subsurface scattering on skin, cinematic depth of field, Pixar-like render quality, clean, cheerful, original character design, not based on any existing show. --ar 16:9
```
