
const XLSX = require('xlsx');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';
const standRegex = /N°\s*(\d+)/i;

const wb = XLSX.readFile(filename);
const sheet = wb.Sheets[sheetName];
const range = XLSX.utils.decode_range(sheet['!ref']);

let minR = Infinity, maxR = -Infinity;
let minC = Infinity, maxC = -Infinity;
let standCount = 0;

for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (!cell || !cell.v) continue;
        const val = String(cell.v);
        if (standRegex.test(val)) {
            if (r < minR) minR = r;
            if (r > maxR) maxR = r;
            if (c < minC) minC = c;
            if (c > maxC) maxC = c;
            standCount++;
        }
    }
}

console.log(`Stands Found: ${standCount}`);
console.log(`Grid Bounds: Rows [${minR}, ${maxR}], Cols [${minC}, ${maxC}]`);
