
const ExcelJS = require('exceljs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

// Target Cell F52
const targetRef = { col: 6, row: 52, label: 'F52' };

async function analyze() {
    console.log(`Loading ${filename}...`);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    // 1. Find Label
    const standRegex = /N°\s*24\b/i;
    let labelCell = null;

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value && standRegex.test(String(cell.value))) {
                labelCell = { r: rowNumber, c: colNumber };
            }
        });
    });

    if (!labelCell) {
        console.log("Stand 24 label not found.");
        return;
    }
    console.log(`Found Label "N° 24" at Row ${labelCell.r}, Col ${labelCell.c}`);

    // 2. Scan for Box Boundaries (Solid Lines)
    function hasBorder(r, c, side) {
        const cell = sheet.getCell(r, c);
        if (!cell.border || !cell.border[side]) return false;
        const s = cell.border[side].style;
        return s && s !== 'none';
    }

    // Expand Left from Label
    let leftC = labelCell.c;
    while (leftC > 1) {
        // If current cell has left border -> This is the edge
        if (hasBorder(labelCell.r, leftC, 'left')) break;
        // If prev cell has right border -> Current is edge
        if (hasBorder(labelCell.r, leftC - 1, 'right')) break;
        leftC--;
    }

    // Expand Right from Label
    let rightC = labelCell.c;
    while (rightC < 100) {
        if (hasBorder(labelCell.r, rightC, 'right')) break;
        if (hasBorder(labelCell.r, rightC + 1, 'left')) break;
        rightC++;
    }

    // Expand Up from Label
    let topR = labelCell.r;
    while (topR > 1) {
        if (hasBorder(topR, labelCell.c, 'top')) break;
        if (hasBorder(topR - 1, labelCell.c, 'bottom')) break;
        topR--;
    }

    // Expand Down from Label
    let bottomR = labelCell.r;
    while (bottomR < 200) {
        if (hasBorder(bottomR, labelCell.c, 'bottom')) break;
        if (hasBorder(bottomR + 1, labelCell.c, 'top')) break;
        bottomR++;
    }

    // 3. Define Box
    const box = {
        top: topR,
        bottom: bottomR,
        left: leftC,
        right: rightC,
        width: rightC - leftC + 1,
        length: bottomR - topR + 1
    };

    console.log(`\nBox Detected via Solid Lines:`);
    console.log(`Top-Left: Row ${box.top}, Col ${box.left}`);
    console.log(`Bottom-Right: Row ${box.bottom}, Col ${box.right}`);
    console.log(`Dimensions: ${box.width} meters Wide x ${box.length} meters Long`);

    // 4. Calculate Distance from F52 to Top-Left of Box
    const dRows = targetRef.row - box.top; // F52 row - Box top
    const dCols = targetRef.col - box.left; // F52 col - Box left

    console.log(`\nDistance from ${targetRef.label} (Row ${targetRef.row}, Col ${targetRef.col}) to Stand Top-Left (Row ${box.top}, Col ${box.left}):`);
    console.log(`Vertical Gap: ${dRows} meters (F52 is below Stand Start)`);
    console.log(`Horizontal Gap: ${dCols} meters (F52 is right of Stand Start)`);

    if (dCols === 0 && dRows > 0) {
        console.log(`CONCLUSION: Stand 24 starts EXACTLY ${dRows} meters vertically above cell F52.`);
    }
}

analyze().catch(console.error);
