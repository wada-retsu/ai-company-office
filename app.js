/* =====================================================================
 * AIカンパニー オフィス画面
 * ---------------------------------------------------------------------
 * ▼ 設定値（デプロイ前に差し替える箇所はここだけ）
 * ===================================================================== */
const SUPABASE_URL = 'https://dylfcivhonwjtfpdeosb.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_X5vgbL_gbAT8Vg1RBMdk6Q_SWp8CXLw'; // ← 統括が実キー（sb_publishable_...）に差し替え

const EMPLOYEES_TABLE = 'company_employees';
const EVENTS_TABLE = 'company_events';
const EVENTS_LIMIT = 300; // タイムラインに保持する最大件数

/*
 * テーブルの列名マッピング。
 * 列名が確定していないため、候補を左から順に探して最初に見つかった列を使う。
 * 実際の列名が違う場合はここに追記するだけでよい。
 */
const EMPLOYEE_FIELDS = {
  key:     ['slug', 'code', 'key', 'employee_key', 'id'],      // 社員を特定する列
  name:    ['name', 'display_name', 'name_ja'],
  role:    ['role', 'title', 'position'],
  mbti:    ['mbti'],
  status:  ['status', 'state'],
  doing:   ['current_task', 'doing', 'activity', 'task', 'now_doing', 'current_activity', 'note'],
  waiting: ['waiting_for', 'waiting_on', 'blocked_by', 'waiting'],
  avatar:  ['avatar_url', 'avatar', 'image_url'],
  engine:  ['engine'],
  personality: ['personality'],
  updated: ['updated_at', 'last_active_at', 'modified_at'],
};
const EVENT_FIELDS = {
  time:    ['created_at', 'occurred_at', 'timestamp', 'ts'],
  actor:   ['employee_slug', 'employee_key', 'employee_name', 'actor', 'employee_id', 'from', 'who'],
  type:    ['event_type', 'type', 'kind', 'category'],
  message: ['text', 'message', 'summary', 'content', 'detail', 'description', 'title', 'body'],
  target:  ['target', 'to', 'waiting_for'],
  parent:  ['parent_id'],
};

/* 既定の社員名簿（DBに名前・役割・MBTI・画像が無い場合もこの値で表示する） */
const ROSTER = [
  { slug: 'hazuki', name: '葉月', role: 'リサーチャー',     mbti: 'INTP', engine: 'GPT',         personality: '知的で落ち着いている。事実と出典にこだわり、数字の裏付けがない話は保留にする', avatar: 'assets/avatars/01-hazuki.svg' },
  { slug: 'fumi',   name: '文',   role: '脚本ライター',     mbti: 'ENFP', engine: 'GPT',         personality: '明るく元気。アイデアが次々浮かび、場を盛り上げる', avatar: 'assets/avatars/02-fumi-20261211.svg' },
  { slug: 'aya',    name: '蒼（旧・彩）', aliases: ['彩', '蒼', 'あおい'], role: 'イラストレーター', mbti: 'ISFP', engine: 'GPT',         personality: '柔らかく穏やか。感性が豊かで、見た目の心地よさを大切にする', avatar: 'assets/avatars/03-aoi-final-20261211.svg' },
  { slug: 'ritsu',  name: '律',   role: '動画編集者',       mbti: 'ISTP', engine: 'Claude Code', personality: 'クールで職人気質。無駄な作業を嫌い、道具と工程を最適化する', avatar: 'assets/avatars/04-ritsu-final-20261211.svg' },
  { slug: 'takumi', name: '匠',   role: 'エンジニア',       mbti: 'ISTJ', engine: 'Claude Code', personality: '真面目で几帳面。大きな構築を設計から堅実に進める', avatar: '' },
  { slug: 'minori', name: '実',   role: '運用担当',         mbti: 'ESFJ', engine: 'GPT',         personality: '親しみやすく面倒見がいい。全体の予定と抜け漏れに目が届く', avatar: 'assets/avatars/06-minori-final-20261211.svg' },
  { slug: 'minju',  name: 'ミンジュ', role: '国内トレンド＆SNS担当', mbti: 'ENTP', engine: 'GPT', personality: 'テンポがよく、新しいもの好き。国内のSNSの空気を読むのが早く、思いついたらすぐ試したがる', avatar: 'assets/avatars/07-minju-20261211.svg' },
  { slug: 'diego',  name: 'ディエゴ', role: '動画編集者', mbti: 'ESTP', engine: 'GPT', personality: '明るくて手が早い。まず作って見せて、直しながら良くするタイプ。テンポと勢いを大切にする', avatar: '' },
  // 既存社員の番号を維持するため、名簿には末尾で追加する。
  { slug: 'yui', name: '結', role: '編集・統括', mbti: 'INTJ', engine: 'GPT', aliases: ['editor', '編集', 'まとめ役', '編集担当'], avatar: 'assets/avatars/09-yui-final-20261211.svg' },
  { slug: 'nagi', name: 'マリナ（旧・凪）', role: 'メインプログラマ', mbti: 'ISFJ', engine: 'GPT', personality: '穏やかで記録が丁寧。既存仕様を尊重し、差分の再現や検証から取りこぼしを拾う', aliases: ['凪', 'マリナ', 'marina'], avatar: 'assets/avatars/10-marina-final-20261211.svg' },
  { slug: 'mei', name: 'メイ', role: '動画編集者', mbti: 'INFJ', engine: 'DeepSeek', avatar: 'assets/avatars/11-mei-final-20261215.svg' },
];
/* 社員以外で「誰待ち」やイベントに出てくる可能性のある人 */
const LEADERS = [
  { slug: 'retsu', avatar: '', name: 'れつ', role: '社長', aliases: ['ceo', 'president', '社長'] },
  { slug: 'urara', name: 'うらら', role: '秘書', engine: 'Muse', aliases: ['manager', 'lead', '統括', '秘書'], avatar: '' },
];

function engineKind(engine) {
  const s = String(engine || '').toLowerCase();
  if (s.includes('grok')) return 'grok';
  if (s.includes('sakana')) return 'sakana';
  if (s.includes('manus')) return 'manus';
  if (s.includes('gemini')) return 'gemini';
  if (s.includes('deepseek')) return 'deepseek';
  if (s.includes('muse')) return 'muse';
  if (s.includes('claude')) return 'claude';
  if (s.includes('gpt') || s.includes('chatgpt') || s.includes('openai') || s.includes('codex')) return 'chatgpt';
  return '';
}
const ENGINE_NAMES = { chatgpt: 'ChatGPT', claude: 'Claude Code', muse: 'Muse', deepseek: 'DeepSeek', gemini: 'Gemini', grok: 'Grok', manus: 'Manus', sakana: 'Sakana AI' };

const STATUS_LABELS = { idle: '待機', working: '作業中', waiting: '待ち', blocked: 'ブロック' };
const STATUS_ALIASES = {
  idle: 'idle', '待機': 'idle', free: 'idle', offline: 'idle', done: 'idle',
  working: 'working', '作業中': 'working', busy: 'working', active: 'working', in_progress: 'working',
  waiting: 'waiting', '待ち': 'waiting', pending: 'waiting', review: 'waiting',
  blocked: 'blocked', 'ブロック': 'blocked', error: 'blocked', stuck: 'blocked',
};

/* ===================================================================== */

const $ = (sel) => document.querySelector(sel);

const state = {
  employeeRows: new Map(), // rowId -> row
  events: [],              // 新しい順
  eventIds: new Set(),
  channel: null,
  userId: null,
  firstLoadDone: false,
  timelineFilter: 'all',
  officePage: 'home',
  officePanel: 'week',
  project: 'ikimono',
  threadDetail: null,
  expandedThreads: new Set(), // SNS集約カードで展開中のスレッド起点ID
  pjOpenThread: null,      // プロジェクト画面で開いている話題スレッド起点ID
  pjDrafts: {},            // プロジェクト画面の入力下書き（再描画で消えないように保持）
};

/* ---------- ユーティリティ ---------- */
/* アイコン（Material Symbols, Apache License 2.0。スプライトは index.html 内 #icon-*） */
function iconSvg(name, cls) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', cls || 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#icon-${name}`);
  svg.appendChild(use);
  return svg;
}

function pick(row, candidates) {
  if (!row) return undefined;
  for (const c of candidates) {
    if (Object.prototype.hasOwnProperty.call(row, c) && row[c] !== null && row[c] !== '') return row[c];
  }
  return undefined;
}
function norm(v) {
  return String(v ?? '').trim().toLowerCase();
}
function normalizeStatus(v) {
  const s = norm(v);
  return STATUS_ALIASES[s] || (s ? s : 'idle');
}
function knownStatus(s) {
  return Object.prototype.hasOwnProperty.call(STATUS_LABELS, s) ? s : 'idle';
}
function rowId(row) {
  if (row && row.id !== undefined && row.id !== null) return String(row.id);
  const k = pick(row, EMPLOYEE_FIELDS.key) ?? pick(row, EMPLOYEE_FIELDS.name);
  return k !== undefined ? String(k) : null;
}

/** 任意の値（slug / 名前 / 番号 / id）から名簿の人を探す */
function findPerson(value) {
  const v = norm(value);
  if (!v) return null;
  for (let i = 0; i < ROSTER.length; i++) {
    const p = ROSTER[i];
    if (v === p.slug || v === norm(p.name) || p.aliases?.includes(v) || v === String(i + 1) || v === String(i + 1).padStart(2, '0') ||
        v === `${String(i + 1).padStart(2, '0')}-${p.slug}`) return { ...p, index: i };
  }
  for (const p of LEADERS) {
    if (v === p.slug || v === norm(p.name) || p.aliases.includes(v)) return { ...p, index: -1 };
  }
  // DB行の id と一致する社員（例: events.employee_id が uuid の場合）
  for (const row of state.employeeRows.values()) {
    if (row.id !== undefined && norm(row.id) === v) {
      const person = rosterForRow(row);
      if (person) return person;
    }
  }
  return null;
}

/** DB行がどの名簿の社員か */
function rosterForRow(row) {
  if (norm(row.id) === 'yui') {
    const index = ROSTER.findIndex((p) => p.slug === 'yui');
    return { ...ROSTER[index], index };
  }
  for (const cand of [...EMPLOYEE_FIELDS.key, ...EMPLOYEE_FIELDS.name]) {
    if (cand === 'id') continue;
    const val = row[cand];
    if (val === undefined || val === null) continue;
    const v = norm(val);
    const i = ROSTER.findIndex((p, idx) =>
      v === p.slug || v === norm(p.name) || p.aliases?.includes(v) || v === String(idx + 1) || v === String(idx + 1).padStart(2, '0') ||
      v === `${String(idx + 1).padStart(2, '0')}-${p.slug}`);
    if (i >= 0) return { ...ROSTER[i], index: i };
  }
  // id が数値 1〜6 の場合は並び順として扱う
  if (row.id !== undefined && /^[1-6]$/.test(String(row.id))) {
    const i = Number(row.id) - 1;
    return { ...ROSTER[i], index: i };
  }
  return null;
}

function isLeaderRow(row) {
  return [...EMPLOYEE_FIELDS.key, ...EMPLOYEE_FIELDS.name, ...EMPLOYEE_FIELDS.role].some((c) => {
    const v = norm(row[c]);
    return v && LEADERS.some((p) => v === p.slug || v === norm(p.name) || p.aliases.includes(v));
  });
}

// Keep employee IDs and event routing intact. Only presentation uses tool names.
// Keep the original roster indices and IDs for historical events and routing.
const hiddenSeats = new Set(['retsu', 'urara', 'diego', 'takumi']);
const toolLabels = new Map([
  ['れつ', '社長'], ['retsu', '社長'], ['うらら', '窓口'], ['urara', '窓口'],
  ['匠', '旧開発担当'], ['takumi', '旧開発担当'], ['ディエゴ', '旧編集担当'], ['diego', '旧編集担当'],
  ['noah', 'Grok'], ['ノア', 'Grok'], ['rena', 'Gemini'], ['レナ', 'Gemini'],
  ['amal', 'Manus'], ['アマル', 'Manus'], ['namazu', 'Sakana AI'], ['鯰', 'Sakana AI'], ['なまず', 'Sakana AI'],
]);
function toolForRow(row) {
  for (const key of [...EMPLOYEE_FIELDS.key, ...EMPLOYEE_FIELDS.name]) {
    const label = toolLabels.get(norm(row[key]).replace(/^\d+-/, ''));
    if (label) return label;
  }
}
function toolText(text) {
  return text.replace(/RETSU/g, "窓口").replace(/れつ|うらら|匠|ディエゴ|ノア|レナ|アマル|鯰|なまず|\b(?:urara|diego|takumi|noah|rena|amal|namazu)\b/gi, name => toolLabels.get(norm(name)));
}
function displayName(value) {
  if (value === 'RETSU') return '窓口';
  if (value === undefined || value === null || value === '') return '';
  const p = findPerson(value);
  return p ? toolText(p.name) : toolForRow(state.employeeRows.get(String(value)) || {}) || toolText(String(value));
}

function formatTime(v) {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return time;
  const date = d.toLocaleDateString('ja-JP', {
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    month: 'numeric', day: 'numeric',
  });
  return `${date} ${time}`;
}

// DBに残るSupabase StorageのアバターURLは、リポジトリ内assets/のローカル画像へ振り替える（egress対策）
function localizeAvatar(src) {
  if (!src) return src;
  const m = String(src).match(/\/storage\/v1\/object\/public\/avatars\/([A-Za-z0-9._-]+)\.(png|jpg|jpeg)$/);
  return m ? `assets/avatars/${m[1]}.svg` : src;
}

function setAvatar(el, src, name) {
  src = localizeAvatar(src);
  const img = el.querySelector('img');
  const fb = el.querySelector('.avatar-fallback');
  fb.textContent = (name || '?').slice(0, 1);
  img.alt = name ? `${name}の顔画像` : '';
  if (!src) { el.classList.add('no-img'); img.removeAttribute('src'); return; }
  if (img.getAttribute('src') === src) return; // 同じ画像なら読み込み結果（no-img）を維持
  el.classList.remove('no-img');
  img.onerror = () => el.classList.add('no-img');
  img.onload = () => el.classList.remove('no-img');
  img.src = src;
}

function makeAvatar(src, name) {
  const wrap = document.createElement('div');
  wrap.className = 'avatar';
  wrap.innerHTML = '<img alt="" loading="lazy" width="64" height="64"><span class="avatar-fallback" aria-hidden="true"></span>';
  setAvatar(wrap, src, name);
  return wrap;
}

/* ---------- 社員データの組み立て ---------- */
function buildEmployees() {
  const used = new Set();
  const list = ROSTER.map((p, i) => ({ ...p, index: i, status: 'idle', doing: '', waiting: '', updated: null, hasRow: false }));
  const extras = [];

  for (const row of state.employeeRows.values()) {
    if (toolForRow(row)) continue;
    const person = rosterForRow(row);
    // 社長・秘書の行は組織図の固定表示に任せる。
    if (!person && isLeaderRow(row)) continue;
    const merged = {
      status: knownStatus(normalizeStatus(pick(row, EMPLOYEE_FIELDS.status))),
      rawStatus: pick(row, EMPLOYEE_FIELDS.status),
      doing: employeeDoing(row),
      waiting: pick(row, EMPLOYEE_FIELDS.waiting) ?? '',
      updated: pick(row, EMPLOYEE_FIELDS.updated) ?? null,
      hasRow: true,
    };
    const dbName = pick(row, EMPLOYEE_FIELDS.name);
    const dbRole = pick(row, EMPLOYEE_FIELDS.role);
    const dbMbti = pick(row, EMPLOYEE_FIELDS.mbti);
    const dbAvatar = pick(row, EMPLOYEE_FIELDS.avatar);
    const dbEngine = pick(row, EMPLOYEE_FIELDS.engine);
    const dbPersonality = pick(row, EMPLOYEE_FIELDS.personality);

    if (person?.slug === 'yui') {
      // 固定プロフィールで表示し、同じ社員を指す別行より正規 ID の状態を優先する。
      if (!used.has(person.index) || norm(row.id) === 'yui') {
        used.add(person.index);
        Object.assign(list[person.index], merged, { personality: toolText(dbPersonality || '') });
      }
      continue;
    }

    if (person && !used.has(person.index)) {
      used.add(person.index);
      const base = list[person.index];
      Object.assign(base, merged, {
        name: dbName || base.name,
        role: base.slug === 'nagi' ? base.role : toolText(dbRole || base.role),
        mbti: dbMbti || base.mbti,
        avatar: dbAvatar || base.avatar,
        engine: dbEngine || base.engine || '',
        personality: toolText(dbPersonality || base.personality || ''),
      });
    } else {
      // 名簿外の社員（今後増えた場合など）も表示する
      extras.push({
        slug: String(pick(row, EMPLOYEE_FIELDS.key) ?? rowId(row)),
        name: dbName || String(pick(row, EMPLOYEE_FIELDS.key) ?? '名称未設定'),
        role: dbRole || '', mbti: dbMbti || '', avatar: dbAvatar || '', engine: dbEngine || '', personality: toolText(dbPersonality || ''),
        index: ROSTER.length + extras.length,
        ...merged,
      });
    }
  }
  return [...list, ...extras].filter(p => !hiddenSeats.has(p.slug));
}

function renderEmployees(changedSlug) {
  const employees = buildEmployees();

  // 組織図（エンジン別の大きい枠に、横長タイルで社員を配置）
  const org = $('#org-members');
  const buildTile = (e) => {
    const node = document.createElement('div');
    node.className = 'org-member';
    node.dataset.status = e.status;
    node.dataset.slug = e.slug;
    node.title = `${e.name}（${e.role}）: ${STATUS_LABELS[e.status]}`;
    const av = makeAvatar(e.avatar, e.name);
    const dot = document.createElement('span');
    dot.className = 'avatar-status';
    av.appendChild(dot);
    const textBox = document.createElement('div');
    textBox.className = 'org-member-text';
    const nameRow = document.createElement('div');
    nameRow.className = 'org-member-namerow';
    const name = document.createElement('span');
    name.className = 'org-member-name';
    const former = e.name.match(/（旧・.+）$/);
    name.textContent = former ? e.name.slice(0, former.index) : e.name;
    if (former) {
      const alias = document.createElement('span');
      alias.className = 'org-former-name';
      alias.textContent = former[0];
      name.appendChild(alias);
    }
    nameRow.appendChild(name);
    if (e.mbti) {
      const mb = document.createElement('span');
      mb.className = 'mbti';
      mb.textContent = e.mbti;
      nameRow.appendChild(mb);
    }
    const role = document.createElement('span');
    role.className = 'org-member-role';
    role.textContent = e.role;
    textBox.append(nameRow, role);
    const mainRow = document.createElement('div');
    mainRow.className = 'org-member-main';
    const profile = document.createElement('button');
    profile.type = 'button';
    profile.className = 'profile-trigger';
    profile.setAttribute('aria-label', e.name + 'のプロフィールを開く');
    profile.append(av);
    mainRow.append(profile, textBox);
    node.append(mainRow);
    // 作業中の社員は「何をしているか」を短く表示（空なら要素自体を出さない）
    const doingText = e.status === 'working' ? String(e.doing || '').trim() : '';
    if (doingText) {
      const doing = document.createElement('span');
      doing.className = 'org-member-doing';
      doing.textContent = doingText;
      doing.title = doingText;
      node.append(doing);
    }
    // 待ちの社員は「何待ちか」を表示（displayName で名前に変換。空なら要素自体を出さない）
    const waitingText = e.status === 'waiting' ? displayName(String(e.waiting ?? '').trim()) : '';
    if (waitingText) {
      const waiting = document.createElement('span');
      waiting.className = 'org-member-waiting';
      waiting.textContent = `待ち: ${waitingText}`;
      waiting.title = `待ち: ${waitingText}`;
      node.append(waiting);
    }
    return node;
  };
  const teams = [
    ['企画・運用', 'planning', ['yui', 'hazuki', 'minori', 'minju']],
    ['制作・編集', 'production', ['fumi', 'aya', 'ritsu', 'mei']],
    ['開発', 'development', ['nagi']],
  ];
  const assigned = new Set(teams.flatMap(([, , ids]) => ids));
  const orgGroups = teams.map(([label, kind, ids]) => ({
    label, kind, members: ids.map(id => employees.find(e => e.slug === id)).filter(Boolean),
  }));
  orgGroups.push({ label: 'その他', kind: 'other', members: employees.filter(e => !assigned.has(e.slug)) });
  org.replaceChildren(...orgGroups.filter((g) => g.members.length).map((g) => {
    const box = document.createElement('div');
    box.className = 'org-group ' + g.kind;
    const head = document.createElement('div');
    head.className = 'org-group-head';

    const lb = document.createElement('span');
    lb.textContent = `${g.label}（${g.members.length}人）`;
    head.append(lb);
    const gridEl = document.createElement('div');
    gridEl.className = 'org-group-grid';
    gridEl.replaceChildren(...g.members.map(buildTile));
    box.append(head, gridEl);
    return box;
  }));

  // 社員カード（名簿パネルが無い場合はスキップ）
  const grid = $('#staff-grid');
  const tpl = $('#staff-card-tpl');
  if (grid && tpl) {
  const existing = new Map([...grid.children].map((c) => [c.dataset.slug, c]));
  const cards = employees.map((e) => {
    let card = existing.get(e.slug);
    if (!card) {
      card = tpl.content.firstElementChild.cloneNode(true);
      card.dataset.slug = e.slug;
    }
    const prevStatus = card.dataset.status;
    card.dataset.status = e.status;
    setAvatar(card.querySelector('.avatar'), e.avatar, e.name);
    card.querySelector('.card-name').textContent = e.name;
    card.querySelector('.card-role').textContent = e.role;
    const mbti = card.querySelector('.mbti');
    mbti.textContent = e.mbti || '';
    mbti.hidden = !e.mbti;
    const pill = card.querySelector('.status-pill');
    pill.textContent = STATUS_LABELS[e.status];
    if (e.rawStatus && normalizeStatus(e.rawStatus) !== e.status) pill.title = `元の値: ${e.rawStatus}`;

    const doing = card.querySelector('.card-doing');
    doing.textContent = e.doing || (e.hasRow ? '—' : 'データ未登録');
    doing.classList.toggle('is-empty', !e.doing);
    doing.title = e.doing || ''; // 2行で省略されても全文をツールチップで確認できるように

    const waitingText = displayName(e.waiting);
    const waiting = card.querySelector('.card-waiting');
    waiting.textContent = waitingText || '—';
    waiting.classList.toggle('is-empty', !waitingText);

    card.querySelector('.card-updated').textContent = e.updated ? `更新: ${formatTime(e.updated)}` : '';

    if (state.firstLoadDone && (e.slug === changedSlug || (prevStatus && prevStatus !== e.status))) {
      card.classList.remove('flash');
      void card.offsetWidth; // アニメーション再始動
      card.classList.add('flash');
    }
    return card;
  });
  grid.replaceChildren(...cards);

  const counts = employees.reduce((acc, e) => ((acc[e.status] = (acc[e.status] || 0) + 1), acc), {});
  const summaryEl = $('#staff-summary');
  if (summaryEl) summaryEl.textContent = Object.keys(STATUS_LABELS)
    .filter((k) => counts[k]).map((k) => `${STATUS_LABELS[k]} ${counts[k]}`).join(' / ');
  }
}

/* ---------- クレジット（使用量の見える化） ---------- */
const CREDITS_TABLE = 'company_credits';
const CREDIT_STATUS_TABLE = 'company_credit_status';
const fmtCompact = new Intl.NumberFormat('ja-JP', { notation: 'compact', maximumFractionDigits: 1 });

async function loadCredits() {
  if (!sb) return;
  const [rows, status] = await Promise.all([
    sb.from(CREDITS_TABLE).select('*'),
    sb.from(CREDIT_STATUS_TABLE).select('*'),
  ]);
  renderCredits(rows.error ? [] : (rows.data || []), status.error ? [] : (status.data || []));
}

function creditsCard(title, lines, note) {
  const card = document.createElement('div');
  card.className = 'credit-card';
  const h = document.createElement('h3');
  h.textContent = title;
  card.append(h);
  for (const [label, value] of lines) {
    const p = document.createElement('p');
    p.className = 'credit-line';
    const s = document.createElement('span');
    s.className = 'muted small';
    s.textContent = label;
    const b = document.createElement('strong');
    b.textContent = value;
    p.append(s, b);
    card.append(p);
  }
  if (note) {
    const n = document.createElement('p');
    n.className = 'muted small credit-note';
    n.textContent = note;
    card.append(n);
  }
  return card;
}

function rateBar(label, pct) {
  const wrap = document.createElement('div');
  wrap.className = 'rate';
  const head = document.createElement('p');
  head.className = 'credit-line';
  const s = document.createElement('span');
  s.className = 'muted small';
  s.textContent = label;
  const b = document.createElement('strong');
  b.textContent = pct === null || pct === undefined ? '—' : `${pct}%`;
  head.append(s, b);
  const bar = document.createElement('div');
  bar.className = 'bar';
  const fill = document.createElement('i');
  const v = Math.max(0, Math.min(100, Number(pct) || 0));
  fill.style.width = `${v}%`;
  if (v >= 80) fill.className = 'high';
  else if (v >= 50) fill.className = 'mid';
  bar.append(fill);
  wrap.append(head, bar);
  return wrap;
}

function renderCredits(rows, statusRows) {
  const grid = $('#credits-grid');
  if (!grid) return;
  const now = new Date();
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weekStart = ymd(monday);
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const sum = (engine, from) => rows
    .filter((r) => r.engine === engine && r.date >= from)
    .reduce((a, r) => ({
      total: a.total + (r.input_tokens || 0) + (r.output_tokens || 0) + (r.cache_tokens || 0),
      output: a.output + (r.output_tokens || 0),
      sessions: a.sessions + (r.sessions || 0),
    }), { total: 0, output: 0, sessions: 0 });

  const cards = [];
  const ccW = sum('claude-code', weekStart);
  const ccM = sum('claude-code', monthStart);
  const ccCard = creditsCard('Claude Code', [
    ['今週', `${fmtCompact.format(ccW.total)} トークン`],
    ['今月', `${fmtCompact.format(ccM.total)} トークン`],
    ['今月の出力', fmtCompact.format(ccM.output)],
    ['今月のセッション', `${ccM.sessions}`],
  ], 'PCのセッションログから毎朝集計');
  const ccSt = statusRows.find((r) => r.engine === 'claude-code');
  if (ccSt) {
    ccCard.append(rateBar('直近5時間の使用率', ccSt.primary_pct));
    ccCard.append(rateBar('週間枠の使用率', ccSt.secondary_pct));
  }
  cards.push(ccCard);

  const cxW = sum('codex', weekStart);
  const cxM = sum('codex', monthStart);
  const codexCard = creditsCard('ChatGPT・Codex', [
    ['今週', `${fmtCompact.format(cxW.total)} トークン`],
    ['今月', `${fmtCompact.format(cxM.total)} トークン`],
    ['今月の出力', fmtCompact.format(cxM.output)],
    ['今月のセッション', `${cxM.sessions}`],
  ], 'PCのCodexログから毎朝集計');
  const st = statusRows.find((r) => r.engine === 'codex');
  if (st) {
    codexCard.append(rateBar('直近5時間の使用率', st.primary_pct));
    codexCard.append(rateBar('週間枠の使用率', st.secondary_pct));
  }
  cards.push(codexCard);

  // OpenCode started on 2026-12-15. Keep the dated reading until sync arrives.
  const meiStart = '2026-12-15';
  const meiLatest = rows.reduce((d, r) =>
    r.engine === 'deepseek' && r.date >= meiStart && r.date > d ? r.date : d, '');
  const meiTotal = meiLatest ? sum('deepseek', meiStart).total : 20_276_271;
  cards.push(creditsCard('DeepSeek（メイ）', [
    ['使用量（累計）', '約' + fmtCompact.format(meiTotal) + ' トークン'],
  ], '無料版・残り上限は未公表（期間限定）｜OpenCode · ' +
    (meiLatest || meiStart) + ' 時点'));

  cards.push(creditsCard('Gemini', [], '無料枠・週次クォータ（上限未公表）'));
  cards.push(creditsCard('Grok', [], '無料枠'));
  cards.push(creditsCard('Manus', [['クレジット', '1,262']], '無料プラン・手動記録（2026-12-16時点）'));
  cards.push(creditsCard('Sakana AI', [], '無料枠・利用量制（上限未公表、24時間で回復）'));
  cards.push(creditsCard('ChatGPT Web（画像生成など）', [], '計測不可（APIで取得できないため）。目安は手動記録で管理'));

  grid.replaceChildren(...cards);
  const costs = $('#credits-costs');
  if (costs) {
    const MONTHLY_FIXED = 6500; // Claude Pro 約3,500円 + ChatGPT Plus 3,000円
    const months = Math.max(1, (now.getFullYear() - 2026) * 12 + (now.getMonth() + 1 - 12) + 1);
    costs.textContent = `固定費：今月 約${MONTHLY_FIXED.toLocaleString('ja-JP')}円（Claude Pro 約3,500円＋ChatGPT Plus 3,000円）／累積赤字 約${(MONTHLY_FIXED * months).toLocaleString('ja-JP')}円（2026年12月〜${months}か月分・収益はまだ0の投資フェーズ）`;
  }
  const upd = $('#credits-updated');
  if (upd) {
    const latest = rows.reduce((a, r) => (r.date > a ? r.date : a), '');
    upd.textContent = latest ? `集計: ${latest} まで` : 'まだ集計データがありません';
  }
}

/* ---------- 社員詳細（タップで開く） ---------- */
function openDetail(slug) {
  const e = buildEmployees().find((x) => x.slug === slug);
  if (!e) return;
  const overlay = $('#detail-overlay');
  const modal = overlay.querySelector('.modal');
  modal.dataset.status = e.status;
  const av = modal.querySelector('.detail-avatar');
  setAvatar(av, e.avatar, e.name);
  $('#detail-name').textContent = e.name;
  $('#detail-role').textContent = e.duties ? e.role + '（' + e.duties + '）' : e.role;
  const mbtiEl = $('#detail-mbti');
  mbtiEl.textContent = e.mbti || '';
  mbtiEl.hidden = !e.mbti;
  $('#detail-engine').textContent = engineKind(e.engine) === 'gemini' ? e.engine : ENGINE_NAMES[engineKind(e.engine)] || '';
  const pill = $('#detail-status');
  pill.textContent = STATUS_LABELS[e.status] || e.status;
  const pers = $('#detail-personality');
  pers.textContent = e.personality || '';
  pers.hidden = !e.personality;
  $('#detail-doing').textContent = String(e.doing || '').trim() || '—';
  const waitingText = displayName(String(e.waiting ?? '').trim());
  $('#detail-waiting').textContent = waitingText || '—';
  $('#detail-updated').textContent = e.updated ? `更新: ${formatTime(e.updated)}` : '';
  state.profileTrigger = document.activeElement;
  overlay.hidden = false;
  modal.scrollTop = 0;
  $('#detail-close').focus();
}
function closeDetail() {
  if ($('#detail-overlay').hidden) return;
  $('#detail-overlay').hidden = true;
  state.profileTrigger?.focus({ preventScroll: true });
  state.profileTrigger = null;
}
function setupDetail() {
  const staffGrid = $('#staff-grid');
  if (staffGrid) staffGrid.addEventListener('click', (ev) => {
    const card = ev.target.closest('.card');
    if (card && card.dataset.slug) openDetail(card.dataset.slug);
  });
  $('#org-members').addEventListener('click', (ev) => {
    const node = ev.target.closest('.org-member');
    if (node && node.dataset.slug) openDetail(node.dataset.slug);
  });
  $('#detail-close').addEventListener('click', closeDetail);
  $('#detail-overlay').addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) closeDetail();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closeDetail();
  });
}

function eventKey(ev) {
  if (ev.id !== undefined && ev.id !== null) return String(ev.id);
  return JSON.stringify(ev);
}
function eventTime(ev) {
  const t = new Date(pick(ev, EVENT_FIELDS.time) ?? 0).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/* ---------- 社長あてマーカー・添付の解析 ---------- */
/*
 * v3 で社長室タブは廃止し、社内SNSに一本化した。
 *   ROOM_MARKERS     … 旧・社長室の投稿に付いていたマーカー。既存投稿のために読み取りだけ残す
 *                      （表示時に取り除き、社内SNSのフィードに通常投稿として出す。新規投稿には付けない）
 *   DECISION_MARKERS … 判断が必要な報告。ホームの「要確認」に固定され、れつが返信すると外れる
 * 表示時はマーカーを取り除く。マーカーを変える場合はここだけ直せばよい（配列に足せば旧表記も読める）。
 */
const ROOM_MARKERS = ['【社長室】'];
const DECISION_MARKERS = ['【判断待ち】', '【要判断】'];

/* 添付：text 末尾の「📎 <URL>」行 */
const ATTACH_LINE_RE = /^\s*📎️?\s*(https?:\/\/\S+)\s*$/u;
const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'svg', 'bmp'];
const VIDEO_EXTS = ['mp4', 'webm', 'mov', 'm4v', 'ogv'];

function parseAttachment(url) {
  let name = '';
  let ext = '';
  try {
    const u = new URL(url);
    const seg = u.pathname.split('/').filter(Boolean).pop() || '';
    let base = seg;
    try { base = decodeURIComponent(seg); } catch (e) { /* noop */ }
    if (u.hash.length > 1) {
      try { name = decodeURIComponent(u.hash.slice(1)); } catch (e) { name = ''; }
    }
    // アップロード時に付けた先頭の識別子（英数字＋ハイフン）は表示しない
    if (!name) name = base.replace(/^[a-z0-9]{8,}-/, '') || base || u.hostname;
    const m = (base.match(/\.([A-Za-z0-9]{1,8})$/) || name.match(/\.([A-Za-z0-9]{1,8})$/));
    ext = m ? m[1].toLowerCase() : '';
  } catch (e) {
    name = url;
  }
  const kind = IMAGE_EXTS.includes(ext) ? 'image' : VIDEO_EXTS.includes(ext) ? 'video' : 'file';
  return { url, name, kind };
}

/** 投稿本文を解析：社長あて/判断マーカー・【タグ】・📎添付を取り出し、表示用の本文を返す */
const parsedCache = new WeakMap();
function employeeDoing(row) {
  return toolText(String(pick(row, EMPLOYEE_FIELDS.doing) ?? '')).replace(/\[gate:real-screen\]/g, '').trim();
}

function parseEvent(ev) {
  if (ev && typeof ev === 'object' && parsedCache.has(ev)) return parsedCache.get(ev);
  const raw = pick(ev, EVENT_FIELDS.message);
  let text = raw === undefined ? '' : (typeof raw === 'object' ? JSON.stringify(raw) : String(raw));
  let room = false;
  let decision = false;
  let channel = null; // 'consult' | 'dm' | 'pj'（スレッド起点マーカー）
  let recipient = null;
  const cm = text.replace(/^\s+/, '').match(/^【(相談|DM|PJ):([a-z0-9-]+)】\s*/);
  if (cm) {
    channel = cm[1] === '相談' ? 'consult' : cm[1] === 'DM' ? 'dm' : 'pj';
    recipient = cm[2];
    text = text.replace(/^\s+/, '').slice(cm[0].length);
  }
  text = toolText(text);
  const purposeMarker = /\n?\[(?:notice|record|周知|記録)\]/gi;
  const informational = purposeMarker.test(text);
  text = text.replace(purposeMarker, '');
  // task.py の機械マーカー（[task:NNN] 等。[ref:NNN] は再開時の紐付け用）は表示しない
  text = text.replace(/\n?\[(?:task|employee|dedupe|ref|gate):[^\]]*\]/g, '').replace(/\s+$/, '');
  for (let guard = 0; guard < 4; guard++) {
    const t = text.replace(/^\s+/, '');
    const d = DECISION_MARKERS.find((mk) => t.startsWith(mk));
    const r = d ? null : ROOM_MARKERS.find((mk) => t.startsWith(mk));
    if (!d && !r) break;
    text = t.slice((d || r).length);
    room = true;
    if (d) decision = true;
  }
  if (room) text = text.replace(/^\s+/, '');

  const attachments = [];
  const kept = [];
  for (const line of text.split('\n')) {
    const m = line.match(ATTACH_LINE_RE);
    if (m) attachments.push(parseAttachment(m[1]));
    else kept.push(line);
  }
  text = kept.join('\n').replace(/\s+$/, '');

  let tag = null;
  const mm = text.match(/^【([^】]{1,12})】/);
  if (mm) {
    tag = mm[1];
    text = text.replace(/^【[^】]{1,12}】\s*/, '');
  }
  const result = { room, decision, channel, recipient, tag, body: text, attachments, informational };
  if (ev && typeof ev === 'object') parsedCache.set(ev, result);
  return result;
}

/* 社内SNS: メッセージ先頭の【タグ】を抽出（受け渡し／依頼／相談／成果物 など） */
function eventTag(ev) {
  return parseEvent(ev).tag;
}
const TAG_CATEGORIES = {
  handoff: ['受け渡し'],
  request: ['依頼', '相談'],
  work: ['成果物'],
};
function eventMatchesFilter(ev) {
  if (state.timelineFilter === 'all') return true;
  if (state.timelineFilter === 'attach') return parseEvent(ev).attachments.length > 0;
  const tag = eventTag(ev);
  return tag !== null && (TAG_CATEGORIES[state.timelineFilter] || []).includes(tag);
}

/* イベント種別（内部コード）を画面用の言葉に置き換える。知らない英字コードは表示しない */
const KIND_LABELS = {
  start: '開始', started: '開始', task_start: '開始', task_started: '開始', begin: '開始',
  handoff: '受け渡し', hand_off: '受け渡し',
  done: '完了', complete: '完了', completed: '完了', finish: '完了', finished: '完了', task_done: '完了', task_completed: '完了',
  escalation: '相談', escalate: '相談', escalated: '相談',
  note: 'メモ', info: 'お知らせ', notice: 'お知らせ', update: '更新',
  status: '状態の変化', status_change: '状態の変化', status_changed: '状態の変化',
  deliverable: '成果物', report: '報告', request: '依頼',
};
function kindLabel(type) {
  const key = norm(type);
  if (KIND_LABELS[key]) return KIND_LABELS[key];
  if (/^[\x20-\x7E]*$/.test(String(type))) return ''; // 英数字だけの内部コードは出さない
  return String(type);
}

const MENTION_NAMES = ['全員', 'うらら', 'れつ', '結', '葉月', '文', '蒼', '彩', 'マリナ', '凪', '律', '匠', '実', 'ミンジュ', 'ディエゴ'];
/** メンション（@名前）を強調しながらテキストをDOMに展開する（XSS安全に textNode で構築） */
function appendRichText(el, text) {
  const re = new RegExp(`@(${MENTION_NAMES.join('|')})`, 'g');
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
    const s = document.createElement('span');
    s.className = 'mention';
    s.textContent = m[0];
    el.appendChild(s);
    last = m.index + m[0].length;
  }
  if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
}

/** 添付の描画：画像はプレビュー、動画はプレーヤー、それ以外はファイル名のリンク */
function renderAttachments(list) {
  const box = document.createElement('div');
  box.className = 'att-list';
  for (const a of list) {
    if (a.kind === 'image') {
      const link = document.createElement('a');
      link.className = 'att-img-link';
      link.href = a.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = a.name;
      const img = document.createElement('img');
      img.className = 'att-img';
      img.loading = 'lazy';
      img.alt = a.name;
      img.src = a.url;
      img.onerror = () => { link.classList.add('att-broken'); link.replaceChildren(iconSvg('image'), document.createTextNode(` ${a.name}`)); };
      link.appendChild(img);
      box.appendChild(link);
    } else if (a.kind === 'video') {
      const v = document.createElement('video');
      v.className = 'att-video';
      v.controls = true;
      v.preload = 'metadata';
      v.playsInline = true;
      v.src = a.url;
      v.title = a.name;
      box.appendChild(v);
    } else {
      const chip = document.createElement('a');
      chip.className = 'att-chip';
      chip.href = a.url;
      chip.target = '_blank';
      chip.rel = 'noopener noreferrer';
      chip.append(iconSvg('description'), document.createTextNode(a.name));
      chip.title = a.name;
      box.appendChild(chip);
    }
  }
  return box;
}

/**
 * 1件の投稿を描画する。
 */
function renderEventItem(ev, isNew) {
  const li = document.createElement('li');
  li.className = 'tl-item' + (isNew ? ' new' : '');
  li.dataset.key = eventKey(ev);
  const parsed = parseEvent(ev);

  const actorRaw = pick(ev, EVENT_FIELDS.actor);
  const actorKey = norm(actorRaw);
  const dbActorKey = norm(pick(state.employeeRows.get(String(actorRaw)) || {}, EMPLOYEE_FIELDS.key));
  const person = findPerson(actorRaw) || (actorKey && buildEmployees().find((employee) =>
    norm(employee.slug) === actorKey || norm(employee.name) === actorKey || norm(employee.slug) === dbActorKey));
  let actorName = 'システム';
  if (person) actorName = toolText(person.name);
  else if (actorRaw !== undefined) {
    const s = displayName(actorRaw);
    actorName = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) ? 'メンバー' : s; // 識別番号そのままは出さない
  }
  const tlAv = makeAvatar(person && person.avatar, actorName);
  const profileSlug = !hiddenSeats.has(person?.slug) ? person?.slug : null;
  const profileButton = () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'profile-trigger';
    button.setAttribute('aria-label', actorName + 'のプロフィールを開く');
    button.addEventListener('click', () => openDetail(profileSlug));
    return button;
  };
  if (profileSlug) {
    const face = profileButton();
    face.appendChild(tlAv);
    li.appendChild(face);
  } else {
    li.appendChild(tlAv);
  }

  const main = document.createElement('div');
  main.className = 'tl-main';
  const meta = document.createElement('div');
  meta.className = 'tl-meta';
  const actor = profileSlug ? profileButton() : document.createElement('span');
  actor.classList.add('tl-actor');
  actor.textContent = actorName;
  meta.appendChild(actor);

  const type = pick(ev, EVENT_FIELDS.type);
  const isMessage = type !== undefined && norm(type) === 'message';
  if (isMessage) li.classList.add('msg');
  const step = CASE_EVENT_LABELS[caseEventKind(ev)];
  if (step || (type !== undefined && !isMessage)) {
    const st = STATUS_ALIASES[norm(type)];
    const label = step || (st ? STATUS_LABELS[st] : kindLabel(type));
    if (label) {
      const t = document.createElement('span');
      t.className = 'tl-type';
      if (st) t.dataset.status = st;
      t.textContent = label;
      meta.appendChild(t);
    }
  }
  const tag = parsed.tag;
  if (tag) {
    const chip = document.createElement('span');
    chip.className = 'tl-chip';
    chip.textContent = tag;
    meta.appendChild(chip);
  }
  if (parsed.attachments.length) {
    const ac = document.createElement('span');
    ac.className = 'tl-att-count';
    ac.append(iconSvg('attach_file'), document.createTextNode(String(parsed.attachments.length)));
    ac.title = `添付 ${parsed.attachments.length}件`;
    meta.appendChild(ac);
  }
  const target = pick(ev, EVENT_FIELDS.target);
  if (target !== undefined && target !== actorRaw) {
    const tg = document.createElement('span');
    tg.textContent = `→ ${displayName(target)}`;
    meta.appendChild(tg);
  }
  const time = document.createElement('time');
  const rawTime = pick(ev, EVENT_FIELDS.time);
  if (rawTime) time.dateTime = String(rawTime);
  time.textContent = formatTime(rawTime);
  meta.appendChild(time);

  main.appendChild(meta);
  const msgText = parsed.body;
  if (msgText || !parsed.attachments.length) {
    const msg = document.createElement('p');
    msg.className = 'tl-message';
    if (isMessage) appendRichText(msg, msgText);
    else msg.textContent = msgText;
    main.appendChild(msg);
  }
  if (parsed.attachments.length) main.appendChild(renderAttachments(parsed.attachments));

  li.appendChild(main);
  return li;
}


/* ---------- 相談・DMタブ（用件別スレッド） ----------
 * 起点投稿のマーカーで判定する（列追加なし）:
 *   【相談:yui】… 結との相談。承認（じゃあ進めて）まで担当は起動しない
 *   【DM:takumi】… 匠へのDM。共有SNSには表示しない（表示分離）
 * 返信は parent_id=起点ID。割当・進捗・成果も同じスレッドに戻る。
 */
const CHAT_PARTNERS = {
  yui: { name: '結', label: '結（案の相談）', avatar: 'assets/avatars/09-yui-final-20261211.svg' },
  takumi: { name: '旧開発担当', label: '旧開発担当（DM）', avatar: '' },
};
function markedRootOf(ev, byKey) {
  let cur = ev;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    if (parseEvent(cur).channel) return cur;
    const pid = pick(cur, EVENT_FIELDS.parent);
    if (pid === undefined || pid === null) return null;
    cur = byKey.get(String(pid)) || null;
  }
  return null;
}
function chatRootOf(ev, byKey) {
  let cur = ev;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const channel = parseEvent(cur).channel;
    if (channel === 'consult' || channel === 'dm') return cur;
    cur = byKey.get(String(pick(cur, EVENT_FIELDS.parent)));
  }
  return null;
}
function pjRootOf(ev, byKey) {
  const root = markedRootOf(ev, byKey);
  return root && parseEvent(root).channel === 'pj' ? root : null;
}
/* ---------- 既読・処理中の可視化 ----------
 * スレッドの最後の投稿が社長のもので、まだ返信が無い間だけ表示する。
 * 返信イベントが届けば再描画で自然に消える。 */
function awaitingReply(members) {
  if (!members || !members.length) return null;
  const sorted = members.slice().sort((a, b) => eventTime(a) - eventTime(b) || Number(eventKey(a)) - Number(eventKey(b)));
  const last = sorted[sorted.length - 1];
  if (!isFromRetsu(last)) return null;
  const ageMs = Date.now() - eventTime(last);
  if (ageMs > 30 * 60 * 1000) return null; // 古い未返信は処理中表示にしない
  return last;
}
function waitingIndicator(sinceEv, partnerName) {
  const el = document.createElement('div');
  el.className = 'waiting-indicator';
  el.dataset.waitingSince = String(eventTime(sinceEv));
  el.dataset.waitingName = partnerName || '';
  el.setAttribute('role', 'status');
  updateWaitingIndicator(el);
  return el;
}
function updateWaitingIndicator(el) {
  const since = Number(el.dataset.waitingSince || 0);
  const sec = Math.max(0, Math.floor((Date.now() - since) / 1000));
  const name = el.dataset.waitingName || '相手';
  const elapsed = sec < 60 ? `${sec}秒` : `${Math.floor(sec / 60)}分${sec % 60}秒`;
  const msg = sec < 20
    ? `受け付けました。${name}に届いています…（${elapsed}）`
    : sec < 600
      ? `受け付けました。${name}が考えています…（${elapsed}）`
      : `受け付けていますが、返信が遅れています（${elapsed}）。続く場合は窓口に伝えてください`;
  el.replaceChildren(iconSvg('check'), document.createTextNode(` ${msg}`));
}
setInterval(() => {
  document.querySelectorAll('.waiting-indicator').forEach(updateWaitingIndicator);
}, 1000);
function threadRootIn(ev, byKey) {
  let cur = ev;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const pid = pick(cur, EVENT_FIELDS.parent);
    if (pid === undefined || pid === null) return cur;
    const parent = byKey.get(String(pid));
    if (!parent || parent === cur) return cur;
    cur = parent;
  }
  return cur;
}
const MEETING_TAGS = new Set(['朝会', '週次会議', '臨時会議', '会議', '議事録']);
function isSharedEvent(ev, byKey) {
  if (chatRootOf(ev, byKey)) return false;
  const root = threadRootIn(ev, byKey);
  return !!root && pick(root, EVENT_FIELDS.parent) == null
    && !MEETING_TAGS.has(eventTag(root))
    && !/^(?:meeting|meeting_minutes|minutes)$/.test(norm(pick(root, EVENT_FIELDS.type)));
}
function buildSnsThreads() {
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  const threads = new Map();
  for (const ev of state.events) {
    if (!isSharedEvent(ev, byKey)) continue;
    const root = threadRootIn(ev, byKey);
    const rk = eventKey(root);
    if (!threads.has(rk)) threads.set(rk, { key: rk, root, members: [] });
    threads.get(rk).members.push(ev);
  }
  const list = [...threads.values()];
  for (const t of list) {
    t.members.sort(compareEvents);
    t.lastAt = eventTime(t.members.at(-1));
  }
  return list.sort((a, b) => b.lastAt - a.lastAt);
}

const LIFE_ALIASES = {
  start: 'start', started: 'start', task_start: 'start', task_started: 'start', begin: 'start',
  progress: 'progress', task_progress: 'progress',
  done: 'done', complete: 'done', completed: 'done', finish: 'done', finished: 'done', task_done: 'done', task_completed: 'done',
  blocked: 'blocked', task_blocked: 'blocked', wait: 'wait', task_wait: 'wait',
};
function lifeKind(ev) {
  return LIFE_ALIASES[norm(pick(ev, EVENT_FIELDS.type))] || null;
}
function eventMeta(ev) {
  let m = ev && ev.meta;
  if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = null; } }
  return m && typeof m === 'object' ? m : {};
}
const CASE_STATES = {
  start: { label: '作業中', cls: 'working' },
  progress: { label: '作業中', cls: 'working' },
  blocked: { label: '要確認', cls: 'blocked' },
  wait: { label: '要確認', cls: 'blocked' },
  done: { label: '完了', cls: 'idle' },
  decision: { label: '判断待ち', cls: 'waiting' },
};
const CASE_EVENT_LABELS = { start: '開始', progress: '進捗', blocked: 'ブロック', wait: '待ち', done: '完了', decision: '判断依頼' };

function compareEvents(a, b) {
  return eventTime(a) - eventTime(b) || eventKey(a).localeCompare(eventKey(b), 'en', { numeric: true });
}

function caseEventKind(ev) {
  const parsed = parseEvent(ev);
  const life = lifeKind(ev);
  // 判断フロー381は依頼・再確認・影響通知を wait（保存時は blocked）で記録する。
  const text = parsed.tag === '事務連絡' ? '【事務連絡】' + parsed.body : parsed.body;
  const decisionWait = ['wait', 'blocked'].includes(life)
    && /^【事務連絡】(?:社長、判断をお願いします（依頼コード |依頼コード |.+は個別の判断待ちです)/.test(text.replace(/^【待ち】\s*/, ''));
  if (parsed.decision || decisionWait) return 'decision';
  if (life === 'blocked' && parsed.tag === '待ち') return 'wait';
  return life;
}

function threadStateLabel(t) {
  const root = t.root;
  const rootKind = norm(pick(root, EVENT_FIELDS.type));
  const record = parseEvent(root).informational || /^(?:task_)?(?:notice|record|report)$/.test(rootKind);
  let current = { label: record ? '記録' : '進行中', cls: record ? 'idle' : 'working', event: root };
  let beforeDecision = current;
  for (const ev of t.members) {
    const kind = caseEventKind(ev);
    if (kind) {
      if (current.label !== CASE_STATES.decision.label) beforeDecision = current;
      current = { ...CASE_STATES[kind], event: ev };
    } else if (current.label === CASE_STATES.decision.label && isFromRetsu(ev) && parseEvent(current.event).decision) {
      // 旧来の判断マーカー付き依頼は社長の返信で解消する。自動判断フローは後続の状態記録を使う。
      const parent = pick(ev, EVENT_FIELDS.parent);
      const request = current.event;
      const requestParent = pick(request, EVENT_FIELDS.parent);
      if (parent != null && (String(parent) === eventKey(request) || String(parent) === String(requestParent))) {
        current = { ...beforeDecision, event: ev };
      }
    }
  }
  return current;
}

function buildCases(threads) {
  const threadOf = new Map();
  for (const t of threads) for (const ev of t.members) threadOf.set(eventKey(ev), t);
  const unsharedIds = new Set(state.events.map(eventKey).filter((key) => !threadOf.has(key)));
  const ownersByTask = new Map();
  const parents = new Map();
  function representative(t) {
    let root = t;
    while (parents.has(root)) root = parents.get(root);
    while (parents.has(t) && parents.get(t) !== root) {
      const next = parents.get(t);
      parents.set(t, root);
      t = next;
    }
    return root;
  }
  function join(a, b) {
    if (!b) return;
    a = representative(a);
    b = representative(b);
    if (a === b) return;
    if (compareEvents(a.root, b.root) <= 0) parents.set(b, a);
    else parents.set(a, b);
  }

  // task:N は開始イベントIDか、複数イベントが共有するタスクID。
  // ref:N は既知のイベントまたはタスクIDへの参照として解決する。
  const references = [];
  for (const t of threads) {
    for (const ev of t.members) {
      const raw = String(pick(ev, EVENT_FIELDS.message) ?? '');
      const meta = eventMeta(ev);
      const taskIds = [...raw.matchAll(/\[task:(\d+)\]/g)].map((match) => match[1]);
      taskIds.push(ev.task_id, meta.task_id);
      for (const id of taskIds.map(String)) {
        if (!/^\d+$/.test(id) || unsharedIds.has(id)) continue;
        join(t, threadOf.get(id));
        join(t, ownersByTask.get(id));
        ownersByTask.set(id, t);
      }
      const refIds = [...raw.matchAll(/\[ref:(\d+)\]/g)].map((match) => match[1]);
      references.push([t, [...refIds, meta.ref_event, meta.root_id]]);
    }
  }
  for (const [t, ids] of references) {
    for (const id of ids.map(String)) {
      if (!/^\d+$/.test(id) || unsharedIds.has(id)) continue;
      join(t, threadOf.get(id) || ownersByTask.get(id));
    }
  }

  const cases = new Map();
  for (const t of threads) {
    const { key, root } = representative(t);
    if (!cases.has(key)) cases.set(key, { key, root, members: [] });
    cases.get(key).members.push(...t.members);
  }
  for (const t of cases.values()) {
    t.members.sort(compareEvents);
    t.status = threadStateLabel(t);
    t.title = caseTitle(t);
  }
  return [...cases.values()].sort((a, b) => compareEvents(b.status.event, a.status.event));
}

function caseTitle(t) {
  for (const ev of [t.root, ...t.members.filter((ev) => ev !== t.root)]) {
    for (const line of parseEvent(ev).body.split('\n')) {
      const title = line.trim().replace(/^(?:【[^】]+】\s*)+/, '')
        .replace(/\s*[（(](?:[^()（）\s]+\.[a-z\d]{1,8}|\d{4}-\d\d-\d\d [\d:]+)[)）].*$/i, '');
      if (!title || title.startsWith('。') || /^(?:https?:\/\/\S+|[`'「]?[^\s]+\.[a-z\d]{1,8}[`'」]?)$/i.test(title)) continue;
      const firstSentence = title.split('。')[0];
      const chars = [...firstSentence];
      return chars.length > 46 ? chars.slice(0, 46).join('') + '…' : firstSentence;
    }
  }
  return '案件 #' + t.key;
}

function renderCaseHistory(t, newKeys = new Set()) {
  const history = document.createElement('div');
  history.className = 'case-history';
  const start = t.members.find((ev) => lifeKind(ev) === 'start' && eventTime(ev));
  const summary = document.createElement('p');
  summary.className = 'muted small case-start';
  summary.append('開始時刻 ');
  if (start) {
    const time = document.createElement('time');
    time.dateTime = String(pick(start, EVENT_FIELDS.time) || '');
    time.textContent = formatTime(eventTime(start));
    summary.append(time);
  } else summary.append('記録なし');
  const list = document.createElement('ol');
  list.className = 'timeline sns thread-members';
  list.replaceChildren(...t.members.map((ev) => renderEventItem(ev, newKeys.has(eventKey(ev)))));
  history.append(summary, list);
  return history;
}

function renderTimeline(newKeys = new Set()) {
  const ol = $('#timeline');
  const focusKey = document.activeElement?.matches('#timeline .thread-summary-link')
    ? document.activeElement.closest('.thread-card').dataset.thread : null;
  const shared = buildSnsThreads();
  const cases = buildCases(shared);
  const threads = cases.filter((t) => state.timelineFilter === 'all' || t.members.some((e) => eventMatchesFilter(e)));
  ol.replaceChildren(...threads.map((t) => renderThreadSummary(t, newKeys)));
  if (focusKey) ol.querySelector('[data-thread="' + cssKey(focusKey) + '"] .thread-summary-link')?.focus({ preventScroll: true });
  $('#timeline-empty').hidden = threads.length > 0;
  $('#timeline-empty').textContent = state.timelineFilter === 'all' ? 'まだイベントはありません。' : 'この種類の投稿はまだありません。';
  if (state.officePage === 'schedule') renderCalendar();
  renderPending(cases);
  if ($('#thread-dialog').open) renderOpenThread(cases, newKeys);
  renderProjects();
}

/* ---------- 判断待ち（ホームの要確認） ---------- */
function isFromRetsu(ev) {
  const p = findPerson(pick(ev, EVENT_FIELDS.actor));
  return !!p && p.slug === 'retsu';
}

function renderPending(threads) {
  const pending = threads.filter((t) => ['waiting', 'blocked'].includes(t.status.cls));
  const list = $('#pending-list');
  list.replaceChildren(...pending.map((t) => {
    const li = document.createElement('li');
    const title = t.status.label + ' · ' + t.title;
    li.append(officeButton(title, () => revealCase(t)));
    return li;
  }));
  if (!pending.length) {
    const li = document.createElement('li');
    li.className = 'muted small';
    li.textContent = '確認が必要な案件はありません。';
    list.append(li);
  }
  $('#pending-count').textContent = `${pending.length}件`;
  const badge = $('#pending-badge');
  badge.textContent = pending.length;
  badge.hidden = pending.length === 0;
  const label = '判断待ち・要確認' + (pending.length ? ' ' + pending.length + '件' : '');
  $('#office-pending').setAttribute('aria-label', label);
  $('#office-pending').title = label;
}

const CAL_TZ = 'Asia/Tokyo';
const CAL_WD = ['日', '月', '火', '水', '木', '金', '土'];
const CAL_KINDS = {
  publish: { label: '投稿・公開' },
  slot:    { label: '枠' },
};
/* B. 確認済みの個別公開・投稿予定（静的データ）。asOf 2026-12-11。
 *    出所: 社長からの task 371 指示に記載の公開予約一覧（いきもの雑学＝YouTube Studio の予約、切り抜き＝ep02 の予約）。
 *    追加・変更はこの配列を書き換える（date は JST、time は HH:MM）。 */
const CAL_PUBLISH_AS_OF = '2026-12-11';
const CAL_PUBLISH = [
  { date: '2026-12-11', time: '18:00', title: 'いきもの雑学 第8話ホッキョクグマ 公開予約' },
  { date: '2026-12-11', time: '19:00', title: 'いきもの雑学 第6話ハチドリ 公開予約' },
  { date: '2026-12-12', time: '19:00', title: 'いきもの雑学 第7話カエル 公開予約' },
  { date: '2026-12-12', time: '19:00', title: '切り抜き「ちょきちょきザウルス」ep02 横動画 公開予約', slotId: 'clip-long' },
];
/* C. 定例投稿枠（確定した個別予約ではない。ストック・承認状況で変わり得る）。出所: プロジェクト記録 asOf 2026-12-11。
 *    asOf より前には生成しない。個別予約（B）で同じ枠（slotId）が埋まっている日は枠を出さない。
 *    いきもの雑学は固定時刻が確認できないため枠を生成しない。 */
const CAL_SLOTS_AS_OF = '2026-12-11';
const CAL_SLOTS = [
  { id: 'mbti', weekdays: [0, 1, 2, 3, 4, 5, 6], time: '19:00', title: 'MBTI「ふわっと16タイプ生活」投稿枠' },
  { id: 'clip-shorts', weekdays: [1, 3, 5], time: '19:00', title: '切り抜き Shorts 投稿枠' },
  { id: 'clip-long', weekdays: [6], time: '19:00', title: '切り抜き 横動画 投稿枠' },
];

const calFmt = new Intl.DateTimeFormat('en-CA', { timeZone: CAL_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/* 時刻（Date/ISO文字列/ms）→ JST の { key:'YYYY-MM-DD', hm:'HH:MM' } */
function calJst(v) {
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  const p = {};
  for (const x of calFmt.formatToParts(d)) p[x.type] = x.value;
  return { key: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}
function calTodayKey() { return calJst(new Date()).key; }
function calParse(key) { const [y, m, d] = key.split('-').map(Number); return { y, m, d }; }
function calKeyOf(y, m, d) { // m は 1始まり。範囲外は Date.UTC で正規化（月跨ぎ・年跨ぎ）
  const t = new Date(Date.UTC(y, m - 1, d));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}
function calAddDays(key, n) { const { y, m, d } = calParse(key); return calKeyOf(y, m, d + n); }
function calWeekday(key) { const { y, m, d } = calParse(key); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
function calWeekStart(key) { return calAddDays(key, -((calWeekday(key) + 6) % 7)); } // 月曜始まり
function calDaysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function calAddMonths(key, n) { // 月末は丸める（1/31 → 2/28）
  const { y, m, d } = calParse(key);
  const first = calParse(calKeyOf(y, m + n, 1));
  return calKeyOf(first.y, first.m, Math.min(d, calDaysInMonth(first.y, first.m)));
}
/* 月表示のグリッド（月曜始まり。前後月の日付も含めて週単位） */
function calMonthGrid(key) {
  const { y, m } = calParse(key);
  const first = calKeyOf(y, m, 1);
  const last = calKeyOf(y, m, calDaysInMonth(y, m));
  const start = calWeekStart(first);
  const end = calAddDays(calWeekStart(last), 6);
  const days = [];
  for (let k = start; k <= end; k = calAddDays(k, 1)) days.push(k);
  return days;
}
function calLabel(key, withWd = true) {
  const { m, d } = calParse(key);
  return `${m}月${d}日${withWd ? `(${CAL_WD[calWeekday(key)]})` : ''}`;
}

/* その日の予定（B〜C）。時刻順 */
function calPlannedFor(key) {
  const wd = calWeekday(key);
  const out = [];
  const taken = new Set();
  for (const p of CAL_PUBLISH) {
    if (p.date !== key) continue;
    if (p.slotId) taken.add(p.slotId);
    out.push({ kind: 'publish', time: p.time, title: p.title, note: `確認済みの予約（asOf ${CAL_PUBLISH_AS_OF}）` });
  }
  if (key >= CAL_SLOTS_AS_OF) {
    for (const s of CAL_SLOTS) {
      if (s.weekdays.includes(wd) && !taken.has(s.id)) out.push({ kind: 'slot', time: s.time, title: s.title, note: '定例の枠（確定予約ではありません。ストック・承認状況で変わり得ます）' });
    }
  }
  const rank = { publish: 1, slot: 2 };
  return out.sort((a, b) => a.time.localeCompare(b.time) || rank[a.kind] - rank[b.kind]);
}
function calVisiblePlanned(key) {
  const off = state.cal.hidden;
  return calPlannedFor(key).filter((it) => !off.has(it.kind));
}
/* その日の実績（取得済み company_events から。タスク開始/完了） */
function calRecordsFor(key) {
  const out = [];
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  for (const ev of state.events) {
    if (!isSharedEvent(ev, byKey)) continue;
    const j = calJst(pick(ev, EVENT_FIELDS.time));
    if (!j || j.key !== key) continue;
    const life = lifeKind(ev);
    if (life !== 'start' && life !== 'done') continue;
    const body = (parseEvent(ev).body || '').split('\n').map((s) => s.trim()).find(Boolean) || '';
    out.push({
      hm: j.hm, at: eventTime(ev), key: eventKey(ev),
      kind: life,
      label: (life === 'start' ? 'タスク開始' : 'タスク完了'),
      who: sideActorName(ev),
      text: body.length > 80 ? `${body.slice(0, 80)}…` : body,
    });
  }
  return out.sort((a, b) => a.at - b.at);
}

function calItemEl(it, compact) {
  const el = document.createElement(compact ? 'span' : 'li');
  el.className = `cal-item cal-k-${it.kind}`;
  el.title = `${it.time}${it.approx ? '頃' : ''} ${it.title}`;
  const t = document.createElement('span');
  t.className = 'cal-item-time';
  t.textContent = it.time;
  const n = document.createElement('span');
  n.className = 'cal-item-title';
  n.textContent = it.title;
  const mark = document.createElement('span');
  mark.className = 'cal-swatch';
  mark.setAttribute('aria-hidden', 'true');
  el.append(mark, t, n);
  return el;
}
function calSelect(key) {
  state.cal.selected = key;
  renderCalendar();
}
function calDayCell(key, opts) {
  const { today, monthOf, maxItems } = opts;
  const items = calVisiblePlanned(key);
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'cal-cell';
  cell.dataset.date = key;
  if (key === today) cell.classList.add('is-today');
  if (key === state.cal.selected) { cell.classList.add('is-selected'); cell.setAttribute('aria-pressed', 'true'); } else cell.setAttribute('aria-pressed', 'false');
  if (monthOf && calParse(key).m !== monthOf) cell.classList.add('is-other');
  const wd = calWeekday(key);
  if (wd === 0) cell.classList.add('is-sun');
  if (wd === 6) cell.classList.add('is-sat');
  cell.dataset.date = key;
  cell.setAttribute('aria-label', `${calLabel(key)}${key === today ? '（今日）' : ''} 予定${items.length}件`);
  const head = document.createElement('span');
  head.className = 'cal-date';
  const num = document.createElement('span');
  num.className = 'cal-num';
  num.textContent = String(calParse(key).d);
  head.appendChild(num);
  if (opts.showWd) {
    const w = document.createElement('span');
    w.className = 'cal-wd';
    w.textContent = CAL_WD[wd];
    head.prepend(w);
  }
  cell.appendChild(head);
  const box = document.createElement('span');
  box.className = 'cal-items';
  const shown = maxItems ? items.slice(0, maxItems) : items;
  for (const it of shown) box.appendChild(calItemEl(it, true));
  if (items.length > shown.length) {
    const more = document.createElement('span');
    more.className = 'cal-more';
    more.textContent = `ほか${items.length - shown.length}件`;
    box.appendChild(more);
  }
  if (!items.length && opts.emptyText) {
    const e = document.createElement('span');
    e.className = 'cal-none muted';
    e.textContent = opts.emptyText;
    box.appendChild(e);
  }
  cell.appendChild(box);
  cell.addEventListener('click', () => calSelect(key));
  return cell;
}
function renderCalendar() {
  const root = $('#cal-grid-wrap');
  if (!root || !state.cal) return;
  try {
    const today = calTodayKey();
    if (!state.cal.selected) state.cal.selected = today;
    const sel = state.cal.selected;
    const view = state.cal.view;
    // 見出し・切替ボタン
    const title = $('#cal-title');
    if (title) {
      if (view === 'month') { const { y, m } = calParse(sel); title.textContent = `${y}年${m}月`; }
      else {
        const s = calWeekStart(sel); const e = calAddDays(s, 6);
        const ps = calParse(s); const pe = calParse(e);
        title.textContent = `${ps.y}年${ps.m}月${ps.d}日〜${pe.y !== ps.y ? `${pe.y}年` : ''}${pe.m !== ps.m ? `${pe.m}月` : ''}${pe.d}日`;
      }
    }
    for (const b of document.querySelectorAll('#cal-view-switch button[data-view]')) {
      const on = b.dataset.view === view;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    }
    for (const b of document.querySelectorAll('#cal-legend button[data-kind]')) {
      const on = !state.cal.hidden.has(b.dataset.kind);
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-off', !on);
    }
    // グリッド
    const grid = document.createElement('div');
    grid.className = `cal-grid cal-${view}`;
    const head = document.createElement('div');
    head.className = 'cal-weekhead';
    head.setAttribute('aria-hidden', 'true');
    for (const w of [1, 2, 3, 4, 5, 6, 0]) {
      const s = document.createElement('span');
      s.textContent = CAL_WD[w];
      if (w === 0) s.className = 'is-sun';
      if (w === 6) s.className = 'is-sat';
      head.appendChild(s);
    }
    if (view === 'month') {
      grid.appendChild(head);
      const body = document.createElement('div');
      body.className = 'cal-body';
      const monthOf = calParse(sel).m;
      for (const k of calMonthGrid(sel)) body.appendChild(calDayCell(k, { today, monthOf, maxItems: 3 }));
      grid.appendChild(body);
    } else {
      const body = document.createElement('div');
      body.className = 'cal-body';
      const s = calWeekStart(sel);
      for (let i = 0; i < 7; i++) body.appendChild(calDayCell(calAddDays(s, i), { today, showWd: true, emptyText: '予定なし' }));
      grid.appendChild(body);
    }
    $('#cal-grid-wrap').replaceChildren(grid);
    renderCalendarDay(sel, today);
  } catch (e) {
    console.warn('[calendar] render', e && e.message);
    const wrap = $('#cal-grid-wrap');
    if (wrap) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'カレンダーを表示できませんでした（ほかのタブはそのまま使えます）'; wrap.replaceChildren(p); }
  }
}
function renderCalendarDay(key, today) {
  const h = $('#cal-day-title');
  if (h) h.textContent = `${calLabel(key)}${key === today ? '（今日）' : ''}の予定`;
  const list = $('#cal-day-list');
  const planned = calVisiblePlanned(key);
  list.replaceChildren(...planned.map((it) => {
    const li = document.createElement('li');
    li.className = `cal-detail cal-k-${it.kind}`;
    const t = document.createElement('span');
    t.className = 'cal-detail-time';
    t.textContent = `${it.time}${it.approx ? '頃' : ''}`;
    const chip = document.createElement('span');
    chip.className = 'cal-chip';
    chip.textContent = CAL_KINDS[it.kind].label;
    const main = document.createElement('span');
    main.className = 'cal-detail-main';
    const ttl = document.createElement('span');
    ttl.className = 'cal-detail-title';
    ttl.textContent = it.title;
    const note = document.createElement('span');
    note.className = 'cal-detail-note muted small';
    note.textContent = it.note;
    main.append(ttl, note);
    li.append(t, chip, main);
    return li;
  }));
  const empty = $('#cal-day-empty');
  if (empty) empty.hidden = planned.length > 0;
  // 実績（記録）
  const recs = calRecordsFor(key);
  const rl = $('#cal-rec-list');
  rl.replaceChildren(...recs.map((r) => {
    const li = document.createElement('li');
    li.className = `cal-detail cal-rec cal-r-${r.kind}`;
    const t = document.createElement('span');
    t.className = 'cal-detail-time';
    t.textContent = r.hm;
    const chip = document.createElement('span');
    chip.className = 'cal-chip';
    chip.textContent = r.label;
    const main = document.createElement('span');
    main.className = 'cal-detail-main';
    const ttl = document.createElement('span');
    ttl.className = 'cal-detail-title';
    ttl.textContent = r.text || '（本文なし）';
    const who = document.createElement('span');
    who.className = 'cal-detail-note muted small';
    who.textContent = `担当: ${r.who || '不明'}`;
    main.append(ttl, who);
    li.append(t, chip, main);
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'btn btn-ghost cal-go';
    go.textContent = '案件詳細';
    go.addEventListener('click', () => {
      gotoSnsThread(r.key);
    });
    li.appendChild(go);
    return li;
  }));
  const re = $('#cal-rec-empty');
  re.hidden = recs.length > 0;
  const oldest = state.events.at(-1);
  const firstDay = oldest && calJst(pick(oldest, EVENT_FIELDS.time))?.key;
  re.textContent = state.events.length >= EVENTS_LIMIT && firstDay && key < firstDay
    ? '記録の取得範囲外です。' : 'この日の記録はありません。';
}
function calMove(dir) {
  const sel = state.cal.selected || calTodayKey();
  state.cal.selected = state.cal.view === 'month' ? calAddMonths(sel, dir) : calAddDays(sel, dir * 7);
  renderCalendar();
}
function setupCalendar() {
  state.cal = { view: 'month', selected: null, hidden: new Set() };
  try { const v = localStorage.getItem('office-cal-view'); if (v === 'week' || v === 'month') state.cal.view = v; } catch (e) { /* noop */ }
  const on = (sel, fn) => { const el = $(sel); if (el) el.addEventListener('click', fn); };
  on('#cal-prev', () => calMove(-1));
  on('#cal-next', () => calMove(1));
  on('#cal-today', () => { state.cal.selected = calTodayKey(); renderCalendar(); });
  on('#cal-view-switch', (ev) => {
    const b = ev.target.closest('button[data-view]');
    if (!b) return;
    state.cal.view = b.dataset.view;
    try { localStorage.setItem('office-cal-view', state.cal.view); } catch (e) { /* noop */ }
    renderCalendar();
  });
  on('#cal-legend', (ev) => {
    const b = ev.target.closest('button[data-kind]');
    if (!b) return;
    const k = b.dataset.kind;
    if (state.cal.hidden.has(k)) state.cal.hidden.delete(k); else state.cal.hidden.add(k);
    renderCalendar();
  });
}
function gotoCalendarDate(key) {
  state.cal.selected = key;
  showOfficePage('schedule');
  afterPaint(() => navScrollTo($('#cal-day')));
}
function setupTimelineFilter() {
  const bar = $('#tl-filters');
  if (!bar) return;
  bar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-filter]');
    if (!btn) return;
    state.timelineFilter = btn.dataset.filter;
    for (const b of bar.querySelectorAll('button')) b.classList.toggle('active', b === btn);
    renderTimeline();
  });
}

/* ---------- データ取得 ---------- */
let sb = null;
const RESUME_REFRESH_INTERVAL = 30_000;
let activeRefresh = null;
let lastRefreshAttempt = -Infinity;

/** 画面には分かりやすい文だけを出し、技術的な詳細はコンソールとツールチップに回す */
function showDataError(msg, detail) {
  const el = $('#data-error');
  el.textContent = msg || '';
  el.title = detail || '';
  el.hidden = !msg;
  if (detail) console.warn('[data]', detail);
}

async function loadAll(refresh) {
  const [emp, evs] = await Promise.all([
    sb.from(EMPLOYEES_TABLE).select('*'),
    sb.from(EVENTS_TABLE).select('*').order(EVENT_FIELDS.time[0], { ascending: false }).limit(EVENTS_LIMIT),
  ]);

  const errors = [];
  if (emp.error) errors.push(`${EMPLOYEES_TABLE}: ${emp.error.message}`);
  let events = evs.data;
  if (evs.error) {
    // created_at 列が無い場合は並び替え無しで取り直し、クライアント側で並べる
    const retry = await sb.from(EVENTS_TABLE).select('*').limit(EVENTS_LIMIT * 5);
    if (retry.error) { errors.push(`${EVENTS_TABLE}: ${evs.error.message}`); events = null; }
    else events = retry.data;
  }
  if (activeRefresh !== refresh) return false;

  if (!emp.error) {
    state.employeeRows = new Map();
    for (const row of emp.data) {
      const id = rowId(row);
      if (id) state.employeeRows.set(id, row);
    }
  }
  if (events) {
    state.events = [...events].sort((a, b) => eventTime(b) - eventTime(a)).slice(0, EVENTS_LIMIT);
    state.eventIds = new Set(state.events.map(eventKey));
  }

  showDataError(errors.length ? '一部のデータを読み込めませんでした。時間をおいて再読み込みしてください。続く場合は窓口に伝えてください。' : '', errors.join(' / '));
  renderEmployees();
  renderTimeline();
  loadCredits().catch((error) => console.warn('[credits]', error));
  state.firstLoadDone = true;
  return errors.length === 0;
}

function setRefreshBusy(busy) {
  const button = $('#refresh-btn');
  button.disabled = busy;
  button.setAttribute('aria-busy', String(busy));
}

async function refreshOffice(source) {
  if (source === 'manual' || source === 'enter') void renderMetrics();
  if (!state.userId) return;
  if (activeRefresh) {
    if (source === 'reconnect') activeRefresh.reconnect = true;
    return;
  }
  if (source === 'resume' && performance.now() - lastRefreshAttempt < RESUME_REFRESH_INTERVAL) return;
  if (source === 'resume') void renderMetrics();

  const refresh = { changes: [], reconnect: false };
  activeRefresh = refresh;
  setRefreshBusy(true);
  try {
    if (await loadAll(refresh) && activeRefresh === refresh) {
      officeFetchedAt = new Date();
      renderFreshness();
    }
  } catch (error) {
    if (activeRefresh === refresh) {
      showDataError('データを読み込めませんでした。時間をおいて再読み込みしてください。', error.message);
    }
  } finally {
    if (activeRefresh === refresh) {
      activeRefresh = null;
      lastRefreshAttempt = performance.now();
      setRefreshBusy(false);
      // 取得中に届いた差分もスナップショット反映後に適用する。
      for (const [handler, payload] of refresh.changes) handler(payload);
      if (refresh.reconnect) void refreshOffice('reconnect');
    }
  }
}

function applyOfficeChange(handler, payload) {
  if (activeRefresh) activeRefresh.changes.push([handler, payload]);
  else handler(payload);
}

function setupOfficeRefresh() {
  const resume = () => {
    if (!state.userId || document.visibilityState !== 'visible') return;
    if (navigator.onLine === false || sb.realtime?.isConnected() === false) markRealtimeInterrupted();
    void refreshOffice('resume');
  };
  $('#refresh-btn').addEventListener('click', () => void refreshOffice('manual'));
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('focus', resume);
  window.addEventListener('offline', markRealtimeInterrupted);
}

function markRealtimeInterrupted() {
  if (state.channel && $('#rt-status').dataset.state !== 'off') setRtStatus('error');
}

function setRtStatus(s) {
  const el = $('#rt-status');
  const labels = { off: '未接続', connecting: '接続中…', live: 'リアルタイム', error: '再接続待ち' };
  el.dataset.state = s;
  el.title = labels[s] || s;
  el.setAttribute('aria-label', el.title);
  el.querySelector('.rt-label').textContent = el.title;
}

function handleEmployeeChange(payload) {
  if (payload.eventType === 'DELETE') {
    const id = rowId(payload.old);
    if (id) state.employeeRows.delete(id);
    renderEmployees();
    return;
  }
  const row = payload.new;
  const id = rowId(row);
  if (!id) return;
  // UPDATE で一部列しか来ないケースに備えて既存行とマージ
  state.employeeRows.set(id, { ...(state.employeeRows.get(id) || {}), ...row });
  const person = rosterForRow(row);
  renderEmployees(person ? person.slug : String(pick(row, EMPLOYEE_FIELDS.key) ?? id));
}

function handleEventChange(payload) {
  if (payload.eventType === 'DELETE') {
    const key = payload.old && payload.old.id !== undefined ? String(payload.old.id) : null;
    if (!key) return;
    state.events = state.events.filter((e) => eventKey(e) !== key);
    state.eventIds.delete(key);
    renderTimeline();
    return;
  }
  const ev = payload.new;
  const key = eventKey(ev);
  if (payload.eventType === 'UPDATE') {
    state.events = state.events.map((e) => (eventKey(e) === key ? { ...e, ...ev } : e));
    renderTimeline();
    return;
  }
  if (state.eventIds.has(key)) return;
  state.eventIds.add(key);
  state.events.push(ev);
  state.events.sort((a, b) => eventTime(b) - eventTime(a));
  if (state.events.length > EVENTS_LIMIT) {
    for (const removed of state.events.splice(EVENTS_LIMIT)) state.eventIds.delete(eventKey(removed));
  }
  renderTimeline(new Set([key]));
}

function subscribe() {
  unsubscribe();
  setRtStatus('connecting');
  let hasConnected = false;
  const channel = sb
    .channel('office-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: EMPLOYEES_TABLE }, (payload) => {
      if (state.channel === channel) applyOfficeChange(handleEmployeeChange, payload);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: EVENTS_TABLE }, (payload) => {
      if (state.channel === channel) applyOfficeChange(handleEventChange, payload);
    });
  state.channel = channel;
  channel.subscribe((status, err) => {
    if (state.channel !== channel) return;
    if (status === 'SUBSCRIBED') {
      setRtStatus(navigator.onLine ? 'live' : 'error');
      // 再接続時は切断中の取りこぼしを埋めるため1回だけ再取得（定期ポーリングではない）
      if (hasConnected) void refreshOffice('reconnect');
      hasConnected = true;
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      setRtStatus('error');
      if (err) console.warn('[realtime]', status, err);
    } else if (status === 'CLOSED') {
      setRtStatus('off');
    }
  });
}

function unsubscribe() {
  const channel = state.channel;
  state.channel = null;
  if (channel) sb.removeChannel(channel);
  setRtStatus('off');
}


/* ---------- 画面切替・認証 ---------- */
function enterOffice(session) {
  if (state.userId === session.user.id) return; // 二重起動防止（トークン更新など）
  if (state.userId) leaveOffice();
  state.userId = session.user.id;
  $('#login-view').hidden = true;
  $('#office-view').hidden = false;
  $('#logout-btn').hidden = false;
  $('#refresh-btn').hidden = false;
  showSideNav(true);
  showOfficePage('metrics');   // 2026-12-31 マリナ: 開いた直後は運用状況（れつ依頼）
  renderEmployees(); // 名簿だけ先に表示
  renderTimeline();
  void refreshOffice('enter');
  subscribe();
}

function leaveOffice() {
  unsubscribe();
  state.userId = null;
  activeRefresh = null;
  lastRefreshAttempt = -Infinity;
  setRefreshBusy(false);
  $('#last-fetched').hidden = true;
  $('#refresh-btn').hidden = true;
  state.employeeRows = new Map();
  state.events = [];
  state.eventIds = new Set();
  state.firstLoadDone = false;
  state.expandedThreads.clear();
  $('#office-view').hidden = true;
  $('#logout-btn').hidden = true;
  showSideNav(false);
  $('#thread-dialog').close();
  closeDetail();
  $('#login-view').hidden = false;
}

function setupLogin() {
  const form = $('#login-form');
  const errEl = $('#login-error');
  const submit = $('#login-submit');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    submit.disabled = true;
    submit.textContent = 'ログイン中…';
    const { error } = await sb.auth.signInWithPassword({
      email: $('#login-email').value.trim(),
      password: $('#login-password').value,
    });
    submit.disabled = false;
    submit.textContent = 'ログイン';
    if (error) {
      errEl.textContent = error.message === 'Invalid login credentials'
        ? 'メールアドレスまたはパスワードが違います。'
        : `ログインに失敗しました: ${error.message}`;
      errEl.hidden = false;
    } else {
      $('#login-password').value = '';
    }
  });
  $('#logout-btn').addEventListener('click', async () => {
    await sb.auth.signOut();
  });
}

/* ---------- テーマ（自動 → ライト → ダーク） ---------- */
function setupTheme() {
  const order = ['dark', 'light', 'auto'];
  const icons = { auto: 'brightness_auto', light: 'light_mode', dark: 'dark_mode' };
  const labels = { auto: '自動', light: 'ライト', dark: 'ダーク' };
  let current = 'dark';
  try { current = localStorage.getItem('office-theme') || 'dark'; } catch (e) { /* noop */ }
  if (!order.includes(current)) current = 'auto';

  const apply = () => {
    if (current === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', current);
    const themeUse = $('#theme-icon use'); if (themeUse) themeUse.setAttribute('href', `#icon-${icons[current]}`);
    $('#theme-toggle').setAttribute('aria-label', `テーマ切替（現在: ${labels[current]}）`);
    $('#theme-toggle').title = $('#theme-toggle').getAttribute('aria-label');
    try {
      if (current === 'auto') localStorage.setItem('office-theme', 'auto');
      else localStorage.setItem('office-theme', current);
    } catch (e) { /* noop */ }
  };
  $('#theme-toggle').addEventListener('click', () => {
    current = order[(order.indexOf(current) + 1) % order.length];
    apply();
  });
  apply();
}


/* ---------- プロジェクト可視化 ----------
 * 目標・現在地・止まっている点は記録ファイルからの転記（asOf 明記）。
 * 担当のいまの作業・直近の動き・話題スレッドは company_events / 社員状態から実時間で出す。
 * 話題スレッドの起点マーカーは 【PJ:<slug>】。社長の投稿・返信はディスパッチャーが
 * 結経由で担当へ割り当て、返信・割当・成果は同じスレッドに戻る。 */
const PROJECTS = [
  {
    slug: 'ikimono', name: 'いきもの雑学バラエティ', status: '進行中', asOf: '2026-12-11',
    goal: '動物雑学Shortsで収益化の本命候補。全体目標「1チャンネル収益化→月1万円→月10万円」の主軸',
    position: '登録者4人、第1〜4話は各1,202〜1,346再生（Studio公式・2026-12-10取得）。毎日投稿中、新形式の第8話ホッキョクグマは本日18:00公開予約',
    blocker: '新形式を毎日18:00で継続するか、第8〜12話の5類型テストと判定基準の採用は社長確認待ち。素材は無料実写ストック中心（有料素材は買わない）',
    owners: '葉月（競合調査）・ミンジュ（トレンド）・実（数値分析）・文（台本）・律（編集）・結（方針）・窓口（運用・検収）。公開OKは社長',
    keywords: ['いきもの', 'ホッキョクグマ', 'カピバラ', 'ikimono', 'VOICEVOX', '四国めたん'],
  },
  {
    slug: 'mbti', name: 'MBTI「ふわっと16タイプ生活」', status: '進行中', asOf: '2026-12-11',
    goal: '16タイプ動物キャラのコメディShortsで収益化候補の1つ（YouTube先行、将来Instagram展開）',
    position: '登録者0人、過去28日で視聴48回、第1〜7話は各3〜20回（Studio・2026-12-10取得）。毎日19:00投稿、未投稿ストックあり',
    blocker: '再生が伸びておらずコメント獲得が課題。公式コメントのピン留めは認証制限のため一旦見送り決定済み',
    owners: '窓口（台本・投稿OK取り・改善ループ）。毎回1点だけ変える改善運用',
    keywords: ['MBTI', 'ふわっと16タイプ', 'fuwa16types', '台本台帳'],
  },
  {
    slug: 'chokichoki', name: '切り抜き「ちょきちょきザウルス」', status: '進行中', asOf: '2026-12-11',
    goal: 'にじさんじ・鏑木ろこの切り抜きで収益化を目指す（ANYCOLOR切り抜き登録提出済み）',
    position: 'ep01公開済み、ep02横動画は12/12 19:00公開予約。Shorts月・水・金19:00、横動画土19:00、ストック各1本。登録者数・再生数の公式記録は取れない',
    blocker: 'SNS展開の担当範囲は選択待ち。完成動画は社長OK前には投稿しない',
    owners: 'ChatGPT側（台本起こし・タイトル・サムネ）・律（制作）・ミンジュ（SNS）・窓口（検収）・社長（最終OK）',
    keywords: ['ちょきちょき', '切り抜き', '鏑木ろこ', 'ろべりこ', 'chokichoki'],
  },
  {
    slug: 'zawake', name: 'ざわ家の日常（Instagram漫画）', status: '停滞中', asOf: '2026-12-11',
    goal: '夫婦日常漫画でInstagramのフォロワー基盤を作る（創作・認知枠）',
    position: '直近作「スプーンだと食べるのが早い」は12/09に全体却下・未投稿で終了。未投稿候補が保留中。フォロワー数の公式記録は取れない',
    blocker: '次の題材選定が未定（候補：「最後の一口」ほか）。却下作は社長許可なしに復活させない',
    owners: '窓口（構成・画像・キャプション）・社長（題材口述・最終OK）',
    keywords: ['ざわ家', 'zawake', '夫婦漫画'],
  },
  {
    slug: 'sns-note', name: 'SNS・note副業', status: 'テーマ決定待ち', asOf: '2026-12-11',
    goal: 'YouTube以外の収益柱。有料note＋Threads集客で月1万円級を狙う（見込みは推定）',
    position: 'リサーチ完了、note記事試作A/B/C・アイキャッチ・リール型まで作成済み。アカウント未開設・未投稿、収益実績なし',
    blocker: '推奨テーマ「Claude Codeに管理を任せる会社員の実践記」で進めてよいか、社長の決定待ち',
    owners: '実（進行管理）・葉月/ミンジュ（調査）・文（試作）・蒼（アイキャッチ）・結（1枚サマリ）',
    keywords: ['副業', '有料記事', 'note記事', 'Threads集客'],
  },
  {
    slug: 'office', name: 'オフィス改善（社内オフィス・基盤）', status: '進行中', asOf: '2026-12-11',
    goal: '社長が目標を言うだけでチームが自律運転する基盤（全プロジェクトの実行速度を上げる土台）',
    position: 'オフィス画面稼働中。12/11に完了自動反映・相談/DM・プロジェクト可視化を本番反映。',
    blocker: '特になし（旧開発担当の残件は社長指示で整理中）',
    owners: 'マリナ（画面・システム構築）・結（分解・割当）・窓口（レビュー・集約）',
    keywords: ['オフィス', 'ディスパッチャー', '社内SNS', 'task.py', '完了自動反映'],
  },
];
function projectOfText(text) {
  const t = String(text || '');
  return PROJECTS.find((p) => p.keywords.some((k) => t.includes(k))) || null;
}
function buildPjThreads() {
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  const threads = new Map();
  for (const ev of state.events) {
    if (!isSharedEvent(ev, byKey)) continue;
    const root = pjRootOf(ev, byKey);
    if (!root) continue;
    const rk = eventKey(root);
    if (!threads.has(rk)) threads.set(rk, { key: rk, root, members: [], slug: parseEvent(root).recipient });
    threads.get(rk).members.push(ev);
  }
  const list = [...threads.values()];
  for (const t of list) {
    t.members.sort((a, b) => eventTime(a) - eventTime(b) || Number(eventKey(a)) - Number(eventKey(b)));
    t.lastAt = t.members.reduce((m, e) => Math.max(m, eventTime(e)), 0);
  }
  list.sort((a, b) => b.lastAt - a.lastAt);
  return list;
}
const projectBrief = {
  ikimono: ['#409b75', '毎日投稿・5形式を検討', '投稿時刻とテスト方針を決める', '社長待ち'],
  mbti: ['#a378db', '直近28日で48再生', '改善点を1つに絞って投稿する', '待ちなし'],
  chokichoki: ['#e38745', '第1話公開・第2話予約済み', 'SNSの担当範囲を決める', '担当選択待ち'],
  zawake: ['#de7395', '前作は見送り', '次の漫画の題材を選ぶ', '題材未定'],
  'sns-note': ['#389ac3', '記事3案を試作済み', '会社員の実践記で進めるか決める', '社長待ち'],
  office: ['#647de0', '完了の自動反映が稼働', '残件を整理する', '待ちなし'],
};

function renderProjects() {
  const box = $('#project-list');
  if (!box) return;
  const employees = buildEmployees();
  const pjThreads = buildPjThreads();
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));

  const cards = PROJECTS.filter((proj) => !state.project || proj.slug === state.project).map((proj) => {
    const card = document.createElement('article');
    card.className = 'project-card';
    card.dataset.project = proj.slug;

    const head = document.createElement('div');
    head.className = 'project-head';
    const name = document.createElement('h3');
    name.textContent = proj.name;
    const chip = document.createElement('span');
    chip.className = 'tl-chip project-status';
    chip.textContent = proj.status;
    const asof = document.createElement('span');
    asof.className = 'muted small';
    asof.textContent = `${proj.asOf}時点`;
    const [color, now, next, wait] = projectBrief[proj.slug];
    card.style.setProperty('--mark', color);
    head.append(name, chip);
    const brief = document.createElement('strong');
    brief.textContent = now;
    const badge = document.createElement('span');
    badge.className = wait === '社長待ち' ? 'decision' : 'muted small';
    badge.textContent = wait;
    const action = document.createElement('p');
    action.textContent = '次 → ' + next;
    const details = document.createElement('details');
    details.open = !!box.querySelector('[data-project="' + proj.slug + '"] details[open]');
    const summary = document.createElement('summary');
    summary.append('詳細・話題　', asof);
    details.append(summary);
    card.append(head, brief, '　', badge, action, details);

    const dl = document.createElement('dl');
    dl.className = 'project-dl';
    const addRow = (label, text) => {
      const dt = document.createElement('dt'); dt.textContent = label;
      const dd = document.createElement('dd'); dd.textContent = text;
      dl.append(dt, dd);
    };
    addRow('目標', proj.goal);
    addRow('現在地', proj.position);
    addRow('止まっている点', proj.blocker);
    addRow('担当', proj.owners);

    // いま動いている作業（社員の現在タスクがキーワードに当たるもの）
    const live = [];
    for (const e of employees) {
      if (e.status === 'working' && e.doing && projectOfText(e.doing)?.slug === proj.slug) {
        live.push(`${e.name}：${String(e.doing).replace(/（ほか\d+件）$/, '')}`);
      }
    }
    addRow('いま動いている作業', live.length ? live.join('／') : 'なし（待機中）');

    // 直近の動き（キーワード一致の最新3件、相談・DMは除く）
    const recent = state.events
      .filter((e) => isSharedEvent(e, byKey) && projectOfText(pick(e, EVENT_FIELDS.message))?.slug === proj.slug)
      .slice(0, 3);
    addRow('直近の動き', recent.length
      ? recent.map((e) => `${formatTime(pick(e, EVENT_FIELDS.time))} ${displayName(pick(e, EVENT_FIELDS.actor))}：${parseEvent(e).body.replace(/\s+/g, ' ').slice(0, 50)}`).join('\n')
      : '記録なし');
    details.appendChild(dl);

    // 話題スレッド
    const threads = pjThreads.filter((t) => t.slug === proj.slug);
    const thTitle = document.createElement('h4');
    thTitle.className = 'pj-threads-title';
    thTitle.textContent = `話題スレッド（${threads.length}件）`;
    details.appendChild(thTitle);
    if (!threads.length) {
      const none = document.createElement('p');
      none.className = 'muted small';
      none.textContent = 'プロジェクトの話題はまだありません。';
      details.appendChild(none);
    }
    for (const t of threads) {
      const wrap = document.createElement('div');
      wrap.className = 'pj-thread';
      wrap.dataset.thread = t.key;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pj-thread-head';
      const open = state.pjOpenThread === t.key;
      btn.setAttribute('aria-expanded', String(open));
      const st = threadStateLabel(t);
      const subj = document.createElement('span');
      subj.className = 'pj-thread-subject';
      subj.textContent = parseEvent(t.root).body.replace(/\s+/g, ' ').slice(0, 60);
      const meta = document.createElement('span');
      meta.className = 'muted small';
      const waiting = awaitingReply(t.members);
      meta.append(document.createTextNode(`${waiting ? '返信待ち・' : ''}${st.label}・${formatTime(t.lastAt)} `), iconSvg(open ? 'expand_less' : 'expand_more'));
      btn.append(subj, meta);
      btn.addEventListener('click', () => {
        state.pjOpenThread = open ? null : t.key;
        renderProjects();
      });
      wrap.appendChild(btn);
      if (open) {
        const ol = document.createElement('ol');
        ol.className = 'timeline sns thread-members';
        for (const m of t.members) {
          const li = renderEventItem(m, false);
          if (m !== t.root) li.classList.add('reply');
          if (lifeKind(m) === 'done') li.classList.add('done-report');
          ol.appendChild(li);
        }
        wrap.appendChild(ol);
        const waitingEv = awaitingReply(t.members);
        if (waitingEv) wrap.appendChild(waitingIndicator(waitingEv, '結'));
      }
      details.appendChild(wrap);
    }
    return card;
  });
  box.replaceChildren(...cards);
}

function sideActorName(ev) {
  const p = findPerson(pick(ev, EVENT_FIELDS.actor));
  return p ? toolText(p.name) : displayName(pick(ev, EVENT_FIELDS.actor)) || '';
}
function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function navScrollTo(el) {
  if (!el) return false;
  el.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  el.classList.remove('nav-flash');
  void el.offsetWidth; // アニメーションを毎回やり直す
  el.classList.add('nav-flash');
  setTimeout(() => el.classList.remove('nav-flash'), 1800);
  return true;
}
function afterPaint(fn) { requestAnimationFrame(() => requestAnimationFrame(fn)); }
function cssKey(k) { return window.CSS && CSS.escape ? CSS.escape(String(k)) : String(k).replace(/"/g, '\\"'); }


const officeDesktop = matchMedia('(min-width: 900px)');
const officePages = ['home', 'projects', 'schedule', 'metrics'];

function officeButton(label, action, className = 'side-action') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

function refreshOfficeNavigation() {
  const main = $('#office-view');
  main.dataset.page = state.officePage;
  const fullPanel = state.officePanel === 'org' || (!officeDesktop.matches && state.officePanel !== 'week');
  const active = state.officePanel === 'week' ? state.officePage : state.officePanel;
  for (const button of document.querySelectorAll('.bottom-tabs button')) {
    if (button.dataset.dest === active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  for (const page of officePages) $('#view-' + page).hidden = page !== state.officePage;
  $('.office-content').hidden = fullPanel;
  $('#office-aux').hidden = state.officePanel === 'week' && state.officePage === 'schedule' && officeDesktop.matches;
  for (const panel of ['week', 'org', 'credits']) $('#aux-' + panel).hidden = panel !== state.officePanel;
  $('#aux-back').hidden = state.officePanel === 'week';
  $('#aux-back').textContent = state.officePanel === 'org' ? '共有案件へ' : '閉じる';
  const back = $('#office-back');
  back.hidden = state.officePage === 'home';
  back.textContent = '‹ ホーム';
  for (const button of $('#side-nav').querySelectorAll('button[data-office-page], button[data-office-panel], button[data-project]')) {
    const selected = button.dataset.officePanel === state.officePanel
      || (state.officePanel === 'week' && (button.dataset.officePage === state.officePage
        || (state.officePage === 'projects' && button.dataset.project === state.project)));
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

function showOfficePage(page) {
  const wasHome = state.officePage === 'home';
  const changed = page !== state.officePage;
  if (wasHome && changed) state.homeScroll = window.scrollY;
  state.officePage = page;
  state.officePanel = 'week';
  refreshOfficeNavigation();
  if (page === 'metrics') void renderMetrics();
  if (page === 'schedule') renderCalendar();
  if (changed || page === 'schedule') window.scrollTo(0, page === 'home' ? state.homeScroll || 0 : 0);
  setDrawer(false);
}

function showOfficePanel(panel, landing = false) {
  const wasFull = !officeDesktop.matches && state.officePanel !== 'week';
  if (!officeDesktop.matches && !wasFull) state.panelScroll = window.scrollY;
  state.officePanel = panel;
  refreshOfficeNavigation();
  setDrawer(false);
  if (!officeDesktop.matches || panel === 'org') window.scrollTo(0, panel === 'week' ? state.panelScroll || 0 : 0);
  if (!landing && panel !== 'week') $('#aux-back').focus({ preventScroll: true });
}

function renderWeekSummary() {
  const today = calTodayKey();
  const rows = Array.from({ length: 7 }, (_, i) => {
    const day = calAddDays(today, i);
    const planned = calPlannedFor(day);
    const row = officeButton(calLabel(day) + (i === 0 ? ' · 今日' : ''), () => gotoCalendarDate(day), 'week-row');
    const summary = document.createElement('small');
    summary.textContent = planned.map((it) => (it.kind === 'slot' ? '枠 · ' : '') + it.time + ' ' + it.title).join(' / ') || '予定なし';
    row.append(summary);
    return row;
  });
  $('#week-summary').replaceChildren(...rows);
}

function renderThreadSummary(t, newKeys) {
  const card = document.createElement('li');
  card.className = 'thread-card thread-summary';
  card.dataset.thread = t.key;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'thread-summary-link';
  const title = document.createElement('span');
  title.textContent = t.title;
  const pill = document.createElement('span');
  pill.className = 'status-pill';
  pill.dataset.status = t.status.cls;
  pill.textContent = t.status.label;
  const chevron = iconSvg('expand_more');
  const body = document.createElement('div');
  body.id = 'case-history-' + t.key;
  toggle.setAttribute('aria-controls', body.id);
  toggle.append(title, pill, chevron);
  card.append(toggle, body);

  function setExpanded(expanded) {
    toggle.setAttribute('aria-expanded', String(expanded));
    body.hidden = !expanded;
    if (expanded && !body.firstChild) body.append(renderCaseHistory(t, newKeys));
  }
  setExpanded(state.expandedThreads.has(t.key));
  toggle.addEventListener('click', () => {
    const expanded = !state.expandedThreads.has(t.key);
    if (expanded) state.expandedThreads.add(t.key);
    else state.expandedThreads.delete(t.key);
    setExpanded(expanded);
  });
  return card;
}

function revealCase(t) {
  if (state.timelineFilter !== 'all' && !t.members.some(eventMatchesFilter)) {
    $('#tl-filters [data-filter=all]').click();
  }
  const toggle = $('#timeline [data-thread="' + cssKey(t.key) + '"] .thread-summary-link');
  if (!toggle) return;
  if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
  toggle.focus({ preventScroll: true });
  navScrollTo(toggle.closest('.thread-card'));
}

function renderOpenThread(threads, newKeys = new Set()) {
  const t = threads.find((item) => item.members.some((ev) => eventKey(ev) === state.threadDetail));
  if (!t) {
    $('#thread-dialog').close();
    $('#thread-detail').replaceChildren();
    return;
  }
  $('#thread-title').textContent = t.title;
  $('#thread-detail').replaceChildren(renderCaseHistory(t, newKeys));
}

function gotoSnsThread(key) {
  const cases = buildCases(buildSnsThreads());
  if (!cases.some((t) => t.members.some((ev) => eventKey(ev) === key))) return;
  state.threadDetail = key;
  renderOpenThread(cases);
  if (!$('#thread-dialog').open) $('#thread-dialog').showModal();
}

function gotoProject(slug) {
  state.project = slug;
  state.pjOpenThread = null;
  showOfficePage('projects');
  renderProjects();
  window.scrollTo(0, 0);
}

function setDrawer(open) {
  const show = open && !officeDesktop.matches;
  document.body.classList.toggle('nav-open', show);
  $('#nav-toggle').setAttribute('aria-expanded', String(show));
  $('#nav-backdrop').hidden = !show;
  $('#side-nav').inert = !officeDesktop.matches && !show;
  $('#office-view').inert = show;
  $('.topbar').inert = show;
  if (show) $('#nav-close').focus();
  else if ($('#side-nav').contains(document.activeElement) && !officeDesktop.matches) $('#nav-toggle').focus();
}

function showSideNav(signedIn) {
  $('#side-nav').hidden = !signedIn;
  $('#nav-toggle').hidden = !signedIn;
  $('#office-actions').hidden = !signedIn;
  document.body.classList.toggle('has-sidenav', signedIn);
  setDrawer(false);
}

function setupOfficeNavigation() {
  for (const button of document.querySelectorAll('.bottom-tabs button')) {
    button.addEventListener('click', () => {
      const dest = button.dataset.dest;
      if (dest === 'projects') gotoProject(null);
      else if (dest === 'metrics') showOfficePage(dest);
      else showOfficePanel(dest);
      window.scrollTo(0, 0);
    });
  }
  for (const project of PROJECTS) {
    const button = officeButton(project.name, () => gotoProject(project.slug));
    button.dataset.project = project.slug;
    $('#project-nav').append(button);
  }
  for (const button of $('#side-nav').querySelectorAll('[data-office-page]')) {
    button.addEventListener('click', () => button.dataset.officePage === 'projects' ? gotoProject(null) : showOfficePage(button.dataset.officePage));
  }
  for (const button of $('#side-nav').querySelectorAll('[data-office-panel]')) {
    button.addEventListener('click', () => {
      state.auxTrigger = button;
      showOfficePanel(button.dataset.officePanel);
    });
  }
  $('#office-back').addEventListener('click', () => showOfficePage('home'));
  $('#aux-back').addEventListener('click', () => {
    if (state.officePanel === 'org') showOfficePage('home');
    else showOfficePanel('week');
    (officeDesktop.matches ? state.auxTrigger : $('#nav-toggle'))?.focus({ preventScroll: true });
  });
  $('#office-calendar').addEventListener('click', () => showOfficePage('schedule'));
  $('#office-pending').addEventListener('click', () => {
    showOfficePage('home');
    $('#pending-box').focus({ preventScroll: true });
    navScrollTo($('#pending-box'));
  });
  $('#thread-dialog').addEventListener('close', () => {
    if (!$('#thread-dialog').open) state.threadDetail = null;
  });
  $('#nav-toggle').addEventListener('click', () => setDrawer(!document.body.classList.contains('nav-open')));
  $('#nav-close').addEventListener('click', () => setDrawer(false));
  $('#nav-backdrop').addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('nav-open')) setDrawer(false);
  });
  officeDesktop.addEventListener('change', () => { setDrawer(false); refreshOfficeNavigation(); });
  renderWeekSummary();
  refreshOfficeNavigation();
}

async function main() {
  setupTheme();

  if (!window.supabase || !window.supabase.createClient) {
    $('#login-view').hidden = false;
    const err = $('#login-error');
    err.textContent = 'supabase-js の読み込みに失敗しました。ネットワークを確認してください。';
    err.hidden = false;
    return;
  }

  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    realtime: {
      heartbeatCallback(status) {
        if (status === 'timeout') markRealtimeInterrupted();
      },
    },
  });
  setupLogin();
  setupDetail();
  setupTimelineFilter();

  setupCalendar();
  setupOfficeNavigation();
  setupOfficeRefresh();
  $('#metrics-refresh').addEventListener('click', renderMetrics);

  if (SUPABASE_PUBLISHABLE_KEY === 'PUBLISHABLE_KEY_HERE') {
    const w = $('#config-warning');
    w.textContent = 'app.js の SUPABASE_PUBLISHABLE_KEY がプレースホルダのままです。実キーに差し替えてください。';
    w.hidden = false;
    const err = $('#login-error');
    err.textContent = '設定未完了: Publishable キーが未設定です（app.js 冒頭）。';
    err.hidden = false;
  }

  sb.auth.onAuthStateChange((event, session) => {
    // コールバック内で await すると supabase-js がデッドロックする場合があるため遅延実行
    setTimeout(() => {
      if (session) enterOffice(session);
      else leaveOffice();
    }, 0);
  });

  const { data } = await sb.auth.getSession();
  if (!data.session) leaveOffice();
}

main();

let metricsPending = false;
let metricsUpdated = '';
// 2026-12-26 匠: 再取得で描画し直しても、開いた行・畳みと並べ替えを保つ
const metricsSort = new Map();
let officeFetchedAt = null;
let lastMetricsAttempt = -Infinity;
// 毎時:28に取得→Pages反映。90分を超えたら取得が止まっていると見なす。
const METRICS_STALE_MINUTES = 90;
const METRICS_AUTO_RELOAD_MINUTES = 62;
function metricsAgeMinutes() {
  const at = Date.parse(metricsUpdated.replace(' ', 'T').replace(' JST', ':00+09:00'));
  return Number.isFinite(at) ? Math.floor((Date.now() - at) / 60000) : null;
}
function formatAge(min) {
  return min >= 1440 ? Math.floor(min / 1440) + '日' : min >= 60 ? Math.floor(min / 60) + '時間' : min + '分';
}
function renderFreshness() {
  const time = $('#last-fetched');
  if (!state.userId) return;
  const age = metricsAgeMinutes();
  const stale = age === null || age >= METRICS_STALE_MINUTES;
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tokyo'}).format(new Date());
  if (age === null) {
    time.removeAttribute('datetime');
    time.textContent = metricsPending ? '公開値 取得中' : '公開値 未取得';
  } else {
    time.dateTime = metricsUpdated.replace(' ', 'T').replace(' JST', ':00+09:00');
    const when = (metricsUpdated.slice(0, 10) === today ? '' : metricsUpdated.slice(5, 10).replace('-', '/') + ' ') + metricsUpdated.slice(11, 13) + ':00';   // 2026-12-26 匠: 毎時00分の枠で表示
    time.textContent = stale ? '⚠ ' + formatAge(age) + '前の公開値（' + when + '取得）' : '公開値 ' + when + '取得';
  }
  time.classList.toggle('stale', stale && !(age === null && metricsPending));
  time.title = 'YouTube公開値の取得日時: ' + (metricsUpdated || '未取得')
    + (stale && age !== null ? '（' + METRICS_STALE_MINUTES + '分以上前。毎時の取得が止まっている可能性）' : '')
    + (officeFetchedAt ? '\n画面の読込: ' + officeFetchedAt.toLocaleString('ja-JP') : '');
  time.hidden = false;
}
setInterval(() => {
  if (!state.userId) return;
  renderFreshness();
  const age = metricsAgeMinutes();
  if (document.visibilityState === 'visible' && (age === null || age >= METRICS_AUTO_RELOAD_MINUTES)
    && performance.now() - lastMetricsAttempt > 5 * 60_000) void renderMetrics();
}, 60_000);
async function renderMetrics() {
  if (metricsPending) return;
  metricsPending = true;
  lastMetricsAttempt = performance.now();
  const button = $('#metrics-refresh');
  button.disabled = true;
  button.textContent = '取得中…';
  const box = $('#metrics');
  if (!metricsUpdated) box.textContent = '読み込み中…';
  const node = (tag, text, cls = '') => {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  };
  try {
    const sources = ['channels.json'];
    if (location.hostname === 'wada-retsu.github.io') {
      sources.push('https://raw.githubusercontent.com/wada-retsu/ai-company-office/main/channels.json');
    }
    const results = await Promise.allSettled(sources.map(async url => {
      const response = await fetch(url + '?t=' + Date.now(), {cache:'no-store', signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw Error();
      return response.json();
    }));
    const valid = n => Number.isSafeInteger(n) && n >= 0;
    const count = n => valid(n) ? n.toLocaleString('ja-JP') : '未取得';
    const sum = values => values.length && values.every(valid) ? values.reduce((a,b) => a+b, 0) : null;
    const total = c => sum([...c.shorts, ...c.videos]);
    const data = results.map(r => r.value).filter(d =>
      /^\d{4}-\d\d-\d\d \d\d:\d\d JST$/.test(d?.updated) && d.updated >= metricsUpdated &&
      d.channels?.length && d.channels.every(c => valid(total(c)) && c.items.length === c.shorts.length + c.videos.length)
    ).sort((a,b) => b.updated.localeCompare(a.updated))[0];
    const growthAll = await Promise.allSettled(sources.map(async url => {
      const response = await fetch(url.replace('channels.json', 'growth.json') + '?t=' + Date.now(), {cache:'no-store', signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw Error();
      return response.json();
    }));
    // 2026-12-31 マリナ: 運用状況を YouTube Studio のチャンネル画面に寄せて作り直し（れつ依頼 12/31 14:57）。
    // チャンネルを1つずつ切り替えて見る。合計は一番下に畳む。伸びは折れ線。グラフはタップ・クリックでも値が出る。
    // 最新の3本は「同じ経過時間でのこれまでの動画の平均」と比べる（Studio の「通常の範囲」に近い見方）。
    const growth = growthAll.map(r => r.value).filter(g => Array.isArray(g?.hours) && Array.isArray(g?.days))
      .sort((a,b) => (b.hours.at(-1)?.t || '').localeCompare(a.hours.at(-1)?.t || ''))[0] || {hours:[], days:[]};
    const slotOf = updated => updated.slice(0, 13) + ':00';
    const shown = u => u.slice(5, 10).replace('-', '/') + ' ' + u.slice(11, 13) + ':00';
    const perItem = (c, key) => Array.isArray(c[key]) && c[key].length === c.items.length ? c[key] : c.items.map(() => null);
    const now = {t:slotOf(data.updated), at:data.updated, v:{}};
    for (const c of data.channels) [...c.shorts, ...c.videos].forEach((n, i) => now.v[c.items[i].id] = [n, perItem(c, 'likes')[i], perItem(c, 'comments')[i]]);
    const hours = [...growth.hours.filter(h => h.t < now.t), now];
    const days = [...growth.days.filter(d => d.t.slice(0, 10) < now.t.slice(0, 10)), now];
    const atMs = s => Date.parse(s.t.replace(' ', 'T') + ':00+09:00');
    const HOUR = 3600000;
    const published = item => Date.parse(item.publishedAt);
    // ある枠での動画の再生数。記録が無くても、その枠の1時間前より後の公開なら 0（まだ見つかっていなかった新作）
    function viewsAt(snap, item) {
      const v = snap.v[item.id]?.[0];
      if (valid(v)) return v;
      return published(item) > atMs(snap) - HOUR ? 0 : null;
    }
    const sumAt = (snap, items) => sum(items.map(it => viewsAt(snap, it)));
    // 1時間ごとの伸び（直近24枠）。前の枠が欠けていればその点は空ける
    function hourly(items) {
      return hours.slice(-25).map((h, k, list) => {
        if (!k) return null;
        const prev = list[k-1], a = sumAt(prev, items), b = sumAt(h, items);
        const ok = atMs(h) - atMs(prev) === HOUR && a !== null && b !== null;
        return {label:h.t.slice(11, 13) + '時', tip:h.t.slice(5, 10).replace('-', '/') + ' ' + prev.t.slice(11, 13) + '時→' + h.t.slice(11, 13) + '時', value:ok ? b - a : null};
      }).filter(Boolean);
    }
    // 24時間前の枠。ちょうどの枠が欠けていたら前後1時間の枠で代わりに出し、何時間ぶんかを添える
    const base24 = (() => {
      const target = atMs(now) - 24 * HOUR;
      const exact = hours.find(h => atMs(h) === target);
      if (exact) return {snap:exact, span:24};
      const near = hours.filter(h => Math.abs(atMs(h) - target) <= HOUR).sort((a, b) => atMs(a) - atMs(b))[0];
      return near ? {snap:near, span:Math.round((atMs(now) - atMs(near)) / HOUR)} : null;
    })();
    const in24 = items => {
      const a = base24 ? sumAt(base24.snap, items) : null, b = sumAt(now, items);
      return a !== null && b !== null ? b - a : null;
    };
    // 1日ごとの伸び（各日の最終取得どうし）。今日は途中経過
    function daily(points) {
      return points.slice(-15).map((p, k, list) => {
        if (!k) return null;
        const prev = list[k-1];
        const ok = Date.parse(p.date) - Date.parse(prev.date) === 86400000 && valid(p.views) && valid(prev.views);
        return {label:p.date.slice(8).replace(/^0/, '') + '日', tip:p.date.slice(5).replace('-', '/') + (p.today ? '（今日・途中）' : ''), value:ok ? p.views - prev.views : null};
      }).filter(Boolean);
    }
    const dayPoints = items => days.map((d, k) => ({date:d.t.slice(0, 10), views:sumAt(d, items), today:k === days.length - 1}));
    const channelDays = c => {   // 12/21 以前は channels.json の history で補う
      const known = new Map((c.history || []).map(p => [p.date, p.views]));
      for (const p of dayPoints(c.items)) if (valid(p.views)) known.set(p.date, p.views);
      const today = now.t.slice(0, 10);
      return [...known].sort().map(([date, views]) => ({date, views, today:date === today}));
    };
    const signed = n => valid(Math.abs(n ?? NaN)) ? (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toLocaleString('ja-JP') : '未取得';
    const sumKnown = list => { const ok = list.filter(valid); return ok.length ? ok.reduce((a, b) => a + b, 0) : null; };
    // 動画ごとの再生数の記録（毎時＋各日の最終取得＋今）。経過時間をそろえた比較に使う
    const allSnaps = [...new Map([...days, ...hours].map(s => [s.t, s])).values()].sort((a, b) => atMs(a) - atMs(b));
    const seriesCache = new Map();
    const seriesOf = id => {
      if (!seriesCache.has(id)) seriesCache.set(id, allSnaps.map(s => ({ms:atMs(s), v:s.v[id]?.[0]})).filter(p => valid(p.v)));
      return seriesCache.get(id);
    };
    // 公開から age ミリ秒の時点の再生数。前後の記録（公開の瞬間は0回）を直線でつないで推定する。
    // 記録の間が30時間を超える所は推定しない（null）
    function viewsAtAge(item, age) {
      const target = published(item) + age;
      const pts = [{ms:published(item), v:0}, ...seriesOf(item.id).filter(p => p.ms > published(item))];
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k-1], b = pts[k];
        if (target >= a.ms && target <= b.ms) return b.ms - a.ms > 30 * HOUR ? null : Math.round(a.v + (b.v - a.v) * (target - a.ms) / (b.ms - a.ms || 1));
      }
      const last = pts.at(-1);
      return pts.length > 1 && target > last.ms && target - last.ms <= 1.5 * HOUR ? last.v : null;
    }

    const node2 = (tag, cls, ...kids) => { const el = node(tag, '', cls); el.append(...kids); return el; };
    const svgEl = (tag, attrs) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
    // 折れ線グラフ。マウスを乗せる・タップ・クリック・左右キーで、その点の値を上の欄に出す（初期は右端の点）
    function lineChart({title, series, labels, tips, unit = '回', fmt = signed, note}) {
      const box = node('figure', '', 'line-chart');
      const readout = node('div', '', 'chart-readout');
      readout.setAttribute('aria-live', 'polite');
      box.append(node2('figcaption', '', node('b', title), readout));
      const W = 600, H = 170, P = 8, n = labels.length;
      const values = series.flatMap(s => s.values).filter(v => v !== null);
      const lo = Math.min(0, ...values), hi = Math.max(1, ...values);
      const x = i => n < 2 ? W / 2 : P + i * (W - 2 * P) / (n - 1);
      const y = v => H - P - (v - lo) / (hi - lo || 1) * (H - 2 * P);
      const svg = svgEl('svg', {viewBox:`0 0 ${W} ${H}`, class:'line-svg', tabindex:'0', role:'img'});
      svg.setAttribute('aria-label', title + '　' + labels.map((l, i) => (tips[i] || l) + ' ' + series.map(s => s.name + fmt(s.values[i]) + unit).join('・')).join('、'));
      for (const f of [0, .5, 1]) svg.append(svgEl('line', {x1:0, x2:W, y1:y(lo + (hi - lo) * f), y2:y(lo + (hi - lo) * f), class:'grid'}));
      if (lo < 0) svg.append(svgEl('line', {x1:0, x2:W, y1:y(0), y2:y(0), class:'grid zero'}));
      for (const s of series) {
        let d = '';
        s.values.forEach((v, i) => { if (v === null) return; d += (i && s.values[i-1] !== null ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); });
        svg.append(svgEl('path', {d, class:'line ' + (s.cls || '')}));
        s.values.forEach((v, i) => {   // 前後が欠けて線にならない点も見えるように
          if (v !== null && (i === 0 || s.values[i-1] === null) && (i === n - 1 || s.values[i+1] === null)) svg.append(svgEl('circle', {cx:x(i), cy:y(v), r:3, class:'dot ' + (s.cls || '')}));
        });
      }
      // 欠けた点は下に薄い印
      series[0].values.forEach((v, i) => { if (v === null) svg.append(svgEl('rect', {x:x(i) - 1.5, y:H - P - 6, width:3, height:6, class:'missing'})); });
      const guide = svgEl('line', {y1:0, y2:H, class:'guide'});
      const marks = series.map(s => svgEl('circle', {r:5, class:'mark ' + (s.cls || '')}));
      svg.append(guide, ...marks);
      const pick = i => {
        i = Math.max(0, Math.min(n - 1, i));
        svg.dataset.i = i;
        guide.setAttribute('x1', x(i)); guide.setAttribute('x2', x(i));
        series.forEach((s, k) => { const v = s.values[i]; marks[k].style.display = v === null ? 'none' : ''; if (v !== null) { marks[k].setAttribute('cx', x(i)); marks[k].setAttribute('cy', y(v)); } });
        readout.replaceChildren(node('span', tips[i] || labels[i]), ...series.map(s => node2('strong', s.cls || '', s.name ? node('small', s.name) : '', document.createTextNode(s.values[i] === null ? '未取得' : fmt(s.values[i]) + unit))));
      };
      const fromEvent = e => { const r = svg.getBoundingClientRect(); pick(Math.round(((e.clientX - r.left) / r.width * W - P) / ((W - 2 * P) / Math.max(1, n - 1)))); };
      svg.addEventListener('pointermove', fromEvent);
      svg.addEventListener('pointerdown', fromEvent);
      svg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); pick(Number(svg.dataset.i) + (e.key === 'ArrowLeft' ? -1 : 1)); } });
      const axis = node('div', '', 'growth-axis');
      for (const i of [0, Math.floor((n - 1) / 2), n - 1]) axis.append(node('span', labels[i] || ''));
      const plot = node2('div', 'plot', svg, node('span', '上端 ' + fmt(hi) + unit, 'y-top'));   // 目盛りの上端
      box.append(plot, axis);
      if (note) box.append(node('small', note, 'muted'));
      let last = n - 1;
      while (last > 0 && series[0].values[last] === null) last--;
      if (n) pick(last);
      return box;
    }
    function growthChart(c) {
      const wrap = node('section', '', 'channel-trend');
      const tabs = node('div', '', 'seg');
      const holder = node('div', '');
      const draw = key => {
        metricsSort.set('range:' + c.name, key);
        Array.from(tabs.children).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
        const list = key === 'day' ? daily(channelDays(c)) : hourly(c.items);
        holder.replaceChildren(lineChart({title:key === 'day' ? '1日ごとの再生の伸び' : '1時間ごとの再生の伸び', labels:list.map(p => p.label), tips:list.map(p => p.tip),
          series:[{name:'', values:list.map(p => p.value)}], note:key === 'day' ? '各日の最終取得どうしの差。右端は今日の途中まで' : 'グラフをタップ・クリックするとその時間の値が出ます'}));
      };
      for (const [key, label] of [['hour', '直近24時間'], ['day', '直近14日']]) {
        const b = officeButton(label, () => draw(key), 'btn');
        b.dataset.key = key;
        tabs.append(b);
      }
      wrap.append(tabs, holder);
      draw(metricsSort.get('range:' + c.name) || 'hour');
      return wrap;
    }
    const publishFormat = new Intl.DateTimeFormat('ja-JP', {timeZone:'Asia/Tokyo', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
    const ytLink = (id, ...kids) => {
      const a = node2('a', 'yt-link', ...kids);
      if (/^[\w-]{11}$/.test(id)) { a.href = 'https://www.youtube.com/watch?v=' + id; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      return a;
    };
    function thumbOf(v) {
      const thumb = node('span', '', 'thumb');
      if (v.thumbnail?.startsWith('https://i.ytimg.com/')) {
        const img = new Image();
        img.alt = ''; img.loading = 'lazy';
        img.onerror = () => thumb.textContent = '画像なし';
        img.src = v.thumbnail;
        thumb.append(img);
      }
      return thumb;
    }
    const postedAt = v => {
      if (!v.publishedAt || !Number.isFinite(published(v))) return '';
      const time = node('time', publishFormat.format(new Date(v.publishedAt)) + ' 投稿');
      time.dateTime = v.publishedAt; time.title = '日本時間';
      return time;
    };
    const ageText = ms => ms >= 2 * 86400000 ? Math.floor(ms / 86400000) + '日' : Math.max(1, Math.round(ms / HOUR)) + '時間';
    function videoRows(c) {
      const likes = perItem(c, 'likes'), comments = perItem(c, 'comments');
      return [...c.shorts, ...c.videos].map((views, i) => {
        const item = c.items[i];
        return {...item, item, views, likes:likes[i], comments:comments[i], h1:hourly([item]).at(-1)?.value ?? null, h24:in24([item]),
          type:i < c.shorts.length ? 'Shorts' : '通常動画'};
      });
    }
    // 最新の動画1本：経過時間をそろえて、それより前の同じ種類の動画の平均と比べる
    function latestCard(v, rows) {
      const card = node('article', '', 'latest');
      const age = atMs(now) - published(v);
      const earlier = rows.filter(o => o.type === v.type && published(o) < published(v));
      // 比べる相手：今の経過時間まで記録がそろう前の同じ種類の動画（新しい順に最大10本）。グラフの点線も同じ顔ぶれで出す
      const peers = Number.isFinite(age) ? earlier.filter(o => valid(viewsAtAge(o, age))).sort((a, b) => published(b) - published(a)).slice(0, 10) : [];
      const avgAt = a => { if (peers.length < 2) return null; const xs = peers.map(o => viewsAtAge(o, a)); return xs.every(valid) ? {avg:Math.round(xs.reduce((p, q) => p + q, 0) / xs.length), n:xs.length} : null; };
      const cmp = avgAt(age);
      const head = ytLink(v.id, thumbOf(v), node2('span', 'latest-title', node('span', v.title || 'タイトル未取得', 'video-name'), node('small', v.type + ' ・ ' + (Number.isFinite(age) ? '公開から' + ageText(age) : '')), postedAt(v)));
      const nums = node('div', '', 'latest-nums');
      const cell = (k, val) => node2('div', '', node('small', k), node('strong', val));
      nums.append(cell('再生', count(v.views)), cell('この1時間', signed(v.h1)), cell((base24?.span || 24) + '時間', signed(v.h24)), cell('高評価', count(v.likes)), cell('コメント', count(v.comments)));
      const chip = node('p', '', 'compare');
      if (cmp && valid(v.views)) {
        const r = v.views / Math.max(1, cmp.avg);
        chip.classList.add(r >= 1.15 ? 'up' : r <= 0.85 ? 'down' : 'even');
        chip.append(node('b', r >= 1.15 ? '平均より上' : r <= 0.85 ? '平均より下' : '平均くらい'),
          document.createTextNode(`　公開${ageText(age)}時点の平均 ${cmp.avg.toLocaleString('ja-JP')}回（前の${v.type} ${cmp.n}本）→ ${r < 0.1 ? r.toFixed(2) : r.toFixed(1)}倍`));
      } else {
        const tot = earlier.map(o => o.views).filter(valid);
        chip.classList.add('even');
        chip.append(node('b', '比べる記録が少ない'), document.createTextNode(tot.length
          ? `　前の${v.type} ${tot.length}本の累計平均は ${Math.round(tot.reduce((p, q) => p + q, 0) / tot.length).toLocaleString('ja-JP')}回（経過時間はそろえていません）`
          : `　前の${v.type}がまだありません`));
      }
      // 公開からの累計再生（この動画）と、同じ経過時間での平均（点線）
      const pts = seriesOf(v.id).filter(p => p.ms >= published(v));
      if (pts.length >= 2) {
        const lab = p => ageText(p.ms - published(v));
        card.append(head, nums, chip, lineChart({title:'累計再生', note:'点線は前の同じ種類の動画の平均（記録の間は直線でつないで推定）', labels:pts.map(lab), tips:pts.map(p => '公開から' + lab(p) + '（' + publishFormat.format(new Date(p.ms)) + '）'),
          fmt:n => valid(n) ? n.toLocaleString('ja-JP') : '未取得',
          series:[{name:'この動画 ', values:pts.map(p => p.v)}, {name:'平均 ', cls:'avg', values:pts.map(p => avgAt(p.ms - published(v))?.avg ?? null)}]}));
      } else card.append(head, nums, chip);
      return card;
    }
    function otherList(c, rows) {
      const box = node('details', '', 'others');
      box.dataset.keep = 'others:' + c.name;
      const list = node('div', '');
      const sorts = node('div', '', 'ranking-sort');
      const order = {new:(a, b) => published(b) - published(a), total:(a, b) => (b.views ?? -1) - (a.views ?? -1), h24:(a, b) => (b.h24 ?? -1) - (a.h24 ?? -1) || (b.views ?? -1) - (a.views ?? -1)};
      const draw = key => {
        metricsSort.set(c.name, key);
        Array.from(sorts.children).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
        list.replaceChildren(...[...rows].sort(order[key]).map(v => {
          const nums = node('span', '', 'rank-nums');
          nums.append(node('strong', count(v.views)), node('span', signed(v.h1)), node('span', signed(v.h24)), node('span', '♥' + count(v.likes)), node('span', '💬' + count(v.comments)));
          ['累計', '1時間', (base24?.span || 24) + '時間', '高評価', 'コメント'].forEach((k, j) => nums.children[j].dataset.k = k);
          return ytLink(v.id, thumbOf(v), node2('span', 'other-title', node('span', v.title || 'タイトル未取得', 'video-name'), node('small', v.type), postedAt(v)), nums);
        }));
      };
      for (const [key, label] of [['new', '新しい順'], ['total', '累計順'], ['h24', '24時間の伸び順']]) {
        const b = officeButton(label, () => draw(key), 'btn');
        b.dataset.key = key;
        sorts.append(b);
      }
      box.append(node('summary', 'ほかの動画 ' + rows.length + '本（押すとYouTubeが開きます）'), sorts, list);
      draw(metricsSort.get(c.name) || 'new');
      return box;
    }
    function channelView(c) {
      const view = node('section', '', 'ch-view');
      view.style.setProperty('--tone', ['#83e8c1','#ffc263','#bbabff','#79d5ff'][data.channels.indexOf(c) % 4]);
      const title = node('h3', c.name);
      title.append(node('small', c.paused ? '休止中' : '運用中'));
      const kpi = node('div', '', 'kpis');
      const k = (label, value) => node2('div', '', node('small', label), node('strong', count(value)));
      kpi.append(k('登録者', c.subscribers), k('総再生', total(c)), k('高評価', sumKnown(perItem(c, 'likes'))), k('コメント', sumKnown(perItem(c, 'comments'))));
      const pulse = node('div', '', 'pulse');
      const h1 = hourly(c.items).at(-1)?.value ?? null;
      const p = (label, value, cls) => node2('div', cls || '', node('small', label), node2('strong', '', document.createTextNode(signed(value)), value === null ? '' : node('small', '回')));
      pulse.append(p('この1時間の再生', h1, 'main'), p((base24?.span || 24) + '時間の再生', in24(c.items)), p('今日（途中）', daily(channelDays(c)).at(-1)?.value ?? null));
      const rows = videoRows(c);
      const newest = [...rows].sort((a, b) => published(b) - published(a));
      const latest = node('section', '', 'latest-list');
      latest.append(node2('h4', '', document.createTextNode('最新の動画 3本'), node('small', '同じ経過時間でのこれまでの動画の平均と比べています')), ...newest.slice(0, 3).map(v => latestCard(v, rows)));
      view.append(title, kpi, pulse, growthChart(c), latest, otherList(c, newest.slice(3)));
      return view;
    }
    // チャンネルの切り替え（選んだものは端末に覚える）
    const active = data.channels.filter(c => !c.paused);
    let chosen = localStorage.getItem('metricsChannel');
    if (!data.channels.some(c => c.name === chosen)) chosen = (active[0] || data.channels[0]).name;
    const picker = node('div', '', 'channel-picker');
    picker.setAttribute('role', 'tablist');
    const stage = node('div', '');
    const choose = name => {
      localStorage.setItem('metricsChannel', name);
      Array.from(picker.children).forEach(b => b.setAttribute('aria-selected', String(b.dataset.name === name)));
      stage.replaceChildren(channelView(data.channels.find(c => c.name === name)));
    };
    for (const c of [...active, ...data.channels.filter(c => c.paused)]) {
      const b = officeButton('', () => choose(c.name), 'btn ch-tab' + (c.paused ? ' paused' : ''));
      b.setAttribute('role', 'tab');
      b.dataset.name = c.name;
      b.append(node('span', c.name.replace(/（.+）/, '')), node('small', c.paused ? '休止中' : '登録者 ' + count(c.subscribers)));
      picker.append(b);
    }
    choose(chosen);
    // 全体の合計は一番下に畳んでおく
    const totals = node('details', '', 'totals');
    totals.dataset.keep = 'totals';
    const allItems = active.flatMap(c => c.items);
    totals.append(node('summary', '運用中' + active.length + 'チャンネルの合計'),
      node('p', '総再生 ' + count(sum(active.map(total))) + '回　この1時間 ' + signed(hourly(allItems).at(-1)?.value ?? null) + '回　' + (base24?.span || 24) + '時間 ' + signed(in24(allItems)) + '回　登録者 ' + count(sumKnown(active.map(c => c.subscribers))) + '人', 'small'));
    const stamp = node('p', '', 'muted small metrics-stamp');
    stamp.append(node('strong', shown(data.updated) + ' 時点'), document.createTextNode('　YouTube 公開値は毎時00分に取得します（この回の取得 ' + data.updated.slice(11, 16) + '）'));
    const wasOpen = new Set([...box.querySelectorAll('details[open][data-keep]')].map(d => d.dataset.keep));
    box.replaceChildren(stamp, picker, stage, totals,
      node('p', '伸びは毎時の取得値の差です（取得できなかった時間は線が切れます）。' + (base24 && base24.span !== 24 ? '24時間前の枠が欠けているため、今は' + base24.span + '時間前の枠と比べています。' : '') + '高評価は公開ページの値で、Studio の数と1〜2ずれることがあります。', 'muted small'));
    box.querySelectorAll('details[data-keep]').forEach(d => { if (wasOpen.has(d.dataset.keep)) d.open = true; });
    metricsUpdated = data.updated;
    const age = metricsAgeMinutes();
    if (age !== null && age >= METRICS_STALE_MINUTES) {
      box.firstElementChild.textContent = '⚠ 公開値が' + formatAge(age) + '前（' + data.updated + '）のままです。毎時の取得が止まっている可能性があります。';
      box.firstElementChild.className = 'metrics-stale small';
    }
  } catch {
    if (!metricsUpdated) box.textContent = '運用データ未取得。再読込してください。';
    else box.firstElementChild.textContent = '再読込に失敗しました。前回の公開値を表示中 · ' + metricsUpdated;
  } finally {
    metricsPending = false;
    renderFreshness();
    button.disabled = false;
    button.textContent = '公開値を再読込';
  }
}

