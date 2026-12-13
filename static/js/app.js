/* wallpaper-bing · app.js (v2.0.0)
   数据源：img/wallpaper_urls.json
   {"YYYYMMDD": {"desc": "标题 - 版权", "url": "https://cn.bing.com/..."}}
   兼容历史数据里的纯字符串值。 */
(function () {
    'use strict';

    var DATA_URL = 'img/wallpaper_urls.json';
    var PAGE_SIZE = 30;

    var state = {
        items: [],
        byDate: new Map(),
        page: 0,
        viewerIndex: 0
    };

    var $ = function (sel) { return document.querySelector(sel); };

    /* ---------------- 主题：跟随系统 / 浅色 / 深色 ---------------- */
    var THEME_ORDER = ['auto', 'light', 'dark'];
    var THEME_NAMES = { auto: '跟随系统', light: '浅色', dark: '深色' };
    var THEME_ICONS = {
        auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"></path></svg>',
        light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>',
        dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>'
    };

    var themeBtn = $('#themeBtn');
    var themeMode = 'auto';
    try { themeMode = localStorage.getItem('theme') || 'auto'; } catch (e) {}
    if (!THEME_NAMES[themeMode]) themeMode = 'auto';

    function paintTheme() {
        var dark = themeMode === 'dark' ||
            (themeMode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
        if (themeBtn) {
            themeBtn.innerHTML = THEME_ICONS[themeMode];
            themeBtn.title = THEME_NAMES[themeMode];
            themeBtn.setAttribute('aria-label', THEME_NAMES[themeMode]);
        }
    }

    paintTheme();

    if (themeBtn) {
        themeBtn.addEventListener('click', function () {
            themeMode = THEME_ORDER[(THEME_ORDER.indexOf(themeMode) + 1) % THEME_ORDER.length];
            try { localStorage.setItem('theme', themeMode); } catch (e) {}
            paintTheme();
        });
    }

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if (themeMode === 'auto') paintTheme();
    });

    /* ---------------- 工具 ---------------- */
    function beijingToday() {
        // en-CA 的日期格式就是 YYYY-MM-DD
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Shanghai',
            year: 'numeric', month: '2-digit', day: '2-digit'
        }).format(new Date()).replace(/-/g, '');
    }

    function dateText(key) {
        return key.slice(0, 4) + '-' + key.slice(4, 6) + '-' + key.slice(6, 8);
    }

    function uhd(url) { return url.replace('1920x1080', 'UHD'); }
    function thumb(url) { return url.replace('1920x1080', '800x480'); }

    function toast(text, bad) {
        var stack = $('#toastStack');
        if (!stack) return;
        var el = document.createElement('div');
        el.className = 'c-toast' + (bad ? ' is-bad' : '');
        el.textContent = text;
        stack.appendChild(el);
        setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .2s ease'; }, 2200);
        setTimeout(function () { el.remove(); }, 2500);
    }

    /* ---------------- 数据 ---------------- */
    function normalizeEntry(key, value) {
        var url = typeof value === 'string' ? value : (value && value.url) || '';
        var desc = (value && typeof value === 'object' && value.desc) || '';
        if (!url) return null;
        return {
            date: key,
            url: url,
            url4k: uhd(url),
            thumb: thumb(url),
            desc: desc
        };
    }

    function loadData() {
        return fetch(DATA_URL, { cache: 'no-cache' })
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            })
            .then(function (raw) {
                var list = [];
                Object.keys(raw).sort().reverse().forEach(function (key) {
                    var item = normalizeEntry(key, raw[key]);
                    if (item) list.push(item);
                });
                state.items = list;
                state.byDate = new Map(list.map(function (it) { return [it.date, it]; }));
            });
    }

    /* ---------------- 今日 ---------------- */
    function renderToday() {
        var img = $('#todayImg');
        var dateEl = $('#todayDate');
        var descEl = $('#todayDesc');
        var link1080 = $('#today1080');
        var link4k = $('#today4k');

        if (!state.items.length) {
            descEl.textContent = '暂无壁纸数据';
            return;
        }

        var todayKey = beijingToday();
        var item = state.byDate.get(todayKey) || state.items[0];

        img.src = item.url;
        img.alt = item.desc || '今日必应壁纸';
        dateEl.textContent = dateText(item.date);
        descEl.textContent = item.desc || '必应每日壁纸';
        link1080.href = item.url;
        link4k.href = item.url4k;
    }

    /* ---------------- 历史 ---------------- */
    function renderStats() {
        if (!state.items.length) return;
        var newest = state.items[0];
        var oldest = state.items[state.items.length - 1];
        var count = state.items.length.toLocaleString('en-US');
        var range = dateText(oldest.date) + ' ~ ' + dateText(newest.date);

        ['#statCount', '#heroCount'].forEach(function (sel) {
            var el = $(sel);
            if (el) el.textContent = count;
        });
        ['#statRange', '#heroRange'].forEach(function (sel) {
            var el = $(sel);
            if (el) el.textContent = range;
        });
    }

    function buildCard(item, index) {
        var card = document.createElement('article');
        card.className = 'wall c-card';

        var shot = document.createElement('div');
        shot.className = 'wall__shot';
        var img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = item.desc || dateText(item.date) + ' 必应壁纸';
        img.src = item.thumb || item.url;
        shot.appendChild(img);
        shot.addEventListener('click', function () { openViewer(index); });

        var meta = document.createElement('div');
        meta.className = 'wall__meta';

        var date = document.createElement('div');
        date.className = 'wall__date c-num';
        date.textContent = dateText(item.date);

        var acts = document.createElement('div');
        acts.className = 'wall__acts';

        var a1 = document.createElement('a');
        a1.className = 'c-btn c-btn--sm';
        a1.href = item.url;
        a1.target = '_blank';
        a1.rel = 'noreferrer';
        a1.textContent = '1080P';

        var a2 = document.createElement('a');
        a2.className = 'c-btn c-btn--sm';
        a2.href = item.url4k;
        a2.target = '_blank';
        a2.rel = 'noreferrer';
        a2.textContent = '4K';

        acts.append(a1, a2);
        meta.append(date, acts);

        var desc = document.createElement('p');
        desc.className = 'wall__desc';
        desc.textContent = item.desc || '必应每日壁纸';

        card.append(shot, meta, desc);
        return card;
    }

    function renderPage() {
        var gallery = $('#gallery');
        var start = state.page * PAGE_SIZE;
        var slice = state.items.slice(start, start + PAGE_SIZE);
        var frag = document.createDocumentFragment();

        slice.forEach(function (item, i) {
            frag.appendChild(buildCard(item, start + i));
        });

        gallery.appendChild(frag);
        state.page += 1;

        var btn = $('#loadMore');
        if (btn) {
            var done = state.page * PAGE_SIZE >= state.items.length;
            btn.disabled = done;
            btn.textContent = done ? '已全部加载' : '加载更多';
            if (done) btn.classList.add('c-btn--ghost');
        }
    }

    function renderEmpty(target, text) {
        var box = document.createElement('div');
        box.className = 'c-empty';
        var icon = document.createElement('div');
        icon.className = 'c-empty__icon';
        icon.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M3 16l5-5 4 4 3-3 6 6"></path><circle cx="9" cy="9" r="1"></circle></svg>';
        var p = document.createElement('p');
        p.textContent = text;
        box.append(icon, p);
        target.appendChild(box);
    }

    /* ---------------- 查看器 ---------------- */
    function openViewer(index) {
        if (index < 0 || index >= state.items.length) return;
        state.viewerIndex = index;
        var item = state.items[index];

        $('#viewerImg').src = item.url;
        $('#viewerDate').textContent = dateText(item.date);
        $('#viewerDesc').textContent = item.desc || '必应每日壁纸';
        $('#viewer1080').href = item.url;
        $('#viewer4k').href = item.url4k;
        $('#viewer').hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeViewer() {
        $('#viewer').hidden = true;
        document.body.style.overflow = '';
    }

    function step(delta) {
        var next = state.viewerIndex + delta;
        if (next >= 0 && next < state.items.length) openViewer(next);
    }

    /* ---------------- 视图切换 ---------------- */
    var views = { today: $('#view-today'), history: $('#view-history'), about: $('#view-about') };

    function showView(name) {
        Object.keys(views).forEach(function (key) {
            if (views[key]) views[key].hidden = key !== name;
        });
        document.querySelectorAll('.c-tab').forEach(function (tab) {
            tab.classList.toggle('is-active', tab.dataset.view === name);
        });
        window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    }

    /* ---------------- 事件绑定 ---------------- */
    document.querySelectorAll('.c-tab').forEach(function (tab) {
        tab.addEventListener('click', function () { showView(tab.dataset.view); });
    });

    $('#loadMore').addEventListener('click', renderPage);
    $('#viewerClose').addEventListener('click', closeViewer);
    $('#viewerPrev').addEventListener('click', function () { step(-1); });
    $('#viewerNext').addEventListener('click', function () { step(1); });
    $('#viewer').addEventListener('click', function (e) {
        if (e.target === $('#viewer')) closeViewer();
    });

    document.addEventListener('keydown', function (e) {
        if ($('#viewer').hidden) return;
        if (e.key === 'Escape') closeViewer();
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    });

    /* ---------------- 启动 ---------------- */
    loadData()
        .then(function () {
            renderToday();
            renderStats();
            if (state.items.length) {
                renderPage();
            } else {
                renderEmpty($('#gallery'), '暂无壁纸数据');
            }
        })
        .catch(function (err) {
            console.error('壁纸数据加载失败:', err);
            $('#todayDesc').textContent = '壁纸数据加载失败，请稍后重试';
            renderEmpty($('#gallery'), '壁纸数据加载失败');
            toast('壁纸数据加载失败', true);
        });
})();
