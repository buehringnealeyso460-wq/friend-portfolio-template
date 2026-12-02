const $ = id => document.getElementById(id);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const state = { items: [], filter: 'all' };

document.documentElement.classList.add('js-motion');
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  });
}, { threshold: .12 });
document.querySelectorAll('.reveal').forEach(node => observer.observe(node));
$('year').textContent = new Date().getFullYear();

function applySettings(settings) {
  const brand = settings.brandName || '陈锦锋的作品馆';
  document.title = brand;
  $('brand-name').textContent = brand;
  $('footer-brand').textContent = brand;
  $('creative-label').textContent = settings.creativeLabel || 'AI ANIMATION';
  $('hero-eyebrow').textContent = settings.eyebrow || 'AI ANIMATION & VISUAL ART';
  $('hero-title').textContent = settings.heroTitle || '让想象，\n有形可见。';
  $('hero-intro').textContent = settings.intro || '以 AI 动画与影像创作，探索现实与想象之间的流动。';
  $('works-title').textContent = settings.galleryTitle || '作品展示';
  $('about-copy').textContent = settings.intro || '这里收藏着我的图片与视频作品。';
  $('cover-caption').textContent = settings.coverCaption || 'A STUDY IN FORM & FLOW';
  const marquee = (settings.marqueeText || '想象在流动 · 影像在生长 ·').trim() + '\u00a0\u00a0';
  document.querySelectorAll('.marquee-copy').forEach(node => node.textContent = marquee);
  document.querySelector('.marquee').setAttribute('aria-label', marquee.trim());
  const videoPath = settings.coverVideo || 'media/cover-film.mp4';
  if (videoPath) { $('cover-video').src = videoPath; $('cover-video').play().catch(() => {}); }
}

function isImage(item) { return item.type === 'image' || item.kind === 'image'; }
function mediaMarkup(item) {
  const thumb = item.thumbnail || (isImage(item) ? item.src : '');
  if (!thumb) return '<span class="no-cover">MOTION</span>';
  const mobile = item.mobileThumbnail || thumb;
  return `<picture><source media="(max-width: 600px)" srcset="${escapeHtml(mobile)}"><img src="${escapeHtml(thumb)}" alt="" loading="lazy" decoding="async"></picture>`;
}
function renderWorks() {
  const visible = state.items.filter(item => state.filter === 'all' || (isImage(item) ? 'image' : 'video') === state.filter);
  $('works-count').textContent = `${visible.length} 件作品`;
  $('works-empty').hidden = visible.length > 0;
  $('works-grid').hidden = visible.length === 0;
  $('works-grid').innerHTML = visible.map(item => {
    const index = state.items.indexOf(item);
    const kind = isImage(item) ? '图片作品' : item.kind === 'long' ? '长片' : '影像作品';
    return `<button class="work-card" type="button" data-index="${index}" aria-label="查看作品：${escapeHtml(item.title)}"><span class="work-media">${mediaMarkup(item)}${isImage(item) ? '' : '<span class="play-icon" aria-hidden="true">▶</span>'}</span><span class="work-info"><strong>${escapeHtml(item.title || '未命名作品')}</strong><small>${escapeHtml(item.year || '')}</small></span><span class="work-type">${escapeHtml(item.category || kind)} / ${kind}</span></button>`;
  }).join('');
  $('works-grid').querySelectorAll('.work-card').forEach(button => button.addEventListener('click', () => openViewer(state.items[Number(button.dataset.index)])));
}
document.querySelectorAll('.work-filters button').forEach(button => button.addEventListener('click', () => {
  state.filter = button.dataset.filter;
  document.querySelectorAll('.work-filters button').forEach(node => node.classList.toggle('active', node === button));
  renderWorks();
}));

function openViewer(item) {
  if (!item) return;
  const title = item.title || '未命名作品';
  if (item.bvid && /^BV[0-9A-Za-z]{10}$/.test(item.bvid)) {
    const params = new URLSearchParams({bvid:item.bvid,p:String(Math.max(1,Number(item.page)||1)),autoplay:'0',danmaku:'0',high_quality:'1'});
    $('viewer-media').innerHTML = `<iframe src="https://player.bilibili.com/player.html?${params}" allow="fullscreen; picture-in-picture" allowfullscreen title="${escapeHtml(title)}"></iframe>`;
  } else if (isImage(item)) {
    $('viewer-media').innerHTML = `<img src="${escapeHtml(item.src || item.thumbnail)}" alt="${escapeHtml(title)}">`;
  } else {
    $('viewer-media').innerHTML = `<video src="${escapeHtml(item.src)}" controls playsinline></video>`;
  }
  $('viewer-title').textContent = title;
  $('viewer-meta').textContent = `${item.production === 'traditional' ? '传统影视' : 'AI 创作'} / ${item.year || '年份未填写'}`;
  $('viewer-description').textContent = item.description || '';
  $('viewer-category').textContent = item.category || '';
  $('viewer').showModal();
}
$('viewer').querySelector('.viewer-close').addEventListener('click', () => $('viewer').close());
$('viewer').addEventListener('click', event => { if (event.target === $('viewer')) $('viewer').close(); });
$('viewer').addEventListener('close', () => $('viewer-media').replaceChildren());
$('sound-toggle').addEventListener('click', () => {
  const video = $('cover-video'); video.muted = !video.muted;
  $('sound-toggle').textContent = video.muted ? '声音：关闭' : '声音：开启';
  $('sound-toggle').setAttribute('aria-label', video.muted ? '开启封面视频声音' : '关闭封面视频声音');
});

fetch('gallery.json', {cache:'no-store'}).then(response => {
  if (!response.ok) throw new Error('作品数据读取失败');
  return response.json();
}).then(data => {
  state.items = Array.isArray(data.items) ? data.items : [];
  applySettings(data.settings || {});
  renderWorks();
}).catch(() => {
  applySettings({});
  $('works-empty').querySelector('small').textContent = '作品数据暂时无法加载，请稍后刷新。';
});
