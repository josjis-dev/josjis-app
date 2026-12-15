
/**
 * ============================================================
 * PROJECT: JOSJIS APP
 * MODULE: APPLICATION HEADER
 * FILE: assets/js/header.js
 * ============================================================
 *
 * PURPOSE:
 * Renders the application header and navigation.
 *
 * FEATURES:
 * - Official JosJis branding
 * - Centralized logo source
 * - Responsive navigation
 * - Active page indicator
 * - Mobile navigation toggle
 * - Official website link
 *
 * ============================================================
 */

const HEADER_ID = "josjis-app-header";
const HEADER_STYLE_ID = "josjis-app-header-style";

const APP_NAME = "JosJis App";
const APP_WEBSITE_URL = "https://josjis.dev/";
const LOGO_URL = "https://josjis.dev/assets/images/josjis-logo-circle.png";

const HEADER_STYLES = `
    #${HEADER_ID} .header-menu-toggle {
        display: none;
        align-items: center;
        justify-content: center;
        flex-direction: column;
        gap: 5px;
        width: 42px;
        height: 42px;
        padding: 9px;
        background: transparent;
        border: 1px solid rgba(255,255,255,0.12);
        border-radius: 9px;
        cursor: pointer;
    }

    #${HEADER_ID} .header-menu-toggle span {
        display: block;
        width: 18px;
        height: 2px;
        background: #f5f3ff;
        border-radius: 2px;
        transition: transform 0.25s ease, opacity 0.25s ease;
    }

    #${HEADER_ID} .header-menu-toggle[aria-expanded="true"] span:first-child {
        transform: translateY(7px) rotate(45deg);
    }

    #${HEADER_ID} .header-menu-toggle[aria-expanded="true"] span:nth-child(2) {
        opacity: 0;
    }

    #${HEADER_ID} .header-menu-toggle[aria-expanded="true"] span:last-child {
        transform: translateY(-7px) rotate(-45deg);
    }

    #${HEADER_ID} .header-brand img {
        display: block;
        width: 42px;
        height: 42px;
        object-fit: contain;
        flex-shrink: 0;
    }

    #${HEADER_ID} .header-navigation {
        display: flex;
        align-items: center;
        gap: 24px;
    }

    #${HEADER_ID} .header-navigation a[aria-current="page"] {
        color: #a78bfa;
    }

    #${HEADER_ID} .header-website-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 40px;
        padding: 9px 15px;
        border: 1px solid rgba(167,139,250,0.3);
        border-radius: 8px;
        color: #c4b5fd;
        font-size: 12px;
        font-weight: 700;
        text-decoration: none;
        transition: background 0.25s ease, border-color 0.25s ease;
    }

    #${HEADER_ID} .header-website-link:hover {
        background: rgba(139,92,246,0.12);
        border-color: #8b5cf6;
    }

    @media (max-width: 700px) {
        #${HEADER_ID} .header-content {
            flex-wrap: wrap;
        }

        #${HEADER_ID} .header-menu-toggle {
            display: inline-flex;
            margin-left: auto;
        }

        #${HEADER_ID} .header-navigation {
            display: none !important;
            width: 100%;
            flex-direction: column;
            align-items: stretch;
            gap: 0;
            padding: 8px 0 12px;
        }

        #${HEADER_ID} .header-navigation.is-open {
            display: flex !important;
        }

        #${HEADER_ID} .header-navigation a {
            display: block;
            width: 100%;
            padding: 12px 4px;
            border-bottom: 1px solid rgba(255,255,255,0.06);
        }

        #${HEADER_ID} .header-navigation .header-website-link {
            width: 100%;
            margin-top: 10px;
            border-bottom: 1px solid rgba(167,139,250,0.3);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        #${HEADER_ID} .header-menu-toggle span,
        #${HEADER_ID} .header-website-link {
            transition: none;
        }
    }
`;


/* ============================================================
   1. HTML ESCAPING
   ============================================================ */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}


/* ============================================================
   2. PAGE ROUTING
   ============================================================ */

function getCurrentPage() {
    const path = window.location.pathname.replace(/\/+$/, "") || "/";

    if (path.endsWith("/dashboard.html")) {
        return "dashboard";
    }

    if (path.endsWith("/member/my-assets")) {
        return "assets";
    }

    if (path.endsWith("/member")) {
        return "member";
    }

    if (path === "/" || path.endsWith("/index.html")) {
        return "home";
    }

    return "";
}


/* ============================================================
   3. NAVIGATION ITEM
   ============================================================ */

function createNavigationLink(label, href, page, currentPage) {
    const active = page === currentPage;

    return `
        <a
            href="${escapeHTML(href)}"
            ${active ? 'aria-current="page"' : ""}
        >
            ${escapeHTML(label)}
        </a>
    `;
}


/* ============================================================
   4. HEADER STYLES
   ============================================================ */

function loadHeaderStyles() {
    if (document.getElementById(HEADER_STYLE_ID)) {
        return;
    }

    const style = document.createElement("style");

    style.id = HEADER_STYLE_ID;
    style.textContent = HEADER_STYLES;

    document.head.appendChild(style);
}


/* ============================================================
   5. HEADER MARKUP
   ============================================================ */

function createHeaderMarkup() {
    const currentPage = getCurrentPage();

    return `
        <header class="site-header">

            <div class="header-content">

                <a
                    href="/"
                    class="header-brand"
                    aria-label="${escapeHTML(APP_NAME)} Home"
                >
                    <img
                        src="${escapeHTML(LOGO_URL)}"
                        alt="JosJis Logo"
                        width="42"
                        height="42"
                    >

                    <span>${escapeHTML(APP_NAME)}</span>
                </a>

                <button
                    type="button"
                    class="header-menu-toggle"
                    aria-label="Toggle navigation"
                    aria-expanded="false"
                    aria-controls="josjis-app-navigation"
                >
                    <span></span>
                    <span></span>
                    <span></span>
                </button>

                <nav
                    class="header-navigation"
                    id="josjis-app-navigation"
                    aria-label="Main navigation"
                >

                    ${createNavigationLink(
                        "Home",
                        "/",
                        "home",
                        currentPage
                    )}

                    ${createNavigationLink(
                        "Dashboard",
                        "/dashboard.html",
                        "dashboard",
                        currentPage
                    )}

                    ${createNavigationLink(
                        "Member Area",
                        "/member/",
                        "member",
                        currentPage
                    )}

                    ${createNavigationLink(
                        "My Assets",
                        "/member/my-assets/",
                        "assets",
                        currentPage
                    )}

                    <a
                        href="${escapeHTML(APP_WEBSITE_URL)}"
                        class="header-website-link"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Official Website ↗
                    </a>

                </nav>

            </div>

        </header>
    `;
}


/* ============================================================
   6. MOBILE NAVIGATION
   ============================================================ */

function initializeMobileNavigation(container) {
    const toggle = container.querySelector(".header-menu-toggle");
    const navigation = container.querySelector(".header-navigation");

    if (!toggle || !navigation) {
        return;
    }

    toggle.addEventListener("click", () => {
        const isExpanded =
            toggle.getAttribute("aria-expanded") === "true";

        const nextState = !isExpanded;

        toggle.setAttribute("aria-expanded", String(nextState));
        navigation.classList.toggle("is-open", nextState);
    });

    navigation.addEventListener("click", (event) => {
        if (event.target.closest("a")) {
            toggle.setAttribute("aria-expanded", "false");
            navigation.classList.remove("is-open");
        }
    });

    document.addEventListener("click", (event) => {
        if (!container.contains(event.target)) {
            toggle.setAttribute("aria-expanded", "false");
            navigation.classList.remove("is-open");
        }
    });
}


/* ============================================================
   7. RENDER HEADER
   ============================================================ */

export function renderHeader(target = "[data-josjis-header]") {
    const container = typeof target === "string"
        ? document.querySelector(target)
        : target;

    if (!container) {
        console.warn("JosJis App header target was not found.");
        return false;
    }

    if (container.dataset.headerInitialized === "true") {
        return true;
    }

    loadHeaderStyles();

    container.innerHTML = `
        <div id="${HEADER_ID}">
            ${createHeaderMarkup()}
        </div>
    `;

    container.dataset.headerInitialized = "true";

    initializeMobileNavigation(container);

    return true;
}


/* ============================================================
   8. AUTOMATIC INITIALIZATION
   ============================================================ */

function initializeHeader() {
    const containers = document.querySelectorAll(
        "[data-josjis-header]"
    );

    containers.forEach((container) => {
        renderHeader(container);
    });
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeHeader,
        { once: true }
    );
} else {
    initializeHeader();
}


/* ============================================================
   END OF APPLICATION HEADER
   ============================================================
 */

export default {
    renderHeader
};
