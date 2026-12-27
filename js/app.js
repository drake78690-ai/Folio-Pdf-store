const MIN_SCALE = 0.5;
const MAX_SCALE = 3.0;
const ZOOM_STEP = 0.2;

function updateZoomLabel() {
  const el = $("zoomReset");
  if (el) el.textContent = `${Math.round(state.scale * 100)}%`;
}

async function renderPage() {
  if (!state.pdfDoc) return;
  const page = await state.pdfDoc.getPage(state.pageNum);
  const dpr = window.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale: state.scale });
  const canvas = $("pdfCanvas");
  const ctx = canvas.getContext("2d");

  // Crisp HiDPI rendering
  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  await page.render({ canvasContext: ctx, viewport }).promise;
  $("pageJump").value = state.pageNum;
  updateZoomLabel();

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

$("zoomIn").addEventListener("click", () => {
  state.scale = Math.min(MAX_SCALE, +(state.scale + ZOOM_STEP).toFixed(2));
  renderPage();
});

$("zoomOut").addEventListener("click", () => {
  state.scale = Math.max(MIN_SCALE, +(state.scale - ZOOM_STEP).toFixed(2));
  renderPage();
});

$("zoomReset").addEventListener("click", () => {
  state.scale = 1.0;
  renderPage();
});

// Keyboard shortcuts while reader is open: +, -, 0
document.addEventListener("keydown", (e) => {
  if ($("readerOverlay").classList.contains("hidden") || !state.pdfDoc) return;
  if (e.key === "+" || e.key === "=") {
    e.preventDefault();
    state.scale = Math.min(MAX_SCALE, +(state.scale + ZOOM_STEP).toFixed(2));
    renderPage();
  } else if (e.key === "-") {
    e.preventDefault();
    state.scale = Math.max(MIN_SCALE, +(state.scale - ZOOM_STEP).toFixed(2));
    renderPage();
  } else if (e.key === "0") {
    e.preventDefault();
    state.scale = 1.0;
    renderPage();
  }
});

// Ctrl/Cmd + scroll wheel zoom
document.querySelector(".reader-stage").addEventListener(
  "wheel",
  (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    if (!state.pdfDoc) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
    state.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, +(state.scale + delta).toFixed(2)));
    renderPage();
  },
  { passive: false }
);
