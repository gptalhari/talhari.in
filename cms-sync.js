(function () {
  const SITE_JSON_URL = "./site.json";

  function parsePercent(val) {
    if (!val) return null;
    const map = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };
    const n = parseFloat(String(val).replace(/[०-९]/g, (d) => map[d]).replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null;
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el && typeof val === "string" && val.trim()) el.textContent = val;
  }

  function rebuildTrack(trackId) {
    const track = document.getElementById(trackId);
    if (!track) return;
    track.querySelectorAll(".scroll-clone").forEach((el) => el.remove());
    Array.from(track.children).forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.classList.add("scroll-clone");
      track.appendChild(clone);
    });
    if (window.scrollControllers && window.scrollControllers[trackId]) {
      window.scrollControllers[trackId].offset = 0;
    }
  }

  function applyData(data) {
    if (!data || typeof data !== "object") return;

    setText("tickerMr", data.ticker_mr);
    setText("tickerEn", data.ticker_en);
    setText("suvicharMr", data.suvichar_mr);
    setText("suvicharEn", data.suvichar_en);

    const st = data.village_stats;
    const stTrack = document.getElementById("statsTrack");
    if (st && stTrack) {
      const cards = [
        { v: st.voters, l: "एकूण मतदार संख्या" },
        { v: st.wards, l: "एकूण प्रभाग (वॉर्ड)" },
        { v: st.area, l: "एकूण क्षेत्रफळ" },
        { v: st.forest_area, l: "वनक्षेत्र" },
        { v: st.literacy, l: "साक्षरता दर" }
      ].filter((x) => x.v);
      if (cards.length) {
        stTrack.innerHTML = cards.map((x) => `<div class="stat-card"><h3>${x.v}</h3><p>${x.l}</p></div>`).join("");
        rebuildTrack("statsTrack");
      }
    }

    const pm = data.progress_meter;
    if (pm) {
      [
        ["har_ghar_jal", "progJalText", "progJalBar"],
        ["sanitation", "progSanText", "progSanBar"],
        ["electricity_solar", "progElecText", "progElecBar"],
        ["finance_utilization", "progFinText", "progFinBar"],
        ["grievance_solved", "progGrievText", "progGrievBar"],
        ["forest_plantation", "progForText", "progForBar"]
      ].forEach(([k, tId, bId]) => {
        const pct = parsePercent(pm[k]);
        if (pct === null) return;
        const tEl = document.getElementById(tId);
        const bEl = document.getElementById(bId);
        if (tEl) tEl.textContent = pm[k];
        if (bEl) bEl.style.width = `${pct}%`;
      });
    }

    const off = data.officials;
    if (off) {
      setText("sarpanchNameDisplay", off.sarpanch_name);
      setText("gramsevakNameDisplay", off.gramsevak_name);
      setText("operatorNameDisplay", off.operator_name);
      const setImg = (id, src) => {
        const img = document.getElementById(id);
        if (img && src) img.src = src;
      };
      setImg("previewSarpanchImg", off.sarpanch_photo);
      setImg("previewGramsevakImg", off.gramsevak_photo);
      setImg("previewOperatorImg", off.operator_photo);
    }

    if (Array.isArray(data.projects) && data.projects.length) {
      const pt = document.getElementById("projectsTrack");
      if (pt) {
        pt.innerHTML = data.projects
          .map(
            (p) =>
              `<div class="project-scroll-card"><div class="project-scroll-top"><span>#${p.sr_no || ""} • ${p.year || ""}</span><span class="badge badge-done">${p.status || "पूर्ण"}</span></div><h4>${p.name || ""}</h4><div class="project-scroll-meta">योजनेचे नाव: ${p.scheme || ""}</div></div>`
          )
          .join("");
        rebuildTrack("projectsTrack");
      }
      const tb = document.querySelector("#projectsTable tbody");
      if (tb) {
        tb.innerHTML = data.projects
          .map(
            (p) =>
              `<tr><td>${p.sr_no || ""}</td><td>${p.name || ""}</td><td>${p.scheme || ""}</td><td><span class="badge badge-done">${p.status || "पूर्ण"}</span></td></tr>`
          )
          .join("");
      }
    }

    const sc = data.schemes_counts;
    const sl = document.getElementById("schemesList");
    if (sc && sl) {
      sl.innerHTML = `<li><strong>PMAY:</strong> ${sc.pmay || 0}</li><li><strong>रमाई:</strong> ${sc.ramai || 0}</li><li><strong>शबरी:</strong> ${sc.shabari || 0}</li><li><strong>मोदी:</strong> ${sc.modi || 0}</li><li><strong>मनरेगा:</strong> ${sc.mregs || 0}</li><li><strong>उज्ज्वला:</strong> ${sc.ujjwala || 0}</li><li><strong>लाडकी बहीण:</strong> ${sc.ladki_bahin || 0}</li>`;
    }

    const nl = document.getElementById("noticesList");
    if (Array.isArray(data.gram_sabha_notices) && nl) {
      nl.innerHTML = data.gram_sabha_notices
        .map((n) => `<li><strong>${n.date || ""} — ${n.meeting_type || ""}:</strong> ${n.subject || ""}</li>`)
        .join("");
    }

    const photos = Array.isArray(data.photo_gallery) ? data.photo_gallery : [];
    const videos = Array.isArray(data.video_gallery) ? data.video_gallery : [];
    const gTrack = document.getElementById("galleryTrack");
    if ((photos.length || videos.length) && gTrack) {
      const items = [
        ...photos.map((p) => ({ type: "image", src: p.src, fallback: p.fallback || "grampanchayat.jpeg" })),
        ...videos.map((v) => ({ type: "video", src: v.src, poster: v.poster || "grampanchayat.jpeg", fallback: v.fallback || "grampanchayat.jpeg" }))
      ];
      gTrack.innerHTML = items
        .map((item) =>
          item.type === "video"
            ? `<div class="gallery-card"><div class="gallery-media-box"><video src="${item.src}" poster="${item.poster}" controls playsinline preload="metadata"></video></div></div>`
            : `<div class="gallery-card"><div class="gallery-media-box"><img src="${item.src}" alt="" onerror="this.onerror=null;this.src='${item.fallback}';"></div></div>`
        )
        .join("");
      rebuildTrack("galleryTrack");
    }
  }

  async function sync() {
    try {
      const res = await fetch(`${SITE_JSON_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      applyData(data);
    } catch (err) {
      console.warn("cms-sync.js:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", sync);
  } else {
    sync();
  }
})();