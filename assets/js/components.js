
/**
 * ============================================================
 * PROJECT: JOSJIS APP
 * MODULE: SHARED UI COMPONENTS
 * FILE: assets/js/components.js
 * ============================================================
 *
 * PURPOSE:
 * Provides reusable interface components for JosJis App.
 *
 * RESPONSIBILITIES:
 * - Render the official JJS contract address.
 * - Copy the JJS contract address to the clipboard.
 * - Display temporary notifications.
 * - Display accessible modal dialogs.
 * - Render reusable information cards.
 * - Escape HTML content safely.
 *
 * ARCHITECTURE:
 * - Uses the Core Contract Registry from the main JosJis website.
 * - Does not duplicate Web3 infrastructure.
 * - Exposes component functions through the global window object.
 *
 * IMPORTANT:
 * - Never hardcode contract addresses.
 * - Preserve existing global function names.
 */

// ============================================================
// 1. IMPORT CENTRALIZED CORE
// ============================================================

import { Registry } from "https://code.josjis.dev/core/public/registry.js";

const JJS_CONTRACT = Registry?.CONTRACTS?.JJS?.address ?? "";

const IS_VALID_JJS_CONTRACT =
    typeof JJS_CONTRACT === "string" &&
    /^0x[a-fA-F0-9]{40}$/.test(JJS_CONTRACT);

const ALERT_DURATION = 4000;

const COMPONENT_STYLE_ID = "josjis-app-components-style";

let activeModal = null;
let previousFocusedElement = null;


// ============================================================
// 2. COMPONENT STYLES
// ============================================================

function initializeComponentStyles() {

    if (document.getElementById(COMPONENT_STYLE_ID)) {
        return;
    }

    const style = document.createElement("style");

    style.id = COMPONENT_STYLE_ID;

    style.textContent = `
        .jjs-contract-component {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 12px;
            padding: 14px;
            background: var(--app-card, #171222);
            border: 1px solid var(--app-border, #30243f);
            border-radius: 12px;
        }

        .jjs-contract-address {
            overflow-wrap: anywhere;
            color: var(--app-text, #f5f3fa);
            font-family: monospace;
            font-size: 13px;
        }

        .jjs-contract-component button,
        .jjs-modal-content button {
            padding: 10px 16px;
            border: 1px solid var(--app-purple, #9b5cff);
            border-radius: 8px;
            background: var(--app-purple, #9b5cff);
            color: #ffffff;
            font: inherit;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
        }

        .jjs-contract-component button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .jjs-alert {
            position: fixed;
            right: 20px;
            bottom: 20px;
            z-index: 10000;
            max-width: min(380px, calc(100vw - 40px));
            padding: 14px 18px;
            border: 1px solid transparent;
            border-radius: 10px;
            color: #ffffff;
            font-size: 14px;
            line-height: 1.5;
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.3);
            display: none;
        }

        .jjs-alert.info {
            background: #352052;
            border-color: #8b5cf6;
        }

        .jjs-alert.success {
            background: #14532d;
            border-color: #22c55e;
        }

        .jjs-alert.error {
            background: #7f1d1d;
            border-color: #ef4444;
        }

        .jjs-alert.warning {
            background: #78350f;
            border-color: #f59e0b;
        }

        .jjs-modal {
            position: fixed;
            inset: 0;
            z-index: 10001;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(0, 0, 0, 0.75);
        }

        .jjs-modal-content {
            width: 100%;
            max-width: 440px;
            padding: 26px;
            background: var(--app-card, #171222);
            border: 1px solid var(--app-border, #30243f);
            border-radius: 16px;
            color: var(--app-text, #f5f3fa);
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
        }

        .jjs-modal-content h2 {
            margin: 0 0 14px;
            font-size: 21px;
        }

        .jjs-modal-content p {
            margin: 0 0 22px;
            color: var(--app-muted, #a49bad);
            font-size: 14px;
            line-height: 1.7;
            overflow-wrap: anywhere;
        }

        .jjs-modal-content button {
            min-width: 100px;
        }

        .jjs-info-card {
            height: 100%;
            padding: 20px;
            background: var(--app-card, #171222);
            border: 1px solid var(--app-border, #30243f);
            border-radius: 14px;
        }

        .jjs-info-card h3 {
            margin: 0 0 12px;
            color: var(--app-muted, #a49bad);
            font-size: 14px;
            font-weight: 600;
        }

        .jjs-info-value {
            color: var(--app-text, #f5f3fa);
            font-size: 24px;
            font-weight: 800;
            overflow-wrap: anywhere;
        }

        .jjs-info-card p {
            margin: 10px 0 0;
            color: var(--app-muted, #a49bad);
            font-size: 13px;
            line-height: 1.6;
        }

        .jjs-contract-component button:focus-visible,
        .jjs-modal-content button:focus-visible {
            outline: 2px solid #bd91ff;
            outline-offset: 3px;
        }

        @media (max-width: 600px) {
            .jjs-contract-component {
                align-items: stretch;
                flex-direction: column;
            }

            .jjs-contract-component button {
                width: 100%;
            }

            .jjs-alert {
                right: 12px;
                bottom: 12px;
                max-width: calc(100vw - 24px);
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .jjs-contract-component button,
            .jjs-modal-content button {
                transition: none;
            }
        }
    `;

    document.head.appendChild(style);

}


// ============================================================
// 3. CONTRACT ADDRESS COMPONENT
// ============================================================

/**
 * Render the official JJS contract address.
 *
 * @param {string} targetId - Target container element ID.
 */
function renderContract(targetId) {

    const target = document.getElementById(targetId);

    if (!target) {
        return;
    }

    target.replaceChildren();

    const container = document.createElement("div");
    container.className = "jjs-contract-component";

    const address = document.createElement("span");
    address.className = "jjs-contract-address";

    address.textContent = IS_VALID_JJS_CONTRACT
        ? JJS_CONTRACT
        : "Contract address unavailable";

    const button = document.createElement("button");

    button.type = "button";
    button.textContent = "Copy Address";
    button.disabled = !IS_VALID_JJS_CONTRACT;

    button.addEventListener("click", copyJJSContract);

    container.append(address, button);
    target.appendChild(container);

}


/**
 * Copy the official JJS contract address.
 *
 * @returns {Promise<boolean>} Clipboard operation status.
 */
async function copyJJSContract() {

    if (!IS_VALID_JJS_CONTRACT) {

        showJJSAlert(
            "JJS contract address is unavailable.",
            "error"
        );

        return false;

    }

    try {

        if (
            navigator.clipboard &&
            typeof navigator.clipboard.writeText === "function"
        ) {

            await navigator.clipboard.writeText(JJS_CONTRACT);

        } else {

            const temporaryInput = document.createElement("textarea");

            temporaryInput.value = JJS_CONTRACT;
            temporaryInput.setAttribute("readonly", "");
            temporaryInput.style.position = "fixed";
            temporaryInput.style.opacity = "0";

            document.body.appendChild(temporaryInput);

            temporaryInput.select();

            const copied = document.execCommand("copy");

            temporaryInput.remove();

            if (!copied) {
                throw new Error("Clipboard operation failed.");
            }

        }

        showJJSAlert(
            "Contract address copied successfully!",
            "success"
        );

        return true;

    } catch (error) {

        console.error(
            "[JosJis App Components] Clipboard operation failed:",
            error
        );

        showJJSAlert(
            "Unable to copy contract address.",
            "error"
        );

        return false;

    }

}


// ============================================================
// 4. ALERT COMPONENT
// ============================================================

/**
 * Display a temporary notification.
 *
 * @param {string} message - Notification message.
 * @param {string} type - Notification type.
 */
function showJJSAlert(message, type = "info") {

    let alertBox = document.getElementById("jjsAlert");

    if (!alertBox) {

        alertBox = document.createElement("div");

        alertBox.id = "jjsAlert";
        alertBox.className = "jjs-alert";

        alertBox.setAttribute("role", "status");
        alertBox.setAttribute("aria-live", "polite");

        document.body.appendChild(alertBox);

    }

    const allowedTypes = [
        "info",
        "success",
        "error",
        "warning"
    ];

    const alertType = allowedTypes.includes(type)
        ? type
        : "info";

    clearTimeout(alertBox.hideTimer);

    alertBox.textContent = String(message ?? "");
    alertBox.className = `jjs-alert ${alertType}`;
    alertBox.style.display = "block";

    alertBox.hideTimer = setTimeout(() => {

        alertBox.style.display = "none";

    }, ALERT_DURATION);

}


// ============================================================
// 5. MODAL COMPONENT
// ============================================================

/**
 * Display an accessible modal dialog.
 *
 * @param {string} title - Modal title.
 * @param {string} message - Modal message.
 */
function showJJSModal(title, message) {

    closeJJSModal();

    const modal = document.createElement("div");

    modal.id = "jjsModal";
    modal.className = "jjs-modal";

    modal.setAttribute("role", "presentation");

    const content = document.createElement("div");

    content.className = "jjs-modal-content";
    content.setAttribute("role", "dialog");
    content.setAttribute("aria-modal", "true");
    content.setAttribute("aria-labelledby", "jjsModalTitle");

    const heading = document.createElement("h2");

    heading.id = "jjsModalTitle";
    heading.textContent = String(title ?? "");

    const paragraph = document.createElement("p");

    paragraph.textContent = String(message ?? "");

    const closeButton = document.createElement("button");

    closeButton.type = "button";
    closeButton.textContent = "Close";

    closeButton.addEventListener("click", closeJJSModal);

    content.append(
        heading,
        paragraph,
        closeButton
    );

    modal.appendChild(content);

    previousFocusedElement = document.activeElement;

    modal.addEventListener("click", (event) => {

        if (event.target === modal) {
            closeJJSModal();
        }

    });

    modal.addEventListener("keydown", handleModalKeyboard);

    document.body.appendChild(modal);

    activeModal = modal;

    modal.style.display = "flex";

    closeButton.focus();

}


/**
 * Handle modal keyboard interactions.
 *
 * @param {KeyboardEvent} event - Keyboard event.
 */
function handleModalKeyboard(event) {

    if (event.key === "Escape") {

        closeJJSModal();

        return;

    }

    if (event.key === "Tab" && activeModal) {

        const focusableElements = activeModal.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

        if (focusableElements.length === 0) {
            return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[
            focusableElements.length - 1
        ];

        if (
            event.shiftKey &&
            document.activeElement === firstElement
        ) {

            event.preventDefault();
            lastElement.focus();

        } else if (
            !event.shiftKey &&
            document.activeElement === lastElement
        ) {

            event.preventDefault();
            firstElement.focus();

        }

    }

}


/**
 * Close the active modal dialog.
 */
function closeJJSModal() {

    const modal = document.getElementById("jjsModal");

    if (modal) {
        modal.remove();
    }

    activeModal = null;

    if (
        previousFocusedElement &&
        typeof previousFocusedElement.focus === "function" &&
        document.contains(previousFocusedElement)
    ) {

        previousFocusedElement.focus();

    }

    previousFocusedElement = null;

}


// ============================================================
// 6. INFORMATION CARD COMPONENT
// ============================================================

/**
 * Render a reusable information card.
 *
 * @param {string} targetId - Target container element ID.
 * @param {string} title - Card title.
 * @param {string} value - Main card value.
 * @param {string} description - Optional description.
 */
function renderJJSInfoCard(
    targetId,
    title,
    value,
    description = ""
) {

    const target = document.getElementById(targetId);

    if (!target) {
        return;
    }

    const card = document.createElement("div");

    card.className = "jjs-info-card";

    const heading = document.createElement("h3");

    heading.textContent = String(title ?? "");

    const mainValue = document.createElement("div");

    mainValue.className = "jjs-info-value";
    mainValue.textContent = String(value ?? "");

    card.append(heading, mainValue);

    if (description !== null && String(description).length > 0) {

        const paragraph = document.createElement("p");

        paragraph.textContent = String(description);

        card.appendChild(paragraph);

    }

    target.replaceChildren(card);

}


// ============================================================
// 7. HTML ESCAPE HELPER
// ============================================================

/**
 * Escape special HTML characters.
 *
 * @param {*} value - Value to escape.
 * @returns {string} Escaped HTML string.
 */
function escapeJJSHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        (character) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );

}


// ============================================================
// 8. GLOBAL COMPONENT REGISTRATION
// ============================================================

const JOSJIS_COMPONENTS = Object.freeze({

    renderContract,
    copyJJSContract,

    showJJSAlert,

    showJJSModal,
    closeJJSModal,

    renderJJSInfoCard,

    escapeJJSHTML

});

Object.assign(window, JOSJIS_COMPONENTS);


// ============================================================
// 9. COMPONENT INITIALIZATION
// ============================================================

initializeComponentStyles();

console.info(
    "[JosJis App Components] Shared components initialized."
);


// ============================================================
// 10. MODULE EXPORTS
// ============================================================

export {
    renderContract,
    copyJJSContract,
    showJJSAlert,
    showJJSModal,
    closeJJSModal,
    renderJJSInfoCard,
    escapeJJSHTML
};

export default JOSJIS_COMPONENTS;
