
const ExcelJS = require('exceljs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';
const targetRef = { col: 6, row: 52, label: 'F52' };

async function analyze() {
    console.log(`Loading ${filename}...`);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    // 1. Find Stand 46 Label
    const standRegex = /N°\s*46\b/i;
    let labelCell = null;

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value && standRegex.test(String(cell.value))) {
                labelCell = { r: rowNumber, c: colNumber };
            }
        });
    });

    if (!labelCell) {
        console.log("Stand 46 not found.");
        return;
    }
    console.log(`Found Label "N° 46" at Row ${labelCell.r}, Col ${labelCell.c}`);

    // 2. Find Box Boundaries
    function hasBorder(r, c, side) {
        const cell = sheet.getCell(r, c);
        if (!cell.border || !cell.border[side]) return false;
        return cell.border[side].style && cell.border[side].style !== 'none';
    }

    // Expand to find boundaries
    let leftC = labelCell.c, rightC = labelCell.c;
    while (leftC > 1 && !hasBorder(labelCell.r, leftC, 'left') && !hasBorder(labelCell.r, leftC - 1, 'right')) leftC--;
    while (rightC < 100 && !hasBorder(labelCell.r, rightC, 'right') && !hasBorder(labelCell.r, rightC + 1, 'left')) rightC++;

    let topR = labelCell.r, bottomR = labelCell.r;
    while (topR > 1 && !hasBorder(topR, labelCell.c, 'top') && !hasBorder(topR - 1, labelCell.c, 'bottom')) topR--;
    while (bottomR < 200 && !hasBorder(bottomR, labelCell.c, 'bottom') && !hasBorder(bottomR + 1, labelCell.c, 'top')) bottomR++;

    const width = rightC - leftC + 1;
    const length = bottomR - topR + 1;

    // Bottom-Left Corner
    const bottomLeft = { r: bottomR, c: leftC };

    console.log(`\nStand 46 Bounding Box:`);
    console.log(`  Top-Left: R${topR}C${leftC}`);
    console.log(`  Bottom-Right: R${bottomR}C${rightC}`);
    console.log(`  Bottom-Left (START): R${bottomLeft.r}C${bottomLeft.c}`);
    console.log(`\nDimensions:`);
    console.log(`  Width: ${width} meters`);
    console.log(`  Length: ${length} meters`);

    // Distance from F52 to Bottom-Left
    const dRows = bottomLeft.r - targetRef.row;
    const dCols = bottomLeft.c - targetRef.col;

    console.log(`\nDistance from ${targetRef.label} (R${targetRef.row}C${targetRef.col}) to Stand Start (Bottom-Left R${bottomLeft.r}C${bottomLeft.c}):`);
    console.log(`  Vertical: ${Math.abs(dRows)} meters ${dRows < 0 ? 'Up' : 'Down'}`);
    console.log(`  Horizontal: ${Math.abs(dCols)} meters ${dCols < 0 ? 'Left' : 'Right'}`);
}

analyze().catch(console.error);
