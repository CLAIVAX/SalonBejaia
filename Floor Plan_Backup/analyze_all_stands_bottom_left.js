
const ExcelJS = require('exceljs');
const fs = require('fs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';
const targetRef = { col: 6, row: 52, label: 'F52' };

async function analyzeAll() {
    console.log(`Loading ${filename}...`);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    // 1. Find All Stand Labels
    const standRegex = /N°\s*(\d+)\b/i;
    const stands = [];

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value && standRegex.test(String(cell.value))) {
                const match = String(cell.value).match(standRegex);
                const id = match[1];
                stands.push({ id, r: rowNumber, c: colNumber });
            }
        });
    });

    console.log(`Found ${stands.length} stands. Processing...`);

    // 2. Helper: Border Detection
    function hasBorder(r, c, side) {
        const cell = sheet.getCell(r, c);
        if (!cell.border || !cell.border[side]) return false;
        return cell.border[side].style && cell.border[side].style !== 'none';
    }

    const results = [];

    // 3. Process each stand
    for (const stand of stands) {
        let { r, c, id } = stand;

        // Expand to find boundaries (Solid Lines)
        let leftC = c, rightC = c;
        while (leftC > 1 && !hasBorder(r, leftC, 'left') && !hasBorder(r, leftC - 1, 'right')) leftC--;
        while (rightC < 100 && !hasBorder(r, rightC, 'right') && !hasBorder(r, rightC + 1, 'left')) rightC++;

        let topR = r, bottomR = r;
        while (topR > 1 && !hasBorder(topR, c, 'top') && !hasBorder(topR - 1, c, 'bottom')) topR--;
        while (bottomR < 200 && !hasBorder(bottomR, c, 'bottom') && !hasBorder(bottomR + 1, c, 'top')) bottomR++;

        const width = rightC - leftC + 1;
        const length = bottomR - topR + 1;
        const bottomLeft = { r: bottomR, c: leftC };

        // Distance from F52 to Bottom-Left
        const dRows = bottomLeft.r - targetRef.row;
        const dCols = bottomLeft.c - targetRef.col;

        results.push({
            id: parseInt(id),
            width,
            length,
            bottomLeftAddr: sheet.getCell(bottomLeft.r, bottomLeft.c).address,
            vDist: dRows,
            hDist: dCols
        });
    }

    // 4. Sort and Export
    results.sort((a, b) => a.id - b.id);

    const header = "Stand ID,Width (m),Length (m),Bottom-Left Cell,Vertical Dist from F52 (m),Horizontal Dist from F52 (m)\n";
    let csv = header;

    results.forEach(res => {
        csv += `${res.id},${res.width},${res.length},${res.bottomLeftAddr},${res.vDist},${res.hDist}\n`;
    });

    fs.writeFileSync('all_stands_metrics_final.csv', csv);
    console.log(`Successfully processed ${results.length} stands and saved to all_stands_metrics_final.csv`);
}

analyzeAll().catch(console.error);
