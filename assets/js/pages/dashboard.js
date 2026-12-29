
/**
 * ============================================================
 * PROJECT: JOSJIS APP
 * MODULE: DASHBOARD
 * FILE: assets/js/pages/dashboard.js
 * ============================================================
 *
 * PURPOSE:
 * Manages the JosJis App dashboard interface.
 *
 * RESPONSIBILITIES:
 * - Connect and disconnect wallet sessions.
 * - Restore existing wallet sessions.
 * - Monitor the configured network status.
 * - Display the connected wallet address.
 * - Retrieve JJS balances through Core Token Manager.
 * - Refresh dashboard data automatically.
 * - Display the official JJS contract address.
 *
 * ARCHITECTURE:
 * - Uses the centralized configuration loader.
 * - Uses Core Modules from the main JosJis website.
 * - Uses the existing Reown AppKit instance.
 * - Uses shared UI components.
 *
 * IMPORTANT:
 * - Do not duplicate Core Web3 infrastructure.
 * - Do not create another AppKit instance.
 */

// ============================================================
// 1. IMPORT SHARED MODULES
// ============================================================

import {
    configReady,
    getConfig
} from "https://code.josjis.dev/config/config-loader.js";

import { Registry } from "https://code.josjis.dev/core/public/registry.js";
import { Token } from "https://code.josjis.dev/core/public/token.js";
import { AppKit } from "https://code.josjis.dev/core/public/appkit.js";

import { startCrossOriginWalletSync } from "../wallet-bridge.js";

import {
    showJJSAlert
} from "../components.js";

const modal = AppKit.modal;


// ============================================================
// 2. DASHBOARD ELEMENTS
// ============================================================

const elements = {
    connectBtn: document.getElementById("connectBtn"),
    disconnectBtn: document.getElementById("disconnectBtn"),
    status: document.getElementById("status"),
    jjsBalance: document.getElementById("jjsBalance"),
    walletTitle: document.getElementById("walletTitle"),
    walletDescription: document.getElementById("walletDescription"),
    walletAddress: document.getElementById("walletAddress"),
    walletStatus: document.getElementById("walletStatus"),
    networkName: document.getElementById("networkName"),
    networkDescription: document.getElementById("networkDescription"),
    contractAddress: document.getElementById("contractAddress"),
    copyBtn: document.getElementById("copyBtn")
};

const requiredElements = Object.values(elements);


// ============================================================
// 3. DASHBOARD STATE
// ============================================================

const state = {
    initialized: false,
    appConfig: null,

    networkName: null,
    expectedChainId: null,
    jjsContractAddress: null,

    autoRefreshIntervalMs: 15000,
    autoRefreshTimer: null,

    activeAddress: null,
    lastWrongNetworkAddress: null,

    refreshRequestId: 0,
    refreshInProgress: false,
    refreshQueued: false,

    disconnecting: false
};


// ============================================================
// 4. STATUS MANAGEMENT
// ============================================================

function setStatus(message, type = "") {

    elements.status.textContent = message;
    elements.status.className = "status";

    if (type) {
        elements.status.classList.add(type);
    }

}


// ============================================================
// 5. VALIDATION HELPERS
// ============================================================

function isValidAddress(address) {

    return (
        typeof address === "string" &&
        /^0x[a-fA-F0-9]{40}$/.test(address)
    );

}


function normalizeChainId(chainId) {

    if (
        typeof chainId === "string" &&
        chainId.startsWith("eip155:")
    ) {
        return Number(chainId.split(":")[1]);
    }

    if (
        typeof chainId === "string" &&
        /^0x[0-9a-f]+$/i.test(chainId)
    ) {
        return Number.parseInt(chainId, 16);
    }

    return Number(chainId);

}


// ============================================================
// 6. CONFIGURATION VALIDATION
// ============================================================

function validateConfiguration() {

    if (!state.appConfig) {
        throw new Error(
            "Central application configuration is unavailable."
        );
    }

    const network = state.appConfig.network;

    state.expectedChainId = normalizeChainId(
        network?.chainId
    );

    if (
        typeof network?.name !== "string" ||
        !network.name.trim()
    ) {
        throw new Error(
            "Network name is missing from central configuration."
        );
    }

    state.networkName = network.name;

    const configuredRefreshInterval = Number(
        state.appConfig.staking?.autoRefresh ?? 15000
    );

    if (
        !Number.isSafeInteger(state.expectedChainId) ||
        state.expectedChainId <= 0
    ) {
        throw new Error(
            "Invalid network chain ID in central configuration."
        );
    }

    if (
        !Number.isFinite(configuredRefreshInterval) ||
        configuredRefreshInterval < 1000
    ) {
        throw new Error(
            "Invalid dashboard refresh interval."
        );
    }

    state.autoRefreshIntervalMs =
        configuredRefreshInterval;

    state.jjsContractAddress =
        Registry?.CONTRACTS?.JJS?.address;

    if (!isValidAddress(state.jjsContractAddress)) {
        throw new Error(
            "JJS contract address is unavailable in the Core Contract Registry."
        );
    }

}


// ============================================================
// 7. CORE MODULE VALIDATION
// ============================================================

function validateCoreModules() {

    if (
        typeof Token?.getAllBalances !== "function"
    ) {
        throw new Error(
            "Core Token Manager is missing getAllBalances."
        );
    }

    if (
        !modal ||
        typeof modal.getAddress !== "function" ||
        typeof modal.getChainId !== "function" ||
        typeof modal.open !== "function" ||
        typeof modal.subscribeState !== "function" ||
        typeof modal.subscribeAccount !== "function" ||
        typeof modal.subscribeNetwork !== "function"
    ) {
        throw new Error(
            "The AppKit wallet interface is incomplete."
        );
    }

}


// ============================================================
// 8. CURRENT WALLET SESSION
// ============================================================

function getCurrentAddress() {

    try {

        const address = modal.getAddress();

        return isValidAddress(address)
            ? address
            : null;

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Wallet state error:",
            error
        );

        return null;

    }

}


function getCurrentChainId() {

    try {

        const chainId = modal.getChainId();

        if (
            chainId === null ||
            chainId === undefined
        ) {
            return null;
        }

        const normalized = normalizeChainId(chainId);

        return Number.isSafeInteger(normalized)
            ? normalized
            : null;

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Network state error:",
            error
        );

        return null;

    }

}


function isCurrentSession(address, requestId) {

    if (requestId !== state.refreshRequestId) {
        return false;
    }

    const currentAddress = getCurrentAddress();

    if (!currentAddress || !address) {
        return false;
    }

    return (
        currentAddress.toLowerCase() ===
        address.toLowerCase()
    );

}


// ============================================================
// 9. DISPLAY CONFIGURATION
// ============================================================

function displayConfiguration() {

    elements.contractAddress.textContent =
        state.jjsContractAddress;

    elements.networkName.textContent =
        state.networkName;

    elements.networkDescription.textContent =
        "Expected: " + state.networkName;

    elements.copyBtn.disabled = false;

}


// ============================================================
// 10. AUTO REFRESH MANAGEMENT
// ============================================================

function stopAutoRefresh() {

    if (state.autoRefreshTimer !== null) {

        clearInterval(state.autoRefreshTimer);

        state.autoRefreshTimer = null;

    }

}


function startAutoRefresh() {

    if (state.autoRefreshTimer !== null) {
        return;
    }

    state.autoRefreshTimer = setInterval(() => {

        syncWallet(null, true);

    }, state.autoRefreshIntervalMs);

}


// ============================================================
// 11. CONNECTED WALLET DISPLAY
// ============================================================

function showConnectedWallet(address) {

    state.activeAddress = address;
    state.lastWrongNetworkAddress = null;

    elements.walletTitle.textContent =
        "Wallet Connected";

    elements.walletDescription.textContent =
        "Your wallet is connected to JosJis.";

    elements.walletAddress.textContent =
        address;

    elements.walletStatus.textContent =
        "Connected";

    elements.connectBtn.style.display =
        "none";

    elements.disconnectBtn.style.display =
        "inline-block";

    elements.disconnectBtn.disabled = false;

}


// ============================================================
// 12. RESET DASHBOARD
// ============================================================

function resetDashboard() {

    const wasConnected =
        state.activeAddress !== null ||
        state.lastWrongNetworkAddress !== null;

    if (wasConnected) {
        state.refreshRequestId++;
    }

    state.activeAddress = null;
    state.lastWrongNetworkAddress = null;
    state.refreshQueued = false;

    elements.walletTitle.textContent =
        "Connect Your Wallet";

    elements.walletDescription.textContent =
        "Choose your preferred wallet to access your dashboard.";

    elements.walletAddress.textContent =
        "Not connected";

    elements.walletStatus.textContent =
        "Disconnected";

    elements.jjsBalance.textContent =
        "-- JJS";

    elements.networkName.textContent =
        "Not connected";

    elements.networkDescription.textContent =
        "Expected network";

    elements.connectBtn.style.display =
        "inline-block";

    elements.connectBtn.disabled = false;

    elements.disconnectBtn.style.display =
        "none";

    elements.disconnectBtn.disabled = false;

    setStatus(
        "Connect your wallet to access your dashboard."
    );

    stopAutoRefresh();

}


// ============================================================
// 13. WRONG NETWORK DISPLAY
// ============================================================

function showWrongNetwork(address) {

    const normalizedAddress =
        address.toLowerCase();

    if (
        state.activeAddress !== null ||
        state.lastWrongNetworkAddress !== normalizedAddress
    ) {
        state.refreshRequestId++;
    }

    state.activeAddress = null;
    state.lastWrongNetworkAddress = normalizedAddress;
    state.refreshQueued = false;

    elements.walletTitle.textContent =
        "Wallet Connected";

    elements.walletDescription.textContent =
        "Your wallet is connected, but the selected network is not supported.";

    elements.walletAddress.textContent =
        address;

    elements.walletStatus.textContent =
        "Wrong Network";

    elements.networkName.textContent =
        "Wrong Network";

    elements.networkDescription.textContent =
        "Required: " + state.networkName;

    elements.jjsBalance.textContent =
        "Configured network required";

    elements.connectBtn.style.display =
        "inline-block";

    elements.connectBtn.disabled = false;

    elements.disconnectBtn.style.display =
        "inline-block";

    elements.disconnectBtn.disabled = false;

    setStatus(
        "Please switch your wallet to " + state.networkName + ".",
        "error"
    );

    stopAutoRefresh();

}


// ============================================================
// 14. TOKEN BALANCE FORMATTING
// ============================================================

function formatTokenBalance(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return "--";
    }

    const parts = String(value).split(".");

    const integerPart =
        (parts[0] || "0").replace(
            /\B(?=(\d{3})+(?!\d))/g,
            ","
        );

    const decimalPart =
        (parts[1] || "")
            .slice(0, 6)
            .replace(/0+$/, "");

    return decimalPart
        ? integerPart + "." + decimalPart
        : integerPart;

}


// ============================================================
// 15. DASHBOARD BALANCE REFRESH
// ============================================================

async function refreshDashboard() {

    const address = getCurrentAddress();

    if (!address) {
        resetDashboard();
        return;
    }

    const chainId = getCurrentChainId();

    if (chainId === null) {

        setStatus(
            "Checking wallet network...",
            "error"
        );

        return;
    }

    if (chainId !== state.expectedChainId) {

        showWrongNetwork(address);

        return;
    }

    if (state.refreshInProgress) {

        state.refreshQueued = true;

        return;
    }

    const requestId = ++state.refreshRequestId;

    state.refreshInProgress = true;
    state.refreshQueued = false;

    try {

        showConnectedWallet(address);

        elements.networkName.textContent =
            state.networkName;

        elements.networkDescription.textContent =
            "Connected to " + state.networkName;

        setStatus(
            "Loading JJS balance...",
            "connected"
        );

        const balances =
            await Token.getAllBalances(address);

        if (!isCurrentSession(address, requestId)) {
            return;
        }

        const latestChainId =
            getCurrentChainId();

        if (
            latestChainId === null ||
            latestChainId !== state.expectedChainId
        ) {

            showWrongNetwork(address);

            return;
        }

        const jjs = balances?.JJS;

        if (
            !jjs ||
            jjs.error ||
            jjs.formatted === undefined ||
            jjs.formatted === null
        ) {
            throw new Error(
                jjs?.error ||
                "JJS balance data is unavailable."
            );
        }

        elements.jjsBalance.textContent =
            formatTokenBalance(jjs.formatted) + " JJS";

        elements.walletStatus.textContent =
            "Connected";

        elements.networkName.textContent =
            state.networkName;

        setStatus(
            "Connected successfully",
            "connected"
        );

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Balance loading error:",
            error
        );

        if (isCurrentSession(address, requestId)) {

            elements.jjsBalance.textContent =
                "Unable to load";

            setStatus(
                "Wallet connected, but the JJS balance could not be loaded.",
                "error"
            );

        }

    } finally {

        state.refreshInProgress = false;

        if (state.refreshQueued) {

            state.refreshQueued = false;

            if (getCurrentAddress()) {
                refreshDashboard();
            }

        }

    }

}


// ============================================================
// 16. WALLET SYNCHRONIZATION
// ============================================================

function syncWallet(
    accountAddress = null,
    forceRefresh = false
) {

    let address;
    let chainId;

    try {

        address =
            modal.getAddress() || accountAddress;

        chainId =
            modal.getChainId();

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Wallet synchronization error:",
            error
        );

        setStatus(
            "Unable to read the current wallet session.",
            "error"
        );

        return;
    }

    if (!isValidAddress(address)) {

        resetDashboard();

        return;
    }

    if (
        chainId === null ||
        chainId === undefined
    ) {

        setStatus(
            "Checking wallet network...",
            "error"
        );

        return;
    }

    const currentChainId =
        normalizeChainId(chainId);

    if (currentChainId !== state.expectedChainId) {

        showWrongNetwork(address);

        return;
    }

    const addressChanged =
        !state.activeAddress ||
        state.activeAddress.toLowerCase() !== address.toLowerCase();

    if (addressChanged) {

        state.refreshRequestId++;
        state.refreshQueued = false;

        elements.jjsBalance.textContent =
            "Loading...";

        showConnectedWallet(address);

        setStatus(
            "Wallet connected. Loading your JJS balance...",
            "connected"
        );

    }

    startAutoRefresh();

    if (addressChanged || forceRefresh) {
        refreshDashboard();
    }

}


// ============================================================
// 17. CONNECT WALLET
// ============================================================

async function handleConnect() {

    if (elements.connectBtn.disabled) {
        return;
    }

    elements.connectBtn.disabled = true;

    setStatus(
        "Opening wallet connection..."
    );

    try {

        await modal.open({
            view: "Connect"
        });

        const address = getCurrentAddress();

        if (address) {

            syncWallet(address, true);

        } else {

            setStatus(
                "Select a wallet to continue."
            );

        }

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Connect error:",
            error
        );

        setStatus(
            "Unable to open wallet selection. Please try again.",
            "error"
        );

    } finally {

        elements.connectBtn.disabled = false;

    }

}


// ============================================================
// 18. DISCONNECT WALLET
// ============================================================

async function handleDisconnect() {

    if (state.disconnecting) {
        return;
    }

    if (
        !modal ||
        typeof modal.disconnect !== "function"
    ) {

        setStatus(
            "Wallet disconnect is unavailable.",
            "error"
        );

        return;
    }

    state.disconnecting = true;
    elements.disconnectBtn.disabled = true;

    setStatus(
        "Disconnecting wallet..."
    );

    try {

        await modal.disconnect();

        resetDashboard();

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Disconnect error:",
            error
        );

        setStatus(
            "Unable to disconnect wallet. Please try again.",
            "error"
        );

    } finally {

        state.disconnecting = false;
        elements.disconnectBtn.disabled = false;

        if (getCurrentAddress()) {
            syncWallet();
        }

    }

}


// ============================================================
// 19. WALLET EVENT LISTENERS
// ============================================================

function registerWalletListeners() {

    modal.subscribeState(() => {

        syncWallet();

    });

    modal.subscribeAccount((account) => {

        if (account?.address) {

            syncWallet(account.address);

            return;
        }

        if (account?.isConnected === false) {

            resetDashboard();

        }

    });

    modal.subscribeNetwork(() => {

        syncWallet();

    });

}


// ============================================================
// 20. RESTORE WALLET SESSION
// ============================================================

async function restoreWalletSession() {

    setStatus(
        "Restoring saved wallet session..."
    );

    for (let attempt = 0; attempt < 40; attempt++) {

        try {

            const address =
                modal.getAddress();

            if (isValidAddress(address)) {

                syncWallet(address);

                return;
            }

        } catch (error) {

            console.error(
                "[JosJis Dashboard] Wallet restore error:",
                error
            );

        }

        await new Promise(resolve => {
            setTimeout(resolve, 250);
        });

    }

    if (!getCurrentAddress()) {
        resetDashboard();
    }

}


// ============================================================
// 21. COPY CONTRACT ADDRESS
// ============================================================

async function handleCopyContract() {

    if (!state.jjsContractAddress) {

        showJJSAlert(
            "JJS contract address is unavailable.",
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

        await navigator.clipboard.writeText(
            state.jjsContractAddress
        );

        showJJSAlert(
            "Contract address copied successfully!",
            "success"
        );

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Copy contract error:",
            error
        );

        showJJSAlert(
            "Unable to copy contract address.",
            "error"
        );

    }

}


// ============================================================
// 22. DASHBOARD INITIALIZATION
// ============================================================

async function initializeDashboard() {

    if (state.initialized) {
        return;
    }

    try {

        if (
            requiredElements.some(element => !element)
        ) {
            throw new Error(
                "Dashboard HTML is missing required elements."
            );
        }

        setStatus(
            "Loading central configuration..."
        );

        await configReady;

        state.appConfig = getConfig();

        validateConfiguration();
        validateCoreModules();

        displayConfiguration();

        elements.connectBtn.addEventListener(
            "click",
            handleConnect
        );

        elements.disconnectBtn.addEventListener(
            "click",
            handleDisconnect
        );

        elements.copyBtn.addEventListener(
            "click",
            handleCopyContract
        );

        registerWalletListeners();

        startCrossOriginWalletSync();

        state.initialized = true;

        elements.connectBtn.disabled = false;

        await restoreWalletSession();

    } catch (error) {

        console.error(
            "[JosJis Dashboard] Initialization error:",
            error
        );

        setStatus(
            error?.message ||
            "Unable to initialize dashboard.",
            "error"
        );

        elements.walletStatus.textContent =
            "Initialization failed";

        elements.connectBtn.disabled = true;

        elements.copyBtn.disabled =
            !state.jjsContractAddress;

    }

}


// ============================================================
// 23. PAGE CLEANUP
// ============================================================

window.addEventListener("pagehide", () => {

    stopAutoRefresh();

    state.refreshRequestId++;
    state.refreshQueued = false;

});


// ============================================================
// 24. START DASHBOARD
// ============================================================

initializeDashboard();
