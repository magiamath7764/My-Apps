(function () {
    const script = document.currentScript;
    const styleType = (script && script.dataset.style) || 'bar';     // 'bar' | 'floating'
    const theme = (script && script.dataset.theme) || 'dark';        // 'dark' | 'light'
    const homeHref = (script && script.dataset.href) || '../index.html';
    const customBg = script && script.dataset.bg;
    const customBorder = script && script.dataset.border;
    const customColor = script && script.dataset.color;

    function injectBackUI() {
        if (styleType === 'floating') {
            // Stillness向け：Canvas操作や上下UIと干渉しない半透明ボタン
            const link = document.createElement('a');
            link.href = homeHref;
            link.textContent = '← 一覧';
            link.setAttribute('aria-label', 'アプリ一覧へ戻る');
            Object.assign(link.style, {
                position: 'fixed',
                top: '70px',
                left: '16px',
                zIndex: '30',
                padding: '6px 12px',
                borderRadius: '9999px',
                fontSize: '12px',
                fontWeight: '600',
                color: '#cbd5e1',
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                backdropFilter: 'blur(10px)',
                webkitBackdropFilter: 'blur(10px)',
                textDecoration: 'none',
                transition: 'opacity 0.5s ease',
                opacity: '0.85'
            });
            let dimTimer = setTimeout(() => { link.style.opacity = '0.32'; }, 3500);
            const wake = () => {
                link.style.opacity = '0.95';
                clearTimeout(dimTimer);
                dimTimer = setTimeout(() => { link.style.opacity = '0.32'; }, 3500);
            };
            link.addEventListener('mouseenter', wake);
            link.addEventListener('touchstart', wake, { passive: true });
            document.body.appendChild(link);
            return;
        }

        // 肌ログ・WORKOUT TIMER・ブロック＆マージ向け：画面最上部のスリムバー
        const isLight = theme === 'light';
        const bar = document.createElement('div');
        Object.assign(bar.style, {
            width: '100%',
            backgroundColor: customBg || (isLight ? '#F2F7F7' : '#090d16'),
            borderBottom: `1px solid ${customBorder || (isLight ? '#E0ECEC' : '#1e293b')}`,
            padding: '8px 16px',
            boxSizing: 'border-box'
        });

        const inner = document.createElement('div');
        Object.assign(inner.style, {
            maxWidth: '75rem',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
        });

        const link = document.createElement('a');
        link.href = homeHref;
        link.textContent = '← アプリ一覧へ戻る';
        Object.assign(link.style, {
            fontSize: '12px',
            fontWeight: '700',
            color: customColor || (isLight ? '#3B6567' : '#94a3b8'),
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
        });

        inner.appendChild(link);
        bar.appendChild(inner);
        document.body.prepend(bar);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectBackUI);
    } else {
        injectBackUI();
    }
})();
