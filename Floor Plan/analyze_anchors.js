
const XLSX = require('xlsx');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';
const targetIds = ['3', '24', '18', '7'];

const wb = XLSX.readFile(filename);
const sheet = wb.Sheets[sheetName];
const standRegex = /N°\s*(\d+)/i;

const mergeMap = {};
(sheet['!merges'] || []).forEach(m => {
    // Check if any target stand is in this merge
    // We scan cells in the merge to find which stand it belongs to
    // But efficiently, we just store the merge and lookup later
    const key = XLSX.utils.encode_cell({ r: m.s.r, c: m.s.c });
    mergeMap[key] = m;
});

const found = {};

const range = XLSX.utils.decode_range(sheet['!ref']);
for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (!cell || !cell.v) continue;
        const match = String(cell.v).match(standRegex);
        if (match) {
            const id = String(parseInt(match[1], 10)); // Normalize
            if (targetIds.includes(id)) {
                // Check Merge
                const mergeKey = XLSX.utils.encode_cell({ r, c });
                const merge = mergeMap[mergeKey];

                found[id] = {
                    cell: { r, c },
                    merge: merge ? { s: merge.s, e: merge.e } : null,
                    val: cell.v
                };
            }
        }
    }
}

console.log('Analysis Results:');
targetIds.forEach(id => {
    const data = found[id];
    if (data) {
        console.log(`Stand ${id}: Row ${data.cell.r}, Col ${data.cell.c}`);
        if (data.merge) {
            console.log(`  Merged: Rows [${data.merge.s.r}-${data.merge.e.r}], Cols [${data.merge.s.c}-${data.merge.e.c}]`);
        } else {
            console.log(`  No Merge.`);
        }
    } else {
        console.log(`Stand ${id}: Not Found.`);
    }
});
