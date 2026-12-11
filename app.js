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
  { slug: 'hazuki', name: '葉月', role: 'リサーチャー',     mbti: 'INTP', engine: 'GPT',         personality: '知的で落ち着いている。事実と出典にこだわり、数字の裏付けがない話は保留にする', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/01-hazuki.png' },
  { slug: 'fumi',   name: '文',   role: '脚本ライター',     mbti: 'ENFP', engine: 'GPT',         personality: '明るく元気。アイデアが次々浮かび、場を盛り上げる', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/02-fumi.png' },
  { slug: 'aya',    name: '彩',   role: 'イラストレーター', mbti: 'ISFP', engine: 'GPT',         personality: '柔らかく穏やか。感性が豊かで、見た目の心地よさを大切にする', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/03-aya.png' },
  { slug: 'ritsu',  name: '律',   role: '動画編集者',       mbti: 'ISTP', engine: 'Claude Code', personality: 'クールで職人気質。無駄な作業を嫌い、道具と工程を最適化する', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/04-ritsu.png' },
  { slug: 'takumi', name: '匠',   role: 'エンジニア',       mbti: 'ISTJ', engine: 'Claude Code', personality: '真面目で几帳面。大きな構築を設計から堅実に進める', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/05-takumi.png' },
  { slug: 'minori', name: '実',   role: '運用担当',         mbti: 'ESFJ', engine: 'GPT',         personality: '親しみやすく面倒見がいい。全体の予定と抜け漏れに目が届く', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/06-minori.png' },
  { slug: 'minju',  name: 'ミンジュ', role: '国内トレンド＆SNS担当', mbti: 'ENTP', engine: 'GPT', personality: 'テンポがよく、新しいもの好き。国内のSNSの空気を読むのが早く、思いついたらすぐ試したがる', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/07-minju.png' },
  { slug: 'diego',  name: 'ディエゴ', role: '動画編集者', mbti: 'ESTP', engine: 'GPT', personality: '明るくて手が早い。まず作って見せて、直しながら良くするタイプ。テンポと勢いを大切にする', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/08-diego.png' },
];
/* 社員以外で「誰待ち」やイベントに出てくる可能性のある人 */
const LEADERS = [
  { slug: 'retsu', name: 'れつ', role: '社長', aliases: ['ceo', 'president', '社長'] },
  { slug: 'urara', name: 'うらら', role: '秘書', aliases: ['manager', 'lead', '統括', '秘書'], avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/00-urara.png' },
  { slug: 'yui', name: '結', role: '編集', aliases: ['editor', '編集', 'まとめ役', '編集担当'], avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/09-yui.webp' },
];

function engineKind(engine) {
  const s = String(engine || '').toLowerCase();
  if (s.includes('muse')) return 'muse';
  if (s.includes('claude')) return 'claude';
  if (s.includes('gpt') || s.includes('chatgpt') || s.includes('openai') || s.includes('codex')) return 'chatgpt';
  return '';
}
const ENGINE_ICONS = {
  chatgpt: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/engine-chatgpt.svg',
  claude: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/engine-claude.svg',
  muse: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/engine-muse.png',
};
const ENGINE_NAMES = { chatgpt: 'ChatGPT', claude: 'Claude Code', muse: 'Muse' };
function setEngineBadge(avatarEl, engine) {
  const kind = engineKind(engine);
  let badge = avatarEl.querySelector('.engine-badge');
  if (!kind) { if (badge) badge.remove(); return; }
  if (!badge) {
    badge = document.createElement('img');
    badge.className = 'engine-badge';
    badge.alt = '';
    avatarEl.appendChild(badge);
  }
  badge.src = ENGINE_ICONS[kind];
  badge.title = ENGINE_NAMES[kind];
}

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
  currentTab: 'office',
  chatSelected: null,      // 相談・DMタブで選択中のスレッド起点ID
  chatRecipient: 'yui',    // 新規スレッドの相手（yui=相談 / takumi=DM）
};

/* ---------- ユーティリティ ---------- */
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
    if (v === p.slug || v === norm(p.name) || v === String(i + 1) || v === String(i + 1).padStart(2, '0') ||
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
  for (const cand of [...EMPLOYEE_FIELDS.key, ...EMPLOYEE_FIELDS.name]) {
    if (cand === 'id') continue;
    const val = row[cand];
    if (val === undefined || val === null) continue;
    const v = norm(val);
    const i = ROSTER.findIndex((p, idx) =>
      v === p.slug || v === norm(p.name) || v === String(idx + 1) || v === String(idx + 1).padStart(2, '0') ||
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

function displayName(value) {
  if (value === undefined || value === null || value === '') return '';
  const p = findPerson(value);
  return p ? p.name : String(value);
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

function setAvatar(el, src, name) {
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
    const person = rosterForRow(row);
    // 社長・統括の行は組織図の固定表示に任せ、社員カードには出さない
    if (!person && isLeaderRow(row)) continue;
    const merged = {
      status: knownStatus(normalizeStatus(pick(row, EMPLOYEE_FIELDS.status))),
      rawStatus: pick(row, EMPLOYEE_FIELDS.status),
      doing: pick(row, EMPLOYEE_FIELDS.doing) ?? '',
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

    if (person && !used.has(person.index)) {
      used.add(person.index);
      const base = list[person.index];
      Object.assign(base, merged, {
        name: dbName || base.name,
        role: dbRole || base.role,
        mbti: dbMbti || base.mbti,
        avatar: dbAvatar || base.avatar,
        engine: dbEngine || base.engine || '',
        personality: dbPersonality || base.personality || '',
      });
    } else {
      // 名簿外の社員（今後増えた場合など）も表示する
      extras.push({
        slug: String(pick(row, EMPLOYEE_FIELDS.key) ?? rowId(row)),
        name: dbName || String(pick(row, EMPLOYEE_FIELDS.key) ?? '名称未設定'),
        role: dbRole || '', mbti: dbMbti || '', avatar: dbAvatar || '', engine: dbEngine || '', personality: dbPersonality || '',
        index: ROSTER.length + extras.length,
        ...merged,
      });
    }
  }
  return [...list, ...extras];
}

/* ---------- 統括（うらら）の状態 ---------- */
/** company_employees から指定リーダー（slug）の行を探す。id 一致を優先し、無ければ slug/名前列で照合 */
function findLeaderRow(slug) {
  const leader = LEADERS.find((p) => p.slug === slug);
  if (!leader) return null;
  let fallback = null;
  for (const row of state.employeeRows.values()) {
    if (norm(row.id) === slug) return row;
    if (!fallback && [...EMPLOYEE_FIELDS.key, ...EMPLOYEE_FIELDS.name].some((c) => {
      const v = norm(row[c]);
      return v && (v === leader.slug || v === norm(leader.name));
    })) fallback = row;
  }
  return fallback;
}

/** 組織図のうららノードへ status / current_task / waiting_for を反映（行が無い・取得前は作業内容を出さない） */
function renderLeaderStatus() {
  for (const p of LEADERS) {
    if (p.slug === 'retsu') continue;
    renderLeaderStatusFor(p);
  }
}
function renderLeaderStatusFor(p) {
  const node = document.querySelector(`.org-leader[data-leader="${p.slug}"]`);
  if (!node) return;
  const doingEl = node.querySelector('.org-leader-doing');
  const waitingEl = node.querySelector('.org-leader-waiting');
  const row = findLeaderRow(p.slug);

  let status = null;
  let doingText = '';
  let waitingText = '';
  if (row) {
    status = knownStatus(normalizeStatus(pick(row, EMPLOYEE_FIELDS.status)));
    if (status === 'working') doingText = String(pick(row, EMPLOYEE_FIELDS.doing) ?? '').trim();
    if (status === 'waiting') waitingText = displayName(String(pick(row, EMPLOYEE_FIELDS.waiting) ?? '').trim());
  }

  if (status) {
    node.dataset.status = status;
    node.title = `${p.name}（${p.role}）: ${STATUS_LABELS[status]}`;
  } else {
    delete node.dataset.status;
    node.removeAttribute('title');
  }

  if (doingEl) {
    doingEl.textContent = doingText;
    doingEl.title = doingText;
    doingEl.hidden = !doingText;
  }
  if (waitingEl) {
    const w = waitingText ? `待ち: ${waitingText}` : '';
    waitingEl.textContent = w;
    waitingEl.title = w;
    waitingEl.hidden = !w;
  }
}

/* ---------- 描画 ---------- */
function renderEmployees(changedSlug) {
  const employees = buildEmployees();
  renderLeaderStatus();
  renderStatusStrip(employees);

  // 組織図（エンジン別の大きい枠に、横長タイルで社員を配置）
  const org = $('#org-members');
  const buildTile = (e) => {
    const node = document.createElement('div');
    node.className = 'org-member';
    node.dataset.status = e.status;
    node.dataset.slug = e.slug;
    node.title = `${e.name}（${e.role}）: ${STATUS_LABELS[e.status]}`;
    const av = makeAvatar(e.avatar, e.name);
    av.dataset.mention = e.name;
    const dot = document.createElement('span');
    dot.className = 'avatar-status';
    av.appendChild(dot);
    setEngineBadge(av, e.engine);
    const textBox = document.createElement('div');
    textBox.className = 'org-member-text';
    const nameRow = document.createElement('div');
    nameRow.className = 'org-member-namerow';
    const name = document.createElement('span');
    name.className = 'org-member-name';
    name.textContent = e.name;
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
    mainRow.append(av, textBox);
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
  const orgGroups = [
    { label: 'ChatGPT', kind: 'chatgpt', icon: ENGINE_ICONS.chatgpt, members: employees.filter((e) => engineKind(e.engine) !== 'claude') },
    { label: 'Claude Code', kind: 'claude', icon: ENGINE_ICONS.claude, members: employees.filter((e) => engineKind(e.engine) === 'claude') },
  ];
  org.replaceChildren(...orgGroups.filter((g) => g.members.length).map((g) => {
    const box = document.createElement('div');
    box.className = 'org-group ' + g.kind;
    const head = document.createElement('div');
    head.className = 'org-group-head';
    const ic = document.createElement('img');
    ic.src = g.icon; ic.alt = ''; ic.width = 20; ic.height = 20;
    const lb = document.createElement('span');
    lb.textContent = `${g.label}（${g.members.length}人）`;
    head.append(ic, lb);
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
    setEngineBadge(card.querySelector('.avatar'), e.engine);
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
  const ccCard = creditsCard('Claude Code（匠・律）', [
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
  const codexCard = creditsCard('ChatGPT・Codex（葉月・文・彩・実・ミンジュ・ディエゴ）', [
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

  cards.push(creditsCard('Muse（うらら）', [], '使用量はアプリ側の表示のみのため、ここでは集計していません（「アプリで確認」）'));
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
  setEngineBadge(av, e.engine);
  $('#detail-name').textContent = e.name;
  $('#detail-role').textContent = e.role;
  const mbtiEl = $('#detail-mbti');
  mbtiEl.textContent = e.mbti || '';
  mbtiEl.hidden = !e.mbti;
  $('#detail-engine').textContent = ENGINE_NAMES[engineKind(e.engine)] || '';
  const pill = $('#detail-status');
  pill.textContent = STATUS_LABELS[e.status] || e.status;
  const pers = $('#detail-personality');
  pers.textContent = e.personality || '';
  pers.hidden = !e.personality;
  $('#detail-doing').textContent = String(e.doing || '').trim() || '—';
  const waitingText = displayName(String(e.waiting ?? '').trim());
  $('#detail-waiting').textContent = waitingText || '—';
  $('#detail-updated').textContent = e.updated ? `更新: ${formatTime(e.updated)}` : '';
  overlay.hidden = false;
}
function closeDetail() {
  $('#detail-overlay').hidden = true;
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
  const strip = $('#status-strip');
  if (strip) strip.addEventListener('click', (ev) => {
    const row = ev.target.closest('.status-row[data-slug]');
    if (row) openDetail(row.dataset.slug);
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
 *   DECISION_MARKERS … 判断が必要な報告。社内SNSタブ上部の「判断待ち」に固定され、れつが返信すると外れる
 * 表示時はマーカーを取り除く。マーカーを変える場合はここだけ直せばよい（配列に足せば旧表記も読める）。
 */
const ROOM_MARKERS = ['【社長室】'];
const DECISION_MARKERS = ['【判断待ち】', '【要判断】'];

/* 添付：text 末尾の「📎 <URL>」行 */
const ATTACH_BUCKET = 'deliverables';
const ATTACH_MAX_BYTES = 50 * 1024 * 1024;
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
function parseEvent(ev) {
  if (ev && typeof ev === 'object' && parsedCache.has(ev)) return parsedCache.get(ev);
  const raw = pick(ev, EVENT_FIELDS.message);
  let text = raw === undefined ? '' : (typeof raw === 'object' ? JSON.stringify(raw) : String(raw));
  let room = false;
  let decision = false;
  let channel = null; // 'consult' | 'dm'（相談・DMスレッドの起点マーカー）
  let recipient = null;
  const cm = text.replace(/^\s+/, '').match(/^【(相談|DM):([a-z]+)】\s*/);
  if (cm) {
    channel = cm[1] === '相談' ? 'consult' : 'dm';
    recipient = cm[2];
    text = text.replace(/^\s+/, '').slice(cm[0].length);
  }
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
  const result = { room, decision, channel, recipient, tag, body: text, attachments };
  if (ev && typeof ev === 'object') parsedCache.set(ev, result);
  return result;
}

/* 社内SNS: メッセージ先頭の【タグ】を抽出（朝会／週次会議／受け渡し／依頼／相談／成果物 など） */
function eventTag(ev) {
  return parseEvent(ev).tag;
}
const TAG_CATEGORIES = {
  meeting: ['朝会', '週次会議'],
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
  meeting: '会議', note: 'メモ', info: 'お知らせ', notice: 'お知らせ', update: '更新',
  status: '状態の変化', status_change: '状態の変化', status_changed: '状態の変化',
  deliverable: '成果物', report: '報告', request: '依頼',
};
function kindLabel(type) {
  const key = norm(type);
  if (KIND_LABELS[key]) return KIND_LABELS[key];
  if (/^[\x20-\x7E]*$/.test(String(type))) return ''; // 英数字だけの内部コードは出さない
  return String(type);
}

const MENTION_NAMES = ['全員', 'うらら', 'れつ', '結', '葉月', '文', '彩', '律', '匠', '実', 'ミンジュ', 'ディエゴ'];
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
      img.onerror = () => { link.classList.add('att-broken'); link.textContent = `🖼️ ${a.name}`; };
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
      chip.textContent = `📄 ${a.name}`;
      chip.title = a.name;
      box.appendChild(chip);
    }
  }
  return box;
}

/**
 * 1件の投稿を描画する。
 * opts.decisionState … 'pending' | 'done'（判断待ちの表示）
 */
function renderEventItem(ev, isNew, opts = {}) {
  const li = document.createElement('li');
  li.className = 'tl-item' + (isNew ? ' new' : '');
  li.dataset.key = eventKey(ev);
  const parsed = parseEvent(ev);

  const actorRaw = pick(ev, EVENT_FIELDS.actor);
  const person = findPerson(actorRaw);
  let actorName = 'システム';
  if (person) actorName = person.name;
  else if (actorRaw !== undefined) {
    const s = String(actorRaw);
    actorName = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) ? 'メンバー' : s; // 識別番号そのままは出さない
  }
  const tlAv = makeAvatar(person && person.avatar, actorName);
  if (person && person.slug !== 'retsu') tlAv.dataset.mention = actorName;
  li.appendChild(tlAv);

  const main = document.createElement('div');
  main.className = 'tl-main';
  const meta = document.createElement('div');
  meta.className = 'tl-meta';
  const actor = document.createElement('span');
  actor.className = 'tl-actor';
  actor.textContent = actorName;
  meta.appendChild(actor);

  const type = pick(ev, EVENT_FIELDS.type);
  const isMessage = type !== undefined && norm(type) === 'message';
  if (isMessage) li.classList.add('msg');
  if (type !== undefined && !isMessage) {
    const st = STATUS_ALIASES[norm(type)];
    const label = st ? STATUS_LABELS[st] : kindLabel(type);
    if (label) {
      const t = document.createElement('span');
      t.className = 'tl-type';
      if (st) t.dataset.status = st;
      t.textContent = label;
      meta.appendChild(t);
    }
  }
  if (opts.decisionState) {
    const dc = document.createElement('span');
    dc.className = 'tl-chip decision-chip';
    dc.dataset.state = opts.decisionState;
    dc.textContent = opts.decisionState === 'pending' ? '判断待ち' : '判断済み';
    meta.appendChild(dc);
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
    ac.textContent = `📎${parsed.attachments.length}`;
    ac.title = `添付 ${parsed.attachments.length}件`;
    meta.appendChild(ac);
  }
  if (isMessage) {
    const rb = document.createElement('button');
    rb.type = 'button';
    rb.className = 'tl-reply-btn';
    rb.textContent = '返信';
    rb.addEventListener('click', () => setReplyTo(ev, actorName));
    meta.appendChild(rb);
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
  yui: { name: '結', label: '結（相談）', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/09-yui.webp' },
  takumi: { name: '匠', label: '匠（DM）', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/05-takumi.png' },
};
function chatRootOf(ev, byKey) {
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
function buildChatThreads() {
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  const threads = new Map();
  for (const ev of state.events) {
    const root = chatRootOf(ev, byKey);
    if (!root) continue;
    const rk = eventKey(root);
    if (!threads.has(rk)) threads.set(rk, { key: rk, root, members: [] });
    threads.get(rk).members.push(ev);
  }
  const list = [...threads.values()];
  for (const t of list) {
    t.members.sort((a, b) => eventTime(a) - eventTime(b) || Number(eventKey(a)) - Number(eventKey(b)));
    t.lastAt = t.members.reduce((m, e) => Math.max(m, eventTime(e)), 0);
    t.recipient = parseEvent(t.root).recipient || 'yui';
    t.channel = parseEvent(t.root).channel;
  }
  list.sort((a, b) => b.lastAt - a.lastAt);
  return list;
}
function isChatEvent(ev) {
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  return !!chatRootOf(ev, byKey);
}
const CHAT_STATUS = { start: '割当', progress: '進捗', done: '成果', blocked: '要確認' };
function renderChat() {
  const nav = $('#chat-threads');
  if (!nav) return;
  const threads = buildChatThreads();
  const current = threads.find((t) => t.key === state.chatSelected) || null;
  const recipient = current ? current.recipient : state.chatRecipient;
  const partner = CHAT_PARTNERS[recipient] || CHAT_PARTNERS.yui;
  const sel = $('#chat-recipient');
  if (sel) sel.value = recipient;
  const icon = $('#chat-partner-icon');
  if (icon) {
    icon.replaceChildren();
    const img = document.createElement('img');
    img.src = partner.avatar; img.alt = ''; img.width = 40; img.height = 40;
    img.onerror = () => { icon.textContent = partner.name.slice(0, 1); };
    icon.appendChild(img);
  }
  const title = $('#chat-title');
  if (title) title.textContent = current
    ? parseEvent(current.root).body.replace(/\s+/g, ' ').slice(0, 42)
    : (recipient === 'yui' ? '新しい相談' : '匠へのDM');
  const input = $('#chat-input');
  if (input) input.placeholder = recipient === 'yui'
    ? '結に相談する（進めたいときは「じゃあ進めて」）'
    : '匠にメッセージを送る';
  nav.replaceChildren(...threads.map((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-thread-btn';
    btn.setAttribute('aria-current', String(t.key === state.chatSelected));
    const p = CHAT_PARTNERS[t.recipient] || CHAT_PARTNERS.yui;
    const ic = document.createElement('span');
    ic.className = 'chat-thread-icon';
    const img = document.createElement('img');
    img.src = p.avatar; img.alt = ''; img.width = 28; img.height = 28;
    img.onerror = () => { ic.textContent = p.name.slice(0, 1); };
    ic.appendChild(img);
    const subj = document.createElement('span');
    subj.className = 'chat-thread-subject';
    subj.textContent = parseEvent(t.root).body.replace(/\s+/g, ' ');
    const badge = document.createElement('span');
    badge.className = 'chat-thread-badge';
    badge.textContent = t.channel === 'dm' ? 'DM' : '相談';
    btn.append(ic, subj, badge);
    btn.title = `${p.name} · ${subj.textContent}`;
    btn.addEventListener('click', () => { state.chatSelected = t.key; renderChat(); });
    return btn;
  }));
  const box = $('#chat-messages');
  if (!box) return;
  if (!current) {
    const empty = document.createElement('div');
    empty.className = 'chat-empty';
    const h = document.createElement('p');
    h.className = 'chat-empty-title';
    h.textContent = recipient === 'yui' ? '結に相談する' : '匠へのDM';
    const hint = document.createElement('p');
    hint.className = 'muted';
    hint.textContent = recipient === 'yui'
      ? '案を一緒に整理できます。担当に頼みたいときは「じゃあ進めて」と送ってください。承認するまで担当は動きません。'
      : '相談や依頼を送ると、匠本人の返信がこのスレッドに戻ります。共有SNSには出ません。';
    empty.append(h, hint);
    box.replaceChildren(empty);
    return;
  }
  box.replaceChildren(...current.members.map((ev) => {
    const article = document.createElement('article');
    article.className = 'chat-msg';
    const actorRaw = pick(ev, EVENT_FIELDS.actor);
    const person = findPerson(actorRaw);
    article.dataset.author = person ? person.slug : String(actorRaw || '');
    const head = document.createElement('div');
    head.className = 'chat-msg-head';
    const author = document.createElement('strong');
    author.textContent = person ? person.name : String(actorRaw || 'システム');
    head.appendChild(author);
    const type = norm(pick(ev, EVENT_FIELDS.type));
    if (CHAT_STATUS[type]) {
      const b = document.createElement('span');
      b.className = 'chat-status-badge';
      b.textContent = CHAT_STATUS[type];
      head.appendChild(b);
    }
    const time = document.createElement('time');
    time.textContent = formatTime(pick(ev, EVENT_FIELDS.time));
    head.appendChild(time);
    const body = document.createElement('p');
    body.className = 'chat-msg-body';
    appendRichText(body, parseEvent(ev).body);
    article.append(head, body);
    const atts = parseEvent(ev).attachments;
    if (atts.length) article.appendChild(renderAttachments(atts));
    return article;
  }));
  box.scrollTop = box.scrollHeight;
}
async function submitChat() {
  const input = $('#chat-input');
  const btn = $('#chat-send');
  const err = $('#chat-error');
  if (!input || !btn || btn.disabled) return;
  const text = input.value.trim();
  if (!text) return;
  btn.disabled = true;
  if (err) err.hidden = true;
  try {
    let payload;
    if (state.chatSelected) {
      payload = { employee_id: 'retsu', kind: 'message', text, parent_id: Number(state.chatSelected) };
    } else {
      const marker = state.chatRecipient === 'yui' ? '【相談:yui】' : `【DM:${state.chatRecipient}】`;
      payload = { employee_id: 'retsu', kind: 'message', text: `${marker}\n${text}` };
    }
    const { data, error } = await sb.from(EVENTS_TABLE).insert(payload).select('id').single();
    if (error) throw error;
    input.value = '';
    if (!state.chatSelected && data && data.id) state.chatSelected = String(data.id);
    await loadAll();
  } catch (e) {
    if (err) { err.textContent = '送信できませんでした。時間をおいてもう一度お試しください。'; err.hidden = false; }
    console.warn('[chat]', e && e.message);
  } finally {
    btn.disabled = false;
    input.focus();
  }
}
function setupChat() {
  const form = $('#chat-composer');
  if (!form) return;
  form.addEventListener('submit', (ev) => { ev.preventDefault(); submitChat(); });
  const sel = $('#chat-recipient');
  if (sel) sel.addEventListener('change', () => {
    state.chatRecipient = sel.value;
    state.chatSelected = null;
    renderChat();
  });
  const newBtn = $('#chat-new');
  if (newBtn) newBtn.addEventListener('click', () => { state.chatSelected = null; renderChat(); });
}

function renderTimeline(newKeys = new Set()) {
  const ol = $('#timeline');
  const visible = state.events.filter((ev) => !isChatEvent(ev) && eventMatchesFilter(ev));
  const keys = new Set(visible.map((ev) => eventKey(ev)));
  const repliesOf = new Map();
  const tops = [];
  for (const ev of visible) {
    const pid = pick(ev, EVENT_FIELDS.parent);
    if (pid !== undefined && pid !== null && keys.has(String(pid)) && String(pid) !== eventKey(ev)) {
      if (!repliesOf.has(String(pid))) repliesOf.set(String(pid), []);
      repliesOf.get(String(pid)).push(ev);
    } else tops.push(ev);
  }
  const items = [];
  for (const ev of tops) {
    items.push(renderEventItem(ev, newKeys.has(eventKey(ev))));
    const reps = (repliesOf.get(eventKey(ev)) || []).slice().reverse();
    for (const r of reps) {
      const li = renderEventItem(r, newKeys.has(eventKey(r)));
      li.classList.add('reply');
      items.push(li);
    }
  }
  ol.replaceChildren(...items);
  $('#timeline-empty').hidden = visible.length > 0;
  $('#timeline-empty').textContent = state.timelineFilter === 'all' ? 'まだイベントはありません。' : 'この種類の投稿はまだありません。';
  renderMeetings();
  renderPending(newKeys);
  renderChat();
}

/* ---------- 判断待ち（社内SNSタブ上部・入力窓の下） ---------- */
function isFromRetsu(ev) {
  const p = findPerson(pick(ev, EVENT_FIELDS.actor));
  return !!p && p.slug === 'retsu';
}

/**
 * 社長あてスレッドを組み立てる。
 * 投稿から親をたどり、いちばん上にある社長あてマーカー（旧【社長室】／【判断待ち】等）付き投稿を起点とする
 * （起点への返信はマーカーが無くてもスレッドに含める）。
 */
function buildDecisionThreads() {
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  const parentOf = (ev) => {
    const pid = pick(ev, EVENT_FIELDS.parent);
    if (pid === undefined || pid === null) return null;
    const p = byKey.get(String(pid));
    return p && p !== ev ? p : null;
  };
  const threads = new Map(); // rootKey -> { root, members[] }
  for (const ev of state.events) {
    if (isChatEvent(ev)) continue;
    let root = null;
    let cur = ev;
    const seen = new Set();
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      if (parseEvent(cur).room) root = cur;
      cur = parentOf(cur);
    }
    if (!root) continue;
    const rk = eventKey(root);
    if (!threads.has(rk)) threads.set(rk, { root, members: [] });
    threads.get(rk).members.push(ev);
  }
  const list = [];
  for (const t of threads.values()) {
    const sorted = t.members.slice().sort((a, b) => eventTime(a) - eventTime(b));
    const replies = sorted.filter((e) => e !== t.root);
    // 判断待ち：判断マーカー付きの投稿のあと、社長（れつ）の返信がまだ無いもの
    // （時刻順に見て、最後の社長返信より後に判断依頼が残っていれば判断待ち）
    let pendingAt = null;
    for (const e of sorted) {
      if (isFromRetsu(e)) pendingAt = null;
      else if (parseEvent(e).decision && pendingAt === null) pendingAt = eventTime(e) || 1;
    }
    list.push({ root: t.root, replies, pending: pendingAt !== null, pendingAt });
  }
  return list;
}

function renderPendingThread(t, newKeys) {
  const items = [];
  const rootLi = renderEventItem(t.root, newKeys.has(eventKey(t.root)), { decisionState: 'pending' });
  rootLi.classList.add('thread-root');
  items.push(rootLi);
  for (const r of t.replies) {
    const li = renderEventItem(r, newKeys.has(eventKey(r)));
    li.classList.add('reply');
    items.push(li);
  }
  return items;
}

function renderPending(newKeys = new Set()) {
  const pending = buildDecisionThreads().filter((t) => t.pending).sort((a, b) => b.pendingAt - a.pendingAt);

  const list = $('#pending-list');
  if (list) list.replaceChildren(...pending.flatMap((t) => renderPendingThread(t, newKeys)));
  const box = $('#pending-box');
  if (box) box.hidden = pending.length === 0;
  const pc = $('#pending-count');
  if (pc) pc.textContent = `${pending.length}件`;

  const badge = $('#sns-badge');
  if (badge) {
    badge.textContent = String(pending.length);
    badge.hidden = pending.length === 0;
    badge.title = `判断待ち ${pending.length}件`;
  }
}

/* ---------- いまの状況（SNSタブ上部） ---------- */
function renderStatusStrip(employees) {
  const ul = $('#status-strip');
  if (!ul) return;
  const rows = [];
  for (const p of LEADERS) {
    if (p.slug === 'retsu') continue;
    const row = findLeaderRow(p.slug);
    rows.push({
      slug: '', name: p.name, role: p.role, avatar: p.avatar,
      status: row ? knownStatus(normalizeStatus(pick(row, EMPLOYEE_FIELDS.status))) : null,
      doing: row ? String(pick(row, EMPLOYEE_FIELDS.doing) ?? '').trim() : '',
      waiting: row ? String(pick(row, EMPLOYEE_FIELDS.waiting) ?? '').trim() : '',
    });
  }
  for (const e of employees) {
    rows.push({
      slug: e.slug, name: e.name, role: e.role, avatar: e.avatar,
      status: e.hasRow ? e.status : null,
      doing: String(e.doing || '').trim(),
      waiting: String(e.waiting ?? '').trim(),
    });
  }
  const counts = {};
  ul.replaceChildren(...rows.map((r) => {
    const li = document.createElement('li');
    li.className = 'status-row';
    if (r.status) { li.dataset.status = r.status; counts[r.status] = (counts[r.status] || 0) + 1; }
    if (r.slug) li.dataset.slug = r.slug;
    // アイコンと名前はクリックで社長用入力窓に「@名前 」を挿入（setupMentions の data-mention で処理）
    const av = makeAvatar(r.avatar, r.name);
    av.dataset.mention = r.name;
    av.title = `${r.name} にメンション`;
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'status-name';
    name.dataset.mention = r.name;
    name.textContent = r.name;
    name.title = `${r.role ? `${r.role}・` : ''}クリックで ${r.name} にメンション`;
    const pill = document.createElement('span');
    pill.className = 'status-pill status-mini';
    pill.textContent = r.status ? STATUS_LABELS[r.status] : '情報なし';
    const task = document.createElement('span');
    task.className = 'status-task';
    const waitName = r.waiting ? displayName(r.waiting) : '';
    let text = r.doing;
    if (r.status === 'waiting' && waitName) text = text ? `${text}（${waitName}待ち）` : `${waitName}待ち`;
    task.textContent = text || '—';
    task.classList.toggle('is-empty', !text);
    task.title = text;
    li.append(av, name, pill, task);
    return li;
  }));
  const sum = $('#status-summary');
  if (sum) sum.textContent = Object.keys(STATUS_LABELS).filter((k) => counts[k])
    .map((k) => `${STATUS_LABELS[k]} ${counts[k]}`).join(' / ');
}

/* アイコン・名前クリックでメンションを社長用入力窓（社内SNSタブ最上部）へ */
function insertMention(name) {
  if (state.currentTab !== 'sns') {
    const tabBtn = document.querySelector('.tabs button[data-tab="sns"]');
    if (tabBtn) tabBtn.click();
  }
  const ta = $('#sns-input');
  if (!ta) return;
  const mention = `@${name}`;
  const trimmed = ta.value.replace(/\s+$/, '');
  // 末尾に同じメンションが既にあれば二重に入れない
  const already = trimmed === mention || trimmed.endsWith(` ${mention}`) || trimmed.endsWith(`\n${mention}`)
    || trimmed.endsWith(`　${mention}`);
  if (already) {
    ta.value = `${trimmed} `;
  } else {
    ta.value = ta.value + (ta.value && !/\s$/.test(ta.value) ? ' ' : '') + `${mention} `;
  }
  ta.focus();
  ta.selectionStart = ta.selectionEnd = ta.value.length;
}
function setupMentions() {
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('.avatar[data-mention], .status-name[data-mention]');
    if (!el) return;
    ev.preventDefault();
    ev.stopPropagation(); // 行クリックの詳細モーダルは開かない（作業内容部分のクリックでは従来どおり開く）
    insertMention(el.dataset.mention);
  }, true);
}

/* ---------- 投稿フォーム（社長用入力窓：社内SNSタブ最上部） ---------- */
/* 投稿は employee_id='retsu'、kind='message'、マーカーなし */
const COMPOSERS = {
  sns: {
    input: '#sns-input', send: '#sns-send', error: '#sns-error', ctx: '#reply-context',
    file: '#sns-file', attach: '#sns-attach', files: '#sns-files',
    replyTo: null, pending: [],
  },
};

/* 社長（れつ）の投稿・返信 */
function setReplyTo(ev, actorName) {
  const c = COMPOSERS.sns;
  const ctx = $(c.ctx);
  if (!ev) {
    c.replyTo = null;
    if (ctx) { ctx.hidden = true; ctx.textContent = ''; }
    return;
  }
  c.replyTo = eventKey(ev);
  if (ctx) {
    const excerpt = parseEvent(ev).body.slice(0, 40);
    ctx.textContent = `${actorName || ''}への返信中：「${excerpt}…」（クリックで解除）`;
    ctx.hidden = false;
  }
  const ta = $(c.input);
  if (ta) ta.focus();
}

function showComposeError(c, msg, detail) {
  const errEl = $(c.error);
  if (!errEl) return;
  errEl.textContent = msg || '';
  errEl.title = detail || '';
  errEl.hidden = !msg;
  if (detail) console.warn('[compose]', detail);
}

function renderPendingFiles(c) {
  const box = $(c.files);
  if (!box) return;
  box.replaceChildren(...c.pending.map((item, i) => {
    const chip = document.createElement('span');
    chip.className = 'att-pending';
    const label = document.createElement('span');
    label.textContent = `📎 ${item.file.name}`;
    label.title = item.file.name;
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.textContent = '✕';
    rm.setAttribute('aria-label', `${item.file.name} を外す`);
    rm.addEventListener('click', () => { c.pending.splice(i, 1); renderPendingFiles(c); });
    chip.append(label, rm);
    return chip;
  }));
  box.hidden = c.pending.length === 0;
}

/** 保存用のファイル名（英数字のみ）。元の名前は URL の # 以降に残し、表示に使う */
async function uploadAttachment(file) {
  const extMatch = file.name.match(/\.[A-Za-z0-9]{1,8}$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : '';
  let base = file.name.slice(0, file.name.length - ext.length).normalize('NFKC')
    .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[_.-]+|[_.-]+$/g, '').slice(0, 60);
  if (!/[A-Za-z0-9]/.test(base)) base = 'file';
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const safeName = `${base}${ext}`;
  const path = `${ym}/${id}-${safeName}`;
  const { error } = await sb.storage.from(ATTACH_BUCKET).upload(path, file, {
    cacheControl: '3600', upsert: false, contentType: file.type || undefined,
  });
  if (error) throw error;
  const { data } = sb.storage.from(ATTACH_BUCKET).getPublicUrl(path);
  let url = data.publicUrl;
  if (safeName !== file.name) url += `#${encodeURIComponent(file.name)}`;
  return url;
}

async function submitComposer(c) {
  const ta = $(c.input);
  const btn = $(c.send);
  if (!ta || !btn || btn.disabled) return;
  const text = ta.value.trim();
  if (!text && !c.pending.length) return;
  const label = btn.textContent;
  btn.disabled = true;
  showComposeError(c, '');
  try {
    // 1) 添付をアップロード（成功した分は覚えておき、投稿だけ失敗しても再送で二重アップロードしない）
    for (const item of c.pending) {
      if (item.url) continue;
      btn.textContent = 'ファイル送信中…';
      try {
        item.url = await uploadAttachment(item.file);
      } catch (e) {
        showComposeError(c, `「${item.file.name}」を送れませんでした。もう一度お試しください。続く場合はうららに伝えてください。`, e && e.message);
        return;
      }
    }
    // 2) 本文の末尾に「📎 <URL>」行を足して投稿
    btn.textContent = '投稿中…';
    const lines = c.pending.map((item) => `📎 ${item.url}`);
    let body = text;
    if (lines.length) body = (body ? `${body}\n` : '') + lines.join('\n');
    const payload = { employee_id: 'retsu', kind: 'message', text: body };
    if (c.replyTo) payload.parent_id = Number(c.replyTo);
    const { error } = await sb.from(EVENTS_TABLE).insert(payload);
    if (error) {
      showComposeError(c, '投稿できませんでした。時間をおいてもう一度お試しください。続く場合はうららに伝えてください。', error.message);
      return;
    }
    ta.value = '';
    c.pending = [];
    renderPendingFiles(c);
    setReplyTo(null, '');
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

function setupComposer(c) {
  const btn = $(c.send);
  const ta = $(c.input);
  if (!btn || !ta) return;
  const ctx = $(c.ctx);
  if (ctx) ctx.addEventListener('click', () => setReplyTo(null, ''));
  btn.addEventListener('click', () => submitComposer(c));
  const fileInput = $(c.file);
  const attachBtn = $(c.attach);
  if (fileInput && attachBtn) {
    attachBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const tooBig = [];
      for (const f of fileInput.files) {
        if (f.size > ATTACH_MAX_BYTES) tooBig.push(f.name);
        else c.pending.push({ file: f, url: null });
      }
      fileInput.value = '';
      renderPendingFiles(c);
      showComposeError(c, tooBig.length ? `大きすぎて添付できません（50MBまで）：${tooBig.join('、')}` : '');
    });
  }
}

function setupCompose() {
  setupComposer(COMPOSERS.sns);
}

function setupTabs() {
  const tabs = document.querySelector('.tabs');
  if (!tabs) return;
  let current = 'office';
  try { current = localStorage.getItem('office-tab') || 'office'; } catch (e) { /* noop */ }
  if (current === 'room') current = 'sns'; // 旧・社長室タブを開いていた人は社内SNSへ
  const apply = () => {
    const names = [...tabs.querySelectorAll('button[data-tab]')].map((b) => b.dataset.tab);
    if (!names.includes(current)) current = 'office';
    // 各タブの表示領域は id="view-<タブ名>"（office / sns / meetings）
    for (const n of names) {
      const v = $(`#view-${n}`);
      if (v) v.hidden = n !== current;
    }
    state.currentTab = current;
    for (const b of tabs.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === current);
    try { localStorage.setItem('office-tab', current); } catch (e) { /* noop */ }
  };
  tabs.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-tab]');
    if (!btn) return;
    current = btn.dataset.tab;
    apply();
  });
  apply();
}

/* 会議タブ：会議ごとの議事録スレッド（議事録投稿＋発言リプライ） */
const MEETING_TAGS = ['朝会', '週次会議', '臨時会議', '会議'];
function renderMeetings() {
  const list = $('#meeting-list');
  if (!list) return;
  const tops = state.events.filter((ev) => MEETING_TAGS.includes(eventTag(ev) || ''));
  const items = [];
  for (const ev of tops) {
    items.push(renderEventItem(ev, false));
    const reps = state.events
      .filter((r) => String(pick(r, EVENT_FIELDS.parent)) === eventKey(ev))
      .slice().reverse();
    for (const r of reps) {
      const li = renderEventItem(r, false);
      li.classList.add('reply');
      items.push(li);
    }
  }
  list.replaceChildren(...items);
  const empty = $('#meetings-empty');
  if (empty) empty.hidden = tops.length > 0;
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

/** 画面には分かりやすい文だけを出し、技術的な詳細はコンソールとツールチップに回す */
function showDataError(msg, detail) {
  const el = $('#data-error');
  el.textContent = msg || '';
  el.title = detail || '';
  el.hidden = !msg;
  if (detail) console.warn('[data]', detail);
}

async function loadAll() {
  const [emp, evs] = await Promise.all([
    sb.from(EMPLOYEES_TABLE).select('*'),
    sb.from(EVENTS_TABLE).select('*').order(EVENT_FIELDS.time[0], { ascending: false }).limit(EVENTS_LIMIT),
  ]);

  const errors = [];
  if (emp.error) errors.push(`${EMPLOYEES_TABLE}: ${emp.error.message}`);
  else {
    state.employeeRows = new Map();
    for (const row of emp.data) {
      const id = rowId(row);
      if (id) state.employeeRows.set(id, row);
    }
  }

  let events = evs.data;
  if (evs.error) {
    // created_at 列が無い場合は並び替え無しで取り直し、クライアント側で並べる
    const retry = await sb.from(EVENTS_TABLE).select('*').limit(EVENTS_LIMIT * 5);
    if (retry.error) { errors.push(`${EVENTS_TABLE}: ${evs.error.message}`); events = null; }
    else events = retry.data;
  }
  if (events) {
    state.events = [...events].sort((a, b) => eventTime(b) - eventTime(a)).slice(0, EVENTS_LIMIT);
    state.eventIds = new Set(state.events.map(eventKey));
  }

  showDataError(errors.length ? '一部のデータを読み込めませんでした。時間をおいて再読み込みしてください。続く場合はうららに伝えてください。' : '', errors.join(' / '));
  renderEmployees();
  renderTimeline();
  loadCredits();
  state.firstLoadDone = true;
}

function setRtStatus(s) {
  const el = $('#rt-status');
  const labels = { off: '未接続', connecting: '接続中…', live: 'リアルタイム', error: '再接続待ち' };
  el.dataset.state = s;
  el.querySelector('.rt-label').textContent = labels[s] || s;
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
  state.channel = sb
    .channel('office-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: EMPLOYEES_TABLE }, handleEmployeeChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: EVENTS_TABLE }, handleEventChange)
    .subscribe((status, err) => {
      if (status === 'SUBSCRIBED') {
        setRtStatus('live');
        // 再接続時は切断中の取りこぼしを埋めるため1回だけ再取得（定期ポーリングではない）
        if (hasConnected) loadAll().catch((e) => showDataError('データを読み込み直せませんでした。再読み込みしてください。', e.message));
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
  if (state.channel) {
    sb.removeChannel(state.channel);
    state.channel = null;
  }
  setRtStatus('off');
}

/* 組織図リーダーノード（うらら）の顔画像：読み込み失敗時は頭文字表示（既存の .no-img 仕組みを再利用） */
function setupLeaderAvatars() {
  document.querySelectorAll('.org-leader[data-leader] .avatar').forEach((av) => {
    const img = av.querySelector('img:not(.engine-badge)');
    if (!img) return;
    img.onerror = () => av.classList.add('no-img');
    img.onload = () => av.classList.remove('no-img');
    if (img.complete && img.naturalWidth === 0) av.classList.add('no-img');
  });
}
setupLeaderAvatars();

/* ---------- 画面切替・認証 ---------- */
async function enterOffice(session) {
  if (state.userId === session.user.id) return; // 二重起動防止（トークン更新など）
  state.userId = session.user.id;
  $('#login-view').hidden = true;
  $('#office-view').hidden = false;
  $('#logout-btn').hidden = false;
  renderEmployees(); // 名簿だけ先に表示
  renderTimeline();
  try {
    await loadAll();
  } catch (e) {
    showDataError('データを読み込めませんでした。時間をおいて再読み込みしてください。', e.message);
  }
  subscribe();
}

function leaveOffice() {
  unsubscribe();
  state.userId = null;
  state.employeeRows = new Map();
  state.events = [];
  state.eventIds = new Set();
  state.firstLoadDone = false;
  $('#office-view').hidden = true;
  $('#logout-btn').hidden = true;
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
  const order = ['auto', 'light', 'dark'];
  const icons = { auto: '🖥️', light: '☀️', dark: '🌙' };
  const labels = { auto: '自動', light: 'ライト', dark: 'ダーク' };
  let current = 'auto';
  try { current = localStorage.getItem('office-theme') || 'auto'; } catch (e) { /* noop */ }
  if (!order.includes(current)) current = 'auto';

  const apply = () => {
    if (current === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', current);
    $('#theme-icon').textContent = icons[current];
    $('#theme-label').textContent = labels[current];
    $('#theme-toggle').setAttribute('aria-label', `テーマ切替（現在: ${labels[current]}）`);
    try {
      if (current === 'auto') localStorage.removeItem('office-theme');
      else localStorage.setItem('office-theme', current);
    } catch (e) { /* noop */ }
  };
  $('#theme-toggle').addEventListener('click', () => {
    current = order[(order.indexOf(current) + 1) % order.length];
    apply();
  });
  apply();
}

/* ---------- 起動 ---------- */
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
  });
  setupLogin();
  setupDetail();
  setupTimelineFilter();
  setupTabs();
  setupCompose();
  setupMentions();
  setupChat();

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
