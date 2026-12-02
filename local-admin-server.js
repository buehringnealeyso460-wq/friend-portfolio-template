const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const port = 43128;
const owner = process.env.PORTFOLIO_GITHUB_OWNER || 'buehringnealeyso460-wq';
const repo = process.env.PORTFOLIO_GITHUB_REPO || 'friend-portfolio-template';
const branch = 'main';
const gh = 'C:\\Program Files\\GitHub CLI\\gh.exe';
const pagePath = path.join(__dirname, 'local-admin.html');

function runGh(args, input) {
  return new Promise((resolve, reject) => {
    const process = spawn(gh, args, { windowsHide: true });
    const output = [];
    const errors = [];
    let settled = false;
    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      callback(value);
    };
    process.stdout.on('data', chunk => output.push(chunk));
    process.stderr.on('data', chunk => errors.push(chunk));
    process.on('error', error => finish(reject, error));
    process.on('close', code => {
      if (code === 0) finish(resolve, Buffer.concat(output).toString('utf8'));
      else finish(reject, new Error(Buffer.concat(errors).toString('utf8').trim() || 'GitHub 操作失败'));
    });
    process.stdin.on('error', () => {});
    if (input) process.stdin.end(input);
    else process.stdin.end();
  });
}

async function getFile(filePath) {
  const output = await runGh(['api', `repos/${owner}/${repo}/contents/${filePath}?ref=${branch}`]);
  return JSON.parse(output);
}

async function getGallery() {
  const file = await getFile('gallery.json');
  return { file, data: JSON.parse(Buffer.from(file.content.replace(/\n/g, ''), 'base64').toString('utf8')) };
}

async function putFile(filePath, content, message, sha) {
  const payload = { message, content, branch };
  if (sha) payload.sha = sha;
  await runGh(['api', '--method', 'PUT', `repos/${owner}/${repo}/contents/${filePath}`, '--input', '-'], JSON.stringify(payload));
}

async function saveGallery(data, sha, message) {
  const content = Buffer.from(JSON.stringify(data, null, 2), 'utf8').toString('base64');
  await putFile('gallery.json', content, message, sha);
}

async function deleteFile(filePath, message) {
  const file = await getFile(filePath);
  const payload = { message, sha: file.sha, branch };
  await runGh(['api', '--method', 'DELETE', `repos/${owner}/${repo}/contents/${filePath}`, '--input', '-'], JSON.stringify(payload));
}

function reply(response, status, body, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  response.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', chunk => {
      size += chunk.length;
      if (size > 130 * 1024 * 1024) {
        reject(new Error('上传内容超过本地管理台限制'));
        request.destroy();
      } else chunks.push(chunk);
    });
    request.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(new Error('请求内容格式错误')); }
    });
    request.on('error', reject);
  });
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);
    if (request.method === 'GET' && url.pathname === '/') {
      return reply(response, 200, fs.readFileSync(pagePath, 'utf8'), 'text/html; charset=utf-8');
    }
    if (request.method === 'GET' && url.pathname === '/api/health') {
      return reply(response, 200, { ok: true, uptime: Math.round(process.uptime()) });
    }
    if (request.method === 'GET' && url.pathname === '/api/data') {
      const { data } = await getGallery();
      return reply(response, 200, data);
    }
    if (request.method === 'GET' && url.pathname === '/api/storage') {
      const output = await runGh(['api', `repos/${owner}/${repo}/git/trees/${branch}?recursive=1`]);
      const tree = JSON.parse(output);
      const usedBytes = (tree.tree || [])
        .filter(item => item.type === 'blob')
        .reduce((total, item) => total + (Number(item.size) || 0), 0);
      const limitBytes = 1024 * 1024 * 1024;
      return reply(response, 200, {
        usedBytes,
        limitBytes,
        remainingBytes: Math.max(0, limitBytes - usedBytes),
        percent: Math.min(100, usedBytes / limitBytes * 100)
      });
    }
    if (request.method === 'POST' && url.pathname === '/api/settings') {
      const body = await readBody(request);
      const { file, data } = await getGallery();
      data.settings = { ...data.settings, ...body };
      await saveGallery(data, file.sha, 'Update site text from local admin');
      return reply(response, 200, { ok: true });
    }
    if (request.method === 'POST' && url.pathname === '/api/cover-video') {
      const body = await readBody(request);
      const content = String(body.content || '');
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(content) || content.length > 56 * 1024 * 1024) {
        return reply(response, 400, { error: '请选择 40MB 以内的 MP4 视频' });
      }
      const videoPath = `media/cover-${Date.now()}.mp4`;
      await putFile(videoPath, content, 'Upload portfolio cover video');
      const { file, data } = await getGallery();
      data.settings = { ...data.settings, coverVideo: videoPath };
      await saveGallery(data, file.sha, 'Update portfolio cover video');
      return reply(response, 200, { ok: true, path: videoPath });
    }
    if (request.method === 'POST' && url.pathname === '/api/add') {
      const body = await readBody(request);
      if (body.kind !== 'image') return reply(response, 400, { error: '本地文件上传只用于图片，视频请填写 B 站 BV 号' });
      const { file, data } = await getGallery();
      const extension = (body.filename.split('.').pop() || 'bin').replace(/[^a-z0-9]/gi, '').toLowerCase();
      const mediaId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const mediaPath = `media/${mediaId}.${extension}`;
      const thumbnailPath = `media/thumbs/${mediaId}.webp`;
      const mobileThumbnailPath = `media/mobile/${mediaId}.webp`;
      await putFile(mediaPath, body.content, `Upload ${body.title}`);
      if (body.thumbnailContent) await putFile(thumbnailPath, body.thumbnailContent, `Add thumbnail for ${body.title}`);
      if (body.mobileThumbnailContent) await putFile(mobileThumbnailPath, body.mobileThumbnailContent, `Add mobile thumbnail for ${body.title}`);
      data.items = [...(data.items || []), {
        id: Math.random().toString(36).slice(2) + Date.now().toString(36),
        title: body.title,
        year: String(body.year || '').trim(),
        category: body.category || '未分类',
        description: body.description || '',
        type: body.kind === 'image' ? 'image' : 'video',
        kind: body.kind,
        production: body.production,
        src: mediaPath,
        thumbnail: body.thumbnailContent ? thumbnailPath : mediaPath,
        mobileThumbnail: body.mobileThumbnailContent ? mobileThumbnailPath : (body.thumbnailContent ? thumbnailPath : mediaPath),
        width: Number(body.width) || null,
        height: Number(body.height) || null,
        orientation: body.orientation || null
      }];
      const latest = await getFile('gallery.json');
      await saveGallery(data, latest.sha, `Add artwork: ${body.title}`);
      return reply(response, 200, { ok: true });
    }
    if (request.method === 'POST' && url.pathname === '/api/add-bilibili') {
      const body = await readBody(request);
      const bvid = String(body.bvid || '').trim();
      if (!/^BV[0-9A-Za-z]{10}$/.test(bvid)) return reply(response, 400, { error: 'BV 号格式不正确，应类似 BV1xx411c7mD' });
      const { file, data } = await getGallery();
      const coverId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const coverPath = `media/video-covers/${coverId}.webp`;
      const mobileCoverPath = `media/video-covers/${coverId}-mobile.webp`;
      if (body.thumbnailContent) await putFile(coverPath, body.thumbnailContent, `Add video cover for ${body.title || bvid}`);
      if (body.mobileThumbnailContent) await putFile(mobileCoverPath, body.mobileThumbnailContent, `Add mobile video cover for ${body.title || bvid}`);
      data.items = [...(data.items || []), {
        id: Math.random().toString(36).slice(2) + Date.now().toString(36),
        title: body.title || bvid,
        year: String(body.year || '').trim(),
        category: body.category || '影视作品',
        description: body.description || '',
        type: 'video',
        kind: body.kind === 'long' ? 'long' : 'short',
        production: body.production,
        provider: 'bilibili',
        bvid,
        page: Math.max(1, Number(body.page) || 1),
        ...(body.thumbnailContent ? { thumbnail: coverPath } : {}),
        ...(body.mobileThumbnailContent ? { mobileThumbnail: mobileCoverPath } : body.thumbnailContent ? { mobileThumbnail: coverPath } : {})
      }];
      const latest = body.thumbnailContent ? await getFile('gallery.json') : file;
      await saveGallery(data, latest.sha, `Add Bilibili artwork: ${body.title || bvid}`);
      return reply(response, 200, { ok: true });
    }
    if (request.method === 'PATCH' && url.pathname === '/api/item') {
      const body = await readBody(request);
      const { file, data } = await getGallery();
      const item = (data.items || []).find(work => work.id === body.id);
      if (!item) return reply(response, 404, { error: '找不到作品' });
      const allowed = ['title', 'year', 'category', 'description', 'production'];
      for (const field of allowed) {
        if (Object.prototype.hasOwnProperty.call(body, field)) item[field] = String(body[field] || '').trim();
      }
      if (item.type === 'video' && (body.kind === 'short' || body.kind === 'long')) item.kind = body.kind;
      const oldCoverPaths = item.type === 'video' ? [item.thumbnail, item.mobileThumbnail].filter(value => value?.startsWith('media/video-covers/')) : [];
      if (item.type === 'video' && body.thumbnailContent) {
        const coverId = `${item.id}-${Date.now()}`;
        const coverPath = `media/video-covers/${coverId}.webp`;
        const mobileCoverPath = `media/video-covers/${coverId}-mobile.webp`;
        await putFile(coverPath, body.thumbnailContent, `Update video cover for ${item.title}`);
        if (body.mobileThumbnailContent) await putFile(mobileCoverPath, body.mobileThumbnailContent, `Update mobile video cover for ${item.title}`);
        item.thumbnail = coverPath;
        item.mobileThumbnail = body.mobileThumbnailContent ? mobileCoverPath : coverPath;
      }
      const latest = body.thumbnailContent ? await getFile('gallery.json') : file;
      await saveGallery(data, latest.sha, `Update artwork: ${item.title}`);
      if (body.thumbnailContent) {
        for (const oldPath of [...new Set(oldCoverPaths)]) {
          if (oldPath !== item.thumbnail && oldPath !== item.mobileThumbnail) {
            try { await deleteFile(oldPath, `Remove replaced video cover for ${item.title}`); } catch {}
          }
        }
      }
      return reply(response, 200, { ok: true });
    }
    if (request.method === 'DELETE' && url.pathname === '/api/item') {
      const id = url.searchParams.get('id');
      const { file, data } = await getGallery();
      const item = (data.items || []).find(work => work.id === id);
      if (!item) return reply(response, 404, { error: '找不到作品' });
      const mediaPaths = [...new Set([...(item.segments || []), item.src, item.thumbnail, item.mobileThumbnail])].filter(value => value?.startsWith('media/'));
      for (const mediaPath of mediaPaths) await deleteFile(mediaPath, `Delete ${item.title}`);
      data.items = data.items.filter(work => work.id !== id);
      const latest = await getFile('gallery.json');
      await saveGallery(data, latest.sha, `Remove artwork: ${item.title}`);
      return reply(response, 200, { ok: true });
    }
    reply(response, 404, { error: '找不到页面' });
  } catch (error) {
    reply(response, 500, { error: error.message });
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`READY http://127.0.0.1:${port}`);
});
