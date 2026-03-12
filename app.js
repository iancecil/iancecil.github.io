/* ============================================
   Iancecil Portfolio — Main JavaScript
   ============================================ */

const GITHUB_USERNAME = 'iancecil';
const GITHUB_API = `https://api.github.com/users/${GITHUB_USERNAME}`;

// Language colors (GitHub style)
const LANG_COLORS = {
  JavaScript: '#f1e05a',
  Python: '#3572A5',
  PHP: '#4F5D95',
  CSS: '#563d7c',
  HTML: '#e34c26',
  Java: '#b07219',
  'C++': '#f34b7d',
  Dart: '#00B4AB',
  Kotlin: '#A97BFF',
  Hack: '#878787',
  'Jupyter Notebook': '#DA5B0B',
  TypeScript: '#3178c6',
  Shell: '#89e051',
  Ruby: '#701516',
  Go: '#00ADD8',
  Rust: '#dea584',
  null: '#8b8ba7'
};

// State
let allRepos = [];
let activeTypeFilter = 'all';
let activeLangFilter = null;
let searchQuery = '';

// ============================================
// Navigation
// ============================================
const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 50);
});

navToggle.addEventListener('click', () => {
  navToggle.classList.toggle('active');
  navLinks.classList.toggle('active');
});

// Close mobile nav on link click
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navToggle.classList.remove('active');
    navLinks.classList.remove('active');
  });
});

// ============================================
// Scroll Reveal (Intersection Observer)
// ============================================
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.section-heading, .about-content, .stats-grid, .language-chart, .filter-bar, .contact-text, .contact-links').forEach(el => {
  el.classList.add('reveal');
  revealObserver.observe(el);
});

// ============================================
// Animated Counter
// ============================================
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounters();
      counterObserver.disconnect();
    }
  });
}, { threshold: 0.3 });

const statsSection = document.querySelector('.stats-grid');
if (statsSection) counterObserver.observe(statsSection);

function animateCounters() {
  document.querySelectorAll('.stat-number').forEach(el => {
    const target = parseInt(el.dataset.target);
    const duration = 2000;
    const start = performance.now();

    function update(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
  });
}

// ============================================
// Fetch GitHub Repos
// ============================================
async function fetchAllRepos() {
  const repos = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await fetch(`${GITHUB_API}/repos?per_page=100&sort=updated&page=${page}`);
    if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);
    const data = await response.json();
    repos.push(...data);
    hasMore = data.length === 100;
    page++;
  }

  return repos;
}

async function fetchProfile() {
  const response = await fetch(GITHUB_API);
  if (!response.ok) return null;
  return response.json();
}

// ============================================
// Render Functions
// ============================================
function getLanguages(repos) {
  const langCount = {};
  repos.forEach(repo => {
    if (repo.language) {
      langCount[repo.language] = (langCount[repo.language] || 0) + 1;
    }
  });
  return Object.entries(langCount)
    .sort((a, b) => b[1] - a[1]);
}

function renderTechTags(repos) {
  const tags = document.getElementById('techTags');
  const languages = getLanguages(repos);
  const otherTech = ['React', 'Laravel', 'Node.js', 'Git', 'REST APIs', 'Firebase', 'Flutter', 'WordPress', 'n8n'];

  languages.forEach(([lang]) => {
    const tag = document.createElement('span');
    tag.className = 'tech-tag';
    tag.textContent = lang;
    tags.appendChild(tag);
  });

  otherTech.forEach(tech => {
    const tag = document.createElement('span');
    tag.className = 'tech-tag';
    tag.textContent = tech;
    tags.appendChild(tag);
  });
}

function renderLanguageBars(repos) {
  const container = document.getElementById('langBars');
  const languages = getLanguages(repos);
  const max = languages.length > 0 ? languages[0][1] : 1;

  container.innerHTML = languages.map(([lang, count]) => {
    const color = LANG_COLORS[lang] || '#8b8ba7';
    const pct = (count / max) * 100;
    return `
      <div class="lang-bar-row">
        <span class="lang-name">${lang}</span>
        <div class="lang-bar-track">
          <div class="lang-bar-fill" style="background: ${color};" data-width="${pct}%"></div>
        </div>
        <span class="lang-count">${count}</span>
      </div>
    `;
  }).join('');

  // Animate bars when visible
  const barObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        container.querySelectorAll('.lang-bar-fill').forEach(bar => {
          bar.style.width = bar.dataset.width;
        });
        barObserver.disconnect();
      }
    });
  }, { threshold: 0.2 });

  barObserver.observe(container);
}

function renderLanguageFilters(repos) {
  const container = document.getElementById('filterLangs');
  const languages = getLanguages(repos);

  container.innerHTML = languages.map(([lang]) => {
    return `<button class="lang-filter" data-lang="${lang}">${lang}</button>`;
  }).join('');

  container.querySelectorAll('.lang-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      if (activeLangFilter === lang) {
        activeLangFilter = null;
        btn.classList.remove('active');
      } else {
        container.querySelectorAll('.lang-filter').forEach(b => b.classList.remove('active'));
        activeLangFilter = lang;
        btn.classList.add('active');
      }
      renderProjects();
    });
  });
}

function getFilteredRepos() {
  return allRepos.filter(repo => {
    // Type filter
    if (activeTypeFilter === 'original' && repo.fork) return false;
    if (activeTypeFilter === 'forked' && !repo.fork) return false;

    // Language filter
    if (activeLangFilter && repo.language !== activeLangFilter) return false;

    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const name = (repo.name || '').toLowerCase();
      const desc = (repo.description || '').toLowerCase();
      const lang = (repo.language || '').toLowerCase();
      if (!name.includes(q) && !desc.includes(q) && !lang.includes(q)) return false;
    }

    return true;
  });
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function renderProjects() {
  const grid = document.getElementById('projectsGrid');
  const countEl = document.getElementById('projectsCount');
  const filtered = getFilteredRepos();

  if (filtered.length === 0) {
    grid.innerHTML = '<div class="empty-state"><p>No projects match your filters.</p></div>';
    countEl.textContent = '';
    return;
  }

  grid.innerHTML = filtered.map((repo, i) => {
    const color = LANG_COLORS[repo.language] || LANG_COLORS[null];
    const desc = repo.description || 'No description provided';
    const stars = repo.stargazers_count || 0;
    const forks = repo.forks_count || 0;

    return `
      <div class="project-card" style="animation-delay: ${Math.min(i * 0.05, 0.5)}s">
        <div class="card-header">
          <div class="card-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              ${repo.fork
                ? '<path d="M6 3v6m0 0a3 3 0 1 0 3 3V9m-3 0a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3a3 3 0 1 0 0 0"/>'
                : '<path d="M3 7V5a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
              }
            </svg>
          </div>
          <div class="card-links">
            <a href="${repo.html_url}" class="card-link" target="_blank" rel="noopener" title="View on GitHub">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </a>
            ${repo.homepage ? `
              <a href="${repo.homepage}" class="card-link" target="_blank" rel="noopener" title="Live Demo">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
              </a>
            ` : ''}
          </div>
        </div>
        <h3 class="card-title">
          <a href="${repo.html_url}" target="_blank" rel="noopener">${repo.name}</a>
        </h3>
        <p class="card-desc">${escapeHtml(desc)}</p>
        <div class="card-footer">
          <div class="card-lang">
            ${repo.language ? `<span class="lang-dot" style="background: ${color}"></span> ${repo.language}` : '<span style="color: var(--text-muted)">—</span>'}
          </div>
          <div class="card-meta">
            ${stars > 0 ? `<span><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .587l3.668 7.431 8.332 1.151-6.064 5.828 1.48 8.279L12 19.771l-7.416 4.505 1.48-8.279L0 10.169l8.332-1.151z"/></svg> ${stars}</span>` : ''}
            ${forks > 0 ? `<span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3v6m0 0a3 3 0 1 0 3 3V9m-3 0a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3a3 3 0 1 0 0 0"/></svg> ${forks}</span>` : ''}
            <span>${formatDate(repo.updated_at)}</span>
          </div>
        </div>
        <div class="card-badges">
          <span class="card-badge ${repo.fork ? 'fork' : 'original'}">${repo.fork ? 'Fork' : 'Original'}</span>
        </div>
      </div>
    `;
  }).join('');

  countEl.textContent = `Showing ${filtered.length} of ${allRepos.length} repositories`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// Event Listeners
// ============================================
document.getElementById('filterTabs').addEventListener('click', (e) => {
  if (!e.target.classList.contains('filter-tab')) return;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  e.target.classList.add('active');
  activeTypeFilter = e.target.dataset.filter;
  renderProjects();
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderProjects();
});

// ============================================
// Update stats from live API data
// ============================================
function updateStatsFromAPI(profile) {
  if (!profile) return;
  const statCards = document.querySelectorAll('.stat-card');

  const values = [
    profile.public_repos,
    profile.followers,
    profile.following,
    new Date().getFullYear() - new Date(profile.created_at).getFullYear()
  ];

  statCards.forEach((card, i) => {
    const numEl = card.querySelector('.stat-number');
    if (numEl && values[i] !== undefined) {
      numEl.dataset.target = values[i];
    }
  });

  // Update floating cards
  const fc1 = document.querySelector('.fc-1 .fc-icon');
  if (fc1) fc1.textContent = profile.public_repos;
  const fc2 = document.querySelector('.fc-2 .fc-icon');
  if (fc2) fc2.textContent = profile.followers;
}

// ============================================
// Initialize
// ============================================
async function init() {
  try {
    const [repos, profile] = await Promise.all([
      fetchAllRepos(),
      fetchProfile()
    ]);

    allRepos = repos.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

    // Update live stats
    updateStatsFromAPI(profile);

    // Render everything
    renderTechTags(repos);
    renderLanguageBars(repos);
    renderLanguageFilters(repos);
    renderProjects();

    // Update language count in floating card
    const languages = getLanguages(repos);
    const fc3 = document.querySelector('.fc-3 .fc-icon');
    if (fc3) fc3.textContent = languages.length;

  } catch (error) {
    console.error('Error fetching GitHub data:', error);
    document.getElementById('projectsGrid').innerHTML = `
      <div class="empty-state">
        <p>Could not fetch repositories. Please check back later.</p>
        <p style="font-size: 0.8rem; margin-top: 0.5rem; opacity: 0.6">${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

init();
