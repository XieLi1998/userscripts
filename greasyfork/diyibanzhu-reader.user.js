// ==UserScript==
// @name         第一版主网 · 电脑宽屏阅读
// @namespace    local.05banzhu.reader
// @version      1.6.5
// @description  居中显示第一版主网的小说正文，自动合并固定字数断行，支持自定义阅读宽度、行距和左右方向键跨章翻页。
// @author       XieLi1998
// @homepageURL  https://github.com/XieLi1998/userscripts
// @supportURL   https://github.com/XieLi1998/userscripts/issues
// @match        *://*.03banzhu.com/*
// @match        *://*.03banzhu.cc/*
// @match        *://*.04banzhu.com/*
// @match        *://*.05banzhu.com/*
// @match        *://*.06banzhu.com/*
// @match        *://*.07banzhu.com/*
// @match        *://*.diyibanzhu.me/*
// @include      /^https?:\/\/[^/?#:@]*[bB][aA][nN][zZ][hH][uU][^/?#:@]*(?::\d+)?\/.*$/
// @run-at       document-end
// @noframes
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// ==/UserScript==

(() => {
    'use strict';

    // 新域名也要有兼容的章节结构才启用排版和快捷键。
    if (!/banzhu/i.test(location.hostname) || !document.querySelector('body.chapter #ChapterView')) return;

    const centeredWidths = ['40%', '45%', '50%', '55%', '60%', '65%', '70%'];
    const widths = [...centeredWidths, '80%', '85%', '90%', '96%', '940px', '1020px', '1100px'];
    const widthKey = 'readingWidthV5';
    // 只在升级时收窄一档。之后切换菜单或翻页均沿用用户选择。
    const legacyWidth = GM_getValue('readingWidthV2', GM_getValue('readingWidth', '') === '60%' ? '55%' : '60%');
    const previousWidth = GM_getValue('readingWidthV3', legacyWidth === '55%' ? '50%' : '55%');
    const lastWidth = GM_getValue('readingWidthV4', widths[widths.indexOf(previousWidth) - 1] || '50%');
    const defaultWidth = widths[widths.indexOf(lastWidth) - 1] || '45%';
    const desktop = matchMedia('(min-width: 768px)');
    const wrapMode = () => GM_getValue('wrapMode', GM_getValue('merge', false) ? 'merge' : 'auto');
    let style;

    // 以浏览器可用区域（不含滚动条）为准，补偿站点外层造成的偏移。
    function centerChapter() {
        const reader = document.querySelector('body.chapter #ChapterView #nr1');
        const container = reader?.closest('.container');
        if (!container || !desktop.matches) return;
        const rect = reader.getBoundingClientRect();
        if (!rect.width) return;
        const delta = (document.documentElement.clientWidth - rect.left - rect.right) / 2;
        if (Math.abs(delta) < 0.5) return;
        const shift = parseFloat(container.style.getPropertyValue('--reader-offset')) || 0;
        container.style.setProperty('--reader-offset', (shift + delta) + 'px');
    }

    function render() {
        const width = GM_getValue(widthKey, defaultWidth);
        const centered = centeredWidths.includes(width);
        const compact = GM_getValue('compact', true);
        const css = `
        @media screen and (min-width: 768px) {
            html:has(> body.chapter),
            body.chapter {
                display: block !important;
                width: 100% !important;
                min-width: 0 !important;
                max-width: none !important;
                margin-inline: 0 !important;
                padding-inline: 0 !important;
                box-sizing: border-box !important;
                float: none !important;
            }
            body.chapter {
                --reader-padding: clamp(16px, 2vw, 44px);
                --reader-width: min(96%, ${centered ? `calc(${width} + 2 * var(--reader-padding))` : width});
            }
            body.chapter > .header,
            body.chapter > .footer,
            body.chapter .container {
                width: var(--reader-width) !important;
                max-width: 100% !important;
                margin-inline: auto !important;
                float: none !important;
                box-sizing: border-box !important;
            }
            body.chapter .container {
                display: block !important;
                min-width: 0 !important;
                padding-inline: 0 !important;
                position: relative !important;
                left: var(--reader-offset, 0px) !important;
                right: auto !important;
            }
            body.chapter #ChapterView,
            body.chapter #ChapterView > .bd,
            body.chapter #ChapterView .page-content,
            body.chapter #ChapterView #nr1,
            body.chapter #ChapterView .page-content p {
                width: auto !important;
                max-width: none !important;
                margin-inline: 0 !important;
                float: none !important;
                box-sizing: border-box !important;
            }
            body.chapter #ChapterView {
                padding-inline: var(--reader-padding) !important;
            }
            body.chapter #ChapterView .page-content,
            body.chapter #ChapterView .page-content p,
            body.chapter #ChapterView #nr1 {
                white-space: normal !important;
                overflow-wrap: anywhere !important;
                line-height: ${compact ? 1.55 : 1.75} !important;
            }
            body.chapter #ChapterView #nr1 {
                font-size: clamp(17px, 1.15vw - 1px, 22px);
            }
            body.chapter #ChapterView #nr1 br.reader-extra-break,
            body.chapter #ChapterView #nr1 br.reader-joined-break {
                display: none !important;
            }
            body.chapter #ChapterView #nr1 p {
                margin-block: 0 !important;
                padding-block: 0 !important;
            }
            body.chapter #ChapterView #nr1 p + p {
                margin-block-start: 1lh !important;
            }
        }`;
        if (style) style.textContent = css;
        else style = GM_addStyle(css);
        centerChapter();
    }

    // 隐藏 br 后，源码中的换行仍会折叠成空格。仅修剪接缝，并保留原文供切换时恢复。
    const originalText = new Map();
    function joinLine({ before, after }) {
        for (let part = before; part; part = part.nextSibling) {
            if (part.nodeName === 'BR') part.classList.add('reader-joined-break');
            if (part.nodeType === 3) {
                const clean = part === before ? part.data.trimEnd() : part.data.trimStart();
                if (clean !== part.data) {
                    if (!originalText.has(part)) originalText.set(part, part.data);
                    part.data = clean;
                }
            }
            if (part === after) break;
        }
    }

    // 仅在行长集中时合并。全角段首缩进也占用行宽，源码中的半角空白不计。
    function joinFixedLines(candidates) {
        if (candidates.length < 5) return;
        const lengths = candidates.map(item => item.length).sort((a, b) => a - b);
        const median = lengths[Math.floor(lengths.length / 2)];
        if (median < 20) return;
        const fixed = candidates.filter(item => Math.abs(item.length - median) <= 3);
        if (fixed.length >= candidates.length * 0.8) fixed.forEach(joinLine);
    }

    function markBreaks() {
        for (const [part, text] of originalText) part.data = text;
        originalText.clear();
        const root = document.querySelector('#ChapterView #nr1');
        if (!root) return;
        const mode = desktop.matches ? wrapMode() : 'original';
        const singles = [], doubles = [];
        let paragraphs = 0, indented = 0;
        const parents = new Set(Array.from(root.querySelectorAll('br'), br => br.parentElement));
        for (const parent of parents) {
            const nodes = Array.from(parent.childNodes).filter(node =>
                node.nodeType === 1 || (node.nodeType === 3 && node.textContent.trim()));
            nodes.forEach((node, i) => {
                if (node.nodeName !== 'BR') return;
                // 两个连续的 br 在段间留一行，仅隐藏第三个及后续换行。
                node.classList.toggle('reader-extra-break',
                    nodes[i - 1]?.nodeName === 'BR' && nodes[i - 2]?.nodeName === 'BR');
                node.classList.remove('reader-joined-break');
                const after = nodes[i + 1];
                if (mode === 'original' || after?.nodeType !== 3) return;
                const double = nodes[i - 1]?.nodeName === 'BR';
                const before = nodes[i - (double ? 2 : 1)];
                if (before?.nodeType !== 3) return;
                const startsParagraph = /^[\r\n\t ]*(?:　|\u00a0{2})/.test(after.data);
                const length = before.data.trimEnd().replace(/^[\r\n\t ]+/, '').length;
                if (double) {
                    paragraphs++;
                    if (startsParagraph) indented++;
                    else doubles.push({ before, after, length });
                } else if (mode === 'merge' || !startsParagraph) {
                    singles.push({ before, after, length });
                }
            });
        }
        if (mode === 'merge') singles.forEach(joinLine);
        else if (paragraphs >= 2) joinFixedLines(singles);
        // 部分章节每行都有两个 br。须有多处明确的缩进段首，才尝试连接无缩进的续行。
        if (indented >= 5) joinFixedLines(doubles);
    }

    function showNotice(message) {
        const note = document.createElement('div');
        note.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;background:#184737;color:white;padding:8px 14px;border-radius:8px;font:14px sans-serif;pointer-events:none';
        note.textContent = message;
        document.body.appendChild(note);
        setTimeout(() => note.remove(), 3500);
    }

    function pagination() {
        const pages = document.querySelector('.chapterPages');
        const number = node => Number(node?.textContent.match(/\d+/)?.[0]);
        const links = new Map();
        for (const link of pages?.querySelectorAll('a[href]') ?? []) {
            const page = number(link);
            if (page > 0) links.set(page, link);
        }
        const current = number(pages?.querySelector('.curr, [aria-current="page"]')) || (links.size ? 0 : 1);
        return { current, links, last: Math.max(current, ...links.keys()) };
    }

    function canVisit(link) {
        return link && /^https?:$/.test(link.protocol) && link.origin === location.origin &&
            link.pathname + link.search !== location.pathname + location.search;
    }

    // 标记只随本次跨章后退传递，不会发送给网站，也不会影响手动打开的章节。
    const lastPageHash = '#banzhu-reader-last-page';
    if (location.hash === lastPageHash && document.querySelector('body.chapter #ChapterView')) {
        history.replaceState(history.state, '', location.pathname + location.search);
        const { current, links, last } = pagination();
        if (last > current && canVisit(links.get(last))) {
            location.replace(links.get(last).href);
            return;
        }
    }

    function turnPage(direction) {
        const { current, links, last } = pagination();
        const next = current + direction;
        const crossChapter = next < 1 || next > last;
        const label = direction < 0 ? '上一章' : '下一章';
        const link = crossChapter
            ? Array.from(document.querySelectorAll('.page-control a[href]'))
                .find(a => a.textContent.replace(/\s/g, '').includes(label))
            : links.get(next);
        if (!current || !canVisit(link)) {
            showNotice(direction < 0 ? '没有找到上一页或上一章' : '没有找到下一页或下一章');
            return;
        }
        const url = new URL(link.href);
        if (crossChapter && direction < 0) url.hash = lastPageHash;
        location.assign(url.href);
    }

    function handlePaging(event) {
        const backward = event.key === 'ArrowLeft' || event.code === 'Numpad4';
        const forward = event.key === 'ArrowRight' || event.code === 'Numpad6';
        if (!backward && !forward) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
        const target = event.composedPath()[0];
        if (target?.isContentEditable || target?.closest?.('input, textarea, select, [role="textbox"], [role="slider"]')) return;
        if (!document.querySelector('body.chapter #ChapterView')) return;

        // 同时拦截站点可能绑定的 keyup，长按时只响应首次按下。
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.type !== 'keydown' || event.repeat) return;
        turnPage(backward ? -1 : 1);
    }
    window.addEventListener('keydown', handlePaging, true);
    window.addEventListener('keyup', handlePaging, true);

    function showStatus() {
        const reader = document.querySelector('body.chapter #ChapterView #nr1');
        centerChapter();
        const rect = reader?.getBoundingClientRect();
        showNotice('宽屏阅读 1.6.5 · ' + (!reader ? '未找到正文' :
            !desktop.matches ? '窗口不足 768px' :
            `正文 ${Math.round(rect.width)}px · 左 ${Math.round(rect.left)}px · 右 ${Math.round(document.documentElement.clientWidth - rect.right)}px`));
    }
    GM_registerMenuCommand('检查宽屏阅读状态', showStatus);
    render();
    const reader = document.querySelector('body.chapter #ChapterView #nr1');
    if (reader) {
        desktop.addEventListener('change', markBreaks);
        const observer = new ResizeObserver(centerChapter);
        observer.observe(document.documentElement);
        observer.observe(reader);
        window.addEventListener('resize', centerChapter);
        window.addEventListener('load', centerChapter, { once: true });
    }
    if (document.querySelector('#ChapterView') || location.pathname.startsWith('/view/')) showStatus();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', markBreaks, { once: true });
    } else markBreaks();

    for (const width of widths) {
        GM_registerMenuCommand('居中阅读 ' + width, () => {
            GM_setValue(widthKey, width);
            render();
        });
    }
    GM_registerMenuCommand('切换段内行距（1.55 / 1.75）', () => {
        GM_setValue('compact', !GM_getValue('compact', true));
        markBreaks();
        render();
    });
    for (const [mode, label] of [['auto', '自动识别固定断行'], ['original', '保留原文换行'], ['merge', '合并单行（保留分段）']]) {
        GM_registerMenuCommand('换行方式 · ' + label, () => {
            GM_setValue('wrapMode', mode);
            markBreaks();
            render();
            showNotice(label);
        });
    }
})();
