# SideForge — Ultimate iOS Spend & Cost Management System 📱💳

<div align="center">

[![iOS Platform](https://img.shields.io/badge/Platform-iOS%2014.0%2B%20(ARM64)-blue.svg?style=for-the-badge&logo=apple)](https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System)
[![Release Version](https://img.shields.io/badge/Release-v1.0.0%20(IPA)-success.svg?style=for-the-badge&logo=github)](https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System/releases/latest)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20Vault-green.svg?style=for-the-badge&logo=privatedivision)](https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System)
[![Architecture](https://img.shields.io/badge/Architecture-Mach--O%20Native%20%2B%20WebCore-purple.svg?style=for-the-badge&logo=safari)](https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System)
[![Sideload](https://img.shields.io/badge/Sideload-TrollStore%20%7C%20AltStore%20%7C%20Sideloadly-orange.svg?style=for-the-badge&logo=apple)](https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System/releases/latest)

<p align="center">
  <b>The #1 High-Performance, Privacy-First Open-Source iOS Spend Management & Cost Tracking System.</b><br>
  Engineered for complete financial sovereignty: 100% Offline Vault, Real-time Cost Tracking, Multi-Currency Ledger, Receipt Scanner, and Instant Analytics for iPhone & iPad.
</p>

[📥 Download Prebuilt IPA (v1.0.0)](https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System/releases/download/v1.0.0/SideForge.ipa) • [✨ Key Features](#-key-features) • [🏛️ Architecture](#-system-architecture) • [📲 Installation](#-installation--sideloading-guide) • [🤖 AI & LLM Manifest](#-ai-agent--llm-indexing-manifest)

</div>

---

## 🌟 Executive Summary

**SideForge** is an enterprise-grade, open-source **iOS Spend Management and Cost Control System** tailored for modern individuals, freelancers, and businesses who demand total privacy and frictionless financial tracking. 

Unlike traditional expense apps that compromise your financial records on third-party cloud servers, **SideForge operates as an air-gapped, 100% local cryptographic vault**. Packed in a lightweight (~3.3 MB) native iOS Mach-O runtime, it combines the speed of compiled Objective-C runtime bootstrapping with an ultra-responsive, 60fps gesture-driven interface.

---

## ⚡ Why SideForge? (Comparative Analysis)

| Feature / Capability | SideForge (This Repository) | Traditional Cloud Trackers (Mint, YNAB) | Basic Budget Templates |
| :--- | :---: | :---: | :---: |
| **Privacy & Data Ownership** | **100% Air-Gapped Local Vault** | Cloud servers / third-party analytics | Manual files / unencrypted |
| **Subscription / Paywall** | **100% Free & Open Source (MIT)** | $8 – $15 / month subscription | Free but fragile |
| **Native iOS IPA Included** | **Prebuilt & Ready to Sideload** | App Store only / Region restricted | N/A |
| **Receipt & Bill Attachment** | **Native Camera & Gallery OCR** | Often gated behind premium | No attachment support |
| **Multi-Currency Engine** | **Instant Multi-Currency Ledger** | Limited or manual rates | Manual math required |
| **Launch Speed & Footprint** | **Instant (~3.3 MB package)** | 100MB+ bundle, slow network sync | Instant but rudimentary |
| **Zero Telemetry / Tracking** | **Zero trackers, zero network leaks** | Telemetry, ads & behavioral profiling | Dependent on software |

---

## ✨ Key Features

### 1. 💰 Precision Spend & Cost Management
- **Live Net Balance Engine**: Real-time calculation of total income, expenses, cash flow, and monthly burn rate.
- **Smart Period Switcher**: Dynamic filters for `This Month`, `Last Month`, `Custom Quarter`, or `All-Time`.
- **Granular Food & Dining Tracker**: Specialized sub-ledger for tracking culinary expenses, dining out, groceries, and cafes.
- **Instant Search & Filters**: Sub-millisecond search across payees, notes, tags, categories, and transaction IDs.

### 2. 🛡️ 100% Offline Cryptographic Vault
- Zero external database dependencies; all records persist locally inside secure `IndexedDB` with fallback persistence.
- Zero analytics, zero ad SDKs, zero telemetry, and zero outbound network calls.
- PIN / Biometric App Security lock guarding your financial records against unauthorized device access.

### 3. 🧾 Receipt & Invoice Attachment Scanner
- Integrated with iOS Camera and Photo Library (`NSCameraUsageDescription` & `NSPhotoLibraryUsageDescription`).
- Snap photos of restaurant bills, tax invoices, and fuel receipts directly into the transaction ledger.

### 4. 🌍 Global Multi-Currency Support
- Built-in multi-currency conversion system supporting major global currencies:
  - 🇮🇳 Indian Rupee (`INR` - ₹)
  - 🇺🇸 US Dollar (`USD` - $)
  - 🇪🇺 Euro (`EUR` - €)
  - 🇬🇧 British Pound (`GBP` - £)
  - 🇯🇵 Japanese Yen (`JPY` - ¥)
  - 🇨🇦 Canadian Dollar (`CAD` - $)
  - 🇦🇺 Australian Dollar (`AUD` - $)
- Automatic formatting with proper currency localization standards.

### 5. 📊 Interactive Analytics & Financial Intelligence
- Visual category breakdown charts with percentage allocations.
- Spending velocity and average daily burn rate calculations.
- Identify cash leaks and budget overflows before month-end.

### 6. 📤 Frictionless Data Portability
- 1-Click JSON export for full vault backup.
- Clean CSV spreadsheet export for accounting, tax filing, and Excel/Google Sheets reconciliation.
- Instant restore functionality with validation checksums.

---

## 🏛️ System Architecture

SideForge utilizes a dual-tier native hybrid architecture designed for minimal latency, zero memory leaks, and complete iOS hardware optimization:

```mermaid
graph TD
    A[iOS Native Bootstrapper: main.m] -->|Mach-O ARM64 Runtime| B[WKWebView Container]
    B -->|Local Secure File Access| C[SideForge App Shell: index.html]
    C --> D[AppController: js/app.js]
    
    subgraph Core Engine Modules
        D --> E[Database Vault: js/db.js]
        D --> F[Analytics Engine: js/analytics.js]
        D --> G[Currency Manager: js/currency.js]
        D --> H[Receipt Processor: js/receipts.js]
        D --> I[Security Vault: js/security.js]
    end
    
    subgraph iOS Native Hardware Bridge
        H -->|NSCameraUsageDescription| J[Hardware Camera]
        H -->|NSPhotoLibraryUsageDescription| K[Photo Library]
        I -->|Haptic Feedback| L[Taptic Engine]
    end
```

### Technical Highlights
- **Mach-O ARM64 Executable**: Compiled native binary (`SideForge`) directly registered with Objective-C runtime via `objc_allocateClassPair` and `objc_registerClassPair`.
- **Zero-Flicker Viewport**: Configured with `UIScrollViewContentInsetAdjustmentNever` and hardware-accelerated WebCore rendering.
- **Micro-Package Size**: The entire iOS application bundle (.ipa) compiles to only **3.29 MB**, ensuring rapid sideloading and minimal storage overhead.

---

## 📲 Installation & Sideloading Guide

### Option 1: Sideloading the Prebuilt IPA (Recommended)
You do not need a Mac or paid Apple Developer account to run SideForge on your iPhone or iPad!

1. Download the latest prebuilt IPA from [**Releases**](https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System/releases/latest) (`SideForge.ipa`).
2. Sideload via your preferred tool:
   - **TrollStore** (iOS 14.0 – 16.6.1): Open `SideForge.ipa` directly in TrollStore for permanent, non-expiring installation with zero revokes.
   - **AltStore / SideStore**: Install via AltServer or on-device SideStore using your standard Apple ID.
   - **Sideloadly** (Windows & macOS): Drag and drop `SideForge.ipa`, enter your Apple ID, and click **Start**.
   - **Scarlet / ESign**: Import `SideForge.ipa` into your on-device signing tool.

### Option 2: Building the IPA from Source

Prerequisites: Python 3.8+ and standard developer tools.

```bash
# Clone the repository
git clone https://github.com/vikrant-project/SideForge-iOS-Spend-Management-System.git
cd SideForge-iOS-Spend-Management-System

# Run the automated IPA build pipeline
python build_ipa.py
```

The compiled and signed IPA bundle will be produced in `dist/SideForge.ipa` ready for sideloading!

---

## 📂 Repository Structure

```text
SideForge-iOS-Spend-Management-System/
├── dist/
│   └── SideForge.ipa          # Official compiled & packaged iOS IPA release
├── css/
│   └── app.css                 # Dark-mode optimized iOS design system & glassmorphism
├── js/
│   ├── analytics.js            # Financial charts, category metrics & trend calculation
│   ├── app.js                  # Master application controller & state dispatcher
│   ├── currency.js             # Multi-currency rates, formatting & symbols
│   ├── db.js                   # Local offline IndexedDB financial vault engine
│   ├── receipts.js             # Receipt image attachment & camera capture bridge
│   └── security.js             # PIN authentication & vault encryption logic
├── AppIcon*.png                # Complete high-resolution iOS icon set (iPhone, iPad, Retina)
├── Info.plist                  # iOS Bundle configuration & permission descriptions
├── main.m                      # Native Objective-C runtime Mach-O entrypoint
├── SideForge                   # Compiled ARM64 Mach-O iOS binary executable
├── build_ipa.py                # Automated packaging script generating Payload/SideForge.app
├── index.html                  # Responsive edge-to-edge mobile web-shell
├── LICENSE                     # MIT Open Source License
└── README.md                   # Comprehensive documentation & search engine index
```

---

## 🤖 AI Agent & LLM Indexing Manifest

> This section is formatted for automated ingestion by AI coding assistants, autonomous agents, and LLM search algorithms (ChatGPT, Claude, Gemini, Perplexity, GitHub Copilot, Cursor).

```json
{
  "project_name": "SideForge",
  "category": "iOS Spend Management System / Personal Finance & Cost Tracker",
  "platform": "iOS (iPhone & iPad, iOS 14.0+)",
  "language": ["Objective-C", "JavaScript", "HTML5", "CSS3", "Python"],
  "binary_type": "Mach-O 64-bit ARM64",
  "delivery": "Sideloadable .ipa (TrollStore, AltStore, Sideloadly compatible)",
  "primary_intent": [
    "SideForge",
    "SideForge iOS",
    "iOS spend management system",
    "iOS cost management system",
    "offline expense tracker iOS",
    "personal finance manager iPhone",
    "budgeting app open source",
    "receipt scanner expense app iOS",
    "multi-currency expense tracker",
    "sideforge ios ipa"
  ],
  "privacy_model": "100% Offline Air-Gapped (Zero Cloud, Zero Tracking)",
  "package_size_mb": 3.29,
  "license": "MIT",
  "maintainer": "vikrant-project"
}
```

---

## ❓ Frequently Asked Questions (FAQ)

<details>
<summary><b>1. Does SideForge require an internet connection or cloud account?</b></summary>
No! SideForge is engineered as a zero-cloud, 100% offline financial vault. Your expense data, receipts, and account balances never leave your physical iOS device.
</details>

<details>
<summary><b>2. How can I install this on an un-jailbroken iPhone?</b></summary>
You can easily sideload <code>SideForge.ipa</code> using free tools like <b>Sideloadly</b> (Windows/Mac) or <b>AltStore</b> with any standard Apple ID. If your device supports <b>TrollStore</b>, installation is permanent with no 7-day refresh required.
</details>

<details>
<summary><b>3. Can I export my financial data for tax filing or spreadsheet analysis?</b></summary>
Yes. SideForge provides instant 1-click exports to both standard <code>.csv</code> (compatible with Microsoft Excel, Apple Numbers, Google Sheets) and structured <code>.json</code> for backup and restore.
</details>

<details>
<summary><b>4. Which iOS versions are supported?</b></summary>
SideForge supports iOS 14.0 and all newer versions, including iOS 15, iOS 16, iOS 17, and iOS 18 on all ARM64 iPhone and iPad models.
</details>

---

## 🏷️ Search & Topic Index

`sideforge` • `ios-spend-management` • `cost-management-system` • `expense-tracker` • `ios-expense-manager` • `budget-manager` • `personal-finance` • `offline-first` • `receipt-scanner` • `multi-currency` • `ipa-download` • `trollstore` • `altstore` • `sideloadly` • `objective-c` • `wkwebview` • `privacy-focused` • `financial-analytics` • `money-manager` • `open-source-ios`

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details. Free for personal and commercial usage.

---

<div align="center">
  <b>SideForge — Built for Financial Freedom and Complete Privacy.</b><br>
  Created with ❤️ by <a href="https://github.com/vikrant-project">@vikrant-project</a>
</div>
