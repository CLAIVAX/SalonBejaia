
const XLSX = require('xlsx');
const fs = require('fs');

const CONFIG = {
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26'
};

try {
    console.log(`Analyzing ${CONFIG.excelFile}...`);
    const wb = XLSX.readFile(CONFIG.excelFile);
    const sheet = wb.Sheets[CONFIG.sheetName];

    // 1. Build Merge Map
    // Key: Top-Left cell address
    const mergeMap = {};
    (sheet['!merges'] || []).forEach(m => {
        const key = XLSX.utils.encode_cell({ r: m.s.r, c: m.s.c });
        const width = m.e.c - m.s.c + 1;
        const depth = m.e.r - m.s.r + 1;
        mergeMap[key] = { width, depth };
    });

    // 2. Scan Grid for Stands
    const standRegex = /N°\s*(\d+)/i;
    const range = XLSX.utils.decode_range(sheet['!ref']);

    const results = [];

    for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
            const cellKey = XLSX.utils.encode_cell({ r, c });
            const cell = sheet[cellKey];
            if (!cell || !cell.v) continue;

            const match = String(cell.v).match(standRegex);
            if (match) {
                const id = String(parseInt(match[1], 10));

                // Determine Dimensions
                let width = 1;
                let depth = 1;
                let isMerged = false;

                const merge = mergeMap[cellKey];
                if (merge) {
                    width = merge.width;
                    depth = merge.depth;
                    isMerged = true;
                }

                results.push({
                    id: id,
                    name: String(cell.v).trim(),
                    width: width,
                    depth: depth,
                    merged: isMerged,
                    row: r,
                    col: c
                });
            }
        }
    }

    // 3. Output as Text Table
    results.sort((a, b) => parseInt(a.id) - parseInt(b.id));

    console.log("Stand Analysis (1 Cell = 1 Meter):");
    console.log("ID\tWidth(m)\tDepth(m)\tMerged?\tContent");
    console.log("-".repeat(60));

    let csvContent = "ID,Width_m,Depth_m,Merged,Content\n";

    results.forEach(res => {
        console.log(`${res.id}\t${res.width}\t\t${res.depth}\t\t${res.merged}\t${res.name}`);
        csvContent += `${res.id},${res.width},${res.depth},${res.merged},"${res.name}"\n`;
    });

    console.log("-".repeat(60));
    console.log(`Total Stands Found: ${results.length}`);

    fs.writeFileSync('stand_dimensions.csv', csvContent);
    console.log("Saved to stand_dimensions.csv");

} catch (e) {
    console.error("Error:", e);
}
