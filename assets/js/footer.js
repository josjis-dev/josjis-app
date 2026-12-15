
/**
 * ============================================================
 * PROJECT: JOSJIS APP
 * MODULE: APPLICATION FOOTER
 * FILE: assets/js/footer.js
 * ============================================================
 *
 * PURPOSE:
 * Provides the shared footer component for JosJis App.
 *
 * RESPONSIBILITIES:
 * 1. Load public information from the central configuration.
 * 2. Display JosJis application branding.
 * 3. Display application navigation links.
 * 4. Display official community links.
 * 5. Display the official JJS token contract address.
 * 6. Display blockchain network information.
 * 7. Load local application layout styles.
 * 8. Prevent duplicate footer initialization.
 *
 * ARCHITECTURE:
 * - Independent from JosJis Core Modules.
 * - Uses the centralized public configuration.
 * - Designed for the app.josjis.dev domain.
 * - Supports automatic and manual initialization.
 *
 * ============================================================
 */

// ============================================================
// 1. CENTRAL SETTINGS
// ============================================================

const CONFIG_URL =
    "https://josjis.dev/config/app-config.json";

const SHARED_STYLE_URL =
    new URL("../css/shared-layout.css", import.meta.url).href;

const FOOTER_ID =
    "josjis-app-footer";

const STYLE_ID =
    "josjis-app-layout-style";


// ============================================================
// 2. CONFIGURATION LOADER
// ============================================================

let configPromise = null;

/**
 * Load the centralized application configuration.
 *
 * @returns {Promise<Object>}
 */
async function loadCentralConfig() {

    if (configPromise) {
        return configPromise;
    }

    configPromise = (async () => {

        const response = await fetch(CONFIG_URL, {
            method: "GET",
            cache: "no-cache",
            headers: {
                Accept: "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                `Configuration request failed: ${response.status}`
            );
        }

        const config = await response.json();

        validateConfiguration(config);

        return config;

    })();

    try {

        return await configPromise;

    } catch (error) {

        configPromise = null;

        throw error;

    }

}


// ============================================================
// 3. CONFIGURATION VALIDATION
// ============================================================

/**
 * Validate required public configuration values.
 *
 * @param {Object} config
 * @returns {boolean}
 */
function validateConfiguration(config) {

    const requiredValues = [

        config?.app?.name,

        config?.app?.tagline,

        config?.app?.websiteUrl,

        config?.network?.name,

        config?.network?.explorer?.baseUrl,

        config?.contracts?.JJS_TOKEN,

        config?.social?.x,

        config?.social?.telegram,

        config?.social?.tiktok

    ];

    if (
        requiredValues.some(
            value =>
                typeof value !== "string" ||
                value.trim() === ""
        )
    ) {

        throw new Error(
            "Central application configuration is incomplete."
        );

    }

    validateHttpURL(config.app.websiteUrl);

    validateHttpURL(
        config.network.explorer.baseUrl
    );

    validateHttpURL(config.social.x);

    validateHttpURL(config.social.telegram);

    validateHttpURL(config.social.tiktok);

    if (
        !/^0x[a-fA-F0-9]{40}$/.test(
            config.contracts.JJS_TOKEN
        )
    ) {

        throw new Error(
            "Invalid JJS token contract address."
        );

    }

    return true;

}


// ============================================================
// 4. URL VALIDATION
// ============================================================

/**
 * Validate an HTTP or HTTPS URL.
 *
 * @param {string} value
 * @returns {URL}
 */
function validateHttpURL(value) {

    let url;

    try {

        url = new URL(value);

    } catch {

        throw new Error(
            "Invalid URL in central configuration."
        );

    }

    if (
        url.protocol !== "https:" &&
        url.protocol !== "http:"
    ) {

        throw new Error(
            "Only HTTP and HTTPS URLs are supported."
        );

    }

    return url;

}


// ============================================================
// 5. HTML ESCAPE HELPER
// ============================================================

/**
 * Escape HTML special characters.
 *
 * @param {*} value
 * @returns {string}
 */
function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"

        })[character]
    );

}


// ============================================================
// 6. URL HELPERS
// ============================================================

/**
 * Generate an application URL.
 *
 * @param {string} path
 * @returns {string}
 */
function createAppURL(path = "") {

    return new URL(
        path,
        `${window.location.origin}/`
    ).href;

}


/**
 * Generate a main website URL.
 *
 * @param {string} websiteURL
 * @param {string} path
 * @returns {string}
 */
function createWebsiteURL(websiteURL, path = "") {

    const baseURL = websiteURL.endsWith("/")
        ? websiteURL
        : `${websiteURL}/`;

    return new URL(path, baseURL).href;

}


/**
 * Generate a token explorer URL.
 *
 * @param {string} explorerURL
 * @param {string} contractAddress
 * @returns {string}
 */
function createContractURL(explorerURL, contractAddress) {

    const baseURL = explorerURL.endsWith("/")
        ? explorerURL
        : `${explorerURL}/`;

    return new URL(
        `token/${encodeURIComponent(contractAddress)}`,
        baseURL
    ).href;

}


// ============================================================
// 7. SHARED STYLE LOADER
// ============================================================

/**
 * Load local application layout styles.
 *
 * @returns {Promise<void>}
 */
async function loadSharedStyles() {

    const existingStyle =
        document.getElementById(STYLE_ID);

    if (existingStyle) {

        if (existingStyle.sheet) {
            return;
        }

        await new Promise((resolve, reject) => {

            existingStyle.addEventListener(
                "load",
                resolve,
                { once: true }
            );

            existingStyle.addEventListener(
                "error",
                () => reject(
                    new Error(
                        "Application layout stylesheet failed to load."
                    )
                ),
                { once: true }
            );

        });

        return;

    }

    const stylesheet =
        document.createElement("link");

    stylesheet.id = STYLE_ID;

    stylesheet.rel = "stylesheet";

    stylesheet.href = SHARED_STYLE_URL;

    const loadingPromise =
        new Promise((resolve, reject) => {

            stylesheet.onload = resolve;

            stylesheet.onerror = () => {

                stylesheet.remove();

                reject(
                    new Error(
                        "Unable to load application layout stylesheet."
                    )
                );

            };

        });

    document.head.appendChild(stylesheet);

    await loadingPromise;

}


// ============================================================
// 8. FOOTER HTML GENERATOR
// ============================================================

/**
 * Generate the JosJis App footer markup.
 *
 * @param {Object} config
 * @returns {string}
 */
function generateFooterHTML(config) {

    const app = config.app;

    const network = config.network;

    const social = config.social;

    const contractAddress =
        config.contracts.JJS_TOKEN;

    const websiteURL =
        app.websiteUrl;

    const explorerURL =
        network.explorer.baseUrl;

    const appURL = path =>
        createAppURL(path);

    const websitePageURL = path =>
        createWebsiteURL(websiteURL, path);

    const contractURL =
        createContractURL(
            explorerURL,
            contractAddress
        );

    const currentYear =
        new Date().getFullYear();

    return `

        <footer class="site-footer">

            <div class="footer-content">

                <!-- BRAND -->

                <div class="footer-brand">

                    <h3>
                        ${escapeHTML(app.name)} App
                    </h3>

                    <p>
                        ${escapeHTML(app.tagline)}
                    </p>

                    <p class="footer-description">

                        The official application platform
                        of the JosJis ecosystem, built to provide
                        access to wallet-connected features
                        and blockchain applications.

                    </p>

                </div>


                <!-- APPLICATION -->

                <div class="footer-links">

                    <h4>Application</h4>

                    <a href="${escapeHTML(appURL(""))}">
                        App Home
                    </a>

                    <a href="${escapeHTML(appURL("member/"))}">
                        Member Area
                    </a>

                    <a href="${escapeHTML(appURL("dashboard.html"))}">
                        Dashboard
                    </a>

                    <a href="${escapeHTML(appURL("member/my-assets/"))}">
                        My Assets
                    </a>

                </div>


                <!-- ECOSYSTEM -->

                <div class="footer-links">

                    <h4>Ecosystem</h4>

                    <a
                        href="${escapeHTML(websitePageURL(""))}"
                        target="_blank"
                        rel="noopener noreferrer">

                        Official Website

                    </a>

                    <a
                        href="${escapeHTML(websitePageURL("tokenomics.html"))}"
                        target="_blank"
                        rel="noopener noreferrer">

                        Tokenomics

                    </a>

                    <a
                        href="${escapeHTML(websitePageURL("roadmap.html"))}"
                        target="_blank"
                        rel="noopener noreferrer">

                        Roadmap

                    </a>

                </div>


                <!-- COMMUNITY -->

                <div class="footer-social">

                    <h4>Community</h4>

                    <a
                        href="${escapeHTML(social.x)}"
                        target="_blank"
                        rel="noopener noreferrer">

                        X (Twitter)

                    </a>

                    <a
                        href="${escapeHTML(social.telegram)}"
                        target="_blank"
                        rel="noopener noreferrer">

                        Telegram

                    </a>

                    <a
                        href="${escapeHTML(social.tiktok)}"
                        target="_blank"
                        rel="noopener noreferrer">

                        TikTok

                    </a>

                </div>

            </div>


            <!-- OFFICIAL CONTRACT -->

            <div class="footer-contract">

                <h4>Official JJS Contract</h4>

                <p>
                    Network: ${escapeHTML(network.name)}
                </p>

                <div class="contract-address">

                    <a
                        href="${escapeHTML(contractURL)}"
                        target="_blank"
                        rel="noopener noreferrer">

                        ${escapeHTML(contractAddress)}

                    </a>

                </div>

                <p class="footer-contract-note">

                    Always verify the official contract address
                    before interacting with JJS.

                </p>

            </div>


            <!-- FOOTER BOTTOM -->

            <div class="footer-bottom">

                <p>

                    &copy; ${currentYear}

                    ${escapeHTML(app.name)}.

                    All rights reserved.

                </p>

                <p>
                    Built for the community.
                </p>

            </div>

        </footer>

    `;

}


// ============================================================
// 9. FOOTER RENDERER
// ============================================================

/**
 * Render the application footer into a target container.
 *
 * @param {string|Element} target
 * @returns {Promise<Element>}
 */
export async function renderFooter(target = "body") {

    const existingFooter =
        document.getElementById(FOOTER_ID);

    if (existingFooter) {
        return existingFooter;
    }

    try {

        const container =
            typeof target === "string"
                ? document.querySelector(target)
                : target;

        if (
            !container ||
            !container.appendChild
        ) {

            throw new Error(
                "Footer target container was not found."
            );

        }

        const config =
            await loadCentralConfig();

        await loadSharedStyles();

        const existingAfterLoad =
            document.getElementById(FOOTER_ID);

        if (existingAfterLoad) {
            return existingAfterLoad;
        }

        const wrapper =
            document.createElement("div");

        wrapper.id = FOOTER_ID;

        wrapper.innerHTML =
            generateFooterHTML(config);

        container.appendChild(wrapper);

        return wrapper;

    } catch (error) {

        console.error(
            "[JosJis App Footer] Initialization failed:",
            error
        );

        throw error;

    }

}


// ============================================================
// 10. AUTOMATIC INITIALIZATION
// ============================================================

/**
 * Automatically render the footer when the page
 * contains a data-josjis-footer target.
 */
async function initializeAutomaticFooter() {

    const target =
        document.querySelector(
            "[data-josjis-footer]"
        );

    if (!target) {
        return;
    }

    try {

        await renderFooter(target);

    } catch (error) {

        console.error(
            "[JosJis App Footer] Automatic initialization failed:",
            error
        );

    }

}


if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeAutomaticFooter,
        { once: true }
    );

} else {

    initializeAutomaticFooter();

}


// ============================================================
// 11. DEFAULT EXPORT
// ============================================================

export default {
    renderFooter
};
