
const ExcelJS = require('exceljs');
const path = require('path');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

// Target Cell F52
// F is 6th column
const targetRef = { col: 6, row: 52, label: 'F52' };

async function analyze() {
    console.log(`Loading ${filename}...`);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    if (!sheet) {
        console.error(`Sheet "${sheetName}" not found!`);
        return;
    }

    // 1. Find Stand 24
    const standRegex = /N°\s*24\b/i; // Exact match for 24
    let s24 = null;

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value && standRegex.test(String(cell.value))) {
                s24 = {
                    r: rowNumber,
                    c: colNumber,
                    val: cell.value,
                    address: cell.address
                };
            }
        });
    });

    if (!s24) {
        console.log("Stand 24 not found in the sheet.");
        return;
    }

    console.log(`Found Stand 24 at ${s24.address} (Row ${s24.r}, Col ${s24.c})`);

    // 2. Calculate Distance from F52
    // Rows diff
    const dRows = s24.r - targetRef.row;
    // Cols diff
    const dCols = s24.c - targetRef.col;

    // Distance in Meters (assuming 1 cell = 1 meter)
    console.log(`\nDistance from ${targetRef.label} (Row ${targetRef.row}, Col ${targetRef.col}):`);
    console.log(`Vertical Distance: ${Math.abs(dRows)} meters ${dRows < 0 ? 'Up' : 'Down'}`);
    console.log(`Horizontal Distance: ${Math.abs(dCols)} meters ${dCols < 0 ? 'Left' : 'Right'}`);
    console.log(`Vector: [${dCols}, ${dRows}]`);


    // 3. Calculate Dimensions (4-Way Expansion Logic)
    console.log(`\nCalculating Stand 24 Dimensions...`);

    function hasBorder(r, c, side) {
        const cell = sheet.getCell(r, c);
        if (!cell.border || !cell.border[side]) return false;
        const s = cell.border[side].style;
        return s && s !== 'none';
    }

    // Expand Right
    let rightC = s24.c;
    while (rightC < 100) {
        if (hasBorder(s24.r, rightC, 'right')) break;
        if (hasBorder(s24.r, rightC + 1, 'left')) break;
        rightC++;
    }

    // Expand Left
    let leftC = s24.c;
    while (leftC > 1) {
        if (hasBorder(s24.r, leftC, 'left')) break;
        if (hasBorder(s24.r, leftC - 1, 'right')) break;
        leftC--;
    }

    // Expand Down
    let bottomR = s24.r;
    while (bottomR < 200) {
        if (hasBorder(bottomR, s24.c, 'bottom')) break;
        if (hasBorder(bottomR + 1, s24.c, 'top')) break;
        bottomR++;
    }

    // Expand Up
    let topR = s24.r;
    while (topR > 1) {
        if (hasBorder(topR, s24.c, 'top')) break;
        if (hasBorder(topR - 1, s24.c, 'bottom')) break;
        topR--;
    }

    const width = rightC - leftC + 1;
    const height = bottomR - topR + 1;

    console.log(`Width: ${width} meters`);
    console.log(`Length: ${height} meters`);
    console.log(`Bounding Box: R${topR}C${leftC} to R${bottomR}C${rightC}`);

}

analyze().catch(err => console.error(err));
