// app.js — 화면 전환, 폼 처리, 검색/상세 흐름을 담당하는 컨트롤러.
(function () {
  var role = null;            // "분실자" | "습득자"
  var pendingPhoto = "";      // 등록 대기 중인 사진 dataURL
  var currentDetailId = null; // 현재 상세로 보고 있는 항목 id

  // ── 화면 전환 ─────────────────────────────
  function show(screenId) {
    var screens = document.querySelectorAll(".screen");
    for (var i = 0; i < screens.length; i++) screens[i].classList.remove("active");
    document.getElementById(screenId).classList.add("active");
    window.scrollTo(0, 0);
  }

  // ── 드롭다운 / 칩 채우기 ───────────────────
  function fillItemTypes() {
    var wrap = document.getElementById("item-type-chips");
    wrap.innerHTML = "";
    Constants.ITEM_TYPES.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = t;
      b.addEventListener("click", function () {
        var chips = wrap.querySelectorAll(".chip");
        for (var i = 0; i < chips.length; i++) chips[i].classList.remove("on");
        b.classList.add("on");
        wrap.dataset.value = t;
      });
      wrap.appendChild(b);
    });
    wrap.dataset.value = "";
  }

  function fillPlaceMajor() {
    var sel = document.getElementById("place-major");
    sel.innerHTML = '<option value="">대분류 선택</option>';
    Object.keys(Constants.PLACES).forEach(function (k) {
      var o = document.createElement("option");
      o.value = k; o.textContent = k; sel.appendChild(o);
    });
  }

  function onMajorChange() {
    var major = document.getElementById("place-major").value;
    var minor = document.getElementById("place-minor");
    minor.innerHTML = '<option value="">소분류 선택</option>';
    if (major && Constants.PLACES[major]) {
      Constants.PLACES[major].forEach(function (m) {
        var o = document.createElement("option");
        o.value = m; o.textContent = m; minor.appendChild(o);
      });
    }
  }

  // ── 사진 리사이즈 (가로 최대 maxW) → dataURL ──
  function readAndResizePhoto(file, maxW, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxW / img.width);
        var w = Math.round(img.width * scale);
        var h = Math.round(img.height * scale);
        var canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // ── 폼 열기 (역할별 초기화) ────────────────
  function openForm(selectedRole) {
    role = selectedRole;
    pendingPhoto = "";
    var isFinder = (role === "습득자");
    document.getElementById("form-title").textContent = isFinder ? "✍️ 습득물 등록" : "🔎 분실물 찾기";
    document.getElementById("finder-only").style.display = isFinder ? "block" : "none";
    document.getElementById("storage-field").style.display = isFinder ? "block" : "none";
    document.getElementById("submit-btn").textContent = isFinder ? "등록하기" : "이 조건으로 찾기";

    // 입력값 리셋
    document.getElementById("item-name").value = "";
    document.getElementById("item-date").value = isFinder ? new Date().toISOString().slice(0, 10) : "";
    document.getElementById("place-major").value = "";
    onMajorChange();
    document.getElementById("storage-place").value = "";
    document.getElementById("photo-preview").innerHTML = "📷<span>사진 찍기 / 앨범에서 선택</span>";
    var chips = document.querySelectorAll("#item-type-chips .chip");
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove("on");
    document.getElementById("item-type-chips").dataset.value = "";

    show("screen-form");
  }

  // 폼 값 모으기
  function collectForm() {
    return {
      물품종류: document.getElementById("item-type-chips").dataset.value || "",
      습득물명: document.getElementById("item-name").value.trim(),
      습득일자: document.getElementById("item-date").value || "",
      장소_대분류: document.getElementById("place-major").value || "",
      장소_소분류: document.getElementById("place-minor").value || "",
      보관장소: document.getElementById("storage-place").value.trim(),
      사진: pendingPhoto
    };
  }

  // ── 습득자: 등록 ───────────────────────────
  function submitFinder() {
    var data = collectForm();
    if (!data.물품종류 || !data.습득물명 || !data.습득일자 || !data.장소_대분류) {
      alert("물품 종류, 습득물명, 습득일자, 장소(대분류)는 꼭 입력해주세요.");
      return;
    }
    AppStorage.addItem(data).then(function () {
      show("screen-registered");
    }).catch(function (e) {
      alert("저장 중 오류가 발생했어요: " + e);
    });
  }

  // ── 분실자: 검색 ───────────────────────────
  function submitLoser() {
    var query = collectForm();
    show("screen-loading");
    setTimeout(function () {   // 조회중 연출
      AppStorage.getAllItems().then(function (items) {
        renderResults(Matching.searchItems(query, items));
        show("screen-results");
      }).catch(function (e) {
        alert("검색 중 오류가 발생했어요: " + e);
        show("screen-form");
      });
    }, 800);
  }

  function renderResults(results) {
    var list = document.getElementById("results-list");
    var count = document.getElementById("results-count");
    list.innerHTML = "";
    if (results.length === 0) {
      count.textContent = "";
      list.innerHTML = '<div class="empty">조건에 맞는 물건이 아직 없어요 🥲</div>';
      return;
    }
    count.textContent = "총 " + results.length + "개 · 유사한 순으로 정렬";
    results.forEach(function (r) {
      var it = r.item;
      var badgeClass = r.label === "매우 유사" ? "badge-high" : (r.label === "유사" ? "badge-mid" : "badge-low");
      var card = document.createElement("div");
      card.className = "card";
      card.innerHTML =
        '<div class="thumb">' + (it.사진 ? '<img src="' + it.사진 + '" alt="">' : '📦') + '</div>' +
        '<div class="card-body">' +
          '<h4>' + escapeHtml(it.습득물명) + ' <span class="badge ' + badgeClass + '">' + r.label + '</span></h4>' +
          '<div class="muted">' + escapeHtml(it.습득일자) + ' · ' + escapeHtml(it.장소_대분류) + ' ' + escapeHtml(it.장소_소분류) + '</div>' +
          '<div class="muted">분류: ' + escapeHtml(it.물품종류) + '</div>' +
        '</div>';
      card.addEventListener("click", function () { openDetail(it.id); });
      list.appendChild(card);
    });
  }

  // ── 상세 & 찾았어요 ────────────────────────
  function openDetail(id) {
    currentDetailId = id;
    AppStorage.getItem(id).then(function (it) {
      if (!it) return;
      document.getElementById("detail-photo").innerHTML = it.사진 ? '<img src="' + it.사진 + '" alt="">' : '📦';
      document.getElementById("detail-name").textContent = it.습득물명;
      document.getElementById("detail-info").innerHTML =
        kv("물품 분류", it.물품종류) + kv("습득일자", it.습득일자) +
        kv("습득장소", it.장소_대분류 + " " + it.장소_소분류);
      document.getElementById("detail-store").innerHTML =
        '📍 보관장소: <b>' + escapeHtml(it.보관장소 || "미입력") + '</b><br><span class="muted">여기로 찾으러 가세요!</span>';
      var btn = document.getElementById("found-btn");
      if (it.상태 === "찾음") { btn.textContent = "이미 찾은 물건입니다"; btn.disabled = true; }
      else { btn.textContent = "✅ 이 물건을 찾았어요!"; btn.disabled = false; }
      show("screen-detail");
    });
  }

  function foundIt() {
    if (!currentDetailId) return;
    AppStorage.markFound(currentDetailId).then(function () {
      alert("찾으셨군요! 🎉 보관장소로 가서 수령하세요.");
      openDetail(currentDetailId);  // 상태 갱신 반영
    });
  }

  // ── 유틸 ───────────────────────────────────
  function kv(k, v) {
    return '<div class="kv"><span class="k">' + escapeHtml(k) + '</span><span>' + escapeHtml(v) + '</span></div>';
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ── 초기화 (이벤트 연결) ───────────────────
  function init() {
    fillItemTypes();
    fillPlaceMajor();
    document.getElementById("place-major").addEventListener("change", onMajorChange);
    document.getElementById("btn-lose").addEventListener("click", function () { openForm("분실자"); });
    document.getElementById("btn-find").addEventListener("click", function () { openForm("습득자"); });
    document.getElementById("photo-input").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      readAndResizePhoto(file, 1024, function (dataUrl) {
        pendingPhoto = dataUrl;
        document.getElementById("photo-preview").innerHTML = '<img src="' + dataUrl + '" alt="">';
      });
    });
    document.getElementById("submit-btn").addEventListener("click", function () {
      if (role === "습득자") submitFinder(); else submitLoser();
    });
    document.getElementById("found-btn").addEventListener("click", foundIt);
    document.getElementById("back-to-results").addEventListener("click", function () { show("screen-results"); });
    var homes = document.querySelectorAll(".to-home");
    for (var i = 0; i < homes.length; i++) {
      homes[i].addEventListener("click", function () { show("screen-home"); });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
