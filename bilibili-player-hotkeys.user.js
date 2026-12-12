// ==UserScript==
// @name         B站宽屏居中与倍速快捷键
// @namespace    local.bilibili-player-hotkeys
// @version      1.1.4
// @description  T 切换宽屏并居中，逗号和句号调节视频倍速。
// @author       XieLi1998
// @homepageURL  https://github.com/XieLi1998/userscripts
// @supportURL   https://github.com/XieLi1998/userscripts/issues
// @match        https://www.bilibili.com/*
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(() => {
    'use strict';

    const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const EDITABLE = 'input, textarea, select, [role="textbox"]';
    const TOP_BARS = '#biliMainHeader, .bili-header, .bili-header__bar, .mini-header, .international-header';
    const SCROLL_DURATION = 400;
    const LAYOUT_SETTLE_DELAY = 200;
    const HEADER_GAP = 8;
    let layoutTimer;
    let scrollFrame;
    let speedToast;
    let toastTimer;

    function getTopBarBottom() {
        let bottom = 0;
        for (const bar of document.querySelectorAll(TOP_BARS)) {
            const style = getComputedStyle(bar);
            if (style.position !== 'fixed' && style.position !== 'sticky') continue;
            if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue;

            const rect = bar.getBoundingClientRect();
            const inset = Number.parseFloat(style.top) || 0;
            if (rect.width === 0 || rect.height === 0) continue;
            if (style.position === 'sticky' && style.top !== 'auto') {
                bottom = Math.max(bottom, inset + rect.height);
            } else if (rect.top <= Math.max(0, inset) + 1) {
                bottom = Math.max(bottom, rect.bottom);
            }
        }
        return bottom;
    }

    function getCenteredScrollTop(player) {
        const { top, height } = player.getBoundingClientRect();
        if (!height) return window.scrollY;

        const viewportHeight = document.documentElement.clientHeight;
        const barBottom = getTopBarBottom();
        const safeTop = barBottom > 0 ? barBottom + HEADER_GAP : 0;
        const offset = safeTop + Math.max(0, (viewportHeight - safeTop - height) / 2);
        return Math.max(0, window.scrollY + top - offset);
    }

    function scrollToPosition(target, isModeCurrent) {
        const start = window.scrollY;
        if (Math.abs(target - start) < 1) return;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.scrollTo({ top: target, behavior: 'instant' });
            return;
        }

        let startTime;
        function step(now) {
            if (!isModeCurrent()) return;
            startTime ??= now;
            const progress = Math.min(1, (now - startTime) / SCROLL_DURATION);
            const eased = progress * progress * (3 - 2 * progress);
            window.scrollTo({ top: start + (target - start) * eased, behavior: 'instant' });
            if (progress < 1) scrollFrame = requestAnimationFrame(step);
        }
        scrollFrame = requestAnimationFrame(step);
    }

    function toggleWidescreen(player, button) {
        const wasWide = player.dataset.screen === 'wide' ||
            button.classList.contains('bpx-state-entered');
        const pageUrl = location.href;

        clearTimeout(layoutTimer);
        cancelAnimationFrame(scrollFrame);
        button.click();

        const expectedMode = wasWide ? 'normal' : 'wide';
        const isModeCurrent = () => player.isConnected && location.href === pageUrl &&
            !document.fullscreenElement && player.dataset.screen === expectedMode;
        layoutTimer = setTimeout(() => {
            if (!isModeCurrent()) return;
            const target = wasWide ? 0 : getCenteredScrollTop(player);
            scrollToPosition(target, isModeCurrent);
        }, LAYOUT_SETTLE_DELAY);
    }

    function showSpeed(rate) {
        if (!speedToast) {
            speedToast = document.createElement('div');
            speedToast.setAttribute('role', 'status');
            Object.assign(speedToast.style, {
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: '2147483647',
                pointerEvents: 'none',
                padding: '10px 20px',
                borderRadius: '8px',
                background: 'rgba(0, 0, 0, 0.8)',
                color: '#fff',
                font: '600 24px/1.4 system-ui, sans-serif',
            });
        }

        const host = document.fullscreenElement || document.body;
        if (speedToast.parentNode !== host) host.append(speedToast);
        speedToast.textContent = `${rate}×`;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => speedToast.remove(), 1000);
    }

    function changeSpeed(player, video, faster) {
        const currentRate = video.playbackRate;
        const nextRate = faster
            ? PLAYBACK_RATES.find(rate => rate > currentRate)
            : PLAYBACK_RATES.findLast(rate => rate < currentRate);
        if (nextRate !== undefined) {
            // 优先走播放器的倍速菜单，让按钮文字和选中项同步更新。
            const menuItem = [...player.querySelectorAll('.bpx-player-ctrl-playbackrate-menu-item[data-value]')]
                .find(item => Number(item.dataset.value) === nextRate);
            menuItem?.click();
            if (video.playbackRate !== nextRate) video.playbackRate = nextRate;
        }
        showSpeed(video.playbackRate);
    }

    window.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey ||
            event.metaKey || event.shiftKey) return;
        if (!/^\/(?:video\/|bangumi\/play\/)/.test(location.pathname)) return;
        if (event.composedPath().some(node => node instanceof HTMLElement &&
            (node.isContentEditable || node.matches(EDITABLE)))) return;

        const key = event.key.toLowerCase();
        if (key !== 't' && key !== ',' && key !== '.') return;

        const player = document.querySelector('#bilibili-player .bpx-player-container') ||
            document.querySelector('.bpx-player-container');
        if (!player) return;

        if (key === 't') {
            if (document.fullscreenElement || ['web', 'full', 'mini'].includes(player.dataset.screen)) return;
            const button = player.querySelector('.bpx-player-ctrl-wide');
            if (!button) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!event.repeat) toggleWidescreen(player, button);
        } else {
            const video = player.querySelector('video');
            if (!video) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!event.repeat) changeSpeed(player, video, key === '.');
        }
    }, true);
})();
