
const ExcelJS = require('exceljs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

async function scanLabels() {
    console.log(`Loading ${filename}...`);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    const standRegex = /N°\s*24\b/i;
    const matches = [];

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value && standRegex.test(String(cell.value))) {
                matches.push({ r: rowNumber, c: colNumber, val: cell.value, addr: cell.address });
            }
        });
    });

    console.log(`Found ${matches.length} occurrences of "N° 24":`);
    matches.forEach((m, i) => {
        console.log(`Match ${i + 1}: ${m.addr} (Row ${m.r}, Col ${m.c}) - Value: "${m.val}"`);
    });

    // Also check F52
    const f52 = sheet.getCell('F52');
    console.log(`\nCell F52 Content: "${f52.value}"`);
    console.log(`Cell F52 Address: R${f52.row} C${f52.col}`);
}

scanLabels().catch(console.error);
