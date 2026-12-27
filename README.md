# Folio — Cozy Minimalist Cloud PDF Library

Store your PDF books in the cloud and read them from any browser without using your phone's storage.

## Features
- **Cozy minimalist UI**: Sepia-dark default theme with a cream paper light mode, frosted glass headers, serif typography (`Newsreader`), and generated cloth-bound book covers.
- **Zero phone storage**: Books are uploaded to **Firebase Storage** and metadata/progress is synced via **Cloud Firestore**.
- **Built-in PDF reader**: Powered by `PDF.js` with page navigation, jump-to-page, zoom controls, and automatic last-page sync.
- **GitHub Pages ready**: Includes `.github/workflows/deploy.yml` for one-click automatic deployment.

## Project Structure
```text
folio-cloud-library/
├── .github/workflows/deploy.yml   # Auto-deploy to GitHub Pages
├── assets/icon.svg                # App icon
├── css/styles.css                 # Cozy sepia-dark & cream paper styles
├── js/
│   ├── app.js                     # Library logic, PDF.js reader & Firebase sync
│   └── firebase-config.js         # Paste your Firebase Web App config here
├── .gitignore
├── firestore.rules                # Per-user Firestore security rules
├── storage.rules                  # Per-user Storage security rules
├── index.html
├── manifest.json                  # PWA manifest (Add to Home Screen)
└── README.md
```

## 1. Upload to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Folio cloud PDF library"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/folio-cloud-library.git
git push -u origin main
```

## 2. Enable GitHub Pages
1. Open your repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) will publish your app automatically.

## 3. Connect Firebase (for Cloud Storage)
1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication** (Email/Password and/or Google), **Cloud Firestore**, and **Storage**.
3. Apply the included `firestore.rules` and `storage.rules` in their respective Rules tabs.
4. Copy your Web App config into `js/firebase-config.js` and push to GitHub.
# Folio-Pdf-store
