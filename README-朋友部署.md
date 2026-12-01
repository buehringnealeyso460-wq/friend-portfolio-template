# 个人作品集网站模板

这是一个不包含原作者作品数据的空白模板，包含：

- `site/`：公共 GitHub Pages 展示页模板
- `local-admin.html`：本地管理页面
- `local-admin-server.js`：本地管理 API
- `admin-watchdog.js`：后台守护程序
- `启动本机网页管理台.vbs`：启动管理台
- `site/gallery.json`：空作品数据文件

## 使用前配置

1. 在 GitHub 新建一个空仓库，例如 `my-portfolio`。
2. 将 `site/` 内文件上传到仓库根目录（或将 `site` 内容作为仓库根目录）。
3. 在 `local-admin-server.js` 中设置 GitHub 用户名和仓库名，或设置环境变量：

```powershell
$env:PORTFOLIO_GITHUB_OWNER = "你的GitHub用户名"
$env:PORTFOLIO_GITHUB_REPO = "你的仓库名"
```

4. 在电脑上安装 GitHub CLI，并执行 `gh auth login`。
5. 双击 `启动本机网页管理台.vbs`，打开 `http://127.0.0.1:43127/`。
6. 在管理页上传作品，保存后再发布 GitHub Pages。

模板不会带入原网站的作品、B站 BV 号、图片、视频或令牌。

## GitHub Pages

在仓库 Settings → Pages 中选择 `main` 分支和根目录，保存后即可获得公开网址。

## 容量说明

GitHub 仓库和 GitHub Pages 并不是严格承诺的“每个网站固定 1GB”。实际还受仓库大小、单文件限制、流量和 Pages 使用规则影响。模板本身不含媒体文件，朋友上传图片后才会占用仓库空间；B站视频只保存 BV 号和封面，不上传视频原文件。
