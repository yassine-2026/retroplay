/* ============ RetroPlay — منطق الموقع ============ */
(function () {
    'use strict';

    const grid = document.getElementById('grid');
    const searchInput = document.getElementById('searchInput');
    const chipsWrap = document.getElementById('sysChips');
    const genreSelect = document.getElementById('genreSelect');
    const countEl = document.getElementById('gameCount');
    const overlay = document.getElementById('playerOverlay');
    const frameWrap = document.getElementById('playerFrameWrap');
    const loadingEl = document.getElementById('playerLoading');
    const playerTitle = document.getElementById('playerTitle');
    const playerSys = document.getElementById('playerSys');
    const uploadModal = document.getElementById('uploadModal');
    const fileInput = document.getElementById('fileInput');
    const dropzone = document.getElementById('dropzone');
    const uploadSys = document.getElementById('uploadSys');
    const uploadName = document.getElementById('uploadName');
    const uploadError = document.getElementById('uploadError');

    let activeSys = 'all';
    let activeGenre = 'all';
    let currentFilter = '';
    let currentFrame = null;

    /* ---------- إحصائيات ---------- */
    document.getElementById('statGames').textContent = GAMES.length;
    document.getElementById('statSystems').textContent = Object.keys(SYSTEMS).length;

    /* ---------- الشريط المتحرك ---------- */
    (function ticker() {
        const track = document.getElementById('tickerTrack');
        const names = GAMES.map(g => '<span>▶ <b>' + g.title + '</b> · ' + SYSTEMS[g.system].ar + '</span>').join('');
        track.innerHTML = names + names; // مرتين للحلقة المستمرة
    })();

    /* ---------- أزرار الأنظمة ---------- */
    function buildChips() {
        const counts = {};
        GAMES.forEach(g => counts[g.system] = (counts[g.system] || 0) + 1);
        let html = '<button class="chip active" data-sys="all">الكل <span style="color:var(--cyan)">(' + GAMES.length + ')</span></button>';
        for (const key in SYSTEMS) {
            if (!counts[key]) continue;
            html += '<button class="chip" data-sys="' + key + '">' +
                '<span class="dot" style="background:' + SYSTEMS[key].color + '"></span>' +
                SYSTEMS[key].ar + ' (' + counts[key] + ')</button>';
        }
        chipsWrap.innerHTML = html;
        chipsWrap.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', () => {
                chipsWrap.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                activeSys = chip.dataset.sys;
                render();
            });
        });
    }

    /* ---------- قائمة الأنواع ---------- */
    function buildGenres() {
        const genres = [...new Set(GAMES.map(g => g.genre))].sort();
        genreSelect.innerHTML = '<option value="all">كل الأنواع</option>' +
            genres.map(g => '<option value="' + g + '">' + g + '</option>').join('');
        genreSelect.addEventListener('change', () => { activeGenre = genreSelect.value; render(); });
    }

    /* ---------- البحث ---------- */
    searchInput.addEventListener('input', () => { currentFilter = searchInput.value.trim().toLowerCase(); render(); });

    /* ---------- رسم البطاقات ---------- */
    function render() {
        const list = GAMES.filter(g => {
            if (activeSys !== 'all' && g.system !== activeSys) return false;
            if (activeGenre !== 'all' && g.genre !== activeGenre) return false;
            if (currentFilter) {
                const hay = (g.title + ' ' + g.author + ' ' + g.desc + ' ' + g.genre + ' ' + SYSTEMS[g.system].ar).toLowerCase();
                if (!hay.includes(currentFilter)) return false;
            }
            return true;
        });

        countEl.textContent = list.length;
        if (!list.length) {
            grid.innerHTML = '<div class="empty">لا توجد ألعاب مطابقة — جرّب بحث آخر أو نظام آخر.</div>';
            return;
        }

        grid.innerHTML = list.map(g => {
            const s = SYSTEMS[g.system];
            return '' +
            '<article class="card" role="button" tabindex="0" data-id="' + g.id + '" aria-label="لعب ' + escapeHtml(g.title) + '">' +
                '<div class="cover">' +
                    '<span class="sys" style="background:' + s.color + '">' + s.name + '</span>' +
                    '<img src="' + g.cover + '" alt="' + escapeHtml(g.title) + '" loading="lazy">' +
                    '<div class="play"><span>▶ العب الآن</span></div>' +
                '</div>' +
                '<div class="body">' +
                    '<h3>' + escapeHtml(g.title) + '</h3>' +
                    '<div class="meta">' +
                        '<span class="g">' + g.genre + '</span>' +
                        '<span>' + escapeHtml(g.author) + '</span>' +
                        (g.year ? '<span>· ' + g.year + '</span>' : '') +
                    '</div>' +
                    '<div class="desc">' + escapeHtml(g.desc) + '</div>' +
                '</div>' +
            '</article>';
        }).join('');

        grid.querySelectorAll('.card').forEach(card => {
            const g = GAMES.find(x => x.id === card.dataset.id);
            card.addEventListener('click', () => openPlayer(g));
            card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPlayer(g); } });
        });
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    /* ---------- المشغّل ---------- */
    function openPlayer(g, file) {
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        playerTitle.textContent = g.title;
        playerSys.textContent = SYSTEMS[g.system].ar;
        playerSys.style.background = SYSTEMS[g.system].color;
        loadingEl.style.display = 'flex';
        closeFrame();

        const params = new URLSearchParams();
        if (file) {
            params.set('mode', 'file');
            params.set('core', g.core);
            params.set('name', g.title);
        } else {
            params.set('core', g.core);
            params.set('rom', g.file);
            params.set('name', g.title);
        }
        const frame = document.createElement('iframe');
        frame.id = 'playerFrame';
        frame.setAttribute('allow', 'fullscreen');
        frame.src = 'player.html?' + params.toString();
        frame.addEventListener('load', () => {
            loadingEl.style.display = 'none';
            if (file) {
                frame.contentWindow.postMessage({ type: 'rom-file', name: g.title, file: file }, '*');
            } else {
                frame.focus();
            }
        });
        frameWrap.appendChild(frame);
        currentFrame = frame;
    }

    function closeFrame() {
        if (currentFrame) { currentFrame.remove(); currentFrame = null; }
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }

    function closePlayer() {
        overlay.classList.remove('open');
        document.body.style.overflow = '';
        closeFrame();
    }

    document.getElementById('closePlayer').addEventListener('click', closePlayer);
    document.getElementById('fsPlayer').addEventListener('click', () => {
        const el = currentFrame || document.getElementById('playerOverlay');
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && overlay.classList.contains('open')) closePlayer();
    });
    overlay.addEventListener('click', e => { if (e.target === overlay) closePlayer(); });

    /* ---------- رسائل من المشغّل ---------- */
    window.addEventListener('message', e => {
        if (e.data && e.data.type === 'ejs-start') loadingEl.style.display = 'none';
    });

    /* ---------- رفع لعبتك ---------- */
    const EXT_CORE = {
        nes: 'nes', unf: 'nes', unif: 'nes',
        gb: 'gb', gbc: 'gb', gbs: 'gb',
        gba: 'gba', srl: 'gba',
        snes: 'snes', sfc: 'snes', smc: 'snes', fig: 'snes',
        bin: 'segaMD', md: 'segaMD', gen: 'segaMD', sms: 'segaMD'
    };

    function guessCore(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        return EXT_CORE[ext] || 'nes';
    }

    function openUpload() { uploadModal.classList.add('open'); uploadError.textContent = ''; }
    function closeUpload() { uploadModal.classList.remove('open'); fileInput.value = ''; }

    document.getElementById('openUpload').addEventListener('click', openUpload);
    document.getElementById('closeUpload').addEventListener('click', closeUpload);
    uploadModal.addEventListener('click', e => { if (e.target === uploadModal) closeUpload(); });

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('over'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('over'));
    dropzone.addEventListener('drop', e => {
        e.preventDefault(); dropzone.classList.remove('over');
        if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
    });

    fileInput.addEventListener('change', () => { if (fileInput.files.length) handleFile(fileInput.files[0]); });

    function handleFile(f) {
        const core = guessCore(f.name);
        uploadSys.value = core;
        uploadName.textContent = f.name + ' (' + Math.round(f.size / 1024) + ' ك.ب)';
    }

    document.getElementById('playUpload').addEventListener('click', () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) { uploadError.textContent = 'اختر ملف لعبة أولاً.'; return; }
        if (f.size > 64 * 1024 * 1024) { uploadError.textContent = 'الملف كبير جداً (أكثر من 64 ميغا).'; return; }
        const core = uploadSys.value;
        closeUpload();
        openPlayer({ title: f.name.replace(/\.[^.]+$/, ''), system: sysKeyForCore(core), core: core }, f);
    });

    const CORE_SYS = { nes: 'nes', snes: 'snes', gb: 'gb', gba: 'gba', segaMD: 'md' };
    function sysKeyForCore(core) { return CORE_SYS[core] || 'nes'; }

    /* ---------- تحذير فتح الملف مباشرة ---------- */
    if (location.protocol === 'file:') {
        const warn = document.createElement('div');
        warn.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:999;background:#ff2d78;color:#fff;padding:10px 16px;text-align:center;font-weight:700;font-size:.9rem';
        warn.textContent = '⚠️ الموقع مفتوح كملف مباشر — المحاكي ما يشتغلش. شغّلو بخادم محلي (شوف ملف README أو اضغط «تشغيل»).';
        document.body.appendChild(warn);
    }

    /* ---------- تهيئة الصفحة ---------- */
    buildChips();
    buildGenres();
    render();

    // أول لعبة في المكتبة — زر "جرب الآن" في الهيرو
    document.getElementById('ctaPlay').addEventListener('click', () => {
        const g = GAMES.find(x => x.id === 'cavestory') || GAMES[0];
        openPlayer(g);
    });
})();
