/* PITMOBIL — интерфейс витрины: меню, каталог, форма и мелкие эффекты.
   Без зависимостей и без сборщика; данные товаров уже в разметке. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js-ready');

  function $(sel, ctx) {
    return (ctx || doc).querySelector(sel);
  }
  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel));
  }
  function on(el, ev, fn, opts) {
    if (el) el.addEventListener(ev, fn, opts);
  }

  /* ---------- мобильное меню ---------- */
  var menu = $('#mobile-nav');
  var menuToggle = $('#menu-toggle');
  var menuClose = $('#menu-close');
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    doc.body.classList.toggle('no-scroll', open);
    if (menuToggle) menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var first = menu.querySelector('a');
      if (first) first.focus();
    } else if (menuToggle) {
      menuToggle.focus();
    }
  }
  on(menuToggle, 'click', function () {
    setMenu(!menu.classList.contains('is-open'));
  });
  on(menuClose, 'click', function () {
    setMenu(false);
  });
  $$('a', menu).forEach(function (a) {
    on(a, 'click', function () {
      setMenu(false);
    });
  });
  on(doc, 'keydown', function (e) {
    if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) setMenu(false);
  });

  /* ---------- тень шапки ---------- */
  var header = $('#site-header');
  function onScroll() {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 8);
  }
  on(window, 'scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- появление блоков ---------- */
  var reveal = $$('.reveal');
  if ('IntersectionObserver' in window && reveal.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    reveal.forEach(function (el) {
      io.observe(el);
    });
  } else {
    reveal.forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  /* ---------- каталог ---------- */
  var grid = $('#product-grid');
  if (grid) {
    var cards = $$('.product-card', grid);
    var chips = $$('.chip[data-cat]', doc);
    var search = $('#catalog-search');
    var sort = $('#catalog-sort');
    var more = $('#catalog-more');
    var empty = $('#catalog-empty');
    var result = $('#catalog-result');
    var state = { cat: 'all', q: '', sort: 'featured', shown: 12 };
    var STEP = 12;

    function normalize(s) {
      s = (s || '').toLowerCase();
      try {
        s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      } catch (e) {}
      return s;
    }

    function matches(card) {
      if (state.cat !== 'all' && card.getAttribute('data-cat') !== state.cat) return false;
      if (!state.q) return true;
      var hay = normalize(card.getAttribute('data-search'));
      return hay.indexOf(state.q) !== -1;
    }

    function sortCards(list) {
      if (state.sort === 'price-asc') {
        list.sort(function (a, b) {
          return Number(a.getAttribute('data-price')) - Number(b.getAttribute('data-price'));
        });
      } else if (state.sort === 'price-desc') {
        list.sort(function (a, b) {
          return Number(b.getAttribute('data-price')) - Number(a.getAttribute('data-price'));
        });
      } else if (state.sort === 'name') {
        list.sort(function (a, b) {
          return a.getAttribute('data-name').localeCompare(b.getAttribute('data-name'), 'es');
        });
      } else {
        list.sort(function (a, b) {
          return Number(a.getAttribute('data-order')) - Number(b.getAttribute('data-order'));
        });
      }
      return list;
    }

    function apply() {
      var visible = [];
      cards.forEach(function (card) {
        var ok = matches(card);
        card.hidden = !ok;
        if (ok) visible.push(card);
      });
      sortCards(visible);
      visible.forEach(function (card) {
        grid.appendChild(card);
      });
      visible.forEach(function (card, i) {
        card.hidden = i >= state.shown;
      });
      if (result) {
        var total = visible.length;
        var shown = Math.min(state.shown, total);
        result.innerHTML =
          total === 0
            ? 'Sin resultados'
            : 'Mostrando <b>' + shown + '</b> de <b>' + total + '</b> productos';
      }
      if (empty) empty.classList.toggle('is-visible', visible.length === 0);
      if (more) {
        more.hidden = visible.length <= state.shown;
        var rest = visible.length - state.shown;
        more.textContent = rest > 0 ? 'Ver más (' + rest + ')' : 'Ver más';
      }
    }

    function setCat(cat, push) {
      state.cat = cat;
      state.shown = STEP;
      chips.forEach(function (chip) {
        var active = chip.getAttribute('data-cat') === cat;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      apply();
      if (push !== false && window.history && history.replaceState) {
        var url = new URL(window.location.href);
        if (cat === 'all') url.searchParams.delete('cat');
        else url.searchParams.set('cat', cat);
        history.replaceState(null, '', url.pathname + url.search + '#catalogo');
      }
    }

    chips.forEach(function (chip) {
      on(chip, 'click', function () {
        setCat(chip.getAttribute('data-cat'));
      });
    });
    on(search, 'input', function () {
      state.q = normalize(search.value.trim());
      state.shown = STEP;
      apply();
    });
    on(sort, 'change', function () {
      state.sort = sort.value;
      apply();
    });
    on(more, 'click', function () {
      state.shown += STEP;
      apply();
    });

    var initial = new URL(window.location.href).searchParams.get('cat');
    var valid = chips.some(function (chip) {
      return chip.getAttribute('data-cat') === initial;
    });
    setCat(valid ? initial : 'all', false);
  }

  /* ---------- форма: собираем сообщение и отправляем в WhatsApp ---------- */
  var form = $('#contact-form');
  if (form) {
    var success = $('#form-success');
    var wa = form.getAttribute('data-whatsapp') || '';
    var phone = form.getAttribute('data-phone') || '';
    on(form, 'submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = new FormData(form);
      var name = String(data.get('nombre') || '').trim();
      var tel = String(data.get('telefono') || '').trim();
      var topic = String(data.get('motivo') || 'Consulta').trim();
      var msg = String(data.get('mensaje') || '').trim();
      var text =
        'Hola PITMOBIL, soy ' +
        name +
        '. Motivo: ' +
        topic +
        '.' +
        (msg ? ' ' + msg : '') +
        ' Mi teléfono: ' +
        tel +
        '.';
      var href = wa
        ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text)
        : 'tel:' + phone;
      if (success) {
        var preview = success.querySelector('[data-preview]');
        var link = success.querySelector('[data-wa]');
        if (preview) preview.textContent = text;
        if (link) link.setAttribute('href', href);
        success.classList.add('is-visible');
        success.setAttribute('tabindex', '-1');
        success.focus();
      }
      if (window.dataLayer) window.dataLayer.push({ event: 'contact_form' });
    });
  }

  /* ---------- аккордеон: открыт только один вопрос ---------- */
  var faqItems = $$('.faq-item');
  faqItems.forEach(function (item) {
    on(item, 'toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ---------- текущий год ---------- */
  $$('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
