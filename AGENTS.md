# JEWEL SURVIVOR — Gemini（Antigravity）への入口

このプロジェクトの手引きは @CLAUDE.md にまとめてある。作業を始める前に、必ず最後まで読むこと（長いので、このファイルには写さない。仕様・文言の好み・壊しやすいところ・テストの回し方はすべてそちら）。領域ごとの詳細な手引きは `docs/`（`docs/ui.md`・`docs/battle.md`・`docs/meta.md`・`docs/audio.md`・`docs/test.md`）に分かれているので、触るファイルに対応するものを `CLAUDE.md` の「4. 触るファイル別の詳細手引き」で引いて必ず読んでから作業すること。

## 守ること（手引きの要点）

- 応答は敬語。
- このフォルダでは Claude Code も同時に動いている。同じファイルを 2 体で同時に直さない。直す前に、ユーザーにどちらが直すかを確かめる。
- 作業を始める前に `git pull` で GitHub の最新を取る。
- 公開（コミット・PR・マージ・デプロイの確認）は Claude Code に任せる。自分ではしない。
- 見た目を変えるときは、手引きの「2. デザインと文言」と `.claude/skills/anything-frontend-art-direction/SKILL.md` の手順に従う。
- 宝石の絵・音・画像はすべてコードで作る。外から画像や音を持ち込まない。
