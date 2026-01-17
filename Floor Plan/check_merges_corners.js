
const ExcelJS = require('exceljs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

async function checkCorners() {
    console.log(`Loading ${filename}...`);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    // Detected Box: R4 C6 to R13 C9
    const corners = [
        { r: 4, c: 6, label: "Top-Left" },
        { r: 4, c: 9, label: "Top-Right" },
        { r: 13, c: 6, label: "Bottom-Left" },
        { r: 13, c: 9, label: "Bottom-Right" }
    ];

    console.log("\nChecking Corners for Merges:");
    corners.forEach(p => {
        const cell = sheet.getCell(p.r, p.c);
        if (cell.isMerged) {
            console.log(`[${p.label}] ${cell.address} is Merged! Master: ${cell.master.address}`);
        } else {
            console.log(`[${p.label}] ${cell.address} is NOT Merged.`);
        }
    });

    // Check Hidden Rows/Cols
    console.log("\nChecking for Hidden Rows (4 to 52):");
    let hiddenRows = 0;
    for (let r = 4; r <= 52; r++) {
        const row = sheet.getRow(r);
        if (row.hidden) {
            hiddenRows++;
            // console.log(`Row ${r} is hidden`);
        }
    }
    console.log(`Total Hidden Rows between R4 and R52: ${hiddenRows}`);

    console.log("\nChecking for Hidden Cols (6 to 9):");
    let hiddenCols = 0;
    for (let c = 6; c <= 9; c++) {
        const col = sheet.getColumn(c);
        if (col.hidden) {
            hiddenCols++;
        }
    }
    console.log(`Total Hidden Cols between C6 and C9: ${hiddenCols}`);

    // Adjusted Distance
    const rawDist = 52 - 13;
    const adjDist = rawDist - hiddenRows; // Assuming hidden rows don't count? 
    // Usually hidden rows are NOT counted in "meters" if visual map.
    // But if grid is strict, they count.
    // However, if hiddenRows is 0, then irrelevant.
}

checkCorners().catch(console.error);
