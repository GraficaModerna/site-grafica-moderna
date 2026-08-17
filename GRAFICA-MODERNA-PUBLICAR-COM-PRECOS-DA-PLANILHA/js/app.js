(() => {
  "use strict";

  const config = window.SITE_CONFIG || {};
  const allProducts = Array.isArray(window.PRODUTOS) ? window.PRODUTOS.filter((item) => item && item.ativo !== false) : [];

  const state = {
    search: "",
    category: "Todos",
    sort: "destaque",
    currentProduct: null,
    currentPrice: null,
    currentPriceKnown: false,
    heroIndex: 0,
    heroTimer: null,
    lastFocused: null,
    cart: loadCart()
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    applyBusinessConfig();
    renderHero();
    renderNavigation();
    renderCategoryCards();
    renderCategoryFilters();
    renderProducts();
    renderCart();
    bindGlobalEvents();
    handleDemoNotice();
  }

  function applyBusinessConfig() {
    const company = config.empresa || {};
    const catalog = config.catalogo || {};
    const phone = company.telefoneExibicao || company.whatsapp || "";
    const email = company.email || "";
    const location = company.cidade || "";
    const whatsappText = encodeURIComponent(`Olá, ${company.nome || "Gráfica Moderna"}! Gostaria de solicitar um orçamento.`);
    const whatsappUrl = company.whatsapp ? `https://wa.me/${digitsOnly(company.whatsapp)}?text=${whatsappText}` : "#";

    $$('[data-whatsapp-link]').forEach((link) => link.setAttribute("href", whatsappUrl));
    $$('[data-phone-display]').forEach((element) => { element.textContent = phone; });
    $$('[data-email-display]').forEach((element) => { element.textContent = email; });
    $$('[data-email-link]').forEach((link) => link.setAttribute("href", email ? `mailto:${email}` : "#"));
    $$('[data-location-display]').forEach((element) => { element.textContent = location; });
    $$('[data-current-year]').forEach((element) => { element.textContent = String(new Date().getFullYear()); });

    if (company.nome) document.title = `${company.nome} | Impressos e Comunicação Visual`;
    document.documentElement.lang = "pt-BR";

    if (catalog.mostrarPrecos === false) {
      document.body.classList.add("prices-hidden");
    }
  }

  function handleDemoNotice() {
    const notice = $('[data-dismiss-demo]')?.closest('.demo-notice');
    if (!notice || !config.modoDemonstracao) return;
    const dismissed = sessionStorage.getItem("gm-demo-dismissed") === "1";
    notice.hidden = dismissed;
    $('[data-dismiss-demo]')?.addEventListener("click", () => {
      notice.hidden = true;
      sessionStorage.setItem("gm-demo-dismissed", "1");
    });
  }

  function bindGlobalEvents() {
    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleKeydown);

    $('[data-search-form]')?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $('[data-search-input]');
      state.search = input ? input.value.trim() : "";
      hideSearchSuggestions();
      renderProducts();
      scrollToProducts();
    });

    $('[data-search-input]')?.addEventListener("input", (event) => {
      state.search = event.target.value.trim();
      renderSearchSuggestions(state.search);
      renderProducts();
    });

    $('[data-mobile-search-form]')?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $('[data-mobile-search-input]');
      state.search = input ? input.value.trim() : "";
      const desktopInput = $('[data-search-input]');
      if (desktopInput) desktopInput.value = state.search;
      renderProducts();
      closeMobileMenu();
      scrollToProducts();
    });

    $('[data-sort-select]')?.addEventListener("change", (event) => {
      state.sort = event.target.value;
      renderProducts();
    });

    $('[data-product-form]')?.addEventListener("input", updateModalPrice);
    $('[data-product-form]')?.addEventListener("change", (event) => {
      if (event.target?.name === "variacao") {
        renderQuantityPrices(state.currentProduct);
        renderM2Calculator(state.currentProduct);
        renderTierCalculator(state.currentProduct);
        renderArtOptions(state.currentProduct);
      }
      updateModalPrice();
    });
    $('[data-product-form]')?.addEventListener("submit", addCurrentProductToCart);

    $('[data-contact-form]')?.addEventListener("submit", sendContactMessage);
    $('[data-checkout-whatsapp]')?.addEventListener("click", checkoutWhatsApp);
    $('[data-clear-cart]')?.addEventListener("click", clearCart);
  }

  function handleDocumentClick(event) {
    const target = event.target;
    const productButton = target.closest('[data-product-id]');
    if (productButton) {
      const id = productButton.getAttribute('data-product-id');
      const action = productButton.getAttribute('data-product-action');
      if (action === "filter") {
        setCategory(productButton.getAttribute('data-category') || "Todos");
      } else if (id) {
        openProduct(id);
      }
      return;
    }

    const categoryButton = target.closest('[data-category-filter]');
    if (categoryButton) {
      setCategory(categoryButton.getAttribute('data-category-filter') || "Todos");
      return;
    }

    const openCategory = target.closest('[data-open-category]');
    if (openCategory) {
      setCategory(openCategory.getAttribute('data-open-category') || "Todos");
      closeMegaMenu();
      closeMobileMenu();
      scrollToProducts();
      return;
    }

    if (target.closest('[data-clear-filters]')) {
      state.search = "";
      state.category = "Todos";
      const searchInput = $('[data-search-input]');
      if (searchInput) searchInput.value = "";
      const mobileSearchInput = $('[data-mobile-search-input]');
      if (mobileSearchInput) mobileSearchInput.value = "";
      renderCategoryFilters();
      renderProducts();
      return;
    }

    if (target.closest('[data-toggle-mega]')) {
      toggleMegaMenu();
      return;
    }
    if (!target.closest('[data-mega-menu]') && !target.closest('[data-toggle-mega]')) closeMegaMenu();

    if (target.closest('[data-open-mobile-menu]')) { openMobileMenu(); return; }
    if (target.closest('[data-close-mobile-menu]')) { closeMobileMenu(); return; }
    if (target.closest('[data-toggle-mobile-categories]')) { toggleMobileCategories(); return; }

    if (target.closest('[data-open-cart]')) { openCart(); return; }
    if (target.closest('[data-close-cart]')) { closeCart(); return; }
    if (target.closest('[data-close-product-modal]')) { closeProductModal(); return; }

    const removeButton = target.closest('[data-remove-cart-item]');
    if (removeButton) {
      removeCartItem(removeButton.getAttribute('data-remove-cart-item'));
      return;
    }

    const suggestion = target.closest('[data-suggestion-id]');
    if (suggestion) {
      openProduct(suggestion.getAttribute('data-suggestion-id'));
      hideSearchSuggestions();
      return;
    }

    if (!target.closest('.header-search')) hideSearchSuggestions();
  }

  function handleKeydown(event) {
    if (event.key !== "Escape") return;
    closeMegaMenu();
    hideSearchSuggestions();
    closeProductModal();
    closeCart();
    closeMobileMenu();
  }

  function renderHero() {
    const track = $('[data-hero-track]');
    const dots = $('[data-hero-dots]');
    const banners = Array.isArray(config.banners) ? config.banners : [];
    if (!track || !dots || banners.length === 0) return;

    track.innerHTML = banners.map((banner, index) => `
      <article class="hero-slide ${index === 0 ? "is-active" : ""} ${banner.tema === "escuro" ? "hero-slide--dark" : ""}"
        style="background-image:url('${escapeAttribute(banner.imagem || "")}')" aria-hidden="${index === 0 ? "false" : "true"}">
        <div class="hero-slide__content">
          <div>
            <span class="hero-slide__eyebrow">${escapeHtml(banner.etiqueta || "")}</span>
            ${index === 0 ? `<h1>${escapeHtml(banner.titulo || "")}</h1>` : `<h2>${escapeHtml(banner.titulo || "")}</h2>`}
            <p>${escapeHtml(banner.texto || "")}</p>
            <div class="hero-slide__actions">
              <a class="button button--primary" href="${escapeAttribute(banner.destino || "#produtos")}">${escapeHtml(banner.botao || "Confira")}</a>
              <a class="button ${banner.tema === "escuro" ? "button--secondary" : "button--dark"}" data-whatsapp-link href="#" target="_blank" rel="noopener">Falar pelo WhatsApp</a>
            </div>
          </div>
        </div>
      </article>
    `).join("");

    dots.innerHTML = banners.map((_, index) => `<button type="button" class="${index === 0 ? "is-active" : ""}" data-hero-index="${index}" aria-label="Ir para o banner ${index + 1}"></button>`).join("");
    applyBusinessConfig();

    $('[data-hero-prev]')?.addEventListener("click", () => showHero(state.heroIndex - 1));
    $('[data-hero-next]')?.addEventListener("click", () => showHero(state.heroIndex + 1));
    $$('[data-hero-index]').forEach((button) => button.addEventListener("click", () => showHero(Number(button.dataset.heroIndex))));

    const hero = $('.hero');
    hero?.addEventListener("mouseenter", stopHeroTimer);
    hero?.addEventListener("mouseleave", startHeroTimer);
    startHeroTimer();
  }

  function showHero(index) {
    const slides = $$('.hero-slide');
    const dots = $$('[data-hero-index]');
    if (!slides.length) return;
    state.heroIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, itemIndex) => {
      const active = itemIndex === state.heroIndex;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    dots.forEach((dot, itemIndex) => dot.classList.toggle('is-active', itemIndex === state.heroIndex));
    restartHeroTimer();
  }

  function startHeroTimer() {
    stopHeroTimer();
    if ((config.banners || []).length > 1) state.heroTimer = window.setInterval(() => showHero(state.heroIndex + 1), 6500);
  }
  function stopHeroTimer() { if (state.heroTimer) window.clearInterval(state.heroTimer); state.heroTimer = null; }
  function restartHeroTimer() { startHeroTimer(); }

  function renderNavigation() {
    const groups = groupProductsByCategory();
    const mega = $('[data-mega-menu-content]');
    const mobile = $('[data-mobile-categories]');
    const markup = Object.entries(groups).map(([category, products]) => `
      <div class="mega-menu__column">
        <h3>${escapeHtml(category)}</h3>
        ${products.slice(0, 8).map((product) => `<button type="button" data-product-id="${escapeAttribute(product.id)}">${escapeHtml(product.nome)}</button>`).join("")}
        <button type="button" data-open-category="${escapeAttribute(category)}"><strong>Ver todos →</strong></button>
      </div>
    `).join("");
    if (mega) mega.innerHTML = markup;
    if (mobile) {
      mobile.innerHTML = Object.keys(groups).map((category) => `<button type="button" data-open-category="${escapeAttribute(category)}">${escapeHtml(category)}</button>`).join("");
    }
  }

  function renderCategoryCards() {
    const container = $('[data-category-cards]');
    if (!container) return;
    const configured = Array.isArray(config.categoriasDestaque) ? config.categoriasDestaque : [];
    const actualCategories = unique(allProducts.map((product) => product.categoria));
    const categories = configured.filter((item) => actualCategories.includes(item.nome)).slice(0, 5);
    const fallback = actualCategories.slice(0, 5).map((name) => ({ nome: name, icone: "▦", texto: "Veja os produtos desta categoria" }));
    const items = categories.length ? categories : fallback;

    container.innerHTML = items.map((item) => {
      const count = allProducts.filter((product) => product.categoria === item.nome).length;
      return `
        <button class="category-card" type="button" data-open-category="${escapeAttribute(item.nome)}">
          <span class="category-card__icon" aria-hidden="true">${escapeHtml(item.icone || "▦")}</span>
          <span>
            <strong>${escapeHtml(item.nome)}</strong>
            <span>${escapeHtml(item.texto || "")}</span>
          </span>
          <b>${count} ${count === 1 ? "produto" : "produtos"} →</b>
        </button>
      `;
    }).join("");
  }

  function renderCategoryFilters() {
    const container = $('[data-category-filters]');
    if (!container) return;
    const categories = ["Todos", ...unique(allProducts.map((product) => product.categoria))];
    container.innerHTML = categories.map((category) => `
      <button class="category-filter ${state.category === category ? "is-active" : ""}" type="button" data-category-filter="${escapeAttribute(category)}">
        ${escapeHtml(category)}
      </button>
    `).join("");
  }

  function setCategory(category) {
    state.category = category || "Todos";
    renderCategoryFilters();
    renderProducts();
  }

  function getFilteredProducts() {
    const term = normalizeText(state.search);
    let products = allProducts.filter((product) => {
      const categoryMatch = state.category === "Todos" || product.categoria === state.category;
      if (!categoryMatch) return false;
      if (!term) return true;
      const variationTerms = normalizeVariations(product.variacoes).map((item) => item.nome).join(" ");
      const haystack = normalizeText([product.nome, product.categoria, product.subcategoria, product.descricao, product.observacao, variationTerms].join(" "));
      return haystack.includes(term);
    });

    products = [...products].sort((a, b) => {
      if (state.sort === "nome") return a.nome.localeCompare(b.nome, "pt-BR");
      if (state.sort === "menor-preco") return getStartingPrice(a) - getStartingPrice(b);
      if (state.sort === "maior-preco") return getStartingPrice(b) - getStartingPrice(a);
      return Number(Boolean(b.destaque)) - Number(Boolean(a.destaque)) || a.nome.localeCompare(b.nome, "pt-BR");
    });
    return products;
  }

  function renderProducts() {
    const grid = $('[data-product-grid]');
    const count = $('[data-results-count]');
    const empty = $('[data-empty-state]');
    if (!grid) return;

    const products = getFilteredProducts();
    if (count) count.textContent = String(products.length);
    grid.hidden = products.length === 0;
    if (empty) empty.hidden = products.length !== 0;

    grid.innerHTML = products.map((product) => {
      const price = productCardPrice(product);
      return `
        <article class="product-card">
          <button class="product-card__media" type="button" data-product-id="${escapeAttribute(product.id)}" aria-label="Configurar ${escapeAttribute(product.nome)}">
            <img src="${escapeAttribute(product.imagem || "assets/produtos/placeholder.svg")}" alt="${escapeAttribute(product.nome)}" loading="lazy">
            ${product.destaque ? '<span class="product-card__badge">Destaque</span>' : ''}
          </button>
          <div class="product-card__content">
            <span class="product-card__category">${escapeHtml(product.categoria || "Produto")}</span>
            <h3>${escapeHtml(product.nome)}</h3>
            <p>${escapeHtml(product.descricao || "")}</p>
            <div class="product-card__meta">
              <div class="product-card__price"><span>${escapeHtml(price.label)}</span><strong>${escapeHtml(price.value)}</strong></div>
              <div class="product-card__deadline">${escapeHtml(shortDeadline(product.prazo))}</div>
            </div>
            <button class="button button--primary product-card__button" type="button" data-product-id="${escapeAttribute(product.id)}">Configurar produto</button>
          </div>
        </article>
      `;
    }).join("");

    addImageFallbacks(grid);
  }

  function renderSearchSuggestions(term) {
    const box = $('[data-search-suggestions]');
    if (!box) return;
    const normalized = normalizeText(term);
    if (normalized.length < 2) { hideSearchSuggestions(); return; }
    const matches = allProducts.filter((product) => {
      const variationTerms = normalizeVariations(product.variacoes).map((item) => item.nome).join(" ");
      return normalizeText(`${product.nome} ${product.categoria} ${product.descricao || ""} ${product.observacao || ""} ${variationTerms}`).includes(normalized);
    }).slice(0, 6);
    if (!matches.length) { hideSearchSuggestions(); return; }
    box.innerHTML = matches.map((product) => {
      const price = productCardPrice(product);
      return `
        <button type="button" data-suggestion-id="${escapeAttribute(product.id)}">
          <img src="${escapeAttribute(product.imagem || "assets/produtos/placeholder.svg")}" alt="">
          <span><strong>${escapeHtml(product.nome)}</strong><span>${escapeHtml(product.categoria)}</span></span>
          <b>${escapeHtml(price.value)}</b>
        </button>
      `;
    }).join("");
    box.hidden = false;
    addImageFallbacks(box);
  }

  function hideSearchSuggestions() {
    const box = $('[data-search-suggestions]');
    if (box) box.hidden = true;
  }

  function openProduct(id) {
    const product = allProducts.find((item) => item.id === id);
    if (!product) return;
    state.currentProduct = product;
    state.currentPrice = null;
    state.currentPriceKnown = false;
    state.lastFocused = document.activeElement;

    $('[data-modal-image]').src = product.imagem || "assets/produtos/placeholder.svg";
    $('[data-modal-image]').alt = product.nome;
    $('[data-modal-title]').textContent = product.nome;
    $('[data-modal-description]').textContent = [product.descricao, product.observacao].filter(Boolean).join(" ");
    $('[data-modal-category]').textContent = product.categoria || "Produto";
    $('[data-modal-subcategory]').textContent = product.subcategoria || product.categoria || "Produto";
    $('[data-modal-deadline]').textContent = product.prazo || "";

    renderConfigFields(product);
    renderQuantityPrices(product);
    renderM2Calculator(product);
    renderTierCalculator(product);
    renderArtOptions(product);

    const form = $('[data-product-form]');
    if (form) {
      const art = form.elements.arte;
      if (art) art.value = "Já tenho a arte pronta";
      const obs = form.elements.observacao;
      if (obs) obs.value = "";
    }

    updateModalPrice();
    const modal = $('[data-product-modal]');
    modal.setAttribute('aria-hidden', 'false');
    lockBody();
    window.setTimeout(() => $('.modal__close')?.focus(), 50);
    addImageFallbacks(modal);
  }

  function renderConfigFields(product) {
    const container = $('[data-config-fields]');
    if (!container) return;

    const variations = normalizeVariations(product.variacoes);
    const variationField = variations.length ? `
      <label>${escapeHtml(product.rotuloVariacao || "Opção")}
        <select name="variacao">
          ${variations.map((variation, index) => `<option value="${index}">${escapeHtml(variation.nome)}</option>`).join("")}
        </select>
      </label>
    ` : "";

    const fields = [
      ["materiais", "Material"],
      ["tamanhos", "Tamanho"],
      ["impressoes", "Impressão"],
      ["acabamentos", "Acabamento"]
    ];
    const defaultMode = variations[0]?.modoPreco || product.modoPreco;

    container.innerHTML = variationField + fields.map(([key, label]) => {
      const options = normalizeOptions(product.opcoes?.[key]);
      if (!options.length) return "";
      return `
        <label>${label}
          <select name="${key}">
            ${options.map((option, index) => `<option value="${index}">${escapeHtml(option.nome)}${formatOptionAdjustment(option, defaultMode)}</option>`).join("")}
          </select>
        </label>
      `;
    }).join("");
  }

  function renderArtOptions(product) {
    const form = $('[data-product-form]');
    const art = form?.elements?.arte;
    if (!art || !product) return;

    const model = resolvePriceModel(product, form);
    const own = art.options[0];
    const create = art.options[1];
    const adjust = art.options[2];

    if (own) {
      own.textContent = model.arteInclusa
        ? "Já tenho a arte / arte inclusa"
        : "Já tenho a arte pronta";
    }
    if (create) {
      create.textContent = Number(model.precoArte || 0) > 0
        ? `Preciso da criação da arte (+${formatCurrency(model.precoArte)})`
        : "Preciso da criação da arte";
    }
    if (adjust) adjust.textContent = "Preciso ajustar a arte";
  }

  function renderQuantityPrices(product) {
    const container = $('[data-quantity-prices]');
    const form = $('[data-product-form]');
    if (!container || !product) return;
    const model = resolvePriceModel(product, form);
    const prices = Array.isArray(model.precosQuantidade) ? model.precosQuantidade : [];
    if (model.mode !== "tabela" || prices.length === 0) {
      container.hidden = true;
      container.innerHTML = "";
      return;
    }
    container.hidden = false;
    container.innerHTML = `
      <h3>Quantidade</h3>
      <div class="quantity-options">
        ${prices.map((item, index) => `
          <div class="quantity-option">
            <input type="radio" id="quantity-${index}" name="quantidade_tabela" value="${index}" ${index === 0 ? "checked" : ""}>
            <label for="quantity-${index}"><span>${escapeHtml(formatQuantityLabel(item))}</span><b>${formatCurrency(item.preco)}</b></label>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderM2Calculator(product) {
    const calculator = $('[data-m2-calculator]');
    const form = $('[data-product-form]');
    if (!calculator || !product) return;
    const model = resolvePriceModel(product, form);
    calculator.hidden = model.mode !== "m2";
    if (model.mode === "m2" && form) {
      form.elements.largura.value = model.larguraPadrao || 100;
      form.elements.altura.value = model.alturaPadrao || 100;
      form.elements.quantidade_m2.value = 1;
    }
  }

  function renderTierCalculator(product) {
    const calculator = $('[data-tier-calculator]');
    const form = $('[data-product-form]');
    if (!calculator || !product) return;
    const model = resolvePriceModel(product, form);
    calculator.hidden = model.mode !== "faixa";
    if (model.mode === "faixa" && form) {
      const tiers = normalizePriceTiers(model.faixasPreco);
      const minimum = Math.max(1, Number(tiers[0]?.min || 1));
      const input = form.elements.quantidade_faixa;
      if (input) {
        input.min = String(minimum);
        input.value = String(model.quantidadePadrao || minimum);
      }
    }
  }

  function updateModalPrice() {
    const product = state.currentProduct;
    const form = $('[data-product-form]');
    const priceNode = $('[data-modal-price]');
    const labelNode = $('[data-price-label]');
    const m2NoteNode = $('[data-m2-note]');
    const tierNoteNode = $('[data-tier-note]');
    if (!product || !form || !priceNode) return;

    if (m2NoteNode) m2NoteNode.textContent = "";
    if (tierNoteNode) tierNoteNode.textContent = "";

    const model = resolvePriceModel(product, form);
    if (model.mode === "orcamento" || config.catalogo?.mostrarPrecos === false) {
      state.currentPrice = null;
      state.currentPriceKnown = false;
      priceNode.textContent = "Solicitar orçamento";
      if (labelNode) labelNode.textContent = "Valor";
      return;
    }

    const modifiers = getSelectedModifiers(product, form);
    let total = 0;

    if (model.mode === "tabela") {
      const selected = form.elements.quantidade_tabela;
      const index = selected ? Number(selected.value) : 0;
      const item = model.precosQuantidade?.[index] || model.precosQuantidade?.[0];
      const base = Number(item?.preco || 0);
      const quantity = positiveNumber(item?.quantidade, 0);
      total = base * (1 + modifiers.percentual / 100) + modifiers.fixo + modifiers.porUnidade * quantity;
      if (labelNode) labelNode.textContent = "Valor estimado";
    } else if (model.mode === "m2") {
      const width = positiveNumber(form.elements.largura?.value, 0);
      const height = positiveNumber(form.elements.altura?.value, 0);
      const quantity = Math.max(1, positiveNumber(form.elements.quantidade_m2?.value, 1));
      const area = (width / 100) * (height / 100) * quantity;
      const baseRate = Number(model.precoM2 || 0);
      const rate = baseRate * (1 + modifiers.percentual / 100) + modifiers.fixo;
      total = area * rate + modifiers.porUnidade * quantity;
      if (model.precoMinimo) total = Math.max(total, Number(model.precoMinimo));
      if (labelNode) labelNode.textContent = "Valor estimado";
      if (m2NoteNode) m2NoteNode.textContent = `${formatDecimal(area)} m² × ${formatCurrency(rate)}/m²${model.precoMinimo ? ` • mínimo ${formatCurrency(model.precoMinimo)}` : ""}`;
    } else if (model.mode === "faixa") {
      const quantity = Math.max(1, Math.floor(positiveNumber(form.elements.quantidade_faixa?.value, 1)));
      const tier = findPriceTier(model.faixasPreco, quantity);
      if (!tier) {
        state.currentPrice = null;
        state.currentPriceKnown = false;
        priceNode.textContent = "Solicitar orçamento";
        if (labelNode) labelNode.textContent = "Valor";
        if (tierNoteNode) tierNoteNode.textContent = "Quantidade fora das faixas cadastradas na planilha.";
        return;
      }
      const unitPrice = Number(tier.precoUnitario || 0) * (1 + modifiers.percentual / 100) + modifiers.porUnidade;
      total = quantity * unitPrice + modifiers.fixo;
      if (labelNode) labelNode.textContent = "Valor estimado";
      if (tierNoteNode) tierNoteNode.textContent = `${formatNumber(quantity)} un × ${formatCurrency(unitPrice)}/un`;
    }

    const artChoice = form.elements.arte?.value || "";
    const artFee = artChoice === "Preciso da criação da arte"
      ? Number(model.precoArte || 0)
      : 0;
    total += artFee;

    if (artFee > 0) {
      const artText = `Criação de arte: +${formatCurrency(artFee)}`;
      if (model.mode === "m2" && m2NoteNode) {
        m2NoteNode.textContent = [m2NoteNode.textContent, artText].filter(Boolean).join(" • ");
      } else if (model.mode === "faixa" && tierNoteNode) {
        tierNoteNode.textContent = [tierNoteNode.textContent, artText].filter(Boolean).join(" • ");
      }
    }

    state.currentPrice = roundMoney(total);
    state.currentPriceKnown = Number.isFinite(total) && total > 0;
    priceNode.textContent = state.currentPriceKnown ? formatCurrency(state.currentPrice) : "Solicitar orçamento";
  }

  function getSelectedModifiers(product, form) {
    return ["materiais", "tamanhos", "impressoes", "acabamentos"].reduce((result, key) => {
      const field = form.elements[key];
      if (!field) return result;
      const options = normalizeOptions(product.opcoes?.[key]);
      const selected = options[Number(field.value)] || options[0];
      result.fixo += Number(selected?.adicional || 0);
      result.percentual += Number(selected?.percentual || 0);
      result.porUnidade += Number(selected?.adicionalPorUnidade || 0);
      return result;
    }, { fixo: 0, percentual: 0, porUnidade: 0 });
  }

  function getSelectedVariation(product, form) {
    const variations = normalizeVariations(product?.variacoes);
    if (!variations.length) return null;
    const field = form?.elements?.variacao;
    const index = field ? Number(field.value) : 0;
    return variations[index] || variations[0];
  }

  function resolvePriceModel(product, form) {
    const variation = getSelectedVariation(product, form);
    return {
      variation,
      mode: variation?.modoPreco || product.modoPreco,
      precosQuantidade: variation?.precosQuantidade ?? product.precosQuantidade ?? [],
      faixasPreco: variation?.faixasPreco ?? product.faixasPreco ?? [],
      precoM2: variation?.precoM2 ?? product.precoM2,
      precoMinimo: variation?.precoMinimo ?? product.precoMinimo,
      larguraPadrao: variation?.larguraPadrao ?? product.larguraPadrao,
      alturaPadrao: variation?.alturaPadrao ?? product.alturaPadrao,
      quantidadePadrao: variation?.quantidadePadrao ?? product.quantidadePadrao,
      precoArte: variation?.precoArte ?? product.precoArte ?? 0,
      arteInclusa: variation?.arteInclusa ?? product.arteInclusa ?? false
    };
  }

  function findPriceTier(tiers, quantity) {
    return normalizePriceTiers(tiers).find((tier) => {
      const minimum = Number(tier.min || 1);
      const maximum = tier.max == null ? Number.POSITIVE_INFINITY : Number(tier.max);
      return quantity >= minimum && quantity <= maximum;
    }) || null;
  }

  function addCurrentProductToCart(event) {
    event.preventDefault();
    const product = state.currentProduct;
    const form = event.currentTarget;
    if (!product || !form) return;

    const specs = {};
    const variation = getSelectedVariation(product, form);
    const model = resolvePriceModel(product, form);
    if (variation?.nome) specs[product.rotuloVariacao || "Opção"] = variation.nome;

    [
      ["materiais", "Material"],
      ["tamanhos", "Tamanho"],
      ["impressoes", "Impressão"],
      ["acabamentos", "Acabamento"]
    ].forEach(([key, label]) => {
      const field = form.elements[key];
      if (!field) return;
      const option = normalizeOptions(product.opcoes?.[key])[Number(field.value)];
      if (option?.nome) specs[label] = option.nome;
    });

    let quantityLabel = "A definir";
    if (model.mode === "tabela") {
      const selectedIndex = Number(form.elements.quantidade_tabela?.value || 0);
      const selected = model.precosQuantidade?.[selectedIndex];
      quantityLabel = selected ? `${formatQuantityLabel(selected)}` : "A definir";
    } else if (model.mode === "m2") {
      const width = positiveNumber(form.elements.largura?.value, 0);
      const height = positiveNumber(form.elements.altura?.value, 0);
      const quantity = Math.max(1, positiveNumber(form.elements.quantidade_m2?.value, 1));
      const area = (width / 100) * (height / 100) * quantity;
      quantityLabel = `${formatDecimal(width)} × ${formatDecimal(height)} cm • ${formatNumber(quantity)} ${quantity === 1 ? "unidade" : "unidades"} • ${formatDecimal(area)} m²`;
    } else if (model.mode === "faixa") {
      const quantity = Math.max(1, Math.floor(positiveNumber(form.elements.quantidade_faixa?.value, 1)));
      quantityLabel = `${formatNumber(quantity)} ${quantity === 1 ? "unidade" : "unidades"}`;
    } else {
      quantityLabel = specs.Tamanho || "Quantidade/medida a definir";
    }

    specs.Arte = form.elements.arte?.value || "Não informado";
    const observation = form.elements.observacao?.value?.trim();
    if (observation) specs.Observação = observation;

    const item = {
      key: createId(),
      productId: product.id,
      nome: product.nome,
      categoria: product.categoria,
      imagem: product.imagem || "assets/produtos/placeholder.svg",
      quantidade: quantityLabel,
      specs,
      preco: state.currentPriceKnown ? state.currentPrice : null,
      prazo: product.prazo || ""
    };

    state.cart.push(item);
    saveCart();
    renderCart();
    closeProductModal();
    showToast(`${product.nome} foi adicionado ao pedido.`);
    window.setTimeout(openCart, 220);
  }


  function renderCart() {
    const itemsContainer = $('[data-cart-items]');
    const empty = $('[data-cart-empty]');
    const footer = $('[data-cart-footer]');
    const totalNode = $('[data-cart-total]');
    const count = state.cart.length;
    $$('[data-cart-count]').forEach((node) => { node.textContent = String(count); });
    if (!itemsContainer || !empty || !footer) return;

    itemsContainer.hidden = count === 0;
    empty.hidden = count !== 0;
    footer.hidden = count === 0;

    itemsContainer.innerHTML = state.cart.map((item) => {
      const lines = Object.entries(item.specs || {}).map(([label, value]) => `${label}: ${value}`).join("\n");
      return `
        <article class="cart-item">
          <img src="${escapeAttribute(item.imagem)}" alt="${escapeAttribute(item.nome)}">
          <div>
            <h3>${escapeHtml(item.nome)}</h3>
            <p>Quantidade: ${escapeHtml(item.quantidade)}\n${escapeHtml(lines)}</p>
            <div class="cart-item__price">${item.preco != null ? formatCurrency(item.preco) : "Sob consulta"}</div>
          </div>
          <button class="cart-item__remove" type="button" data-remove-cart-item="${escapeAttribute(item.key)}" aria-label="Remover ${escapeAttribute(item.nome)}">×</button>
        </article>
      `;
    }).join("");
    addImageFallbacks(itemsContainer);

    if (totalNode) totalNode.textContent = cartTotalLabel();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((item) => item.key !== key);
    saveCart();
    renderCart();
    showToast("Item removido do pedido.");
  }

  function clearCart() {
    if (!state.cart.length) return;
    const confirmed = window.confirm("Deseja realmente limpar todo o pedido?");
    if (!confirmed) return;
    state.cart = [];
    saveCart();
    renderCart();
  }

  function checkoutWhatsApp() {
    if (!state.cart.length) return;
    const company = config.empresa || {};
    if (!company.whatsapp) {
      showToast("Cadastre o número do WhatsApp em js/config.js.");
      return;
    }
    const customerName = $('[data-checkout-name]')?.value.trim() || "Não informado";
    const customerCompany = $('[data-checkout-company]')?.value.trim() || "Não informado";
    const lines = [];
    lines.push(config.catalogo?.mensagemInicial || `Olá, ${company.nome || "Gráfica Moderna"}! Gostaria de solicitar este orçamento:`);
    lines.push("");
    lines.push(`*Cliente:* ${customerName}`);
    lines.push(`*Empresa/órgão:* ${customerCompany}`);
    lines.push("");

    state.cart.forEach((item, index) => {
      lines.push(`*${index + 1} — ${item.nome}*`);
      lines.push(`Quantidade/medida: ${item.quantidade}`);
      Object.entries(item.specs || {}).forEach(([label, value]) => lines.push(`${label}: ${value}`));
      lines.push(`Valor informado no site: ${item.preco != null ? formatCurrency(item.preco) : "sob consulta"}`);
      if (item.prazo) lines.push(`Prazo indicativo: ${item.prazo}`);
      lines.push("");
    });

    lines.push(`*Total estimado:* ${cartTotalLabel()}`);
    lines.push(config.catalogo?.observacaoPreco || "Valores sujeitos à conferência.");
    lines.push("");
    lines.push(config.catalogo?.mensagemFinal || "Por favor, confirme disponibilidade, valor final e prazo.");

    openWhatsApp(lines.join("\n"));
  }

  function sendContactMessage(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const company = config.empresa || {};
    const lines = [
      `Olá, ${company.nome || "Gráfica Moderna"}! Gostaria de solicitar um orçamento.`,
      "",
      `*Nome:* ${data.get("nome") || "Não informado"}`,
      `*Empresa/órgão:* ${data.get("empresa") || "Não informado"}`,
      `*Necessidade:* ${data.get("mensagem") || "Não informado"}`
    ];
    openWhatsApp(lines.join("\n"));
  }

  function openWhatsApp(message) {
    const number = digitsOnly(config.empresa?.whatsapp || "");
    if (!number) { showToast("Cadastre o WhatsApp em js/config.js."); return; }
    const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function openCart() {
    state.lastFocused = document.activeElement;
    const drawer = $('[data-cart-drawer]');
    drawer?.setAttribute('aria-hidden', 'false');
    $$('[data-open-cart]').forEach((button) => button.setAttribute('aria-expanded', 'true'));
    lockBody();
    window.setTimeout(() => $('.cart-drawer__header .icon-button')?.focus(), 30);
  }

  function closeCart() {
    const drawer = $('[data-cart-drawer]');
    if (!drawer || drawer.getAttribute('aria-hidden') === 'true') return;
    drawer.setAttribute('aria-hidden', 'true');
    $$('[data-open-cart]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
    unlockBodyIfPossible();
    restoreFocus();
  }

  function closeProductModal() {
    const modal = $('[data-product-modal]');
    if (!modal || modal.getAttribute('aria-hidden') === 'true') return;
    modal.setAttribute('aria-hidden', 'true');
    state.currentProduct = null;
    unlockBodyIfPossible();
    restoreFocus();
  }

  function toggleMegaMenu() {
    const menu = $('[data-mega-menu]');
    const button = $('[data-toggle-mega]');
    if (!menu || !button) return;
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    button.setAttribute('aria-expanded', String(willOpen));
  }

  function closeMegaMenu() {
    const menu = $('[data-mega-menu]');
    const button = $('[data-toggle-mega]');
    if (menu) menu.hidden = true;
    if (button) button.setAttribute('aria-expanded', 'false');
  }

  function openMobileMenu() {
    const menu = $('[data-mobile-menu]');
    state.lastFocused = document.activeElement;
    menu?.setAttribute('aria-hidden', 'false');
    $('[data-open-mobile-menu]')?.setAttribute('aria-expanded', 'true');
    lockBody();
  }

  function closeMobileMenu() {
    const menu = $('[data-mobile-menu]');
    if (!menu || menu.getAttribute('aria-hidden') === 'true') return;
    menu.setAttribute('aria-hidden', 'true');
    $('[data-open-mobile-menu]')?.setAttribute('aria-expanded', 'false');
    unlockBodyIfPossible();
  }

  function toggleMobileCategories() {
    const list = $('[data-mobile-categories]');
    const button = $('[data-toggle-mobile-categories]');
    if (!list || !button) return;
    const open = list.hidden;
    list.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    const sign = $('span', button);
    if (sign) sign.textContent = open ? "−" : "+";
  }

  function groupProductsByCategory() {
    const grouped = {};
    allProducts.forEach((product) => {
      const category = product.categoria || "Outros";
      if (!grouped[category]) grouped[category] = [];
      grouped[category].push(product);
    });
    return grouped;
  }

  function productCardPrice(product) {
    if (config.catalogo?.mostrarPrecos === false) return { label: "Preço", value: "Sob consulta" };
    const candidates = getProductPriceCandidates(product);
    if (!candidates.length) return { label: "Preço", value: "Sob consulta" };
    const price = Math.min(...candidates.map((item) => item.value));
    const units = new Set(candidates.map((item) => item.unit));
    if (units.size === 1 && units.has("m2")) return { label: "A partir de", value: `${formatCurrency(price)}/m²` };
    if (units.size === 1 && units.has("un")) return { label: "A partir de", value: `${formatCurrency(price)}/un` };
    return { label: "A partir de", value: formatCurrency(price) };
  }

  function getStartingPrice(product) {
    const candidates = getProductPriceCandidates(product);
    return candidates.length ? Math.min(...candidates.map((item) => item.value)) : Number.POSITIVE_INFINITY;
  }

  function getProductPriceCandidates(product) {
    const variations = normalizeVariations(product.variacoes);
    const sources = variations.length ? variations : [null];
    const candidates = [];

    sources.forEach((variation) => {
      const mode = variation?.modoPreco || product.modoPreco;
      if (mode === "tabela") {
        const prices = variation?.precosQuantidade ?? product.precosQuantidade ?? [];
        prices.forEach((item) => {
          const value = Number(item?.preco);
          if (Number.isFinite(value) && value > 0) candidates.push({ value, unit: "total" });
        });
      } else if (mode === "m2") {
        const value = Number(variation?.precoM2 ?? product.precoM2);
        if (Number.isFinite(value) && value > 0) candidates.push({ value, unit: "m2" });
      } else if (mode === "faixa") {
        const tiers = normalizePriceTiers(variation?.faixasPreco ?? product.faixasPreco);
        tiers.forEach((tier) => {
          const value = Number(tier?.precoUnitario);
          if (Number.isFinite(value) && value > 0) candidates.push({ value, unit: "un" });
        });
      }
    });

    return candidates;
  }


  function cartTotalLabel() {
    const known = state.cart.filter((item) => item.preco != null);
    const unknownCount = state.cart.length - known.length;
    const total = known.reduce((sum, item) => sum + Number(item.preco || 0), 0);
    if (known.length === 0) return "Sob consulta";
    if (unknownCount > 0) return `${formatCurrency(total)} + ${unknownCount} ${unknownCount === 1 ? "item sob consulta" : "itens sob consulta"}`;
    return formatCurrency(total);
  }

  function formatCurrency(value) {
    const locale = config.catalogo?.locale || "pt-BR";
    const currency = config.catalogo?.moeda || "BRL";
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(Number(value || 0));
  }

  function formatNumber(value) { return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(Number(value || 0)); }
  function formatDecimal(value) { return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value || 0)); }
  function roundMoney(value) { return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100; }
  function positiveNumber(value, fallback = 0) { const number = Number(String(value ?? "").replace(",", ".")); return Number.isFinite(number) && number >= 0 ? number : fallback; }

  function normalizeOptions(options) {
    if (!Array.isArray(options)) return [];
    return options.map((option) => {
      if (typeof option === "string") return { nome: option, adicional: 0, percentual: 0, adicionalPorUnidade: 0 };
      return {
        nome: String(option?.nome || ""),
        adicional: Number(option?.adicional || 0),
        percentual: Number(option?.percentual || 0),
        adicionalPorUnidade: Number(option?.adicionalPorUnidade || 0)
      };
    }).filter((option) => option.nome);
  }

  function normalizeVariations(variations) {
    if (!Array.isArray(variations)) return [];
    return variations.filter((variation) => variation && String(variation.nome || "").trim());
  }

  function normalizePriceTiers(tiers) {
    if (!Array.isArray(tiers)) return [];
    return tiers.map((tier) => ({
      min: Math.max(1, Number(tier?.min || 1)),
      max: tier?.max == null ? null : Number(tier.max),
      precoUnitario: Number(tier?.precoUnitario || 0)
    })).filter((tier) => tier.precoUnitario > 0);
  }

  function formatQuantityLabel(item) {
    if (item?.rotulo) return String(item.rotulo);
    const quantity = Number(item?.quantidade || 0);
    return `${formatNumber(quantity)} ${quantity === 1 ? "unidade" : "unidades"}`;
  }

  function formatOptionAdjustment(option, mode) {
    const parts = [];
    if (option.percentual) {
      const sign = option.percentual > 0 ? "+" : "−";
      parts.push(`${sign}${formatDecimal(Math.abs(option.percentual))}%`);
    }
    if (option.adicionalPorUnidade) {
      const sign = option.adicionalPorUnidade > 0 ? "+" : "−";
      parts.push(`${sign}${formatCurrency(Math.abs(option.adicionalPorUnidade))}/un`);
    }
    if (option.adicional) {
      const sign = option.adicional > 0 ? "+" : "−";
      const suffix = mode === "m2" ? "/m²" : "";
      parts.push(`${sign}${formatCurrency(Math.abs(option.adicional))}${suffix}`);
    }
    return parts.length ? ` (${parts.join(" • ")})` : "";
  }

  function shortDeadline(text) {
    if (!text) return "Prazo a confirmar";
    return text.replace(/^Produção estimada:\s*/i, "");
  }

  function unique(values) { return [...new Set(values.filter(Boolean))]; }
  function digitsOnly(value) { return String(value || "").replace(/\D/g, ""); }
  function normalizeText(value) { return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
  function createId() { return (window.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(16).slice(2)}`); }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }
  function escapeAttribute(value) { return escapeHtml(value).replace(/`/g, "&#96;"); }

  function addImageFallbacks(root) {
    $$('img', root).forEach((image) => {
      if (image.dataset.fallbackBound) return;
      image.dataset.fallbackBound = "1";
      image.addEventListener('error', () => {
        image.src = 'assets/produtos/placeholder.svg';
      }, { once: true });
    });
  }

  function scrollToProducts() { $('#produtos')?.scrollIntoView({ behavior: "smooth", block: "start" }); }
  function lockBody() { document.body.classList.add('is-locked'); }
  function unlockBodyIfPossible() {
    const anyOpen = $('[data-product-modal]')?.getAttribute('aria-hidden') === 'false' || $('[data-cart-drawer]')?.getAttribute('aria-hidden') === 'false' || $('[data-mobile-menu]')?.getAttribute('aria-hidden') === 'false';
    if (!anyOpen) document.body.classList.remove('is-locked');
  }
  function restoreFocus() { if (state.lastFocused && typeof state.lastFocused.focus === "function") state.lastFocused.focus(); }

  function showToast(message) {
    const toast = $('[data-toast]');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => { toast.hidden = true; }, 2800);
  }

  function loadCart() {
    try {
      const data = JSON.parse(localStorage.getItem("gm-cart-v1") || "[]");
      return Array.isArray(data) ? data : [];
    } catch (_) {
      return [];
    }
  }
  function saveCart() {
    try { localStorage.setItem("gm-cart-v1", JSON.stringify(state.cart)); } catch (_) { /* armazenamento indisponível */ }
  }
})();
