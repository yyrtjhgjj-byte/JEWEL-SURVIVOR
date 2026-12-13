# UI・デザイン・描画・宝石レンダリングの手引き

対象ファイル：`index.html`・`css/style.css`・`js/ui.js`・`js/menu.js`・`js/howto.js`・`js/util.js`（`setHTML`・`imgUrl`・`preloadImages`）・`js/render.js`・`js/*-art.js`・`js/gem-gl.js`・`js/gem-view.js`・`js/gem-spec.js`・`js/diag.js`（WebGL 記録）・`img/`
（常時守る文言・UI 4.0 の基本とデザインスキルの手順は `CLAUDE.md` §2、ぼかし `.screen.dim` と一時キャンバスは `CLAUDE.md` §5 を参照）

## 画面別の文言とレイアウト

- 知らせ（`ui.js` の `toast`）：右上で右壁から出る帯（`#toasts`。COMBO の下に積む）。
- 初回吹き出し（`ui.js` の `firstHint`・`HINTS`）：初めて開いたときだけ 1 行で出す（`save.seen.hints` に記録、タップで閉じる。説明文を常に出すのはユーザーが嫌うので、足すときもこの形）。
- HOW TO PLAY：最初は流れ（`HOWTO_LOOP`）と「まず読む」（`HOWTO_FIRST`）だけ。「くわしく」でつながり図（`howto.js` の `flowMapHTML`）と見出し別項目を出す。
- 決定ボタン（`.btn.primary`）：白地に黒字、左端に差し色太線・右下切り欠きも差し色、押すと少し沈む。決定バー（NEXT・DEPLOY・オークションの見送る／競りに参加）は `.dock`・`.cat-btns` の sticky で下端固定（下余白ぶん負の bottom と margin）。
- 上の帯（`topbar`）：左寄せ、太字・傾けなしの日本語見出しの上に差し色の等幅英語を小さく。日本語見出しとハブ見出しは … で切らずに縮小（`ui.js` の `fitTitles`）。
- ホーム：小ロゴ（初回だけ文字落下）、中央に大宝石（`mountLiveGem`）＋照準円（`--reticle` の SVG）＋差し色光＋足元輪、名前・英語名・言葉（差し色枠の札）、START と横幅いっぱいの遊び方。背景（`main.js` の `renderTitle`）は暗い地に小さな光の粒。揺れ向きは毎回ランダム（CSS `thBob` の `--dir`、`gem-gl.js` の `live.dir`。描く側の揺れは画像と同じ 0 開始。ずれると入れ替え時に跳ぶ）。
- 詳細の絵：伝説の宝石・百獣はホームと同じ照準円・光・足元輪、宝石詳細は足元輪。伝説の宝石の詳細は名石・白太字名＋差し色英語・仕様表（カラット等幅・折り返さない）・工程進捗と財布板・年代つき工程（`legends.js` の `LG_ACC`）。
- ハブ：日本語太字＋右に差し色等幅英語＋下線。1 列で先頭のみ大きく（差し色枠＋左線）、残りは暗い行。`menu.js` の `HUBS` に名前・使うもの→もらえるもの（`f`）・状態（`s`）を書く（要素を足したら `f` も書く）。
- ポーズ装備（`ui.js` の `loadRow`）：1 行ずつ（宝石名・技名・Lv・未進化ウェポンは相方チャーム。タップで効果説明）。
- ボス帯（`#bossbar`）：タイムの下（BOSS モード共通）。BOSS モードの周表示（`#rushlap`）は重なり回避で左上の KILL・COIN 下（`#hud.rush #rushlap`）。
- コレクション：カード数字の前に小さな「所持」「練」（説明文は足さない）。宝石詳細に未解放ウェポンの解放条件（`CHARACTERS` の `unlock`）を 1 行。画面文言は「キャラ」ではなく「ウェポン」。

## 一覧・シート・文字組み（css/style.css）

- 一覧とシートの基本：一覧は 1 行（`.lrows`・`.lrow`／実績は `.arow`、右ボタン `.lbtn` で値段・MAX ON／OFF）に絵・名前・状態だけ並べ、詳細と操作は行タップの下シート（`ui.js` の `openSheet`、✕ か外側で閉じる。シート上に鑑賞モードなどの重ね画面は出ないので、その種の操作は画面にする。`.bsheet`・`.sht-head`・`.sht-kv`・`.sht-acts` ほか `sht-`）へ。絞り込みチップ 1 列（`.lchips`・`.chip`）と見出し（`.lhead`）を上部に残す。文字サイズは `--t1`〜`--t4` の 4 段。
- 画面別の現行仕様：
  - ステージ選択：選んでいるカードだけ説明とギミックを開く（`st-fold`）。通常ステージの秘宝・HEAT・各モードは DEPLOY の上の 1 行（`.stg-bar`、ON のものを札で表示）から下シート（`openStageOptsSheet`）で変える。未クリアで秘宝もないときはバーを出さない。シートから開く秘宝選択は `.art-screen` の z-index でシートの上に出す。BOSS・TRAINING は従来の `#opts`。
  - 研磨：原石の行に説明文を置かない（説明は遊び方へ）。
  - コレクション・百獣：ボーナスはシート（`bonusSheet`）。
  - 図鑑の秘宝・ステージ：1 行（`.zrow`・`.zstage`）でタップするとシート。
  - オークション・採掘・交換所・設定・ジュエル選択・スロット・伝説の宝石：1 行＋下シートの構成。
- 味気が減ったと言われて戻したもの（必ず維持）：
  - リザルトの数値：1 列の表のまま。
  - 図鑑のウェポン・チャーム：大きな台座・伝承・進化先のカード（`.zitem.gemcard`）のまま。
  - 実績の行：取ったメダルの色で枠（`--bc`）を塗る（`.arow.done.t-<種類>`）。
  - 工房の行：現在値 → 次レベル値（`shopEffectNext`「+3.5% → +7%」）。
- 行の収め方：行の名前・説明は 1 行で、`ui.js` の `fitLine` で下限まで縮小し、それでも入らなければ …（折り返しの細工をしない。工房・上位工房・実績・経営デッキに適用）。狭い枠の名前は `.fit`＋`fitText`（「・」と空白のみ折り返し・縮小。インラインだと幅が測れないので `inline-block`、配置前の幅 0 は縮めない。BOSS・トレーニング選択の名前は `data-lines="1"`）。
- ラン中のバナー（`ui.js` の `banner`）：動きは出てくる（`bannerIn`）と消える（`.out` を付けて `bannerOut`）だけで、読んでいる間は何も動かさない。バナーの文字に `background-clip: text`・`filter`・常に動く animation を掛けない（iPhone で文字がにじむ）。
- 背景と無効状態：カード・ボタン・タブ背景は `var(--panel)`。押せない状態は `filter: brightness()`（`opacity` は背景が透けて文字に重なる）。
- 折り返し：名前・見出し・短説明だけ `text-wrap: balance`。名前は `word-break: keep-all`＋`ui.js` の `addWbr`（「・」後に `<wbr>`）。`small` は `text-wrap-style: balance`（`text-wrap: balance` は親の `white-space: nowrap` を上書きするため）。数＋単位などは `.nw`。図鑑説明（`.ztext`）は `keep-all`＋`ui.js` の `phrase`（ひらがな列後に `<wbr>` で文節折り返し）。
- スクロールと中央寄せ：高さ上限つきパネル（`.gem-detail` / `.exch` / `.at-sum`）の子は `flex-shrink: 0`、末尾ボタンは `.pfoot` で下端固定（リザルト `.res-btns` も下端固定）。`.rays` を含むスクロール画面は `.rays-clip` で包む（スクロール域拡張防止）。はみ出しうる中央寄せは上下 margin `auto`（`justify-content: center` は上側に届かない）。ハブとホームは `isolation: isolate`（大見出しが重ね画面の上に出ないように）。
- 品質・レア度色：SS/UR 虹 ／ S/SSR 金 ／ A/SR 紫 ／ B/R 青 ／ C/N 緑（レベルアップのみ N 白）。並びは `howto.js` の `RARITY_ORDER`（色を変えたらここも直す）。レベルアップは所持武器の新規進化用チャームを UR、リミットブレイクを R 固定。
- ヘルプ（`?`）：`ui.js` の `openHelp`（`'topic'`・`'topic#part'`・`'@group'`）。配置は `topbar` 第 4 引数・`menu.js` の `HUB_HELP`・ラン中の `helpBtn(…, 'corner')`・経営計器右。新しい画面を足したら `?` と項目も足す。

## ナビ・遷移・再描画

- 下メニュー（`menu.js`）：ホーム・強化・宝石・経営・記録・その他。ホームは START と HOW TO PLAY のみ、他は `HUBS` から開く（経営のみハブなしで直接地図）。新要素はハブにカード追加。`data-nav` 付き画面で `show()` がメニューを出し（`.has-nav` で下部確保）、無し画面（ジュエル選択・ステージ選択・研磨本番・競り・リザルト・ラン中）では隠す。重ね画面（`.screen.dim` など）はメニュー上に重なる。
- 印（`menu.js` の `HUB_BADGES`）：数＝未研磨原石・召喚／強化できる百獣、NEW＝未閲覧（`seen`）のオークション回（今の品に参加できるコインがあるときだけ）、点＝買える強化・FEVER。下メニューは宝石のみ原石数、他は印があれば点（経営は `bizBadge`）。
- 状態の記憶：ホーム宝石は全種袋引き（`save.homeBag`・`ui.js` の `homeGem`、下メニューのホームアイコン共通）。図鑑の前回タブ・敵章は `save.tabs`。リザルトの STAGE は `main.js` の `toStageSelect`（遊んだ章か BOSS タブ）。
- 戻りスクロール復元：`‹` で戻ったとき離れた位置へ戻す（`ui.js` の `show` が `scrollMem`・`data-trail`・`screenKey` で管理。間にミニゲーム等を挟んでも復元）。`tools/test/scrollback.js` で確認。
- 同画面の再描画：スクロール位置を保つ（`show` で作り直さず中身更新、宝石画面は `atelier-ui.js` の `reopen`）。更新は `util.js` の `setHTML`（`patch`）を使う（`innerHTML` は `img` 再生成で iPhone がチラつく。並びがずれると後ろが全再生成になるので、無いときも空要素を同位置に置く）。同画面の出し直しは入場アニメなし（`.screen.redraw`）。再生成は `tools/test/flicker.js` で検出。
- 共通アイコン・風景：コイン報酬は `coinIcon`。ユーザーランクは `.rk-mat`＋`.rk-acrylic` / `.rk-glass` / `.rk-crystal`（チップ・詳細・称号で共通）。ステージカード背景は `scene-art.js`（`has-scene`・`--scene`、`ui.js` の `paintScenes` で段階描画）。カード選択時は作り直さず `markSel` で枠だけ付替（作り直すと風景がちらつく）。

## 宝石レンダリング・鑑賞・図鑑・実績

- 光線追跡（`gem-gl.js`）：透明石は波長別 `NW` 本（コーシー式・点ごとに波長ずらし、`NW` 増は重い）＋近接視点 `PERSP`（表面反射のみ遠方視点）。強分散は `GEM_LOOK` の `spark`→`ENV_SPARK`、個別照明は `env`（`ENVS`：ダイヤはテーブル白丸防止、アレキは正面小光で青緑）。`fill` は上げすぎると表面反射が白濁。**表面反射だけ見る向き周辺 `flag`（`ENV_FACET` で 50°）に黒い板を掛ける**（傾いた広いテーブルが照明箱を映して白抜けするのを防ぐ。中を通る光には掛けない）。不透明石はカボション（`cut` が `sphere` なら全球）・カット面・丸磨き、遊色／ひらめきは `layerFlash`。
- 宝石画像とライブ描画：アイコン（`gemIcon`）は `img/gems/<id>.webp`（`main.js` が `util.js` の `preloadImages` で読み込み、`imgUrl` で blob URL 化。SW 経由の待ち・ちらつきを防ぐため新しい画像も必ず `imgUrl` を通す）。ホーム・ジュエル選択・所持宝石カード・オークション宝石は `mountLiveGem`（キャンバスと WebGL はアプリで 1 つ使い回し、画面外で停止、非対応時は画像維持）。ラン中の小宝石は `gem-art.js` の `gemSprite`。見た目を変えたら `tools/test/gem-bake.js` で書き出し直して画像もコミットする。
- 鑑賞モード（`gem-view.js`）：所持宝石の虫眼鏡で開く。ドラッグ回転（惰性）・2 本指／ホイール拡大・スライダー（明るさ・ファイア・きらめき）・ゆらす・リセット。スライダーは保存しない（ユーザーの希望）。`mountLiveGem` に `ctl` を渡して WebGL を借用（`ctl.frame`、静止時は描かず止まった直後に 1 度だけ細かく描く。1 回の点数が `STILL_MAX` 以下のときだけ）。`draw` の最後の引数 `o` を省いたときの見た目は変えない。閉じたら下カードに `mountLiveGem` し直す。
- ジュエル選択の額装（`case-art.js`）：奥ベルベット `showcaseBack`（彩度を落として乗せる）、共通前面枠 `showcaseFront`、間に `gemIcon`、`CASE_GEM` と `.sc-gem` で影位置を合わせる。
- 図鑑のくわしいページ（`gem-spec.js` の `openSpec`）：既見の武器・チャームカード（`.zitem.tap`）から開く（伝承 `lore`・素の数値表・進化・LB 候補・属性・練度。進化中身は未見なら ???）。`WEAPON_SPEC` は手書きなので武器の挙動・数値を変えたらここも直す。図鑑の敵は `.mon`（未遭遇シルエット、ボス金額縁）、武器・チャームは属性色縁取り（`.gemcard`）。
- 実績とメダル：種類見出しは `data.js` の `ACH_GROUPS`（標準順のみ）。メダルは `ACHIEVEMENTS` の `m`（0 ブロンズ・1 カッパー・2 シルバー・3 ゴールド。画面の名前はカタカナ。ユーザーの希望。難しさ基準でゴールドは最難関のみ。`.medal`）。絵は `medal-art.js` が起動時に 1 回計算して `--medal-<種類>` へ渡す（`html.medal-art` 付与前は CSS 仮絵）。絞り込み・並び替えは `save.tabs.ach`。

## ゲーム画面の描画・重さ対策

**ゲーム画面の描画**
- 描画順（`game.js` の `render`）：地面・範囲攻撃 → アイテム（宝箱以外）→ 弾・炎・パーティクル → 敵 → 自機 → レーザー → 宝箱 → 敵弾 → ダメージ数字（宝箱は自機の攻撃に埋もれないように。ユーザーの希望）。
- 敵のスプライトと敵弾は黒の外縁＋白の縁で縁取る。攻撃エフェクトは自機と敵が見える濃さに抑えつつ薄すぎないように。
- 敵の絵の `bodyGrad` は原点中心の光り方なので、頭など原点から離れた部位には `gradAt` を使う（`bodyGrad` だと暗い縁の色になる）。

**重さ対策**（iPhone SE2 で落ちることがある。iOS メモリ上限疑い。実機で落ちたら設定「動作の記録」をコピーしてもらい、解決後は「リセット」2 回押しで起動回数ごと消去）
- WebGL（`gem-gl.js`）：ロスト時は画像に戻して再作成（3・6・12 秒と間隔を空ける。書き出し用も再作成）。`GIVE_UP` 回連続失敗または起動中 `LOSS_MAX` 回ロスト（裏滞在・復帰直後は数えない）で次回起動まで画像のまま（`give-up`。壊れた GPU に作り続けないため）。記録は `gl` に `nav`・`vis`・`W×H`・`ss`・`scale`・`dt` を添える。**動いている宝石は 1 画素 1 点のまま（4 点に上げない）。** ホームの宝石に CSS `filter` を掛けない（毎フレームぼかし合成になるため。影は `.th-gem::after` の楕円）。GPU を重く使い続けたあとアプリを開き直しても `lost-at-start` のままになることがあり、**端末の再起動で戻る**（3D にならない・虫眼鏡が出ないと言われたらまず再起動）。光線追跡の宝石を一度にたくさん描く仕組みは足さない。
- 軽量化（設定「オフ／低負荷／超低負荷」：`settings.lite`、超低負荷は `lite`＋`ultra`）：
  - 超低負荷（`game.js` の `ultraMode`→`fx.ultra`、`html.ultra`）：低負荷に加えパーティクル 60 上限・出す数 1/5・撃破光なし・数字なし（知らせ 6 まで）・輪／稲妻削減・揺れなし・弱フラッシュ・アイテム後ろ光なし・経験値バー虹停止（長時間の CHAOS 用。ユーザーの希望）。
  - 低負荷（`game.js` の `liteMode`：解像度 0.5 倍・`fx.lite`、`main.js` の `loop` 約 30fps、背景倍率はキャンバスと揃える、メニュー宝石は `mountLiveGem` せず画像（鑑賞は描く）、`html.lite` でぼかしと背景光停止。記録ランに `lite`／`'ultra'`）。
- 描画コスト：`autoRes` で画質を段階低下。パーティクル・リング・稲妻・ダメージ数字は `fx.js` に上限（自機被弾・回復は `fx.text` の `pri` で上限超過時も必ず出す）。モーダル中は盤面を 1 回だけ描いて使い回す。毎フレーム描くものに `shadowBlur` を使わない（事前描画を使い回す）。ゲームキャンバスは不透明（`main.js` の `getContext` で `alpha: false`。`clearRect` で抜くと黒になる）。ラン中ずっと動く CSS アニメは `transform`（経験値バー虹は `#xpfill::before` をずらす。`background-position` は毎フレーム描き直しになる）。
