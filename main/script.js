let config = null;
let currentAudio = null;

async function loadConfig() {
  try {
    const response = await fetch('config.json');
    config = await response.json();
    init();
  } catch (error) {
    console.error('Failed to load config:', error);
      document.body.innerHTML = '<p style="color:red;padding:2rem;">Failed to load configuration. Please check config.json.</p>';
  }
}

function init() {
  applyTheme();
  applyPersonalInfo();
  setupThemeToggle();
  renderGames();
  renderImages();
  renderVideo();
  renderMusic();
  setupPreviewModal();
}

function applyTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light-theme';
  const themeData = config.theme[savedTheme];
  document.body.setAttribute('data-theme', savedTheme);

  if (themeData) {
    Object.entries(themeData).forEach(([key, value]) => {
      document.body.style.setProperty(key, value);
    });
  }
}

function applyPersonalInfo() {
  const info = config.personalInfo;
  document.title = info.title;
  const logo = document.querySelector('.logo');
  if (logo) logo.textContent = info.name;

  const nameEl = document.getElementById('portfolio-name');
  if (nameEl) nameEl.textContent = info.name;

  const bioEl = document.getElementById('portfolio-bio');
  if (bioEl) {
    const safe = info.bio
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    bioEl.innerHTML = safe;
  }

  const picEl = document.querySelector('.profile-pic-placeholder');
  if (picEl && info.profilePicture) {
    picEl.style.backgroundImage = `url('${info.profilePicture}')`;
    picEl.style.backgroundSize = 'cover';
    picEl.style.backgroundPosition = 'center';
    picEl.style.border = 'none';
    picEl.textContent = '';
  }
}

function setupThemeToggle() {
  const toggle = document.getElementById('theme-toggle');
  const current = document.body.getAttribute('data-theme');
  toggle.textContent = current === 'light-theme' ? 'Dark Mode' : 'Light Mode';

  toggle.addEventListener('click', () => {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'light-theme' ? 'dark-theme' : 'light-theme';
    const themeData = config.theme[newTheme];

    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);

    if (themeData) {
      Object.entries(themeData).forEach(([key, value]) => {
        document.body.style.setProperty(key, value);
      });
    }

    toggle.textContent = newTheme === 'light-theme' ? 'Dark Mode' : 'Light Mode';
  });
}

function stripExtension(filename) {
  return filename.replace(/\.[^/.]+$/, '');
}

function renderGames() {
  const container = document.getElementById('games-showcase');
  const gamesData = config.files.games;

  let html = '';

  for (const [category, embeds] of Object.entries(gamesData.categories)) {
    html += `<div class="image-category">
      <h3>${category}</h3>
      <div class="image-showcase games-showcase">`;

    for (const embed of embeds) {
      html += `<div class="image-card" style="height:auto; width:216px;">
        <div style="width:100%; height:175px; overflow:hidden; border-radius:4px;">
          ${embed}
        </div>
      </div>`;
    }

    html += `</div></div>`;
  }

  container.innerHTML = html;
}

function renderImages() {
  const container = document.getElementById('images-showcase');
  const imageData = config.files.images;

  let html = '';

  for (const [category, files] of Object.entries(imageData.categories)) {
    html += `<div class="image-category">
      <h3>${category}</h3>
      <div class="image-showcase">`;

    for (const file of files) {
      const filePath = encodeURI(`Images/${category}/${file}`);
      html += `<div class="image-card" onclick="openPreview('image', '${filePath}')">
        <img src="${filePath}" alt="${file}" loading="lazy" />
      </div>`;
    }

    html += `</div></div>`;
  }

  container.innerHTML = html;
}


function renderVideo() {
  const container = document.getElementById('video-showcase');
  const videoData = config.files.video;

  let html = '';

  for (const [category, files] of Object.entries(videoData.categories)) {
    html += `<div class="video-category">
      <h3>${category}</h3>
      <div class="video-grid">`;

    for (const file of files) {
      const isYouTube = file.includes('<iframe') || file.includes('youtube.com/embed');
      const isGif = file.toLowerCase().endsWith('.gif');
      const previewType = isYouTube ? 'html' : (isGif ? 'image' : 'video');
      const nameWithoutExt = isYouTube ? 'YouTube Video' : stripExtension(file);

      let thumbnailHtml;
      if (isYouTube) {
        thumbnailHtml = file;
      } else if (isGif) {
        thumbnailHtml = `
          <img src="${encodeURI(`Video/${category}/${file}`)}" alt="${nameWithoutExt}" loading="lazy">
        `;
      } else {
        thumbnailHtml = `
          <video
            src="${encodeURI(`Video/${category}/${file}`)}"
            muted
            autoplay
            loop
            playsinline
            preload="metadata"
            onerror="this.style.display='none'; this.parentElement.classList.add('video-error')"
          ></video>
        `;
      }

      html += `
        <div class="video-card"
             onclick="openPreview('${previewType}', '${isYouTube ? encodeURIComponent(file) : encodeURI(`Video/${category}/${file}`)}')">

          <div class="video-thumbnail">
            ${thumbnailHtml}
          </div>

          <div class="video-title">${nameWithoutExt}</div>
        </div>`;
    }

    html += `</div></div>`;
  }

  container.innerHTML = html;
}


function renderMusic() {
  const container = document.getElementById('music-explorer');
  const audioData = config.files.audio;

  let html = `<div class="music-explorer">
    <div class="explorer-header">Audio Files</div>
    <div class="explorer-content">
      <div class="category-row">`;

  for (const [category, files] of Object.entries(audioData.categories)) {
    html += `<div class="category">
      <h3>${category}</h3>
      <ul class="file-list">`;

    for (const file of files) {
      const filePath = encodeURI(`${audioData.root}${category}/${file}`);
      const displayName = stripExtension(file);
      const safeId = `audio-${category}-${file.replace(/[^a-zA-Z0-9]/g, '_')}`;
      html += `
        <li>
          <div class="file-item" id="${safeId}" onclick="playTrack('${filePath}', '${displayName}', '${safeId}')">
            <span class="folder-icon"></span>
            <span>${displayName}</span>
          </div>
        </li>`;
    }

    html += `</ul></div>`;
  }

  html += `</div></div></div>`;
  container.innerHTML = html;
}

function playTrack(src, displayName, audioId) {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }

  const audioEl = document.getElementById(audioId);
  const mainAudio = document.getElementById('main-audio');
  const display = document.getElementById('player-display');

  if (audioEl && mainAudio) {
    mainAudio.src = src;
    mainAudio.play().catch(e => console.error('Audio play failed:', e));
    currentAudio = mainAudio;
    display.textContent = displayName;
  }
}

function setupPreviewModal() {
  const modal = document.getElementById('preview-modal');
  const closeBtn = document.getElementById('preview-close');
  const body = document.getElementById('preview-body');

  closeBtn.addEventListener('click', () => {
    modal.classList.remove('show');
    body.innerHTML = '';
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('show');
      body.innerHTML = '';
    }
  });
}

function openPreview(type, src) {
  const modal = document.getElementById('preview-modal');
  const body = document.getElementById('preview-body');

  let content;
  if (type === 'image') {
    content = `<img src="${src}" alt="Preview" />`;
  } else if (type === 'video') {
    content = `<video controls playsinline src="${src}"></video>`;
  } else if (type === 'html') {
    content = decodeURIComponent(src);
  }

  body.innerHTML = content;
  modal.classList.add('show');
}

/* Random style switcher */
const stylesheets = [
  'styles.css',
  'styles/retro.css',
  'styles/neon.css',
  'styles/minimal.css',
  'styles/vibrant.css'
];

function pickRandomStyle() {
  const random = stylesheets[Math.floor(Math.random() * stylesheets.length)];
  const link = document.getElementById('theme-stylesheet');
  if (link) {
    link.href = random;
    localStorage.setItem('pickedStyle', random);
  }
}

const randomBtn = document.getElementById('random-style-btn');
if (randomBtn) {
  randomBtn.addEventListener('click', pickRandomStyle);
}

const savedStyle = localStorage.getItem('pickedStyle');
if (savedStyle) {
  const link = document.getElementById('theme-stylesheet');
  if (link) link.href = savedStyle;
}

/* Sidebar navigation */
const menuBtn = document.getElementById('menu-btn');
const closeBtn = document.getElementById('close-btn');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');

function openSidebar() {
  if (sidebar) sidebar.classList.add('open');
  if (overlay) overlay.classList.add('open');
}

function closeSidebar() {
  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('open');
}

if (menuBtn) menuBtn.addEventListener('click', openSidebar);
if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
if (overlay) overlay.addEventListener('click', closeSidebar);

document.querySelectorAll('#sidebar a').forEach((link) => {
  link.addEventListener('click', closeSidebar);
});

loadConfig();