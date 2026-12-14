/* Nutmeg Aerial Media: menu, gallery filter + lightbox, quote form. No libraries, no tracking. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Header shadow + mobile menu */
  var header = $('#header'), nav = $('#nav'), burger = $('#burger');
  function onScroll() { header.classList.toggle('is-stuck', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  var scrim = $('#scrim');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (scrim) { scrim.hidden = !open; }
  }
  function closeMenu() { setMenu(false); }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  if (scrim) { scrim.addEventListener('click', closeMenu); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); burger.focus(); } });
  window.addEventListener('resize', function () { if (window.innerWidth > 1020) { closeMenu(); } });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });

  /* Phone: the sticky quote button appears once the hero buttons scroll away */
  var mcta = $('.mcta'), heroBtns = $('.hero__actions');
  if (mcta && heroBtns && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      mcta.classList.toggle('is-off', entries[0].isIntersecting);
    }).observe(heroBtns);
  }

  /* Video: play only while on screen; respect reduced motion */
  var reel = $('#reel');
  if (reel) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reel.removeAttribute('autoplay'); reel.pause(); reel.controls = true;
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { var p = reel.play(); if (p && p.catch) { p.catch(function () {}); } }
          else { reel.pause(); }
        });
      }, { threshold: 0.15 }).observe(reel);
    }
  }

  /* Gallery filter */
  var shots = $$('.shot');
  var filters = $$('.filters button');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filters.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      shots.forEach(function (s) { s.hidden = !(f === 'all' || s.getAttribute('data-cat') === f); });
    });
  });

  /* Lightbox */
  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.hidden = true;
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Photo viewer');
  lb.innerHTML =
    '<p class="lb__cap"></p>' +
    '<button class="lb__close" type="button" aria-label="Close"><svg><use href="#i-close"/></svg></button>' +
    '<button class="lb__prev" type="button" aria-label="Previous photo"><svg><use href="#i-prev"/></svg></button>' +
    '<button class="lb__next" type="button" aria-label="Next photo"><svg><use href="#i-next"/></svg></button>';
  document.body.appendChild(lb);
  var lbImg = null, lbCap = $('.lb__cap', lb), current = 0, lastFocus = null;
  function visible() { return shots.filter(function (s) { return !s.hidden; }); }
  function show(i) {
    var list = visible();
    if (!list.length) { return; }
    current = (i + list.length) % list.length;
    var a = list[current], t = $('img', a);
    if (!lbImg) {
      lbImg = document.createElement('img');
      lbImg.className = 'lb__img';
      lb.insertBefore(lbImg, lbCap);
    }
    lbImg.src = a.getAttribute('href');
    lbImg.alt = t.alt;
    lbCap.textContent = t.alt + '  (' + (current + 1) + ' of ' + list.length + ')';
  }
  function openLb(a) {
    lastFocus = document.activeElement;
    lb.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    show(visible().indexOf(a));
    $('.lb__close', lb).focus();
  }
  function closeLb() {
    lb.hidden = true;
    if (lbImg) { lb.removeChild(lbImg); lbImg = null; }
    document.documentElement.style.overflow = '';
    if (lastFocus) { lastFocus.focus(); }
  }
  shots.forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); openLb(a); });
  });
  $('.lb__close', lb).addEventListener('click', closeLb);
  $('.lb__prev', lb).addEventListener('click', function () { show(current - 1); });
  $('.lb__next', lb).addEventListener('click', function () { show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) { closeLb(); } });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) { return; }
    if (e.key === 'Escape') { closeLb(); }
    if (e.key === 'ArrowLeft') { show(current - 1); }
    if (e.key === 'ArrowRight') { show(current + 1); }
    if (e.key === 'Tab') {
      var b = $$('button', lb), k = b.indexOf(document.activeElement);
      e.preventDefault();
      b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
  });
  var touchX = null;
  lb.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (touchX === null) { return; }
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); }
  }, { passive: true });

  /* "Quote this" buttons preselect the kind of shoot */
  var form = $('#quote-form'), thanks = $('#thanks');
  $$('[data-quote]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = $('input[name="type"][data-key="' + a.getAttribute('data-quote') + '"]', form);
      if (r) { r.checked = true; hide('type'); }
    });
  });

  /* Quote form: validation, thank-you state, pre-filled email */
  var TO = 'gerry@nutmegaerialmedia.com';
  function field(n) { return form.elements[n]; }
  function hide(n) {
    var err = $('#e-' + n);
    if (err) { err.hidden = true; }
    var el = field(n);
    if (el && el.classList) { el.classList.remove('is-bad'); el.removeAttribute('aria-invalid'); }
  }
  function fail(n) {
    var err = $('#e-' + n), el = field(n);
    err.hidden = false;
    if (el && el.classList) { el.classList.add('is-bad'); el.setAttribute('aria-invalid', 'true'); }
  }
  ['name', 'email'].forEach(function (n) { field(n).addEventListener('input', function () { hide(n); }); });
  $$('input[name="type"]', form).forEach(function (r) { r.addEventListener('change', function () { hide('type'); }); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = {
      name: field('name').value.trim(),
      email: field('email').value.trim(),
      type: (form.querySelector('input[name="type"]:checked') || {}).value || '',
      town: field('town').value.trim(),
      dates: field('dates').value.trim(),
      message: field('message').value.trim()
    };
    var bad = [];
    if (!v.name) { bad.push('name'); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) { bad.push('email'); }
    if (!v.type) { bad.push('type'); }
    ['name', 'email', 'type'].forEach(hide);
    bad.forEach(fail);
    if (bad.length) {
      var first = bad[0] === 'type' ? form.querySelector('input[name="type"]') : field(bad[0]);
      first.focus();
      return;
    }
    var subject = 'Quote request: ' + v.type + (v.town ? ' in ' + v.town : '');
    var body = [
      'Name: ' + v.name,
      'Email: ' + v.email,
      'Kind of shoot: ' + v.type,
      'Town: ' + (v.town || '-'),
      'Preferred dates: ' + (v.dates || '-'),
      '',
      v.message || ''
    ].join('\r\n');
    var mailto = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    $('#thanks-title').textContent = 'Thank you, ' + v.name.split(/\s+/)[0] + '.';
    $('#thanks-mail').setAttribute('href', mailto);
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
    window.location.href = mailto;
  });
  $('#thanks-again').addEventListener('click', function () {
    form.reset();
    thanks.hidden = true;
    form.hidden = false;
    field('name').focus();
  });
})();
