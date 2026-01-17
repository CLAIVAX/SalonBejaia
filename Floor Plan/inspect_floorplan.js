
const XLSX = require('xlsx');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

try {
    const workbook = XLSX.readFile(filename);
    if (!workbook.SheetNames.includes(sheetName)) {
        console.log(`Sheet "${sheetName}" not found. Available: ${workbook.SheetNames.join(', ')}`);
        process.exit(1);
    }

    const sheet = workbook.Sheets[sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref']);
    console.log(`Grid Range: s(r:${range.s.r}, c:${range.s.c}) e(r:${range.e.r}, c:${range.e.c})`);

    // Look for a cell with text "Stand" or numeric values to identify stands
    // Also look for "red circle" or reference indicators if they are text
    // Since I can't see shapes, I'll print the non-empty cells in the bottom-left area and overall boundaries.

    const cells = [];
    for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = sheet[XLSX.utils.encode_cell({ r, c })];
            if (cell && cell.v !== undefined) {
                cells.push({ r, c, v: cell.v });
            }
        }
    }

    console.log(`Found ${cells.length} non-empty cells.`);

    // Find bounds of non-empty cells
    const minR = Math.min(...cells.map(c => c.r));
    const maxR = Math.max(...cells.map(c => c.r));
    const minC = Math.min(...cells.map(c => c.c));
    const maxC = Math.max(...cells.map(c => c.c));

    console.log(`Content Bounds: Rows ${minR}-${maxR}, Cols ${minC}-${maxC}`);

    // Print bottom-left-most cells to see if there is a marker
    // "Bottom-Left" means High Row, Low Col.
    console.log("Checking Bottom-Left area (Rows near maxR, Cols near minC):");
    const bottomLeftCells = cells.filter(c => c.r > maxR - 10 && c.c < minC + 10);
    bottomLeftCells.forEach(c => console.log(`  Cell(${c.r}, ${c.c}): ${c.v}`));

    // Print a sample of cells that look like Stand IDs (numbers or strings like "A1")
    console.log("Sample cells (potential stands):");
    cells.slice(0, 20).forEach(c => console.log(`  Cell(${c.r}, ${c.c}): ${c.v}`));

} catch (e) {
    console.error(e);
}
