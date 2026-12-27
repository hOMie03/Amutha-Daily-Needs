// ====== EDIT THESE THREE LINES ======
const SHEET_URL = "https://docs.google.com/spreadsheets/d/1pWs2RiO3tSplfLYGW65J5Z3-z-Ft2a_OHBOwuhvYFpI/";
const WHATSAPP_URL = "https://chat.whatsapp.com/";
const SHEET_TAB = "Products";
// ====================================

const $ = id => document.getElementById(id);
let items = [], category = "All";
$("buy").href = WHATSAPP_URL;

function imageUrl(url) {
    const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*?id=)([\w-]+)/);
    return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w500` : url;
}

function el(tag, cls, text) {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
}

// Several photos: separate the links in the image cell with a comma or new line
function addPhotos(pic, item) {
    const urls = item.image.split(/[\s,|]+(?=https?:)/).map(u => u.replace(/[,|]+$/, "")).filter(Boolean);
    if (!urls.length) { pic.textContent = item.name[0]; return; }
    const slides = el("div", "slides"), count = el("span", "count");
    const current = () => Math.round(slides.scrollLeft / (slides.clientWidth || 1));
    const update = () => {
        const n = slides.children.length;
        if (!n) pic.textContent = item.name[0];
        count.textContent = `${current() + 1}/${n}`;
        count.hidden = n < 2;
    };
    urls.forEach((url, k) => {
        const img = new Image();
        img.alt = `${item.name}, photo ${k + 1}`;
        img.loading = "lazy";
        img.src = imageUrl(url);
        img.onerror = () => { img.remove(); update(); };
        slides.append(img);
    });
    slides.onscroll = update;
    // Tap or click shows the next photo
    slides.onclick = () => slides.scrollTo({ left: ((current() + 1) % slides.children.length) * slides.clientWidth, behavior: "smooth" });
    pic.append(slides, count);
    update();
}

function render() {
    const q = $("search").value.trim().toLowerCase();
    const shown = items.filter(i =>
        (category === "All" || i.category === category) && i.name.toLowerCase().includes(q));
    $("grid").replaceChildren(...shown.map(i => {
        const card = el("article", "item"), pic = el("div", "pic"), info = el("div", "info");
        addPhotos(pic, i);
        info.append(el("div", "name", i.name), el("div", "price", i.price && "₹" + i.price), el("div", "qty", i.quantity));
        card.append(pic, info);
        return card;
    }));
    $("msg").textContent = shown.length ? "" : "No items found. Try another word or ask us on WhatsApp.";
}

function renderCats() {
    const names = [...new Set(items.map(i => i.category).filter(Boolean))];
    if (!names.length) return;
    $("cats").replaceChildren(...["All", ...names].map(n => {
        const b = el("button", "", n);
        b.setAttribute("aria-pressed", n === category);
        b.onclick = () => { category = n; renderCats(); render(); };
        return b;
    }));
}

function show(rows) {
    items = rows.filter(r => r.name && /^(true|yes|1)$/i.test(r.instock));
    renderCats(); render();
}

function fail() {
    $("msg").textContent = "Could not load items. Check your internet and refresh, or ask us on WhatsApp.";
}

// Google sends the sheet back by calling this function
function onSheet(res) {
    clearTimeout(timer);
    if (res.status === "error") return fail();
    const heads = res.table.cols.map(c => c.label.toLowerCase().replace(/[^a-z]/g, ""));
    show(res.table.rows.map(row => Object.fromEntries(heads.map((h, i) => {
        const cell = row.c[i];
        return [h, cell && cell.v != null ? String(cell.v).trim() : ""];
    }))).map(r => ({ ...r, image: r.image || r.imageurl || "" })));
}

let timer;
const id = (SHEET_URL.match(/\/d\/([\w-]+)/) || [])[1];
$("search").oninput = render;

function route() {
    const page = location.hash === "#shop" ? "shop" : "home";
    $("home").hidden = page !== "home";
    $("shop").hidden = page !== "shop";
    document.querySelectorAll(".tabs a").forEach(a =>
        a.hash === "#" + page ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    scrollTo(0, 0);
}
addEventListener("hashchange", route);
route();

if (id) {
    const s = document.createElement("script");
    s.src = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=responseHandler:onSheet&headers=1&sheet=${encodeURIComponent(SHEET_TAB)}&t=${Date.now()}`;
    s.onerror = fail;
    timer = setTimeout(fail, 10000);
    document.body.append(s);
} else {
    // Sample items, shown until you add your sheet URL
    show([
        { name: "Ponni rice", price: "320", quantity: "5 kg", instock: "true", category: "Grocery", image: "" },
        { name: "Toor dal", price: "160", quantity: "1 kg", instock: "true", category: "Grocery", image: "" },
        { name: "Bath soap", price: "40", quantity: "1 piece", instock: "true", category: "Personal care", image: "" }
    ]);
}