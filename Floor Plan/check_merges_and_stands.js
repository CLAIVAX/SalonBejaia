
const XLSX = require('xlsx');
const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

const wb = XLSX.readFile(filename);
const sheet = wb.Sheets[sheetName];

if (sheet['!merges']) {
    console.log(`Found ${sheet['!merges'].length} merged cells.`);
    sheet['!merges'].slice(0, 10).forEach((m, i) => {
        console.log(`Merge ${i}: Range ${XLSX.utils.encode_range(m)}`);
    });
} else {
    console.log("No merged cells found in sheet.");
}

// Check some stand values and their neighbors
const standRegex = /N°\s*(\d+)/i;
const range = XLSX.utils.decode_range(sheet['!ref']);
let standsFound = 0;
for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (cell && cell.v && standRegex.test(String(cell.v))) {
            standsFound++;
            if (standsFound <= 3) {
                console.log(`Stand Found: ${cell.v} at ${XLSX.utils.encode_cell({ r, c })}`);
            }
        }
    }
}
console.log(`Total stands found: ${standsFound}`);
