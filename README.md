# Folio — Cozy Minimalist Cloud PDF Library

Store your PDF books in a shared **Google Drive** folder and read them from any device—even without Gmail signed in—with zero phone storage used and no billing required.

## Features
- **Cozy minimalist UI**: Sepia-dark default theme with a cream paper light mode, frosted glass headers, serif typography (`Newsreader`), and generated cloth-bound book covers.
- **Zero phone storage & no billing**: Streams PDFs directly from your public/shared Google Drive folder using the free Google Drive API.
- **Smooth PDF Reader**: Built on `PDF.js` with HiDPI rendering, Chrome-style **pinch-to-zoom**, **double-tap zoom**, free horizontal & vertical panning/scrolling, zoom percentage reset (`125%`), and keyboard/scroll shortcuts (`+`, `−`, `0`, `Ctrl/Cmd + scroll`).
- **Reading progress**: Saves your favorites and last-read page locally in the browser.
- **Ready for Android & Web**: Works as a PWA on mobile browsers and includes a GitHub Actions workflow to compile a debug APK with Capacitor.

## Project Structure
```text
Folio-Pdf-store/
├── .github/workflows/build-debug-apk.yml   # Builds debug APK via Capacitor + Java 21
├── assets/icon.svg                         # App icon
├── .gitignore
├── index.html                              # Single-file app (HTML + CSS + JS)
├── manifest.json                           # PWA manifest (Add to Home Screen)
└── README.md
```

## 1. Set Up Your Google Drive Folder
1. Create a folder in Google Drive (e.g., `Folio Books`) and upload your PDFs into it.
2. Right-click the folder → **Share** → set General access to **Anyone with the link (Viewer)**.
3. Copy the **Folder ID** from the URL (`drive.google.com/drive/folders/YOUR_FOLDER_ID`).

## 2. Create a Free Google Drive API Key
1. Go to [console.cloud.google.com](https://console.cloud.google.com/) and create or select a project.
2. Open **APIs & Services → Library**, search for **Google Drive API**, and click **Enable**.
3. Go to **APIs & Services → Credentials → Create Credentials → API key**.
4. *(Optional)* Restrict the key to the **Google Drive API** and your GitHub Pages domain.

## 3. Connect Folio
Open Folio, tap **Drive Folder**, paste your **Folder URL/ID** and **API Key**, and click **Save & Sync**.  
*(Or hardcode them in `DEFAULT_API_KEY` and `DEFAULT_FOLDER_ID` inside `index.html` so any device loads your shelf automatically.)*

## 4. Build Debug APK (GitHub Actions)
Push to the `main` branch (or run the workflow manually from the **Actions** tab). Once complete, download `folio-debug-apk` from the workflow run's **Artifacts** section.
