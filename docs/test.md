# デバッグ用 URL パラメータとファズテストの手引き

対象：`main.js` の `DEBUG`・`tools/test/fuzz-*.js`・`boss-resume.js`・`settle.js`（ふだん使うテストコマンドは `CLAUDE.md` §7 を参照）

デバッグ用の URL パラメータ（main.js の DEBUG）：

| パラメータ | 内容 |
|---|---|
| `auto=ruby` | すぐ開始（ジュエルの id） |
| `bot` | 自動プレイ。結果は `window.__lastResult` |
| `speed=8` / `norender` | 早送り / 描画なし |
| `t=300` | 開始時刻（それより前のボスは出ない） |
| `god` | 無敵 |
| `tips` | 照らす説明を出す（自動のテストでは、付けないと出ない） |
| `build=ruby,amber:evo` | 武器を Lv8（対応チャーム付き）で持たせる。`:evo` を末尾に付けると全部進化済み。`all` で先頭から枠いっぱい |
| `rush=ruby,opal/topaz/7` | BOSS モード（武器/チャーム/CHECKPOINT の開始位置） |
| `stage=` / `heat=` / `endless` / `hyper` / `hurry` / `chaos` / `art=grail` / `cam=0.8` | ステージ・各モード・秘宝・カメラ倍率 |

ラン中の例外は `main.js` の `loop` が受けて `console.error` に出す（ゲームを止めないため）。自動のテストでは `pageerror` だけでなく `console` の error も見る（描画が毎コマ失敗して画面が消えていても、`pageerror` には出ない）。

`window.__game` でゲームの状態を直接操作できる（`g.addWeapon(id)`、`g.modalQueue.push({type:'level'})`、`g.startFever()` など）。`window.__save` はセーブ。

動かして不具合を探す道具（「コードの精査」を頼まれたとき。例外・NaN・食い違いを拾う。全部で 1〜2 時間かかるので、裏で回す）：

```sh
PAR=4 node tools/test/fuzz-run.js ruby:wastes opal:void:chaos,heat20 garnet:finale1:rush   # ランの総当たり（ジュエル:ステージ:旗。途中保存 → 再開もはさむ。旗はファイルの先頭）
node tools/test/boss-resume.js [void …]            # 最終ボス戦の途中で中断 → 再開 → 撃破 → クリアまで（全ステージ。通常と ENDLESS）
node tools/test/settle.js                          # 中断・再開・精算でコインが二重に入らないか（実際の再読み込み）
STEPS=1500 PAGES=2 MODE=rich node tools/test/fuzz-ui.js   # 画面のでたらめ操作（MODE：new・rich・full・play・wild。POOR=1 で所持金を少なく）
STEPS=700 PAGES=1 MODE=full TIPS=1 node tools/test/fuzz-ui.js   # 照らす説明も出して回す（ふだんのテストでは出ない）
node tools/test/fuzz-save.js                       # 古いセーブの再現（項目を 1 つずつ欠けさせて読み込み、全画面と短いランを通す）
```

描画の軽量化を直したとき（見た目が変わっていないことと、軽くなったことの両方を確かめる。前の版は `git worktree add --detach <フォルダ> origin/main` で用意し、そこで `http-server -p 8125` を動かす）：

```sh
node tools/test/perf-diff.js "A=stage=void&t=500&chaos&build=all:evo" [画像を残すフォルダ]   # 同じ乱数・同じ時計で前後の画面を画素で比べ、描画命令の数・絵を貼る面積・時間を測る
for i in 0 1 2 3; do node tools/test/same.js $i/4 & done; wait   # 全ステージの始めと終わり・全ウェポン・各モードで、敵や弾の 1 つずつ・乱数・効果音の順番・画素が前の版と同じか（4 つ並べて 3〜4 分）
```

敵の動きや弾の数まで変えない書き直しなら `same.js`、描き方だけを直したなら `perf-diff.js` を使う。計算を軽くするときは、乱数を引く順番と回数を変えない（1 回でもずれると、その先が全部変わる）。ランや敵に項目を足したときは、`SKIP=名前,名前` で足した項目を除いて比べる。

前の版との比べは「前の版が正しい」ことが前提で、前から壊れているものは「差なし」になる。エラーも差も出ない不具合は、正解を決めて確かめる点検で拾う（公開の前に毎回回す。悪いところがあれば終了コード 1）：

```sh
node tools/test/files.js      # index.html の JS の一覧に今の版の番号が付いているか、起動に要る JS が先読みと sw.js の ASSETS に全部入っているか
node tools/test/update.js     # アプリを開いたまま版が変わったとき、読み込み直しのあとに新しい版が動くか（iPhone と同じ WebKit で見る。Chromium では古い JS の使い回しが出ない）
node tools/test/fonts.js      # 名前を出している書体・太さが読み込まれているか、キャンバスの書体が起動だけで使えるか
node tools/test/quality.js    # autoRes を端末の条件（普通・低電力・途中だけ重い …）で動かし、下がる・戻る・動作の記録が正しいか
node tools/test/growth.js     # 弾速 20 倍でも火力が落ちないか、分光プリズムの範囲がなめらかか（弾・当たり判定・攻撃範囲を変えたとき。10 秒ほど）
node tools/test/pitfalls.js   # ゲームでありがちな壊れ方を 1 つずつ条件を作って確かめる（中身はファイルの先頭。40 秒ほど）
```

「なんか前と違う」という報告から原因がわかったら、同じ種類のものを拾う点検をここに足す。

この環境は GPU が無いので、時間より命令の数と面積を見る（iPhone では命令が描画の別プロセスへ送られ、面積は GPU が塗る）。
