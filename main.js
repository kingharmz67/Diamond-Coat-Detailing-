/*
  Diamond Coat Detailing — one script for the whole site.

  NO CONTACT FORM, NO BACKEND. Contact is tap-to-text (sms:+61480253451), tap-to-call
  (tel:+61480253451), mailto:diamondcoatdetails@gmail.com and the Facebook page link.
  Nothing on this site sends data anywhere.

  Motion is plain CSS transitions + the Web Animations API, no library (the hero car is car3d.js). Under
  prefers-reduced-motion: reduce nothing moves: content is present, states change instantly.
*/
(function () {
  'use strict';

  var PHONE_DISPLAY = '0480 253 451';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(.22, 1, .36, 1)';
  var still = function () { return reduceMotion.matches || !document.body.animate; };

  /* ---------- Header: deepen the glass once the page scrolls ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onHeaderScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onHeaderScroll();
    window.addEventListener('scroll', onHeaderScroll, { passive: true });
  }

  /* ---------- Nav pill: glides to the hovered or focused link, back to the current page on leave ---------- */
  var navList = document.querySelector('.site-nav ul');
  var pill = navList && navList.querySelector('.nav-pill');
  var wide = window.matchMedia('(min-width: 820px)');
  if (navList && pill) {
    var home = pill.parentElement;
    var glideTo = function (link) {
      if (!wide.matches) return;
      if (!link || link === home) { resetPill(); return; }
      pill.style.transform = 'translateX(' + (link.offsetLeft - home.offsetLeft) + 'px)';
      pill.style.width = link.offsetWidth + 'px';
      navList.classList.add('is-gliding');
    };
    var resetPill = function () {
      pill.style.transform = '';
      pill.style.width = '';
      navList.classList.remove('is-gliding');
    };
    navList.addEventListener('mouseover', function (e) { glideTo(e.target.closest('a')); });
    navList.addEventListener('mouseleave', resetPill);
    navList.addEventListener('focusin', function (e) { glideTo(e.target.closest('a')); });
    navList.addEventListener('focusout', function (e) { if (!navList.contains(e.relatedTarget)) resetPill(); });
    wide.addEventListener('change', resetPill);
  }

  /* ---------- Mobile nav: glass sheet; Escape, outside click and link click close it ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var label = toggle.querySelector('.nav-toggle__text');
    var setNav = function (open, returnFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (label) label.textContent = open ? 'Close' : 'Menu';
      nav.classList.toggle('is-open', open);
      if (open) {
        var first = nav.querySelector('a');
        if (first) setTimeout(function () { first.focus(); }, still() ? 0 : 60);
      } else if (returnFocus) {
        toggle.focus();
      }
    };
    toggle.addEventListener('click', function () { setNav(toggle.getAttribute('aria-expanded') !== 'true', false); });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setNav(false, false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setNav(false, true);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a') && !wide.matches) setNav(false, false); });
    wide.addEventListener('change', function () { setNav(false, false); });
  }

  /* ---------- Smooth scroll for on-page anchors (instant under reduced motion) ---------- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute('href').slice(1);
    var target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- Scroll reveals: sections fade and rise, list items follow in a stagger ---------- */
  var revealables = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  document.querySelectorAll('[data-stagger]').forEach(function (list) {
    Array.prototype.forEach.call(list.children, function (child, i) { child.style.setProperty('--d', String(i)); });
  });
  if (!still() && 'IntersectionObserver' in window && revealables.length) {
    // headings rise word by word: each word sits in a mask; the text itself is unchanged for screen readers
    document.querySelectorAll('main [data-reveal] h2').forEach(function (h) {
      var n = 0;
      Array.prototype.slice.call(h.childNodes).forEach(function (node) {
        if (node.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span'); w.className = 'w';
          var i = document.createElement('span'); i.className = 'w__i'; i.textContent = part;
          i.style.setProperty('--wi', String(n++));
          w.appendChild(i); frag.appendChild(w);
        });
        h.replaceChild(frag, node);
      });
    });
    document.documentElement.classList.add('motion-ok');
    var revealEl = function (el) { el.classList.add('is-visible'); io.unobserve(el); };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) revealEl(entry.target); });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    revealables.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9 && r.bottom > 0) requestAnimationFrame(function () { el.classList.add('is-visible'); });
      else io.observe(el);
    });
    // a jump past a section (End key, anchor link) never fires the observer: show anything above the fold line too
    var ticking = false;
    var sweep = function () {
      ticking = false;
      var left = 0;
      revealables.forEach(function (el) {
        if (el.classList.contains('is-visible')) return;
        if (el.getBoundingClientRect().top < window.innerHeight) revealEl(el); else left++;
      });
      if (!left) window.removeEventListener('scroll', onRevealScroll);
    };
    var onRevealScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(sweep); } };
    window.addEventListener('scroll', onRevealScroll, { passive: true });
  }

  /* ---------- Click-to-text: sms: on touch, copy-the-number on desktop ---------- */
  var isDesktop = !window.matchMedia('(pointer: coarse)').matches && window.innerWidth >= 820;

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy refused'));
    });
  }

  if (isDesktop) {
    document.querySelectorAll('[data-sms]').forEach(function (btn) {
      var lab = btn.querySelector('.btn__label');
      var num = btn.querySelector('.btn__num');
      var note = document.getElementById(btn.dataset.note || 'sr-status');
      var desktopLabel = 'Text Jack: ' + PHONE_DISPLAY;
      if (lab) lab.textContent = desktopLabel;
      if (num) num.hidden = true;
      btn.setAttribute('title', 'Copy ' + PHONE_DISPLAY + ' to text from your phone');
      var timer;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        btn.style.minWidth = btn.offsetWidth + 'px'; // lock the width so nothing jumps
        copyText(PHONE_DISPLAY.replace(/\s/g, '')).then(function () {
          if (lab) lab.textContent = 'Copied ' + PHONE_DISPLAY;
          if (note) note.textContent = 'Number copied. Text it from your phone.';
        }, function () {
          if (note) note.textContent = 'Couldn’t copy. The number is ' + PHONE_DISPLAY + '.';
        });
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (lab) lab.textContent = desktopLabel;
          if (note) note.textContent = '';
          btn.style.minWidth = '';
        }, 2200);
      });
    });
  }

  /* ---------- Pill switch: booking modes (tabs with arrow keys) ---------- */
  document.querySelectorAll('[data-switch]').forEach(function (wrap) {
    var track = wrap.querySelector('[role="tablist"]');
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var select = function (i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].classList.toggle('is-active', on);
        panels[j].setAttribute('aria-hidden', String(!on));
      });
      track.style.setProperty('--i', String(i));
      if (focus) tabs[i].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, k = e.key, next = null;
        if (k === 'ArrowRight') next = (i + 1) % n;
        else if (k === 'ArrowLeft') next = (i - 1 + n) % n;
        else if (k === 'Home') next = 0;
        else if (k === 'End') next = n - 1;
        if (next !== null) { e.preventDefault(); select(next, true); }
      });
    });
    select(0, false);
    wrap.classList.add('is-ready');
  });

  /* ---------- Gallery filter: pill switch + the grid reflows smoothly (FLIP) ---------- */
  var gallery = document.querySelector('.gallery');
  var filterGroup = document.querySelector('[data-filter-group]');
  var filterStatus = document.getElementById('filter-status');
  if (gallery && filterGroup) {
    var fButtons = Array.prototype.slice.call(filterGroup.querySelectorAll('[data-filter]'));
    var items = Array.prototype.slice.call(gallery.children);
    var running = [];

    var apply = function (cat, idx) {
      fButtons.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === idx)); });
      filterGroup.style.setProperty('--i', String(idx));
      var keep = function (li) { return cat === 'all' || li.dataset.cat === cat; };
      running.forEach(function (a) { a.cancel(); });
      running = [];

      var layout = function () {
        var first = new Map();
        items.forEach(function (li) { if (!li.hidden) first.set(li, li.getBoundingClientRect()); });
        items.forEach(function (li) { li.hidden = !keep(li); });
        if (still()) return;
        items.forEach(function (li) {
          if (li.hidden) return;
          var a = first.get(li), b = li.getBoundingClientRect();
          var anim = a
            ? li.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)' }, { transform: 'none' }], { duration: 600, easing: EASE })
            : li.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 80, easing: EASE, fill: 'backwards' });
          running.push(anim);
        });
      };

      var leaving = items.filter(function (li) { return !li.hidden && !keep(li); });
      if (still() || !leaving.length) { layout(); }
      else {
        var outs = leaving.map(function (li) {
          return li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 200, easing: EASE, fill: 'forwards' });
        });
        running = running.concat(outs);
        Promise.all(outs.map(function (a) { return a.finished; })).then(function () {
          outs.forEach(function (a) { a.cancel(); });
          layout();
        }, function () { /* cancelled by a newer click */ });
      }
      var count = items.filter(keep).length;
      if (filterStatus) filterStatus.textContent = 'Showing ' + count + (count === 1 ? ' photo' : ' photos') + '.';
    };

    fButtons.forEach(function (b, i) {
      b.addEventListener('click', function () { if (b.getAttribute('aria-pressed') !== 'true') apply(b.dataset.filter, i); });
    });
  }

  /* ---------- Lightbox (work.html): fades in, glides between photos, traps focus ---------- */
  var lightbox = document.getElementById('lightbox');
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));

  if (lightbox && thumbs.length) {
    var lbImg = lightbox.querySelector('.lightbox__img');
    var lbCap = lightbox.querySelector('.lightbox__caption');
    var lbCount = lightbox.querySelector('.lightbox__count');
    var lbClose = lightbox.querySelector('.lb-close');
    var lbPrev = lightbox.querySelector('.lb-prev');
    var lbNext = lightbox.querySelector('.lb-next');
    var list = thumbs;
    var current = 0;
    var opener = null;
    var outside = Array.prototype.slice.call(document.querySelectorAll('body > *:not(#lightbox)'));

    var visibleThumbs = function () { return thumbs.filter(function (t) { return !t.closest('li').hidden; }); };

    var paint = function () {
      var t = list[current];
      var img = t.querySelector('img');
      lbImg.src = t.dataset.full || img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbImg.width = Number(t.dataset.w) || img.naturalWidth;
      lbImg.height = Number(t.dataset.h) || img.naturalHeight;
      lbCap.textContent = img.alt;
      lbCount.textContent = 'Photo ' + (current + 1) + ' of ' + list.length;
    };

    var show = function (i, dir) {
      current = (i + list.length) % list.length;
      if (still() || !dir) { paint(); return; }
      lbImg.classList.add('is-swapping');
      setTimeout(function () {
        paint();
        var reveal = function () {
          lbImg.classList.remove('is-swapping');
          lbImg.animate([{ transform: 'translateX(' + (dir * 24) + 'px)' }, { transform: 'none' }], { duration: 450, easing: EASE });
        };
        if (lbImg.complete) reveal(); else lbImg.addEventListener('load', reveal, { once: true });
      }, 180);
    };

    var open = function (trigger) {
      opener = trigger;
      list = visibleThumbs();
      show(list.indexOf(trigger), 0);
      lightbox.hidden = false;
      document.body.classList.add('lightbox-open');
      outside.forEach(function (el) { el.setAttribute('inert', ''); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { lightbox.classList.add('is-open'); }); });
      lbClose.focus();
    };

    var close = function () {
      lightbox.classList.remove('is-open');
      document.body.classList.remove('lightbox-open');
      outside.forEach(function (el) { el.removeAttribute('inert'); });
      var done = function () { lightbox.hidden = true; };
      if (still()) done(); else setTimeout(done, 350);
      if (opener) opener.focus();
    };

    thumbs.forEach(function (t) { t.addEventListener('click', function () { open(t); }); });
    lbClose.addEventListener('click', close);
    lbPrev.addEventListener('click', function () { show(current - 1, -1); });
    lbNext.addEventListener('click', function () { show(current + 1, 1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox__stage')) close();
    });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1, 1); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1, -1); return; }
      if (e.key === 'Tab') { // focus trap
        var f = [lbClose, lbPrev, lbNext];
        var idx = f.indexOf(document.activeElement);
        e.preventDefault();
        f[e.shiftKey ? (idx <= 0 ? f.length - 1 : idx - 1) : (idx === f.length - 1 ? 0 : idx + 1)].focus();
      }
    });
  }

  /* ---------- Scroll progress line along the top ---------- */
  var bar = document.querySelector('.progress__bar');
  if (bar) {
    var pTick = false;
    var setProgress = function () {
      pTick = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', max > 0 ? String(Math.min(1, window.scrollY / max)) : '0');
    };
    setProgress();
    window.addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(setProgress); } }, { passive: true });
    window.addEventListener('resize', setProgress);
  }

  /* ---------- Two ways: the steps light up once the card is on screen ---------- */
  var waysBox = document.querySelector('.ways');
  if (waysBox && 'IntersectionObserver' in window) {
    var wio = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { waysBox.classList.add('is-in'); wio.disconnect(); }
    }, { threshold: 0.35 });
    wio.observe(waysBox);
  } else if (waysBox) { waysBox.classList.add('is-in'); }

  /* ---------- Kinetic band: rows drift in opposite directions, faster while you scroll ---------- */
  document.querySelectorAll('.kinetic').forEach(function (band) {
    var rows = Array.prototype.slice.call(band.querySelectorAll('[data-kin]'));
    var widths = [];
    rows.forEach(function (row) {
      var set = row.querySelector('.kinetic__set');
      for (var k = 0; k < 2; k++) row.appendChild(set.cloneNode(true)); // three copies, so the loop never shows a gap
    });
    var measure = function () { widths = rows.map(function (row) { return row.querySelector('.kinetic__set').getBoundingClientRect().width; }); };
    var place = function (offset) {
      rows.forEach(function (row, i) {
        var w = widths[i] || 1, dir = Number(row.dataset.kin) || 1;
        var x = ((dir * offset + i * w * 0.37) % w + w) % w; // 0..w
        row.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
      });
    };
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); place(0); });
    window.addEventListener('resize', measure);
    if (still()) { place(0); return; }
    var drift = 0, lastY = window.scrollY, boost = 0, prevT = 0, visible = false, raf = 0;
    var frame = function (t) {
      raf = 0;
      var dt = prevT ? Math.min(0.05, (t - prevT) / 1000) : 0; prevT = t;
      var dy = window.scrollY - lastY; lastY = window.scrollY;
      boost += (Math.min(40, Math.abs(dy)) * 6 - boost) * 0.12; // scroll speed adds a push that eases off
      drift += (38 + boost) * dt;
      var r = band.getBoundingClientRect();
      place(drift + (window.innerHeight - r.top) * 0.55);
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    var start = function () { if (!raf) { prevT = 0; lastY = window.scrollY; raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }, { rootMargin: '100px 0px' }).observe(band);
    document.addEventListener('visibilitychange', function () { if (visible && !document.hidden) start(); });
    place(0);
  });

  /* ---------- Photo rail: drifts on its own, drag with a mouse, swipe or tab through it ---------- */
  document.querySelectorAll('[data-rail]').forEach(function (rail) {
    var group = rail.querySelector('.rail__set');
    var pausedUntil = 0;
    var hold = function () { pausedUntil = performance.now() + 2200; };
    // mouse drag to scroll (touch and trackpads scroll it natively)
    var down = false, moved = false, sx = 0, sl = 0;
    rail.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 5) { moved = true; rail.classList.add('is-dragging'); }
      if (moved) { rail.scrollLeft = sl - dx; hold(); }
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      if (moved) setTimeout(function () { rail.classList.remove('is-dragging'); }, 0);
    });
    rail.querySelectorAll('img').forEach(function (img) { img.draggable = false; });
    if (still()) return;

    // a second copy after the first, so the rail can loop; it is hidden from screen readers and the Tab key
    var clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('inert', '');
    clone.querySelectorAll('img').forEach(function (img) { img.alt = ''; img.draggable = false; });
    rail.appendChild(clone);

    var hovering = false, focused = false, visible = false, raf = 0, prev = 0, carry = 0;
    ['touchstart', 'wheel', 'keydown'].forEach(function (t) { rail.addEventListener(t, hold, { passive: true }); });
    rail.addEventListener('mouseenter', function () { hovering = true; });
    rail.addEventListener('mouseleave', function () { hovering = false; });
    rail.addEventListener('focusin', function () { focused = true; });
    rail.addEventListener('focusout', function () { focused = false; });
    rail.addEventListener('scroll', function () {
      var w = clone.offsetLeft - group.offsetLeft;
      if (rail.scrollLeft >= group.offsetLeft + w) rail.scrollLeft -= w;
    }, { passive: true });
    var tick = function (t) {
      raf = 0;
      var dt = prev ? Math.min(0.05, (t - prev) / 1000) : 0; prev = t;
      if (!hovering && !focused && !down && t > pausedUntil) {
        carry += 34 * dt; // px a second; scrollLeft only takes whole pixels on some screens
        var step = Math.floor(carry);
        if (step) { rail.scrollLeft += step; carry -= step; }
      }
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible && !raf) { prev = 0; raf = requestAnimationFrame(tick); } }).observe(rail);
    document.addEventListener('visibilitychange', function () { if (visible && !document.hidden && !raf) { prev = 0; raf = requestAnimationFrame(tick); } });
  });

  /* ---------- Copy number button ---------- */
  document.querySelectorAll('.copy-btn[data-copy]').forEach(function (btn) {
    var lab = btn.querySelector('.copy-btn__label');
    var note = document.getElementById(btn.dataset.note || 'sr-status');
    var timer;
    btn.addEventListener('click', function () {
      btn.style.minWidth = btn.offsetWidth + 'px';
      copyText(btn.dataset.copy).then(function () {
        btn.classList.add('is-copied');
        if (lab) lab.textContent = 'Copied';
        if (note) note.textContent = PHONE_DISPLAY + ' copied.';
      }, function () {
        if (note) note.textContent = 'Couldn’t copy. The number is ' + PHONE_DISPLAY + '.';
      });
      clearTimeout(timer);
      timer = setTimeout(function () {
        btn.classList.remove('is-copied');
        if (lab) lab.textContent = 'Copy number';
        if (note) note.textContent = '';
        btn.style.minWidth = '';
      }, 1800);
    });
  });

  /* ---------- Count-up: the real value is in the HTML; it counts up from zero once ---------- */
  if (!still() && 'IntersectionObserver' in window) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
      var cio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        cio.disconnect();
        var t0 = performance.now(), dur = 1400;
        var step = function (t) {
          var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
          el.textContent = (to * e).toFixed(dec);
          if (k < 1) requestAnimationFrame(step); else el.textContent = el.dataset.count;
        };
        el.textContent = (0).toFixed(dec);
        setTimeout(function () { requestAnimationFrame(step); }, 500);
      });
      cio.observe(el);
    });
  }

  /* ---------- Fine pointers only: magnetic call buttons and service cards that lean toward the mouse ---------- */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!still() && fine.matches) {
    document.querySelectorAll('.btn--magnetic').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.22, y = (e.clientY - r.top - r.height / 2) * 0.32;
        btn.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 2).toFixed(1) + 'px)';
      });
      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
    document.querySelectorAll('.svc-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(1000px) translateY(-4px) rotateX(' + (-py * 3).toFixed(2) + 'deg) rotateY(' + (px * 3.5).toFixed(2) + 'deg)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

  /* ---------- Shine: the main call buttons catch a passing light while on screen ---------- */
  if (!still() && 'IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (en) {
      en.forEach(function (e) { e.target.classList.toggle('is-shining', e.isIntersecting); });
    });
    document.querySelectorAll('.btn--shine').forEach(function (b) { sio.observe(b); });
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
})();
