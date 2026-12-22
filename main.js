const tabsEl = document.getElementById('tabs');
const listEl = document.getElementById('list');
const countEl = document.getElementById('count');
const totalEl = document.getElementById('total');
const catTotalEl = document.getElementById('catTotal');
const readoutEl = document.getElementById('readout');
const listTitleEl = document.getElementById('listTitle');
const searchEl = document.getElementById('search');
const searchClearEl = document.getElementById('searchClear');
const heroEl = document.getElementById('hero');
const depthEl = document.getElementById('depth');

// 카테고리별 아이콘과 색상. 새 카테고리는 여기에 추가하고, 없으면 기본값을 쓴다
const CATEGORY_STYLE = {
  '전체': { icon: '✨', color: 'indigo' },
  '영상 편집·생성': { icon: '🎬', color: 'pink' },
  '릴스 기획·분석': { icon: '📱', color: 'orange' },
  '블로그 자동화': { icon: '✍️', color: 'green' },
  'Claude Code 활용': { icon: '🤖', color: 'violet' },
  'AI 도구 가이드': { icon: '🧭', color: 'teal' },
  'AI 자료 모음': { icon: '📚', color: 'blue' },
  '보안': { icon: '🔒', color: 'red' },
  '확인 필요': { icon: '🔍', color: 'slate' }
};
const DEFAULT_STYLE = { icon: '🔗', color: 'teal' };

let links = [];
let current = '전체';
let query = '';

// title·description·source·category 중 하나라도 검색어를 포함하면 매치
function matchesQuery(l, q) {
  const hay = `${l.title} ${l.description} ${l.source || ''} ${l.category}`.toLowerCase();
  return hay.includes(q);
}

function styleOf(category) {
  return CATEGORY_STYLE[category] || DEFAULT_STYLE;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// 마지막 단어 하나만 다음 줄로 떨어지지 않게, 마지막 두 단어를 줄바꿈 없는 공백으로 붙인다
function noWidow(text) {
  const str = String(text);
  const i = str.lastIndexOf(' ');
  return i > 0 ? `${escapeHtml(str.slice(0, i))}&nbsp;${escapeHtml(str.slice(i + 1))}` : escapeHtml(str);
}

// added('YYYY-MM-DD')를 오늘 기준 섹션 이름으로 바꾼다: 오늘 → 어제 → 이번 주 → 이번 달 → 'YYYY년 M월'
function groupLabelOf(addedStr, today, weekStart) {
  if (!addedStr) return '날짜 미상';
  const [y, m, d] = addedStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const diffDays = Math.round((today - date) / 86400000);
  if (diffDays <= 0) return '오늘';
  if (diffDays === 1) return '어제';
  if (date >= weekStart) return '이번 주';
  if (date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth()) return '이번 달';
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
}

// items는 이미 added 내림차순이라, 같은 라벨끼리는 항상 이어져 있다 → 한 번만 훑으며 묶는다
function groupByDate(items) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const mondayOffset = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - mondayOffset);

  const groups = [];
  for (const l of items) {
    const label = groupLabelOf(l.added, today, weekStart);
    const last = groups[groups.length - 1];
    if (last && last[0] === label) last[1].push(l);
    else groups.push([label, [l]]);
  }
  return groups;
}

function cardHtml(l, delayIndex) {
  return `
    <a class="card reveal c-${styleOf(l.category).color}" style="--delay:${(delayIndex % 3) * 0.08}s"
       href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
      <div class="card-top">
        <span class="card-tag"><span class="tab-dot" aria-hidden="true"></span>${escapeHtml(l.category)}</span>
        <span class="card-arrow" aria-hidden="true">↗</span>
      </div>
      <h3 class="card-title">${noWidow(l.title)}</h3>
      <p class="card-desc">${noWidow(l.description)}</p>
      <div class="card-meta mono">
        <span>${escapeHtml(l.source || new URL(l.url).hostname.replace(/^www\./, ''))}</span>
        ${l.added ? `<time datetime="${escapeHtml(l.added)}">${escapeHtml(l.added.replace(/-/g, '.'))}</time>` : ''}
      </div>
    </a>
  `;
}

function categoriesOf(items) {
  // CATEGORY_STYLE에 적힌 순서를 우선, 나머지는 처음 등장한 순서대로
  const known = Object.keys(CATEGORY_STYLE);
  return [...new Set(items.map((l) => l.category))]
    .sort((a, b) => (known.indexOf(a) + 1 || 999) - (known.indexOf(b) + 1 || 999));
}

function renderTabs() {
  const categories = categoriesOf(links);
  const tabs = [['전체', links.length], ...categories.map((c) => [c, links.filter((l) => l.category === c).length])];

  tabsEl.innerHTML = tabs.map(([name, n]) => `
    <button class="tab c-${styleOf(name).color}" role="tab" type="button" data-cat="${escapeHtml(name)}"
            aria-selected="${name === current}">
      <span class="tab-dot" aria-hidden="true"></span>${escapeHtml(name)}<span class="tab-count mono">${n}</span>
    </button>
  `).join('');
}

function renderList() {
  const q = query.trim().toLowerCase();
  let items = current === '전체' ? links : links.filter((l) => l.category === current);
  if (q) items = items.filter((l) => matchesQuery(l, q));

  countEl.textContent = String(items.length).padStart(2, '0');
  listTitleEl.textContent = q
    ? `“${query.trim()}” 검색 결과`
    : (current === '전체' ? '전체 링크' : current);

  if (!items.length) {
    listEl.classList.remove('grid', 'grouped-list');
    listEl.innerHTML = `<p class="empty">${q ? '검색 결과가 없어요.' : '아직 정리된 링크가 없어요.'}</p>`;
    return;
  }

  // '전체' 탭 + 검색 중이 아닐 때만 added 날짜로 섹션을 나눠 보여준다
  const shouldGroup = current === '전체' && !q;

  if (shouldGroup) {
    listEl.classList.remove('grid');
    listEl.classList.add('grouped-list');
    let i = 0;
    listEl.innerHTML = groupByDate(items).map(([label, groupItems]) => `
      <div class="date-group reveal">
        <div class="date-heading mono"><span>${escapeHtml(label)}</span><span class="date-heading-count">${groupItems.length}</span></div>
        <div class="grid">${groupItems.map((l) => cardHtml(l, i++)).join('')}</div>
      </div>
    `).join('');
  } else {
    listEl.classList.remove('grouped-list');
    listEl.classList.add('grid');
    listEl.innerHTML = items.map((l, i) => cardHtml(l, i)).join('');
  }

  observeReveals();
}

// 화면에 들어온 요소에 등장 효과를 준다
const revealObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 })
  : null;

function observeReveals() {
  document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add('is-visible');
  });
}

// 스크롤 진행도를 넘긴다: 히어로(--p, orbit.js의 heroProgress)와 오른쪽 눈금(--scroll)
function onScroll() {
  const range = heroEl.offsetHeight - viewportH;
  const heroP = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
  window.heroProgress = heroP;
  heroEl.style.setProperty('--p', heroP.toFixed(3));
  depthEl.textContent = heroP.toFixed(2);

  const max = document.documentElement.scrollHeight - window.innerHeight;
  document.documentElement.style.setProperty('--scroll', max > 0 ? (window.scrollY / max).toFixed(3) : 0);
}

// 모바일 주소창 때문에 innerHeight가 스크롤 중에 바뀌어 진행도가 튀지 않도록, 화면 높이는 폭이 바뀔 때만 다시 잰다
let viewportH = window.innerHeight;
let viewportW = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth !== viewportW || Math.abs(window.innerHeight - viewportH) > 160) {
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;
    onScroll();
  }
});

let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { onScroll(); ticking = false; });
}, { passive: true });

// 카드 위 마우스 위치를 따라 빛이 번지게
listEl.addEventListener('pointermove', (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  card.style.setProperty('--my', `${e.clientY - rect.top}px`);
});

// 히어로 숫자가 0부터 올라가는 효과
function countUp(el, target) {
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 1200);
    el.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3)))).padStart(2, '0');
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

searchEl.addEventListener('input', () => {
  query = searchEl.value;
  searchClearEl.hidden = !query;
  renderList();
});

searchClearEl.addEventListener('click', () => {
  query = '';
  searchEl.value = '';
  searchClearEl.hidden = true;
  renderList();
  searchEl.focus();
});

tabsEl.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (!tab) return;
  current = tab.dataset.cat;
  renderTabs();
  renderList();
  onScroll();
});

onScroll();
observeReveals();

fetch('links.json')
  .then((res) => res.json())
  .then((data) => {
    // 최근에 추가한 링크가 먼저 보이도록 정렬 (같은 날짜는 파일 순서 유지)
    links = data.sort((a, b) => (b.added || '').localeCompare(a.added || ''));
    totalEl.textContent = links.length;
    catTotalEl.textContent = categoriesOf(links).length;
    countUp(readoutEl, links.length);
    renderTabs();
    renderList();
  })
  .catch(() => {
    listEl.innerHTML = '<p class="empty">링크를 불러오지 못했어요.</p>';
  });
