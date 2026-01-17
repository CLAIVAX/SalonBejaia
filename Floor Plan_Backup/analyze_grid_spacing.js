
const XLSX = require('xlsx');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

const wb = XLSX.readFile(filename);
const sheet = wb.Sheets[sheetName];
const range = XLSX.utils.decode_range(sheet['!ref']);
const standRegex = /N°\s*(\d+)/i;

const stands = [];

// 1. Find all stand markers
for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (cell && cell.v) {
            const val = String(cell.v);
            const match = val.match(standRegex);
            if (match) {
                const id = String(parseInt(match[1], 10));

                // Extract Surface from text if present
                let surfaceInText = null;
                const surfMatch = val.match(/(\d+)\s*M²/i);
                if (surfMatch) surfaceInText = parseInt(surfMatch[1]);

                stands.push({ id, r, c, surfaceInText, fullText: val });
            }
        }
    }
}

// 2. Map stands by row and column for easy neighbor lookup
const rowMap = {};
const colMap = {};
stands.forEach(s => {
    if (!rowMap[s.r]) rowMap[s.r] = [];
    rowMap[s.r].push(s);
    if (!colMap[s.c]) colMap[s.c] = [];
    colMap[s.c].push(s);
});

// Sort
Object.values(rowMap).forEach(arr => arr.sort((a, b) => a.c - b.c));
Object.values(colMap).forEach(arr => arr.sort((a, b) => a.r - b.r));

// 3. Heuristic: Width is the distance to the next stand in row OR based on metadata
// 4. Load Metadata for confirmation
let metadata = {};
try {
    const metaWb = XLSX.readFile('Stand Info.xlsx');
    const metaSheet = metaWb.Sheets[metaWb.SheetNames[0]];
    const rawMeta = XLSX.utils.sheet_to_json(metaSheet);
    rawMeta.forEach(row => {
        const idKey = Object.keys(row).find(k => k.toLowerCase().includes('n°') || k.toLowerCase().includes('stand'));
        if (idKey) metadata[String(parseInt(row[idKey]))] = row;
    });
} catch (e) { }

const finalResults = stands.map(s => {
    const meta = metadata[s.id] || {};
    let surface = parseFloat(meta['Surface']) || s.surfaceInText;

    // In many cases, stands are 3m wide (spacing 3 columns)
    // Find next stand in row
    const rowStands = rowMap[s.r];
    const idx = rowStands.findIndex(rs => rs.id === s.id);
    let nextColDist = null;
    if (idx < rowStands.length - 1) {
        nextColDist = rowStands[idx + 1].c - s.c;
    }

    // Find next stand in column
    const colStands = colMap[s.c];
    const idxC = colStands.findIndex(cs => cs.id === s.id);
    let nextRowDist = null;
    if (idxC < colStands.length - 1) {
        nextRowDist = colStands[idxC + 1].r - s.r;
    }

    // Logic: 
    // If Surface is 9 and nextColDist is 3 -> 3x3
    // If Surface is 16 and Stand 3 -> 4x4
    // If surface is 40 and Stand 24 -> 8x5 or 10x4?

    let width = 3, length = 3;
    if (surface) {
        if (nextColDist && nextColDist >= 3 && nextColDist <= 12) {
            // Assume width is regular spacing if it matches surface divisor
            if (surface % nextColDist === 0) {
                width = nextColDist;
                length = surface / nextColDist;
            } else {
                // Try sqrt
                width = Math.sqrt(surface);
                length = width;
            }
        } else {
            // Fallback to sqrt
            width = Math.sqrt(surface);
            length = width;
        }
    }

    // Round to 1 decimal
    width = Math.round(width * 10) / 10;
    length = Math.round(length * 10) / 10;

    return {
        id: s.id,
        cell: XLSX.utils.encode_cell({ r: s.r, c: s.c }),
        width,
        length,
        surface,
        text: s.fullText
    };
});

console.log(JSON.stringify(finalResults, null, 2));
