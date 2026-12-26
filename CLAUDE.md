# JEWEL SURVIVOR — 開発の手引き

次に担当する AI エージェント向け。作業の前に最後まで読むこと。プレイヤー向けの紹介は README.md。

この手引きには「今の仕様」と「作業中に踏みやすい落とし穴」だけを書く。数値はコードが正なので書き写さない。やめた案・経緯・「〇〇しない」の類も書かない（その話題が出なければ要らない情報で、読む側の注意を散らすだけになる）。この決まりは `docs/` の各手引きにも当てはめる。

## 1. ユーザーと進め方

- 応答は敬語。
- 本人が自分で遊ぶための個人開発。リポジトリと Pages は public。
- GitHub に不慣れなので、PR 作成・マージ・デプロイ確認までこちらで行い「公開版に反映済み」で報告する（§6）。
- 要望は短い箇条書きでまとめて届く。途中で訂正が来たら最新の指示に合わせる。
- 大きな仕組みは「案を出す → ユーザーが決める → 実装」。「相談」「まだ実装しないで」とあれば案だけ出す。
- 一度の作業は小さく区切る（続きものの絵などは、大きくても 1 章ぶんまで）。1 区切りできたら公開して報告し、次の指示を待つ（続きの計画があっても、指示が来るまで始めない。まとめて進めると後半の質が落ちる）。
- 「要検証」「気のせいかも」は、ログを取って確かめてから直す。「難易度検証は不要」ならエラー確認だけにする。
- 待ち時間を嫌う。テストは変えた箇所に絞る（§7）。
- 調べものはサイトの本文を直接読む（検索結果の要約だけで済ませない。ユーザーの希望）。環境のネットワークは制限なし。WebFetch が名前解決に失敗するとき（セッションの途中で設定を変えた直後など）は curl で取って本文を抜き出す。機械のアクセスを断るサイト（Cloudflare の確認画面など）は読まずに次へ。
- 見た目の好みははっきりしている。自信のない案は比較画像を見せて選んでもらう。
- ユーザーは PC の Antigravity でこのリポジトリを開き、Gemini（右のパネル）と Claude Code（拡張機能）の 2 体に話しかけて開発することがある。Gemini は AGENTS.md（入口。この手引きを読むよう指す）を読む。同じファイルを 2 体で同時に直さない、作業の前に `git pull`、公開は Claude Code が行う。クラウドのセッションと PC の写しは別物なので、どちらも作業の前に最新を取る。

## 2. デザインと文言

**雰囲気**
- 黒ベースでスタイリッシュに。宝石と光のパーティクルが映える色使い。
- ラン中の背景（stages.js の `pal.bg`）は、ステージごとに黒からほんの少し明るく・色味をのせる。暗い場所（虚空聖堂・深海）は黒。

**文言**
- 画面に出すのは機能に必要な文言だけ。飾りのキャッチコピー・開発メモ・設計意図の説明は強く嫌われる。
- 見出しや行に、小さい字の補足説明を添えない（見た目も情報の質も落ちる。ユーザーの指摘）。要るものはヘルプ（howto.js）か照らす説明に書く。
- 設定の項目・ボタン・お知らせは、ふつうのアプリで見慣れた言葉で書く（「チュートリアル」「再表示を有効化」「〜を有効にしました」）。やさしく言い換えると、かえって不自然な日本語になる（ユーザーの指摘）。
- 未解放のステージの名前・英語名・ボス名は出さず、番号で書く（「🔒 前のステージをクリアで解放」「STAGE n の最終ボスを倒す」「STAGE 5 は 8 分」）。
- 遊び方・ヘルプの文は、遊ぶ人がすること・選べること・その結果だけを書く（作り手の経緯や、見ればわかることは書かない）。箇条書きを並べるだけにせず、見出しごとに短い文・手順・一覧で見せる。
- 宝石の表示名はロードクロサイトを「インカローズ（INCA ROSE）」、ペクトライトを「ラリマー（LARIMAR）」にしている（ユーザーの希望。コードの id は rhodochrosite・pectolite のまま）。
- 用語：攻撃する宝石は「ウェポン」、能力を上げる宝石は「チャーム」（画面の文言。コードの名前は weapon・passive のまま）。宝石の能力は「ジュエルパワー」（例：`ジュエルパワー「自信」`）、工房は「クールダウン短縮 X%」、上位工房の見出しは「MASTERWORKS ／ 上位工房」、ランクは「ユーザーランク」「ランク 20」。
- ウェポンの名前は宝石名を主役にする（ユーザーの希望。技の名前より宝石名の方が楽しい）。レベルアップのカード・ポーズの装備・自動で開けた宝箱の文字は、大きく宝石名、小さく技の名前（チャームはジュエルパワー）。カードにはウェポン／チャームの札（`.ckind`）。
- 見た目の方向（UI 4.0「精密結晶計器」。ユーザーが触って決めた。ラン中の画面も含めて全画面がこの形。css/style.css の「UI 4.0」から下にまとめてある）：宝石の鑑定器具のような、細い線と鋭い角の静かな見た目。
  - 画面の書体は 3 つ（ほかに、キャンバスに描くラン中の数字・研磨の文字だけ Rajdhani。index.html の読み込みから外すと端末の書体になる）：日本語は `--font-jp`（IBM Plex Sans JP）、英字は `--font`（Space Grotesk）、数字は `--font-mono`（JetBrains Mono。等幅の数字。所持数・値段・タイムなど数字の要素は「共通トークンと数値の等幅揃え」の一覧に足す）。見出しは傾けず、影も付けない（`--font-disp` も今は IBM Plex Sans JP）。
  - 箱は角を丸めず、右下だけを 45° に切る。切った斜めの辺にも枠の線が途切れずに続くよう、clip-path で切り、枠と同じ色の三角を `background-image: linear-gradient(-45deg, var(--bc) …)`（`background-origin: border-box`）で斜めの辺に敷く。枠の色は `--bc` で変える（実績の行のメダルの色、レベルアップのカードのレア度の色など）。
  - 差し色はその画面に 1 色だけ（`--acc`。ホームは今の宝石の色、ハブはカテゴリの色＝menu.js の NAV の `c`。印は赤）。差し色は英語の小見出し・小見出しの前の菱形・選んでいるカードの枠に使う（カードやボタンの左端の色の帯は、AI が作った画面の典型なので使わない。ユーザーの指定）。選んでいるチップ・タブは白地に黒い字。
  - 全画面の地は、上の方に差し色をうっすら広げる（`:where(.screen:not(.dim)…)`。`:where` で弱くしてあるので、画面ごとの背景の規則が勝つ。重ねて開く不透明な画面（`.spec-page` など）は除外に足す）。
  - 光る縁・虹のグラデーション・常に動き続ける光は使わない。押した瞬間の手ごたえ（少し沈む・光が走る `glint-go`）と画面の出入り（静かに少し上がって出る）で動きを出す。
  - 画面を着せ替えるときは、その画面の今の中身（並び・情報・ユーザーが残した見せ方）を先に書き出して全部残し、前と後を並べた画像で確かめる。
- 画面のデザインを決める・変えるときは、プロジェクトのスキル `.claude/skills/anything-frontend-art-direction`（[RNA4219/anything-frontend-art-direction](https://github.com/RNA4219/anything-frontend-art-direction) の f5df625。MIT。作例と画像は入れていない）の手順に従う（ユーザーの希望）。特に、ユーザーが評価して残した配置・見せ方は比べている間も保つ、方向は同じ中身で字・地・線・絵の関係ごと違う 2 案を並べて選ぶ（色だけの差で代えない）、見本は制作者の原文と実物の画面を両方確かめる。見た目を大きく変える案は、公開版に出す前にアーティファクト（遊べる試作）で触ってもらい、OK をもらってから入れる（ユーザーの希望）。

※ 各画面の細かい仕様・UI 2.0 から戻した好み・描画順・宝石の光線追跡・メダルの詳細は `docs/ui.md`、音・BGM・旋律の仕様は `docs/audio.md` を読むこと。
※ ウェポン・チャームの挙動と説明文の決まりは `docs/battle.md`「武器・チャーム・レベルアップ」（図鑑のくわしいページ `gem-spec.js` の仕様は `docs/ui.md`）を読むこと。

## 3. 構成

素の JavaScript（ES Modules）＋ Canvas 2D。ビルドも依存パッケージもなし。絵も音もすべてコードで生成（アプリのアイコン PNG は tools/icon.html、宝石のアイコン img/gems/*.webp は js/gem-gl.js、百獣の絵 img/beasts/*.webp は tools/beast-art.js、ボスの絵 img/bosses/*.webp は tools/boss/、戦利品の絵 img/loot/*.webp は tools/loot/ の計算で書き出す）。iPhone の Safari（ホーム画面に追加した PWA）向け。

公開 URL：`https://yyrtjhgjj-byte.github.io/JEWEL-SURVIVOR/`（この環境からは開けない。デプロイの成否は GitHub Actions で確認する）

| ファイル | 中身 |
|---|---|
| index.html / css/style.css | HUD の骨組みと全 UI のスタイル（色は `:root` の変数） |
| js/main.js | 起動、メインループ、startGame / finishRun / settleRun、途中保存と再開、旧セーブの移行（migrateSave）、デバッグ用パラメータ、SW の登録 |
| js/game.js | Game クラス：出現、当たり判定、ダメージ、ボス、フィーバー、経験値、アイテム、BOSS モード・トレーニング、描画、snapshot / restore |
| js/weapons.js | weaponStats() と LOGIC（武器の挙動・描画） |
| js/philos.js / red.js | 賢者の石（3 秒ごとにほかのウェポンに変化する）の動き / 攻撃の絵を赤に読み替える |
| js/data.js | 宝石・武器・チャーム・キャラ・敵・工房・上位工房・実績・採掘・リミットブレイクの定義 |
| js/stages.js | ステージ定義、ヒート、TIME_SCALE |
| js/enemies.js | 特殊な敵とボスの AI、敵の壁 |
| js/ouroboros.js / serpent.js | ウロボロスの動きと攻撃 / 蛇の体と頭の絵 |
| js/hazards.js / hazards2.js / hazards3.js / hazards4.js / hazards5.js / gimmick-kit.js | ステージのギミック。hazards.js は第1章、第2〜5章は hazards2〜5.js（kind ごとの部品。共通の道具は gimmick-kit.js） |
| js/duel.js / zmey.js / peluda.js / fafnir.js / ladon.js / orochi.js / nidhogg.js / nid-scene.js / neck.js / rubble.js / nest-tut.js | 一対一のボス戦（来る場面・引いたカメラ・囲い・ゲヘナ・ドラゴンの動き。第5章） / ズメイの動き / ペルーダの動き / ファフニールの動き / ラードーンの動き / ヤマタノオロチの動き / ニーズヘッグの動き / その決着の演出 / 曲がる長い首の描き方（絵の書き出しでも使う） / 第5章の瓦礫の絵（ステージごと） / お通しの竜のチュートリアル |
| js/draco.js / draco-stg.js / draco-moves.js / draco-body.js / draco-feint.js / draco-scene.js / draco-end.js | 赤い竜（STAGE 30）：骨組みと段 / 第 1 形態の弾幕と、弾幕の間の自機の弾 / 第 2 形態の技 / 首・頭・翼・尾の絵 / 偽の撃破 / 変身 / 決着 |
| js/elements.js | 属性（効果の説明文 `ELEMENTS` もここ） |
| js/render.js / gem-art.js / artifact-art.js / shop-art.js / scene-art.js / case-art.js / medal-art.js | スプライト・アイコン・ステージの風景・ジュエル選択の額装・実績のメダルの絵（キャッシュ付き） |
| js/enemy-art.js / enemy-art1〜4.js | 敵の絵。土台（部品の描き方）と、第1〜4章の敵ごとの絵。描き方は `docs/ui.md`「敵の絵」 |
| js/boss-art.js / img/bosses/ / tools/boss/ | ボスの描き込んだ絵。読み込みと貼り方 / 書き出した画像 / 絵を描く計算（描き方と足す手順は `docs/ui.md`「敵の絵」） |
| js/shot-art.js | ウェポンの攻撃の絵（弾・刃・波・畑・光の尾・破片）。描き方は `docs/ui.md`「ウェポンの攻撃の絵」 |
| js/enemy-old.js | 敵の旧グラ（描き直す前の絵。図鑑の「旧グラ」だけで使う） |
| js/gem-gl.js | 宝石の光線追跡（WebGL2）。見た目の数値 `GEM_LOOK`、その場で描く `mountLiveGem`、画像の書き出し `bakeGem` |
| js/mughal-art.js | ムガル・エメラルドの彫り（表の祈りの言葉と裏の花）の地図。gem-gl.js が読む |
| js/gem-view.js | 宝石の鑑賞モード（コレクションの宝石と伝説の宝石の詳細から開く） |
| js/gem-spec.js | 武器・チャームのくわしいページ（図鑑のカードから開く）。くわしい動きの文 `WEAPON_SPEC`・`CHARM_SPEC` |
| img/gems/ / img/beasts/ | 宝石のアイコンと百獣の絵（書き出した画像。tools/gem-bake.html・tools/beast-art.js（石）・tools/beast-shapes.js（動物の輪郭）・tools/test/gem-bake.js） |
| img/loot/ / tools/loot/ | 戦利品の絵（書き出した画像）と、絵を描く計算（tools/loot-bake.html・tools/test/loot-bake.js） |
| js/fx.js / veil.js | パーティクル・ダメージ数字・揺れ・フラッシュ / 視認性アップモード（自機の攻撃を薄く描く） |
| js/audio.js | WebAudio の効果音と BGM の切り替え |
| js/chip.js / songs.js | BGM の音源（MML の読み込み、チップ音源と楽器の音源、残響。AudioWorklet）と、全曲の楽譜・音色 |
| js/bgm-old.js | 旧曲（チップ音源にする前の BGM。ジュークボックスの「旧曲」だけで鳴らす） |
| js/ui.js | 全画面（タイトル〜リザルト、HUD、バナー） |
| js/menu.js | 画面の下のメニューと、カテゴリごとのハブ |
| js/tips.js | 照らす説明（初めて出会ったものを、ゲームを止めてそこだけ照らして説明する。枠と板は第5章のチュートリアルも使う） |
| js/unlock.js | 解放の演出（初めて開いた画面・モードを、置き場所まで連れて行って見せる） |
| js/atelier.js / atelier-ui.js / auction.js / beasts.js | 宝石の研磨・コレクション・オークション・百獣（atelier-ui.js の showAtelier(tab) が各画面） |
| js/artifacts.js / rank.js / loot.js | 秘宝、ユーザーランク、戦利品（章ごとの記念品。ランクの画面に並ぶ） |
| js/gear-core.js / gear.js / img/gear/ / tools/gear/ | アクセサリー（指輪・首飾り・耳飾り。第5章の宝箱から落ちる）の計算 / 画面と鑑定 / 書き出した画像 / 絵を描く計算 |
| js/jukebox.js | ジュークボックス（BGM を聴く画面） |
| js/biz-data.js / biz.js / biz-map.js / biz-ui.js | 経営（地名と施設の定義・放置の計算・大陸の形・画面）。biz.js は DOM もセーブも読まないので Node から動かせる（tools/test/biz-sim.js） |
| js/diag.js | 動作の記録（落ちたら次の起動で直前の様子を残す。画質が自動で下がったときの記録も。設定画面で見る・コピーする） |
| js/howto.js | 遊び方とヘルプの本文（項目 `helpTopics()`・一覧の見出し `HELP_GROUPS`・最初の流れ `HOWTO_LOOP`）と描き方 |
| js/gem-facts.js | 実在の宝石の情報（研磨コレクションの詳細画面） |
| js/save.js | localStorage（キー `jewel-survivor-save-v1`、転生の前世は `jewel-survivor-past-v1`）とバックアップ |
| js/rebirth.js | 転生（前世の梱包・合流の計算 mergeLives・途中で落ちたときの続き checkPast）とその画面 |
| js/slot-core.js / slot.js | ジュエル・スロット（抽選と払い戻しの計算。何も import しないので Node の slot-sim.js から動かす）とその画面 |
| js/legends-data.js / legends.js | 伝説の宝石（名石と来歴の工程・当時の値段。何も import しない）とその画面 |
| js/input.js | フローティング仮想スティック（PC は WASD／矢印） |
| sw.js | Service Worker（ネットワーク優先） |
| tools/test/ | Playwright のテストと計測（§7） |
| TODO-gems.md | 未実装の宝石の候補（ユーザーのリスト）と、元ネタのジュエルパワー |
| TODO-chapter5.md | 第5章の方針（ユーザーの構想。ボスの作り分け） |
| TODO-legends.md | 伝説の宝石の下調べ（出典・換算・本物のカット。光線追跡で足すもの） |
| ISSUES.md | 未解決の事案（原因がわからず、再発したら直すもの） |

## 4. 触るファイル別の詳細手引き（docs/）

※ `docs/` は自動読み込みされないため、下のファイルに触る前に必ず該当する手引きを読むこと（起動時の自動展開を避けるため `@` 取り込みは使わない）。

| 触るファイル | 先に読む手引き | 中身 |
|---|---|---|
| `index.html`・`css/style.css`・`js/ui.js`・`js/menu.js`・`js/unlock.js`・`js/tips.js`・`js/howto.js`・`js/util.js`（`setHTML`・`imgUrl`・`preloadImages`）・`js/render.js`・`js/*-art.js`・`js/serpent.js`・`js/gem-gl.js`・`js/mughal-art.js`・`js/gem-view.js`・`js/gem-spec.js`・`js/loot.js`・`tools/loot/`・`img/` | `docs/ui.md` | 各画面の UI 仕様・UI 2.0 から戻した好み・描画・宝石の光線追跡・鑑賞・WebGL／低負荷の重さ対策 |
| `js/game.js`・`js/stages.js`・`js/weapons.js`・`js/enemies.js`・`js/ouroboros.js`・`js/hazards*.js`・`js/duel.js`・`js/zmey.js`・`js/peluda.js`・`js/fafnir.js`・`js/ladon.js`・`js/orochi.js`・`js/nidhogg.js`・`js/nid-scene.js`・`js/draco*.js`・`js/neck.js`・`js/rubble.js`・`js/nest-tut.js`・`js/gimmick-kit.js`・`js/elements.js`・`js/fx.js`・`js/input.js`・`js/main.js`（ラン・途中保存）・`js/data.js`（武器・敵・LB） | `docs/battle.md` | ステージ一覧・BOSS／トレーニング・第2〜4章・バランス・武器／チャーム・ボス／フィーバー・途中保存と再開・戦闘の注意・調整値 |
| `js/biz*.js`・`js/atelier*.js`・`js/auction.js`・`js/beasts.js`・`js/artifacts.js`・`js/rank.js`・`js/jukebox.js`・`js/rebirth.js`・`js/slot*.js`・`js/legends*.js`・`js/gear*.js`・`tools/gear/`・`js/gem-facts.js`・`js/save.js`・`js/data.js`（工房・採掘・実績・宝石追加）・`js/main.js`（`migrateSave`） | `docs/meta.md` | 工房・採掘・研磨・百獣・オークション・アクセサリー・ジュークボックス・転生・スロット・伝説の宝石・経営・セーブ移行／バックアップ・宝石追加手順・経営の調整値 |
| `js/audio.js`・`js/chip.js`・`js/songs.js`・`js/bgm-old.js` | `docs/audio.md` | 効果音・BGM の音源と楽譜（MML）・旋律の書き方・第4章の東方風 BGM・AudioWorklet 録音・音の見張り |
| `js/diag.js`・重い／落ちる原因の調査（iPhone 落ちなど） | `docs/ui.md`・`docs/audio.md`・`docs/battle.md` | 重さ対策の 3 か所（`ui.md`：WebGL・低負荷・キャンバス、`audio.md`：音の録音・ノード・見張り、`battle.md`：重さ対策（戦闘）） |
| `tools/test/fuzz-*.js`・`boss-resume.js`・`settle.js`・デバッグ用 URL パラメータ（`main.js` の `DEBUG`） | `docs/test.md` | デバッグ用 URL パラメータ一覧・`window.__game`・コード精査用のファズテスト |

## 5. 実装上の注意（壊しやすいところ）

どこを触っても効く要点（領域別の細かい注意は上の `docs/` 各ファイルを参照）：

**書き方**
- 行の途中に `//` コメントを差し込まない（同じ行の後ろのコードが消える事故があった）。説明は別の行に書く。
- ゲーム内の数値や仕組みを変えたら、howto.js（遊び方）と武器・チャームの説明文（data.js の desc・t と gem-spec.js の `WEAPON_SPEC`・`CHARM_SPEC`）も直す。
- ランの状態を足したら `snapshot` / `restore` にも足す（詳細は `docs/battle.md`）。
- セーブに項目を足したら `mergeLives` と `migrateSave` にも足す（詳細は `docs/meta.md`）。
- 時計は 2 つ：`game.time` は画面の時計（HURRY では 2 倍で進む。出現・難しさ・記録に使う）、`game.clock` は実際に進んだ秒数（当たりの間隔・見張り・蛇行・見た目の動きに使う）。
- 押すとすぐ支払う画面・ボタンを、別の画面から 1 回押すだけで開くときは、`guard`（ui.js）で開いた直後の操作を受けない（素早い 2 度押しで支払ってしまう。`openSheet` は、開いた直後も閉じる動きの間も受けない）。
- 描き直しは `setHTML` で行う（`innerHTML` だとチラつく。詳細は `docs/ui.md`）。
- 画像は `imgUrl` を通す（詳細は `docs/ui.md`）。
- 効果音は `sample` を通す（詳細は `docs/audio.md`）。
- 一時的なキャンバスを作り捨てしない（iOS の Safari は捨てたものも回収されるまで数える）。アイコンは render.js の iconBegin / iconEnd で 1 枚を使い回し、作業用を作ったら使い終わりに `width = height = 1` にする。敵の絵は、ステージを選ぶ画面を開いている間に、そのステージで出る分を 1 枚ずつ先に描く（main.js の prepStage。出た瞬間に描くと数十ミリ秒止まる）。ランの始めに clearEnemySprites が、そのランで使わない絵を捨てる。
- 回復はすべて heal() を通す（まとめて緑の数字にする）。
- ぼかし（backdrop-filter）は `.screen.dim` だけ（リザルト画面に使うと iPhone でスクロール先が描画されない）。
- 影やぼかし（`filter`）を付けた箱から、中の絵をはみ出させない（`transform` でずらした分も）。iPhone は、はみ出した分を切り落とす。Chromium でも WebKitGTK でも切れないので、`audit.js` の `filter-clip`（寸法で見る）で確かめる。

## 6. リリース手順

1. 作業ブランチはセッションで指定されたもの。main に取り込むときに origin/main から作り直すので、先に `git status` で未コミットの新規ファイルを確認する。
2. sw.js の `CACHE` の版数を 1 つ上げる（現在 `jewel-survivor-v436`）。新しいファイルは `ASSETS`（ボスの絵は `BOSS_PICS`）にも足す。**そのあと毎回** `PRELOAD=1 node tools/test/files.js` を実行する（index.html の JS の URL に、同じ版の番号 `?v=` が付く。番号が変わらないと、iPhone はアプリを終了するまでメモリにある古い JS を使い続ける）。
3. `node --check` と、変えた箇所だけのテスト。`files.js`・`fonts.js`・`quality.js`（§7。合わせて 15 秒ほど）は毎回回す。
4. 取り込み：
   ```sh
   git fetch origin main && git stash && git checkout -B <branch> origin/main && git stash pop
   git add -A && git commit    # メッセージは日本語で、何をなぜ変えたか
   git push -f -u origin <branch>
   ```
   作業ブランチにコミット済みの変更があると、この手順で消える。先に `git diff origin/main` で差分を取っておき、作り直したあとに当て直す。
5. GitHub MCP で PR を作り、squash マージ。main への push で pages.yml がデプロイする（20 秒〜2 分）。
6. `actions_list` の `list_workflow_runs` で success を確認してから報告する。`No artifacts named "github-pages"` で失敗したら GitHub 側の遅れなので、失敗した実行のやり直しではなく（ファイルが 2 つになって必ず失敗する）、pages.yml を main で新しく起動する（`gh api -X POST repos/…/actions/workflows/pages.yml/dispatches -f ref=main`）。
- PC（Antigravity などのローカル）で公開するときは、GitHub CLI で同じことをする：作業ブランチを push → `gh pr create --base main --fill` → `gh pr merge --squash --delete-branch` → `gh run list --branch main --limit 1` で success を確かめる。ローカルの写しは、マージのあと `git checkout main && git pull` で最新に戻す。

- SW はネットワーク優先（画像の img/・icons/ だけは保存分を優先。版を上げるとインストールで取り直す。Google Fonts の書体は別の入れ物に置き、版を上げても残す）。ページ本体は少し待って返事がなければ保存分で開き、その直後は JS なども保存分を優先する（新旧のファイルが混ざると起動しないので、まとめて保存分にする）。
- 新しい SW に切り替わったときの自動の再読み込みは、何も開いていないタイトル画面にいて、中断したランも無いときだけ（main.js の safeToReload）。ホームの「今すぐ更新」（updateNow）も同じ道で読み込み直す。
- JS は URL の版の番号（`?v=`）で新旧を分ける。import の行き先は index.html の対応表（`importmap`）が番号付きに読み替えるので、JS の中の import はそのまま書く。対応表が効かない読み込み（`audioWorklet.addModule` など）は、`import.meta.url` の番号を自分で引き継ぐ。sw.js の保存分は番号を外した名前で持つ（`keyOf`）。
- アプリアイコンを変えたら index.html と manifest の `?v=` を上げる。ホーム画面のアイコンは追加し直さないと変わらず、その際セーブが消えることも伝える。

## 7. 開発とテスト

```sh
npx http-server -p 8123 -s -c-1 .
```

`pkill -f http-server` は終了コード 144 を返すので、単独で実行する。

デバッグ用 URL パラメータ一覧・`window.__game`・コード精査用ファズテストは `docs/test.md` を参照。

テスト（`NODE_PATH=/opt/node22/lib/node_modules` を付ける。接続先は `BASE`、既定は `http://localhost:8123`）：

```sh
node tools/test/bot.js ruby 6 240 "" tag          # 自動プレイ（キャラ、速度、実時間の上限、追加パラメータ、タグ）
node tools/test/wbench.js                          # 武器の潜在火力（進化後の相方込みは PAIR=1 REPS=3 … "" evo）
node tools/test/sim.js out.jsonl 4 ruby:void:0:none:1:3:view   # ランのシミュレーション（キャラ:ステージ:ヒート:工房 none/half/max:無敵:回数:view）
node tools/test/stage-curve.js 1-11 3 mid          # ステージの難しさの並び（番号、回数、腕前 nov/mid/pro、ヒート、育ち）。倒れた回数・ボス戦の秒数・コイン。REAL=1 でクリア率、CHAOS=1 で CHAOS のラン（育ちは 2）
node tools/test/dragon-slope.js                    # 第5章の竜の強さの傾斜（同じ育ち・同じ装備で、受けるダメージが番号順に増えるか。竜の攻撃力・体力を変えたとき、竜を足したとき。25 秒ほど）
node tools/test/stall.js [finale5:4,izumo:3:run]   # 第5章の竜が、体力を削りきったのに倒れずに残らないか（竜の段の区切り・決着・BOSS モードの省略を変えたとき。30 秒ほど）
node tools/test/draco-escape.js [organ,tail]       # 赤い竜の技（第 1 形態の弾幕と、第 2 形態）に逃げ道があるか（自機の行ける所を升目で広げて、当たる所を消していく。予告の秒数・列の並び・弾を変えたとき。10 秒ほど）
node tools/test/boss-time.js wastes,void           # ボスを倒すのにかかる秒数（ステージの id、all で全部。ふつうの装備 6 通り）。敵の強さは docs/battle.md「バランスの考え方」
node tools/test/rush-time.js void,finale4 3 3         # BOSS モードを宝箱で育ちながら連戦して倒す秒数（ステージの id・all・finale、装備の数、周）
node tools/test/leap.js [coagulatio,finale5]       # BOSS モードの飛び級が、手応えのある周に着くか（飛び級の式・宝箱での育ちを変えたとき。1 分ほど）
node tools/test/clear.js [wastes void …]           # 最終ボス撃破〜リザルト（省くと全ステージ。3 つに分けて並べると速い）
SIZES=375x667 node tools/test/wrap.js              # 折り返しとボタンの見切れ
node tools/test/gem-bake.js [ruby,opal]            # 宝石のアイコンと百獣の絵を書き出す（img/gems・img/beasts。省くと全部）
node tools/test/gem-bake.js all beasts             # 百獣の絵だけ書き出す
node tools/test/boss-bake.js [kyuki,konton]       # ボスの絵を書き出す（img/bosses。省くと全部）
node tools/test/loot-bake.js [crown,gold]          # 戦利品の絵を書き出す（img/loot。省くと全部。7 分ほど）
node tools/test/biz-sim.js 50 1500                 # 経営のバランス（日数、1 ランの平均コイン。OFF=route,shop… で仕組みを外す・SET='{…}' で B2 を上書き・QUIET=1 で合否だけ。ブラウザ不要）
node tools/test/gear.js [フォルダ]                   # アクセサリーの点検（箱の数だけ手に入るか・途中保存・鑑定・解放の演出・ステータスへの掛かり方・合流・実績。gear*.js・第5章の箱・精算・途中保存を変えたとき。30 秒ほど）
node tools/test/gear-sim.js                        # アクセサリーの出やすさと火力の目安（ブラウザ不要）
node tools/test/gear-bake.js ring,neck,ear ruby      # アクセサリーの絵を書き出す（img/gear。all で全部、hall で入口の画面、case で鑑定のケース）
node tools/test/gear-seat.js                       # 入口の画面で品物を台に載せる値（gear.js の SEAT）を出す（宝石を足したとき。40 秒ほど）
node tools/test/slot-sim.js 3000000 0              # ジュエル・スロットの還元率（回数、賭け金の番号。RIG=1 で不正モードの収支。ブラウザ不要）
node tools/test/audit.js <フォルダ> [375x667,375x600,390x844]   # 全画面の点検（文字の切れ・単語の途中の折れ・はみ出し・重なり・横スクロール。桁の大きい所持数で回す。画像も残す）
node tools/test/enemy-sheet.js 出力.png rebis:2,slime@#3a8fb8 [列数] [マスの大きさ]   # 敵の絵の一覧（名前[:コマ][@色]。all で全部。右下はラン中の大きさ）
node tools/test/files.js                           # ファイルの一覧の点検（index.html の版の番号が sw.js と同じか、先読みと ASSETS に抜けがないか。PRELOAD=1 で index.html を書き直す）
node tools/test/update.js [前の版のフォルダ]       # 更新の点検（アプリを開いたまま新しい版を配り、自動の読み込み直しのあとに全部新しいか。WebKit を使うので先に apt-get install -y webkit2gtk-driver。index.html の JS の読み方・sw.js・更新の流れを変えたとき。15 秒ほど）
node tools/test/fonts.js                           # 書体の点検（名前を出している書体・太さが全部読み込まれているか）
node tools/test/quality.js                         # 画質の自動調整の点検（低電力モード・途中だけ重いなど、端末の条件をまねる）
node tools/test/growth.js [ruby,kyanite …]         # 育ちきったときの点検（弾速 20 倍でも当たるか、分光プリズムがなめらかか。弾・当たり判定・攻撃範囲を変えたとき）
node tools/test/pitfalls.js                       # ありがちな不具合の点検（HURRY の当たりの間隔・重なり・効かない強化の候補・スティック・連打・壊れたセーブ・時計の巻き戻し・画面の解放と転生。コマの進め方。戦闘の時計・操作・画面の開き方・解放の条件・セーブ・経営の時刻を変えたとき）
node tools/test/unlock.js [フォルダ]                 # 解放の演出の点検（リザルトから順に出て、画面に収まり、行き先に着くか。解放の条件・ハブ・出撃設定のシートを変えたとき。1 分半ほど）
node tools/test/tips.js [フォルダ]                   # 照らす説明（第5章のチュートリアル・ランの基本・ステージの仕掛け・ラン以外の画面）が、どの画面の大きさでも切れず、照らした所に重ならず、1 回だけ出て、閉じると続くか（tips.js・nest-tut.js・箱の飛び出し方・説明の文・ステージの仕掛け・照らす画面の並びを変えたとき。PART=nest・run・stage・page で分けて並べると 1 分ほど）
node tools/test/flicker.js [shop,stage …]          # 押したときに画面や絵を作り直すところ（チラつき）を拾う
node tools/test/replay.js [beasts,auction …]        # 続けて押したとき・重ねた画面の中・閉じて戻ったときに、画面やカードが一度消えて出直すところと、同じ絵の読み直しを拾う（画面の開き方・描き直し方を変えたとき。省くと全部で 2 分ほど）
node tools/test/scrollback.js [legends,library …]  # 途中までスクロール → 項目を押す → ‹ で戻ったとき、元の位置に戻るか
node tools/test/chip-same.js <前の版のフォルダ> [title] # BGM の音源を直したとき、前の版と 1 標本も違わないかと合成の時間。ブラウザ不要
node tools/test/same.js "A=stage=void&t=500&chaos"   # 戦闘の計算・描画を軽くしたとき、前の版と動き・画素・音の順番が同じか（前の版の用意は docs/test.md。省くと一式）
node tools/test/chip-check.js [title,boss]         # BGM の楽譜（小節の長さ・ループ・旋律と和音のぶつかり、曲の長さ）。ブラウザ不要
node tools/test/loud.js [秒数]                      # ラン中の音量（BGM・効果音・出口の LUFS と頂点。音量・効果音・出口を変えたとき。1 分ほど）
MP3=1 node tools/test/chip-render.js title <フォルダ>  # BGM を WAV・MP3 に書き出して試聴（前奏＋ループ 1 回。SPEC=1 でスペクトログラム、TEMPO=1.18）
```

- テストは変えた箇所に絞る。clear.js はステージ・ボスを変えたときだけ、wrap.js は文字や画面を変えたときだけ（SE の画面のみ）。
- 見た目を変えたら、375×667 と iPhone 13 相当の両方でスクリーンショットを撮って目視で確認する（390 幅で収まっていても、375 幅で 1 文字だけ折れることがある）。
- 新規セーブではログインボーナスが最初に出る（`#lok` を押してから操作する）。
- ゲームの状態（`game.state`）は play・modal（レベルアップなどの画面待ち）・paused・dying・over。ボットなしで自動のテストを書くときは、レベルアップの画面で止まるので、開いた画面のカードを押して進める（tools/test/settle.js の until）。クリアと死亡の画面は実時間のタイマー（2.8 秒・1.6 秒）で出るので、update を直接回すテストでも実時間で待つ。
- sim.js は描画なしで update を直接回す（1 ランが数秒）。`SIM_ENEMY='{"boss1":{"hp":15000}}'` で敵の値を上書きして比べられる。
