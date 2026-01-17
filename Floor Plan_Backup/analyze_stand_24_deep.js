
const ExcelJS = require('exceljs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

// Target Cell F52
const targetRef = { col: 6, row: 52, label: 'F52' };

async function deepAnalyze() {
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
                labelCell = { r: rowNumber, c: colNumber, model: cell };
            }
        });
    });

    if (!labelCell) {
        console.log("Stand 24 label not found.");
        return;
    }
    console.log(`\nFound Label "N° 24" at Row ${labelCell.r}, Col ${labelCell.c}`);

    // 2. Check for Merged Cells at Label
    const address = sheet.getCell(labelCell.r, labelCell.c).address;
    const isMerged = sheet.getCell(labelCell.r, labelCell.c).isMerged;
    console.log(`Is Label Cell Merged? ${isMerged}`);

    // Iterate all merges to see if any contain our label
    // (This works even if label is not top-left of merge)
    let myMerge = null;
    if (Object.keys(sheet._merges).length > 0) {
        // ExcelJS _merges is internal, let's look at the model if possible or use logical check
        // Or simpler: get master
        const master = sheet.getCell(labelCell.r, labelCell.c).master;
        if (master.address !== address) {
            console.log(`Label is part of a merge controlled by ${master.address}`);
        }

        // Scan merged cells manually to find dimensions
        // ExcelJS parses merges into sheet.model.merges usually or we can iterate
        // Simpler: Check surrounding cells master
    }

    // 3. Robust Border Scan (ignoring 'thin' if 'medium' exists further out?)
    // Let's print the 'Outer Hull' by scanning until we hit a 'medium' or 'thick' border, 
    // OR we hit a cell with text that is NOT empty (neighboring stand).

    console.log("\nScanning for Outer Limits (Solid/Thick Borders or Text Collision)...");

    function isObstacle(r, c) {
        const cell = sheet.getCell(r, c);
        // Border Block?
        // if (hasThickBorder(cell)) return true; // Complex logic
        // Value Block?
        if (cell.value && String(cell.value).trim() !== '' && !String(cell.value).includes('24')) {
            return `Text: "${cell.value}"`;
        }
        return false;
    }

    // Expand Down
    let bottomR = labelCell.r;
    while (bottomR < 100) {
        const next = sheet.getCell(bottomR + 1, labelCell.c);

        // Check if current row has bottom border
        const curr = sheet.getCell(bottomR, labelCell.c);
        if (curr.border && curr.border.bottom && curr.border.bottom.style !== 'none') {
            console.log(`Found Bottom Border at R${bottomR}: ${curr.border.bottom.style}`);
            // Check if it is THIN and maybe internal? 
            // If user says lines are solid, maybe they mean THICK?
            // If it's the LAST one before text, we stop.
        }

        const obs = isObstacle(bottomR + 1, labelCell.c);
        if (obs) {
            console.log(`Hit Obstacle below at R${bottomR + 1}: ${obs}`);
            break;
        }
        bottomR++;
    }

    // Let's just create a raw bounding box of ALL contiguous empty cells + self
    // bounded by Borders.

    // We already found R13 C9 as Bottom Right of the 'thin' box.
    // Let's inspect R13 C9 specifically.
    const br = sheet.getCell(13, 9);
    console.log(`\nRe-inspecting R13 C9:`);
    console.log(`Value: ${br.value}`);
    console.log(`Borders: ${JSON.stringify(br.border)}`);

    // Inspect R14 C9
    const below = sheet.getCell(14, 9);
    console.log(`Below (R14 C9): ${JSON.stringify(below.border)}`);

    // Calculate Distance of R13 C9 from F52
    console.log(`\nRecalculating Distance from F52 (R52 C6) to R13 C9:`);
    console.log(`dRows = 13 - 52 = ${13 - 52}`);
    console.log(`dCols = 9 - 6 = ${9 - 6}`);

}

deepAnalyze().catch(console.error);
