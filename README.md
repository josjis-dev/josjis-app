JosJis App

The official Web3 application platform of the JosJis ecosystem.

JosJis App provides a unified interface for accessing wallet-connected features, viewing supported digital assets, and exploring applications within the JosJis ecosystem.

Official Application: https://app.josjis.dev
Official Website: https://josjis.dev
Documentation: https://docs.josjis.dev

---

Overview

JosJis App is the application layer of the JosJis ecosystem.

It provides a dedicated environment for user-facing Web3 features while keeping shared infrastructure centralized in the main JosJis repository.

The application follows a modular architecture to keep its pages, styles, and application-specific components organized.

Features

Dashboard

Provides an overview of the connected wallet, including:

- Wallet connection status.
- Wallet address.
- JJS token balance.
- Network information.
- Official JJS contract address.

My Assets

Provides an overview of supported assets held by the connected wallet:

- JJS — JosJis Token.
- POL — Polygon native currency.
- USDT0 — Supported stablecoin on Polygon.

Users can refresh balances and view relevant contract and blockchain explorer information.

Wallet Integration

- Wallet connection through the centralized JosJis Web3 infrastructure.
- Wallet session synchronization.
- Polygon network support.
- Read-only balance information on supported pages.

Connecting a wallet does not automatically authorize blockchain transactions.

Ecosystem Services

JosJis App provides access to dedicated ecosystem applications:

- JosJis Staking.
- JosJis Liquidity Center.
- Official JosJis Website.

Feature availability depends on the respective application.

---

Application Architecture

JosJis App uses a centralized and modular architecture.

Centralized Infrastructure

The following resources are maintained by the main JosJis repository:

Resource| Responsibility
Central Configuration| Shared application and network settings
Web3 Core| Wallet, token, RPC, transaction, and contract modules
Header| Shared ecosystem navigation
Footer| Shared ecosystem footer
Shared Layout CSS| Shared header and footer styling
Config Loader| Loads and validates central configuration

Main infrastructure:

- Configuration: https://josjis.dev/config/
- Web3 Core: https://josjis.dev/assets/js/core/
- Shared Header: https://josjis.dev/assets/js/header.js
- Shared Footer: https://josjis.dev/assets/js/footer.js

Local Application Resources

The "josjis-app" repository maintains application-specific resources.

Resource| Responsibility
HTML Pages| Application page structure
Application CSS| Page-specific styling
Page JavaScript| Page-specific functionality
Components| Reusable local UI components
Test Files| Application testing utilities

Local components must not duplicate centralized wallet management, contract registry, or shared layout functionality.

---

Project Structure

josjis-app/
│
├── .github/
│   └── workflows/
│
├── assets/
│   ├── css/
│   │   ├── app.css
│   │   ├── dashboard.css
│   │   ├── my-assets.css
│   │   └── shared-layout.css
│   │
│   └── js/
│       ├── components.js
│       └── pages/
│           ├── dashboard.js
│           └── my-assets.js
│
├── test/
│   └── app-test.html
│
├── index.html
├── dashboard.html
├── my-assets.html
├── 404.html
├── CNAME
└── README.md

The project structure may evolve as additional application features are introduced.

---

Technology Stack

- HTML5
- CSS3
- JavaScript ES Modules
- Ethers.js
- Reown AppKit
- JosJis Web3 Core
- Centralized application configuration
- GitHub Pages

Shared Web3 dependencies are maintained by the main JosJis repository.

---

Supported Network

Property| Value
Network| Polygon Mainnet
Chain ID| 137
Native Currency| POL
Main Token| JosJis (JJS)
Stablecoin| USDT0

All supported network and contract settings should be obtained from the centralized JosJis configuration.

---

Development Principles

JosJis App follows these principles:

1. Centralized Infrastructure — Reuse the main JosJis Web3 Core and configuration.
2. Modular Code — Keep page logic, styles, and reusable components separated.
3. No Duplicated Core — Do not recreate wallet managers, contract registries, or transaction infrastructure locally.
4. Configuration-Driven — Avoid hardcoding shared network settings and contract addresses.
5. Separation of Responsibilities — Keep application-specific UI and functionality in this repository.
6. Security First — Validate wallet state and network information before displaying blockchain data.

---

Security

- Always verify the official application URL before connecting a wallet.
- Never share private keys or recovery phrases.
- Review transaction details before signing.
- Verify the selected network before interacting with blockchain applications.
- Use official contract information and blockchain explorers.
- Report security issues through official project communication channels.

---

JosJis Ecosystem

Platform| Purpose
"JosJis Website" (https://josjis.dev/)| Official website and ecosystem gateway
"JosJis App" (https://app.josjis.dev/)| Dashboard and wallet asset interface
"JosJis Docs" (https://docs.josjis.dev/)| Official documentation
"JosJis Staking" (https://staking.josjis.dev/)| Dedicated staking application
"JosJis Liquidity" (https://liquidity.josjis.dev/)| Liquidity platform

---

Official Community

- X: https://x.com/JosJisToken
- Telegram: https://t.me/josjis_token
- TikTok: https://www.tiktok.com/@josjistoken

---

Disclaimer

JosJis App is provided for informational purposes and blockchain interactions.

Digital asset transactions involve risks. Users are responsible for reviewing transaction details and understanding the risks before interacting with blockchain applications.

---

JosJis

One token. One community. Many possibilities.
