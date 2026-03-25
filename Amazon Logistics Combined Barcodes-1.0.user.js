// ==UserScript==
// @name        Amazon Logistics Combined Barcodes
// @namespace   http://tampermonkey.net/
// @version     1.0
// @description Combines Multiple Barcodes and Container ID Barcodes
// @author      baleksai
// @match       https://trans-logistics-eu.amazon.com/sortcenter/tantei*
// @grant       none
// @require     https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js
// ==/UserScript==

(function() {
    'use strict';

    // Konstanten für den ersten Teil (Multiple Barcodes)
    const SEARCH_TERMS = ['PACKAGE:', 'GAYLORD:', 'CART:', 'PALLET:', 'TRAILER:', 'BAG:'];

    // Barcode-Generatoren für beide Teile
    function createMultipleBarcode(id) {
        const canvas = document.createElement('canvas');
        try {
            JsBarcode(canvas, id, {
                format: "CODE128",
                width: 1.5,
                height: 80,
                displayValue: false,
                margin: 5,
                background: "#ffffff",
                lineColor: "#000000",
                fontSize: 12,
                textAlign: "center",
                textPosition: "bottom",
                textMargin: 2
            });
            return canvas;
        } catch (e) {
            console.error("Fehler beim Erstellen des Multiple Barcodes:", e);
            return null;
        }
    }

    function createContainerBarcode(containerId) {
        const canvas = document.createElement('canvas');
        canvas.style.marginLeft = '10px';
        canvas.style.verticalAlign = 'middle';
        canvas.style.height = '80px';
        canvas.style.width = '400px';

        try {
            JsBarcode(canvas, containerId, {
                format: "CODE128",
                width: 3,
                height: 80,
                displayValue: false,
                margin: 0,
                background: "#ffffff",
                lineColor: "#000000"
            });
            return canvas;
        } catch (e) {
            console.error("Fehler beim Erstellen des Container Barcodes:", e);
            return null;
        }
    }

    // Funktionen für Multiple Barcodes
    function findIds() {
        const results = [];
        SEARCH_TERMS.forEach(term => {
            const elements = document.evaluate(
                `//text()[contains(., '${term}')]`,
                document,
                null,
                XPathResult.ANY_TYPE,
                null
            );

            let element = elements.iterateNext();
            while (element) {
                const parentElement = element.parentElement;
                const text = parentElement.textContent;
                const match = text.match(new RegExp(`${term}\\s*([^\\s]+)`));
                if (match) {
                    results.push({
                        id: match[1],
                        element: parentElement,
                        type: term
                    });
                }
                element = elements.iterateNext();
            }
        });
        return results;
    }

    function addMultipleBarcodes() {
        const ids = findIds();
        ids.forEach(info => {
            const existingBarcode = info.element.querySelector(`.barcode-container-${info.type.replace(':', '')}`);
            if (existingBarcode) return;

            const barcodeCanvas = createMultipleBarcode(info.id);
            if (barcodeCanvas) {
                const container = document.createElement('div');
                container.className = `barcode-container-${info.type.replace(':', '')}`;
                container.style.cssText = `
                    display: inline-block;
                    margin-left: 10px;
                    vertical-align: middle;
                    padding: 2px;
                    background: white;
                `;
                container.appendChild(barcodeCanvas);
                info.element.appendChild(container);
            }
        });
    }

    // Funktion für Container Barcode
    function addContainerBarcode() {
        if (!document.body.textContent.includes('STACKING_AREA')) {
            return;
        }

        const rows = document.querySelectorAll('tr');
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 2 && cells[0].textContent.trim() === 'Container ID') {
                const containerId = cells[1].textContent.trim();

                if (!cells[1].querySelector('canvas')) {
                    const barcode = createContainerBarcode(containerId);
                    if (barcode) {
                        cells[1].appendChild(barcode);
                    }
                }
            }
        });
    }

    // Kombinierte Ausführungsfunktion
    function executeAllBarcodes() {
        addMultipleBarcodes();
        addContainerBarcode();
    }

    // Event Listener und Observer
    window.addEventListener('load', executeAllBarcodes);

    // URL-Änderungen überwachen
    let lastUrl = location.href;
    new MutationObserver(() => {
        const url = location.href;
        if (url !== lastUrl) {
            lastUrl = url;
            setTimeout(executeAllBarcodes, 500);
        }
    }).observe(document, {subtree: true, childList: true});

    // DOM-Änderungen überwachen
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.addedNodes.length) {
                setTimeout(executeAllBarcodes, 500);
            }
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Event Listener für dynamische Inhaltsänderungen
    document.addEventListener('click', () => {
        setTimeout(executeAllBarcodes, 500);
    });

    // Regelmäßige Überprüfung
    setInterval(executeAllBarcodes, 2000);
})();
