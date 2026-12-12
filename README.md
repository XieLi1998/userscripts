# 油猴脚本合集

适用于 Tampermonkey（油猴）的浏览器脚本。

## 脚本目录

| 脚本 | 功能 | 安装 |
| --- | --- | --- |
| [B 站宽屏与倍速快捷键](./bilibili-player-hotkeys.user.js) | 在 B 站视频页和番剧播放页切换宽屏、居中播放器并调节倍速。 | [安装脚本](https://raw.githubusercontent.com/XieLi1998/userscripts/main/bilibili-player-hotkeys.user.js) |
| [第一版主网 · 电脑宽屏阅读](./diyibanzhu-reader.user.js) | 居中显示小说正文，自动修复固定字数断行，支持左右方向键跨章翻页。 | [安装脚本](https://raw.githubusercontent.com/XieLi1998/userscripts/main/diyibanzhu-reader.user.js) |

## 安装

1. 在浏览器中安装并启用 Tampermonkey。
2. 点击目录中对应的安装链接，在 Tampermonkey 中确认安装。
3. 如果浏览器直接显示脚本源码，在 Tampermonkey 中新建脚本，将源码完整粘贴进去并保存。
4. 刷新脚本对应的网页。

## B 站宽屏与倍速快捷键

| 按键 | 功能 |
| --- | --- |
| `T` | 进入宽屏并平滑滚动至导航栏下方的可用区域中央。再按一次退出宽屏并回到页首。 |
| `,` | 降低一档倍速。 |
| `.` | 提高一档倍速。 |

倍速档位为 0.5×、0.75×、1×、1.25×、1.5×、2×。按下倍速键时，当前倍速会在屏幕中央显示约 1 秒。输入评论或弹幕时，快捷键暂停响应。

## 第一版主网 · 电脑宽屏阅读

在网址包含 `banzhu` 的兼容章节页上，窗口宽度达到 768 像素时，正文默认占可用宽度的 45%，左右居中。可在油猴菜单中调整阅读宽度、段内行距和换行方式。

已加入 `03banzhu.com`、`03banzhu.cc`、`04banzhu.com`、`05banzhu.com`、`06banzhu.com`、`07banzhu.com`、`diyibanzhu.me` 及其子域名。新域名包含 `banzhu` 且使用相同章节模板时，也能自动启用。

目录中的通用版匹配完整网址。[Greasy Fork 版](./greasyfork/diyibanzhu-reader.user.js) 仅匹配域名中包含 `banzhu` 的网站。两个版本共用脚本名称和命名空间，选择一个安装即可。详见[阅读设置与适用范围](./greasyfork/diyibanzhu-reader.md)。

| 按键 | 功能 |
| --- | --- |
| `←` 或小键盘 `4` | 返回上一页。在本章第一页时，跳到上一章的最后一页。 |
| `→` 或小键盘 `6` | 前往下一页。在本章最后一页时，跳到下一章的第一页。 |

如果自动合并断行影响了原文分段，可在油猴菜单中选择「换行方式 · 保留原文换行」。
