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
  { slug: 'fumi',   name: '文',   role: '脚本ライター',     mbti: 'ENFP', engine: 'GPT',         personality: '明るく元気。アイデアが次々浮かび、場を盛り上げる', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/02-fumi-20261211.png' },
  { slug: 'aya',    name: '蒼（旧・彩）', aliases: ['彩', '蒼', 'あおい'], role: 'イラストレーター', mbti: 'ISFP', engine: 'GPT',         personality: '柔らかく穏やか。感性が豊かで、見た目の心地よさを大切にする', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/03-aoi-final-20261211.png' },
  { slug: 'ritsu',  name: '律',   role: '動画編集者',       mbti: 'ISTP', engine: 'Claude Code', personality: 'クールで職人気質。無駄な作業を嫌い、道具と工程を最適化する', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/04-ritsu-final-20261211.png' },
  { slug: 'takumi', name: '匠',   role: 'エンジニア',       mbti: 'ISTJ', engine: 'Claude Code', personality: '真面目で几帳面。大きな構築を設計から堅実に進める', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/05-takumi.png' },
  { slug: 'minori', name: '実',   role: '運用担当',         mbti: 'ESFJ', engine: 'GPT',         personality: '親しみやすく面倒見がいい。全体の予定と抜け漏れに目が届く', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/06-minori-final-20261211.png' },
  { slug: 'minju',  name: 'ミンジュ', role: '国内トレンド＆SNS担当', mbti: 'ENTP', engine: 'GPT', personality: 'テンポがよく、新しいもの好き。国内のSNSの空気を読むのが早く、思いついたらすぐ試したがる', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/07-minju-20261211.png' },
  { slug: 'diego',  name: 'ディエゴ', role: '動画編集者', mbti: 'ESTP', engine: 'GPT', personality: '明るくて手が早い。まず作って見せて、直しながら良くするタイプ。テンポと勢いを大切にする', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/08-diego.png' },
  // 既存社員の番号を維持するため、名簿には末尾で追加する。
  { slug: 'yui', name: '結', role: '編集・統括', mbti: 'INTJ', engine: 'GPT', aliases: ['editor', '編集', 'まとめ役', '編集担当'], avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/09-yui-final-20261211.png' },
  { slug: 'nagi', name: 'マリナ（旧・凪）', role: 'エンジニア（2人目・試験採用）', mbti: 'ISFJ', engine: 'GPT', personality: '穏やかで記録が丁寧。既存仕様を尊重し、差分の再現や検証から取りこぼしを拾う', aliases: ['凪', 'マリナ', 'marina'], avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/10-marina-final-20261211.png' },
];
/* 社員以外で「誰待ち」やイベントに出てくる可能性のある人 */
const LEADERS = [
  { slug: 'retsu', name: 'れつ', role: '社長', aliases: ['ceo', 'president', '社長'] },
  { slug: 'urara', name: 'うらら', role: '秘書', engine: 'Muse', aliases: ['manager', 'lead', '統括', '秘書'], avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/00-urara.png' },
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
  officePage: 'home',
  officePanel: 'week',
  project: 'ikimono',
  threadDetail: null,
  expandedThreads: new Set(), // SNS集約カードで展開中のスレッド起点ID
  expandedMeetings: new Set(), // 会議カードで展開中の起点ID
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
    // 社長・秘書の行は組織図の固定表示に任せる。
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

    if (person?.slug === 'yui') {
      // 固定プロフィールで表示し、同じ社員を指す別行より正規 ID の状態を優先する。
      if (!used.has(person.index) || norm(row.id) === 'yui') {
        used.add(person.index);
        Object.assign(list[person.index], merged, { personality: dbPersonality || '' });
      }
      continue;
    }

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

function uraraProfile() {
  const leader = LEADERS.find((person) => person.slug === 'urara');
  const row = findLeaderRow(leader.slug) || {};
  return {
    ...leader,
    name: pick(row, EMPLOYEE_FIELDS.name) || leader.name,
    avatar: pick(row, EMPLOYEE_FIELDS.avatar) || leader.avatar,
    mbti: pick(row, EMPLOYEE_FIELDS.mbti),
    personality: pick(row, EMPLOYEE_FIELDS.personality),
    status: knownStatus(normalizeStatus(pick(row, EMPLOYEE_FIELDS.status))),
    doing: pick(row, EMPLOYEE_FIELDS.doing),
    waiting: pick(row, EMPLOYEE_FIELDS.waiting),
    updated: pick(row, EMPLOYEE_FIELDS.updated),
  };
}

function renderMentionBar(members) {
  $('#sns-mentions').replaceChildren(...members.map((member) => {
    const name = member.name.split(/[（(]/, 1)[0].trim() || member.name;
    const item = document.createElement('div');
    item.className = 'mention-member';
    const portrait = officeButton('', () => openDetail(member.slug), 'mention-face');
    portrait.setAttribute('aria-label', name + 'のプロフィールを開く');
    portrait.append(makeAvatar(member.avatar || CHAT_PARTNERS[member.slug]?.avatar, name));
    const mention = officeButton('@' + name, () => insertMention(name), 'mention-name');
    mention.setAttribute('aria-label', '@' + name + ' を挿入');
    item.append(portrait, mention);
    return item;
  }));
}

/* ---------- 描画 ---------- */
function renderEmployees(changedSlug) {
  const employees = buildEmployees();
  renderLeaderStatus();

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
  const orgGroups = [
    { label: 'ChatGPT', kind: 'chatgpt', icon: ENGINE_ICONS.chatgpt, members: employees.filter((e) => engineKind(e.engine) !== 'claude').sort((a, b) => Number(b.slug === 'yui') - Number(a.slug === 'yui')) },
    { label: 'Claude Code', kind: 'claude', icon: ENGINE_ICONS.claude, members: employees.filter((e) => engineKind(e.engine) === 'claude') },
  ];
  renderMentionBar([uraraProfile(), ...orgGroups.flatMap((group) => group.members)]);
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
  const codexCard = creditsCard('ChatGPT・Codex（結・葉月・文・蒼・実・ミンジュ・ディエゴ・マリナ）', [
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
  const e = slug === 'urara' ? uraraProfile() : buildEmployees().find((x) => x.slug === slug);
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
  $('.org-leader[data-leader="urara"] .profile-trigger').addEventListener('click', () => openDetail('urara'));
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
  let channel = null; // 'consult' | 'dm' | 'pj'（スレッド起点マーカー）
  let recipient = null;
  const cm = text.replace(/^\s+/, '').match(/^【(相談|DM|PJ):([a-z0-9-]+)】\s*/);
  if (cm) {
    channel = cm[1] === '相談' ? 'consult' : cm[1] === 'DM' ? 'dm' : 'pj';
    recipient = cm[2];
    text = text.replace(/^\s+/, '').slice(cm[0].length);
  }
  const purposeMarker = /\n?\[(?:notice|record|周知|記録)\]/gi;
  const informational = purposeMarker.test(text);
  text = text.replace(purposeMarker, '');
  // task.py の機械マーカー（[task:NNN] 等。[ref:NNN] は再開時の紐付け用）は表示しない
  text = text.replace(/\n?\[(?:task|employee|dedupe|ref):[^\]]*\]/g, '').replace(/\s+$/, '');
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
 * opts.decisionState … 'pending' | 'done'（判断待ちの表示）
 */
function renderEventItem(ev, isNew, opts = {}) {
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
  if (person) actorName = person.name;
  else if (actorRaw !== undefined) {
    const s = String(actorRaw);
    actorName = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) ? 'メンバー' : s; // 識別番号そのままは出さない
  }
  const tlAv = makeAvatar(person && person.avatar, actorName);
  const profileSlug = person?.slug !== 'retsu' ? person?.slug : null;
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
    ac.append(iconSvg('attach_file'), document.createTextNode(String(parsed.attachments.length)));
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
  yui: { name: '結', label: '結（案の相談）', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/09-yui-final-20261211.png' },
  takumi: { name: '匠', label: '匠（DM）', avatar: 'https://dylfcivhonwjtfpdeosb.supabase.co/storage/v1/object/public/avatars/05-takumi.png' },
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
      : `受け付けていますが、返信が遅れています（${elapsed}）。続く場合はうららに伝えてください`;
  el.replaceChildren(iconSvg('check'), document.createTextNode(` ${msg}`));
}
setInterval(() => {
  document.querySelectorAll('.waiting-indicator').forEach(updateWaitingIndicator);
}, 1000);
const LIFECYCLE_KINDS = ['start', 'progress', 'blocked', 'wait'];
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
function isSharedEvent(ev, byKey) {
  if (chatRootOf(ev, byKey)) return false;
  const root = threadRootIn(ev, byKey);
  return !!root && pick(root, EVENT_FIELDS.parent) == null;
}
function buildSnsThreads() {
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  const threads = new Map();
  for (const ev of state.events) {
    if (!isSharedEvent(ev, byKey)) continue;
    const root = threadRootIn(ev, byKey);
    const rk = eventKey(root);
    if (!threads.has(rk)) threads.set(rk, { key: rk, root, members: [], sns: true });
    threads.get(rk).members.push(ev);
  }
  const list = [...threads.values()];
  for (const t of list) {
    t.members.sort((a, b) => eventTime(a) - eventTime(b) || Number(eventKey(a)) - Number(eventKey(b)));
    t.lastAt = t.members.reduce((m, e) => Math.max(m, eventTime(e)), 0);
    const pj = pjRootOf(t.root, byKey);
    t.project = pj ? parseEvent(pj).recipient : null;
  }
  list.sort((a, b) => b.lastAt - a.lastAt);
  return list;
}

/* task.py compute_state と同じ推論で、未完了タスク（開始イベントID）の集合を返す */
let openTaskCache = null;
let openTaskCacheKey = '';
function computeOpenTaskIds() {
  const cacheKey = state.events.length ? `${state.events.length}:${eventKey(state.events[0])}` : 'empty';
  if (openTaskCache && openTaskCacheKey === cacheKey) return openTaskCache;
  const byEmp = new Map();
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  const sorted = state.events.filter((e) => isSharedEvent(e, byKey)).sort((a, b) => Number(eventKey(a)) - Number(eventKey(b)));
  for (const e of sorted) {
    const kind = norm(pick(e, EVENT_FIELDS.type));
    const emp = String(pick(e, EVENT_FIELDS.actor) || '');
    const text = String(pick(e, EVENT_FIELDS.message) || '');
    const m = text.match(/\[task:(\d+)\]/);
    const taskId = m ? m[1] : null;
    if (!byEmp.has(emp)) byEmp.set(emp, { tasks: new Map(), order: [] });
    const rec = byEmp.get(emp);
    if (kind === 'start') {
      rec.tasks.set(eventKey(e), { parent: pick(e, EVENT_FIELDS.parent) ?? null });
      rec.order.push(eventKey(e));
    } else if (kind === 'done' || kind === 'blocked') {
      let target = taskId && rec.tasks.has(taskId) ? taskId : null;
      if (!target && rec.order.length) {
        const parent = pick(e, EVENT_FIELDS.parent);
        if (parent !== undefined && parent !== null) {
          target = rec.order.find((i) => String(rec.tasks.get(i).parent) === String(parent))
            || rec.order.find((i) => Number(i) > Number(parent))
            || rec.order[rec.order.length - 1];
        } else {
          target = rec.order[rec.order.length - 1];
        }
      }
      if (target && kind === 'done') {
        rec.tasks.delete(target);
        rec.order = rec.order.filter((i) => i !== target);
      }
    }
  }
  const open = new Set();
  for (const rec of byEmp.values()) for (const id of rec.order) open.add(id);
  openTaskCache = open;
  openTaskCacheKey = cacheKey;
  return open;
}
/* ---------- 要確認の解消（event 389） ----------
 * ブロック/待ち（要確認）のあとに、同じ件の開始・進捗・完了が来ていれば要確認として残さない。
 *  ・同じスレッド（parent_id 系列）… 最後のライフサイクルを正とする（task_start 等の別名も同じ種別として扱う）
 *  ・別スレッド … 機械的な紐付けがある場合だけ後続とみなす。テキストの似かよりでは束ねない。
 *      根拠1: 同じ [task:N] マーカー（task.py が本文末尾に付ける。表示はしない）
 *      根拠2: 後続が開始イベントで、そのイベントID＝要確認側の [task:N]（N の開始そのもの）
 *      根拠3: [ref:N] マーカー（N＝要確認イベントのID／そのスレッド起点ID／タスクID。再開時に付ける）
 *      根拠4: task_id 列・meta.task_id／（後続側のみ）meta.ref_event・meta.root_id（ある場合）
 *    本文中の「task 382」等の自由記述は根拠にしない（並行作業の言及などで無関係な件を消すおそれがあるため）。 */
const LIFE_ALIASES = {
  start: 'start', started: 'start', task_start: 'start', task_started: 'start', begin: 'start',
  progress: 'progress', task_progress: 'progress',
  done: 'done', complete: 'done', completed: 'done', finish: 'done', finished: 'done', task_done: 'done', task_completed: 'done',
  blocked: 'blocked', wait: 'wait',
};
function lifeKind(ev) {
  return LIFE_ALIASES[norm(pick(ev, EVENT_FIELDS.type))] || null;
}
function eventMeta(ev) {
  let m = ev && ev.meta;
  if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = null; } }
  return m && typeof m === 'object' ? m : {};
}
/** 機械的な紐付けキー（task:N / ev:N）。asSuccessor=true のときは後続側として、開始イベント自身のIDもタスクIDに数える */
function linkKeysOf(ev, asSuccessor) {
  const keys = new Set();
  const raw = String(pick(ev, EVENT_FIELDS.message) ?? '');
  for (const m of raw.matchAll(/\[task:(\d+)\]/g)) keys.add(`task:${m[1]}`);
  const meta = eventMeta(ev);
  for (const tid of [meta.task_id, ev && ev.task_id]) {
    if (tid !== undefined && tid !== null && /^\d+$/.test(String(tid))) keys.add(`task:${tid}`);
  }
  if (asSuccessor) {
    if (lifeKind(ev) === 'start' && /^\d+$/.test(eventKey(ev))) keys.add(`task:${eventKey(ev)}`);
    for (const m of raw.matchAll(/\[ref:(\d+)\]/g)) { keys.add(`task:${m[1]}`); keys.add(`ev:${m[1]}`); }
    for (const f of ['ref_event', 'root_id']) {
      if (meta[f] !== undefined && meta[f] !== null && /^\d+$/.test(String(meta[f]))) keys.add(`ev:${meta[f]}`);
    }
  }
  return keys;
}
/** 要確認の後続と、進行中を閉じる明示的な完了を探す。 */
let successorCache = null;
let successorCacheKey = '';
function computeBlockedSuccessors() {
  const cacheKey = state.events.length ? `${state.events.length}:${eventKey(state.events[0])}` : 'empty';
  if (successorCache && successorCacheKey === cacheKey) return successorCache;
  const threads = buildSnsThreads();
  const threadOf = new Map();
  for (const t of threads) for (const e of t.members) threadOf.set(e, t);
  // 後続候補：開始・進捗・完了のイベントをキーで引けるようにする
  const byLinkKey = new Map();
  const doneByTarget = new Map();
  for (const t of threads) {
    for (const e of t.members) {
      const lk = lifeKind(e);
      if (lk !== 'start' && lk !== 'progress' && lk !== 'done') continue;
      if (lk === 'done') {
        const raw = String(pick(e, EVENT_FIELDS.message) ?? '');
        for (const [, marker, id] of raw.matchAll(/\[(ref|task):(\d+)\]/g)) {
          const key = `${marker}:${id}`;
          if (!doneByTarget.has(key)) doneByTarget.set(key, []);
          doneByTarget.get(key).push(e);
        }
      }
      for (const k of linkKeysOf(e, true)) {
        if (!byLinkKey.has(k)) byLinkKey.set(k, []);
        byLinkKey.get(k).push(e);
      }
    }
  }
  const result = new Map();
  for (const t of threads) {
    const label = baseThreadStateLabel(t).label;
    if (label === '進行中' && !snsPassiveState(t)) {
      let best = null;
      for (const member of t.members) {
        const id = eventKey(member);
        const keys = member === t.root ? [`ref:${id}`, `task:${id}`] : [`ref:${id}`];
        for (const key of keys) {
          for (const ev of doneByTarget.get(key) || []) {
            if (threadOf.get(ev) === t || !eventAfter(ev, member) || !eventAfter(ev, t.root)) continue;
            if (!best || eventAfter(ev, best.ev)) {
              best = { ev, thread: threadOf.get(ev), via: key.replace(/^ref:/, 'ev:'), closesProgress: true };
            }
          }
        }
      }
      if (best) result.set(t.key, best);
    }
    if (label !== '要確認') continue;
    const lastBlock = [...t.members].reverse().find((e) => ['blocked', 'wait'].includes(lifeKind(e)));
    if (!lastBlock) continue;
    const keys = linkKeysOf(lastBlock, false);
    keys.add(`ev:${eventKey(lastBlock)}`);
    keys.add(`ev:${eventKey(t.root)}`);
    const after = eventTime(lastBlock);
    let best = null;
    for (const k of keys) {
      for (const e of byLinkKey.get(k) || []) {
        const et = threadOf.get(e);
        if (!et || et === t) continue;
        if (!(eventTime(e) > after || (eventTime(e) === after && Number(eventKey(e)) > Number(eventKey(lastBlock))))) continue;
        if (!best || eventTime(e) > eventTime(best.ev)) best = { ev: e, thread: et, via: k };
      }
    }
    if (best) result.set(t.key, best);
  }
  successorCache = result;
  successorCacheKey = cacheKey;
  return result;
}
function eventAfter(a, b) {
  return eventTime(a) > eventTime(b)
    || (eventTime(a) === eventTime(b) && Number(eventKey(a)) > Number(eventKey(b)));
}
function snsPassiveState(t) {
  if (pick(t.root, EVENT_FIELDS.parent) != null) return { label: '親未取得', cls: 'idle' };
  const kind = norm(pick(t.root, EVENT_FIELDS.type));
  if (parseEvent(t.root).informational || /^(?:task_)?(?:notice|record|report)$/.test(kind)) {
    return { label: '記録', cls: 'idle' };
  }
  return null;
}
function threadStateLabel(t) {
  const base = baseThreadStateLabel(t);
  if (t.sns && base.label === '進行中') {
    const passive = snsPassiveState(t);
    if (passive) return passive;
    const done = computeBlockedSuccessors().get(t.key);
    if (done?.closesProgress) return { label: '完了', cls: 'idle', successor: done };
  }
  if (base.label !== '要確認') return base;
  const succ = computeBlockedSuccessors().get(t.key);
  if (!succ) return base;
  // 後続スレッドの状態に合わせる（完了していれば完了、それ以外は作業中）
  const next = baseThreadStateLabel(succ.thread);
  return next.label === '完了' ? { label: '完了', cls: 'idle', successor: succ } : { label: '作業中', cls: 'working', successor: succ };
}
function successorRow(succ) {
  const li = document.createElement('li');
  li.className = 'tl-lifecycle tl-successor';
  const person = findPerson(pick(succ.ev, EVENT_FIELDS.actor));
  const name = person ? person.name : '';
  const lk = lifeKind(succ.ev);
  const word = lk === 'start' ? '開始' : lk === 'progress' ? '進捗' : '完了';
  const body = parseEvent(succ.ev).body.replace(/^【開始】/, '');
  const m = succ.via.match(/^(task|ev):(\d+)$/);
  const ref = m ? (m[1] === 'task' ? `タスク${m[2]}` : `#${m[2]}`) : '';
  li.append(iconSvg('play_arrow'), document.createTextNode(` 別スレッドで${word}${name ? `（${name}）` : ''}：${body.split('\n')[0]}`));
  const resolution = succ.closesProgress ? 'この件は完了。' : 'この件の要確認は解消済み。';
  li.title = `同じ件として紐付け（${ref}）。${resolution}\n${body}`;
  li.dataset.successor = eventKey(succ.ev);
  return li;
}
function baseThreadStateLabel(t) {
  const kinds = t.members.map((e) => norm(pick(e, EVENT_FIELDS.type)));
  // 判断待ち：判断マーカーの後に社長返信が無い
  let pending = false;
  for (const e of t.members) {
    if (isFromRetsu(e)) pending = false;
    else if (parseEvent(e).decision) pending = true;
  }
  if (pending) return { label: '判断待ち', cls: 'waiting' };
  if (kinds.includes('done')) return { label: '完了', cls: 'idle' };
  // 起点が開始イベント単体の場合、task.py と同じ推論で未完了かどうか判定する
  if (norm(pick(t.root, EVENT_FIELDS.type)) === 'start'
      && !computeOpenTaskIds().has(eventKey(t.root))) {
    return { label: '完了', cls: 'idle' };
  }
  // 同じスレッド内は最後のライフサイクル（開始・進捗・ブロック/待ち）を正とする。task_start 等の別名も同じ種別として数える
  const lastLife = [...t.members].reverse().find((e) => LIFECYCLE_KINDS.includes(lifeKind(e)));
  if (lastLife && ['blocked', 'wait'].includes(lifeKind(lastLife))) {
    // ブロックのあとに task_done 等（別名の完了）が来ていれば完了
    if (t.members.some((e) => lifeKind(e) === 'done' && t.members.indexOf(e) > t.members.indexOf(lastLife))) return { label: '完了', cls: 'idle' };
    return { label: '要確認', cls: 'blocked' };
  }
  if (t.sns && t.members.some((e) => lifeKind(e) === 'done')) return { label: '完了', cls: 'idle' };
  if (kinds.includes('start') || (t.sns && t.members.some((e) => lifeKind(e) === 'start'))) return { label: '作業中', cls: 'working' };
  return { label: '進行中', cls: 'working' };
}
function lifecycleRow(ev) {
  const li = document.createElement('li');
  li.className = 'tl-lifecycle';
  const kind = lifeKind(ev);
  const person = findPerson(pick(ev, EVENT_FIELDS.actor));
  const name = person ? person.name : '';
  const body = parseEvent(ev).body.replace(/^【開始】/, '').replace(/^【待ち】/, '');
  const firstLine = body.split('\n')[0];
  const step = kind === 'start' ? ['play_arrow', '開始'] : kind === 'progress' ? ['more_horiz', '進捗'] : ['warning', '要確認'];
  li.append(iconSvg(step[0]), document.createTextNode(` ${step[1]}${name ? `（${name}）` : ''}：${firstLine}`));
  li.title = body;
  return li;
}
function renderThreadCard(t, newKeys) {
  const card = document.createElement('li');
  card.className = 'thread-card';
  card.dataset.thread = t.key;
  const st = threadStateLabel(t);
  card.dataset.state = st.cls;

  const head = document.createElement('div');
  head.className = 'thread-card-head';
  const pill = document.createElement('span');
  pill.className = 'status-pill thread-state';
  pill.dataset.status = st.cls;
  pill.textContent = st.label;
  head.appendChild(pill);
  if (t.project) {
    const chip = document.createElement('span');
    chip.className = 'tl-chip pj-chip';
    const proj = PROJECTS.find((x) => x.slug === t.project);
    chip.textContent = proj ? proj.name : t.project;
    head.appendChild(chip);
  }
  const steps = [];
  if (t.members.some((e) => lifeKind(e) === 'start')) steps.push('開始');
  if (st.label === '作業中') steps.push('作業中');
  if (t.members.some((e) => lifeKind(e) === 'done')) steps.push('完了・報告');
  if (steps.length) {
    const flow = document.createElement('span');
    flow.className = 'thread-flow muted small';
    flow.textContent = steps.join(' → ');
    head.appendChild(flow);
  }
  const time = document.createElement('time');
  time.className = 'muted small thread-card-time';
  time.textContent = formatTime(t.lastAt);
  head.appendChild(time);
  card.appendChild(head);

  const list = document.createElement('ol');
  list.className = 'timeline sns thread-members';
  const expanded = state.expandedThreads.has(t.key);
  const COLLAPSE_AT = 6;
  let members = t.members;
  let hiddenCount = 0;
  if (!expanded && members.length > COLLAPSE_AT) {
    hiddenCount = members.length - 4;
    members = [members[0], ...members.slice(-3)];
  }
  members.forEach((ev, i) => {
    const kind = norm(pick(ev, EVENT_FIELDS.type));
    if (LIFECYCLE_KINDS.includes(lifeKind(ev)) && ev !== t.root) {
      list.appendChild(lifecycleRow(ev));
    } else {
      const li = renderEventItem(ev, newKeys.has(eventKey(ev)));
      if (ev !== t.root) li.classList.add('reply');
      if (kind === 'done') li.classList.add('done-report');
      list.appendChild(li);
    }
    if (i === 0 && hiddenCount > 0) {
      const more = document.createElement('li');
      more.className = 'thread-more';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-ghost small';
      btn.textContent = `ほか${hiddenCount}件を表示`;
      btn.addEventListener('click', () => { state.expandedThreads.add(t.key); renderTimeline(); });
      more.appendChild(btn);
      list.appendChild(more);
    }
  });
  if (st.successor) list.appendChild(successorRow(st.successor)); // 別スレッドにある後続の根拠
  card.appendChild(list);

  const waitingEv = awaitingReply(t.members);
  if (waitingEv && (isFromRetsu(t.root) || t.project)) {
    card.appendChild(waitingIndicator(waitingEv, '結'));
  }
  return card;
}
function renderTimeline(newKeys = new Set()) {
  const ol = $('#timeline');
  const shared = buildSnsThreads();
  const threads = shared.filter((t) => state.timelineFilter === 'all' || t.members.some((e) => eventMatchesFilter(e)));
  ol.replaceChildren(...threads.map(renderThreadSummary));
  $('#timeline-empty').hidden = threads.length > 0;
  $('#timeline-empty').textContent = state.timelineFilter === 'all' ? 'まだイベントはありません。' : 'この種類の投稿はまだありません。';
  renderMeetings(shared);
  if (state.officePage === 'schedule') renderCalendar();
  renderPending(shared);
  if (state.threadDetail) renderOpenThread(shared, newKeys);
  if ($('#search-dialog').open) renderOfficeSearch();
  renderProjects();
}

/* ---------- 判断待ち（ホームの要確認） ---------- */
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
    if (!isSharedEvent(ev, byKey)) continue;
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

function renderPending(threads) {
  const decisionKeys = new Set(buildDecisionThreads().filter((t) => t.pending).map((t) => eventKey(t.root)));
  const pending = threads.flatMap((t) => {
    if (t.members.some((ev) => decisionKeys.has(eventKey(ev)))) return [{ ...t, pendingLabel: '判断待ち' }];
    return threadStateLabel(t).label === '要確認' ? [{ ...t, pendingLabel: '要確認' }] : [];
  });
  const list = $('#pending-list');
  list.replaceChildren(...pending.map((t) => {
    const li = document.createElement('li');
    const title = t.pendingLabel + ' · ' + sideThreadTitle(t.root);
    li.append(officeButton(title, () => gotoSnsThread(t.key)));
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
}

/* メンションバーから社長用入力窓へ */
function insertMention(name) {
  const ta = $('#sns-input');
  if (!ta) return;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const mention = `@${name}`;
  const left = ta.value.slice(0, start);
  const right = ta.value.slice(end);
  ta.focus();
  if (!right && left.trimEnd().split(/\s+/).at(-1) === mention) {
    if (!/\s$/.test(ta.value)) ta.setRangeText(' ', end, end, 'end');
    else ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const prefix = left && !/\s$/.test(left) ? ' ' : '';
  ta.setRangeText(prefix + mention + ' ', start, end, 'end');
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}

/* ---------- 投稿フォーム（ホームの社長用入力窓） ---------- */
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
  $('#thread-dialog').close();
  showOfficePage('home');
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
    label.append(iconSvg('attach_file'), document.createTextNode(item.file.name));
    label.title = item.file.name;
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'icon-btn';
    rm.appendChild(iconSvg('close'));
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
  const mark = voiceSendMark(ta); // event 395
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
    clearSentInput(ta, text, mark);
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
  enhanceComposerInput(ta);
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

/* ---------- 予定（月／週カレンダー。task 371） ----------
 * 日付はすべて Asia/Tokyo（JST）の「YYYY-MM-DD」キーで扱い、ブラウザのタイムゾーンに依存しない。
 * キー同士の計算は UTC の Date（Date.UTC）上で行う（夏時間・端末TZの影響を受けない）。
 * 予定の種類: meeting=会議（定例）／publish=投稿・公開（確認済みの個別予約）／slot=定例投稿枠（確定予約ではない）。
 * 実績（会議記録・タスク開始/完了）は取得済みの company_events から選択日の詳細にだけ出す（セルは予定中心）。
 */
const CAL_TZ = 'Asia/Tokyo';
const CAL_WD = ['日', '月', '火', '水', '木', '金', '土'];
const CAL_KINDS = {
  meeting: { label: '会議' },
  publish: { label: '投稿・公開' },
  slot:    { label: '枠' },
};
/* A. 定例会議。出所: meeting-format.md（2026-12-11 社長決定。初回フル 2026-12-14・初回軽量 2026-12-15）。
 *    from より前の日付には生成しない（遡って開催したことにしない）。月曜の朝会は週次会議に統合のため無し。
 *    祝日の扱いは正本に記載が無いため、祝日も平日と同じく表示する（実施有無は会議記録で確認）。 */
const CAL_MEETINGS = [
  { from: '2026-12-14', weekdays: [1], time: '09:12', title: '週次会議（フル自律議論）', approx: true },
  { from: '2026-12-15', weekdays: [2, 3, 4, 5], time: '08:34', title: '朝会（軽量版）', approx: true },
];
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

/* その日の予定（A〜C）。時刻順 */
function calPlannedFor(key) {
  const wd = calWeekday(key);
  const out = [];
  for (const mt of CAL_MEETINGS) {
    if (key >= mt.from && mt.weekdays.includes(wd)) out.push({ kind: 'meeting', time: mt.time, title: mt.title, approx: mt.approx, note: '定例（時刻は目安）。出所: meeting-format.md（2026-12-11 社長決定）' });
  }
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
  const rank = { meeting: 0, publish: 1, slot: 2 };
  return out.sort((a, b) => a.time.localeCompare(b.time) || rank[a.kind] - rank[b.kind]);
}
function calVisiblePlanned(key) {
  const off = state.cal.hidden;
  return calPlannedFor(key).filter((it) => !off.has(it.kind));
}
/* その日の実績（取得済み company_events から。会議記録の親投稿・タスク開始/完了） */
function calRecordsFor(key) {
  const out = [];
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));
  for (const ev of state.events) {
    if (!isSharedEvent(ev, byKey)) continue;
    const j = calJst(pick(ev, EVENT_FIELDS.time));
    if (!j || j.key !== key) continue;
    const tag = eventTag(ev) || '';
    const isMeeting = MEETING_TAGS.includes(tag) && !pick(ev, EVENT_FIELDS.parent);
    const life = lifeKind(ev);
    if (!isMeeting && life !== 'start' && life !== 'done') continue;
    const body = (parseEvent(ev).body || '').split('\n').map((s) => s.trim()).find(Boolean) || '';
    out.push({
      hm: j.hm, at: eventTime(ev), key: eventKey(ev),
      kind: isMeeting ? 'meeting' : life,
      label: isMeeting ? (tag || '会議') : (life === 'start' ? 'タスク開始' : 'タスク完了'),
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
  el.append(t, n);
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
    go.textContent = r.kind === 'meeting' ? '議事録' : '案件詳細';
    go.addEventListener('click', () => {
      if (r.kind === 'meeting') gotoMeeting(r.key);
      else gotoSnsThread(r.key);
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
/* 議事録：会議ごとに1枚のカード（議事録＋発言をまとめて折りたたみ） */
const MEETING_TAGS = ['朝会', '週次会議', '臨時会議', '会議'];
function renderMeetings(threads) {
  const list = $('#meeting-list');
  if (!list) return;
  const cards = listedMeetings(threads).map(({ root: ev, members }, idx) => {
    const key = eventKey(ev);
    const expanded = state.expandedMeetings.has(key) || (idx === 0 && !state.meetingsTouched);
    const card = document.createElement('li');
    card.className = 'thread-card meeting-card';
    card.dataset.meeting = key;
    const headBtn = document.createElement('button');
    headBtn.type = 'button';
    headBtn.className = 'meeting-head';
    headBtn.setAttribute('aria-expanded', String(expanded));
    const tag = document.createElement('span');
    tag.className = 'tl-chip';
    tag.textContent = eventTag(ev) || '会議';
    const title = document.createElement('span');
    title.className = 'meeting-title';
    title.textContent = parseEvent(ev).body.replace(/\s+/g, ' ').slice(0, 60);
    const meta = document.createElement('span');
    meta.className = 'muted small';
    meta.append(document.createTextNode(`${formatTime(pick(ev, EVENT_FIELDS.time))}・発言${members.length}件 `), iconSvg(expanded ? 'expand_less' : 'expand_more'));
    headBtn.append(tag, title, meta);
    headBtn.addEventListener('click', () => {
      state.meetingsTouched = true;
      if (expanded) state.expandedMeetings.delete(key);
      else state.expandedMeetings.add(key);
      renderMeetings();
    });
    card.appendChild(headBtn);
    if (expanded) {
      const ol = document.createElement('ol');
      ol.className = 'timeline sns thread-members';
      for (const m of members) {
        const li = renderEventItem(m, false);
        if (m !== ev) li.classList.add('reply');
        ol.appendChild(li);
      }
      card.appendChild(ol);
    }
    return card;
  });
  list.replaceChildren(...cards);
  const empty = $('#meetings-empty');
  if (empty) empty.hidden = cards.length > 0;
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
    successorCache = null;
    openTaskCache = null;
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
  successorCache = null;
  openTaskCache = null;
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
  showSideNav(true);
  showOfficePage('home');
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
  showSideNav(false);
  $('#thread-dialog').close();
  $('#search-dialog').close();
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
  const order = ['auto', 'light', 'dark'];
  const icons = { auto: 'brightness_auto', light: 'light_mode', dark: 'dark_mode' };
  const labels = { auto: '自動', light: 'ライト', dark: 'ダーク' };
  let current = 'auto';
  try { current = localStorage.getItem('office-theme') || 'auto'; } catch (e) { /* noop */ }
  if (!order.includes(current)) current = 'auto';

  const apply = () => {
    if (current === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', current);
    const themeUse = $('#theme-icon use'); if (themeUse) themeUse.setAttribute('href', `#icon-${icons[current]}`);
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
    owners: '葉月（競合調査）・ミンジュ（トレンド）・実（数値分析）・文（台本）・律（編集）・結（方針）・うらら（運用・検収）。公開OKは社長',
    keywords: ['いきもの', 'ホッキョクグマ', 'カピバラ', 'ikimono', 'VOICEVOX', '四国めたん'],
  },
  {
    slug: 'mbti', name: 'MBTI「ふわっと16タイプ生活」', status: '進行中', asOf: '2026-12-11',
    goal: '16タイプ動物キャラのコメディShortsで収益化候補の1つ（YouTube先行、将来Instagram展開）',
    position: '登録者0人、過去28日で視聴48回、第1〜7話は各3〜20回（Studio・2026-12-10取得）。毎日19:00投稿、未投稿ストックあり',
    blocker: '再生が伸びておらずコメント獲得が課題。公式コメントのピン留めは認証制限のため一旦見送り決定済み',
    owners: 'うらら（台本・投稿OK取り・改善ループ）。毎回1点だけ変える改善運用',
    keywords: ['MBTI', 'ふわっと16タイプ', 'fuwa16types', '台本台帳'],
  },
  {
    slug: 'chokichoki', name: '切り抜き「ちょきちょきザウルス」', status: '進行中', asOf: '2026-12-11',
    goal: 'にじさんじ・鏑木ろこの切り抜きで収益化を目指す（ANYCOLOR切り抜き登録提出済み）',
    position: 'ep01公開済み、ep02横動画は12/12 19:00公開予約。Shorts月・水・金19:00、横動画土19:00、ストック各1本。登録者数・再生数の公式記録は取れない',
    blocker: 'SNS展開の担当範囲は選択待ち。完成動画は社長OK前には投稿しない',
    owners: 'ChatGPT側（台本起こし・タイトル・サムネ）・律（制作）・ミンジュ（SNS）・うらら（検収）・社長（最終OK）',
    keywords: ['ちょきちょき', '切り抜き', '鏑木ろこ', 'ろべりこ', 'chokichoki'],
  },
  {
    slug: 'zawake', name: 'ざわ家の日常（Instagram漫画）', status: '停滞中', asOf: '2026-12-11',
    goal: '夫婦日常漫画でInstagramのフォロワー基盤を作る（創作・認知枠）',
    position: '直近作「スプーンだと食べるのが早い」は12/09に全体却下・未投稿で終了。未投稿候補が保留中。フォロワー数の公式記録は取れない',
    blocker: '次の題材選定が未定（候補：「最後の一口」ほか）。却下作は社長許可なしに復活させない',
    owners: 'うらら（構成・画像・キャプション）・社長（題材口述・最終OK）',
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
    position: 'オフィス画面稼働中。12/11に完了自動反映・相談/DM・プロジェクト可視化を本番反映。朝会は週1フル＋平日軽量で定常化（初回フル12/14）',
    blocker: '特になし（匠の残件は社長指示で整理中）',
    owners: '匠（画面・システム構築）・結（分解・割当）・実（会議進行）・うらら（レビュー・集約）',
    keywords: ['オフィス', 'ディスパッチャー', '社内SNS', 'task.py', '朝会', '完了自動反映'],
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
async function postProjectMessage(slug, rootKey, text) {
  const payload = rootKey
    ? { employee_id: 'retsu', kind: 'message', text, parent_id: Number(rootKey) }
    : { employee_id: 'retsu', kind: 'message', text: `【PJ:${slug}】\n${text}` };
  const { data, error } = await sb.from(EVENTS_TABLE).insert(payload).select('id').single();
  if (error) throw error;
  return data && data.id;
}
function pjComposer(slug, rootKey, placeholder) {
  const wrap = document.createElement('div');
  wrap.className = 'pj-composer';
  const draftKey = rootKey ? `reply-${rootKey}` : `new-${slug}`;
  const ta = document.createElement('textarea');
  ta.rows = 2;
  ta.maxLength = 4000;
  ta.placeholder = placeholder;
  ta.id = `pj-input-${draftKey}`;
  ta.value = state.pjDrafts[draftKey] || '';
  ta.addEventListener('input', () => { if (ta.value) state.pjDrafts[draftKey] = ta.value; else delete state.pjDrafts[draftKey]; });
  enhanceComposerInput(ta);
  const mic = document.createElement('button');
  mic.type = 'button';
  mic.className = 'mic-btn icon-btn';
  mic.appendChild(iconSvg('mic'));
  mic.setAttribute('aria-label', '音声入力');
  mic.title = '音声入力';
  mic.dataset.voiceTarget = ta.id;
  const send = document.createElement('button');
  send.type = 'button';
  send.className = 'pj-send';
  send.textContent = rootKey ? '返信・指示する' : '話題を立てる';
  const err = document.createElement('p');
  err.className = 'banner banner-error';
  err.hidden = true;
  send.addEventListener('click', async () => {
    const text = ta.value.trim();
    if (!text || send.disabled) return;
    send.disabled = true;
    err.hidden = true;
    const mark = voiceSendMark(ta); // event 395
    try {
      const id = await postProjectMessage(slug, rootKey, text);
      // event 395: 再描画に頼らず、この入力欄自体を空にする（Safari/iPhone はボタンを押してもフォーカスが入力欄に残るため、
      // 「入力中は再描画しない」ガードで欄が作り直されず、送信済みの文が残っていた）
      clearSentInput(ta, text, mark);
      delete state.pjDrafts[draftKey];
      if (!rootKey && id) state.pjOpenThread = String(id);
      await loadAll();
      renderProjects({ keepFocus: true }); // 入力欄にフォーカスが残っていても一覧を更新する（録音中は従来どおり保留）
    } catch (e) {
      err.textContent = '送信できませんでした。時間をおいてもう一度お試しください。';
      err.hidden = false;
      console.warn('[project]', e && e.message);
    } finally {
      send.disabled = false;
    }
  });
  const row = document.createElement('div');
  row.className = 'pj-composer-row';
  row.append(mic, send);
  wrap.append(ta, row, err);
  setupVoiceButton(mic);
  return wrap;
}
function renderProjects(opts = {}) {
  const box = $('#project-list');
  if (!box) return;
  // 入力中は再描画でフォーカス・下書きを壊さない（keepFocus のときは作り直したあと同じ入力欄へフォーカスを戻す）
  const active = document.activeElement;
  const typing = !!(active && box.contains(active) && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT'));
  // 音声入力中も再描画しない（録音中のマイクボタンと入力欄を作り直すと、録音が宙に浮いて文字が消える）
  if ((typing && !opts.keepFocus) || (activeVoice && box.contains(activeVoice.btn))) {
    state.pjRenderDeferred = true; // 入力欄から離れた・録音を止めたときに描き直す（event 395）
    return;
  }
  state.pjRenderDeferred = false;
  const refocusId = typing ? active.id : '';
  const sel = typing ? { a: active.selectionStart, b: active.selectionEnd, top: active.scrollTop } : null;
  const employees = buildEmployees();
  const pjThreads = buildPjThreads();
  const byKey = new Map(state.events.map((e) => [eventKey(e), e]));

  const cards = PROJECTS.filter((proj) => proj.slug === state.project).map((proj) => {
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
    head.append(name, chip, asof);
    card.appendChild(head);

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
    const leaderRow = findLeaderRow('urara');
    if (leaderRow && knownStatus(normalizeStatus(pick(leaderRow, EMPLOYEE_FIELDS.status))) === 'working') {
      const doing = String(pick(leaderRow, EMPLOYEE_FIELDS.doing) ?? '').trim();
      if (doing && projectOfText(doing)?.slug === proj.slug) live.push(`うらら：${doing}`);
    }
    addRow('いま動いている作業', live.length ? live.join('／') : 'なし（待機中）');

    // 直近の動き（キーワード一致の最新3件、相談・DMは除く）
    const recent = state.events
      .filter((e) => isSharedEvent(e, byKey) && projectOfText(pick(e, EVENT_FIELDS.message))?.slug === proj.slug)
      .slice(0, 3);
    addRow('直近の動き', recent.length
      ? recent.map((e) => `${formatTime(pick(e, EVENT_FIELDS.time))} ${displayName(pick(e, EVENT_FIELDS.actor))}：${parseEvent(e).body.replace(/\s+/g, ' ').slice(0, 50)}`).join('\n')
      : '記録なし');
    card.appendChild(dl);

    // 話題スレッド
    const threads = pjThreads.filter((t) => t.slug === proj.slug);
    const thTitle = document.createElement('h4');
    thTitle.className = 'pj-threads-title';
    thTitle.textContent = `話題スレッド（${threads.length}件）`;
    card.appendChild(thTitle);
    if (!threads.length) {
      const none = document.createElement('p');
      none.className = 'muted small';
      none.textContent = 'まだありません。下の欄から話題を立てると、結が担当へ割り当ててこのスレッドで進みます。';
      card.appendChild(none);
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
          const kind = norm(pick(m, EVENT_FIELDS.type));
          if (LIFECYCLE_KINDS.includes(kind) && m !== t.root) ol.appendChild(lifecycleRow(m));
          else {
            const li = renderEventItem(m, false);
            if (m !== t.root) li.classList.add('reply');
            if (kind === 'done') li.classList.add('done-report');
            ol.appendChild(li);
          }
        }
        wrap.appendChild(ol);
        const waitingEv = awaitingReply(t.members);
        if (waitingEv) wrap.appendChild(waitingIndicator(waitingEv, '結'));
        wrap.appendChild(pjComposer(proj.slug, t.key, 'この話題に返信・指示する（結が担当へ割り当てます）'));
      }
      card.appendChild(wrap);
    }
    card.appendChild(pjComposer(proj.slug, null, `「${proj.name}」の新しい話題・指示を書く`));
    return card;
  });
  box.replaceChildren(...cards);
  if (refocusId) {
    const again = document.getElementById(refocusId);
    if (again) {
      try { again.focus({ preventScroll: true }); } catch (e) { again.focus(); }
      try {
        const len = again.value.length;
        again.setSelectionRange(Math.min(sel.a ?? len, len), Math.min(sel.b ?? len, len));
        again.scrollTop = sel.top;
      } catch (e) { /* 選択位置を戻せない要素 */ }
    }
  }
}
// 保留していたプロジェクト一覧の再描画を、入力欄から離れた・録音を止めたときに行う（event 395）
// keepFocus=true：録音停止直後など、入力欄にフォーカスがあっても描き直す（フォーカス・カーソル位置は戻す）
function flushDeferredProjects(keepFocus) {
  if (!state.pjRenderDeferred) return;
  setTimeout(() => {
    if (!state.pjRenderDeferred) return;
    const a = document.activeElement;
    if (keepFocus && a && a.tagName === 'TEXTAREA' && a._composing) return; // 日本語の変換中は壊さない
    renderProjects({ keepFocus: !!keepFocus });
  }, 0);
}
document.addEventListener('focusout', (ev) => {
  const box = document.getElementById('project-list');
  if (box && ev.target && box.contains(ev.target)) flushDeferredProjects();
});

/* ---------- 音声入力（Web Speech API、ブラウザ標準機能のみ） ----------
 * event 384: 無音・一時エラー・ブラウザ都合で認識が終わっても、ユーザーが止めるまで自動で再開する。
 * - 致命的エラー（権限拒否・非対応・マイク無し）では再開しない。短時間の連続失敗は遅延を伸ばし、上限で止める。
 * - 認識セッションごとに results を先頭から組み立て直す（resultIndex に頼らない）。
 *   WebKit では終了時までに final になった結果だけを次のセッションへ持ち越す。
 * - 句読点は足さない。英数字どうしが接するときだけ半角空白を入れる。
 * 音声はブラウザ標準の音声認識（Chrome は Google、Safari は Apple のサービス）で処理され、このアプリから他所へは送らない。 */
const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
const VOICE_UA = navigator.userAgent || '';
// iOS の全ブラウザと macOS Safari（WebKit）。continuous=true が不安定なため、1発話ごとに終わらせて自動再開でつなぐ
const VOICE_WEBKIT_ONLY = /iP(hone|ad|od)/.test(VOICE_UA)
  || (/Macintosh/.test(VOICE_UA) && navigator.maxTouchPoints > 1)
  || (/Safari\//.test(VOICE_UA) && !/(Chrome|Chromium|CriOS|Edg|OPR|Android)/.test(VOICE_UA));
const VOICE_FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed', 'language-not-supported', 'audio-capture', 'bad-grammar']);
const VOICE_ERROR_TEXT = {
  'not-allowed': 'マイクの使用が許可されていません（ブラウザの設定で許可してください）',
  'service-not-allowed': 'このブラウザでは音声認識が使えません',
  'language-not-supported': '日本語の音声認識に対応していません',
  'audio-capture': 'マイクが見つかりません',
  'bad-grammar': '音声認識を開始できませんでした',
};
const VOICE_MAX_QUICK_FAILS = 6;      // 何も認識できないまま短時間で終わる失敗がこれだけ続いたら止める
const VOICE_SILENCE_STOP_MS = 90000;  // 認識結果が一度も来ないまま、これだけ経ったら止める（席を外したとき用）
let activeVoice = null;               // 同時に動かすのは1つだけ（Chrome は2つ目を開始すると1つ目を中断する）
const voiceCtl = new Map();           // 入力欄の id → その欄のマイクの制御（送信後のリセット用、event 395）

/* ---------- 入力欄の補助（event 395）----------
 * 1) 末尾への自動追従：音声の追記・末尾での手入力のたびに末尾までスクロールする。
 *    ユーザーが自分で上へスクロールして読んでいる間は追従しない（末尾付近へ戻すと追従を再開）。
 *    長くなったら入力欄の高さを一定まで自動で伸ばす（画面の40%・最大260px。それ以上は欄の中でスクロール）。
 * 2) 送信後の書き戻し防止：送信成功時に欄を空にし、その欄の音声入力の土台もリセットする。
 *    さらに数秒間、送信済みの文が（音声認識の遅れて届く結果・日本語入力の確定・OSの音声入力などで）
 *    欄へ戻ってきたら取り除く。 */
const SENT_GUARD_MS = 6000;
const FOLLOW_SLACK_PX = 24;
function composerMaxHeight() {
  // スマホでキーボードが出ている間は見えている領域（visualViewport）を基準にする
  const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  return Math.min(Math.round(vh * 0.4), 260);
}
function fitComposerHeight(ta) {
  if (!ta || !ta.isConnected || !ta.getClientRects().length) return;
  const prevTop = ta.scrollTop;
  if (!ta.value) { ta.style.height = ''; return; }
  ta.style.height = '';
  const cs = getComputedStyle(ta);
  const px = (k) => parseFloat(cs[k]) || 0;
  const border = px('borderTopWidth') + px('borderBottomWidth');
  const pad = px('paddingTop') + px('paddingBottom');
  const baseOuter = ta.offsetHeight;            // CSS どおりの高さ（枠線込み）
  const contentOuter = ta.scrollHeight + border; // 中身すべてを見せる高さ（枠線込み）
  if (contentOuter > baseOuter + 1) {
    const outer = Math.min(contentOuter, Math.max(baseOuter, composerMaxHeight()));
    ta.style.height = `${cs.boxSizing === 'border-box' ? outer : outer - border - pad}px`;
  }
  ta.scrollTop = prevTop;
}
function scrollComposerToEnd(ta) {
  if (!ta) return;
  ta.scrollTop = ta.scrollHeight;
}
// 欄の内容が変わったあとに呼ぶ。fromVoice=true は音声の追記（キャレット位置に関係なく末尾へ）
function followComposer(ta, fromVoice) {
  if (!ta || !ta.isConnected) return;
  fitComposerHeight(ta);
  if (ta._userScrolledUp) return; // 自分で上へスクロールして読んでいる最中は邪魔しない
  const caretAtEnd = ta.selectionEnd === ta.value.length;
  if (fromVoice || caretAtEnd) scrollComposerToEnd(ta);
}
function applySentGuard(ta) {
  const g = ta && ta._sentGuard;
  if (!g) return false;
  if (Date.now() > g.until) { ta._sentGuard = null; return false; }
  const v = ta.value;
  const head = v.replace(/^\s+/, '');
  let next = null;
  if (g.text && head.startsWith(g.text)) next = head.slice(g.text.length).replace(/^\s+/, '');
  else if (g.composingAtSend && v.trim() && g.text.endsWith(v.trim())) { next = ''; g.composingAtSend = false; }
  if (next === null || next === v) return false;
  ta.value = next;
  ta.selectionStart = ta.selectionEnd = next.length;
  return true;
}
function enhanceComposerInput(ta) {
  if (!ta || ta.dataset.composerReady) return;
  ta.dataset.composerReady = '1';
  const gesture = () => { ta._gestureAt = Date.now(); };
  for (const t of ['wheel', 'touchmove', 'pointerdown', 'keydown']) ta.addEventListener(t, gesture, { passive: true });
  ta.addEventListener('scroll', () => {
    const fromBottom = ta.scrollHeight - ta.scrollTop - ta.clientHeight;
    if (fromBottom <= FOLLOW_SLACK_PX) ta._userScrolledUp = false;
    else if (Date.now() - (ta._gestureAt || 0) < 1500) ta._userScrolledUp = true; // プログラムによるスクロールでは切り替えない
  }, { passive: true });
  ta.addEventListener('compositionstart', () => { ta._composing = true; });
  ta.addEventListener('compositionend', () => {
    ta._composing = false;
    // 確定直後に value が反映されるブラウザ差を吸収するため、次のタスクで見る
    setTimeout(() => { if (applySentGuard(ta)) ta.dispatchEvent(new Event('input', { bubbles: true })); }, 0);
  });
  ta.addEventListener('input', (ev) => {
    if (!ev.isComposing && !ta._composing && applySentGuard(ta)) {
      ta.dispatchEvent(new Event('input', { bubbles: true })); // 下書き保存などの他の処理にも反映
      return;
    }
    followComposer(ta, !!ta._voiceWriting);
  });
  window.addEventListener('resize', () => fitComposerHeight(ta));
}
// 送信ボタンを押した時点の音声認識の位置を覚える
function voiceSendMark(ta) {
  const c = ta && voiceCtl.get(ta.id);
  return c ? c.mark() : null;
}
// 送信成功時に呼ぶ。欄を空にし、音声入力（録音が続いていても）は空から再開させ、送信済みの文の書き戻しを防ぐ
function clearSentInput(ta, sentText, mark) {
  if (!ta) return;
  const text = String(sentText || '').trim();
  ta._sentGuard = text ? { text, until: Date.now() + SENT_GUARD_MS, composingAtSend: !!ta._composing } : null;
  ta.value = '';
  ta._userScrolledUp = false;
  const c = voiceCtl.get(ta.id);
  if (c) c.sent(mark);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  fitComposerHeight(ta);
}

/* ---------- 録音中の波形（event 395）----------
 * 右から左へ流れる棒グラフ。録音中だけ入力欄の近くに出し、停止で取り除く。
 * - 実音量（real）：PC の Chrome/Edge で、マイク権限が既に「許可」のときだけ、音声認識の開始後に
 *   getUserMedia＋AnalyserNode で音量を読む（音声は端末内で音量計算に使うだけ。保存・送信しない）。
 *   取得できない・失敗したときは疑似に切り替える。
 * - 疑似（pseudo）：iPhone/iPad・Mac の Safari・Android は、音声認識と同時にマイクを別取得すると
 *   認識が止まる・権限確認が二重になるおそれがあるため、マイクを別取得しない。
 *   音声認識のイベント（音を検知・発話開始/終了・認識結果の到着と文字数の増え方）から動きを作る。 */
const VOICE_IS_MOBILE = /Android|Mobile|iP(hone|ad|od)/i.test(VOICE_UA);
const VOICE_LEVEL_REAL_OK = !VOICE_WEBKIT_ONLY && !VOICE_IS_MOBILE
  && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  && !!(window.AudioContext || window.webkitAudioContext);
let voiceLevelBlocked = false; // 実音量の取得で問題が出たら、このページでは以後疑似にする
const WAVE_STEP_MS = 50;       // 1本ぶん流れる間隔
const WAVE_BAR_PX = 4;         // 1本の幅＋間隔

function createVoiceWave(ta) {
  const canvas = document.createElement('canvas');
  canvas.className = 'voice-wave';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.mode = 'pseudo';
  ta.after(canvas);
  const w = {
    canvas, mode: 'pseudo', levels: [], raf: 0, lastPush: 0,
    target: 0, speaking: false, sound: false, stopped: false,
    stream: null, ctx: null, analyser: null, buf: null, realSince: 0,
  };
  const draw = (now) => {
    if (w.stopped) return;
    w.raf = requestAnimationFrame(draw);
    const cssW = canvas.clientWidth || 300;
    const cssH = canvas.clientHeight || 28;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
    }
    const n = Math.max(10, Math.floor(cssW / WAVE_BAR_PX));
    if (!w.lastPush || now - w.lastPush >= WAVE_STEP_MS) {
      w.lastPush = now;
      w.levels.push(sampleLevel(w));
      while (w.levels.length > n) w.levels.shift();
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);
    const color = getComputedStyle(canvas).color || '#d33';
    g.fillStyle = color;
    const mid = cssH / 2;
    g.globalAlpha = 0.25;
    g.fillRect(0, mid - 0.5, cssW, 1);
    g.globalAlpha = 1;
    // 新しい値ほど右端。古い値は左へ流れて消える
    for (let i = 0; i < w.levels.length; i++) {
      const x = cssW - (w.levels.length - i) * WAVE_BAR_PX;
      const h = Math.max(1.5, w.levels[i] * (cssH - 4));
      g.fillRect(x, mid - h / 2, WAVE_BAR_PX - 1.5, h);
    }
  };
  w.raf = requestAnimationFrame(draw);
  return w;
}
function sampleLevel(w) {
  if (w.mode === 'real' && w.analyser) {
    w.analyser.getByteTimeDomainData(w.buf);
    let sum = 0;
    for (let i = 0; i < w.buf.length; i++) { const d = (w.buf[i] - 128) / 128; sum += d * d; }
    const rms = Math.sqrt(sum / w.buf.length);
    return Math.min(1, rms * 5);
  }
  // 疑似：認識結果が届くと大きく振れ、徐々に減衰。発話中は小さく揺れ続ける
  w.target *= 0.86;
  const base = w.speaking ? 0.18 : (w.sound ? 0.1 : 0.03);
  const lv = Math.max(base * (0.6 + Math.random() * 0.8), w.target * (0.55 + Math.random() * 0.45));
  return Math.min(1, lv);
}
function waveKick(w, newChars) {
  if (!w || w.mode === 'real') return;
  w.target = Math.min(1, Math.max(w.target, 0.35 + Math.min(0.6, newChars * 0.06)));
}
async function waveTryReal(w) {
  if (!w || w.stopped || w.mode === 'real' || w.realTried || voiceLevelBlocked || !VOICE_LEVEL_REAL_OK) return;
  w.realTried = true;
  try {
    // 権限が既に許可済みのときだけ（新たな許可ダイアログを出さない＝権限の二重取得をしない）
    if (!navigator.permissions || !navigator.permissions.query) return;
    const p = await navigator.permissions.query({ name: 'microphone' });
    if (!p || p.state !== 'granted' || w.stopped) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    if (w.stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) { /* 疑似のまま */ } }
    if (ctx.state !== 'running' || w.stopped) { stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); return; }
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser); // 出力（スピーカー）にはつながない
    Object.assign(w, { stream, ctx, analyser, buf: new Uint8Array(analyser.fftSize), mode: 'real', realSince: Date.now() });
    w.canvas.dataset.mode = 'real';
  } catch (e) {
    // 取得できなければ疑似のまま
  }
}
function stopVoiceWave(w) {
  if (!w || w.stopped) return;
  w.stopped = true;
  cancelAnimationFrame(w.raf);
  if (w.stream) w.stream.getTracks().forEach((t) => t.stop());
  if (w.ctx) w.ctx.close().catch(() => {});
  w.canvas.remove();
}

function voiceJoin(prev, add) {
  if (!add) return prev;
  if (!prev || /\s$/.test(prev) || /^\s/.test(add)) return prev + add;
  return /[A-Za-z0-9]$/.test(prev) && /^[A-Za-z0-9]/.test(add) ? `${prev} ${add}` : prev + add;
}
function voiceCollect(results, from) {
  let fin = '';
  let interim = '';
  for (let i = from; i < results.length; i++) {
    const r = results[i];
    const t = (r && r[0] && r[0].transcript) || '';
    if (r.isFinal) fin = voiceJoin(fin, t);
    else interim = voiceJoin(interim, t);
  }
  return { fin, interim };
}

function setupVoiceButton(btn) {
  if (!btn || btn.dataset.voiceReady) return;
  btn.dataset.voiceReady = '1';
  if (!SpeechRecognitionCtor) {
    btn.disabled = true;
    btn.title = 'このブラウザは音声入力に非対応です';
    btn.classList.add('mic-unsupported');
    return;
  }
  const targetId = btn.dataset.voiceTarget;
  const getTa = () => document.getElementById(targetId);
  let s = null; // 録音中の状態（null = 停止中）
  let errTimer = null;

  const show = (mode, msg) => {
    btn.dataset.voiceState = mode;
    btn.classList.toggle('mic-recording', mode === 'listening' || mode === 'restarting');
    btn.classList.toggle('mic-active', mode !== 'idle' && mode !== 'error');
    btn.classList.toggle('mic-restarting', mode === 'restarting');
    btn.classList.toggle('mic-error', mode === 'error');
    btn.setAttribute('aria-pressed', mode === 'idle' || mode === 'error' ? 'false' : 'true');
    const label = {
      starting: '開始中…',
      listening: '録音中',
      restarting: '再開中…',
      stopping: '停止中…',
      error: msg || 'エラー',
    }[mode] || '';
    if (label) btn.dataset.voiceLabel = label; else delete btn.dataset.voiceLabel;
    const titles = {
      idle: msg ? `音声入力（${msg}）` : '音声入力',
      starting: '音声入力を開始しています…押すと止まります',
      listening: '録音中…もう一度押すと止まります',
      restarting: '途切れたので自動で再開しています…押すと止まります',
      stopping: '停止しています…',
      error: `音声入力を止めました：${msg || 'エラー'}`,
    };
    btn.title = titles[mode];
    const icon = mode === 'idle' || mode === 'error' ? 'mic' : 'stop';
    if (btn.dataset.voiceIcon !== icon) { btn.dataset.voiceIcon = icon; btn.replaceChildren(iconSvg(icon)); }
  };

  // 入力欄へ書く。ユーザーが録音中に入力欄を編集・送信していたら、その内容を新しい土台にする
  const write = (includeInterim = true) => {
    const ta = getTa();
    if (!s || !ta || !s.rec) return;
    if (ta.value !== s.lastWritten) {
      s.committed = ta.value;
      s.needSpace = false;
      s.consumed = s.writtenLen; // 画面に出ていた分は扱い済みとする（送信済みの文を再度足さない）
    }
    const { fin, interim } = s.results ? voiceCollect(s.results, s.consumed) : { fin: '', interim: '' };
    const spoken = includeInterim ? voiceJoin(fin, interim) : fin;
    let base = s.committed;
    if (spoken && s.needSpace && base && !/\s$/.test(base)) base += ' '; // 既存の文の後ろに足すときは従来どおり半角空白1つ
    const next = spoken ? voiceJoin(base, spoken) : s.committed;
    if (next !== ta.value) {
      ta.value = next;
      ta._voiceWriting = true;
      try { ta.dispatchEvent(new Event('input', { bubbles: true })); } finally { ta._voiceWriting = false; }
      followComposer(ta, true); // event 395: 追記のたびに末尾を表示（自分で上へスクロール中は除く）
    }
    s.lastWritten = ta.value;
    s.writtenLen = s.resultsLen;
  };

  // event 395: 送信時の扱い。mark＝送信ボタンを押した時点の位置。sent＝送信成功後（欄は空にされている）
  voiceCtl.set(targetId, {
    mark: () => (s ? { s, seq: s.seq, len: s.resultsLen } : null),
    sent: (mark) => {
      if (!s) return;
      s.committed = '';
      s.lastWritten = '';
      s.needSpace = false;
      // 送信を押した時点までに届いていた結果（未確定で後から確定するものを含む）は送信済みとして二度と書かない
      s.consumed = (mark && mark.s === s && mark.seq === s.seq) ? Math.max(s.consumed, mark.len) : s.resultsLen;
      s.writtenLen = s.resultsLen;
      write(); // 送信を押した後に話した分だけを表示する（通常は空）
    },
  });

  // WebKit の短い認識が終わったら、final にならなかったプレビューは次の発話へ持ち越さない。
  const commitSession = () => {
    if (!s) return;
    write(!VOICE_WEBKIT_ONLY);
    const ta = getTa();
    if (ta && ta.value !== s.committed) { s.committed = ta.value; s.needSpace = false; }
    s.lastWritten = ta ? ta.value : s.committed;
    s.results = null;
    s.resultsLen = 0;
    s.writtenLen = 0;
    s.consumed = 0;
    s.seq++; // 結果の番号の数え直し（送信時の mark と照合する）
    s.spokenLen = 0;
  };

  const finish = (errMsg) => {
    if (!s) return;
    const st = s;
    clearTimeout(st.restartTimer);
    clearTimeout(st.stopGuard);
    const rec = st.rec;
    st.rec = null; // abort や終了後に届いた古いイベントを無視する
    if (rec) { try { rec.abort(); } catch (e) { /* 既に終了 */ } }
    stopVoiceWave(st.wave); // 波形は録音停止で消す
    s = null;
    if (activeVoice && activeVoice.btn === btn) activeVoice = null;
    flushDeferredProjects(true); // 録音中に保留したプロジェクト一覧の再描画
    clearTimeout(errTimer);
    if (errMsg) {
      show('error', errMsg);
      errTimer = setTimeout(() => { if (!s) show('idle', errMsg); }, 5000);
    } else {
      show('idle');
    }
    const ta = getTa();
    if (ta && !errMsg) ta.focus();
  };

  const stop = () => {
    if (!s) return;
    s.want = false;
    clearTimeout(s.restartTimer);
    if (!s.rec) { finish(); return; }
    show('stopping');
    s.stopGuard = setTimeout(() => { commitSession(); finish(); }, 2000); // onend が来ないブラウザ向けの保険
    try { s.rec.stop(); } catch (e) { finish(); return; } // stop() は最後の確定結果を返してから onend になる
  };

  const startSession = () => {
    if (!s || !s.want) return;
    const rec = new SpeechRecognitionCtor();
    rec.lang = 'ja-JP';
    rec.interimResults = true;
    rec.continuous = !VOICE_WEBKIT_ONLY;
    rec.maxAlternatives = 1;
    s.rec = rec;
    s.sessionStart = Date.now();
    s.gotResult = false;
    s.lastError = '';
    const mine = () => s && s.rec === rec;
    rec.onstart = () => { if (mine() && s.want) show('listening'); };
    rec.onaudiostart = () => {
      if (!mine()) return;
      if (s.want) show('listening');
      waveTryReal(s.wave); // PC の Chrome/Edge で権限が許可済みなら実音量に切り替える
    };
    // 疑似波形の材料（音を検知・発話中）。対応していないブラウザでは呼ばれないだけ
    rec.onsoundstart = () => { if (mine() && s.wave) s.wave.sound = true; };
    rec.onsoundend = () => { if (mine() && s.wave) s.wave.sound = false; };
    rec.onspeechstart = () => { if (mine() && s.wave) { s.wave.speaking = true; waveKick(s.wave, 0); } };
    rec.onspeechend = () => { if (mine() && s.wave) s.wave.speaking = false; };
    rec.onresult = (ev) => {
      if (!mine()) return;
      s.results = ev.results;
      s.resultsLen = ev.results.length;
      s.gotResult = true;
      s.quickFails = 0;
      s.lastHeard = Date.now();
      if (s.want) show('listening');
      const all = voiceCollect(ev.results, 0);
      const spokenLen = voiceJoin(all.fin, all.interim).length;
      waveKick(s.wave, Math.max(0, spokenLen - (s.spokenLen || 0)));
      s.spokenLen = spokenLen;
      write();
    };
    rec.onerror = (ev) => {
      if (!mine()) return;
      const code = (ev && ev.error) || 'unknown';
      s.lastError = code;
      // 実音量のためのマイク取得が認識と競合した疑いがあれば、このページでは以後マイクを別取得しない
      if (code === 'audio-capture' && s.wave && s.wave.mode === 'real') voiceLevelBlocked = true;
      if (VOICE_FATAL_ERRORS.has(code)) {
        const msg = (code === 'not-allowed' && s.restarts > 0)
          ? '自動再開が許可されませんでした。もう一度マイクを押してください'
          : VOICE_ERROR_TEXT[code];
        s.fatal = msg || '音声認識を開始できませんでした';
        s.want = false;
      }
      // no-speech / network / aborted などは onend で自動再開を判断する
    };
    rec.onend = () => {
      if (!mine()) return;
      commitSession();
      s.rec = null;
      if (!s.want) { finish(s.fatal); return; }
      const now = Date.now();
      if (now - s.lastHeard > VOICE_SILENCE_STOP_MS) { finish('無音が続いたので停止しました'); return; }
      const quick = !s.gotResult && (now - s.sessionStart < 1500 || (s.lastError && s.lastError !== 'no-speech'));
      s.quickFails = quick ? s.quickFails + 1 : 0;
      if (s.quickFails >= VOICE_MAX_QUICK_FAILS) {
        finish(s.lastError === 'network' ? 'ネットワークの都合で音声認識が続けられません' : '音声認識を再開できませんでした');
        return;
      }
      // 再開ループを避ける：普段はすぐ（0.15〜0.3秒）、失敗が続くほど長く待つ（最大4秒）
      const delay = s.quickFails ? Math.min(4000, 300 * 2 ** s.quickFails) : (s.gotResult ? 150 : 300);
      s.restarts++;
      if (s.wave) { s.wave.speaking = false; s.wave.sound = false; }
      show('restarting');
      s.restartTimer = setTimeout(() => {
        if (!s || !s.want) return;
        try { startSession(); } catch (e) { finish('音声認識を再開できませんでした'); }
      }, delay);
    };
    rec.start(); // 例外は呼び出し側で扱う
  };

  btn.addEventListener('click', () => {
    if (s) { stop(); return; } // 録音中・開始中・再開中のどれでも、押せば止まる（二重起動しない）
    const ta = getTa();
    if (!ta) return;
    if (activeVoice && activeVoice.btn !== btn) activeVoice.stop();
    clearTimeout(errTimer);
    s = {
      want: true, rec: null, results: null, resultsLen: 0, writtenLen: 0, consumed: 0,
      committed: ta.value, lastWritten: ta.value, needSpace: !!ta.value,
      quickFails: 0, restarts: 0, lastHeard: Date.now(), fatal: '',
      restartTimer: null, stopGuard: null, sessionStart: 0, gotResult: false, lastError: '',
      seq: 0, spokenLen: 0, wave: null,
    };
    activeVoice = { btn, stop };
    s.wave = createVoiceWave(ta); // event 395: 録音中の波形（右から左へ流れる）
    ta._userScrolledUp = false;
    followComposer(ta, true);
    show('starting');
    try { startSession(); } catch (e) { finish('音声認識を開始できませんでした'); }
  });
}
// 画面を離れたら止める（裏で録音し続けない）
document.addEventListener('visibilitychange', () => { if (document.hidden && activeVoice) activeVoice.stop(); });
function setupVoice() {
  document.querySelectorAll('.mic-btn[data-voice-target]').forEach(setupVoiceButton);
}

/* ---------- 起動 ---------- */
function sideFirstLine(text, n = 60) {
  return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean)[0]?.slice(0, n) || '';
}
function sideActorName(ev) {
  const p = findPerson(pick(ev, EVENT_FIELDS.actor));
  return p ? p.name : displayName(pick(ev, EVENT_FIELDS.actor)) || '';
}
function sideThreadTitle(root) {
  return sideFirstLine(parseEvent(root).body) || `（${kindLabel(norm(pick(root, EVENT_FIELDS.type)))}）`;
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
const officePages = ['home', 'projects', 'meetings', 'schedule'];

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
  const fullPanel = !officeDesktop.matches && state.officePanel !== 'week';
  for (const page of officePages) $('#view-' + page).hidden = page !== state.officePage;
  $('.office-content').hidden = fullPanel;
  $('#office-aux').hidden = state.officePanel === 'week' && state.officePage === 'schedule' && officeDesktop.matches;
  for (const panel of ['week', 'org', 'credits']) $('#aux-' + panel).hidden = panel !== state.officePanel;
  $('#aux-back').hidden = state.officePanel === 'week';
  const back = $('#office-back');
  back.hidden = state.officePage === 'home';
  back.textContent = state.officePage === 'meetings' && state.meetingBackToSchedule ? '‹ 予定' : '‹ ホーム';
  for (const button of $('#side-nav').querySelectorAll('button[data-office-page], button[data-office-panel], button[data-project]')) {
    const selected = button.dataset.officePanel === state.officePanel
      || (state.officePanel === 'week' && (button.dataset.officePage === state.officePage
        || (state.officePage === 'projects' && button.dataset.project === state.project)));
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

function showOfficePage(page, fromSchedule = false) {
  const wasHome = state.officePage === 'home';
  const changed = page !== state.officePage;
  if (wasHome && changed) state.homeScroll = window.scrollY;
  state.officePage = page;
  state.meetingBackToSchedule = fromSchedule;
  state.officePanel = 'week';
  refreshOfficeNavigation();
  if (page === 'schedule') renderCalendar();
  if (changed || page === 'schedule') window.scrollTo(0, page === 'home' ? state.homeScroll || 0 : 0);
  setDrawer(false);
}

function showOfficePanel(panel) {
  const wasFull = !officeDesktop.matches && state.officePanel !== 'week';
  if (!officeDesktop.matches && !wasFull) state.panelScroll = window.scrollY;
  state.officePanel = panel;
  refreshOfficeNavigation();
  setDrawer(false);
  if (!officeDesktop.matches) window.scrollTo(0, panel === 'week' ? state.panelScroll || 0 : 0);
  if (panel !== 'week') $('#aux-back').focus({ preventScroll: true });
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

function renderThreadSummary(t) {
  const li = document.createElement('li');
  li.className = 'thread-card thread-summary';
  const open = officeButton(sideThreadTitle(t.root), () => gotoSnsThread(t.key), 'thread-summary-link');
  const st = threadStateLabel(t);
  const pill = document.createElement('span');
  pill.className = 'status-pill';
  pill.dataset.status = st.cls;
  pill.textContent = st.label;
  const latest = t.members.at(-1);
  const meta = document.createElement('small');
  meta.textContent = [sideActorName(latest), formatTime(t.lastAt), sideFirstLine(parseEvent(latest).body, 90)].filter(Boolean).join(' · ');
  const project = PROJECTS.find((p) => p.slug === t.project);
  if (project) {
    const label = document.createElement('small');
    label.textContent = project.name;
    open.prepend(label);
  }
  open.append(meta);
  li.append(open, pill);
  return li;
}

function renderOpenThread(threads, newKeys = new Set()) {
  const t = threads.find((item) => item.key === state.threadDetail);
  if (!t) {
    $('#thread-dialog').close();
    $('#thread-detail').replaceChildren();
    return;
  }
  $('#thread-detail').replaceChildren(renderThreadCard(t, newKeys));
}

function gotoSnsThread(key) {
  const threads = buildSnsThreads();
  const t = threads.find((item) => item.members.some((e) => eventKey(e) === key));
  if (!t) return;
  state.threadDetail = t.key;
  renderOpenThread(threads);
  if (!$('#thread-dialog').open) $('#thread-dialog').showModal();
}

function gotoProject(slug, key = null) {
  state.project = slug;
  state.pjOpenThread = key;
  showOfficePage('projects');
  renderProjects();
  window.scrollTo(0, 0);
  if (key) afterPaint(() => navScrollTo($('#project-list [data-thread="' + cssKey(key) + '"]')));
}

function gotoMeeting(key) {
  showOfficePage('meetings', state.officePage === 'schedule');
  state.meetingsTouched = true;
  state.expandedMeetings.add(key);
  renderMeetings();
  afterPaint(() => navScrollTo($('#meeting-list [data-meeting="' + cssKey(key) + '"]')));
}

function listedMeetings(threads = buildSnsThreads()) {
  return threads.filter((t) => MEETING_TAGS.includes(eventTag(t.root)) && pick(t.root, EVENT_FIELDS.parent) == null);
}

function renderOfficeSearch() {
  const query = $('#office-query').value.trim().toLowerCase();
  const matches = (text) => text.toLowerCase().includes(query);
  const results = $('#search-results');
  const actions = [];
  const search = $('#search-dialog');
  const add = (title, go) => actions.push(officeButton(title, () => { search.close(); go(); }));
  if (query) {
    for (const p of PROJECTS) {
      if (matches([p.name, p.owners, p.goal].join(' '))) add(p.name, () => gotoProject(p.slug));
    }
    const threads = buildSnsThreads();
    const meetingKeys = new Set(listedMeetings(threads).map((t) => t.key));
    for (const t of threads) {
      if (!t.members.some((ev) => {
        const parsed = parseEvent(ev);
        return matches([parsed.body, parsed.tag, sideActorName(ev), ...parsed.attachments.map((file) => file.name)].join(' '));
      })) continue;
      add(sideThreadTitle(t.root), () => {
        if (meetingKeys.has(t.key)) gotoMeeting(t.key);
        else if (t.project) gotoProject(t.project, t.key);
        else gotoSnsThread(t.key);
      });
    }
  }
  results.replaceChildren(...actions);
  if (!actions.length) results.textContent = query ? '一致する結果はありません。' : '検索語を入力してください。';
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
  for (const project of PROJECTS) {
    const button = officeButton(project.name, () => gotoProject(project.slug));
    button.dataset.project = project.slug;
    $('#project-nav').append(button);
  }
  for (const button of $('#side-nav').querySelectorAll('[data-office-page]')) {
    button.addEventListener('click', () => showOfficePage(button.dataset.officePage));
  }
  for (const button of $('#side-nav').querySelectorAll('[data-office-panel]')) {
    button.addEventListener('click', () => {
      state.auxTrigger = button;
      showOfficePanel(button.dataset.officePanel);
    });
  }
  $('#office-back').addEventListener('click', () => showOfficePage(state.meetingBackToSchedule ? 'schedule' : 'home'));
  $('#aux-back').addEventListener('click', () => {
    showOfficePanel('week');
    (officeDesktop.matches ? state.auxTrigger : $('#nav-toggle'))?.focus({ preventScroll: true });
  });
  $('#office-calendar').addEventListener('click', () => showOfficePage('schedule'));
  $('#office-pending').addEventListener('click', () => {
    showOfficePage('home');
    $('#pending-box').focus({ preventScroll: true });
    navScrollTo($('#pending-box'));
  });
  $('#office-search').addEventListener('click', () => {
    renderOfficeSearch();
    $('#search-dialog').showModal();
  });
  $('#office-query').addEventListener('input', renderOfficeSearch);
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
  });
  setupLogin();
  setupDetail();
  setupTimelineFilter();

  setupCalendar();
  setupOfficeNavigation();
  setupCompose();
  setupVoice();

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
