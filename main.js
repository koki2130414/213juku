// ==========================================================================
// にいみ塾 サイト共通スクリプト
// ==========================================================================

// 演出の初期状態（帯や行を隠す指定）は、このクラスが付いているときだけ効く。
// JavaScriptが無効・読み込み失敗のときは何も隠れず、本文と導線がそのまま見える。
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {

  // --- 喜びの声ギャラリーのライトボックス --------------------------------
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');
  const galleryImgs = document.querySelectorAll('.voice-gallery-item img');
  if (lightbox && lightboxImg) {
    const openLightbox = (src, alt) => {
      lightboxImg.src = src;
      lightboxImg.alt = alt || '';
      lightbox.classList.add('is-open');
    };
    const closeLightbox = () => {
      lightbox.classList.remove('is-open');
      lightboxImg.src = '';
    };
    galleryImgs.forEach(img => {
      img.addEventListener('click', () => openLightbox(img.src, img.alt));
    });
    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  // --- ナビの背景切り替え(スクロール時) --------------------------------
  const nav = document.getElementById('nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    onScroll();
  }

  // --- ナビ内メニュー(ドロップダウン)の開閉 -------------------------------
  const menuToggle = document.getElementById('nav-menu-toggle');
  const menuDropdown = document.getElementById('nav-menu-dropdown');
  if (menuToggle && menuDropdown) {
    const closeMenu = () => {
      menuDropdown.classList.remove('is-open');
      menuToggle.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    };
    const toggleMenu = () => {
      const isOpen = menuDropdown.classList.toggle('is-open');
      menuToggle.classList.toggle('is-open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    };
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMenu();
    });
    menuDropdown.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });
    document.addEventListener('click', (e) => {
      if (!menuDropdown.contains(e.target) && !menuToggle.contains(e.target)) {
        closeMenu();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  // --- スクロールでふわっと表示 -------------------------------------------
  const revealEls = document.querySelectorAll('.reveal, .t-item');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    revealEls.forEach(el => el.classList.add('show'));
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('show');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('show'));
  }

  // --- タイムライン進捗バー ------------------------------------------------
  const track = document.querySelector('.timeline');
  const fill = document.getElementById('track-fill');
  if (track && fill && !prefersReducedMotion) {
    const updateFill = () => {
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height;
      let progressed = vh * 0.75 - rect.top;
      progressed = Math.max(0, Math.min(progressed, total));
      fill.style.height = (total > 0 ? (progressed / total * 100) : 0) + '%';
    };
    window.addEventListener('scroll', updateFill);
    window.addEventListener('resize', updateFill);
    updateFill();
  }

  // --- 帯マスク見出し・行ごとの登場 --------------------------------------
  // 画面に入った時点で一度だけ再生する。再生待ちで本文が読めなくならないよう、
  // 画面より上にある要素（すでに通過した要素）は即座に表示済みにする。
  const animEls = document.querySelectorAll('.band, .rise');
  if (animEls.length) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      animEls.forEach(el => el.classList.add('in'));
    } else {
      // 帯は clip-path で幅がゼロになるため、帯そのものを監視すると
      // 交差が検出されない。帯は親要素を見張り、親が入ったら中の帯を再生する。
      const watchTargets = new Map(); // 監視する要素 → 再生する要素の配列
      animEls.forEach(el => {
        const watcher = el.classList.contains('band')
          ? (el.closest('.band-lines') || el.parentElement || el)
          : el;
        if (!watchTargets.has(watcher)) watchTargets.set(watcher, []);
        watchTargets.get(watcher).push(el);
      });

      const play = (watcher) => {
        (watchTargets.get(watcher) || []).forEach(el => el.classList.add('in'));
      };

      const animIO = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          // 素早くスクロールして一気に通り過ぎた要素も、隠れたままにしない
          const passed = entry.boundingClientRect.bottom < 0;
          if (entry.isIntersecting || passed) {
            play(entry.target);
            animIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });

      watchTargets.forEach((_els, watcher) => {
        // 初期表示で画面内にあるもの（ファーストビュー）はすぐ再生する
        if (watcher.getBoundingClientRect().top < window.innerHeight) {
          play(watcher);
        } else {
          animIO.observe(watcher);
        }
      });
    }
  }

  // --- 横に流れる帯の停止・再開 -------------------------------------------
  document.querySelectorAll('.marquee').forEach(mq => {
    const btn = mq.querySelector('.mq-pause');
    if (!btn) return;
    // 動きを減らす設定のときは最初から止まっているので、ボタンは出さない
    if (prefersReducedMotion) { btn.hidden = true; return; }
    // 文字の帯と写真の帯で、ボタンの読み上げ文言を変える
    const noun = mq.classList.contains('marquee-photos') ? '写真' : '文字';
    const setState = (paused) => {
      mq.classList.toggle('is-paused', paused);
      btn.setAttribute('aria-pressed', String(paused));
      btn.setAttribute('aria-label', paused ? '流れる' + noun + 'を再開する' : '流れる' + noun + 'を停止する');
      btn.textContent = paused ? '▶' : '❙❙';
    };
    setState(false);
    btn.addEventListener('click', () => setState(!mq.classList.contains('is-paused')));
  });

  // --- トップの動画：動きを減らす設定なら読み込ませない -----------------
  // CSSでも静止画に差し替えているが、非表示のまま通信だけ発生するのを防ぐ。
  const heroVideo = document.querySelector('.hero-video-el');
  if (heroVideo && prefersReducedMotion) {
    heroVideo.pause();
    heroVideo.removeAttribute('autoplay');
    heroVideo.removeAttribute('src');
    heroVideo.querySelectorAll('source').forEach(el => el.remove());
    heroVideo.load();
    heroVideo.remove();
  }

  // お問い合わせはすべて Google フォーム・公式LINE・電話で受け付けており、
  // サイト内に <form> は存在しない。以前ここにあったデモ用の送信ハンドラは、
  // 実際には何も送信しないまま「送信しました」と表示する作りだったため削除した。
  // 将来サイト内にフォームを置く場合は、送信先と完了表示を必ず実装すること。
});