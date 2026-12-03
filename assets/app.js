/* =========================================================
   K AI BIO — Wellness Capsule  |  UI interactions (demo)
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- Data ---------------- */
  var PRODUCTS = {
    standard: { id: 'standard', name: 'Wellness Capsule 스탠다드', short: '스탠다드', price: 13000000, vat: true, thumb: 'assets/detail-panel.jpg' },
    premium:  { id: 'premium',  name: 'Wellness Capsule 프리미엄 EMS 패키지', short: '프리미엄 EMS 패키지', price: 15000000, vat: true, thumb: 'assets/detail-panel.jpg' },
    rental:   { id: 'rental',   name: 'Wellness Capsule 렌탈 상담', short: '렌탈 상담', price: 0, rental: true, thumb: 'assets/detail-panel.jpg' }
  };
  var LEGACY_IDS = { buy: 'standard' };
  var MAX_QTY = 5;
  var STORAGE_KEY = 'kaibio_cart_v1';

  var state = {
    selected: 'standard',
    qty: 1,
    cart: [],
    checkoutItems: [],
    checkoutFromCart: false,
    lastFocus: null
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var KRW = function (n) { return Number(n).toLocaleString('ko-KR') + '원'; };
  var clamp = function (n, min, max) { return Math.min(max, Math.max(min, n)); };

  /* ---------------- Elements ---------------- */
  var header = $('#siteHeader');
  var menuBtn = $('#menuBtn');
  var mobileNav = $('#mobileNav');
  var cartBtn = $('#cartOpen');
  var cartBadge = $('#cartBadge');
  var drawer = $('#cartDrawer');
  var cartBody = $('#cartBody');
  var cartFootBtn = $('#cartCheckout');
  var scrim = $('#scrim');
  var modal = $('#checkoutModal');
  var checkoutFlow = $('#checkoutFlow');
  var orderComplete = $('#orderComplete');
  var panelShipping = $('#panelShipping');
  var panelPayment = $('#panelPayment');
  var orderSummary = $('#orderSummary');
  var modalTitle = $('#checkoutTitle');
  var toast = $('#toast');
  var toastText = $('#toastText');
  var mobileBuy = $('#mobileBuy');
  var mobilePrice = $('#mobilePrice');
  var mobileLabel = $('#mobileLabel');

  /* ---------------- Helpers ---------------- */
  var toastTimer;
  function showToast(msg) {
    toastText.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2400);
  }

  function openLayer(el, focusEl) {
    state.lastFocus = document.activeElement;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    scrim.classList.add('show');
    document.body.classList.add('locked');
    if (focusEl) setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 120);
  }

  function closeLayer(el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    if (!drawer.classList.contains('open') && !modal.classList.contains('open')) {
      scrim.classList.remove('show');
      document.body.classList.remove('locked');
    }
    if (state.lastFocus && document.contains(state.lastFocus)) {
      try { state.lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function anyOverlayOpen() {
    return drawer.classList.contains('open') || modal.classList.contains('open');
  }

  function syncScrim() {
    if (anyOverlayOpen()) {
      scrim.classList.add('show');
      document.body.classList.add('locked');
    } else {
      scrim.classList.remove('show');
      document.body.classList.remove('locked');
    }
  }

  function money(n) { return KRW(n); }

  /* ---------------- Cart storage ---------------- */
  function loadCart() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!Array.isArray(data)) return;
      state.cart = data.map(function (it) {
        if (!it) return null;
        var id = LEGACY_IDS[it.id] || it.id;
        if (!PRODUCTS[id] || !(Number(it.qty) > 0)) return null;
        return { id: id, qty: clamp(parseInt(it.qty, 10) || 1, 1, MAX_QTY) };
      }).filter(Boolean);
    } catch (e) { state.cart = []; }
  }

  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart)); } catch (e) {}
  }

  function cartCount() {
    return state.cart.reduce(function (s, it) { return s + it.qty; }, 0);
  }
  function cartSubtotal() {
    return state.cart.reduce(function (s, it) { return s + PRODUCTS[it.id].price * it.qty; }, 0);
  }

  /* ---------------- Badge & cart render ---------------- */
  function updateBadge() {
    var n = cartCount();
    cartBadge.textContent = n > 99 ? '99+' : String(n);
    cartBadge.classList.toggle('show', n > 0);
    $('#cartCountText').textContent = '(' + n + ')';
    $('#cartSubtotal').textContent = KRW(cartSubtotal());
    $('#cartTotal').textContent = KRW(cartSubtotal());
    cartFootBtn.disabled = state.cart.length === 0;
  }

  function renderCart() {
    if (!state.cart.length) {
      cartBody.innerHTML =
        '<div class="cart-empty">' +
          '<div class="circle"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 8h13l-1.2 12.2a1.4 1.4 0 0 1-1.4 1.3H8.1a1.4 1.4 0 0 1-1.4-1.3L5.5 8Z"/><path d="M8.8 8V6.2a3.2 3.2 0 0 1 6.4 0V8"/></svg></div>' +
          '<h4>장바구니가 비어 있습니다</h4>' +
          '<p>마음에 드는 패키지를 담아보세요.</p>' +
          '<button type="button" class="btn btn--primary btn--sm" data-act="go-store">스토어 보기</button>' +
        '</div>';
    } else {
      cartBody.innerHTML = state.cart.map(function (it) {
        var p = PRODUCTS[it.id];
        return '<div class="cart-item" data-key="' + it.id + '">' +
          '<div class="cart-thumb"><img src="' + p.thumb + '" alt=""></div>' +
          '<div class="cart-info">' +
            '<div class="name">' + p.name + '</div>' +
            '<div class="opt">부가세 별도 · 출시 전 데모</div>' +
            '<div class="bottom">' +
              '<div class="qty qty--sm">' +
                '<button type="button" data-act="dec" aria-label="수량 줄이기">−</button>' +
                '<input type="text" value="' + it.qty + '" readonly aria-label="수량">' +
                '<button type="button" data-act="inc" aria-label="수량 늘리기">+</button>' +
              '</div>' +
              '<div style="text-align:right">' +
                '<span class="price">' + KRW(p.price * it.qty) + '</span><br>' +
                '<button type="button" class="cart-remove" data-act="remove">삭제</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }
    updateBadge();
    saveCart();
  }

  function addToCart(id, qty) {
    var found = state.cart.filter(function (it) { return it.id === id; })[0];
    if (found) {
      found.qty = clamp(found.qty + qty, 1, MAX_QTY);
    } else {
      state.cart.push({ id: id, qty: clamp(qty, 1, MAX_QTY) });
    }
    renderCart();
  }

  function changeCartQty(id, delta) {
    var item = state.cart.filter(function (it) { return it.id === id; })[0];
    if (!item) return;
    item.qty = clamp(item.qty + delta, 1, MAX_QTY);
    if (item.qty === 1 && delta < 0) {
      // keep at 1; removal is explicit
    }
    renderCart();
  }

  function removeCartItem(id) {
    state.cart = state.cart.filter(function (it) { return it.id !== id; });
    renderCart();
  }

  /* ---------------- Store configurator ---------------- */
  function updateStore() {
    var p = PRODUCTS[state.selected];
    var isRental = !!p.rental;
    var total = p.price * state.qty;
    $('#storePrice').textContent = isRental ? '렌탈 금액 문의' : p.price.toLocaleString('ko-KR');
    $('#storeUnit').hidden = isRental;
    $('#storePriceNote').textContent = isRental ? '· 렌탈 금액 별도 안내' : '· 부가세 별도';
    $('#storeQtyTotal').textContent = isRental ? '상담 시 안내' : KRW(total);
    $('#sumGoods').textContent = isRental ? '상담 시 안내' : KRW(total);
    $('#sumGrand').textContent = isRental ? '상담 시 안내' : KRW(total);
    $('#storeQty').value = state.qty;
    mobilePrice.textContent = isRental ? '렌탈 상담' : KRW(total);
    if (mobileLabel) mobileLabel.textContent = (isRental ? 'Wellness Capsule · 렌탈' : 'Wellness Capsule · ' + p.short) + ' (VAT 별도)';
    $$('#store .option').forEach(function (el) {
      el.classList.toggle('selected', el.getAttribute('data-option') === state.selected);
      var input = $('input', el);
      if (input) input.checked = el.getAttribute('data-option') === state.selected;
    });
  }

  /* ---------------- Rental inquiry ---------------- */
  function goRentalInquiry() {
    var typeSel = $('#iqType');
    if (typeSel) typeSel.value = '렌탈 상담';
    var support = document.getElementById('support');
    if (support) support.scrollIntoView({ behavior: 'smooth' });
    setTimeout(function () {
      var msg = $('#iqMessage');
      if (msg && !msg.value.trim()) {
        msg.value = '렌탈 금액과 약정 기간, 설치 조건을 상담받고 싶습니다.';
      }
      var nameEl = $('#iqName');
      if (nameEl) nameEl.focus({ preventScroll: true });
    }, 600);
    showToast('렌탈 상담 문의로 이동합니다');
  }

  function selectOption(id) {
    if (!PRODUCTS[id]) return;
    state.selected = id;
    updateStore();
  }

  /* ---------------- Drawer ---------------- */
  function openCart() {
    renderCart();
    openLayer(drawer, $('#cartClose'));
  }
  function closeCart() {
    closeLayer(drawer);
    syncScrim();
  }

  /* ---------------- Checkout ---------------- */
  function setStep(n) {
    $$('.step').forEach(function (el) {
      var num = Number(el.getAttribute('data-step-dot'));
      el.classList.toggle('active', num === n);
      el.classList.toggle('done', num < n);
    });
    var f1 = $('#footStep1'), f2 = $('#footStep2'), mf = $('#modalFooter');
    if (f1) f1.hidden = n !== 1;
    if (f2) f2.hidden = n !== 2;
    if (mf) mf.hidden = n === 3;
  }

  function renderOrderSummary() {
    var sub = state.checkoutItems.reduce(function (s, it) { return s + PRODUCTS[it.id].price * it.qty; }, 0);
    $('#osItems').innerHTML = state.checkoutItems.map(function (it) {
      var p = PRODUCTS[it.id];
      return '<div class="os-item">' +
        '<div class="thumb"><img src="' + p.thumb + '" alt=""></div>' +
        '<div><div class="nm">' + p.short + '</div><div class="meta">' + it.qty + '대 · 부가세 별도</div></div>' +
        '<div class="pr">' + KRW(p.price * it.qty) + '</div>' +
      '</div>';
    }).join('');
    $('#osSubtotal').textContent = KRW(sub);
    $('#osTotal').textContent = KRW(sub);
    return sub;
  }

  function openCheckout(fromCart) {
    if (fromCart) {
      if (!state.cart.length) { showToast('장바구니가 비어 있습니다'); return; }
      state.checkoutItems = state.cart.map(function (it) { return { id: it.id, qty: it.qty }; });
      state.checkoutFromCart = true;
      closeCart();
    } else {
      state.checkoutItems = [{ id: state.selected, qty: state.qty }];
      state.checkoutFromCart = false;
    }

    // reset view
    checkoutFlow.hidden = false;
    orderComplete.hidden = true;
    panelShipping.hidden = false;
    panelPayment.hidden = true;
    orderSummary.style.display = '';
    $('#modalFooter').hidden = false;
    modalTitle.textContent = '주문서 작성';
    setStep(1);
    renderOrderSummary();
    modal.querySelector('.modal-scroll').scrollTop = 0;
    openLayer(modal, $('#coName'));
  }

  function closeCheckout() {
    closeLayer(modal);
    syncScrim();
    // reset after completion
    if (!orderComplete.hidden) {
      orderComplete.hidden = true;
      checkoutFlow.hidden = false;
      panelShipping.hidden = false;
      panelPayment.hidden = true;
      orderSummary.style.display = '';
      setStep(1);
      clearShippingErrors();
    }
  }

  /* ---- validation helpers ---- */
  function fieldWrap(input) { return input.closest('.form-field'); }
  function setInvalid(input, invalid) {
    var wrap = fieldWrap(input);
    if (!wrap) return;
    wrap.classList.toggle('invalid', !!invalid);
    input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
  }
  function isPhone(v) { return /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v.replace(/\s/g, '')); }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  function validateShipping() {
    var name = $('#coName'), phone = $('#coPhone'), email = $('#coEmail'), addr = $('#coAddr1');
    var bad = [];
    var okName = name.value.trim().length >= 1;
    setInvalid(name, !okName); if (!okName) bad.push(name);

    var okPhone = isPhone(phone.value.trim());
    setInvalid(phone, !okPhone); if (!okPhone) bad.push(phone);

    var okEmail = email.value.trim() === '' || isEmail(email.value.trim());
    setInvalid(email, !okEmail); if (!okEmail) bad.push(email);

    var okAddr = addr.value.trim().length >= 2;
    setInvalid(addr, !okAddr); if (!okAddr) bad.push(addr);

    if (bad.length) {
      var first = bad[0];
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { first.focus({ preventScroll: true }); }, 260);
      return false;
    }
    return true;
  }

  function clearShippingErrors() {
    ['#coName', '#coPhone', '#coEmail', '#coAddr1'].forEach(function (s) {
      var el = $(s); if (el) setInvalid(el, false);
    });
  }

  function validatePayment() {
    var chosen = $('input[name="payMethod"]:checked');
    var required = $$('.agree-item[data-required="true"]');
    var allAgreed = required.every(function (cb) { return cb.checked; });
    var agreeErr = $('#agreeErr');
    if (agreeErr) agreeErr.style.display = allAgreed ? 'none' : 'block';
    $('#agreeList').classList.toggle('invalid', !allAgreed);
    if (!chosen) {
      var payErr = $('#payErr');
      if (payErr) payErr.style.display = 'block';
      $('#panelPayment .pay-methods').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }
    if (!allAgreed) {
      showToast('필수 약관에 동의해 주세요');
      return null;
    }
    return chosen.value;
  }

  function makeOrderNo() {
    var d = new Date();
    var ymd = String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var rnd = String(Math.floor(Math.random() * 9000) + 1000);
    return 'KAI-' + ymd + '-' + rnd;
  }

  function completeOrder(method) {
    var no = makeOrderNo();
    $('#orderNo').textContent = no;
    var name = $('#coName').value.trim();
    var phone = $('#coPhone').value.trim();
    var zip = $('#coZip').value.trim();
    var addr1 = $('#coAddr1').value.trim();
    var addr2 = $('#coAddr2').value.trim();
    var memo = $('#coMemo').value;
    var total = state.checkoutItems.reduce(function (s, it) { return s + PRODUCTS[it.id].price * it.qty; }, 0);
    var itemText = state.checkoutItems.map(function (it) {
      return PRODUCTS[it.id].short + ' ' + it.qty + '대';
    }).join(', ');

    $('#completeCard').innerHTML =
      '<div class="row"><span>주문 상품</span><b>' + itemText + '</b></div>' +
      '<div class="row"><span>결제 금액</span><b>' + KRW(total) + ' <span style="color:var(--muted);font-weight:400">(부가세 별도)</span></b></div>' +
      '<div class="row"><span>결제수단</span><b>' + method + ' <span style="color:var(--muted);font-weight:400">(데모)</span></b></div>' +
      '<div class="row"><span>받는 사람</span><b>' + name + ' · ' + phone + '</b></div>' +
      '<div class="row"><span>배송지</span><b>' + [zip ? '(' + zip + ')' : '', addr1, addr2].filter(Boolean).join(' ') + '</b></div>' +
      (memo ? '<div class="row"><span>요청사항</span><b>' + memo + '</b></div>' : '');

    checkoutFlow.hidden = true;
    orderComplete.hidden = false;
    orderSummary.style.display = 'none';
    modalTitle.textContent = '주문 완료';
    setStep(3);
    modal.querySelector('.modal-scroll').scrollTop = 0;

    if (state.checkoutFromCart) {
      state.cart = [];
      renderCart();
    }
    showToast('데모 주문이 완료되었습니다');
  }

  /* ---------------- FAQ accordion ---------------- */
  function initFaq() {
    var items = $$('#faqList .faq-item');
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (item.open) {
          items.forEach(function (other) {
            if (other !== item) other.open = false;
          });
        }
      });
    });
  }

  /* ---------------- Inquiry form ---------------- */
  function initInquiry() {
    var form = $('#inquiryForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#iqName'), phone = $('#iqPhone'), email = $('#iqEmail'), msg = $('#iqMessage'), consent = $('#iqConsent');
      var bad = [];
      function check(el, ok) {
        var wrap = fieldWrap(el);
        if (wrap) wrap.classList.toggle('invalid', !ok);
        if (!ok) bad.push(el);
      }
      check(name, name.value.trim().length >= 1);
      check(phone, isPhone(phone.value.trim()));
      check(email, email.value.trim() === '' || isEmail(email.value.trim()));
      check(msg, msg.value.trim().length >= 10);
      if (!consent.checked) {
        showToast('개인정보 수집·이용에 동의해 주세요');
        bad.push(consent);
      }
      if (bad.length) {
        var first = bad[0];
        if (first.focus) first.focus({ preventScroll: true });
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      $('#inquiryFormWrap').style.display = 'none';
      var success = $('#inquirySuccess');
      success.classList.add('show');
      showToast('문의가 접수되었습니다 (데모)');
    });

    var again = $('#inquiryAgain');
    if (again) {
      again.addEventListener('click', function () {
        $('#inquirySuccess').classList.remove('show');
        $('#inquiryFormWrap').style.display = '';
        form.reset();
        $$('.form-field', form).forEach(function (w) { w.classList.remove('invalid'); });
        $('#iqName').focus();
      });
    }
  }

  /* ---------------- Init events ---------------- */
  loadCart();
  renderCart();
  updateStore();
  initFaq();
  initInquiry();

  // Package options
  $$('#store .option').forEach(function (el) {
    el.addEventListener('click', function (e) {
      var id = el.getAttribute('data-option');
      if (!id) return;
      selectOption(id);
    });
    var input = $('input', el);
    if (input) input.addEventListener('change', function () { selectOption(el.getAttribute('data-option')); });
  });

  // Store qty
  var storeQty = $('#storeQty');
  $('.qty[data-qty="store"] .qty-minus').addEventListener('click', function () {
    state.qty = clamp(state.qty - 1, 1, MAX_QTY); updateStore();
  });
  $('.qty[data-qty="store"] .qty-plus').addEventListener('click', function () {
    state.qty = clamp(state.qty + 1, 1, MAX_QTY); updateStore();
  });
  storeQty.addEventListener('change', function () {
    state.qty = clamp(parseInt(storeQty.value, 10) || 1, 1, MAX_QTY); updateStore();
  });
  storeQty.addEventListener('blur', function () { updateStore(); });

  // Add to cart
  $('#addToCart').addEventListener('click', function () {
    var p = PRODUCTS[state.selected];
    if (p.rental) { goRentalInquiry(); return; }
    addToCart(state.selected, state.qty);
    showToast(p.short + ' ' + state.qty + '대를 담았습니다');
    setTimeout(openCart, 320);
  });

  // Buy now
  $('#buyNow').addEventListener('click', function () {
    if (PRODUCTS[state.selected].rental) { goRentalInquiry(); return; }
    openCheckout(false);
  });
  $('#mobileBuyBtn').addEventListener('click', function () {
    if (PRODUCTS[state.selected].rental) { goRentalInquiry(); return; }
    openCheckout(false);
  });
  var rentalBtn = $('#rentalInquiryBtn');
  if (rentalBtn) rentalBtn.addEventListener('click', goRentalInquiry);

  // Header cart
  cartBtn.addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  $('#cartContinue').addEventListener('click', function () { closeCart(); });
  cartFootBtn.addEventListener('click', function () { openCheckout(true); });

  // Cart item actions (delegation)
  cartBody.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'go-store') {
      closeCart();
      document.getElementById('store').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    var itemEl = btn.closest('.cart-item');
    var id = itemEl ? itemEl.getAttribute('data-key') : null;
    if (!id) return;
    if (act === 'inc') changeCartQty(id, 1);
    if (act === 'dec') changeCartQty(id, -1);
    if (act === 'remove') { removeCartItem(id); showToast('장바구니에서 삭제했습니다'); }
  });

  // Scrim closes topmost layer
  scrim.addEventListener('click', function () {
    if (modal.classList.contains('open')) closeCheckout();
    else if (drawer.classList.contains('open')) closeCart();
  });

  // Modal close
  $('#checkoutClose').addEventListener('click', closeCheckout);
  $('#shipCancel').addEventListener('click', closeCheckout);

  // Step navigation
  $('#toPayment').addEventListener('click', function () {
    if (!validateShipping()) return;
    panelShipping.hidden = true;
    panelPayment.hidden = false;
    setStep(2);
    modalTitle.textContent = '결제수단 선택';
    modal.querySelector('.modal-scroll').scrollTop = 0;
  });
  $('#backToShipping').addEventListener('click', function () {
    panelPayment.hidden = true;
    panelShipping.hidden = false;
    setStep(1);
    modalTitle.textContent = '주문서 작성';
    modal.querySelector('.modal-scroll').scrollTop = 0;
  });
  $('#placeOrder').addEventListener('click', function () {
    var method = validatePayment();
    if (!method) return;
    completeOrder(method);
  });

  $('#completeShop').addEventListener('click', function () {
    closeCheckout();
    document.getElementById('store').scrollIntoView({ behavior: 'smooth' });
  });
  $('#completeInquiry').addEventListener('click', function () {
    closeCheckout();
    document.getElementById('support').scrollIntoView({ behavior: 'smooth' });
    setTimeout(function () { var el = $('#iqName'); if (el) el.focus({ preventScroll: true }); }, 600);
  });

  // Payment method visual state
  $$('input[name="payMethod"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $$('.pay').forEach(function (l) { l.classList.toggle('selected', l.querySelector('input').checked); });
      $('#payErr').style.display = 'none';
    });
  });
  function clearPaymentEmpty() {}
  // Agreements
  var agreeAll = $('#agreeAll');
  var agreeItems = $$('.agree-item');
  if (agreeAll) {
    agreeAll.addEventListener('change', function () {
      agreeItems.forEach(function (cb) { cb.checked = agreeAll.checked; });
      $('#agreeErr').style.display = 'none';
      $('#agreeList').classList.remove('invalid');
    });
    agreeItems.forEach(function (cb) {
      cb.addEventListener('change', function () {
        agreeAll.checked = agreeItems.every(function (c) { return c.checked; });
        if ($$('.agree-item[data-required="true"]').every(function (c) { return c.checked; })) {
          $('#agreeErr').style.display = 'none';
          $('#agreeList').classList.remove('invalid');
        }
      });
    });
  }

  // Postcode demo
  $('#postcodeBtn').addEventListener('click', function () {
    $('#coZip').focus();
  });

  // Live email validation feedback
  ['#coEmail', '#iqEmail'].forEach(function (sel) {
    var el = $(sel); if (!el) return;
    el.addEventListener('blur', function () {
      var wrap = fieldWrap(el);
      if (!wrap) return;
      wrap.classList.toggle('invalid', el.value.trim() !== '' && !isEmail(el.value.trim()));
    });
  });

  // Mobile menu
  menuBtn.addEventListener('click', function () {
    var open = mobileNav.classList.toggle('open');
    menuBtn.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  });
  $$('#mobileNav a').forEach(function (a) {
    a.addEventListener('click', function () {
      mobileNav.classList.remove('open');
      menuBtn.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // Header scroll state + mobile buy bar
  var heroEl = $('.hero');
  var ticking = false;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    header.classList.toggle('is-scrolled', y > 12);
    var threshold = heroEl ? heroEl.offsetHeight * 0.72 : 500;
    mobileBuy.classList.toggle('show', y > threshold);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  // ESC closes layers
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (modal.classList.contains('open')) closeCheckout();
    else if (drawer.classList.contains('open')) closeCart();
    else if (mobileNav.classList.contains('open')) menuBtn.click();
  });

  // Simple focus trap inside open modal / drawer
  function trapFocus(container) {
    return function (e) {
      if (e.key !== 'Tab') return;
      var focusables = $$('button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])', container)
        .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
  }
  document.addEventListener('keydown', trapFocus(modal));
  document.addEventListener('keydown', trapFocus(drawer));

  // Reveal on scroll
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  // Expose minimal demo hook
  window.KAIBIO = { state: state, products: PRODUCTS };
})();
