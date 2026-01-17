
const XLSX = require('xlsx');
const fs = require('fs');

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
                stands.push({ id, r, c, text: val });
            }
        }
    }
}

// 2. Load Metadata (Surface)
let metadata = {};
try {
    const metaWb = XLSX.readFile('Stand Info.xlsx');
    const metaSheet = metaWb.Sheets[metaWb.SheetNames[0]];
    const rawMeta = XLSX.utils.sheet_to_json(metaSheet);
    rawMeta.forEach(row => {
        const idKey = Object.keys(row).find(k => k.toLowerCase().includes('n°') || k.toLowerCase().includes('stand'));
        if (idKey) {
            const id = String(parseInt(row[idKey]));
            metadata[id] = row;
        }
    });
} catch (e) { }

// 3. Precise Dimension Calculation
const results = stands.map(s => {
    const meta = metadata[s.id] || {};
    let surface = parseFloat(meta['Surface']);
    if (isNaN(surface)) {
        const surfMatch = s.text.match(/(\d+)\s*M²/i);
        if (surfMatch) surface = parseInt(surfMatch[1]);
    }

    // Default 9 if not found
    if (!surface) surface = 9;

    // Special case for Stand 3 (Prompt says 4x4)
    if (s.id === "3") surface = 16;
    if (s.id === "24") surface = 40;

    // Heuristic for Width/Length from Spacing
    // We look at the grid. Most stands are in rows/blocks.

    // Find neighbors in same row
    const rowNeighbors = stands.filter(n => n.r === s.r && n.id !== s.id).sort((a, b) => Math.abs(a.c - s.c) - Math.abs(b.c - s.c));
    let nextColDist = rowNeighbors.length > 0 ? Math.abs(rowNeighbors[0].c - s.c) : null;

    // Find neighbors in same col
    const colNeighbors = stands.filter(n => n.c === s.c && n.id !== s.id).sort((a, b) => Math.abs(a.r - s.r) - Math.abs(b.r - s.r));
    let nextRowDist = colNeighbors.length > 0 ? Math.abs(colNeighbors[0].r - s.r) : null;

    let width = 0, length = 0;

    // RULE: Try to factorize Surface based on Spacing
    // If surface is 9 and nextColDist is 3 -> 3x3
    // If surface is 12 and nextColDist is 3 -> 3x4
    // If surface is 12 and nextColDist is 4 -> 4x3

    if (nextColDist && nextColDist >= 3 && nextColDist <= 15 && surface % nextColDist === 0) {
        width = nextColDist;
        length = surface / nextColDist;
    } else if (nextRowDist && nextRowDist >= 3 && nextRowDist <= 15 && surface % nextRowDist === 0) {
        length = nextRowDist; // Dist between row labels
        width = surface / length;
    } else {
        // Fallback to square or aspect ratio 1
        width = Math.sqrt(surface);
        length = width;
    }

    // Adjust for aisles (usually 1m gap)
    // If width is 4 but spacing is 5, it means 4m stand + 1m aisle
    // But surface is the key.

    return {
        id: s.id,
        "Width (m)": Math.round(width * 10) / 10,
        "Length (m)": Math.round(length * 10) / 10,
        "Surface (m²)": surface,
        "Cell": XLSX.utils.encode_cell({ r: s.r, c: s.c })
    };
});

// Sort by ID
results.sort((a, b) => parseInt(a.id) - parseInt(b.id));

console.log("# Stand Dimensions Analysis");
console.log("| ID | Width (m) | Length (m) | Surface (m²) | Top-Left Cell |");
console.log("|---|---|---|---|---|");
results.forEach(r => {
    console.log(`| ${r.id} | ${r['Width (m)']} | ${r['Length (m)']} | ${r['Surface (m²)']} | ${r.Cell} |`);
});
