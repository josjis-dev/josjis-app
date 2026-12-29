/**
 * Coordinates sanitized wallet session notifications across JosJis origins.
 *
 * Remote sessions are display-only and never authorize local transactions.
 */

import {
    Wallet,
    createCrossOriginWalletBridge
} from "https://code.josjis.dev/core/public/wallet.js";

let activeBridge = null;
let unsubscribeLocalSession = null;
let cleanupRegistered = false;

export function startCrossOriginWalletSync() {
    if (activeBridge) {
        return;
    }

    try {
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
            }
        });

        unsubscribeLocalSession = Wallet.subscribeSession(snapshot => {
            try {
                activeBridge?.publishSession({
                    connected: snapshot.connected,
                    address: snapshot.address,
                    chainId: snapshot.chainId,
                    correctNetwork: snapshot.correctNetwork,
                    ready: snapshot.ready
                });
            } catch (error) {
                console.warn(
                    "[josjis-app] Wallet session bridge publish failed:",
                    error?.message || String(error)
                );
            }
        }, {
            emitCurrent: true
        });

        activeBridge.ready.catch(error => {
            console.warn(
                "[josjis-app] Cross-origin wallet bridge unavailable:",
                error?.message || String(error)
            );
        });

        if (!cleanupRegistered) {
            window.addEventListener("pagehide", cleanupCrossOriginWalletSync, {
                once: true
            });
            cleanupRegistered = true;
        }
    } catch (error) {
        activeBridge?.destroy();
        activeBridge = null;

        if (typeof unsubscribeLocalSession === "function") {
            unsubscribeLocalSession();
            unsubscribeLocalSession = null;
        }

        console.warn(
            "[josjis-app] Cross-origin wallet sync could not start:",
            error?.message || String(error)
        );
    }
}

function cleanupCrossOriginWalletSync() {
    if (typeof unsubscribeLocalSession === "function") {
        unsubscribeLocalSession();
        unsubscribeLocalSession = null;
    }

    activeBridge?.destroy();
    activeBridge = null;
    cleanupRegistered = false;
}
