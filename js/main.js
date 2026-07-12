/* ============================================================
   CHRONOLUX — main.js
   Shared behaviour used across all pages.
   Every module guards for missing DOM nodes so this one file
   can be safely included on index / order / thank-you / privacy / contact.
   ============================================================ */
(function(){
  "use strict";

  /* ---------- Loading screen ---------- */
  window.addEventListener("load", function(){
    var l = document.getElementById("loading-screen");
    if(l){ setTimeout(function(){ l.classList.add("done"); }, 350); }
  });

  /* ---------- Cursor glow (desktop only) ---------- */
  var glow = document.getElementById("cursor-glow");
  if(glow && matchMedia("(hover:hover)").matches){
    document.addEventListener("mousemove", function(e){
      glow.style.left = e.clientX + "px";
      glow.style.top = e.clientY + "px";
    });
  }

  /* ---------- Sticky header ---------- */
  var header = document.querySelector("header.site-header");
  function onScrollHeader(){
    if(!header) return;
    header.classList.toggle("solid", window.scrollY > 30);
  }
  document.addEventListener("scroll", onScrollHeader, { passive:true });
  onScrollHeader();

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if(toggle && links){
    toggle.addEventListener("click", function(){
      links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", links.classList.contains("open"));
    });
    links.querySelectorAll("a").forEach(function(a){
      a.addEventListener("click", function(){ links.classList.remove("open"); });
    });
  }

  /* ---------- Ripple buttons ---------- */
  document.querySelectorAll(".btn").forEach(function(btn){
    btn.addEventListener("click", function(e){
      var r = document.createElement("span");
      r.className = "ripple";
      var rect = btn.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height);
      r.style.width = r.style.height = size + "px";
      r.style.left = (e.clientX - rect.left - size/2) + "px";
      r.style.top = (e.clientY - rect.top - size/2) + "px";
      btn.appendChild(r);
      setTimeout(function(){ r.remove(); }, 650);
    });
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if(revealEls.length){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold:0.15 });
    revealEls.forEach(function(el, i){
      el.style.setProperty("--i", i % 6);
      io.observe(el);
    });
  }

  /* ---------- Back to top ---------- */
  var topBtn = document.querySelector(".fab-top");
  if(topBtn){
    document.addEventListener("scroll", function(){
      topBtn.classList.toggle("show", window.scrollY > 500);
    }, { passive:true });
    topBtn.addEventListener("click", function(){
      window.scrollTo({ top:0, behavior:"smooth" });
    });
  }

  /* ---------- Sticky mobile buy bar ---------- */
  var stickyBuy = document.querySelector(".sticky-buy");
  var heroEl = document.querySelector(".hero");
  if(stickyBuy && heroEl){
    var heroIO = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        stickyBuy.classList.toggle("show", !en.isIntersecting && en.boundingClientRect.top < 0);
      });
    }, { threshold:0 });
    heroIO.observe(heroEl);
  }

  /* ---------- Countdown timer ---------- */
  document.querySelectorAll("[data-countdown]").forEach(function(box){
    var end = Date.now() + 1000*60*60*6; // 6h rolling offer window
    var hEl = box.querySelector(".cd-h"), mEl = box.querySelector(".cd-m"), sEl = box.querySelector(".cd-s");
    function tick(){
      var diff = Math.max(0, end - Date.now());
      var h = Math.floor(diff/3600000);
      var m = Math.floor((diff%3600000)/60000);
      var s = Math.floor((diff%60000)/1000);
      if(hEl) hEl.textContent = String(h).padStart(2,"0");
      if(mEl) mEl.textContent = String(m).padStart(2,"0");
      if(sEl) sEl.textContent = String(s).padStart(2,"0");
      if(diff <= 0){ end = Date.now() + 1000*60*60*6; }
    }
    tick();
    setInterval(tick, 1000);
  });

  /* ---------- Stock bar ---------- */
  document.querySelectorAll(".stock-fill").forEach(function(bar){
    var pct = bar.getAttribute("data-pct") || "82";
    requestAnimationFrame(function(){
      setTimeout(function(){ bar.style.width = pct + "%"; }, 400);
    });
  });

  /* ---------- Animated counters ---------- */
  var counters = document.querySelectorAll("[data-count]");
  if(counters.length){
    var cIO = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        var el = en.target;
        var target = parseFloat(el.getAttribute("data-count"));
        var suffix = el.getAttribute("data-suffix") || "";
        var dur = 1600, start = performance.now();
        function step(now){
          var p = Math.min(1, (now-start)/dur);
          var eased = 1 - Math.pow(1-p, 3);
          var val = target * eased;
          el.textContent = (target % 1 === 0 ? Math.round(val) : val.toFixed(1)) + suffix;
          if(p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        cIO.unobserve(el);
      });
    }, { threshold:0.5 });
    counters.forEach(function(el){ cIO.observe(el); });
  }

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq-item").forEach(function(item){
    var q = item.querySelector(".faq-q");
    var a = item.querySelector(".faq-a");
    if(!q || !a) return;
    q.addEventListener("click", function(){
      var isOpen = item.classList.contains("open");
      item.closest(".faq-list").querySelectorAll(".faq-item").forEach(function(other){
        other.classList.remove("open");
        other.querySelector(".faq-a").style.maxHeight = null;
      });
      if(!isOpen){
        item.classList.add("open");
        a.style.maxHeight = a.scrollHeight + "px";
      }
    });
  });

  /* ---------- Gallery: thumbnails + zoom lightbox ---------- */
  var mainImg = document.querySelector(".gallery-main img");
  var thumbs = document.querySelectorAll(".gallery-thumbs button");
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = lightbox ? lightbox.querySelector("img") : null;

  thumbs.forEach(function(btn){
    btn.addEventListener("click", function(){
      thumbs.forEach(function(b){ b.classList.remove("active"); });
      btn.classList.add("active");
      var src = btn.querySelector("img").getAttribute("src");
      if(mainImg) mainImg.setAttribute("src", src);
    });
  });
  if(mainImg && lightbox && lightboxImg){
    mainImg.closest(".gallery-main").addEventListener("click", function(){
      lightboxImg.setAttribute("src", mainImg.getAttribute("src"));
      lightbox.classList.add("open");
    });
    lightbox.addEventListener("click", function(e){
      if(e.target === lightbox || e.target.closest(".close")){
        lightbox.classList.remove("open");
      }
    });
    document.addEventListener("keydown", function(e){
      if(e.key === "Escape") lightbox.classList.remove("open");
    });
  }

  /* ---------- Reviews slider ---------- */
  var track = document.querySelector(".reviews-track");
  if(track){
    var slides = track.children;
    var idx = 0;
    function perView(){
      if(window.innerWidth >= 1080) return 3;
      if(window.innerWidth >= 720) return 2;
      return 1;
    }
    function update(){
      var pct = (100 / perView()) * idx;
      track.style.transform = "translateX(" + (document.documentElement.dir === "rtl" ? pct : -pct) + "%)";
    }
    document.querySelectorAll(".review-nav [data-dir]").forEach(function(btn){
      btn.addEventListener("click", function(){
        var dir = parseInt(btn.getAttribute("data-dir"), 10);
        var max = Math.max(0, slides.length - perView());
        idx = Math.min(max, Math.max(0, idx + dir));
        update();
      });
    });
    window.addEventListener("resize", update);
  }

  /* ---------- Write a review ---------- */
  var reviewForm = document.getElementById("review-form");
  if(reviewForm){
    var starPicker = reviewForm.querySelector(".star-picker");
    var stars = starPicker ? Array.from(starPicker.children) : [];
    var ratingValue = 5;
    stars.forEach(function(s, i){
      s.addEventListener("click", function(){
        ratingValue = i + 1;
        stars.forEach(function(st, j){ st.classList.toggle("active", j <= i); });
      });
    });
    stars.forEach(function(st, j){ st.classList.toggle("active", j <= ratingValue - 1); });

    reviewForm.addEventListener("submit", function(e){
      e.preventDefault();
      var nameEl = reviewForm.querySelector("[name=r-name]");
      var commentEl = reviewForm.querySelector("[name=r-comment]");
      var valid = true;
      [nameEl, commentEl].forEach(function(el){
        var field = el.closest(".field");
        if(!el.value.trim()){ field.classList.add("error"); valid = false; }
        else{ field.classList.remove("error"); }
      });
      if(!valid) return;

      var list = document.querySelector(".reviews-track");
      if(list){
        var card = document.createElement("div");
        card.className = "review-card new-review-flash";
        var initials = nameEl.value.trim().slice(0,1).toUpperCase();
        card.innerHTML =
          '<div class="review-head">' +
            '<div class="review-avatar">' + initials + '</div>' +
            '<div><b>' + escapeHTML(nameEl.value.trim()) + '</b>' +
            '<div class="stars">' + "★".repeat(ratingValue) + "☆".repeat(5-ratingValue) + '</div></div>' +
          '</div>' +
          '<p>' + escapeHTML(commentEl.value.trim()) + '</p>';
        list.insertBefore(card, list.firstChild);
      }
      reviewForm.reset();
      stars.forEach(function(st, j){ st.classList.toggle("active", j <= 4); });
      ratingValue = 5;
      var successMsg = document.getElementById("review-success");
      if(successMsg){
        successMsg.style.display = "block";
        setTimeout(function(){ successMsg.style.display = "none"; }, 3500);
      }
    });
  }
  function escapeHTML(str){
    var div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------- Recent purchase popup ---------- */
  var popup = document.getElementById("purchase-popup");
  if(popup){
    var names = ["ياسين","سارة","محمد أمين","نور الهدى","عبد الرحمان","خديجة","إلياس","مريم"];
    var cities = ["الجزائر العاصمة","وهران","قسنطينة","سطيف","عنابة","البليدة","تلمسان","بجاية"];
    function showPopup(){
      var n = names[Math.floor(Math.random()*names.length)];
      var c = cities[Math.floor(Math.random()*cities.length)];
      popup.querySelector("b").textContent = n + " من " + c;
      popup.querySelector("span").textContent = "قام للتو بطلب المنتج";
      popup.classList.add("show");
      setTimeout(function(){ popup.classList.remove("show"); }, 4500);
    }
    setTimeout(showPopup, 4000);
    setInterval(showPopup, 14000);
  }

  /* ---------- Order Now buttons -> redirect (no modal, no popup) ---------- */
  document.querySelectorAll("[data-order-link]").forEach(function(a){
    a.setAttribute("href", "order.html");
  });

})();
