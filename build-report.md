# build-report: AIカンパニー オフィス画面

作成日: 2026-12-09

## ファイル一覧

| ファイル | 内容 |
|---|---|
| `index.html` | 画面の骨組み（ヘッダー・ログインフォーム・組織図・社員カード・タイムライン）。supabase-js v2 を jsDelivr CDN から読み込み |
| `style.css` | レイアウト・状態カラー・ライト/ダーク・レスポンシブ |
| `app.js` | 設定定数、Supabase Auth、データ取得、Realtime 購読、描画、テーマ切替 |
| `README.md` | デプロイ手順（GitHub Pages）、設定値の差し替え箇所、Supabase 側の必要設定（Realtime publication / RLS の SQL） |
| `build-report.md` | このファイル |
| `assets/avatars/` | 空フォルダ。顔画像は統括が配置 |

## 実装内容

### 接続・設定（app.js 冒頭）
- `SUPABASE_URL = 'https://dylfcivhonwjtfpdeosb.supabase.co'`
- `SUPABASE_PUBLISHABLE_KEY = 'PUBLISHABLE_KEY_HERE'`（プレースホルダ。差し替えるまで画面に黄色の警告が出る）
- テーブル名 `company_employees` / `company_events`、タイムライン保持件数 `EVENTS_LIMIT = 100`
- 列名マッピング `EMPLOYEE_FIELDS` / `EVENT_FIELDS`（下の「未確認事項」参照）
- 社員名簿 `ROSTER`（葉月 INTP リサーチャー／文 ENFP 脚本ライター／彩 ISFP イラストレーター／律 ISTP 動画編集者／匠 ISTJ エンジニア／実 ESFJ 運用担当）

### ログイン
- Supabase Auth のメール＋パスワード（`signInWithPassword`）。セッションは localStorage に保存され、トークンも自動更新
- `onAuthStateChange` でログイン画面とオフィス画面を切り替え。ログアウトボタンあり
- ログアウト時は Realtime チャンネルを解除してデータを破棄

### 画面
- **組織図**: 社長れつ → 統括うらら → 社員6人。社員ノードは状態カラーの背景・顔画像・状態ドット付き。スマホでは 3列×2段
- **社員カード**: 顔画像（状態カラーの縁取り＋状態ドット）・名前・役割・MBTI バッジ・状態ピル・「いま」・「誰待ち」・更新時刻。左端の帯も状態カラー。状態が変わったカードは一瞬光る
- **状態カラー**: idle=グレー / working=緑 / waiting=黄 / blocked=赤（日本語の値「待機/作業中/待ち/ブロック」なども同じ色として扱う。不明な値はグレー）
- **イベントタイムライン**: 新しい順。誰が・種類・相手（→うらら など）・時刻・内容。新着はアニメーションで先頭に追加
- 顔画像が無い／読み込めない場合は名前の1文字目を丸の中に表示
- 「誰待ち」の値が `urara` / `retsu` / 社員の slug などなら、日本語名に変えて表示

### データ取得（ポーリングなし）
- ログイン直後に両テーブルを1回 `select`
- `supabase.channel('office-realtime')` で `postgres_changes`（`event: '*'`）を両テーブルについて購読し、INSERT / UPDATE / DELETE を画面に反映
- 一度切れた Realtime が再びつながったとき（2回目以降の `SUBSCRIBED`）だけ、切れている間の取りこぼしを埋めるために1回だけ再取得する。タイマーでの定期取得はしていない
- ヘッダーに接続状態（未接続／接続中／リアルタイム／再接続待ち）を表示

### デザイン
- ライト/ダーク: `prefers-color-scheme` に従う。手動切替は「自動 → ライト → ダーク」の順で、選んだものは localStorage に保存（読み込み時のチラつき防止スクリプトあり）
- レスポンシブ: 960px 以下で1カラム、520px 以下でスマホ向けに詰める。入力欄は16pxで iOS のズームを防止

## 動作確認したこと
- `node --check app.js` で構文エラーなし
- Edge ヘッドレスで本番の `index.html` を開いた → ログイン画面と「キー未設定」の警告が出ることを確認
- Supabase を模したモック（`scripts/office-mocktest/`。成果物フォルダの外）を使い、1280px / スマホ幅 390px / ダークモードでスクリーンショットを確認：
  - 組織図・社員カード・タイムラインが表示される
  - Realtime の UPDATE（匠が blocked に変わる）と INSERT（新しいイベント）が画面に反映される
  - 顔画像が無いときに頭文字が表示される
- 確認中に見つけた不具合2件を修正済み（再描画で顔画像の代わりの頭文字が消える件、「—」の表示位置がずれる件）

## 未確認事項（統括に確認・対応をお願いしたいこと）

1. **テーブルの列名が不明**: 作成済みテーブルの定義を見られなかったため、列名は推測です。よくある名前を候補として並べ、見つかったものを使う作りにしています（社員: `slug`/`name`/`role`/`mbti`/`status`/`current_task`/`waiting_for`/`updated_at` など、イベント: `created_at`/`employee_slug` または `actor`/`event_type`/`message` など）。実際の列名が候補に無ければ `app.js` の `EMPLOYEE_FIELDS` / `EVENT_FIELDS` に追記してください。
2. **社員行と名簿の紐づけ方**: `slug`・`code`・`key`・`name` などの値が `hazuki` / `葉月` / `1`〜`6` / `01-hazuki` のどれかなら紐づきます。`id` が uuid で、ほかに識別できる列が無いと名簿外の社員として別カードになります。
3. **顔画像 02〜05 のファイル名**: 指定があったのは `01-hazuki.png` と `06-minori.png` だけでした。それ以外は `02-fumi.png`、`03-aya.png`、`04-ritsu.png`、`05-takumi.png` と推測しています（文=ふみ、彩=あや と読んでいます）。違っていたら `ROSTER` を直してください。
4. **Realtime の publication**: 両テーブルが `supabase_realtime` publication に入っているか確認できていません。入っていないと自動更新されません（SQL は README に記載）。
5. **RLS ポリシー**: ログインユーザーが SELECT できるポリシーがあるか確認できていません。無いとデータが0件になるか、エラー表示になります（例の SQL は README に記載）。DELETE を反映させるには、主キー `id` が `payload.old` に入っている必要があります。
6. **本物の Supabase とはつないでいません**: キーがプレースホルダのため、実際のログイン・取得・Realtime は未確認です。キーを差し替えたあと、一度ログインして動作を確認してください。
7. **社長・統括の扱い**: 組織図のれつ・うららは固定表示です（状態は表示しません）。`company_employees` に2人の行（slug/名前/役割が retsu・れつ・社長・urara・うらら・統括 など）があっても、社員カードには出しません。2人の状態も表示したい場合は追加対応が必要です。
   - 6人以外で名簿に無い社員の行は、別カードとして後ろに追加で表示されます。
8. **GitHub Pages**: リポジトリの作成と push はしていません（このPCに `gh` が無く、公開操作は統括側で行う想定）。手順は README にあります。
