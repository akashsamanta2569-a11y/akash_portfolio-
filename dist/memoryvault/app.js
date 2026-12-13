const categories = ["Ideas", "Moments", "Journal", "Other"];
const storageKey = "memoryvault.entries.v1";
const backupFormat = "memoryvault-backup-v1";
const maxBackupBytes = 5 * 1024 * 1024;
const sample = [
  { id: "sample-3", title: "The coast at blue hour", category: "Moments", body: "We stayed on the beach until the sky went dark. The waves were the only thing we could hear.", createdAt: "2026-06-14T15:00:00Z", favorite: true },
  { id: "sample-2", title: "An atlas of everyday sounds", category: "Ideas", body: "Record the train platform, the kettle, and the Sunday market. Make a map you can listen to.", createdAt: "2026-06-12T15:00:00Z", favorite: false },
  { id: "sample-1", title: "A quieter Sunday", category: "Journal", body: "Left my phone at home and took the long way to the bakery. I want to do that again next week.", createdAt: "2026-06-07T15:00:00Z", favorite: false },
];

const get = (id) => document.getElementById(id);
const landing = get("landing");
const vault = get("vault");
const vaultTitle = get("vault-title");
const search = get("memory-search");
const categoryFilter = get("category-filter");
const list = get("memory-list");
const empty = get("empty-state");
const emptyAction = get("empty-action");
const dialog = get("memory-dialog");
const form = get("memory-form");
const titleField = form.elements.namedItem("title");
const categoryField = form.elements.namedItem("category");
const memoryField = form.elements.namedItem("body");
const editorError = get("editor-error");
const deleteWarning = get("delete-warning");
const viewButtons = [...document.querySelectorAll("[data-view]")];
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

let mode = null;
let view = "all";
let entries = [];
let demoEntries = sample;
let storageAvailable = true;
let editingId = null;
let editorTrigger = null;
let toastTimer;

for (const category of categories) {
  categoryFilter.add(new Option(category, category));
  categoryField.add(new Option(category, category));
}

function notify(message) {
  const toast = get("toast");
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 3600);
}

function readVault() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(data) || !data.every(isMemory)) throw new Error("Invalid vault data");
    storageAvailable = true;
    return data;
  } catch {
    storageAvailable = false;
    return [];
  }
}

function isMemory(entry) {
  return entry && typeof entry.id === "string" &&
    typeof entry.title === "string" && typeof entry.body === "string" &&
    categories.includes(entry.category) && typeof entry.favorite === "boolean" &&
    Number.isFinite(Date.parse(entry.createdAt));
}

function storeChange(change) {
  if (mode === "demo") {
    demoEntries = change(demoEntries);
    entries = demoEntries;
    return true;
  }

  try {
    const current = readVault();
    if (!storageAvailable) return false;
    const next = change(current);
    localStorage.setItem(storageKey, JSON.stringify(next));
    entries = next;
    return true;
  } catch {
    return false;
  }
}

function route(initial = false) {
  const hash = location.hash;
  const nextMode = hash === "#vault" ? "personal" : hash === "#demo" ? "demo" : null;
  if (nextMode === mode && !initial) {
    if (hash === "#home" || !hash) window.scrollTo(0, 0);
    return;
  }

  if (dialog.open) dialog.close();
  clearTimeout(toastTimer);
  get("toast").textContent = "";
  mode = nextMode;
  landing.hidden = Boolean(mode);
  vault.hidden = !mode;
  const headerAction = get("header-cta");
  headerAction.href = mode === "personal" ? "#home" : "#vault";
  headerAction.firstChild.textContent = mode === "personal" ? "Back to home " : "Open vault ";

  if (!mode) {
    document.title = "MemoryVault AI | Keep what matters.";
    const section = hash === "#features" || hash === "#how-it-works" ? get(hash.slice(1)) : null;
    if (section) section.scrollIntoView();
    else if (hash !== "#main") window.scrollTo(0, 0);
    if (!initial && (!hash || hash === "#home")) document.querySelector(".topbar .wordmark").focus({ preventScroll: true });
    return;
  }

  view = "all";
  search.value = "";
  categoryFilter.value = "";
  const demo = mode === "demo";
  entries = demo ? demoEntries : readVault();
  get("backup-actions").hidden = demo;
  vaultTitle.textContent = demo ? "Demo vault" : "My vault";
  document.title = `${vaultTitle.textContent} | MemoryVault AI`;
  get("vault-label").textContent = demo ? "SAMPLE LIBRARY" : "PERSONAL LIBRARY";
  get("vault-description").textContent = demo ? "Explore a few sample memories or add one of your own." : "Make room for what you want to remember.";
  get("storage-note").textContent = demo ? "Demo changes reset when you reload." : "Notes are stored in this browser without encryption.";
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  if (!initial) vaultTitle.focus({ preventScroll: true });
}

function makeIcon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", `#i-${name}`);
  svg.append(use);
  return svg;
}

function makeCard(entry) {
  const card = document.createElement("article");
  card.className = "memory-card";
  card.dataset.id = entry.id;
  card.dataset.category = entry.category;
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = entry.category;
  const heading = document.createElement("h2");
  const open = document.createElement("button");
  open.type = "button";
  open.className = "memory-open";
  open.textContent = entry.title;
  open.addEventListener("click", () => openEditor(entry, open));
  heading.append(open);
  const description = document.createElement("p");
  description.textContent = entry.body;
  const date = document.createElement("time");
  date.dateTime = entry.createdAt;
  date.textContent = dateFormat.format(new Date(entry.createdAt));
  const favorite = document.createElement("button");
  favorite.type = "button";
  favorite.className = "icon-button favorite-button";
  favorite.setAttribute("aria-label", `Favorite ${entry.title}`);
  favorite.setAttribute("aria-pressed", String(entry.favorite));
  favorite.append(makeIcon("star"));
  favorite.addEventListener("click", () => {
    if (!storeChange((current) => current.map((item) => item.id === entry.id ? { ...item, favorite: !item.favorite } : item))) {
      notify("Couldn’t update the favorite. Check browser storage and try again.");
      return;
    }
    render();
    (findCardButton(entry.id, ".favorite-button") ?? viewButtons[1]).focus();
    const updated = entries.find((item) => item.id === entry.id);
    if (updated) notify(updated.favorite ? "Added to favorites" : "Removed from favorites");
  });
  card.append(tag, heading, description, date, favorite);
  return card;
}

function findCardButton(id, selector) {
  return [...list.children].find((card) => card.dataset.id === id)?.querySelector(selector);
}

function render() {
  const query = search.value.trim().toLocaleLowerCase();
  const category = categoryFilter.value;
  const visible = entries.filter((entry) =>
    (view === "all" || entry.favorite) &&
    (!category || entry.category === category) &&
    (!query || [entry.title, entry.body, entry.category].some((value) => value.toLocaleLowerCase().includes(query)))
  );

  get("all-count").textContent = entries.length;
  get("favorite-count").textContent = entries.filter((entry) => entry.favorite).length;
  for (const button of viewButtons) button.setAttribute("aria-pressed", String(button.dataset.view === view));
  get("result-count").textContent = `${visible.length} ${visible.length === 1 ? "memory" : "memories"}`;

  list.replaceChildren(...visible.map(makeCard));
  empty.hidden = visible.length > 0;
  if (empty.hidden) return;

  let message = ["Your vault is ready", "Add a memory to start your collection.", "Add a memory"];
  if (view === "favorites") message = ["No favorites yet", "Star a memory to keep it close.", "View all memories"];
  if (query || category) message = ["No matching memories", "Try a different search or clear your filters.", "Clear filters"];
  if (mode === "personal" && !storageAvailable) message = ["Vault storage is unavailable", "Allow browser storage or switch to the demo.", "Open demo"];
  const [title, description, action] = message;
  get("empty-title").textContent = title;
  get("empty-text").textContent = description;
  emptyAction.textContent = action;
}

function openEditor(entry = null, trigger = document.activeElement) {
  editingId = entry?.id ?? null;
  editorTrigger = trigger;
  get("editor-title").textContent = entry ? "Edit memory" : "New memory";
  titleField.value = entry?.title ?? "";
  categoryField.value = entry?.category ?? categories[0];
  memoryField.value = entry?.body ?? "";
  get("delete-memory").hidden = !entry;
  deleteWarning.hidden = true;
  editorError.textContent = "";
  dialog.showModal();
}

window.addEventListener("hashchange", () => route());
document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  const main = get("main");
  main.focus({ preventScroll: true });
  main.scrollIntoView();
});
window.addEventListener("storage", (event) => {
  if (mode === "personal" && (event.key === storageKey || event.key === null)) {
    entries = readVault();
    render();
  }
});

for (const button of viewButtons) {
  button.addEventListener("click", () => {
    view = button.dataset.view;
    render();
  });
}

search.addEventListener("input", render);
categoryFilter.addEventListener("change", render);
get("new-memory").addEventListener("click", () => openEditor());
const backupFile = get("backup-file");
get("import-backup").addEventListener("click", () => backupFile.click());
get("export-backup").addEventListener("click", () => {
  const current = readVault();
  if (!storageAvailable) {
    notify("Couldn’t export. Check that browser storage is available.");
    return;
  }
  const file = new Blob([JSON.stringify({ format: backupFormat, entries: current }, null, 2)], {
    type: "application/json",
  });
  if (file.size > maxBackupBytes) {
    notify("This vault exceeds the 5 MB backup limit.");
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "memoryvault-backup.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify("Backup download started");
});

backupFile.addEventListener("change", async () => {
  const file = backupFile.files[0];
  backupFile.value = "";
  if (!file) return;

  let imported;
  try {
    if (file.size > maxBackupBytes) throw new Error("Backup too large");
    const data = JSON.parse(await file.text());
    if (data?.format !== backupFormat || !Array.isArray(data.entries) || !data.entries.every(isMemory)) {
      throw new Error("Invalid backup");
    }
    imported = data.entries;
  } catch {
    if (mode === "personal") notify("Choose a valid MemoryVault JSON backup under 5 MB.");
    return;
  }

  if (mode !== "personal") return;
  let added = 0;
  if (!storeChange((current) => {
    const knownIds = new Set(current.map((entry) => entry.id));
    const newEntries = [];
    for (const { id, title, body, category, createdAt, favorite } of imported) {
      if (knownIds.has(id)) continue;
      knownIds.add(id);
      newEntries.push({ id, title, body, category, createdAt, favorite });
    }
    added = newEntries.length;
    return [...newEntries, ...current];
  })) {
    notify("Couldn’t import the backup. Check browser storage and try again.");
    return;
  }
  render();
  notify(added ? `Imported ${added} ${added === 1 ? "memory" : "memories"}` : "All entries already exist in this vault.");
});
emptyAction.addEventListener("click", () => {
  if (mode === "personal" && !storageAvailable) {
    location.hash = "demo";
  } else if (search.value.trim() || categoryFilter.value) {
    search.value = "";
    categoryFilter.value = "";
    render();
    search.focus();
  } else if (view === "favorites") {
    view = "all";
    render();
    viewButtons[0].focus();
  } else {
    openEditor();
  }
});

get("close-editor").addEventListener("click", () => dialog.close());
get("cancel-editor").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (!mode) return;
  const updatedButton = editingId && findCardButton(editingId, ".memory-open");
  const validTrigger = editorTrigger?.isConnected && !editorTrigger.closest("[hidden]") && editorTrigger;
  (updatedButton || validTrigger || get("new-memory")).focus();
});

get("delete-memory").addEventListener("click", () => {
  deleteWarning.hidden = false;
  get("confirm-delete").focus();
});

get("confirm-delete").addEventListener("click", () => {
  if (!storeChange((current) => current.filter((entry) => entry.id !== editingId))) {
    editorError.textContent = "Couldn’t delete this memory. Check browser storage and try again.";
    return;
  }
  render();
  dialog.close();
  notify("Memory deleted");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleField.value.trim();
  const body = memoryField.value.trim();
  if (!title || !body) {
    editorError.textContent = "Enter a title and a memory before saving.";
    (title ? memoryField : titleField).focus();
    return;
  }
  const fields = { title, body, category: categoryField.value };
  const isNew = editingId === null;
  if (!storeChange((current) => {
    if (!isNew) {
      if (!current.some((entry) => entry.id === editingId)) throw new Error("Memory was deleted");
      return current.map((entry) => entry.id === editingId ? { ...entry, ...fields } : entry);
    }
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return [{ ...fields, id, createdAt: new Date().toISOString(), favorite: false }, ...current];
  })) {
    editorError.textContent = "Couldn’t save this memory. Check that browser storage is available and the memory still exists.";
    return;
  }
  if (isNew) {
    view = "all";
    search.value = "";
    categoryFilter.value = "";
  }
  render();
  dialog.close();
  notify(isNew ? "Memory saved" : "Memory updated");
});

route(true);
