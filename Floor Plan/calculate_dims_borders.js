
const ExcelJS = require('exceljs');
const fs = require('fs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

async function scanBorders() {
    const workbook = new ExcelJS.Workbook();
    console.log(`Loading ${filename} using exceljs...`);
    await workbook.xlsx.readFile(filename);

    const sheet = workbook.getWorksheet(sheetName);
    const standRegex = /N°\s*(\d+)/i;
    const stands = [];

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value) {
                const match = String(cell.value).match(standRegex);
                if (match) {
                    stands.push({
                        id: match[1],
                        row: rowNumber,
                        col: colNumber
                    });
                }
            }
        });
    });

    console.log(`Found ${stands.length} stands. Calculating dimensions via Channel Scan...`);
    const results = [];

    for (const stand of stands) {
        // 1. Measure Initial Width (at Start Row)
        const startWidth = measureRowWidth(sheet, stand.row, stand.col, stand.id);

        if (startWidth === 0) {
            results.push({ id: stand.id, width: 1, height: 1, start: { r: stand.row, c: stand.col } });
            continue;
        }

        // 2. Scan Downwards (Height)
        // Check subsequent rows to see if they match the "channel"
        // i.e. Open space of 'startWidth' at the same starting column.
        let height = 1;
        let currR = stand.row + 1;
        let maxRows = 30;

        while (maxRows-- > 0) {
            // Check width of this row at the same column
            const w = measureRowWidth(sheet, currR, stand.col, null);

            if (stand.id === '4') {
                console.log(`  Stand 4: Row ${currR} has Width ${w} (StartWidth: ${startWidth})`);
            }

            // Criteria: Must have SAME width (or very close? No, grid is discrete).
            // Also, check if there was a "Hard" bottom border on the previous row?
            // The User says "box limited by solid line". 
            // If internal lines are "solid", then the box ends at 1.
            // BUT let's assume the user means the "Stand Box".
            // If the row below has the exact same width structure, we include it.

            if (w === startWidth) {
                height++;
                currR++;
            } else {
                // Width changed -> End of stand
                break;
            }
        }

        if (stand.id === '4') {
            console.log(`Stand 4 Final: Width=${startWidth}, Height=${height}`);
        }

        results.push({
            id: stand.id,
            width: startWidth,
            height: height,
            start: { r: stand.row, c: stand.col }
        });
    }

    // Output to CSV
    let csvContent = "ID,Width_m,Length_m\n";
    results.sort((a, b) => parseInt(a.id) - parseInt(b.id));
    results.forEach(r => {
        csvContent += `${r.id},${r.width},${r.height}\n`;
    });
    fs.writeFileSync('stand_dimensions_calculated.csv', csvContent);
    console.log("Saved stand_dimensions_calculated.csv");
}

function measureRowWidth(sheet, rowNum, startCol, debugId) {
    let width = 0;
    let currC = startCol;

    // Safety
    let maxCols = 30;

    while (maxCols-- > 0) {
        const cell = sheet.getCell(rowNum, currC);
        width++; // Count the current cell

        // Check Right Border
        if (hasIndicatedRightBorder(cell)) {
            // if (debugId) console.log(`[${debugId}] Row ${rowNum}: Right Border at Col ${currC}`);
            return width;
        }

        // Check Next Left
        const nextCell = sheet.getCell(rowNum, currC + 1);
        if (hasIndicatedLeftBorder(nextCell)) {
            // if (debugId) console.log(`[${debugId}] Row ${rowNum}: Next Left Border at Col ${currC+1}`);
            return width;
        }

        currC++;
    }
    return width; // Hit max cols
}

function hasIndicatedRightBorder(cell) {
    if (!cell.border) return false;
    const b = cell.border.right;
    return b && b.style && b.style !== 'none';
}
function hasIndicatedLeftBorder(cell) {
    if (!cell.border) return false;
    const b = cell.border.left;
    return b && b.style && b.style !== 'none';
}

scanBorders().catch(e => console.error(e));
