# ラン外の要素・経営・セーブ・宝石追加の手引き

対象ファイル：`js/biz*.js`・`js/atelier*.js`・`js/auction.js`・`js/beasts.js`・`js/artifacts.js`・`js/rank.js`・`js/jukebox.js`・`js/rebirth.js`・`js/slot*.js`・`js/legends*.js`・`js/gem-facts.js`・`js/save.js`・`js/data.js`（工房・採掘・実績・宝石追加）・`js/main.js`（`migrateSave`）

## 工房・採掘・研磨・百獣・オークション

- 工房・上位工房（`data.js` の `SHOP` / `UPPER_SHOP`）：上位工房は最大 Lv で ON／OFF 可（工房は ON／OFF なし、`save.upgradesOff` は使わない）。全額返金は実払額（`save.shopPaid`）を返す。値下げしたら、前の値段で払ったセーブに差額を返す（`data.js` の `refundCut`。払った記録で見分け、起動時と、前世の側は合流のときに通す）。上位工房が開いたら `save.upperShop` を立てる（`ui.js` の `checkUpperShop`。実績が見る）。強化 Lv は `save.upgrades2`、ラン外強化（採掘の極意・裏オークション）は `ui.js` の `upperLv(id)`（OFF なら 0）。
- 賢者の石の精製：上位工房のいちばん下の行（`ui.js` の `stoneRow`・`stoneSheet`。`UPPER_SHOP` には入れない＝全額返金・ON／OFF・最大の数・実績の対象外）。第4章をクリアするまで（`stages.js` の `philosOpen`）画面のどこにも出さないので、`GATES` にも入れない。現れたら解放の演出で見せ、行を押すまで NEW（`save.seen.philos`）。精製すると `save.unlocked.philos` と、払った額 `save.philosPaid`（両方の人生で精製していたら、合流で今の人生の分を戻す）。
- 画面・モードの解放（`stages.js` の `GATES`：id → クリアするステージの番号。百獣は `{ t, ok }` で、どれか 1 体を召喚できる宝石を持ったら開き、条件の文は「研磨を沢山行う」。ユーザーの指定）：採掘・交換所・オークション・経営・上位工房・百獣・スロット・伝説の宝石、BOSS モード・トレーニング、HURRY・HYPER・ENDLESS（3 つ一緒に。ユーザーの指定）、上位工房の採掘の極意・裏オークション。判定はすべて `gateOpen(save, id)`、鍵の文は `gateText(id)`、名前は `GATE_NAME`。ハブのカードと上位工房の行は id が同じなら自動で鍵が付き、遊び方の一覧（`gateRows`）とリザルトの「解放」（`settleRun` の `opened`）も表から出る。ランの外（研磨・落札）で開いたものは `main.js` の `toastOpened` が知らせる（百獣は演出の列に入れる）。採掘と交換所は一緒に開く（ユーザーの希望）。ほかは 1 つのステージに固めず散らす（ユーザーの希望）。
- 解放の演出（`unlock.js`。見た目は `docs/ui.md`）：見せるものは `stages.js` の `UNLOCK_SHOW`（要る・要らないはユーザーが 1 つずつ決めた：HEAT（最初の 1 回）・採掘と交換所（2 つ一緒に）・オークション・経営・上位工房・スロット・HURRY と HYPER と ENDLESS（3 つ一緒に）・伝説の宝石・百獣・CHAOS・賢者の石の精製）。それ以外は知らせだけ。ランの前後の差（`settleRun`）を `save.unlockQ` に積み、リザルトのボタンを押したとき（`ui.js` の `leave`）に見せてから行き先へ。残っていれば、次に開いたハブ（`showHub`）かホーム（`pendingUnlocks`）で見せる。見せるものを足すときは `UNLOCK_SHOW` と `unlock.js` の `PLACES`（`GATES` に無いものは `SHOW_OK` にも。隣り合うものを一緒に見せるなら同じ `with`）に足す。
- 一度開いたものは `save.opened` に書き（`noteOpened`）、`GATES` の番号を変えても閉じない。`save.opened` の無い古いセーブ・前世は `openedBefore` で当時の条件から作る。転生後は最初から順に開き、開いたままなのは経営だけ（会社があるとき。ユーザーの指定）。
- 採掘（id は `gacha`）・交換所（`data.js`）：ジェムダスト（採掘の副産物・スロット）の使いみちは交換所の原石だけ（ユーザーの指定）。交換所の選べる原石（`EXCHANGE.pick`、天井扱いで高め）は `save.pickRough`（「宝石|等級」別、`atelier.js` の `pickRoughs`）に入り、「選んだ原石」から手動研磨（`startPolish`・`applyPolish` の `pick`、`nextGem` は動かさず自動研磨に使わない）。100 連〜100 万連（`GACHA_BULK`。上位工房「採掘の極意」の Lv ごと）は、確定の秘石（`ur` 個）を別枠で渡し、残りの回をふつうに引く（`data.js` の `gachaBulk`。レア度ごとの回数だけを `util.js` の `drawCounts` でまとめて引く。自動研磨も同じく `atelier.js` の `polishMany` で宝石ごとにまとめる。1 回・1 個ずつ記録を作ると、100 万回分で固まり、iPhone ではメモリも足りなくなる。出た分も込みで足りない分だけ足すと、ほぼ毎回が確定の数ちょうどになる）。レア度別に山積み表示（`ui.js` の `gachaStacks`）。レベルごとに中身が違う強化は、説明を `tl` に 1 レベルずつ書く。
- キャラ・秘宝：初期キャラはルビー・サファイア・ガーネット、他は実績（`ACHIEVEMENTS` の `unlock`、アメジストは鉱山 2 つ `biz2mine`）かステージクリアか、その宝石を手に入れたとき（研磨・落札。`atelier.js` の `openByGem`、条件の文は `data.js` の `charUnlockText`）に解放。解放してからジュエル選択で一度押すまで、マスの左上に NEW（`save.seen.chars`）。秘宝（`artifacts.js`）は実績解放、ステージ選択で持ち込み＋中ボスの秘宝宝箱。
- 研磨工房（`atelier.js`）：原石研磨でコレクション追加＋練度ボーナス。次に出る宝石は `save.nextGem` に先決め（途中で落ちても変わらない）。コインは完了時払い。所持数 `have`（百獣消費）と研磨数 `n`（練度用・減らさない）は別。GEM DATA（`gem-facts.js`）は実在の宝石学情報のみ。練習（`atelier-ui.js` の `startPolish(tier, true)`）は原石もコインも使わない・未体験時は金色枠（`save.seen.polishTut`）。本番は開始前なら「やめる」で戻れる。
- 百獣（`beasts.js`）：同宝石 10 個で召喚。強化も 10 個からで、50 レベルごとに 2 倍（`beastCost`。強くなるほど宝石も増えるので、足し算の値上げでは止まらない。ユーザーの指定）。使った数は `save.beastPaid` に残し（転生の合流で戻す）、値段を変えるときは `recountBeasts` で使った数からレベルを数え直す。サンゴ（コイン）はほかの百獣の伸びまで押し上げるので、伸びは半分（ユーザーの指定）。はじめの 7 体は研磨が進むと開く（STAGE 12 から先の強さは、この 7 体を育てている前提の値）。あとから足した 4 体（`late`）は全ステージのクリアで現れ、それまでは名前も数も実績も出さない（`GATES.beasts2` の `hide`。並べるものは `stages.js` の `beastIds`、実績は `ui.js` の `achList`。ユーザーの指定）。百獣を足すときは `late` を付ける（付けないと 1 周目がぬるくなる）。動物名・実績名（『ルビー』など二重鉤括弧ごと）はユーザーの指定。絵は動物の輪郭に切り出した石（ユーザーが試作で選んだ形。目は入れない・台座もない）：輪郭 `tools/beast-shapes.js`（宝石の id ごと）を `tools/beast-art.js` が石にして `img/beasts` へ書き出す（`node tools/test/gem-bake.js all beasts`。1 分半ほど）。石の描き方は宝石のアイコンと同じ（`gem-gl.js` の `fsStone`）で、透明な石は輪郭に沿ってカットし（裏の面を大きめに割る）、不透明な石はふっくら磨く。輪郭だけで見分けるので、同じ種類（猫 4・犬 2・クマ 2）は姿勢と体つきを変える。動物を足すときは輪郭も足し、`sw.js` の一覧にも入れる。守りの `ward`（ホッキョクギツネ）は上限なしで伸び、受けるダメージを 1+値 で割る。火力の百獣と釣り合いを取るためなので、上限（`guard` の 60% など）のある能力を守りに使わない。際限なく伸びるので、育つほど復活・無敵の代わりになる能力（道中が無償の残機になる）は付けない。エゾヒグマの `hitCap`（`beasts.js`）は、1 発で受けるダメージを最大 HP の割合で頭打ちにする（軽減を全部かけたあと。`game.js` の `hurtPlayer`）。Lv1 で 80%、育つほど 40% に近づく（伸びは小さめ。ユーザーの指定）。即死だけを防ぎ、当たり続ければ倒れるので残機にはならない。無敵時間を無視する床（`ignoreIT`）は続けて当たるので、上限も 1/4。メイクーンの `breakUp`（ブレイク蓄積）は、ダウンのあとの間（`BREAK_LOCK`）で自然に頭打ちになる。パピヨンは速すぎると操作できないので伸びが小さく、`set` で使う値を下げられる（`save.beastSet`。効き目は `beastUse`。ユーザーの指定）。Lv が `BEAST_BULK` を超えると、強化は持っている分をまとめて行う（`beastSteps`。ユーザーの指定）。
- オークション（`auction.js`・`atelier-ui.js`）：ラン完了ごとに新開催（`refreshLot`）、宝石 2＋原石詰め合わせ 1 の計 3 点を順に競る。ライバル 3 人は開催ごとの予算（`rivals[id].left`、落札で減少）と品ごとの欲しがり具合（`lot.want`）を持ち、両方表示。不参加・降板品は `settleWithoutYou` で処理、入札後にアプリが落ちた品（`lot.joined`）は次回 `currentSession` で降板扱い。セーブ形式は `{ v: 2, lots, cur, rivals }`（`v` 違いで再生成）。裏オークション（`save.auction2`・`AUCTION_KINDS.black`・`BLACK_RIVALS`）は別枠開催。詰め合わせは原石 3 つを三角積み（`bundleStones`）。競り会場・落札画面は `isolation: isolate`（内部 z-index が後重ね画面に出ないように）。

## ジュークボックス・転生・スロット・伝説の宝石・ランク／実績

- ジュークボックス（`jukebox.js`）：ステージ曲はステージ解放で、ボス曲等は一度再生で解禁（`audio.playBgm` が `save.seen.bgm` に記録）。未解放曲はステージ名を出さない。BGM 追加時は `trackList()`（章別ボス曲は `BOSS_BGM`、章の最後のボスだけの曲は `LAST_BGM` で章のボス曲の後ろ）にも足す。上部切替（`save.tabs.jbOld`）で旧曲（`bgm-old.js`・`audio.playOldBgm`）と再生中曲を切り替え、旧曲なし（`NEW_ONLY`）は旧曲時無効。第5章は道中の共通曲と竜ごとの曲だけを並べる（お通しの竜は第4章の曲なので出さない）。右下 FEVER（`.jb-fever-dock`）で `FEVER_TEMPO` 倍速（旧曲含む）、他画面移動時に `menu.js` の `syncNav` が通常速度へ戻す。
- 転生（`rebirth.js`・ユーザーの構想・その他の REBIRTH）：現セーブを前世（`save.js` の `PAST_KEY`）へ退避しやり直す。いつでも合流可能（`mergePast`、合流で現人生終了）。前世は 1 つで、転生中の再転生は現人生を合流してから退避。合流（`mergeLives`）：コイン・原石・ダスト・宝石の所持数と研磨数・統計・撃破数・ランク経験値は加算、現人生消費分（`shopPaid`・百獣 `BEAST_COST`）も戻して加算、記録は良い方（ステージの `fast` はクリアの最速なので短い方）、解放・実績・図鑑は論理和、その他（工房 Lv・百獣など）は前世維持。経営・ログイン・設定は人生をまたいで継続（転生でも消さない。ログインは同じ日に 2 度受け取れないように。スロットは JACKPOT の積立だけ続け（`slotState` が前世から取る。ユーザーの指定）、ほかは初期化。合流は `slotMap`：積立は今の額、ほかは多い方。経営配当上限の平均コインは前世ランも数える）。現人生で再取得した実績報酬等も足す（ユーザーの希望）。セーブ項目追加時は `mergeLives` も更新。書き込み途中で落ちても二重に足さないよう `save.life.id` と前世の `folded`・`next`・`merging` を見て起動時 `checkPast` が再開。バックアップは前世を含み、前世なしファイル読込・`resetSave` は前世も消す。
- ジュエル・スロット（`slot.js`・`slot-core.js`・宝石ハブ・解放は `GATES`）：コインの使いみち（ユーザーの希望）。2 回以上連続回転（10 回・フィーバー）終了後に下帯で収支・ダスト・原石を集計（`summary`）。賭け金 `SLOT_BETS`（ボタンは 10K・100K・1M の K・M 表記。ユーザーの希望）、3×3 横 3・斜め 2 ライン、同柄 3 つで `SLOT_SYMS` の `pay`（コイン・ダスト・秘石）。★ 3 つで `SLOT_FEVER`、JP 1 列で `SLOT_JP`。不正モード（`SLOT_RIG`・`save.slot.rig` に賭け金。ユーザーの希望。JP の実績を埋めるため）：料金（JP の値打ちの 2 倍、`rigFee`）を先に払うと、JP が出るまで JP の確率が約 1/4,900 → 1/12。収支がプラスにならないことが条件（`RIG=1 node tools/test/slot-sim.js`）。期間中は賭け金を固定し、フィーバーの残りがある間は始められない（安い料金で高い賭け金の JP を取れてしまう）。還元率はコイン単体 9 割強・全体 10 割強（`tools/test/slot-sim.js`、変更時は再計測）。BIG WIN 等の数え上げはコイン（コインなし当たりは秘石・ダスト数、コイン換算額は出さない）。回転時点でセーブ確定後に演出：はずれ暗転→列ごとの色線（`LINE_COL`）→下帯合算、10 倍／30 倍は全画面演出。JP は専用演出（`slot.js` の `jackpot`：サイレンの光・電球の縁・文字が 1 つずつ落ちる・花火とコインと宝石の雨・額の数え上げ・ファンファーレ、音は `audio.js` の `slotJackpot`・`jpRoll`・`jpFanfare`・`jpPop`）で、押すまで閉じず 10 連も停止（数え上げの途中で押すと額まで飛ばし、額が決まってから少しの間は押しても閉じない）。他 SE は `audio.js` の `slotSpin`・`slotStop`・`slotReach`・`slotLine`・`slotWin`・`slotLose`・`slotBig`・`slotJackpot`。JP／★ 絵は `drawSymArt` で 1 度描画。筐体 `.sl-cab`（天板 `.sl-marquee` に JACKPOT・レバー `#sllever`/`.pull`・受け皿 `.sl-tray`）、払い戻し表は下固定ボタンより下、リールのマス（CSS の `--cs`）は画面高でも縮小（低い画面で受け皿が隠れないように）。曲は `casino`（スウィングのジャズ・ミュートのトランペット `mute`、フィーバー中は同倍速）。状態は `save.slot`（`free`・`freeBet`、転生をまたぐ。フィーバー残り開始時は残りを回し切って停止）。
- 伝説の宝石（`legends.js`・`legends-data.js`・宝石ハブ・解放は `GATES`・ユーザーの構想）：実在名石を来歴どおりの工程で制作。価格は 1 コイン＝1 ドルで当時額を 2024 年ドル換算（ドルはミネアポリス連銀 CPI、ポンドは MeasuringWorth 実質価格、係数 `TODO-legends.md`、説明文中の額は当時のまま、出典は英語版 Wikipedia、推定は `est`、返還要求等の来歴も知識として記載）。ct・カット・色・宝石種（`stone`）は本物どおり。`game` 工程（`LEGEND_GAMES`）は `atelier-ui.js` の `polishMini`（`R` で面数・速さ・帯幅）で精度 `LEGEND_PASS` 以上通過（失敗は再払いやり直し、開始前やめるは返金、100 万コイン以上は 2 回押し）。完成 1 つで与ダメ +1%（`game.js` の `computeStats` で `dmgUp`）。画面表示の与ダメ（伝説・百獣種ボーナス）は実値の 5 倍表記（`DMG_SHOW`・`dmgShowPct`。ユーザーの希望。遊び方も 5 倍表記）。カットは `gem-gl.js` の `GEM_LOOK`（`lg_〜`、`CUTS` の `lgKoh` 等、スターは kind 14・15、ムガルは `mode: 'slab'`）。画像は `img/gems/lg_〜.webp`（`gem-bake.js` 書出し、`preloadImages` と `sw.js` 登録）、詳細・お披露目は `mountLiveGem`。支払いはコイン／会社資金の 2 ボタン（両財布表示）、状態は `save.legends`（`{ id: { step, paid, done, paidBiz, usd } }`）。転生合流は進んだ方を残し、もう片方の支払いをコイン・会社資金それぞれへ返還。
- ランク・ログイン・実績：ユーザーランク（`rank.js`。桁が増えると詳細の数字は小さくなる（`.rkp-num.d3`〜`d6`）。リザルトの上がり方は `RANK_STEPS` 回にまとめる（高い HEAT では 1 回のランで何百も上がる）。見た目の変わり目 `RANK_CLASSES` と、実績 `rank5`・`rank20`・`rank50`。戦利品は `docs/ui.md`）、ログインボーナス（`ui.js` の `LOGIN_REWARDS`、`save.login.days` 累計で 7 日周期）、実績（`data.js`、ラン中判定と `meta` 判定＝起動・精算・工房／採掘／経営操作後）。`ACHIEVEMENTS` の並びが画面順なので同系統の見出し内へ追加（新系統は `ACH_GROUPS` にも追加。id は変えない。`endless20`/`endless40` の中身は 10 分／20 分）。コイン（`coins`）はゴールドだけに付ける（ユーザーの指定。ふつうに遊んで取れる実績に付けると、工房が STAGE 1 の 1 回で半分進む。拾うコインと初クリア報酬だけで `stage-growth.mjs` の育ちに近くなる）。もらえる物の文は `ui.js` の `achGain`、無いときの通知は条件の文。

## 経営（コード上は biz）

- 基本（ユーザーの構想、見た目と手ざわりは試作で決定）：鉱山を育てる放置型の宝石会社。入るのはコインのみで、ステータス強化・研磨の原石／宝石には一切つながない。ランとの接点はラン完了後の後押し（`runBoost`）だけ。
- 資金・配当・増資：会社資金は独自の $。$→コイン「配当」（1 日上限 `divCap`＝ランク係数×1 ラン平均コイン×宝物庫上乗せ、単価 `divRate` は現稼ぎの `divH` 時間分で上限到達するため $ 桁増大でも上限超えしない）とコイン→$「増資」（`invest`、配当の 3 倍割高で往復増殖防止。額は `biz-ui.js` の `investSheet` で、つまみ（桁で均等。右端は全額）か割合のボタンで選ぶ。決まった額のボタンを連打させない。ユーザーの指定）。
- 鉱山・直営店・工場（計算は `biz.js` の `B2`）：`biz-data.js` の `MINES` 29 か所を価格順 1 列（`MINE_IDS`）。1 つ前解放＋企業ランク条件（`MINES[id].r`）で解放、節目（`B2.ms`）で倍率上昇（価格 `cost0(i) × g^lv`、Lv1 回収 `p0 × payG^i` 秒）。直営店（`SHOPS` 8 店・`shopR`）は 1 店ごとに全体 ×`shopMul`。提携工場は解放時に選択（`partners`・`openMine`、名ルート ×`routeMul`・得意石 ×`specMul`、変更手数料は `refacMin` 分 `setPartner`）。名ルート（`ROUTES`）は選択時に発見（`st.routes`・`st.news`）、未発見は手がかり（`hint`）。
- 実在準拠（ユーザーの希望）：地名・産地・工場の得意石・名ルートは実在に合わせる（「そこでは採れない」組み合わせは入れない。追加・変更前に調べる）。施設は地名で呼び、企業名・ブランド名・会社名は出さない。
- 企業ランク・再上場・自動：企業ランク（`RANKS`：名前・配当係数・放置上限 `off`、必要累計 `B2.rankNeed`）は降格・罰なし。再上場（`ipo`）：今回稼ぎ `run` から ★＝`floor(starA × log10(run / starS)²)` で `starBest` 超過分を獲得、★1 で全体 +`starK`。鉱山・直営店リセット、初期資金 `startCash(★)`。`B2.auto` で自動解放（★1 Lv 上げ・★10 直営店・★30 新鉱山（`st.pref` の前回工場）・★80 放置上限 +`offPlus` 時間）、ON／OFF は `st.auto`。
- タップ・後押し・名石・来客：地図タップは現稼ぎの `tapFrac`（最低 `tapMin`、10 分以降は放置の 5% 以下）。ラン後押しは `main.js` の `settleRun` → `runBoost` で `runMin` 分間 ×`runMul`（閉じていても有効、重ね延長なし）。名石（`newFind`・`FIND`、初回は出やすく鉱山 4 つ×1 時間で必ず出る）は `atelier-ui.js` の `polishMini`（秘石速度）で磨き（`polishFind`）、宝物庫（配当上限 +1%、50 個まで）かオークション（`findH[品質]` 時間分×1.5〜2.5、`stat.auction`）。来客（`VIP`・`VIP_KINDS`）は言い値（`VIP.asks`）×`vipMin` 分で交渉、予算内即決・`VIP_OVER` 倍までは予算額を言い返し（`vip.counter` 保存）・超過で帰る（無回答の罰なし）。
- 伝説の宝石支払い・旧移行：会社資金でも支払可（`legendAvail`・`payLegend`・`refundLegend`、`divRate` 換算・日上限なし、開始資金の残り `seed` は使えない（再上場の直後は稼ぎがほぼ 0 で換算が崩れるため）、返金は現率で損得防止）。旧会社（`v < 100`）は `migrateSave` → `fromOld` で引き継ぎ、経営実績は新会社のみで判定（`data.js` の `bizOf`・`bizStat`）。
- 画面（`biz-ui.js`）：上から計器・世界地図・タブ（鉱山／市場・航路／財務・名石／上場）・デッキ（カードハブにはしない）。
  - 地図キャンバス（画面再訪時も使い回し）：大陸・航路・印は `cacheCv` にキャッシュし構成変化時のみ再描画、毎フレームは光の粒のみ（1 段目鉱山→工場は宝石色、2 段目工場→直営店／東京は白ひし形＋宝石色の尾、後押し中は金の輪を追加。低負荷 30fps 粒減、超低負荷 15fps 粒なし）。名石・来客の印（`.bx-pin`）はアジア鉱山を隠さないよう地図左上にまとめ、メニューの赤い印の元になっている間（未決定の名石・まだ開いていない来客）は脈打つ（`.bx-pw.call`。赤い印のわけに気づけるように。ユーザーの希望）。
  - 鉱山タブは解放済み＋次候補 1〜2 か所のみ（`gemIcon`・工場と倍率・稼ぎ割合＋首位 TOP・次節目線・買い方 `×1 ／ NEXT ／ MAX` `save.tabs.bizBuy`）。デッキ購入は指を離したときに実行し 10px 以上移動で取消（誤タップ防止）、1 秒ごとに `setHTML` 更新。
  - シート（`openSheet`）：提携工場（高ランク工場・名ルート解放ランクも表示）・名石・来客・名ルート・再上場結果・オフラインまとめ。初回のみ 4 段ガイド（`introSheet`・`BIZ_FLOW`・`save.seen.hints.biz`）、地図下に 5 段階目標帯（`guideStep`、✕ か完了で `st.guided` 消去）。
- オフラインまとめ・早送り・曲・印・バランス：閲覧中は控え（`st.away`・`awayMark`）を取り、15 分以上空けたら差（`awaySince`）をシート表示（放置上限超過分は `lost` に加算）。URL `bizwarp` でテスト早送り（`bizwarp=60` で 60 倍、`localStorage` の `jewel-survivor-bizwarp` に保存）。曲は経営 `business`・スロット `casino`（`menu.js` の `syncNav`）。印（`biz.js` の `bizAlerts`）は配当 2 割以上・未決定名石・未閲覧来客・大量 ★ 再上場（タブ赤点・地図印と連動、意味は遊び方 `biz#alert`）。バランス検証は `tools/test/biz-sim.js`（目安：最上位ランク・全 29 鉱山が 25 日前後、初再上場 1〜2 日目）。

## 実装上の注意（経営・セーブ移行・宝石追加）

**経営**（`biz.js`・`biz-ui.js`）
- `biz.js` は DOM も `save.js` も読まない（Node の `biz-sim.js` から実行）。状態は `save.biz`（初回 `newBiz2`）。
- 時間進行は `catchUp(now)`（経営画面・メニュー印・ラン精算で呼び、ラン中は呼ばない）。刻みは 60 秒〜長期不在時は約 240 回以内に粗く（iPhone の待ち防止）、放置上限超えは捨てる。乱数は状態の種 `rng` を使い `Math.random` を使わない（開き直しで結果が変わらないように）。
- 状態構造を変えたら `BIZ2_VER` を上げて `migrateBiz2` に足す（`catchUp` 先頭で通る）。
- 画面離脱後に届くタイマー・アニメは `isConnected` を確認、地図サイズ 0 のときは描かない。

**セーブ移行・バックアップ**
- 旧セーブ移行は `migrateSave` に足す（起動時・バックアップ読込時に通過）。1 回限り移行は `save.migrated` に印。
- 読めたセーブは起動のたびに控え（`PREV_KEY`）を残し、壊れていたら中身を `BROKEN_KEY` に移して控えで始める（`save.js` の `load`・`loadIssue`）。数の項目に数でない値が入っていたら初期値にする。書けなくなったら `onSaveFail` で知らせる。
- 経営の時刻（`boost`・`vip.until`・`vipNext`）は、端末の時計が戻ったときのために `catchUp` の始めでふつうの長さまでに縮める。時刻を持つ項目を足したらここにも足す。
- バックアップは読めない文字列＋点検値にし、改ざん物は読み込まない（ユーザーの希望。`save.js` の `sealBackup`・`openBackup`、`JSB2.乱数.本体.点検の値`）。旧 JSON は `OLD_BACKUP_UNTIL` まで対応。読込不可の理由は `e.user` 付き例外で画面表示。
- バックアップに `pendingRun` は入れない。読込時はログインボーナス記録も復元し、当日未受取ならタイトルで再受取。

**宝石を追加するとき**
1. `data.js` の `GEMS`、`gem-gl.js` の `GEM_LOOK`（一般的なカット基準・見た目優先）と画像書き出し（`tools/test/gem-bake.js`・`sw.js` の宝石一覧にも足す）、`gem-art.js` の `GEM_CUT`
2. チャームなら `PASSIVES`、武器なら `WEAPONS`・`weapons.js` の `LOGIC`・`CHARACTERS`
3. `elements.js` の `GEM_ELEMENT`
4. `atelier.js` の `MASTERY_BONUS`・`ABUNDANCE`
5. `gem-facts.js`（サブエージェントに調べさせて要約）
6. `README` の種類数
7. 新効果なら `BASE_STATS`・効果処理・`atelier.js` の `STAT_LABEL`

レベルアップ候補・図鑑・コレクション・遊び方の属性一覧は自動反映。

## 調整の目安（経営）

- `biz.js` の `B2`（鉱山の価格・稼ぎ・節目・工場／直営店倍率・`rankNeed`・★・自動・タップ・来客・後押し・名石値打ち）と、`biz-data.js` の `RANKS`（名前・配当係数・放置上限）・`FIND`（名石出現率・宝物庫上乗せ）。変えたら `biz-sim.js` で時間割を確認。名石研磨速度は `biz-ui.js` の `polishMini` に渡す `tier`。
