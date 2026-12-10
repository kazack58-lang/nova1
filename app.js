// ---------- общее ----------

let DATA = null;

async function loadData() {
  const r = await fetch("data.json", { cache: "no-store" });
  if (!r.ok) throw new Error("data.json не найден");
  DATA = await r.json();
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : s;
  return d.innerHTML;
}

function priceFmt(p) {
  const v = +p || 0;
  return (v % 1 === 0 ? v : v.toFixed(2)) + " \u20BD";
}

function card(item) {
  return '<a class="card" href="product.html?id=' + item.id + '">' +
    (item.image ? '<img src="' + esc(item.image) + '" alt="">' : '<div class="ph"></div>') +
    '<span class="tag">' + esc(item.section) + '</span>' +
    '<h3>' + esc(item.title) + '</h3>' +
    '<p class="price">' + priceFmt(item.price) + '</p></a>';
}

function loadFail() {
  const msg = '<p class="empty">Не удалось загрузить data.json. ' +
    'Откройте сайт по адресу GitHub Pages, а не как локальный файл.</p>';
  const t = document.getElementById("tabs");
  const g = document.getElementById("grid");
  if (t) t.innerHTML = "";
  if (g) g.innerHTML = msg;
  const b = document.getElementById("box");
  if (b) b.innerHTML = msg;
}

// ---------- каталог ----------

async function initCatalog() {
  try { await loadData(); } catch (e) { return loadFail(); }
  const params = new URLSearchParams(location.search);
  const active = params.get("section") || "";
  document.getElementById("tabs").innerHTML =
    '<a class="' + (!active ? "active" : "") + '" href="index.html">\u0412\u0441\u0435</a>' +
    DATA.sections.map(s =>
      '<a class="' + (active === s ? "active" : "") +
      '" href="index.html?section=' + encodeURIComponent(s) + '">' + esc(s) + '</a>').join("");
  const items = active && DATA.sections.includes(active)
    ? DATA.products.filter(p => p.section === active)
    : DATA.products;
  document.getElementById("grid").innerHTML = items.length
    ? items.map(card).join("")
    : '<p class="empty">\u0412 \u044D\u0442\u043E\u043C \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \u043F\u043E\u043A\u0430 \u043F\u0443\u0441\u0442\u043E.</p>';
}

// ---------- карточка товара ----------

async function initProduct() {
  try { await loadData(); } catch (e) { return loadFail(); }
  const id = +new URLSearchParams(location.search).get("id");
  const item = DATA.products.find(p => p.id === id);
  const box = document.getElementById("box");
  if (!item) { box.innerHTML = '<p class="empty">\u0422\u043E\u0432\u0430\u0440 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D.</p>'; return; }
  document.title = item.title;
  box.innerHTML =
    (item.image ? '<img src="' + esc(item.image) + '" alt="">' : "") +
    '<div class="info">' +
    '<span class="tag">' + esc(item.section) + '</span>' +
    '<h1>' + esc(item.title) + '</h1>' +
    '<p class="price">' + priceFmt(item.price) + '</p>' +
    '<p class="desc">' + esc(item.description) + '</p>' +
    '<a class="btn order" href="https://t.me/' + encodeURIComponent(DATA.telegram) +
    '" target="_blank" rel="noopener">\u0417\u0430\u043A\u0430\u0437\u0430\u0442\u044C</a>' +
    '<a class="back" href="index.html">\u2190 \u041D\u0430\u0437\u0430\u0434 \u0432 \u043A\u0430\u0442\u0430\u043B\u043E\u0433</a>' +
    '</div>';
}

// ---------- админка ----------

let EDIT = null;
let editingId = null;

function repoEditUrl() {
  // строит ссылку на редактирование data.json из адреса сайта
  const h = location.hostname; // nick.github.io
  const user = h.split(".")[0];
  const seg = location.pathname.split("/").filter(Boolean);
  const repo = (seg.length && seg[0].endsWith(".html")) ? user : (seg[0] || user);
  return "https://github.com/" + user + "/" + repo + "/edit/main/data.json";
}

function renderList() {
  const tbody = document.getElementById("list");
  tbody.innerHTML = EDIT.products.slice().reverse().map(p =>
    "<tr><td>" + esc(p.title) + "</td><td>" + esc(p.section) + "</td><td>" + priceFmt(p.price) +
    '</td><td class="actions"><button data-edit="' + p.id + '">\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C</button>' +
    '<button data-del="' + p.id + '" class="del">\u0423\u0434\u0430\u043B\u0438\u0442\u044C</button></td></tr>').join("");
}

function fillSectionSelect() {
  document.getElementById("f_section").innerHTML =
    EDIT.sections.map(s => '<option value="' + esc(s) + '">' + esc(s) + "</option>").join("");
}

function openForm(item) {
  editingId = item ? item.id : null;
  document.getElementById("formTitle").textContent = item ? "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u043E\u0432\u0430\u0440" : "\u041D\u043E\u0432\u044B\u0439 \u0442\u043E\u0432\u0430\u0440";
  document.getElementById("f_title").value = item ? item.title : "";
  document.getElementById("f_section").value = item ? item.section : EDIT.sections[0];
  document.getElementById("f_price").value = item ? item.price : 0;
  document.getElementById("f_image").value = item ? (item.image || "") : "";
  document.getElementById("f_desc").value = item ? (item.description || "") : "";
  document.getElementById("formBox").hidden = false;
  window.scrollTo(0, document.getElementById("formBox").offsetTop);
}

function saveForm(e) {
  e.preventDefault();
  const rec = {
    id: editingId || (EDIT.products.length ? Math.max(...EDIT.products.map(p => p.id)) + 1 : 1),
    title: document.getElementById("f_title").value.trim() || "\u0411\u0435\u0437 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F",
    section: document.getElementById("f_section").value,
    description: document.getElementById("f_desc").value.trim(),
    price: +document.getElementById("f_price").value || 0,
    image: document.getElementById("f_image").value.trim()
  };
  const i = EDIT.products.findIndex(p => p.id === rec.id);
  if (i >= 0) EDIT.products[i] = rec; else EDIT.products.push(rec);
  renderList();
  document.getElementById("formBox").hidden = true;
}

function exportJson() {
  const text = JSON.stringify(EDIT, null, 2);
  const blob = new Blob([text], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "data.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

async function copyJson() {
  const text = JSON.stringify(EDIT, null, 2);
  const area = document.getElementById("copyArea");
  area.hidden = false;
  area.value = text;
  area.select();
  try { await navigator.clipboard.writeText(text); }
  catch (e) { document.execCommand("copy"); }
  area.hidden = true;
}

async function initAdmin() {
  try { await loadData(); } catch (e) { return loadFail(); }
  const gate = document.getElementById("gate");
  const editor = document.getElementById("editor");

  document.getElementById("ghEdit").href = repoEditUrl();

  if (sessionStorage.getItem("admin_ok") === "1") { showEditor(); return; }

  document.getElementById("gateForm").addEventListener("submit", e => {
    e.preventDefault();
    const pwd = document.getElementById("pwd").value;
    if (pwd === DATA.admin_password) {
      sessionStorage.setItem("admin_ok", "1");
      showEditor();
    } else {
      document.getElementById("gateErr").textContent =
        "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C";
    }
  });

  function showEditor() {
    gate.hidden = true;
    editor.hidden = false;
    EDIT = JSON.parse(JSON.stringify(DATA));
    fillSectionSelect();
    renderList();
    document.getElementById("newBtn").onclick = () => openForm(null);
    document.getElementById("form").addEventListener("submit", saveForm);
    document.getElementById("cancelBtn").onclick = () => { document.getElementById("formBox").hidden = true; };
    document.getElementById("saveBtn").onclick = exportJson;
    document.getElementById("copyBtn").onclick = copyJson;
    document.getElementById("list").addEventListener("click", e => {
      const editId = e.target.getAttribute("data-edit");
      const delId = e.target.getAttribute("data-del");
      if (editId) openForm(EDIT.products.find(p => p.id === +editId));
      if (delId && confirm("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0442\u043E\u0432\u0430\u0440?")) {
        EDIT.products = EDIT.products.filter(p => p.id !== +delId);
        renderList();
      }
    });
  }
}

// ---------- запуск ----------

if (document.getElementById("tabs")) initCatalog();
else if (document.getElementById("box")) initProduct();
else if (document.getElementById("gate")) initAdmin();
