
const APP_CONFIG = Object.freeze({
    websiteUrl: "https://josjis.dev/",
    stakingUrl: "https://staking.josjis.dev/",
    dashboardPath: "/dashboard.html",
    memberPath: "/member/",
    assetsPath: "/member/my-assets/"
});

const APP_STATE = {
    initialized: false
};

function initializeExternalLinks() {
    const externalLinks = document.querySelectorAll(
        'a[href^="https://"]'
    );

    externalLinks.forEach((link) => {
        const linkUrl = new URL(link.href, window.location.origin);

        if (linkUrl.origin !== window.location.origin) {
            link.setAttribute("target", "_blank");

            const existingRel = new Set(
                (link.getAttribute("rel") || "")
                    .split(/\s+/)
                    .filter(Boolean)
            );

            existingRel.add("noopener");
            existingRel.add("noreferrer");

            link.setAttribute("rel", [...existingRel].join(" "));
        }
    });
}

function initializeInternalNavigation() {
    const internalLinks = document.querySelectorAll(
        'a[href^="/"]'
    );

    internalLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            const targetUrl = new URL(
                link.href,
                window.location.origin
            );

            if (targetUrl.origin !== window.location.origin) {
                return;
            }

            if (link.hasAttribute("download")) {
                return;
            }
        });
    });
}

function initializeAccessibility() {
    const mainContent = document.getElementById("main-content");

    if (mainContent && !mainContent.hasAttribute("tabindex")) {
        mainContent.setAttribute("tabindex", "-1");
    }

    const pageLinks = document.querySelectorAll("a");

    pageLinks.forEach((link) => {
        const hasAccessibleName =
            link.textContent.trim().length > 0 ||
            link.querySelector("img[alt], svg[aria-label]") !== null ||
            link.hasAttribute("aria-label");

        if (!hasAccessibleName) {
            link.setAttribute("aria-label", "Open link");
        }
    });
}

function initializeApp() {
    if (APP_STATE.initialized) {
        return;
    }

    initializeExternalLinks();
    initializeInternalNavigation();
    initializeAccessibility();

    APP_STATE.initialized = true;

    document.documentElement.dataset.appInitialized = "true";

    document.dispatchEvent(
        new CustomEvent("josjis:app-ready", {
            detail: {
                initialized: true
            }
        })
    );
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeApp,
        { once: true }
    );
} else {
    initializeApp();
}

export {
    APP_CONFIG,
    APP_STATE,
    initializeApp
};

export default initializeApp;
