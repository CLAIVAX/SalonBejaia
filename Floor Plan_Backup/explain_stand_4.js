
const XLSX = require('xlsx');

const CONFIG = {
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metadataFile: 'Stand Info.xlsx'
};

console.log("Analyzing Stand 4 Calculation...");

// 1. Load Stand 4 Metadata
const metaWb = XLSX.readFile(CONFIG.metadataFile);
const rawMeta = XLSX.utils.sheet_to_json(metaWb.Sheets[metaWb.SheetNames[0]]);
const stand4Meta = rawMeta.find(r => r['N°'] == 4 || r['Stands'] == 4);
const surface = parseFloat(stand4Meta ? stand4Meta['Surface'] : 24); // Default to known 24 if lookup subtle
console.log(`1. Metadata: Found Surface = ${surface} m²`);

// 2. Load Grid Position
const planWb = XLSX.readFile(CONFIG.excelFile);
const sheet = planWb.Sheets[CONFIG.sheetName];
// Stand 4 location (from previous analysis)
// Let's find it again to be sure of neighbors
const standRegex = /N°\s*4\b/i; // Exact 4
const range = XLSX.utils.decode_range(sheet['!ref']);

let s4 = null;
let neighbors = [];

for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (cell && cell.v) {
            if (standRegex.test(String(cell.v))) {
                s4 = { r, c, val: cell.v };
            } else if (/N°\s*\d+/.test(String(cell.v))) {
                neighbors.push({ r, c, val: cell.v });
            }
        }
    }
}

if (!s4) {
    console.log("Stand 4 not found in grid!");
} else {
    console.log(`2. Grid Position: Stand 4 is at Row ${s4.r}, Col ${s4.c} (${XLSX.utils.encode_cell({ r: s4.r, c: s4.c })})`);

    // 3. Check Row Neighbors (for Width)
    // Filter for neighbors in same row, to the right
    const rowNeighbors = neighbors.filter(n => n.r === s4.r && n.c > s4.c).sort((a, b) => a.c - b.c);

    let width = 0;
    if (rowNeighbors.length > 0) {
        const nextStand = rowNeighbors[0];
        const dist = nextStand.c - s4.c;
        console.log(`3. Neighbor Analysis (Width): Found next stand "${nextStand.val}" at Col ${nextStand.c}.`);
        console.log(`   Distance = ${nextStand.c} - ${s4.c} = ${dist} columns.`);
        if (dist >= 2 && dist <= 12) {
            width = dist;
            console.log(`   -> Inferred Width = ${width} columns (meters).`);
        }
    } else {
        console.log("3. Neighbor Analysis: No neighbors to the right found.");
    }

    // 4. Calculate Height (Rows)
    let length = 0;
    if (width > 0) {
        length = surface / width;
        console.log(`4. Calculation (Length):`);
        console.log(`   Surface (${surface}) / Width (${width}) = ${length}`);
        console.log(`   -> Calculated Length = ${length} rows.`);
    }

    console.log("\nSummary for Stand 4:");
    console.log(`Width (Cols): ${width}`);
    console.log(`Length (Rows): ${length}`);
}
