(function () {
  const SITE_JSON_URL = "./site.json";

  function parsePercent(val) {
    if (val === undefined || val === null) return null;
    const map = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };
    const n = parseFloat(String(val).replace(/[०-९]/g, (d) => map[d]).replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null;
  }

  function setTextByIdOrSelector(id, selector, val) {
    if (typeof val !== "string" || !val.trim()) return;
    const el = document.getElementById(id) || (selector ? document.querySelector(selector) : null);
    if (el) el.textContent = val;
  }

  function setImgById(id, src) {
    const img = document.getElementById(id);
    if (img && typeof src === "string" && src.trim()) {
      img.src = src.trim();
    }
  }

  function rebuildTrackClones(trackId) {
    const track = document.getElementById(trackId);
    if (!track) return;
    track.querySelectorAll(".scroll-clone").forEach((el) => el.remove());
    const originals = Array.from(track.children);
    originals.forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.classList.add("scroll-clone");
      track.appendChild(clone);
    });
    if (window.scrollControllers && window.scrollControllers[trackId]) {
      window.scrollControllers[trackId].offset = 0;
    }
  }

  function updateProgressBars(pm) {
    if (!pm || typeof pm !== "object") return;
    const keys = [
      "har_ghar_jal",
      "sanitation",
      "electricity_solar",
      "finance_utilization",
      "grievance_solved",
      "forest_plantation"
    ];
    const items = Array.from(document.querySelectorAll("#dashboard .progress-item"));
    keys.forEach((key, idx) => {
      const rawVal = pm[key];
      const pct = parsePercent(rawVal);
      if (pct === null) return;

      const item = items[idx];
      if (!item) return;
      const spans = item.querySelectorAll(".progress-label span");
      if (spans.length >= 2) spans[1].textContent = rawVal;
      const fill = item.querySelector(".progress-fill");
      if (fill) fill.style.width = `${pct}%`;
    });
  }

  function updateOfficials(off) {
    if (!off || typeof off !== "object") return;

    setImgById("previewSarpanchImg", off.sarpanch_photo);
    setImgById("previewGramsevakImg", off.gramsevak_photo);
    setImgById("previewOperatorImg", off.operator_photo);

    const sarpanchCard = document.getElementById("previewSarpanchImg")?.closest(".official-card");
    const gramsevakCard = document.getElementById("previewGramsevakImg")?.closest(".official-card");
    const operatorCard = document.getElementById("previewOperatorImg")?.closest(".official-card");

    if (sarpanchCard && off.sarpanch_name) {
      const n = sarpanchCard.querySelector(".official-name");
      if (n) n.textContent = off.sarpanch_name;
    }
    if (gramsevakCard && off.gramsevak_name) {
      const n = gramsevakCard.querySelector(".official-name");
      if (n) n.textContent = off.gramsevak_name;
    }
    if (operatorCard && off.operator_name) {
      const n = operatorCard.querySelector(".official-name");
      if (n) n.textContent = off.operator_name;
    }

    const listEl = document.querySelector("#about-officials ul");
    if (listEl) {
      const lines = [
        off.sarpanch_name ? `<li><strong>सरपंच:</strong> ${off.sarpanch_name}${off.sarpanch_mobile ? ` (मो. ${off.sarpanch_mobile})` : ""}</li>` : "",
        off.upsarpanch_name ? `<li><strong>उपसरपंच:</strong> ${off.upsarpanch_name}</li>` : "",
        off.gramsevak_name ? `<li><strong>ग्रामपंचायत अधिकारी / ग्रामसेवक:</strong> ${off.gramsevak_name}${off.gramsevak_mobile ? ` (मो. ${off.gramsevak_mobile})` : ""}</li>` : "",
        off.members_ward_01 ? `<li><strong>सदस्य (प्रभाग ०१):</strong> ${off.members_ward_01}</li>` : "",
        off.members_ward_02 ? `<li><strong>सदस्य (प्रभाग ०२):</strong> ${off.members_ward_02}</li>` : "",
        off.members_ward_03 ? `<li><strong>सदस्य (प्रभाग ०३):</strong> ${off.members_ward_03}</li>` : "",
        off.staff_list ? `<li><strong>कर्मचारी व स्थानिक कार्यकर्ते:</strong> ${off.staff_list}</li>` : ""
      ].filter(Boolean);
      if (lines.length) listEl.innerHTML = lines.join("");
    }
  }

  function updateVillageStats(st) {
    if (!st || typeof st !== "object") return;
    const track = document.getElementById("statsTrack");
    if (!track) return;

    const existing = Array.from(track.querySelectorAll(".stat-card:not(.scroll-clone)"));
    const mapped = [
      st.voters ? { v: st.voters, mr: "एकूण मतदार संख्या", en: "Total Voters" } : null,
      st.wards ? { v: st.wards, mr: "एकूण प्रभाग (वॉर्ड ०१, ०२, ०३)", en: "Total Wards (01, 02, 03)" } : null,
      st.area ? { v: st.area, mr: "एकूण क्षेत्रफळ", en: "Total Area" } : null,
      st.forest_area ? { v: st.forest_area, mr: "वनक्षेत्र", en: "Forest Area" } : null,
      st.literacy ? { v: st.literacy, mr: "साक्षरता दर", en: "Literacy Rate" } : null
    ].filter(Boolean);

    if (!mapped.length) return;

    const popCard = existing.find((c) => (c.textContent || "").includes("लोकसंख्या") || (c.textContent || "").includes("Population"));
    const extraCards = mapped.map(
      (m) =>
        `<div class="stat-card"><h3>${m.v}</h3><p class="lang-mr">${m.mr}</p><p class="lang-en hidden">${m.en}</p></div>`
    );

    track.innerHTML = (popCard ? popCard.outerHTML : "") + extraCards.join("");
    rebuildTrackClones("statsTrack");
  }

  function updateProjects(projects) {
    if (!Array.isArray(projects) || !projects.length) return;

    const track = document.getElementById("projectsTrack");
    if (track) {
      track.innerHTML = projects
        .map(
          (p) =>
            `<div class="project-scroll-card"><div class="project-scroll-top"><span>#${p.sr_no || ""} • ${p.year || ""}</span><span class="badge badge-done">${p.status || "पूर्ण"}</span></div><h4>${p.name || ""}</h4><div class="project-scroll-meta">योजनेचे नाव: ${p.scheme || ""}</div></div>`
        )
        .join("");
      rebuildTrackClones("projectsTrack");
    }

    const tbody = document.querySelector("#projectsTable tbody");
    if (tbody) {
      tbody.innerHTML = projects
        .map(
          (p) =>
            `<tr><td>${p.sr_no || ""}</td><td>${p.name || ""}</td><td>${p.scheme || ""}${p.year ? ` (${p.year})` : ""}</td><td><span class="badge badge-done">${p.status || "पूर्ण"}</span></td></tr>`
        )
        .join("");
    }
  }

  function updateSchemes(sc) {
    if (!sc || typeof sc !== "object") return;
    const housingUl = document.querySelector("#schemes-housing ul");
    if (housingUl) {
      const lis = housingUl.querySelectorAll("li");
      if (lis[0] && sc.pmay) {
        const strong = lis[0].querySelector("strong");
        if (strong) strong.nextSibling && (strong.nextSibling.textContent = ` ${sc.pmay} लाभार्थी.`);
      }
      if (lis[1] && sc.ramai) lis[1].innerHTML = `<strong>रमाई आवास योजना:</strong> ${sc.ramai} लाभार्थी.`;
      if (lis[2] && sc.shabari) lis[2].innerHTML = `<strong>शबरी आवास योजना:</strong> ${sc.shabari} लाभार्थी.`;
      if (lis[3] && sc.modi) lis[3].innerHTML = `<strong>मोदी आवास योजना:</strong> ${sc.modi} लाभार्थी.`;
    }
    const welfareUl = document.querySelector("#schemes-welfare ul");
    if (welfareUl) {
      const lis = welfareUl.querySelectorAll("li");
      if (lis[0] && sc.mregs) lis[0].innerHTML = `<strong>मनरेगा (MREGS):</strong> ${sc.mregs} लाभार्थी / कामे. <a href="https://vbgramg.dord.gov.in/vbgramg/home.aspx" target="_blank">[अधिकृत संकेतस्थळ]</a>`;
      if (lis[1] && sc.ujjwala) lis[1].innerHTML = `<strong>उज्ज्वला योजना:</strong> ${sc.ujjwala} लाभार्थी.`;
      if (lis[2] && sc.ladki_bahin) lis[2].innerHTML = `<strong>लाडकी बहीण योजना:</strong> ${sc.ladki_bahin} लाभार्थी. <a href="https://sjsa.maharashtra.gov.in/" target="_blank">[सामाजिक न्याय विभाग]</a>`;
    }
  }

  function updateNotices(notices) {
    if (!Array.isArray(notices) || !notices.length) return;
    const ul = document.querySelector("#notices-alerts ul");
    if (!ul) return;
    const items = notices.map(
      (n) =>
        `<li>📌 <strong>${n.date || ""} — ${n.meeting_type || ""}:</strong> ${n.subject || ""} <em>(${n.status || ""})</em></li>`
    );
    items.push('<li>📌 <strong>कर भरणा आवाहन:</strong> घरपट्टी व पाणीपट्टी भरणा मोहीम.</li>');
    ul.innerHTML = items.join("");
  }

  function updateGallery(photos, videos) {
    const track = document.getElementById("galleryTrack");
    if (!track) return;
    const pList = Array.isArray(photos) ? photos : [];
    const vList = Array.isArray(videos) ? videos : [];
    if (!pList.length && !vList.length) return;

    const combined = [
      ...pList.map((p) => ({ type: "image", src: p.src, fallback: p.fallback || "grampanchayat.jpeg" })),
      ...vList.map((v) => ({ type: "video", src: v.src, poster: v.poster || "grampanchayat.jpeg", fallback: v.fallback || "grampanchayat.jpeg" }))
    ];

    track.innerHTML = combined
      .map((item) =>
        item.type === "video"
          ? `<div class="gallery-card"><div class="gallery-media-box"><video src="${item.src}" poster="${item.poster}" controls playsinline preload="metadata"></video></div></div>`
          : `<div class="gallery-card"><div class="gallery-media-box"><img src="${item.src}" alt="" onerror="this.onerror=null;this.src='${item.fallback}';"></div></div>`
      )
      .join("");

    if (typeof window.openLightbox === "function") {
      track.querySelectorAll("img").forEach((img) => {
        img.addEventListener("click", () => window.openLightbox(img));
      });
    }
    rebuildTrackClones("galleryTrack");
  }

  function applyAllData(data) {
    if (!data || typeof data !== "object") return;

    setTextByIdOrSelector("tickerMr", "marquee .lang-mr", data.ticker_mr);
    setTextByIdOrSelector("tickerEn", "marquee .lang-en", data.ticker_en);
    setTextByIdOrSelector("suvicharMr", ".suvichar-box .lang-mr", data.suvichar_mr);
    setTextByIdOrSelector("suvicharEn", ".suvichar-box .lang-en", data.suvichar_en);

    updateVillageStats(data.village_stats);
    updateProgressBars(data.progress_meter);
    updateOfficials(data.officials);
    updateProjects(data.projects);
    updateSchemes(data.schemes_counts);
    updateNotices(data.gram_sabha_notices);
    updateGallery(data.photo_gallery, data.video_gallery);

    if (typeof window.searchWebsite === "function") {
      const q = document.getElementById("searchInput")?.value?.trim();
      if (q) window.searchWebsite();
    }
  }

  async function syncFromCms() {
    try {
      const res = await fetch(`${SITE_JSON_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      applyAllData(data);
    } catch (err) {
      console.warn("cms-sync.js sync error:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      setTimeout(syncFromCms, 0);
    });
  } else {
    setTimeout(syncFromCms, 0);
  }
})();
