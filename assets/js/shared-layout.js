/**
 * ============================================================
 * Project: josjis-app
 * File: assets/js/shared-layout.js
 * Description: Mounts the shared JosJis header and footer.
 * ============================================================
 */

import {
    configReady,
    getConfig
} from "https://code.josjis.dev/config/config-loader.js";

import {
    mountHeader
} from "https://code.josjis.dev/components/header.js";

import {
    mountFooter
} from "https://code.josjis.dev/components/footer.js";

function getRequiredTarget(selector) {
    const target = document.querySelector(selector);

    if (!target) {
        throw new Error("Required shared layout target is missing: " + selector);
    }

    return target;
}

function validateConfig(config) {
    const app = config?.app;
    const requiredUrls = [
        "websiteUrl",
        "appUrl",
        "stakingUrl",
        "liquidityUrl",
        "docsUrl"
    ];

    for (const key of requiredUrls) {
        if (typeof app?.[key] !== "string" || !app[key].trim()) {
            throw new Error("Missing central application URL: app." + key);
        }
    }

    return app;
}

async function initializeSharedLayout() {
    await configReady;

    const config = getConfig();
    const app = validateConfig(config);
    const network = config.network;

    if (
        !network ||
        typeof network.name !== "string" ||
        !Number.isSafeInteger(network.chainId) ||
        typeof network.nativeCurrency?.symbol !== "string"
    ) {
        throw new Error("Central network configuration is incomplete.");
    }

    const configuredValues = {
        "network.name": network.name,
        "network.chainId": network.chainId,
        "network.nativeCurrency.symbol": network.nativeCurrency.symbol
    };

    document.querySelectorAll("[data-josjis-config]").forEach(element => {
        const value = configuredValues[element.dataset.josjisConfig];

        if (value !== undefined && value !== null) {
            element.textContent = String(value);
        }
    });

    const headerTarget = getRequiredTarget("[data-josjis-header]");
    const footerTarget = getRequiredTarget("[data-josjis-app-footer]");

    mountHeader(headerTarget, {
        mode: "app"
    });

    mountFooter(footerTarget, {
        brandLabel: "josjis",
        description: app.description || "",
        links: [
            {
                label: "Dashboard",
                href: new URL("dashboard.html", app.appUrl).href
            },
            {
                label: "My Assets",
                href: new URL("my-assets.html", app.appUrl).href
            },
            {
                label: "Official Website",
                href: app.websiteUrl,
                external: true
            },
            {
                label: "Documentation",
                href: app.docsUrl,
                external: true
            }
        ]
    });

    document.documentElement.dataset.josjisLayoutReady = "true";
}

initializeSharedLayout().catch(error => {
    console.error("[josjis-app] Shared layout initialization failed:", error);
    document.documentElement.dataset.josjisLayoutReady = "false";
});
