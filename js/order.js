/* ============================================================
   CHRONOLUX — order.js
   Handles the order form: wilaya list, delivery method toggle,
   quantity stepper + live total, validation, and redirect to
   thank-you.html (no popup / no modal — a real page navigation).
   ============================================================ */
(function(){
  "use strict";

  var WILAYAS = [
    "01 - أدرار","02 - الشلف","03 - الأغواط","04 - أم البواقي","05 - باتنة","06 - بجاية",
    "07 - بسكرة","08 - بشار","09 - البليدة","10 - البويرة","11 - تمنراست","12 - تبسة",
    "13 - تلمسان","14 - تيارت","15 - تيزي وزو","16 - الجزائر العاصمة","17 - الجلفة","18 - جيجل",
    "19 - سطيف","20 - سعيدة","21 - سكيكدة","22 - سيدي بلعباس","23 - عنابة","24 - قالمة",
    "25 - قسنطينة","26 - المدية","27 - مستغانم","28 - المسيلة","29 - معسكر","30 - ورقلة",
    "31 - وهران","32 - البيض","33 - إليزي","34 - برج بوعريريج","35 - بومرداس","36 - الطارف",
    "37 - تندوف","38 - تيسمسيلت","39 - الوادي","40 - خنشلة","41 - سوق أهراس","42 - تيبازة",
    "43 - ميلة","44 - عين الدفلى","45 - النعامة","46 - عين تموشنت","47 - غرداية","48 - غليزان",
    "49 - تيميمون","50 - برج باجي مختار","51 - أولاد جلال","52 - بني عباس","53 - عين صالح",
    "54 - عين قزام","55 - تقرت","56 - جانت","57 - المغير","58 - المنيعة"
  ];

  var wilayaSelect = document.getElementById("wilaya");
  if(wilayaSelect){
    WILAYAS.forEach(function(w){
      var opt = document.createElement("option");
      opt.value = w;
      opt.textContent = w;
      wilayaSelect.appendChild(opt);
    });
  }

  /* ---------- Delivery method toggle ---------- */
  var deliveryRadios = document.querySelectorAll('input[name="delivery"]');
  var addressField = document.getElementById("address-field");
  var addressInput = document.getElementById("address");
  function syncDelivery(){
    var homeSelected = document.querySelector('input[name="delivery"]:checked').value === "home";
    if(addressField){
      addressField.classList.toggle("show", homeSelected);
      if(addressInput) addressInput.required = homeSelected;
      if(!homeSelected && addressInput){
        addressInput.value = "";
        addressInput.closest(".field").classList.remove("error");
      }
    }
  }
  deliveryRadios.forEach(function(r){ r.addEventListener("change", syncDelivery); });
  if(deliveryRadios.length) syncDelivery();

  /* ---------- Quantity stepper + live total ---------- */
  var qtyInput = document.getElementById("qty");
  var unitPrice = 12900; // DA — keep in sync with index.html hero price
  var qtyMinus = document.getElementById("qty-minus");
  var qtyPlus = document.getElementById("qty-plus");
  var sumQty = document.getElementById("sum-qty");
  var sumSubtotal = document.getElementById("sum-subtotal");
  var sumTotal = document.getElementById("sum-total");
  var shippingCost = 600;

  function fmt(n){ return n.toLocaleString("fr-FR") + " دج"; }

  function refreshTotals(){
    var q = Math.max(1, parseInt(qtyInput.value, 10) || 1);
    qtyInput.value = q;
    var subtotal = q * unitPrice;
    if(sumQty) sumQty.textContent = q;
    if(sumSubtotal) sumSubtotal.textContent = fmt(subtotal);
    if(sumTotal) sumTotal.textContent = fmt(subtotal + shippingCost);
  }
  if(qtyInput){
    qtyMinus && qtyMinus.addEventListener("click", function(){ qtyInput.value = Math.max(1,(parseInt(qtyInput.value,10)||1)-1); refreshTotals(); });
    qtyPlus && qtyPlus.addEventListener("click", function(){ qtyInput.value = (parseInt(qtyInput.value,10)||1)+1; refreshTotals(); });
    qtyInput.addEventListener("input", refreshTotals);
    refreshTotals();
  }

  /* ---------- Validation + submit ---------- */
  var form = document.getElementById("order-form");
  if(form){
    var phonePattern = /^0(5|6|7)[0-9]{8}$/;

    function setError(field, hasError){
      field.classList.toggle("error", hasError);
    }
    function requiredCheck(el){
      var field = el.closest(".field");
      var ok = !!el.value.trim();
      if(field) setError(field, !ok);
      return ok;
    }

    form.addEventListener("submit", function(e){
      e.preventDefault();
      var valid = true;

      ["first-name","last-name","wilaya","city"].forEach(function(id){
        var el = document.getElementById(id);
        if(el && !requiredCheck(el)) valid = false;
      });

      var phoneEl = document.getElementById("phone");
      if(phoneEl){
        var phoneField = phoneEl.closest(".field");
        var phoneOk = phonePattern.test(phoneEl.value.trim());
        setError(phoneField, !phoneOk);
        if(!phoneOk) valid = false;
      }

      var homeSelected = document.querySelector('input[name="delivery"]:checked').value === "home";
      if(homeSelected && addressInput){
        if(!requiredCheck(addressInput)) valid = false;
      }

      if(!valid){
        var firstError = form.querySelector(".field.error");
        if(firstError) firstError.scrollIntoView({ behavior:"smooth", block:"center" });
        return;
      }

      /* ---- Build order payload (ready to POST to Google Sheets / any delivery API) ---- */
      var order = {
        product: "ChronoLux X1",
        quantity: parseInt(qtyInput.value,10) || 1,
        unitPrice: unitPrice,
        firstName: document.getElementById("first-name").value.trim(),
        lastName: document.getElementById("last-name").value.trim(),
        phone: phoneEl.value.trim(),
        wilaya: wilayaSelect.value,
        city: document.getElementById("city").value.trim(),
        deliveryMethod: document.querySelector('input[name="delivery"]:checked').value,
        address: homeSelected ? addressInput.value.trim() : "",
        total: (parseInt(qtyInput.value,10)||1) * unitPrice + shippingCost,
        date: new Date().toISOString()
      };

      /* -----------------------------------------------------------
         INTEGRATION HOOK — connect here later without touching the
         rest of the site:
         - Google Sheets:  fetch('YOUR_APPS_SCRIPT_WEB_APP_URL', {method:'POST', body:JSON.stringify(order)})
         - Delivery API (Yalidine/ZR Express/Octopush...): fetch('YOUR_ENDPOINT', {...})
         - Meta Pixel:  fbq('track','Lead')  (Purchase event fires on thank-you.html)
      ------------------------------------------------------------ */
      try{ sessionStorage.setItem("chronolux_order", JSON.stringify(order)); }catch(err){}

      window.location.href = "thank-you.html";
    });

    ["first-name","last-name","phone","wilaya","city","address"].forEach(function(id){
      var el = document.getElementById(id);
      if(el){ el.addEventListener("input", function(){ requiredCheck(el); }); }
    });
  }
})();
