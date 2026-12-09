# AIカンパニー オフィス

AIカンパニーの社員の状態をリアルタイムで見る静的Webアプリです。GitHub Pages で公開でき、追加の課金はかかりません（Supabase の既存プロジェクト `retsuura-budget` を使います）。

- 組織図（社長れつ → 統括うらら → 社員6人）
- 社員カード（顔画像・名前・役割・MBTI・状態カラー・いま何をしているか・誰待ちか）
- イベントタイムライン（新しい順）
- Supabase Realtime（`postgres_changes`）で自動更新。ポーリングはしていません
- ログインは家計簿アプリと同じ Supabase Auth（メール＋パスワード）
- スマホ対応。ライト/ダークは OS の設定に従い、右上のボタンで「自動 → ライト → ダーク」を切り替えられます

## ファイル構成

```
ai-company-office/
├─ index.html
├─ style.css
├─ app.js
├─ README.md
├─ build-report.md
└─ assets/avatars/          ← 顔画像を置く（統括が用意）
   ├─ 01-hazuki.png  葉月
   ├─ 02-fumi.png    文
   ├─ 03-aya.png     彩
   ├─ 04-ritsu.png   律
   ├─ 05-takumi.png  匠
   └─ 06-minori.png  実
```

> 02〜05 のファイル名は推測で決めています。実際のファイル名が違う場合は `app.js` の `ROSTER` の `avatar` を直してください。画像が無いときは名前の頭文字が丸の中に出ます。

## 設定値の差し替え箇所（app.js 冒頭）

| 定数 | 今の値 | 差し替え |
|---|---|---|
| `SUPABASE_URL` | `https://dylfcivhonwjtfpdeosb.supabase.co` | そのままで可 |
| `SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY_HERE` | **必ず差し替え**。Supabase ダッシュボード → Project Settings → API Keys の Publishable キー（`sb_publishable_...`） |
| `EMPLOYEES_TABLE` / `EVENTS_TABLE` | `company_employees` / `company_events` | テーブル名が違う場合のみ |
| `EVENTS_LIMIT` | `100` | タイムラインに残す件数 |
| `EMPLOYEE_FIELDS` / `EVENT_FIELDS` | 列名の候補リスト | 実際の列名が候補に無い場合は配列の先頭に追記 |
| `ROSTER` | 社員6人の名簿 | 名前・役割・MBTI・画像パスの既定値 |

キーがプレースホルダのままだと、画面に黄色い警告が出ます。

※ Publishable キーは公開しても良い種類のキーです。**secret キー / service_role キーは絶対に入れないでください**（GitHub に上がると誰でも DB を操作できてしまいます）。

## Supabase 側で必要な設定（一度だけ）

テーブルは作成済みの前提です。以下が済んでいなければ SQL Editor で実行してください。

### 1. Realtime を有効化（これが無いと自動更新されません）

```sql
alter publication supabase_realtime add table public.company_employees;
alter publication supabase_realtime add table public.company_events;
```

ダッシュボードの Database → Publications → `supabase_realtime` でトグルしても同じです。
削除（DELETE）も正しく反映したい場合は、任意で次も実行します。

```sql
alter table public.company_employees replica identity full;
```

### 2. RLS（ログインした人だけ読めるようにする）

```sql
alter table public.company_employees enable row level security;
alter table public.company_events    enable row level security;

create policy "office read employees" on public.company_employees
  for select to authenticated using (true);
create policy "office read events" on public.company_events
  for select to authenticated using (true);
```

家計簿アプリと同じく、特定のユーザーだけに絞りたい場合は `using (auth.uid() = '<ユーザーのUUID>')` などに変えてください。
この画面は読み取り専用です（書き込みはしません）。データの更新は社員側の仕組みから行ってください。

### 3. Auth の URL 設定

Authentication → URL Configuration の Redirect URLs に GitHub Pages の URL（例 `https://<ユーザー名>.github.io/<リポジトリ名>/`）を追加しておきます。メール＋パスワードのログイン自体はリダイレクトを使いませんが、パスワード再設定メールなどで必要になります。

## デプロイ手順（GitHub Pages）

1. GitHub で新しいリポジトリを作る（例 `ai-company-office`）。Public で OK（Pages の無料枠は Public リポジトリ）
2. このフォルダの中身（`index.html` / `style.css` / `app.js` / `assets/` など）をリポジトリの直下に置いて push
   ```sh
   git init
   git add .
   git commit -m "AIカンパニー オフィス"
   git branch -M main
   git remote add origin https://github.com/<ユーザー名>/ai-company-office.git
   git push -u origin main
   ```
   ※ `gh` が無い PC でも、GitHub の Web 画面の「Add file → Upload files」でドラッグ＆ドロップしても良いです
3. リポジトリの Settings → Pages → Build and deployment で Source を「Deploy from a branch」、Branch を `main` / `/ (root)` にして Save
4. 1〜2分後に `https://<ユーザー名>.github.io/ai-company-office/` で開けます
5. 家計簿アプリと同じメール＋パスワードでログイン

## ローカルで試す

`index.html` をダブルクリックでも動きますが、`file://` だと一部ブラウザで画像やストレージが制限されるので、簡易サーバーを推奨します。

```sh
npx serve .
# または
npx http-server .
```

## データの読み方（列名について）

列名は確定していないため、`app.js` の `EMPLOYEE_FIELDS` / `EVENT_FIELDS` に並べた候補を左から探して最初に見つかった列を使います。

- 社員の特定: `slug` / `code` / `key` / `id` / `name` の値が `hazuki` や `葉月`、`1`〜`6`、`01-hazuki` のどれかに一致すれば名簿の社員と紐づけます
- 状態: `status`（`idle` / `working` / `waiting` / `blocked`。日本語の「待機/作業中/待ち/ブロック」も可）。それ以外の値は `idle`（グレー）扱い
- いま何をしているか: `current_task` など
- 誰待ちか: `waiting_for` など（`urara` / `うらら` / `retsu` / 社員slug などは名前に変換して表示）
- イベント: 時刻 `created_at`、誰が `employee_slug` / `actor` など、種類 `event_type`、内容 `message` など
