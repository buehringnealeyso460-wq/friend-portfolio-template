Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$repo = Join-Path $PSScriptRoot 'site'
$jsonPath = Join-Path $repo 'gallery.json'
$mediaDir = Join-Path $repo 'media'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'

& git -C $repo config user.name 'AI Gallery Manager'
& git -C $repo config user.email 'buehringnealeyso460-wq@users.noreply.github.com'

function Alert([string]$message, [string]$title='提示') {
    [System.Windows.Forms.MessageBox]::Show($message,$title,'OK','Information') | Out-Null
}
function Fail([string]$message) {
    [System.Windows.Forms.MessageBox]::Show($message,'操作失败','OK','Error') | Out-Null
}
function Read-Data {
    if (!(Test-Path -LiteralPath $jsonPath)) { throw '找不到 gallery.json' }
    return (Get-Content -LiteralPath $jsonPath -Raw -Encoding UTF8 | ConvertFrom-Json)
}
function Save-Data($data) {
    $text = $data | ConvertTo-Json -Depth 10
    [System.IO.File]::WriteAllText($jsonPath, $text, (New-Object System.Text.UTF8Encoding($false)))
}
function Safe-Name([string]$name) {
    $base = [IO.Path]::GetFileNameWithoutExtension($name) -replace '[^a-zA-Z0-9_-]','-'
    $base = $base.Trim('-')
    if (!$base) { $base = 'work' }
    return $base
}
function Run-Git([string[]]$arguments) {
    $output = & git -C $repo @arguments 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) { throw $output.Trim() }
    return $output
}

$form = New-Object Windows.Forms.Form
$form.Text = '我的 AI 作品网站管理器'
$form.Size = New-Object Drawing.Size(980,760)
$form.MinimumSize = New-Object Drawing.Size(900,700)
$form.StartPosition = 'CenterScreen'
$form.Font = New-Object Drawing.Font('Microsoft YaHei UI',10)
$form.BackColor = [Drawing.Color]::FromArgb(18,19,22)
$form.ForeColor = [Drawing.Color]::FromArgb(238,235,228)

$header = New-Object Windows.Forms.Panel
$header.Dock = 'Top'; $header.Height = 82; $header.BackColor = [Drawing.Color]::FromArgb(18,19,22)
$brand = New-Object Windows.Forms.Label
$brand.Text = 'AI  VISUAL  GALLERY'; $brand.Font = New-Object Drawing.Font('Microsoft YaHei UI',18,[Drawing.FontStyle]::Bold)
$brand.ForeColor = [Drawing.Color]::FromArgb(240,174,121); $brand.Location = New-Object Drawing.Point(28,15); $brand.Size = New-Object Drawing.Size(500,35)
$subBrand = New-Object Windows.Forms.Label
$subBrand.Text = '本地作品管理与发布中心'; $subBrand.ForeColor = [Drawing.Color]::FromArgb(145,148,157); $subBrand.Location = New-Object Drawing.Point(31,51); $subBrand.Size = New-Object Drawing.Size(300,24)
$header.Controls.AddRange(@($brand,$subBrand)); $form.Controls.Add($header)

$tabs = New-Object Windows.Forms.TabControl
$tabs.Dock = 'Fill'
$tabs.Appearance = 'FlatButtons'; $tabs.ItemSize = New-Object Drawing.Size(210,38); $tabs.SizeMode = 'Fixed'
$form.Controls.Add($tabs)
$header.BringToFront()

$workTab = New-Object Windows.Forms.TabPage
$workTab.Text = '  上传与管理作品  '
$settingsTab = New-Object Windows.Forms.TabPage
$settingsTab.Text = '  修改网站文字与背景  '
$tabs.TabPages.AddRange(@($workTab,$settingsTab))

function LabelAt($parent,$text,$x,$y,$w=110) {
    $c=New-Object Windows.Forms.Label; $c.Text=$text; $c.Location=New-Object Drawing.Point($x,$y); $c.Size=New-Object Drawing.Size($w,28); $parent.Controls.Add($c); return $c
}
function TextAt($parent,$x,$y,$w=560,$h=30,$multi=$false) {
    $c=New-Object Windows.Forms.TextBox; $c.Location=New-Object Drawing.Point($x,$y); $c.Size=New-Object Drawing.Size($w,$h); $c.Multiline=$multi; if($multi){$c.ScrollBars='Vertical'}; $parent.Controls.Add($c); return $c
}
function ButtonAt($parent,$text,$x,$y,$w=130,$h=38) {
    $c=New-Object Windows.Forms.Button; $c.Text=$text; $c.Location=New-Object Drawing.Point($x,$y); $c.Size=New-Object Drawing.Size($w,$h); $c.FlatStyle='Flat'; $parent.Controls.Add($c); return $c
}

LabelAt $workTab '作品标题' 25 25 | Out-Null
$titleBox=TextAt $workTab 135 22 520
LabelAt $workTab '分类' 25 67 | Out-Null
$categoryBox=TextAt $workTab 135 64 250
$categoryBox.Text='AI 图片'
LabelAt $workTab '作品说明' 25 109 | Out-Null
$descBox=TextAt $workTab 135 106 650 72 $true
LabelAt $workTab '本地文件' 25 194 | Out-Null
$fileBox=TextAt $workTab 135 191 520
$browse=ButtonAt $workTab '选择图片/视频' 670 189 150
LabelAt $workTab '或视频网址' 25 237 | Out-Null
$urlBox=TextAt $workTab 135 234 650
$add=ButtonAt $workTab '＋ 添加到网站' 135 280 180 42
$refresh=ButtonAt $workTab '刷新列表' 325 280 120 42
$delete=ButtonAt $workTab '删除选中作品' 455 280 155 42

$list=New-Object Windows.Forms.ListView
$list.Location=New-Object Drawing.Point(25,340); $list.Size=New-Object Drawing.Size(830,230)
$list.View='Details'; $list.FullRowSelect=$true; $list.GridLines=$true
[void]$list.Columns.Add('标题',330); [void]$list.Columns.Add('分类',180); [void]$list.Columns.Add('类型',100); [void]$list.Columns.Add('位置',200)
$workTab.Controls.Add($list)

$publish=ButtonAt $workTab '一键发布到公开网站' 25 585 260 48
$openSite=ButtonAt $workTab '打开公开网站' 300 585 160 48
$status=New-Object Windows.Forms.Label; $status.Location=New-Object Drawing.Point(480,593); $status.Size=New-Object Drawing.Size(370,35); $status.Text='修改后请点击“一键发布”'; $workTab.Controls.Add($status)

LabelAt $settingsTab '顶部小标题' 30 35 120 | Out-Null
$eyebrow=TextAt $settingsTab 155 32 650
LabelAt $settingsTab '主标题' 30 82 120 | Out-Null
$hero=TextAt $settingsTab 155 79 650 70 $true
LabelAt $settingsTab '网站简介' 30 166 120 | Out-Null
$intro=TextAt $settingsTab 155 163 650 90 $true
LabelAt $settingsTab '作品区标题' 30 270 120 | Out-Null
$galleryTitle=TextAt $settingsTab 155 267 650
LabelAt $settingsTab '背景图片' 30 317 120 | Out-Null
$bgBox=TextAt $settingsTab 155 314 490
$bgBrowse=ButtonAt $settingsTab '选择背景图' 660 312 145
$saveSettings=ButtonAt $settingsTab '保存这些设置' 155 370 180 45
$settingsHint=New-Object Windows.Forms.Label; $settingsHint.Text='保存后，再到第一个页面点击“一键发布到公开网站”。背景图留空即可恢复默认背景。'; $settingsHint.Location=New-Object Drawing.Point(155,430); $settingsHint.Size=New-Object Drawing.Size(650,60); $settingsTab.Controls.Add($settingsHint)

# 统一视觉风格
$ink=[Drawing.Color]::FromArgb(18,19,22); $panel=[Drawing.Color]::FromArgb(29,31,36)
$field=[Drawing.Color]::FromArgb(40,43,49); $paper=[Drawing.Color]::FromArgb(238,235,228)
$muted=[Drawing.Color]::FromArgb(166,168,175); $accent=[Drawing.Color]::FromArgb(224,132,82)
$workTab.BackColor=$ink; $workTab.ForeColor=$paper; $settingsTab.BackColor=$ink; $settingsTab.ForeColor=$paper
foreach($tab in @($workTab,$settingsTab)) {
    foreach($control in $tab.Controls) {
        if($control -is [Windows.Forms.Label]) {$control.ForeColor=$muted}
        elseif($control -is [Windows.Forms.TextBox]) {
            $control.BackColor=$field; $control.ForeColor=$paper; $control.BorderStyle='FixedSingle'
        }
        elseif($control -is [Windows.Forms.Button]) {
            $control.BackColor=$panel; $control.ForeColor=$paper; $control.FlatStyle='Flat'; $control.FlatAppearance.BorderColor=[Drawing.Color]::FromArgb(70,73,80); $control.Cursor='Hand'
        }
    }
}
$add.BackColor=$accent; $add.ForeColor=[Drawing.Color]::White; $add.FlatAppearance.BorderSize=0
$publish.BackColor=$accent; $publish.ForeColor=[Drawing.Color]::White; $publish.FlatAppearance.BorderSize=0
$saveSettings.BackColor=$accent; $saveSettings.ForeColor=[Drawing.Color]::White; $saveSettings.FlatAppearance.BorderSize=0
$delete.ForeColor=[Drawing.Color]::FromArgb(239,143,143)
$list.BackColor=$panel; $list.ForeColor=$paper; $list.BorderStyle='FixedSingle'
$status.ForeColor=$muted; $settingsHint.ForeColor=$muted

function Refresh-List {
    $list.Items.Clear()
    $data=Read-Data
    foreach($item in @($data.items)) {
        $row=New-Object Windows.Forms.ListViewItem([string]$item.title)
        [void]$row.SubItems.Add([string]$item.category); [void]$row.SubItems.Add([string]$item.type); [void]$row.SubItems.Add([string]$item.src)
        $row.Tag=[string]$item.id; [void]$list.Items.Add($row)
    }
    $s=$data.settings
    $eyebrow.Text=[string]$s.eyebrow; $hero.Text=[string]$s.heroTitle; $intro.Text=[string]$s.intro; $galleryTitle.Text=[string]$s.galleryTitle
    $bgBox.Text=[string]$s.backgroundImage
}

$browse.Add_Click({
    $d=New-Object Windows.Forms.OpenFileDialog
    $d.Filter='图片或视频|*.jpg;*.jpeg;*.png;*.webp;*.gif;*.mp4;*.webm;*.mov|所有文件|*.*'
    if($d.ShowDialog() -eq 'OK'){$fileBox.Text=$d.FileName; if(!$titleBox.Text){$titleBox.Text=[IO.Path]::GetFileNameWithoutExtension($d.FileName)}}
})
$bgBrowse.Add_Click({
    $d=New-Object Windows.Forms.OpenFileDialog; $d.Filter='图片|*.jpg;*.jpeg;*.png;*.webp'
    if($d.ShowDialog() -eq 'OK'){$bgBox.Text=$d.FileName}
})
$refresh.Add_Click({try{Refresh-List}catch{Fail $_.Exception.Message}})

$add.Add_Click({
    try {
        if(!$titleBox.Text.Trim()){throw '请填写作品标题。'}
        $src=''; $type='video'
        if($fileBox.Text.Trim()) {
            $source=$fileBox.Text.Trim(); if(!(Test-Path -LiteralPath $source)){throw '选择的文件不存在。'}
            $info=Get-Item -LiteralPath $source
            if($info.Length -ge 95MB){throw '这个文件接近或超过 GitHub 限制（95MB）。请压缩视频，或把视频上传到视频平台后填写“视频网址”。'}
            if(!(Test-Path -LiteralPath $mediaDir)){New-Item -ItemType Directory -Path $mediaDir | Out-Null}
            $ext=[IO.Path]::GetExtension($source).ToLowerInvariant()
            $type=if(@('.mp4','.webm','.mov') -contains $ext){'video'}else{'image'}
            $name=('{0}-{1}{2}' -f (Get-Date -Format 'yyyyMMdd-HHmmss'),(Safe-Name $info.Name),$ext)
            Copy-Item -LiteralPath $source -Destination (Join-Path $mediaDir $name)
            $src='media/'+$name
        } elseif($urlBox.Text.Trim()) {
            $src=$urlBox.Text.Trim(); $type='video'
            if($src -notmatch '^https://'){throw '视频网址必须以 https:// 开头。'}
        } else { throw '请选择本地文件，或者填写视频网址。' }
        $data=Read-Data
        $new=[pscustomobject]@{id=[guid]::NewGuid().ToString('N');title=$titleBox.Text.Trim();category=if($categoryBox.Text.Trim()){$categoryBox.Text.Trim()}else{'未分类'};description=$descBox.Text.Trim();type=$type;src=$src}
        $data.items=@($data.items)+@($new); Save-Data $data; Refresh-List
        $titleBox.Clear(); $descBox.Clear(); $fileBox.Clear(); $urlBox.Clear()
        Alert '作品已加入。确认列表无误后，点击“一键发布到公开网站”。'
    } catch { Fail $_.Exception.Message }
})

$delete.Add_Click({
    try {
        if($list.SelectedItems.Count -eq 0){throw '请先在列表里选中一个作品。'}
        $selected=$list.SelectedItems[0]; $id=[string]$selected.Tag
        $answer=[Windows.Forms.MessageBox]::Show(('确定删除“'+$selected.Text+'”吗？'),'确认删除','YesNo','Question')
        if($answer -ne 'Yes'){return}
        $data=Read-Data; $target=@($data.items)|Where-Object{$_.id -eq $id}|Select-Object -First 1
        $data.items=@($data.items)|Where-Object{$_.id -ne $id}; Save-Data $data
        if($target.src -like 'media/*'){$p=Join-Path $repo ($target.src -replace '/','\'); if(Test-Path -LiteralPath $p){Remove-Item -LiteralPath $p}}
        Refresh-List
    } catch { Fail $_.Exception.Message }
})

$saveSettings.Add_Click({
    try {
        $data=Read-Data
        $data.settings.eyebrow=$eyebrow.Text; $data.settings.heroTitle=$hero.Text; $data.settings.intro=$intro.Text; $data.settings.galleryTitle=$galleryTitle.Text
        $bg=$bgBox.Text.Trim()
        if($bg -and (Test-Path -LiteralPath $bg)) {
            if(!(Test-Path -LiteralPath $mediaDir)){New-Item -ItemType Directory -Path $mediaDir | Out-Null}
            $ext=[IO.Path]::GetExtension($bg).ToLowerInvariant(); $dest='background'+$ext
            Copy-Item -LiteralPath $bg -Destination (Join-Path $mediaDir $dest) -Force; $bg='media/'+$dest
        }
        if(!($data.settings.PSObject.Properties.Name -contains 'backgroundImage')){$data.settings|Add-Member -NotePropertyName backgroundImage -NotePropertyValue $bg}else{$data.settings.backgroundImage=$bg}
        Save-Data $data; $bgBox.Text=$bg
        Alert '设置已保存。请到“上传与管理作品”页面点击一键发布。'
    } catch { Fail $_.Exception.Message }
})

$publish.Add_Click({
    try {
        $publish.Enabled=$false; $status.Text='正在发布，请不要关闭……'; $form.Refresh()
        Run-Git @('pull','--rebase','--autostash','origin','main') | Out-Null
        Run-Git @('add','-A') | Out-Null
        $changes=& git -C $repo status --porcelain
        if(!$changes){Alert '没有发现需要发布的新修改。'; $status.Text='当前内容已经发布'; return}
        Run-Git @('commit','-m',('Update gallery '+(Get-Date -Format 'yyyy-MM-dd HH:mm'))) | Out-Null
        Run-Git @('push','origin','main') | Out-Null
        $status.Text='发布成功！网页通常在 1 分钟内更新。'
        Alert "发布成功！`n`n公开网址：`nhttps://buehringnealeyso460-wq.github.io/ai-visual-gallery/`n`nGitHub 通常需要几十秒更新网页。"
    } catch { Fail ("发布没有完成：`n"+$_.Exception.Message); $status.Text='发布失败，请重试' }
    finally { $publish.Enabled=$true }
})
$openSite.Add_Click({Start-Process 'https://buehringnealeyso460-wq.github.io/ai-visual-gallery/'})

try { Refresh-List } catch { Fail $_.Exception.Message }
[void]$form.ShowDialog()
