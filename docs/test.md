# 点検・道具・デバッグ

## 点検（`tools/check.js`）

```sh
node tools/check.js                 # 変えたファイル（公開中の main と比べて）から選んで回す
node tools/check.js bosses:void     # 名前で選ぶ（: のあとは渡す値）
node tools/check.js list            # 一覧（何を見るか・いつ回るか・秒数）
```

- サーバーは道具が自分で立てて、終わると一緒に消える。前の版を見るときは `BASE=prev`（公開中の版。`PREV=<版>` で選べる）を付ける。測定も同じ。
- 落ちたものは、点検 1 本を直に動かして見る（`node tools/test/cases.js battle`）。使い方は各ファイルの先頭。
- 手で回すもの：`fuzz-run`・`fuzz-ui`・`fuzz-save`（でたらめに動かして例外を拾う。「コードの精査」を頼まれたとき・セーブの項目を足したとき）、`diff-run`・`diff-draw`・`diff-sound`（前の版との比べ。遊びを変えない書き直しをしたとき）。
- 同時に回しすぎると、時間切れで落ちることがある。落ちたら、まず単独でもう一度。

**点検を足すとき**
- 新しいファイルを作る前に、合う所に 1 つ足せないかを見る。ありがちな壊れ方は `tools/test/cases/` の合うファイル、画面なら `screens.js` の `SCREENS` か `probe`、ボスなら `bosses.js`。
- 「前と違う」という報告の原因がわかったら、同じ種類のものを拾う形にして足す。
- 足したら、**直す前の版で落ちることを確かめる**（`BASE=prev node tools/test/cases.js battle`）。
- 正しい値を決めて確かめる。前の版と比べるだけの点検は、前から壊れているものを見逃す。
- 1 分ほどで終わる長さにし、悪いところがあれば終了コード 1（`lib.js` の `tally`）。先頭に `//@ on:`（変えたら回すファイル）を書く。

**書くときの落とし穴**
- ゲームの状態は play・modal（画面待ち）・paused・dying・over。レベルアップの画面で止まるので、`modalQueue` を空にして `state` を戻すか、開いたカードを押す。
- クリアと死亡の画面は、実時間のタイマーで出る。`update` を直に回す点検でも、実時間で待つ。
- ラン中の例外は `main.js` の `loop` が受けて `console.error` に出す（`pageerror` には出ない）。`lib.js` の `hear`（`open` でも使う）が、両方と、届かなかったファイル（画像の場所の書き間違いなど）を拾う。
- 新しいセーブでは、ログインボーナスが最初に出る（`#lok`）。育ったセーブは `rich.mjs`。
- この環境は GPU が無い。宝石を WebGL で描くと数秒止まるので、要らないときは `launch('fast')`。

## 目で見る

見た目を変えたら、375×647（`--safe-t` を 20px に）と 390×844 の両方で画像を撮って見る（390 で収まっていても、375 で 1 文字だけ折れることがある）。画面が 375×667 の iPhone で、ホーム画面に追加したアプリを開くと、使える高さは 647 で、上の 20px にステータスバーが重なる。素の 375×667 で見ると、縦の重なりを見落とす。`OUT=<フォルダ> node tools/test/screens.js <画面>` で画像が残る。ユーザーに見せる画像は、画素の倍率を 2 にする。

動く演出を足した・移したときは、始まる前と終わったあとだけでなく、途中のコマも並べて見る（`lib.js` の `film`）。一瞬だけ出る粒の大きさや重なりは、止まった画面には写らない。

## 道具

| 道具 | すること |
|---|---|
| `tools/check.js`・`tools/test/` | 点検 |
| `tools/measure/` | 強さ・経営・音量の測定（`balance.md`） |
| `tools/bake.js` | 絵の書き出し（`art.md`） |
| `tools/listen.js` | BGM を音声ファイルに書き出す（`audio.md`） |
| `tools/release.js` | 版と一覧・公開（`CLAUDE.md`） |
| `tools/lib.js` | 道具の共通部分 |

## デバッグ用の URL（`main.js` の `DEBUG`）

| 付けるもの | 内容 |
|---|---|
| `auto=ruby` | すぐ始める（ジュエルの id） |
| `bot` | 自動プレイ。結果は `window.__lastResult` |
| `speed=8`・`norender` | 早送り・描画なし |
| `t=300` | 開始の時刻（それより前のボスは出ない） |
| `god` | 無敵 |
| `build=ruby,amber:evo` | ウェポンを Lv8 で持つ（`:evo` で進化済み、`all` で枠いっぱい） |
| `rush=ruby,opal/topaz/7` | BOSS モード（ウェポン／チャーム／始める位置） |
| `stage=`・`heat=`・`endless`・`hyper`・`hurry`・`chaos`・`intended`（＋`bossonly`・`stgmode`）・`art=grail`・`cam=0.8` | ステージ・モード・秘宝・カメラ |
| `tips` | 照らす説明を出す（自動のテストでは、付けないと出ない） |
| `nosave` | セーブに書き残さない |

`window.__game` でゲームを直に動かせる（`addWeapon(id)`・`modalQueue.push({ type: 'level' })`・`startFever()` など）。`window.__save` はセーブ。
