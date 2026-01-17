
const XLSX = require('xlsx');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';
const standRegex = /N°\s*(\d+)/i;

const wb = XLSX.readFile(filename);
const sheet = wb.Sheets[sheetName];
const range = XLSX.utils.decode_range(sheet['!ref']);

let stands = [];

for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (!cell || !cell.v) continue;
        const val = String(cell.v);
        const match = val.match(standRegex);
        if (match) {
            stands.push({ id: match[1], r, c });
        }
    }
}

// Sort to find corners
stands.sort((a, b) => a.r - b.r || a.c - b.c);
const topRowStands = stands.filter(s => s.r === stands[0].r); // Top Row
const bottomRowStands = stands.filter(s => s.r === stands[stands.length - 1].r); // Bottom Row

// Top Left: Top Row, Min Col
const tl = topRowStands.reduce((prev, curr) => prev.c < curr.c ? prev : curr);
// Top Right: Top Row, Max Col
const tr = topRowStands.reduce((prev, curr) => prev.c > curr.c ? prev : curr);

// Bottom Left: Bottom Row, Min Col
const bl = bottomRowStands.reduce((prev, curr) => prev.c < curr.c ? prev : curr);
// Bottom Right: Bottom Row, Max Col
const br = bottomRowStands.reduce((prev, curr) => prev.c > curr.c ? prev : curr);

console.log('Top-Left Stand:', tl);
console.log('Top-Right Stand:', tr);
console.log('Bottom-Left Stand:', bl);
console.log('Bottom-Right Stand:', br);
