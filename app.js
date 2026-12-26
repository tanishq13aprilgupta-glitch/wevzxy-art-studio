let activeTab = "All";
let wishlist = JSON.parse(localStorage.getItem("was_wish") || "[]");
let cart = JSON.parse(localStorage.getItem("was_cart") || "[]");
let inspArt = null, inspFrameIdx = 1;

const FRAMES = [
  { name: "Frameless Canvas", add: 0, border: "2px solid #2e2938", bg: "#141218" },
  { name: "Matte Black Wood", add: 600, border: "10px solid #18181b", bg: "#09090b" },
  { name: "Champagne Gold", add: 900, border: "10px solid #d4af37", bg: "#29200b" },
  { name: "Gallery White", add: 600, border: "10px solid #f4f4f5", bg: "#e4e4e7" }
];

const $ = id => document.getElementById(id);

function showToast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}

function copyText(txt) {
  if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
}

function makeArtVisual(art) {
  if (art.image) {
    const img = document.createElement("img");
    img.src = art.image;
    img.alt = art.title;
    return img;
  }
  const c = document.createElement("canvas");
  c.width = 320; c.height = 400;
  const g = c.getContext("2d");
  const p = art.palette || ["#1e1b4b", "#d4af37", "#be185d"];
  const grd = g.createLinearGradient(0, 0, 320, 400);
  grd.addColorStop(0, p[0]); grd.addColorStop(0.55, p[1]); grd.addColorStop(1, p[2]);
  g.fillStyle = grd; g.fillRect(0, 0, 320, 400);

  for (let i = 0; i < 28; i++) {
    g.fillStyle = p[i % 3];
    g.globalAlpha = 0.25 + (i % 4) * 0.1;
    g.beginPath();
    g.ellipse((i * 47) % 320, (i * 63) % 400, 35 + (i % 50), 12 + (i % 30), i * 0.6, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.7;
  g.strokeStyle = "#fde68a"; g.lineWidth = 2;
  g.beginPath(); g.arc(160, 180, 68, 0, Math.PI * 2); g.stroke();
  g.font = "italic 600 16px Georgia, serif";
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.fillText("wevzxy", 232, 376);
  return c;
}

function attach3DTilt(el) {
  const tilt = (cx, cy) => {
    const r = el.getBoundingClientRect();
    const rx = ((cy - r.top) / r.height - 0.5) * -22;
    const ry = ((cx - r.left) / r.width - 0.5) * 22;
    el.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.03)`;
  };
  el.addEventListener("mousemove", e => tilt(e.clientX, e.clientY));
  el.addEventListener("touchmove", e => { if (e.touches[0]) tilt(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  ["mouseleave", "touchend"].forEach(ev => el.addEventListener(ev, () => { el.style.transform = "rotateX(0) rotateY(0) scale(1)"; }));
}

function filterTab(tab, btn) {
  activeTab = tab;
  if (btn) {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  renderGallery();
}

function toggleWish(id, ev) {
  ev.stopPropagation();
  const idx = wishlist.indexOf(id);
  if (idx > -1) wishlist.splice(idx, 1);
  else wishlist.push(id);
  localStorage.setItem("was_wish", JSON.stringify(wishlist));
  $("wishCount").textContent = wishlist.length;
  renderGallery();
}

function renderGallery() {
  const q = ($("searchInput").value || "").toLowerCase().trim();
  const sort = $("sortSel").value;
  let list = ARTWORKS.filter(a => {
    const matchTab = activeTab === "All" || (activeTab === "Wishlist" ? wishlist.includes(a.id) : a.category === activeTab);
    const matchQ = !q || a.title.toLowerCase().includes(q) || a.medium.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
    return matchTab && matchQ;
  });

  if (sort === "low") list.sort((a, b) => a.price - b.price);
  else if (sort === "high") list.sort((a, b) => b.price - a.price);

  const grid = $("galleryGrid");
  grid.innerHTML = "";
  if (!list.length) {
    grid.innerHTML = `<p style="color:var(--muted);">No artworks found. Try another filter.</p>`;
    return;
  }

  list.forEach(art => {
    const off = Math.round(((art.mrp - art.price) / art.mrp) * 100);
    const sold = art.status === "Sold Out";
    const card = document.createElement("div");
    card.className = "art-card";

    const frame = document.createElement("div");
    frame.className = "frame-3d";
    frame.appendChild(makeArtVisual(art));
    frame.innerHTML += `<span class="tag-top ${sold ? "tag-sold" : ""}">${art.status}</span>`;
    const wb = document.createElement("button");
    wb.className = "wish-btn";
    wb.innerHTML = wishlist.includes(art.id) ? "&#10084;&#65039;" : "&#9825;";
    wb.onclick = e => toggleWish(art.id, e);
    frame.appendChild(wb);
    frame.onclick = () => openInspector(art.id);
    attach3DTilt(frame);

    const info = document.createElement("div");
    info.innerHTML = `
      <div class="art-title serif">${art.title}</div>
      <div class="art-meta">${art.medium} • ${art.size}</div>
      <div class="price-row">
        <span class="price">₹${art.price.toLocaleString()}</span>
        <span class="mrp">₹${art.mrp.toLocaleString()}</span>
        <span class="off">${off > 0 ? off + "% OFF" : ""}</span>
      </div>
      <div class="card-btns">
        <button class="btn" onclick="openInspector(${art.id})">3D View</button>
        <button class="btn gold" ${sold ? "disabled style='opacity:0.45'" : ""} onclick="addToCart(${art.id}, 1)">${sold ? "Sold" : "Add to Cart"}</button>
      </div>
    `;
    card.appendChild(frame);
    card.appendChild(info);
    grid.appendChild(card);
  });
}

function openInspector(id) {
  inspArt = ARTWORKS.find(a => a.id === id);
  if (!inspArt) return;
  inspFrameIdx = 1;
  $("inspTitle").textContent = inspArt.title;
  $("inspMeta").textContent = `${inspArt.medium} • ${inspArt.size} • ${inspArt.status}`;
  $("inspDesc").textContent = inspArt.desc;

  const fr = $("inspFrame");
  fr.innerHTML = "";
  fr.appendChild(makeArtVisual(inspArt));
  attach3DTilt(fr);

  const pills = $("framePills");
  pills.innerHTML = "";
  FRAMES.forEach((f, idx) => {
    const b = document.createElement("button");
    b.className = "frame-pill" + (idx === inspFrameIdx ? " active" : "");
    b.textContent = `${f.name}${f.add ? ` (+₹${f.add})` : ""}`;
    b.onclick = () => { inspFrameIdx = idx; updateInspectorFrame(); };
    pills.appendChild(b);
  });

  const sold = inspArt.status === "Sold Out";
  $("inspAddBtn").disabled = sold;
  $("inspAddBtn").textContent = sold ? "Sold Out" : "Add to Cart";
  $("inspAddBtn").onclick = () => { addToCart(inspArt.id, inspFrameIdx); closeInspector(); toggleCart(true); };
  $("inspDmBtn").onclick = () => quickBuyDM(inspArt);

  updateInspectorFrame();
  $("inspModal").classList.add("open");
}

function updateInspectorFrame() {
  const f = FRAMES[inspFrameIdx];
  const fr = $("inspFrame");
  fr.style.border = f.border;
  fr.style.background = f.bg;
  document.querySelectorAll(".frame-pill").forEach((p, i) => p.classList.toggle("active", i === inspFrameIdx));
  $("inspPrice").textContent = `₹${(inspArt.price + f.add).toLocaleString()}`;
  $("inspMrp").textContent = `₹${(inspArt.mrp + f.add).toLocaleString()}`;
}

function closeInspector() { $("inspModal").classList.remove("open"); }

function quickBuyDM(art) {
  const f = FRAMES[inspFrameIdx];
  const tot = art.price + f.add;
  const msg = `Hi @${STUDIO_CONFIG.instagramUser}! I want to order your original artwork:\n• Title: ${art.title}\n• Size: ${art.size}\n• Frame: ${f.name}\n• Price: ₹${tot.toLocaleString()}`;
  copyText(msg);
  showToast("Order details copied! Opening Instagram DM...");
  window.open(`https://ig.me/m/${STUDIO_CONFIG.instagramUser}`, "_blank");
}

function addToCart(artId, frameIdx) {
  const art = ARTWORKS.find(a => a.id === artId);
  if (!art || art.status === "Sold Out") return;
  if (cart.some(c => c.id === artId)) { showToast("Already in Cart!"); return; }
  cart.push({ id: artId, frameIdx: frameIdx ?? 1 });
  localStorage.setItem("was_cart", JSON.stringify(cart));
  updateCartUI();
  showToast(`Added "${art.title}" to Cart!`);
}

function removeFromCart(idx) {
  cart.splice(idx, 1);
  localStorage.setItem("was_cart", JSON.stringify(cart));
  updateCartUI();
}

function toggleCart(open) {
  $("cartDrawer").classList.toggle("open", open);
  if (open) updateCartUI();
}

function updateCartUI() {
  $("cartCount").textContent = cart.length;
  const box = $("cartItems"), sum = $("cartSummary");
  box.innerHTML = "";
  if (!cart.length) {
    box.innerHTML = `<p style="color:var(--muted);font-size:13px;">Your cart is empty.</p>`;
    sum.innerHTML = "";
    return;
  }
  let sub = 0;
  cart.forEach((item, idx) => {
    const a = ARTWORKS.find(x => x.id === item.id);
    const f = FRAMES[item.frameIdx] || FRAMES[0];
    if (!a) return;
    const p = a.price + f.add;
    sub += p;
    box.innerHTML += `
      <div class="cart-item">
        <div><strong>${a.title}</strong><br/><small style="color:var(--muted);">${f.name} • ${a.size}</small></div>
        <div style="text-align:right;"><strong>₹${p.toLocaleString()}</strong><br/><button onclick="removeFromCart(${idx})" style="background:none;border:none;color:#f87171;cursor:pointer;font-size:11px;">Remove</button></div>
      </div>`;
  });
  const ship = sub >= STUDIO_CONFIG.freeShippingAbove ? 0 : STUDIO_CONFIG.shippingFee;
  sum.innerHTML = `Subtotal: ₹${sub.toLocaleString()}<br/>Insured Hardcopy Shipping: ${ship === 0 ? '<span style="color:#4ade80">FREE</span>' : "₹" + ship}<br/><strong style="color:var(--gold);font-size:16px;">Total: ₹${(sub + ship).toLocaleString()}</strong>`;
}

function placeOrderDM() {
  if (!cart.length) return showToast("Add an artwork first!");
  const name = $("chkName").value.trim(), phone = $("chkPhone").value.trim();
  const addr = $("chkAddr").value.trim(), city = $("chkCity").value.trim(), pin = $("chkPin").value.trim();
  if (!name || !phone || !addr || !city || !pin) return showToast("Please fill all delivery details!");

  let sub = 0, lines = [];
  cart.forEach(item => {
    const a = ARTWORKS.find(x => x.id === item.id), f = FRAMES[item.frameIdx] || FRAMES[0];
    if (a) { const p = a.price + f.add; sub += p; lines.push(`- ${a.title} (${f.name}, ${a.size}) = ₹${p.toLocaleString()}`); }
  });
  const ship = sub >= STUDIO_CONFIG.freeShippingAbove ? 0 : STUDIO_CONFIG.shippingFee;
  const oid = "WAS-" + Math.floor(1000 + Math.random() * 9000);
  const msg = `NEW ART ORDER #${oid}\n\nItems:\n${lines.join("\n")}\nShipping: ${ship === 0 ? "FREE" : "₹" + ship}\nTotal: ₹${(sub + ship).toLocaleString()}\n\nCustomer: ${name}\nPhone: ${phone}\nAddress: ${addr}, ${city} - ${pin}\nMode: ${$("chkPay").value}`;

  copyText(msg);
  $("dmFallback").style.display = "block";
  showToast("Order copied! Opening Instagram DM...");
  window.open(`https://ig.me/m/${STUDIO_CONFIG.instagramUser}`, "_blank");
}

function updateCommPrice() {
  const total = parseInt($("commSize").value, 10) + parseInt($("commMedium").value, 10);
  $("commPrice").textContent = `₹${total.toLocaleString()}`;
}

function bookCommission() {
  const sz = $("commSize").options[$("commSize").selectedIndex].text;
  const md = $("commMedium").options[$("commMedium").selectedIndex].text;
  const pr = $("commPrice").textContent;
  copyText(`Hi @${STUDIO_CONFIG.instagramUser}! I want to book a Custom Hardcopy Artwork:\n• Size: ${sz}\n• Medium: ${md}\n• Estimate: ${pr}`);
  showToast("Commission details copied! Opening DM...");
  window.open(`https://ig.me/m/${STUDIO_CONFIG.instagramUser}`, "_blank");
}

window.addEventListener("DOMContentLoaded", () => {
  $("brandTitle").textContent = STUDIO_CONFIG.brandName;
  $("heroTagline").textContent = STUDIO_CONFIG.tagline;
  $("wishCount").textContent = wishlist.length;
  $("cartCount").textContent = cart.length;
  if (ARTWORKS[0]) $("heroFrame1").appendChild(makeArtVisual(ARTWORKS[0]));
  if (ARTWORKS[2]) $("heroFrame2").appendChild(makeArtVisual(ARTWORKS[2]));
  renderGallery();
});
