import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

const COVER_PALETTES = [
  "linear-gradient(155deg, #4b3832, #2b211e)",
  "linear-gradient(155deg, #3c4f44, #222e27)",
  "linear-gradient(155deg, #3a4659, #1f2733)",
  "linear-gradient(155deg, #5e3c3c, #331f1f)",
  "linear-gradient(155deg, #594a36, #2e251b)",
  "linear-gradient(155deg, #4a3f55, #27202e)"
];

const DEMO_BOOKS = [
  {
    id: "demo-1",
    title: "Phillips' Science of Dental Materials",
    author: "Kenneth J. Anusavice",
    category: "Dental Materials",
    favorite: true,
    lastPage: 42,
    totalPages: 580,
    updatedAt: Date.now() - 1000 * 60 * 30,
    pdfUrl: ""
  },
  {
    id: "demo-2",
    title: "Textbook of Prosthodontics",
    author: "Deepak Nallaswamy",
    category: "Prosthodontics",
    favorite: true,
    lastPage: 18,
    totalPages: 840,
    updatedAt: Date.now() - 1000 * 60 * 60 * 6,
    pdfUrl: ""
  },
  {
    id: "demo-3",
    title: "Shafer's Textbook of Oral Pathology",
    author: "R. Rajendran",
    category: "Oral Pathology",
    favorite: false,
    lastPage: 5,
    totalPages: 960,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24,
    pdfUrl: ""
  }
];

let state = {
  user: null,
  books: [],
  activeCategory: "All",
  search: "",
  listView: false,
  readerBook: null,
  pdfDoc: null,
  pageNum: 1,
  scale: 1.25
};

let fb = null;

// DOM refs
const $ = (id) => document.getElementById(id);
const libraryGrid = $("libraryGrid");
const categoryPills = $("categoryPills");
const emptyState = $("emptyState");
const configBanner = $("configBanner");

// Theme
const savedTheme = localStorage.getItem("folio-theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);
$("themeToggle").textContent = savedTheme === "dark" ? "☀️" : "🌙";

$("themeToggle").addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("folio-theme", next);
  $("themeToggle").textContent = next === "dark" ? "☀️" : "🌙";
});

// View toggle
$("viewToggle").addEventListener("click", () => {
  state.listView = !state.listView;
  libraryGrid.className = state.listView ? "shelf-list" : "shelf-grid";
  $("viewToggle").textContent = state.listView ? "Shelf View" : "List View";
});

// Search
$("searchInput").addEventListener("input", (e) => {
  state.search = e.target.value.trim().toLowerCase();
  renderBooks();
});

// Cover color hash
function getCoverGradient(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return COVER_PALETTES[h % COVER_PALETTES.length];
}

// Init Firebase if configured
async function init() {
  if (!isFirebaseConfigured) {
    configBanner.classList.remove("hidden");
    state.books = [...DEMO_BOOKS];
    renderCategories();
    renderBooks();
    return;
  }

  const [{ initializeApp }, authMod, fsMod, stMod] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js")
  ]);

  const app = initializeApp(firebaseConfig);
  fb = {
    auth: authMod.getAuth(app),
    db: fsMod.getFirestore(app),
    storage: stMod.getStorage(app),
    authMod,
    fsMod,
    stMod
  };

  fb.authMod.onAuthStateChanged(fb.auth, async (user) => {
    state.user = user;
    $("authBtn").textContent = user ? "Sign Out" : "Sign In";
    if (user) {
      await loadCloudBooks();
    } else {
      state.books = [];
      renderCategories();
      renderBooks();
    }
  });
}

async function loadCloudBooks() {
  if (!fb || !state.user) return;
  const col = fb.fsMod.collection(fb.db, "users", state.user.uid, "books");
  const snap = await fb.fsMod.getDocs(col);
  state.books = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  renderCategories();
  renderBooks();
}

function renderCategories() {
  const custom = [...new Set(state.books.map((b) => b.category).filter(Boolean))];
  const pills = ["All", "Favorites", "Recently Read", ...custom];
  categoryPills.innerHTML = "";
  pills.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "pill" + (state.activeCategory === cat ? " active" : "");
    btn.textContent = cat;
    btn.onclick = () => {
      state.activeCategory = cat;
      renderCategories();
      renderBooks();
    };
    categoryPills.appendChild(btn);
  });
}

function renderBooks() {
  let list = [...state.books];
  if (state.activeCategory === "Favorites") {
    list = list.filter((b) => b.favorite);
  } else if (state.activeCategory === "Recently Read") {
    list = list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 10);
  } else if (state.activeCategory !== "All") {
    list = list.filter((b) => b.category === state.activeCategory);
  }

  if (state.search) {
    list = list.filter(
      (b) =>
        (b.title || "").toLowerCase().includes(state.search) ||
        (b.author || "").toLowerCase().includes(state.search) ||
        (b.category || "").toLowerCase().includes(state.search)
    );
  }

  libraryGrid.innerHTML = "";
  if (list.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }
  emptyState.classList.add("hidden");

  list.forEach((book) => {
    const pct = book.totalPages ? Math.min(100, Math.round(((book.lastPage || 1) / book.totalPages) * 100)) : 0;
    const card = document.createElement("article");
    card.className = "book-card";
    card.innerHTML = `
      <div class="cover" style="background:${getCoverGradient(book.title || "Folio")}">
        <span class="cover-cat">${book.category || "Book"}</span>
        <div class="cover-title">${book.title}</div>
        <span class="cover-author">${book.author || "Unknown Author"}</span>
      </div>
      <div class="book-meta">
        <div class="book-title" title="${book.title}">${book.title}</div>
        <div class="book-sub">
          <span>${book.author || "—"}</span>
          <span>p. ${book.lastPage || 1}${book.totalPages ? "/" + book.totalPages : ""}</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="card-actions">
          <button data-fav="${book.id}">${book.favorite ? "★ Saved" : "☆ Save"}</button>
          <button class="btn-danger" data-del="${book.id}">Delete</button>
        </div>
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      openReader(book);
    });

    card.querySelector("[data-fav]").addEventListener("click", async () => {
      book.favorite = !book.favorite;
      if (fb && state.user) {
        const ref = fb.fsMod.doc(fb.db, "users", state.user.uid, "books", book.id);
        await fb.fsMod.updateDoc(ref, { favorite: book.favorite });
      }
      renderBooks();
    });

    card.querySelector("[data-del]").addEventListener("click", async () => {
      if (!confirm(`Remove "${book.title}" from your shelf?`)) return;
      if (fb && state.user) {
        await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, "users", state.user.uid, "books", book.id));
        if (book.storagePath) {
          await fb.stMod.deleteObject(fb.stMod.ref(fb.storage, book.storagePath)).catch(() => {});
        }
      }
      state.books = state.books.filter((b) => b.id !== book.id);
      renderCategories();
      renderBooks();
    });

    libraryGrid.appendChild(card);
  });
}

// Modals
$("uploadBtn").addEventListener("click", () => {
  if (isFirebaseConfigured && !state.user) {
    $("authModal").classList.remove("hidden");
    return;
  }
  $("uploadModal").classList.remove("hidden");
});
$("cancelUpload").addEventListener("click", () => $("uploadModal").classList.add("hidden"));

$("authBtn").addEventListener("click", async () => {
  if (fb && state.user) {
    await fb.authMod.signOut(fb.auth);
  } else {
    $("authModal").classList.remove("hidden");
  }
});
$("cancelAuth").addEventListener("click", () => $("authModal").classList.add("hidden"));

// Auth form
$("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!fb) {
    $("authStatus").textContent = "Add your Firebase config in js/firebase-config.js first.";
    return;
  }
  const email = $("authEmail").value.trim();
  const pass = $("authPassword").value;
  $("authStatus").textContent = "";
  try {
    await fb.authMod.signInWithEmailAndPassword(fb.auth, email, pass);
  } catch {
    try {
      await fb.authMod.createUserWithEmailAndPassword(fb.auth, email, pass);
    } catch (err) {
      $("authStatus").textContent = err.message;
      return;
    }
  }
  $("authModal").classList.add("hidden");
});

$("googleSignInBtn").addEventListener("click", async () => {
  if (!fb) {
    $("authStatus").textContent = "Add your Firebase config in js/firebase-config.js first.";
    return;
  }
  const provider = new fb.authMod.GoogleAuthProvider();
  await fb.authMod.signInWithPopup(fb.auth, provider);
  $("authModal").classList.add("hidden");
});

// Upload form
$("uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = $("bookFile").files[0];
  if (!file) return;

  const title = $("bookTitle").value.trim();
  const author = $("bookAuthor").value.trim();
  const category = $("bookCategory").value.trim() || "General";

  if (!fb || !state.user) {
    // Local session preview
    const blobUrl = URL.createObjectURL(file);
    state.books.unshift({
      id: "local-" + Date.now(),
      title,
      author,
      category,
      favorite: false,
      lastPage: 1,
      totalPages: 0,
      updatedAt: Date.now(),
      pdfUrl: blobUrl
    });
    renderCategories();
    renderBooks();
    $("uploadForm").reset();
    $("uploadModal").classList.add("hidden");
    return;
  }

  $("uploadStatus").textContent = "Uploading PDF to cloud...";
  const storagePath = `users/${state.user.uid}/books/${Date.now()}-${file.name}`;
  const fileRef = fb.stMod.ref(fb.storage, storagePath);
  await fb.stMod.uploadBytes(fileRef, file);
  const pdfUrl = await fb.stMod.getDownloadURL(fileRef);

  await fb.fsMod.addDoc(fb.fsMod.collection(fb.db, "users", state.user.uid, "books"), {
    title,
    author,
    category,
    favorite: false,
    lastPage: 1,
    totalPages: 0,
    pdfUrl,
    storagePath,
    updatedAt: Date.now()
  });

  $("uploadStatus").textContent = "";
  $("uploadForm").reset();
  $("uploadModal").classList.add("hidden");
  await loadCloudBooks();
});

// PDF Reader
async function openReader(book) {
  if (!book.pdfUrl) {
    alert("This is a sample shelf item. Upload a real PDF to open it in the reader!");
    return;
  }
  state.readerBook = book;
  state.pageNum = book.lastPage || 1;
  $("readerTitle").textContent = book.title;
  $("readerOverlay").classList.remove("hidden");

  const doc = await pdfjsLib.getDocument(book.pdfUrl).promise;
  state.pdfDoc = doc;
  book.totalPages = doc.numPages;
  $("pageCount").textContent = `/ ${doc.numPages}`;
  $("pageJump").max = doc.numPages;
  await renderPage();
}

async function renderPage() {
  if (!state.pdfDoc) return;
  const page = await state.pdfDoc.getPage(state.pageNum);
  const viewport = page.getViewport({ scale: state.scale });
  const canvas = $("pdfCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: ctx, viewport }).promise;
  $("pageJump").value = state.pageNum;

  if (state.readerBook) {
    state.readerBook.lastPage = state.pageNum;
    state.readerBook.updatedAt = Date.now();
    if (fb && state.user) {
      const ref = fb.fsMod.doc(fb.db, "users", state.user.uid, "books", state.readerBook.id);
      await fb.fsMod.updateDoc(ref, {
        lastPage: state.pageNum,
        totalPages: state.pdfDoc.numPages,
        updatedAt: Date.now()
      });
    }
  }
}

$("closeReader").addEventListener("click", () => {
  $("readerOverlay").classList.add("hidden");
  state.pdfDoc = null;
  renderBooks();
});
$("prevPage").addEventListener("click", () => {
  if (state.pageNum > 1) {
    state.pageNum--;
    renderPage();
  }
});
$("nextPage").addEventListener("click", () => {
  if (state.pdfDoc && state.pageNum < state.pdfDoc.numPages) {
    state.pageNum++;
    renderPage();
  }
});
$("pageJump").addEventListener("change", (e) => {
  const n = parseInt(e.target.value, 10);
  if (state.pdfDoc && n >= 1 && n <= state.pdfDoc.numPages) {
    state.pageNum = n;
    renderPage();
  }
});
$("zoomIn").addEventListener("click", () => {
  state.scale = Math.min(2.5, state.scale + 0.2);
  renderPage();
});
$("zoomOut").addEventListener("click", () => {
  state.scale = Math.max(0.7, state.scale - 0.2);
  renderPage();
});

init();
