
const ExcelJS = require('exceljs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

// Label was found at Row 13, Col 8
// Let's scan a wide area around it: Row 5 to 20, Col 4 to 12
const scanRange = {
    startR: 4, endR: 20,
    startC: 4, endC: 15
};

async function debugBorders() {
    // console.log(`Loading...`);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    console.log(`\nBorder Map around Stand 24 Label (R13, C8):`);
    console.log(`Key: [T=Top, R=Right, B=Bottom, L=Left] (Values: .=none, t=thin, m=medium, T=thick)\n`);

    function s(border) {
        if (!border || !border.style || border.style === 'none') return '.';
        if (border.style === 'thin') return 't';
        if (border.style === 'medium') return 'm';
        if (border.style === 'thick') return 'T';
        return '?';
    }

    // Header
    let header = "    ";
    for (let c = scanRange.startC; c <= scanRange.endC; c++) {
        header += `  C${String(c).padEnd(2)}   `;
    }
    console.log(header);

    for (let r = scanRange.startR; r <= scanRange.endR; r++) {
        let rowStr = `R${String(r).padEnd(2)}: `;
        for (let c = scanRange.startC; c <= scanRange.endC; c++) {
            const cell = sheet.getCell(r, c);
            const borders = `[${s(cell.border?.top)}${s(cell.border?.right)}${s(cell.border?.bottom)}${s(cell.border?.left)}]`;

            // Highlight if contains Stand 24
            if (cell.value && String(cell.value).includes('24')) {
                rowStr += `*${borders}* `;
            } else {
                rowStr += ` ${borders}  `;
            }
        }
        console.log(rowStr);
    }
}

debugBorders().catch(console.error);
