import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UNIT_PRICE, EVENT_NAME, TVA_RATE } from './constants';

const loadImage = (src) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous"; // Important for local dev/cors
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = (e) => reject(e);
    });
};

const formatCurrency = (amount) => {
    return amount.toLocaleString('fr-FR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        useGrouping: true
    }).replace(/\s/g, ' ') + ' DA';
};

// Simple Number to Words converter for expected ranges (up to 999 999)
const ONES = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
const TEENS = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const TENS = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix'];

const numberToFrench = (num) => {
    if (num === 0) return 'zéro';

    // Helper to convert numbers < 1000
    const convertChunk = (n) => {
        if (n === 0) return '';
        if (n < 10) return ONES[n];
        if (n < 20) return TEENS[n - 10];
        if (n < 100) {
            const tens = Math.floor(n / 10);
            const units = n % 10;
            let str = '';

            if (tens === 7) { str = 'soixante-' + (units === 1 ? 'et-onze' : TEENS[units]); }
            else if (tens === 9) { str = 'quatre-vingt-' + (units === 0 ? 'dix' : TEENS[units]); }
            else if (tens === 8) { str = 'quatre-vingt' + (units === 0 ? 's' : '-' + ONES[units]); }
            else { str = TENS[tens] + (units === 1 && tens !== 8 ? '-et-un' : (units > 0 ? '-' + ONES[units] : '')); }

            return str;
        }
        // Hundreds
        const hundreds = Math.floor(n / 100);
        const remainder = n % 100;
        let str = (hundreds === 1 ? 'cent' : ONES[hundreds] + ' cent');
        if (hundreds > 1 && remainder === 0) str += 's';
        if (remainder > 0) str += ' ' + convertChunk(remainder);
        return str;
    };

    // Thousands handling
    if (num >= 1000) {
        const thousands = Math.floor(num / 1000);
        const remainder = num % 1000;
        let str = (thousands === 1 ? 'mille' : convertChunk(thousands) + ' mille');
        if (remainder > 0) str += ' ' + convertChunk(remainder);
        return str;
    }
    return convertChunk(num);
};

export const generateReceipt = async (data, referenceId) => {
    try {
        console.log("Starting PDF Generation...", data);
        const doc = new jsPDF();

        // Determine type and calculations
        const isExhibition = data.eventType === 'exhibition' || data.formula; // fallback check

        let totalHT, tvaAmount, totalTTC, tableBody;

        if (isExhibition) {
            // Exhibition Calculations
            const INSCRIPTION_FEE = 15000;
            const PRICE_NU = 7000;
            const PRICE_AMENAGE = 9500;

            const pricePerM2 = data.formula === 'amenage' ? PRICE_AMENAGE : PRICE_NU;
            const standSize = typeof data.standSize === 'number' ? data.standSize : 0;
            const standCost = standSize * pricePerM2;

            totalHT = INSCRIPTION_FEE + standCost;
            tvaAmount = totalHT * 0.19; // 19% TVA for Exhibition? Check RecapStep (yes 0.19)
            // But verify: Training uses 0.09 (9%) in SummaryCard/pdfGenerator? 
            // pdfGenerator line 174 says "TVA (9%)". RecapStep says "TVA (19%)". 
            // So we must use correct rate per event.

            totalTTC = totalHT + tvaAmount;

            const formulaLabel = data.formula === 'amenage' ? 'Stand Aménagé' : 'Stand Nu';

            tableBody = [
                [
                    "Frais d'inscription",
                    "1",
                    formatCurrency(INSCRIPTION_FEE),
                    formatCurrency(INSCRIPTION_FEE)
                ],
                [
                    `Location ${formulaLabel}`,
                    `${standSize} m²`,
                    formatCurrency(pricePerM2),
                    formatCurrency(standCost)
                ],
                // Spacing row
                [],
                [
                    { content: 'Total HT', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
                    { content: formatCurrency(totalHT), styles: { fontStyle: 'bold', textColor: [0, 0, 0] } }
                ],
                [
                    { content: 'TVA (19%)', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
                    { content: formatCurrency(tvaAmount), styles: { fontStyle: 'bold', textColor: [0, 0, 0] } }
                ],
                [
                    { content: 'Total TTC', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold', fontSize: 11 } },
                    { content: formatCurrency(totalTTC), styles: { fontStyle: 'bold', fontSize: 11, textColor: [0, 0, 0] } }
                ]
            ];

        } else {
            // Training Calculations (Original)
            totalHT = (data.participants || 0) * UNIT_PRICE;
            tvaAmount = totalHT * TVA_RATE; // Ensure this constant is correct (usually 0.09 for events?)
            totalTTC = totalHT + tvaAmount;

            tableBody = [
                [
                    EVENT_NAME,
                    data.participants,
                    formatCurrency(UNIT_PRICE),
                    formatCurrency(totalHT)
                ],
                // Spacing row
                [],
                [
                    { content: 'Total HT', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
                    { content: formatCurrency(totalHT), styles: { fontStyle: 'bold', textColor: [0, 0, 0] } }
                ],
                [
                    { content: 'TVA (9%)', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
                    { content: formatCurrency(tvaAmount), styles: { fontStyle: 'bold', textColor: [0, 0, 0] } }
                ],
                [
                    { content: 'Total TTC', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold', fontSize: 11 } },
                    { content: formatCurrency(totalTTC), styles: { fontStyle: 'bold', fontSize: 11, textColor: [0, 0, 0] } }
                ]
            ];
        }


        // --- Header ---
        // Load logo first to ensure it's available (or fails gracefully)
        try {
            console.log("Loading logo...");
            const logoImg = await loadImage('/Logo.png');
            console.log("Logo loaded successfully");
            const logoWidth = 25;
            const logoHeight = (logoImg.height * logoWidth) / logoImg.width;
            doc.addImage(logoImg, 'PNG', 15, 10, logoWidth, logoHeight); // Adjusted Y to 10
        } catch (e) {
            console.warn("Logo load failed", e);
        }

        // Official Header Text (Centered)
        const centerX = 105;
        let currentY = 12;

        // Line 1: République...
        doc.setFontSize(10); // Slightly larger
        doc.setFont("helvetica", "bold"); // Matches official style often found
        doc.setTextColor(0, 0, 0); // Black as per image
        doc.text("République Algérienne Démocratique et Populaire", centerX, currentY, { align: "center" });

        // Line 2: Ministère...
        currentY += 6;
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("Ministère du Commerce Intérieur et de la Régulation du Marché National", centerX, currentY, { align: "center" });

        // Line 3: Chambre Algérienne...
        currentY += 5;
        doc.text("Chambre Algérienne du Commerce et d'Industrie", centerX, currentY, { align: "center" });

        // Line 4: Chambre de Wilaya...
        currentY += 5;
        doc.setFontSize(9); // Detailed entity slightly larger
        doc.text("Chambre de Wilaya Soummam-Bejaia", centerX, currentY, { align: "center" });


        // --- Document Title & Info ---
        doc.setFontSize(18);
        doc.setTextColor(0, 0, 0);
        doc.setFont("helvetica", "bold");
        // Adjusted Y down to 65 to avoid overlap
        doc.text("FACTURE PROFORMA", centerX, 65, { align: "center" });

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        const date = new Date().toLocaleDateString('fr-FR');
        // Adjusted Date/Ref Y down to 45/50
        doc.text(`Date: ${date}`, 195, 45, { align: "right" });
        doc.text(`Réf: ${referenceId}`, 195, 50, { align: "right" });

        // --- Client Details (Box) ---
        // Adjusted Client Box Y down to 75
        const clientBoxY = 75;
        doc.setDrawColor(200, 200, 200);
        doc.roundedRect(15, clientBoxY, 180, 45, 3, 3);

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(60, 60, 60);
        doc.text("Informations Client :", 20, clientBoxY + 7);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);

        doc.text(`Raison Sociale : ${data.raisonSociale || ''}`, 20, clientBoxY + 15);
        doc.text(`Responsable : ${data.nomResponsable || ''}`, 20, clientBoxY + 21);
        doc.text(`Adresse : ${data.adresse || ''}, ${data.wilaya || ''}`, 20, clientBoxY + 27);

        doc.text(`NIF : ${data.nif || '-'}`, 110, clientBoxY + 15);
        doc.text(`RC : ${data.rc || '-'}`, 110, clientBoxY + 21);
        doc.text(`Tel : ${data.telephone || '-'}`, 110, clientBoxY + 27);

        // --- Table ---
        // Adjusted Table Start Y down to 130
        const tableStartY = 130;

        autoTable(doc, {
            startY: tableStartY,
            head: [['Désignation', 'Quantité', 'Prix Unitaire HT', 'Montant HT']],
            body: tableBody,
            theme: 'grid',
            headStyles: {
                fillColor: [0, 104, 55],
                textColor: 255,
                fontStyle: 'bold',
                halign: 'center'
            },
            styles: {
                fontSize: 10,
                cellPadding: 3,
                valign: 'middle'
            },
            columnStyles: {
                0: { cellWidth: 70 },
                1: { cellWidth: 25, halign: 'center' },
                2: { cellWidth: 45, halign: 'right' },
                3: { cellWidth: 45, halign: 'right' }
            }
        });

        // --- Footer ---
        const pageHeight = doc.internal.pageSize.height;
        doc.setFontSize(10);
        doc.setTextColor(50, 50, 50);
        const footerStartY = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY + 15 : tableStartY + 60;

        doc.text("Arrêté la présente facture proforma à la somme de :", 15, footerStartY);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 0, 0);

        // Convert total TTC to specific word string
        const wordString = numberToFrench(Math.round(totalTTC));
        const finalWordString = wordString.charAt(0).toUpperCase() + wordString.slice(1);
        doc.text(`${finalWordString} Dinars Algériens`, 15, footerStartY + 7);

        // NB Section - 3 lines (~20-25 units) down
        const nbStartY = footerStartY + 25;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text("NB: Cette facture proforma est valable 30 jours.", 15, nbStartY);

        // Final Footer Contact Specs
        doc.setFontSize(8);
        doc.setTextColor(0, 0, 0);
        const footerText = "Tél : 034 12 98 01 / Fax : 034 12 98 00 / Mob : 0670 12 69 81/ Email : ccisoummam06@gmail.com adresse : Rue de la Liberté Bejaia 06000";
        doc.text(footerText, 105, pageHeight - 10, { align: "center" });

        // Save - Manual Blob Method for Robustness
        console.log("Saving PDF via Blob...");
        const fileName = `Facture_Proforma_CCISB_${(data.raisonSociale || 'client').replace(/[^a-z0-9]/gi, '_')}.pdf`;

        const blob = doc.output('blob');
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        console.log("PDF Saved successfully as:", fileName);
    } catch (err) {
        console.error("CRITICAL ERROR generating PDF:", err);
        alert("Erreur lors de la génération du PDF. Veuillez consulter la console.");
    }
};
