'use strict';

(() => {
  const STORAGE_KEYS = {
    theme: 'flame-fork-theme',
    favorites: 'flame-fork-favorites',
    shopping: 'flame-fork-shopping'
  };

  const CURATED_RECIPES = [
    ...(Array.isArray(window.CURATED_RECIPES) ? window.CURATED_RECIPES : []),
    ...(Array.isArray(window.EXTRA_RECIPES) ? window.EXTRA_RECIPES : [])
  ];
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const PAGE_SIZE = 24;

  const state = {
    view: 'home',
    query: '',
    category: 'all',
    cuisine: 'all',
    diets: new Set(),
    maxTime: 0,
    difficulty: 'all',
    sort: 'featured',
    visibleLimit: PAGE_SIZE,
    favorites: loadSet(STORAGE_KEYS.favorites),
    shopping: loadShoppingList(),
    onlineRecipes: [],
    onlineQuery: '',
    activeRecipe: null,
    activeServings: 4,
    timer: {
      intervalId: null,
      totalSeconds: 0,
      remainingSeconds: 0,
      label: 'Cooking Timer',
      running: false
    }
  };

  const dom = {
    navButtons: [...document.querySelectorAll('[data-view]')],
    brandHome: document.getElementById('brand-home'),
    savedCount: document.getElementById('saved-count'),
    shoppingCount: document.getElementById('shopping-count'),
    openShoppingBtn: document.getElementById('open-shopping-btn'),
    themeQuickToggle: document.getElementById('theme-quick-toggle'),
    surpriseBtn: document.getElementById('surprise-btn'),
    heroSection: document.getElementById('top'),
    spotlightSection: document.getElementById('spotlight-section'),
    spotlightGrid: document.getElementById('spotlight-grid'),
    spotlightRandomBtn: document.getElementById('spotlight-random-btn'),
    cuisineShowcase: document.getElementById('cuisine-showcase'),
    cuisineSubheading: document.getElementById('cuisine-subheading'),
    cuisineGrid: document.getElementById('cuisine-grid'),
    controlsSection: document.getElementById('recipes-section'),
    gridSection: document.getElementById('grid-section'),
    statRecipeCount: document.getElementById('stat-recipe-count'),
    statCuisineCount: document.getElementById('stat-cuisine-count'),
    statAvgRating: document.getElementById('stat-avg-rating'),
    footerDiscoverBtn: document.getElementById('footer-discover-btn'),
    footerSavedBtn: document.getElementById('footer-saved-btn'),
    newsletterForm: document.getElementById('newsletter-form'),
    newsletterEmail: document.getElementById('newsletter-email'),
    backToTopBtn: document.getElementById('back-to-top-btn'),
    themeRadios: [...document.querySelectorAll('input[name="theme"]')],
    prefsPopover: document.getElementById('prefs-popover'),
    prefsSearchOnlineBtn: document.getElementById('prefs-search-online-btn'),
    prefsResetDataBtn: document.getElementById('prefs-reset-data-btn'),
    searchForm: document.getElementById('search-form'),
    searchInput: document.getElementById('recipe-search'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    quickChips: [...document.querySelectorAll('[data-quick-query]')],
    heroOnlineBtn: document.getElementById('hero-online-btn'),
    categoryButtons: [...document.querySelectorAll('[data-category]')],
    dietCheckboxes: [...document.querySelectorAll('input[name="diet"]')],
    filterCuisine: document.getElementById('filter-cuisine'),
    filterTime: document.getElementById('filter-time'),
    filterDifficulty: document.getElementById('filter-difficulty'),
    sortRecipes: document.getElementById('sort-recipes'),
    resultsStatus: document.getElementById('results-status'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    recipeGrid: document.getElementById('recipe-grid'),
    paginationBar: document.getElementById('pagination-bar'),
    loadMoreBtn: document.getElementById('load-more-btn'),
    showAllBtn: document.getElementById('show-all-btn'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-desc'),
    emptyResetBtn: document.getElementById('empty-reset-btn'),
    emptyOnlineBtn: document.getElementById('empty-online-btn'),
    onlineSection: document.getElementById('online-section'),
    onlineStatus: document.getElementById('online-status'),
    onlineGrid: document.getElementById('online-grid'),
    closeOnlineBtn: document.getElementById('close-online-btn'),
    footerOnlineBtn: document.getElementById('footer-online-btn'),
    recipeDialog: document.getElementById('recipe-dialog'),
    recipeDialogContent: document.getElementById('recipe-dialog-content'),
    shoppingDialog: document.getElementById('shopping-dialog'),
    shoppingAddForm: document.getElementById('shopping-add-form'),
    shoppingAddInput: document.getElementById('shopping-add-input'),
    shoppingListItems: document.getElementById('shopping-list-items'),
    shoppingEmpty: document.getElementById('shopping-empty'),
    copyShoppingBtn: document.getElementById('copy-shopping-btn'),
    clearCheckedShoppingBtn: document.getElementById('clear-checked-shopping-btn'),
    clearAllShoppingBtn: document.getElementById('clear-all-shopping-btn'),
    timerWidget: document.getElementById('timer-widget'),
    timerLabel: document.getElementById('timer-label'),
    timerDisplay: document.getElementById('timer-display'),
    timerProgressBar: document.getElementById('timer-progress-bar'),
    timerToggleBtn: document.getElementById('timer-toggle-btn'),
    timerResetBtn: document.getElementById('timer-reset-btn'),
    timerCloseBtn: document.getElementById('timer-close-btn'),
    toast: document.getElementById('toast')
  };

  let toastTimeoutId = null;

  /* ---------------- Storage Helpers ---------------- */
  function loadSet(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
    } catch (_err) {
      return new Set();
    }
  }

  function saveSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify([...set]));
    } catch (_err) {
      // Ignore storage quota / privacy mode failures.
    }
  }

  function loadShoppingList() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.shopping);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((entry) => entry && typeof entry.text === 'string' && entry.text.trim())
        .map((entry) => ({
          id: String(entry.id || cryptoRandomId()),
          text: entry.text.trim(),
          checked: Boolean(entry.checked)
        }));
    } catch (_err) {
      return [];
    }
  }

  function saveShoppingList() {
    try {
      localStorage.setItem(STORAGE_KEYS.shopping, JSON.stringify(state.shopping));
    } catch (_err) {
      // Ignore storage errors.
    }
  }

  function cryptoRandomId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `id-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  }

  /* ---------------- Safe DOM Helpers ---------------- */
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'className') {
        node.className = value;
      } else if (key === 'textContent') {
        node.textContent = value;
      } else if (key === 'dataset') {
        for (const [dk, dv] of Object.entries(value)) {
          if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
        }
      } else if (key === 'checked' || key === 'disabled' || key === 'hidden') {
        node[key] = Boolean(value);
      } else {
        node.setAttribute(key, value === true ? '' : String(value));
      }
    }
    const items = Array.isArray(children) ? children : [children];
    for (const child of items) {
      if (child === null || child === undefined || child === false) continue;
      node.append(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  }

  function svgIcon(paths, size = 18, opts = {}) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', opts.fill || 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(opts.strokeWidth || 2));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const spec of paths) {
      const child = document.createElementNS(SVG_NS, spec.tag || 'path');
      for (const [attr, val] of Object.entries(spec)) {
        if (attr !== 'tag') child.setAttribute(attr, String(val));
      }
      svg.append(child);
    }
    return svg;
  }

  function heartIcon(size = 18) {
    return svgIcon([{ d: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' }], size, { strokeWidth: 1.9 });
  }

  function starIcon(size = 13) {
    return svgIcon([{ tag: 'polygon', points: '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2' }], size, { fill: 'currentColor', strokeWidth: 1.2 });
  }

  function closeIcon(size = 16) {
    return svgIcon([{ d: 'M18 6 6 18' }, { d: 'm6 6 12 12' }], size, { strokeWidth: 2.1 });
  }

  function timerIcon(size = 14) {
    return svgIcon([{ tag: 'circle', cx: 12, cy: 13, r: 8 }, { d: 'M12 9v4l2 2' }, { d: 'M9 2h6' }], size, { strokeWidth: 2 });
  }

  function printerIcon(size = 17) {
    return svgIcon([
      { d: 'M6 9V2h12v7' },
      { d: 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' },
      { tag: 'rect', width: 12, height: 8, x: 6, y: 14 }
    ], size, { strokeWidth: 1.9 });
  }

  function safeHttpsUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return '';
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch (_err) {
      return '';
    }
  }

  function groupByCompat(items, keyFn) {
    if (typeof Object.groupBy === 'function') {
      return Object.groupBy(items, keyFn);
    }
    const grouped = {};
    for (const item of items) {
      const k = keyFn(item);
      if (!grouped[k]) grouped[k] = [];
      grouped[k].push(item);
    }
    return grouped;
  }

  /* ---------------- Theme Management ---------------- */
  function getStoredTheme() {
    try {
      const val = localStorage.getItem(STORAGE_KEYS.theme);
      return val === 'light' || val === 'dark' || val === 'system' ? val : 'dark';
    } catch (_err) {
      return 'dark';
    }
  }

  function applyTheme(choice) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (choice === 'light' || choice === 'dark') {
      if (meta) meta.setAttribute('content', choice);
      if (themeColorMeta) themeColorMeta.setAttribute('content', choice === 'dark' ? '#08121A' : '#F2F7FA');
      document.documentElement.dataset.theme = choice;
      document.documentElement.style.colorScheme = choice;
    } else {
      if (meta) meta.setAttribute('content', 'light dark');
      const osDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (themeColorMeta) themeColorMeta.setAttribute('content', osDark ? '#08121A' : '#F2F7FA');
      delete document.documentElement.dataset.theme;
      document.documentElement.style.colorScheme = 'light dark';
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, choice);
    } catch (_err) {
      // Ignore.
    }
    for (const radio of dom.themeRadios) {
      radio.checked = radio.value === choice;
    }
  }

  /* ---------------- Culinary Fraction Formatter ---------------- */
  function formatQuantity(amount) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return '';
    const rounded = Math.round(amount * 8) / 8;
    const whole = Math.floor(rounded);
    const frac = Math.round((rounded - whole) * 8);
    const fractions = {
      1: '⅛',
      2: '¼',
      3: '⅜',
      4: '½',
      5: '⅝',
      6: '¾',
      7: '⅞'
    };
    if (frac === 0) return String(whole);
    if (Math.abs(amount - (whole + 1 / 3)) < 0.06) {
      return whole ? `${whole} ⅓` : '⅓';
    }
    if (Math.abs(amount - (whole + 2 / 3)) < 0.06) {
      return whole ? `${whole} ⅔` : '⅔';
    }
    return whole ? `${whole} ${fractions[frac] || ''}`.trim() : (fractions[frac] || rounded.toFixed(1));
  }

  function formatIngredientText(ing, scale) {
    if (typeof ing.amount === 'number' && Number.isFinite(ing.amount)) {
      const scaled = ing.amount * scale;
      const qtyStr = ing.unit === 'g' || ing.unit === 'ml'
        ? String(Math.round(scaled / 5) * 5 || Math.round(scaled))
        : formatQuantity(scaled);
      const unitStr = ing.unit ? ` ${ing.unit}` : '';
      return { prefix: `${qtyStr}${unitStr}`, name: ing.item };
    }
    return { prefix: ing.measure || '', name: ing.item };
  }

  /* ---------------- Text Normalization & Filtering ---------------- */
  function normalizeTerm(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function getFilteredRecipes() {
    const query = normalizeTerm(state.query);
    const tokens = query ? query.split(' ') : [];

    const filtered = CURATED_RECIPES.filter((recipe) => {
      if (state.view === 'saved' && !state.favorites.has(recipe.id)) return false;

      if (state.category === 'quick') {
        if (recipe.totalMinutes > 25) return false;
      } else if (state.category !== 'all' && recipe.mealType !== state.category) {
        return false;
      }

      if (state.cuisine !== 'all' && recipe.cuisine !== state.cuisine) return false;
      if (state.maxTime > 0 && recipe.totalMinutes > state.maxTime) return false;
      if (state.difficulty !== 'all' && recipe.difficulty !== state.difficulty) return false;

      for (const diet of state.diets) {
        if (!recipe.diet.includes(diet)) return false;
      }

      if (tokens.length) {
        const haystack = normalizeTerm([
          recipe.title,
          recipe.subtitle,
          recipe.cuisine,
          recipe.mealType,
          recipe.difficulty,
          ...recipe.diet,
          ...recipe.tags,
          ...recipe.ingredients.map((i) => i.item)
        ].join(' '));
        if (!tokens.every((token) => haystack.includes(token))) return false;
      }

      return true;
    });

    return filtered.toSorted((a, b) => {
      switch (state.sort) {
        case 'fastest':
          return a.totalMinutes - b.totalMinutes;
        case 'rating':
          return b.rating - a.rating || a.totalMinutes - b.totalMinutes;
        case 'calories':
          return a.calories - b.calories;
        default:
          return 0;
      }
    });
  }

  function hasActiveFilters() {
    return Boolean(
      state.query.trim() ||
      state.category !== 'all' ||
      state.cuisine !== 'all' ||
      state.diets.size > 0 ||
      state.maxTime > 0 ||
      state.difficulty !== 'all'
    );
  }

  function resetAllFilters() {
    state.query = '';
    state.category = 'all';
    state.cuisine = 'all';
    state.diets.clear();
    state.maxTime = 0;
    state.difficulty = 'all';
    state.sort = 'featured';
    state.visibleLimit = PAGE_SIZE;

    dom.searchInput.value = '';
    dom.clearSearchBtn.hidden = true;
    dom.filterCuisine.value = 'all';
    dom.filterTime.value = '0';
    dom.filterDifficulty.value = 'all';
    dom.sortRecipes.value = state.sort;
    for (const cb of dom.dietCheckboxes) cb.checked = false;
    syncCategoryButtons();
    renderRecipes();
  }

  function syncCategoryButtons() {
    for (const btn of dom.categoryButtons) {
      const active = btn.dataset.category === state.category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  function syncNavBadges() {
    dom.savedCount.textContent = String(state.favorites.size);
    dom.savedCount.classList.toggle('has-items', state.favorites.size > 0);
    const uncheckedShopping = state.shopping.filter((i) => !i.checked).length;
    dom.shoppingCount.textContent = String(uncheckedShopping);
    dom.shoppingCount.classList.toggle('has-items', uncheckedShopping > 0);
  }

  /* ---------------- Card Builder ---------------- */
  function buildRecipeCard(recipe, index, isOnline = false) {
    const isSaved = state.favorites.has(recipe.id);
    const badges = [
      el('span', { className: 'card-badge', textContent: recipe.totalMinutes ? `${recipe.totalMinutes} min` : (recipe.categoryLabel || 'Online') })
    ];

    const overlayChildren = [el('div', { className: 'card-badges' }, badges)];
    if (!isOnline) {
      overlayChildren.push(
        el('button', {
          type: 'button',
          className: 'card-save-btn',
          'aria-pressed': String(isSaved),
          'aria-label': isSaved ? `Remove ${recipe.title} from saved recipes` : `Save ${recipe.title}`,
          dataset: { saveId: recipe.id }
        }, [heartIcon(17)])
      );
    }

    const eyebrowRight = isOnline
      ? el('span', { className: 'card-rating', textContent: 'API' })
      : el('span', { className: 'card-rating' }, [starIcon(13), el('span', { textContent: recipe.rating.toFixed(1) })]);

    const tags = [];
    if (recipe.mealType) tags.push(el('span', { className: 'mini-tag', textContent: recipe.mealType }));
    if (!isOnline) {
      for (const d of recipe.diet.slice(0, 2)) {
        tags.push(el('span', { className: 'mini-tag mini-tag-diet', textContent: d }));
      }
    }

    const cardChildren = [
      el('img', {
        src: recipe.image,
        alt: recipe.imageAlt || recipe.title,
        width: '800',
        height: '600',
        loading: index < 3 && !isOnline ? 'eager' : 'lazy',
        decoding: 'async'
      }),
      el('div', { className: 'card-overlay-top' }, overlayChildren),
      el('div', { className: 'card-header' }, [
        el('div', { className: 'card-eyebrow' }, [
          el('span', { textContent: recipe.cuisine }),
          eyebrowRight
        ]),
        el('h3', { className: 'card-title', textContent: recipe.title })
      ]),
      el('p', { className: 'card-desc', textContent: recipe.subtitle }),
      tags.length ? el('div', { className: 'card-tags' }, tags) : null
    ];

    const metaText = isOnline
      ? recipe.categoryLabel || 'Live recipe'
      : `${recipe.difficulty} · ${recipe.calories} kcal`;

    cardChildren.push(
      el('div', { className: 'card-footer' }, [
        el('span', { className: 'card-meta', textContent: metaText }),
        el('button', {
          type: 'button',
          className: 'card-view-btn',
          dataset: { openRecipeId: recipe.id, online: isOnline ? '1' : '0' },
          textContent: 'View recipe'
        })
      ])
    );

    return el('article', { className: 'recipe-card' }, cardChildren);
  }

  function populateCuisineSelect() {
    if (!dom.filterCuisine) return;
    const counts = new Map();
    for (const r of CURATED_RECIPES) {
      counts.set(r.cuisine, (counts.get(r.cuisine) || 0) + 1);
    }
    const sorted = [...counts.keys()].toSorted((a, b) => a.localeCompare(b));
    dom.filterCuisine.replaceChildren(
      el('option', { value: 'all', textContent: `All cuisines (${sorted.length})` }),
      ...sorted.map((c) => el('option', { value: c, textContent: `${c} (${counts.get(c)})` }))
    );
  }

  function renderRecipes() {
    const results = getFilteredRecipes();
    const visible = results.slice(0, state.visibleLimit);
    dom.recipeGrid.replaceChildren(
      ...visible.map((recipe, idx) => buildRecipeCard(recipe, idx, false))
    );

    const remaining = Math.max(0, results.length - visible.length);
    if (dom.paginationBar) {
      dom.paginationBar.hidden = remaining === 0;
      if (dom.loadMoreBtn) {
        const nextChunk = Math.min(PAGE_SIZE, remaining);
        dom.loadMoreBtn.textContent = `Show ${nextChunk} more (${remaining} left)`;
      }
      if (dom.showAllBtn) {
        dom.showAllBtn.textContent = `Show all ${results.length}`;
      }
    }

    const totalScope = state.view === 'saved' ? state.favorites.size : CURATED_RECIPES.length;
    if (state.view === 'saved') {
      dom.resultsStatus.textContent = results.length === 1
        ? 'Showing 1 saved recipe'
        : `Showing ${visible.length} of ${results.length} saved recipes${results.length < totalScope ? ` (${totalScope} saved total)` : ''}`;
    } else {
      dom.resultsStatus.textContent = results.length === 1
        ? 'Showing 1 recipe'
        : `Showing ${visible.length} of ${results.length} matching recipes (${totalScope} total)`;
    }

    dom.resetFiltersBtn.hidden = !hasActiveFilters();
    const isEmpty = results.length === 0;
    dom.emptyState.hidden = !isEmpty;
    dom.recipeGrid.hidden = isEmpty;

    if (isEmpty) {
      if (state.view === 'saved' && state.favorites.size === 0) {
        dom.emptyTitle.textContent = 'No saved recipes yet';
        dom.emptyDesc.textContent = 'Tap the heart on any dish to bookmark it here for quick weeknight cooking.';
        dom.emptyResetBtn.textContent = 'Explore all recipes';
      } else {
        dom.emptyTitle.textContent = 'No recipes matched those filters';
        dom.emptyDesc.textContent = 'Try loosening a dietary filter, clearing your search, or searching our online catalog for more dishes.';
        dom.emptyResetBtn.textContent = 'Reset filters';
      }
    }

    syncNavBadges();
    const isCountries = state.view === 'countries';
    const showSpotlight = state.view === 'home' && !hasActiveFilters();
    if (dom.heroSection) dom.heroSection.hidden = isCountries;
    if (dom.spotlightSection) dom.spotlightSection.hidden = !showSpotlight;
    if (dom.cuisineShowcase) dom.cuisineShowcase.hidden = !isCountries;
    if (dom.controlsSection) dom.controlsSection.hidden = isCountries;
    if (dom.gridSection) dom.gridSection.hidden = isCountries;
  }

  function renderDiscoveryShowcase() {
    const cuisineBuckets = new Map();
    for (const r of CURATED_RECIPES) {
      if (!cuisineBuckets.has(r.cuisine)) {
        cuisineBuckets.set(r.cuisine, { id: r.cuisine, label: r.cuisine, image: r.image, count: 0 });
      }
      cuisineBuckets.get(r.cuisine).count += 1;
    }
    const cuisineMeta = [...cuisineBuckets.values()]
      .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label));

    if (dom.statRecipeCount) dom.statRecipeCount.textContent = '100+';
    if (dom.statCuisineCount) dom.statCuisineCount.textContent = '8+';
    if (dom.statAvgRating) dom.statAvgRating.textContent = '4.9 ★';

    if (dom.spotlightGrid) {
      const topThree = CURATED_RECIPES
        .toSorted((a, b) => b.rating - a.rating || a.totalMinutes - b.totalMinutes)
        .slice(0, 3);
      dom.spotlightGrid.replaceChildren(
        ...topThree.map((recipe, idx) => buildRecipeCard(recipe, idx, false))
      );
    }

    if (dom.cuisineSubheading) {
      dom.cuisineSubheading.textContent = `${cuisineMeta.length} countries & culinary traditions — pick any tile to browse its dishes.`;
    }

    if (dom.cuisineGrid) {
      dom.cuisineGrid.replaceChildren(
        ...cuisineMeta.map((item) => {
          const count = CURATED_RECIPES.filter((r) => r.cuisine === item.id).length;
          return el('button', {
            type: 'button',
            className: 'cuisine-card',
            dataset: { quickCuisine: item.id }
          }, [
            el('img', { src: item.image, alt: `${item.label} collection`, loading: 'lazy', decoding: 'async' }),
            el('span', { className: 'cuisine-card-shade', 'aria-hidden': 'true' }),
            el('span', { className: 'cuisine-card-body' }, [
              el('span', { className: 'cuisine-card-title', textContent: item.label }),
              el('span', { className: 'cuisine-card-count', textContent: `${count} recipe${count === 1 ? '' : 's'}` })
            ])
          ]);
        })
      );
    }
  }

  function initScrollRevealAndBackToTop() {
    if (dom.backToTopBtn) {
      const syncTopBtn = () => {
        dom.backToTopBtn.hidden = window.scrollY < 420;
      };
      window.addEventListener('scroll', syncTopBtn, { passive: true });
      syncTopBtn();
      dom.backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const targets = [...document.querySelectorAll('.reveal-on-scroll')];
    if (!targets.length || typeof IntersectionObserver !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('is-pending');
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    for (const target of targets) {
      target.classList.add('is-pending');
      observer.observe(target);
    }
  }

  /* ---------------- Favorites ---------------- */
  function toggleFavorite(recipeId) {
    const wasSaved = state.favorites.has(recipeId);
    if (wasSaved) {
      state.favorites.delete(recipeId);
    } else {
      state.favorites.add(recipeId);
    }
    saveSet(STORAGE_KEYS.favorites, state.favorites);
    syncNavBadges();
    renderRecipes();
    const recipe = CURATED_RECIPES.find((r) => r.id === recipeId);
    showToast(wasSaved ? `Removed ${recipe ? recipe.title : 'recipe'} from Saved.` : `Saved ${recipe ? recipe.title : 'recipe'}!`);
  }

  /* ---------------- Recipe Detail Dialog ---------------- */
  function openRecipeModal(recipe) {
    if (!recipe) return;
    state.activeRecipe = recipe;
    state.activeServings = recipe.servings || 4;
    renderRecipeModalContent();
    dom.recipeDialogContent.scrollTop = 0;
    if (!dom.recipeDialog.open) {
      dom.recipeDialog.showModal();
    }
  }

  function renderRecipeModalContent() {
    const recipe = state.activeRecipe;
    if (!recipe) return;
    const isOnline = Boolean(recipe.isOnline);
    const scale = recipe.servings ? state.activeServings / recipe.servings : 1;
    const isSaved = state.favorites.has(recipe.id);

    const heroControls = [];
    if (!isOnline) {
      heroControls.push(
        el('button', {
          type: 'button',
          className: 'modal-hero-btn',
          'aria-pressed': String(isSaved),
          'aria-label': isSaved ? 'Remove from saved recipes' : 'Save recipe',
          dataset: { modalSaveId: recipe.id }
        }, [heartIcon(17)])
      );
    }
    heroControls.push(
      el('button', {
        type: 'button',
        className: 'modal-hero-btn',
        'aria-label': 'Print recipe',
        id: 'modal-print-btn'
      }, [printerIcon(17)])
    );
    heroControls.push(
      el('form', { method: 'dialog' }, [
        el('button', {
          type: 'submit',
          className: 'modal-hero-btn',
          'aria-label': 'Close full-screen recipe'
        }, [closeIcon(18)])
      ])
    );

    const kickerParts = [recipe.cuisine];
    if (recipe.mealType) kickerParts.push(recipe.mealType);
    if (isOnline) kickerParts.push('TheMealDB');

    const topbar = el('div', { className: 'modal-topbar' }, [
      el('form', { method: 'dialog' }, [
        el('button', {
          type: 'submit',
          className: 'modal-back-btn',
          'aria-label': 'Back to recipes',
          autofocus: true
        }, [
          svgIcon([{ d: 'm15 18-6-6 6-6' }], 16, { strokeWidth: 2.2 }),
          el('span', { textContent: 'Back to recipes' })
        ])
      ]),
      el('div', { className: 'modal-top-controls' }, heroControls)
    ]);

    const hero = el('div', { className: 'modal-hero' }, [
      el('img', {
        src: recipe.image,
        alt: recipe.imageAlt || recipe.title
      }),
      el('div', { className: 'modal-hero-shade', 'aria-hidden': 'true' }),
      el('div', { className: 'modal-hero-caption' }, [
        el('p', { className: 'modal-kicker', textContent: kickerParts.join(' · ') }),
        el('h1', { id: 'dialog-recipe-title', textContent: recipe.title })
      ])
    ]);

    const bodyChildren = [el('p', { className: 'modal-subtitle', textContent: recipe.subtitle })];

    if (!isOnline) {
      bodyChildren.push(
        el('div', { className: 'modal-stats' }, [
          statTile('Prep', `${recipe.prepMinutes} min`),
          statTile('Cook', `${recipe.cookMinutes} min`),
          statTile('Total', `${recipe.totalMinutes} min`),
          statTile('Difficulty', recipe.difficulty),
          statTile('Calories', `${recipe.calories} kcal`)
        ])
      );
    } else {
      const chips = [statTile('Cuisine', recipe.cuisine)];
      if (recipe.categoryLabel) chips.push(statTile('Category', recipe.categoryLabel));
      chips.push(statTile('Source', 'TheMealDB'));
      bodyChildren.push(el('div', { className: 'modal-stats' }, chips));
    }

    const grouped = groupByCompat(recipe.ingredients, (ing) => ing.group || 'Ingredients');
    const ingGroupNodes = [];
    for (const [groupName, items] of Object.entries(grouped)) {
      const listNodes = items.map((ing) => {
        const formatted = formatIngredientText(ing, scale);
        const labelChildren = [
          el('input', {
            type: 'checkbox',
            dataset: { ingLine: formatted.prefix ? `${formatted.prefix} ${formatted.name}` : formatted.name }
          }),
          el('span', {}, [
            formatted.prefix ? el('span', { className: 'ing-amount', textContent: `${formatted.prefix} ` }) : null,
            document.createTextNode(formatted.name)
          ])
        ];
        return el('li', { className: 'ingredient-item' }, [el('label', {}, labelChildren)]);
      });
      ingGroupNodes.push(
        el('div', { className: 'ingredient-group' }, [
          el('p', { className: 'ingredient-group-title', textContent: groupName }),
          el('ul', { className: 'ingredient-list', role: 'list' }, listNodes)
        ])
      );
    }

    const scalerNode = !isOnline
      ? el('div', { className: 'scaler', role: 'group', 'aria-label': 'Adjust servings' }, [
          el('button', { type: 'button', 'aria-label': 'Decrease servings', id: 'servings-dec', textContent: '−' }),
          el('span', { className: 'scaler-value', id: 'servings-value', textContent: `${state.activeServings} serving${state.activeServings === 1 ? '' : 's'}` }),
          el('button', { type: 'button', 'aria-label': 'Increase servings', id: 'servings-inc', textContent: '+' })
        ])
      : null;

    const ingCol = el('section', { 'aria-label': 'Ingredients' }, [
      el('div', { className: 'modal-col-head' }, [
        el('h2', { textContent: 'Ingredients' }),
        scalerNode
      ]),
      ...ingGroupNodes,
      el('div', { className: 'ing-actions' }, [
        el('button', { type: 'button', className: 'btn btn-sm btn-primary', id: 'add-missing-list-btn', textContent: 'Add unchecked to list' }),
        el('button', { type: 'button', className: 'btn btn-sm btn-outline', id: 'copy-recipe-ing-btn', textContent: 'Copy ingredients' })
      ])
    ]);

    const stepNodes = recipe.steps.map((step, idx) => {
      const contentChildren = [el('p', { className: 'step-text', textContent: step.text })];
      if (step.timerMinutes) {
        contentChildren.push(
          el('button', {
            type: 'button',
            className: 'step-timer-btn',
            dataset: { timerMinutes: step.timerMinutes, timerLabel: step.timerLabel || `Step ${idx + 1}` }
          }, [
            timerIcon(14),
            el('span', { textContent: `Start ${step.timerMinutes}m timer` })
          ])
        );
      }
      return el('li', { className: 'step-card' }, [
        el('button', {
          type: 'button',
          className: 'step-num-btn',
          'aria-pressed': 'false',
          'aria-label': `Mark step ${idx + 1} complete`,
          dataset: { stepToggle: idx + 1 },
          textContent: String(idx + 1)
        }),
        el('div', { className: 'step-content' }, contentChildren)
      ]);
    });

    const stepCol = el('section', { 'aria-label': 'Method' }, [
      el('div', { className: 'modal-col-head' }, [el('h2', { textContent: 'Preparation' })]),
      el('ol', { className: 'steps-list', role: 'list' }, stepNodes)
    ]);

    bodyChildren.push(el('div', { className: 'modal-grid' }, [ingCol, stepCol]));

    if (recipe.chefNote) {
      bodyChildren.push(
        el('div', { className: 'chef-note' }, [
          el('strong', { textContent: "Chef's Note" }),
          document.createTextNode(recipe.chefNote)
        ])
      );
    }

    if (isOnline && recipe.sourceUrl) {
      bodyChildren.push(
        el('p', {}, [
          el('a', {
            href: recipe.sourceUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            className: 'btn btn-sm btn-outline',
            textContent: 'Open original recipe source ↗'
          })
        ])
      );
    }

    if (!isOnline && recipe.nutrition) {
      const { protein, carbs, fat } = recipe.nutrition;
      bodyChildren.push(
        el('div', { className: 'nutrition-box' }, [
          el('h3', { textContent: `Estimated nutrition per serving (${recipe.calories} kcal)` }),
          el('div', { className: 'macro-grid' }, [
            macroBar('Protein', `${protein}g`, Math.min(100, Math.round((protein / 45) * 100)), 'macro-protein'),
            macroBar('Carbs', `${carbs}g`, Math.min(100, Math.round((carbs / 80) * 100)), 'macro-carbs'),
            macroBar('Fat', `${fat}g`, Math.min(100, Math.round((fat / 40) * 100)), 'macro-fat')
          ])
        ])
      );
    }

    if (!isOnline) {
      const related = CURATED_RECIPES
        .filter((r) => r.id !== recipe.id)
        .map((r) => {
          let score = 0;
          if (r.cuisine === recipe.cuisine) score += 3;
          if (r.mealType === recipe.mealType) score += 2;
          score += r.diet.filter((d) => recipe.diet.includes(d)).length;
          return { r, score };
        })
        .toSorted((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((entry) => entry.r);

      bodyChildren.push(
        el('div', { className: 'related-section' }, [
          el('h3', { textContent: 'You might also enjoy' }),
          el('div', { className: 'related-grid' }, related.map((rel) =>
            el('button', {
              type: 'button',
              className: 'related-card',
              dataset: { openRecipeId: rel.id, online: '0' }
            }, [
              el('img', { src: rel.image, alt: rel.imageAlt || rel.title, loading: 'lazy' }),
              el('span', {}, [
                document.createTextNode(rel.title),
                el('small', { textContent: `${rel.cuisine} · ${rel.totalMinutes} min` })
              ])
            ])
          ))
        ])
      );
    }

    dom.recipeDialogContent.replaceChildren(topbar, hero, el('div', { className: 'modal-body' }, bodyChildren));
  }

  function statTile(label, value) {
    return el('div', { className: 'stat-tile' }, [
      el('span', { className: 'stat-label', textContent: label }),
      el('span', { className: 'stat-value', textContent: value })
    ]);
  }

  function macroBar(label, value, pct, colorClass) {
    return el('div', { className: 'macro-item' }, [
      el('div', { className: 'macro-top' }, [
        el('span', { textContent: label }),
        el('span', { textContent: value })
      ]),
      el('div', { className: 'macro-track', 'aria-hidden': 'true' }, [
        el('div', { className: `macro-fill ${colorClass}`, style: `width: ${pct}%` })
      ])
    ]);
  }

  /* ---------------- Shopping List ---------------- */
  function addShoppingItems(lines) {
    const existing = new Set(state.shopping.map((i) => normalizeTerm(i.text)));
    let addedCount = 0;
    for (const raw of lines) {
      const clean = String(raw || '').trim();
      if (!clean) continue;
      const key = normalizeTerm(clean);
      if (!existing.has(key)) {
        state.shopping.push({ id: cryptoRandomId(), text: clean, checked: false });
        existing.add(key);
        addedCount += 1;
      }
    }
    saveShoppingList();
    syncNavBadges();
    renderShoppingList();
    return addedCount;
  }

  function renderShoppingList() {
    dom.shoppingEmpty.hidden = state.shopping.length > 0;
    dom.shoppingListItems.replaceChildren(
      ...state.shopping.map((item) =>
        el('li', { className: `shopping-item${item.checked ? ' is-checked' : ''}` }, [
          el('label', {}, [
            el('input', {
              type: 'checkbox',
              checked: item.checked,
              dataset: { shopToggle: item.id }
            }),
            el('span', { className: 'shopping-text', textContent: item.text })
          ]),
          el('button', {
            type: 'button',
            className: 'shopping-remove',
            'aria-label': `Remove ${item.text}`,
            dataset: { shopRemove: item.id }
          }, [closeIcon(14)])
        ])
      )
    );
  }

  /* ---------------- Clipboard Helper ---------------- */
  async function copyText(text, successMsg) {
    if (!text.trim()) {
      showToast('Nothing to copy yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch (_err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(successMsg);
      } catch (_copyErr) {
        showToast('Copy unavailable in this browser.');
      }
      ta.remove();
    }
  }

  /* ---------------- Cooking Timer & Web Audio Chime ---------------- */
  function formatSeconds(sec) {
    const clamped = Math.max(0, Math.floor(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function playTimerChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.16;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.58);
      });
    } catch (_err) {
      // Ignore if audio context is blocked.
    }
  }

  function updateTimerUI() {
    const { totalSeconds, remainingSeconds, label, running } = state.timer;
    dom.timerLabel.textContent = remainingSeconds === 0 && totalSeconds > 0 ? `${label} — Done!` : label;
    dom.timerDisplay.textContent = formatSeconds(remainingSeconds);
    const pct = totalSeconds > 0 ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100)) : 0;
    dom.timerProgressBar.style.width = `${pct}%`;
    dom.timerToggleBtn.textContent = running ? 'Pause' : (remainingSeconds === 0 ? 'Restart' : 'Resume');
    dom.timerWidget.classList.toggle('is-done', remainingSeconds === 0 && totalSeconds > 0);
  }

  function stopTimerInterval() {
    if (state.timer.intervalId !== null) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
    state.timer.running = false;
  }

  function startTimer(minutes, label) {
    stopTimerInterval();
    const total = Math.max(1, Math.round(Number(minutes) * 60));
    state.timer.totalSeconds = total;
    state.timer.remainingSeconds = total;
    state.timer.label = label || 'Cooking Timer';
    dom.timerWidget.hidden = false;
    resumeTimer();
    showToast(`Timer started: ${minutes} min (${state.timer.label}).`);
  }

  function resumeTimer() {
    if (state.timer.remainingSeconds <= 0) {
      state.timer.remainingSeconds = state.timer.totalSeconds;
    }
    stopTimerInterval();
    state.timer.running = true;
    updateTimerUI();
    state.timer.intervalId = setInterval(() => {
      state.timer.remainingSeconds = Math.max(0, state.timer.remainingSeconds - 1);
      if (state.timer.remainingSeconds === 0) {
        stopTimerInterval();
        playTimerChime();
        showToast(`Timer finished: ${state.timer.label}!`);
      }
      updateTimerUI();
    }, 1000);
  }

  /* ---------------- Optional Online API Lookup (TheMealDB) ---------------- */
  async function searchOnlineRecipes(rawQuery) {
    const query = String(rawQuery || state.query || '').trim();
    state.onlineQuery = query;
    dom.onlineSection.hidden = false;
    dom.onlineStatus.textContent = query
      ? `Searching TheMealDB for “${query}”...`
      : 'Loading featured dishes from TheMealDB...';
    dom.onlineGrid.replaceChildren();
    dom.onlineSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const endpoint = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`;
    try {
      const options = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? { signal: AbortSignal.timeout(8000) }
        : {};
      const response = await fetch(endpoint, options);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const meals = Array.isArray(data && data.meals) ? data.meals.slice(0, 8) : [];

      if (!meals.length) {
        state.onlineRecipes = [];
        dom.onlineStatus.textContent = `No online recipes found for “${query}”. Try a simpler word like “pasta”, “chicken”, or “curry”.`;
        return;
      }

      state.onlineRecipes = meals.map(mapMealDbRecipe);
      dom.onlineStatus.textContent = `Showing ${state.onlineRecipes.length} live result${state.onlineRecipes.length === 1 ? '' : 's'} from TheMealDB${query ? ` for “${query}”` : ''}.`;
      dom.onlineGrid.replaceChildren(
        ...state.onlineRecipes.map((recipe, idx) => buildRecipeCard(recipe, idx, true))
      );
    } catch (_err) {
      state.onlineRecipes = [];
      dom.onlineStatus.textContent = 'Could not reach TheMealDB right now. You are likely offline — all curated recipes above remain available.';
    }
  }

  function mapMealDbRecipe(meal) {
    const ingredients = [];
    for (let i = 1; i <= 20; i += 1) {
      const item = String(meal[`strIngredient${i}`] || '').trim();
      const measure = String(meal[`strMeasure${i}`] || '').trim();
      if (item) {
        ingredients.push({
          item,
          measure,
          group: 'Ingredients'
        });
      }
    }
    const rawInstructions = String(meal.strInstructions || '')
      .split(/\r?\n+/)
      .map((line) => line.replace(/^\d+[.)]\s*/, '').trim())
      .filter((line) => line.length > 8);

    return {
      id: `online-${meal.idMeal}`,
      isOnline: true,
      title: String(meal.strMeal || 'Online Recipe'),
      subtitle: `${meal.strArea || 'Global'} ${meal.strCategory ? meal.strCategory.toLowerCase() : 'dish'} fetched live from TheMealDB.`,
      cuisine: String(meal.strArea || 'Global'),
      mealType: String(meal.strCategory || ''),
      categoryLabel: String(meal.strCategory || 'Online'),
      image: safeHttpsUrl(meal.strMealThumb) || 'assets/images/shakshuka.jpg',
      imageAlt: String(meal.strMeal || 'Recipe photograph'),
      ingredients,
      steps: rawInstructions.length
        ? rawInstructions.map((text) => ({ text }))
        : [{ text: 'Follow the source link below for full preparation instructions.' }],
      sourceUrl: safeHttpsUrl(meal.strSource) || safeHttpsUrl(meal.strYoutube)
    };
  }

  /* ---------------- Toast ---------------- */
  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    clearTimeout(toastTimeoutId);
    toastTimeoutId = setTimeout(() => {
      dom.toast.hidden = true;
    }, 3000);
  }

  /* ---------------- Closedby Fallback ---------------- */
  function installDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) dialog.close();
      });
    }
  }

  /* ---------------- Event Wiring ---------------- */
  function bindEvents() {
    // Theme toggle radios + one-click header button
    for (const radio of dom.themeRadios) {
      radio.addEventListener('change', () => {
        if (radio.checked) applyTheme(radio.value);
      });
    }

    if (dom.themeQuickToggle) {
      dom.themeQuickToggle.addEventListener('click', () => {
        const stored = getStoredTheme();
        const osDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const currentlyDark = stored === 'dark' || (stored === 'system' && osDark);
        applyTheme(currentlyDark ? 'light' : 'dark');
      });
    }

    // Quick cuisine / diet / category shortcut clicks (hero, cuisine collections, footer)
    document.addEventListener('click', (event) => {
      const cuisineBtn = event.target.closest('[data-quick-cuisine]');
      if (cuisineBtn) {
        state.view = 'recipes';
        state.visibleLimit = PAGE_SIZE;
        syncNavViewButtons();
        state.cuisine = cuisineBtn.dataset.quickCuisine;
        dom.filterCuisine.value = state.cuisine;
        renderRecipes();
        document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const dietBtn = event.target.closest('[data-quick-diet]');
      if (dietBtn) {
        const diet = dietBtn.dataset.quickDiet;
        state.view = 'recipes';
        syncNavViewButtons();
        state.diets.add(diet);
        for (const cb of dom.dietCheckboxes) {
          cb.checked = state.diets.has(cb.value);
        }
        renderRecipes();
        document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const catBtn = event.target.closest('[data-quick-category]');
      if (catBtn) {
        state.view = 'recipes';
        syncNavViewButtons();
        state.category = catBtn.dataset.quickCategory;
        syncCategoryButtons();
        renderRecipes();
        document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    function syncNavViewButtons() {
      for (const b of dom.navButtons) {
        const active = b.dataset.view === state.view;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      }
    }

    // Navigation views
    for (const btn of dom.navButtons) {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view;
        state.visibleLimit = PAGE_SIZE;
        syncNavViewButtons();
        if (state.view === 'home') {
          resetAllFilters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (state.view === 'countries') {
          renderRecipes();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          renderRecipes();
          document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    dom.brandHome.addEventListener('click', (e) => {
      e.preventDefault();
      state.view = 'home';
      syncNavViewButtons();
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Search form (IME-safe)
    dom.searchInput.addEventListener('input', () => {
      state.query = dom.searchInput.value;
      state.visibleLimit = PAGE_SIZE;
      dom.clearSearchBtn.hidden = !state.query.length;
      renderRecipes();
    });

    dom.searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.isComposing || event.keyCode === 229)) {
        event.preventDefault();
      }
    });

    dom.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      state.query = dom.searchInput.value;
      renderRecipes();
      document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    dom.clearSearchBtn.addEventListener('click', () => {
      state.query = '';
      dom.searchInput.value = '';
      dom.clearSearchBtn.hidden = true;
      dom.searchInput.focus();
      renderRecipes();
    });

    for (const chip of dom.quickChips) {
      chip.addEventListener('click', () => {
        state.query = chip.dataset.quickQuery || '';
        dom.searchInput.value = state.query;
        dom.clearSearchBtn.hidden = false;
        renderRecipes();
        document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Category tabs
    for (const btn of dom.categoryButtons) {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.category;
        state.visibleLimit = PAGE_SIZE;
        syncCategoryButtons();
        renderRecipes();
      });
    }

    // Diets
    for (const cb of dom.dietCheckboxes) {
      cb.addEventListener('change', () => {
        if (cb.checked) state.diets.add(cb.value);
        else state.diets.delete(cb.value);
        state.visibleLimit = PAGE_SIZE;
        renderRecipes();
      });
    }

    // Selects
    dom.filterCuisine.addEventListener('change', () => {
      state.cuisine = dom.filterCuisine.value;
      state.visibleLimit = PAGE_SIZE;
      renderRecipes();
    });

    dom.filterTime.addEventListener('change', () => {
      state.maxTime = Number(dom.filterTime.value) || 0;
      state.visibleLimit = PAGE_SIZE;
      renderRecipes();
    });

    dom.filterDifficulty.addEventListener('change', () => {
      state.difficulty = dom.filterDifficulty.value;
      state.visibleLimit = PAGE_SIZE;
      renderRecipes();
    });

    dom.sortRecipes.addEventListener('change', () => {
      state.sort = dom.sortRecipes.value;
      state.visibleLimit = PAGE_SIZE;
      renderRecipes();
    });

    if (dom.loadMoreBtn) {
      dom.loadMoreBtn.addEventListener('click', () => {
        state.visibleLimit += PAGE_SIZE;
        renderRecipes();
      });
    }

    if (dom.showAllBtn) {
      dom.showAllBtn.addEventListener('click', () => {
        state.visibleLimit = CURATED_RECIPES.length;
        renderRecipes();
      });
    }

    dom.resetFiltersBtn.addEventListener('click', resetAllFilters);
    dom.emptyResetBtn.addEventListener('click', () => {
      if (state.view === 'saved' && state.favorites.size === 0) {
        state.view = 'recipes';
        syncNavViewButtons();
      }
      resetAllFilters();
    });

    // Surprise me
    const openRandomRecipe = () => {
      const source = getFilteredRecipes();
      const pool = source.length ? source : CURATED_RECIPES;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) openRecipeModal(pick);
    };
    dom.surpriseBtn.addEventListener('click', openRandomRecipe);
    if (dom.spotlightRandomBtn) dom.spotlightRandomBtn.addEventListener('click', openRandomRecipe);

    if (dom.footerDiscoverBtn) {
      dom.footerDiscoverBtn.addEventListener('click', () => {
        state.view = 'recipes';
        syncNavViewButtons();
        resetAllFilters();
        document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    if (dom.footerSavedBtn) {
      dom.footerSavedBtn.addEventListener('click', () => {
        state.view = 'saved';
        syncNavViewButtons();
        renderRecipes();
        document.getElementById('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    if (dom.newsletterForm) {
      dom.newsletterForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const email = dom.newsletterEmail ? dom.newsletterEmail.value.trim() : '';
        if (!email) return;
        showToast(`Demo subscribed ${email} — thanks for joining Flame & Fork!`);
        dom.newsletterForm.reset();
      });
    }

    // Online API triggers
    const triggerOnline = () => {
      if (dom.prefsPopover && typeof dom.prefsPopover.hidePopover === 'function') {
        try { dom.prefsPopover.hidePopover(); } catch (_err) { /* ignore */ }
      }
      searchOnlineRecipes(state.query);
    };
    dom.heroOnlineBtn.addEventListener('click', triggerOnline);
    dom.emptyOnlineBtn.addEventListener('click', triggerOnline);
    dom.footerOnlineBtn.addEventListener('click', triggerOnline);
    dom.prefsSearchOnlineBtn.addEventListener('click', triggerOnline);
    dom.closeOnlineBtn.addEventListener('click', () => {
      dom.onlineSection.hidden = true;
    });

    dom.prefsResetDataBtn.addEventListener('click', () => {
      state.favorites.clear();
      state.shopping = [];
      saveSet(STORAGE_KEYS.favorites, state.favorites);
      saveShoppingList();
      renderShoppingList();
      resetAllFilters();
      if (dom.prefsPopover && typeof dom.prefsPopover.hidePopover === 'function') {
        try { dom.prefsPopover.hidePopover(); } catch (_err) { /* ignore */ }
      }
      showToast('Saved recipes and shopping list cleared.');
    });

    // Delegated card actions (curated + online)
    const handleGridClick = (event) => {
      const saveBtn = event.target.closest('[data-save-id]');
      if (saveBtn) {
        toggleFavorite(saveBtn.dataset.saveId);
        return;
      }
      const openBtn = event.target.closest('[data-open-recipe-id]');
      if (openBtn) {
        const id = openBtn.dataset.openRecipeId;
        const isOnline = openBtn.dataset.online === '1';
        const recipe = isOnline
          ? state.onlineRecipes.find((r) => r.id === id)
          : CURATED_RECIPES.find((r) => r.id === id);
        openRecipeModal(recipe);
      }
    };
    dom.recipeGrid.addEventListener('click', handleGridClick);
    if (dom.spotlightGrid) dom.spotlightGrid.addEventListener('click', handleGridClick);
    dom.onlineGrid.addEventListener('click', handleGridClick);

    // Recipe Dialog delegated actions
    dom.recipeDialogContent.addEventListener('click', (event) => {
      const modalSave = event.target.closest('[data-modal-save-id]');
      if (modalSave) {
        const id = modalSave.dataset.modalSaveId;
        toggleFavorite(id);
        const nowSaved = state.favorites.has(id);
        modalSave.setAttribute('aria-pressed', String(nowSaved));
        modalSave.setAttribute('aria-label', nowSaved ? 'Remove from saved recipes' : 'Save recipe');
        return;
      }

      if (event.target.closest('#modal-print-btn')) {
        window.print();
        return;
      }

      if (event.target.closest('#servings-dec')) {
        state.activeServings = Math.max(1, state.activeServings - 1);
        renderRecipeModalContent();
        return;
      }

      if (event.target.closest('#servings-inc')) {
        state.activeServings = Math.min(16, state.activeServings + 1);
        renderRecipeModalContent();
        return;
      }

      const stepBtn = event.target.closest('[data-step-toggle]');
      if (stepBtn) {
        const card = stepBtn.closest('.step-card');
        const done = card.classList.toggle('is-done');
        stepBtn.setAttribute('aria-pressed', String(done));
        stepBtn.textContent = done ? '✓' : stepBtn.dataset.stepToggle;
        return;
      }

      const timerBtn = event.target.closest('[data-timer-minutes]');
      if (timerBtn) {
        startTimer(Number(timerBtn.dataset.timerMinutes), timerBtn.dataset.timerLabel);
        return;
      }

      if (event.target.closest('#add-missing-list-btn')) {
        const unchecked = [...dom.recipeDialogContent.querySelectorAll('input[data-ing-line]:not(:checked)')]
          .map((input) => input.dataset.ingLine);
        const added = addShoppingItems(unchecked);
        showToast(added ? `Added ${added} item${added === 1 ? '' : 's'} to your shopping list.` : 'All unchecked items are already on your list.');
        return;
      }

      if (event.target.closest('#copy-recipe-ing-btn')) {
        const lines = [...dom.recipeDialogContent.querySelectorAll('input[data-ing-line]')]
          .map((input) => `• ${input.dataset.ingLine}`);
        copyText(`${state.activeRecipe.title}\n${lines.join('\n')}`, 'Ingredients copied to clipboard.');
        return;
      }

      const relCard = event.target.closest('[data-open-recipe-id]');
      if (relCard) {
        const target = CURATED_RECIPES.find((r) => r.id === relCard.dataset.openRecipeId);
        if (target) {
          openRecipeModal(target);
          dom.recipeDialogContent.scrollTop = 0;
        }
      }
    });

    // Clear stale returnValue on close
    dom.recipeDialog.addEventListener('close', () => {
      dom.recipeDialog.returnValue = '';
    });

    // Shopping List dialog
    dom.openShoppingBtn.addEventListener('click', () => {
      renderShoppingList();
      dom.shoppingDialog.showModal();
    });

    dom.shoppingDialog.addEventListener('close', () => {
      dom.shoppingDialog.returnValue = '';
    });

    dom.shoppingAddForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const val = dom.shoppingAddInput.value.trim();
      if (!val) return;
      addShoppingItems([val]);
      dom.shoppingAddInput.value = '';
      dom.shoppingAddInput.focus();
    });

    dom.shoppingListItems.addEventListener('change', (event) => {
      const cb = event.target.closest('[data-shop-toggle]');
      if (!cb) return;
      const item = state.shopping.find((i) => i.id === cb.dataset.shopToggle);
      if (item) {
        item.checked = cb.checked;
        saveShoppingList();
        syncNavBadges();
        renderShoppingList();
      }
    });

    dom.shoppingListItems.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-shop-remove]');
      if (!btn) return;
      state.shopping = state.shopping.filter((i) => i.id !== btn.dataset.shopRemove);
      saveShoppingList();
      syncNavBadges();
      renderShoppingList();
    });

    dom.copyShoppingBtn.addEventListener('click', () => {
      const text = state.shopping.map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.text}`).join('\n');
      copyText(text, 'Shopping list copied to clipboard.');
    });

    dom.clearCheckedShoppingBtn.addEventListener('click', () => {
      state.shopping = state.shopping.filter((i) => !i.checked);
      saveShoppingList();
      syncNavBadges();
      renderShoppingList();
    });

    dom.clearAllShoppingBtn.addEventListener('click', () => {
      state.shopping = [];
      saveShoppingList();
      syncNavBadges();
      renderShoppingList();
      showToast('Shopping list cleared.');
    });

    // Timer widget controls
    dom.timerToggleBtn.addEventListener('click', () => {
      if (state.timer.running) {
        stopTimerInterval();
        updateTimerUI();
      } else {
        resumeTimer();
      }
    });

    dom.timerResetBtn.addEventListener('click', () => {
      stopTimerInterval();
      state.timer.remainingSeconds = state.timer.totalSeconds;
      updateTimerUI();
    });

    dom.timerCloseBtn.addEventListener('click', () => {
      stopTimerInterval();
      dom.timerWidget.hidden = true;
    });

    // System preference listener (keeps radios accurate in system mode)
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if (getStoredTheme() === 'system') applyTheme('system');
    });
  }

  /* ---------------- Init ---------------- */
  applyTheme(getStoredTheme());
  installDialogLightDismissFallback();
  populateCuisineSelect();
  renderShoppingList();
  renderDiscoveryShowcase();
  renderRecipes();
  bindEvents();
  initScrollRevealAndBackToTop();
})();
