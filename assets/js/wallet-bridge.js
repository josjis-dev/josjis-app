/**
 * Provides the app's client adapter for the central JosJis wallet broker.
 *
 * Only sanitized session data crosses the origin boundary. The wallet provider
 * and signer remain inside the central wallet host.
 */

import {
    createCrossOriginWalletBridge
} from "https://code.josjis.dev/core/public/wallet.js";

let activeBridge = null;
let startupPromise = null;
let pollTimer = null;
let currentSession = Object.freeze({
    connected: false,
    address: null,
    chainId: null,
    correctNetwork: false,
    ready: false
});

const sessionListeners = new Set();
const stateListeners = new Set();
const accountListeners = new Set();
const networkListeners = new Set();

function normalizeSession(snapshot = {}) {
    const address = typeof snapshot.address === "string"
        && /^0x[a-fA-F0-9]{40}$/.test(snapshot.address)
        ? snapshot.address
        : null;

    return Object.freeze({
        connected: snapshot.connected === true && Boolean(address),
        address,
        chainId: snapshot.chainId ?? null,
        correctNetwork: snapshot.correctNetwork === true,
        ready: snapshot.ready === true
    });
}

function emitSession(snapshot) {
    currentSession = normalizeSession(snapshot);

    for (const listener of [...sessionListeners]) {
        try {
            listener(currentSession);
        } catch (error) {
            console.error("[josjis-app] Wallet session listener failed:", error);
        }
    }

    for (const listener of [...stateListeners]) {
        try {
            listener();
        } catch (error) {
            console.error("[josjis-app] Wallet state listener failed:", error);
        }
    }

    for (const listener of [...accountListeners]) {
        try {
            listener({
                address: currentSession.address,
                isConnected: currentSession.connected
            });
        } catch (error) {
            console.error("[josjis-app] Wallet account listener failed:", error);
        }
    }

    for (const listener of [...networkListeners]) {
        try {
            listener({ chainId: currentSession.chainId });
        } catch (error) {
            console.error("[josjis-app] Wallet network listener failed:", error);
        }
    }
}

async function refreshBrokerSession() {
    if (!activeBridge?.connected) {
        return currentSession;
    }

    const snapshot = await activeBridge.request("getSession");
    emitSession(snapshot);
    return currentSession;
}

export function startCrossOriginWalletSync() {
    if (startupPromise) {
        return startupPromise;
    }

    startupPromise = (async () => {
        activeBridge = createCrossOriginWalletBridge({
            onSession(snapshot, metadata) {
                window.dispatchEvent(
                    new CustomEvent("josjis:remote-wallet-session", {
                        detail: {
                            snapshot,
                            origin: metadata.origin,
                            timestamp: metadata.timestamp
                        }
                    })
                );

                void refreshBrokerSession().catch(error => {
                    console.warn(
                        "[josjis-app] Unable to refresh central wallet session:",
                        error?.message || String(error)
                    );
                });
            }
        });

        try {
            await activeBridge.ready;
            await refreshBrokerSession();

            pollTimer = window.setInterval(() => {
                void refreshBrokerSession().catch(error => {
                    console.warn(
                        "[josjis-app] Central wallet session polling failed:",
                        error?.message || String(error)
                    );
                });
            }, 10000);

            return activeBridge;
        } catch (error) {
            activeBridge?.destroy();
            activeBridge = null;
            startupPromise = null;
            throw error;
        }
    })();

    return startupPromise;
}

async function requestWallet(method) {
    await startCrossOriginWalletSync();

    if (!activeBridge?.connected) {
        throw new Error("Central wallet broker is not connected.");
    }

    const snapshot = await activeBridge.request(method);
    emitSession(snapshot);
    return currentSession;
}

function subscribe(set, callback, emitCurrent = false) {
    if (typeof callback !== "function") {
        throw new TypeError("Wallet subscriber must be a function.");
    }

    set.add(callback);

    if (emitCurrent) {
        callback(currentSession);
    }

    return () => set.delete(callback);
}

export const Wallet = Object.freeze({
    getSessionSnapshot() {
        return currentSession;
    },

    subscribeSession(callback, options = {}) {
        return subscribe(
            sessionListeners,
            callback,
            options.emitCurrent === true
        );
    },

    openConnectModal() {
        return requestWallet("connect");
    },

    disconnectWallet() {
        return requestWallet("disconnect");
    },

    modal: Object.freeze({
        getAddress() {
            return currentSession.connected
                ? currentSession.address
                : null;
        },

        getChainId() {
            return currentSession.chainId;
        },

        open() {
            return requestWallet("connect");
        },

        disconnect() {
            return requestWallet("disconnect");
        },

        subscribeState(callback) {
            return subscribe(stateListeners, callback);
        },

        subscribeAccount(callback) {
            return subscribe(accountListeners, callback);
        },

        subscribeNetwork(callback) {
            return subscribe(networkListeners, callback);
        }
    })
});

function cleanupWalletBroker() {
    if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
    }

    activeBridge?.destroy();
    activeBridge = null;
    startupPromise = null;
}

window.addEventListener("pagehide", cleanupWalletBroker, { once: true });
