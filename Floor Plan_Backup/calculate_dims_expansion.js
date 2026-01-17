
const ExcelJS = require('exceljs');
const fs = require('fs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

function getBorder(cell, side) {
    if (!cell.border || !cell.border[side]) return null;
    return cell.border[side].style;
}

function hasBorder(cell, side) {
    const s = getBorder(cell, side);
    return s && s !== 'none';
}

async function scanBoxes() {
    const workbook = new ExcelJS.Workbook();
    // console.log(`Loading ${filename}...`);
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    const standRegex = /N°\s*(\d+)/i;
    const stands = [];

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value) {
                const match = String(cell.value).match(standRegex);
                if (match) {
                    stands.push({ id: match[1], r: rowNumber, c: colNumber });
                }
            }
        });
    });

    // console.log(`Scanning ${stands.length} stands (4-Way Expansion)...`);

    // Sort logic
    stands.sort((a, b) => parseInt(a.id) - parseInt(b.id));

    let csvContent = "ID,Width_m,Length_m,Top,Left,Right,Bottom\n";

    for (const stand of stands) {
        // Expand Right
        let rightC = stand.c;
        while (rightC < 100) {
            const cell = sheet.getCell(stand.r, rightC);
            if (hasBorder(cell, 'right')) break;
            const next = sheet.getCell(stand.r, rightC + 1);
            if (hasBorder(next, 'left')) break;
            rightC++;
        }

        // Expand Left
        let leftC = stand.c;
        while (leftC > 1) {
            const cell = sheet.getCell(stand.r, leftC);
            if (hasBorder(cell, 'left')) break; // Border is ON the cell
            const prev = sheet.getCell(stand.r, leftC - 1);
            if (hasBorder(prev, 'right')) break;

            // If we are moving left, check if we crossed a border?
            // "break" means "This cell IS the boundary" or "Previous was boundary".
            // Actually, if 'cell' has left border, then 'cell' is the left-most cell.
            leftC--;
        }
        // Correction: if leftC loop breaks because cell has left border, leftC is correct.
        // If it breaks because prev has right, leftC is correct.
        // We decrement, check, then decide. 
        // Better Loop: Check border OF current cell. If none, move left.
        // Reset Logic:
        leftC = stand.c;
        while (leftC > 1) {
            const cell = sheet.getCell(stand.r, leftC);
            if (hasBorder(cell, 'left')) { break; } // Left Wall found
            const prev = sheet.getCell(stand.r, leftC - 1);
            if (hasBorder(prev, 'right')) { break; }
            leftC--;
        }

        // Expand Down
        let bottomR = stand.r;
        while (bottomR < 200) {
            const cell = sheet.getCell(bottomR, stand.c);
            if (hasBorder(cell, 'bottom')) break;
            const next = sheet.getCell(bottomR + 1, stand.c);
            if (hasBorder(next, 'top')) break;
            bottomR++;
        }

        // Expand Up
        let topR = stand.r;
        while (topR > 1) {
            const cell = sheet.getCell(topR, stand.c);
            if (hasBorder(cell, 'top')) break;
            const prev = sheet.getCell(topR - 1, stand.c);
            if (hasBorder(prev, 'bottom')) break;
            topR--;
        }

        const width = rightC - leftC + 1;
        const height = bottomR - topR + 1;

        // Debug Stand 4
        if (stand.id === '4') {
            console.log(`Stand 4 Box: R${stand.r}C${stand.c}`);
            console.log(`  Left: ${leftC}, Right: ${rightC} -> Width ${width}`);
            console.log(`  Top: ${topR}, Bottom: ${bottomR} -> Height ${height}`);
        }

        csvContent += `${stand.id},${width},${height},${topR},${leftC},${rightC},${bottomR}\n`;
    }

    fs.writeFileSync('stand_dims_box_scan.csv', csvContent);
    console.log("Saved stand_dims_box_scan.csv");
}

scanBoxes().catch(console.error);
