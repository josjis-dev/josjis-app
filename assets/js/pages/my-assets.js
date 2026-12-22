
/**
 * ============================================================
 * PROJECT: JOSJIS APP
 * MODULE: MY ASSETS
 * FILE: assets/js/pages/my-assets.js
 * ============================================================
 *
 * PURPOSE:
 * Displays JJS, POL, and USDT0 balances for the connected wallet.
 *
 * ARCHITECTURE:
 * - Uses the centralized JosJis configuration.
 * - Uses the shared JosJis Core modules.
 * - Uses the existing Reown AppKit wallet session.
 * - Uses Core Token Manager for blockchain balance reads.
 * - Does not create a separate wallet or RPC provider.
 */

// ============================================================
// 1. IMPORT CENTRAL MODULES
// ============================================================

import {
    configReady,
    getConfig
} from "https://josjis.dev/config/config-loader.js";

import {
    Wallet,
    Token,
    Registry
} from "https://josjis.dev/assets/js/core/index.js";


// ============================================================
// 2. PAGE ELEMENTS
// ============================================================

const elements = {
    walletTitle: document.getElementById("wallet-title"),
    walletDescription: document.getElementById("wallet-description"),
    walletAddress: document.getElementById("wallet-address"),
    walletStatus: document.getElementById("wallet-status"),

    connectButton: document.getElementById("connect-btn"),
    disconnectButton: document.getElementById("disconnect-btn"),

    networkName: document.getElementById("network-name"),
    networkChainId: document.getElementById("network-chain-id"),
    networkCurrency: document.getElementById("network-currency"),

    jjsBalance: document.getElementById("jjs-balance"),
    jjsContract: document.getElementById("jjs-contract"),
    jjsExplorerLink: document.getElementById("jjs-explorer-link"),

    polBalance: document.getElementById("pol-balance"),
    polExplorerLink: document.getElementById("pol-explorer-link"),

    usdt0Balance: document.getElementById("usdt0-balance"),
    usdt0Contract: document.getElementById("usdt0-contract"),
    usdt0ExplorerLink: document.getElementById("usdt0-explorer-link"),

    refreshButton: document.getElementById("refresh-assets-btn"),
    assetsStatus: document.getElementById("assets-status"),

    copyButtons: document.querySelectorAll("[data-copy-target]")
};


// ============================================================
// 3. APPLICATION STATE
// ============================================================

const state = {
    initialized: false,
    appConfig: null,

    activeAddress: null,
    expectedChainId: null,

    refreshing: false,
    refreshQueued: false,
    requestId: 0,

    unsubscribeSession: null
};


// ============================================================
// 4. BASIC HELPERS
// ============================================================

function isValidAddress(address) {
    return (
        typeof address === "string" &&
        /^0x[a-fA-F0-9]{40}$/.test(address) &&
        !/^0x0{40}$/i.test(address)
    );
}


function normalizeChainId(value) {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    if (typeof value === "string") {
        const normalized = value.trim();

        if (normalized.startsWith("eip155:")) {
            return Number(normalized.split(":")[1]);
        }

        if (/^0x[0-9a-f]+$/i.test(normalized)) {
            return Number.parseInt(normalized, 16);
        }
    }

    const chainId = Number(value);

    return Number.isSafeInteger(chainId) && chainId > 0
        ? chainId
        : null;
}


function shortenAddress(address) {
    if (!isValidAddress(address)) {
        return "Not connected";
    }

    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}


function formatBalance(value) {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "--";
    }

    const normalized = String(value);

    if (!/^\d+(\.\d+)?$/.test(normalized)) {
        return "--";
    }

    const [integerPart, decimalPart = ""] =
        normalized.split(".");

    const formattedInteger = integerPart.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        ","
    );

    const formattedDecimal = decimalPart
        .slice(0, 6)
        .replace(/0+$/, "");

    return formattedDecimal
        ? `${formattedInteger}.${formattedDecimal}`
        : formattedInteger;
}


function setWalletStatus(message, type = "") {
    elements.walletStatus.textContent = message;
    elements.walletStatus.dataset.status = type;
}


function setAssetsStatus(message, type = "") {
    elements.assetsStatus.textContent = message;
    elements.assetsStatus.dataset.status = type;
}


function setBalance(element, value) {
    element.textContent = value;
}


function clearBalances() {
    setBalance(elements.jjsBalance, "--");
    setBalance(elements.polBalance, "--");
    setBalance(elements.usdt0Balance, "--");
}


// ============================================================
// 5. CONFIGURATION
// ============================================================

function validateConfiguration() {
    const config = state.appConfig;

    if (!config || typeof config !== "object") {
        throw new Error(
            "Central application configuration is unavailable."
        );
    }

    const network = config.network;
    const nativeCurrency = network?.nativeCurrency;
    const explorer = network?.explorer;

    state.expectedChainId = normalizeChainId(
        network?.chainId
    );

    if (state.expectedChainId === null) {
        throw new Error(
            "Invalid network chain ID in central configuration."
        );
    }

    if (
        typeof network?.name !== "string" ||
        !network.name.trim()
    ) {
        throw new Error(
            "Network name is missing from central configuration."
        );
    }

    if (
        typeof nativeCurrency?.symbol !== "string" ||
        !nativeCurrency.symbol.trim()
    ) {
        throw new Error(
            "Native currency configuration is invalid."
        );
    }

    if (
        typeof explorer?.addressUrl !== "string" ||
        typeof explorer?.tokenUrl !== "string"
    ) {
        throw new Error(
            "Blockchain explorer configuration is unavailable."
        );
    }

    const jjsAddress = Registry.CONTRACTS?.JJS?.address;
    const usdt0Address = Registry.CONTRACTS?.USDT0?.address;

    if (!isValidAddress(jjsAddress)) {
        throw new Error(
            "JJS contract address is unavailable in Core Registry."
        );
    }

    if (!isValidAddress(usdt0Address)) {
        throw new Error(
            "USDT0 contract address is unavailable in Core Registry."
        );
    }

    elements.networkName.textContent = network.name;
    elements.networkChainId.textContent =
        String(state.expectedChainId);

    elements.networkCurrency.textContent =
        nativeCurrency.symbol;

    elements.jjsContract.textContent = jjsAddress;
    elements.usdt0Contract.textContent = usdt0Address;

    elements.jjsExplorerLink.href =
        `${explorer.tokenUrl}${jjsAddress}`;

    elements.usdt0ExplorerLink.href =
        `${explorer.tokenUrl}${usdt0Address}`;

    elements.polExplorerLink.href =
        explorer.addressUrl;

    elements.copyButtons.forEach(button => {
        const targetId = button.dataset.copyTarget;
        const target = document.getElementById(targetId);

        button.disabled = !target?.textContent ||
            target.textContent === "Loading...";
    });
}


// ============================================================
// 6. CORE VALIDATION
// ============================================================

function validateCoreModules() {
    const walletMethods = [
        "getSessionSnapshot",
        "subscribeSession",
        "openConnectModal",
        "disconnectWallet"
    ];

    for (const method of walletMethods) {
        if (typeof Wallet[method] !== "function") {
            throw new Error(
                `Core Wallet Manager is missing ${method}.`
            );
        }
    }

    if (typeof Token.getAllBalances !== "function") {
        throw new Error(
            "Core Token Manager is missing getAllBalances."
        );
    }

    if (
        !Registry.CONTRACTS ||
        !Registry.NATIVE_TOKEN
    ) {
        throw new Error(
            "Core Contract Registry is unavailable."
        );
    }
}


// ============================================================
// 7. WALLET DISPLAY
// ============================================================

function showDisconnected() {
    state.requestId++;
    state.activeAddress = null;
    state.refreshQueued = false;

    elements.walletTitle.textContent =
        "Connect Your Wallet";

    elements.walletDescription.textContent =
        "Connect your wallet to view your assets.";

    elements.walletAddress.textContent =
        "Not connected";

    elements.connectButton.hidden = false;
    elements.disconnectButton.hidden = true;

    elements.connectButton.disabled = false;
    elements.refreshButton.disabled = true;

    setWalletStatus("Disconnected");
    setAssetsStatus(
        "Connect your wallet to load token balances."
    );

    clearBalances();

    elements.polExplorerLink.href =
        state.appConfig.network.explorer.addressUrl;
}


function showConnected(address) {
    state.activeAddress = address;

    elements.walletTitle.textContent =
        "Wallet Connected";

    elements.walletDescription.textContent =
        "Your wallet is connected to JosJis.";

    elements.walletAddress.textContent =
        shortenAddress(address);

    elements.connectButton.hidden = true;
    elements.disconnectButton.hidden = false;

    elements.refreshButton.disabled = false;

    elements.polExplorerLink.href =
        `${state.appConfig.network.explorer.addressUrl}${address}`;
}


function showWrongNetwork(address) {
    state.requestId++;
    state.activeAddress = null;
    state.refreshQueued = false;

    elements.walletTitle.textContent =
        "Wrong Network";

    elements.walletDescription.textContent =
        "Switch your wallet to the supported network.";

    elements.walletAddress.textContent =
        shortenAddress(address);

    elements.connectButton.hidden = false;
    elements.disconnectButton.hidden = false;

    elements.connectButton.disabled = false;
    elements.refreshButton.disabled = true;

    setWalletStatus("Unsupported network", "error");

    setAssetsStatus(
        `Please switch to ${state.appConfig.network.name}.`,
        "error"
    );

    clearBalances();
}


// ============================================================
// 8. WALLET SESSION
// ============================================================

function getCurrentSession() {
    try {
        const snapshot = Wallet.getSessionSnapshot();

        return {
            address: snapshot?.address || null,
            chainId: normalizeChainId(snapshot?.chainId),
            connected: snapshot?.connected === true
        };

    } catch (error) {
        console.error(
            "[JosJis My Assets] Wallet session error:",
            error
        );

        return {
            address: null,
            chainId: null,
            connected: false
        };
    }
}


function isCurrentRequest(address, requestId) {
    if (requestId !== state.requestId) {
        return false;
    }

    const session = getCurrentSession();

    return (
        session.connected &&
        isValidAddress(session.address) &&
        session.chainId === state.expectedChainId &&
        session.address.toLowerCase() === address.toLowerCase()
    );
}


// ============================================================
// 9. ASSET BALANCE DISPLAY
// ============================================================

function displayAssetBalance(element, asset) {
    if (
        !asset ||
        asset.error ||
        asset.formatted === undefined
    ) {
        setBalance(element, "Unavailable");
        return false;
    }

    setBalance(
        element,
        formatBalance(asset.formatted)
    );

    return true;
}


function displayBalances(balances) {
    const jjsSuccess = displayAssetBalance(
        elements.jjsBalance,
        balances?.JJS
    );

    const polSuccess = displayAssetBalance(
        elements.polBalance,
        balances?.POL
    );

    const usdt0Success = displayAssetBalance(
        elements.usdt0Balance,
        balances?.USDT0
    );

    const successfulAssets = [
        jjsSuccess,
        polSuccess,
        usdt0Success
    ].filter(Boolean).length;

    if (successfulAssets === 3) {
        setAssetsStatus(
            "All asset balances updated successfully.",
            "success"
        );
    } else if (successfulAssets > 0) {
        setAssetsStatus(
            `${successfulAssets} of 3 asset balances loaded. Some balances are unavailable.`,
            "warning"
        );
    } else {
        setAssetsStatus(
            "Unable to retrieve asset balances. Please try again.",
            "error"
        );
    }
}


// ============================================================
// 10. REFRESH ASSET BALANCES
// ============================================================

async function refreshAssets() {
    const session = getCurrentSession();

    if (
        !session.connected ||
        !isValidAddress(session.address)
    ) {
        showDisconnected();
        return;
    }

    if (session.chainId !== state.expectedChainId) {
        showWrongNetwork(session.address);
        return;
    }

    if (state.refreshing) {
        state.refreshQueued = true;
        return;
    }

    const address = session.address;
    const requestId = ++state.requestId;

    state.refreshing = true;
    state.refreshQueued = false;

    elements.refreshButton.disabled = true;

    setWalletStatus("Connected", "success");
    setAssetsStatus("Loading asset balances...");

    try {
        showConnected(address);

        const balances = await Token.getAllBalances(address);

        if (!isCurrentRequest(address, requestId)) {
            return;
        }

        displayBalances(balances);

        setWalletStatus("Connected", "success");

    } catch (error) {
        console.error(
            "[JosJis My Assets] Balance refresh error:",
            error
        );

        if (isCurrentRequest(address, requestId)) {
            setAssetsStatus(
                "Unable to load asset balances. Please try again.",
                "error"
            );
        }

    } finally {
        state.refreshing = false;
        elements.refreshButton.disabled =
            !state.activeAddress;

        if (state.refreshQueued) {
            state.refreshQueued = false;

            if (getCurrentSession().connected) {
                refreshAssets();
            }
        }
    }
}


// ============================================================
// 11. WALLET SESSION SYNCHRONIZATION
// ============================================================

function handleWalletSession(snapshot) {
    if (!snapshot?.connected || !isValidAddress(snapshot.address)) {
        showDisconnected();
        return;
    }

    const chainId = normalizeChainId(snapshot.chainId);

    if (chainId !== state.expectedChainId) {
        showWrongNetwork(snapshot.address);
        return;
    }

    const addressChanged =
        !state.activeAddress ||
        state.activeAddress.toLowerCase() !==
        snapshot.address.toLowerCase();

    showConnected(snapshot.address);

    if (addressChanged) {
        clearBalances();
        setAssetsStatus("Loading asset balances...");
    }

    if (addressChanged || !state.refreshing) {
        refreshAssets();
    }
}


// ============================================================
// 12. CONNECT WALLET
// ============================================================

async function handleConnect() {
    elements.connectButton.disabled = true;

    setWalletStatus("Opening wallet connection...");

    try {
        await Wallet.openConnectModal();

        const session = getCurrentSession();

        if (
            session.connected &&
            isValidAddress(session.address)
        ) {
            handleWalletSession(session);
        } else {
            setWalletStatus(
                "Select a wallet to continue."
            );
        }

    } catch (error) {
        console.error(
            "[JosJis My Assets] Wallet connection error:",
            error
        );

        setWalletStatus(
            "Unable to open wallet connection.",
            "error"
        );

    } finally {
        elements.connectButton.disabled = false;
    }
}


// ============================================================
// 13. DISCONNECT WALLET
// ============================================================

async function handleDisconnect() {
    elements.disconnectButton.disabled = true;

    setWalletStatus("Disconnecting wallet...");

    try {
        await Wallet.disconnectWallet();
        showDisconnected();

    } catch (error) {
        console.error(
            "[JosJis My Assets] Wallet disconnection error:",
            error
        );

        setWalletStatus(
            "Unable to disconnect wallet.",
            "error"
        );

    } finally {
        elements.disconnectButton.disabled = false;
    }
}


// ============================================================
// 14. COPY CONTRACT ADDRESS
// ============================================================

async function handleCopy(button) {
    const targetId = button.dataset.copyTarget;
    const target = document.getElementById(targetId);

    if (!target || !target.textContent) {
        return;
    }

    const address = target.textContent.trim();

    if (!isValidAddress(address)) {
        setAssetsStatus(
            "Contract address is unavailable.",
            "error"
        );
        return;
    }

    try {
        if (
            !navigator.clipboard ||
            typeof navigator.clipboard.writeText !== "function"
        ) {
            throw new Error(
                "Clipboard API is unavailable."
            );
        }

        await navigator.clipboard.writeText(address);

        const originalText = button.textContent;

        button.textContent = "Copied";

        setAssetsStatus(
            "Contract address copied successfully.",
            "success"
        );

        window.setTimeout(() => {
            button.textContent = originalText;
        }, 1500);

    } catch (error) {
        console.error(
            "[JosJis My Assets] Clipboard error:",
            error
        );

        setAssetsStatus(
            "Unable to copy contract address.",
            "error"
        );
    }
}


// ============================================================
// 15. EVENT LISTENERS
// ============================================================

function registerEventListeners() {
    elements.connectButton.addEventListener(
        "click",
        handleConnect
    );

    elements.disconnectButton.addEventListener(
        "click",
        handleDisconnect
    );

    elements.refreshButton.addEventListener(
        "click",
        refreshAssets
    );

    elements.copyButtons.forEach(button => {
        button.addEventListener("click", () => {
            handleCopy(button);
        });
    });
}


// ============================================================
// 16. PAGE CLEANUP
// ============================================================

function cleanup() {
    state.requestId++;

    if (typeof state.unsubscribeSession === "function") {
        state.unsubscribeSession();
        state.unsubscribeSession = null;
    }
}

window.addEventListener("pagehide", cleanup, {
    once: true
});


// ============================================================
// 17. INITIALIZATION
// ============================================================

async function initializeMyAssets() {
    if (state.initialized) {
        return;
    }

    try {
        setWalletStatus("Initializing wallet...");
        setAssetsStatus("Loading central configuration...");

        await configReady;

        state.appConfig = getConfig();

        validateConfiguration();
        validateCoreModules();

        registerEventListeners();

        state.unsubscribeSession = Wallet.subscribeSession(
            handleWalletSession,
            {
                emitCurrent: true
            }
        );

        state.initialized = true;

        const session = getCurrentSession();

        if (
            session.connected &&
            isValidAddress(session.address)
        ) {
            handleWalletSession(session);
        } else {
            showDisconnected();
        }

    } catch (error) {
        console.error(
            "[JosJis My Assets] Initialization error:",
            error
        );

        setWalletStatus(
            "Initialization failed.",
            "error"
        );

        setAssetsStatus(
            error?.message ||
            "Unable to initialize the My Assets page.",
            "error"
        );

        elements.connectButton.disabled = true;
        elements.refreshButton.disabled = true;
    }
}


// ============================================================
// 18. START APPLICATION
// ============================================================

initializeMyAssets();
