
const XLSX = require('xlsx');
const fs = require('fs');

const CONFIG = {
    floorPlanFile: 'Salon et Foire 2026.xlsx',
    floorPlanSheet: 'Salon regional 26',
    infoFile: 'Stand Info.xlsx'
};

try {
    console.log("Loading files...");
    const floorWb = XLSX.readFile(CONFIG.floorPlanFile);
    const floorSheet = floorWb.Sheets[CONFIG.floorPlanSheet];

    const infoWb = XLSX.readFile(CONFIG.infoFile);
    const infoSheet = infoWb.Sheets[infoWb.SheetNames[0]];

    // 1. Parse Stand Info to get the list of Target IDs
    // Robust header search
    const rawInfo = XLSX.utils.sheet_to_json(infoSheet, { header: 1 });
    let headerRowIndex = -1;
    for (let i = 0; i < rawInfo.length; i++) {
        // Just checking standard headers
        const row = rawInfo[i];
        if (row && row.some(c => typeof c === 'string' && c.toLowerCase().includes('company'))) {
            headerRowIndex = i;
            break;
        }
    }
    // Fallback if loop fails or empty
    if (headerRowIndex === -1 && rawInfo.length > 0) headerRowIndex = 0; // Assume row 0

    const headers = rawInfo[headerRowIndex];
    let colId = -1;
    let colSurface = -1;

    headers.forEach((h, i) => {
        if (typeof h === 'string') {
            const low = h.toLowerCase();
            if (low.includes('n°') || low.includes('no')) colId = i;
            if (low.includes('surface') || low.includes('size')) colSurface = i;
        }
    });

    const standsInfo = [];
    for (let i = headerRowIndex + 1; i < rawInfo.length; i++) {
        const row = rawInfo[i];
        if (!row || row.length === 0) continue;
        const idVal = row[colId];
        if (idVal) {
            standsInfo.push({
                id: String(parseInt(idVal)),
                surface: parseFloat(row[colSurface]) || 0,
                originalRow: row
            });
        }
    }
    console.log(`Loaded ${standsInfo.length} stands from Info file.`);

    // 2. Map Floor Plan Grid
    const mergeMap = {};
    (floorSheet['!merges'] || []).forEach(m => {
        const key = XLSX.utils.encode_cell({ r: m.s.r, c: m.s.c });
        mergeMap[key] = {
            width: m.e.c - m.s.c + 1,
            length: m.e.r - m.s.r + 1
        };
    });

    const standRegex = /N°\s*(\d+)/i;
    const range = XLSX.utils.decode_range(floorSheet['!ref']);

    // Scan floor plan to find location of each stand
    const floorStands = {}; // id -> {r, c, width, length}

    for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
            const cellKey = XLSX.utils.encode_cell({ r, c });
            const cell = floorSheet[cellKey];
            if (!cell || !cell.v) continue;
            const match = String(cell.v).match(standRegex);

            if (match) {
                const id = String(parseInt(match[1]));
                // Determine dimensions
                let width = 1;
                let length = 1;

                if (mergeMap[cellKey]) {
                    width = mergeMap[cellKey].width;
                    length = mergeMap[cellKey].length;
                } else {
                    // Estimate from neighbors (Spacing) if not merged
                    // This requires a second pass or look-ahead.
                    // For now, store location.
                }
                floorStands[id] = { r, c, width, length, isMerged: !!mergeMap[cellKey] };
            }
        }
    }

    // 3. Second Pass: Refine dimensions based on spacing for unmerged stands
    // Collect all stands in a list to sort
    const locatedStands = Object.values(floorStands);

    // Sort by row then col
    locatedStands.sort((a, b) => a.r - b.r || a.c - b.c);

    // Group by Row to find col spacing
    const rows = {};
    locatedStands.forEach(s => {
        if (!rows[s.r]) rows[s.r] = [];
        rows[s.r].push(s);
    });

    Object.values(rows).forEach(rowList => {
        rowList.sort((a, b) => a.c - b.c);
        for (let i = 0; i < rowList.length - 1; i++) {
            const curr = rowList[i];
            const next = rowList[i + 1];
            if (!curr.isMerged) {
                const dist = next.c - curr.c; // Distance in columns
                // Assume spacing is dimension + aisle?
                // Or tightly packed? usually tightly packed side-by-side.
                // Assuming aisle is rare or noticeable larger.
                // If dist is small (e.g. 3, 4, 5), it's likely the width.
                if (dist >= 2 && dist <= 10) {
                    curr.width = dist;
                }
            }
        }
        // Last one in row? Can't deduce width from next. Use Surface logic later.
    });

    // Group by Col to find row spacing (Length)
    const cols = {};
    locatedStands.forEach(s => {
        if (!cols[s.c]) cols[s.c] = [];
        cols[s.c].push(s);
    });

    Object.values(cols).forEach(colList => {
        colList.sort((a, b) => a.r - b.r);
        for (let i = 0; i < colList.length - 1; i++) {
            const curr = colList[i];
            const next = colList[i + 1];
            if (!curr.isMerged) {
                const dist = next.r - curr.r;
                if (dist >= 2 && dist <= 10) {
                    curr.length = dist;
                }
            }
        }
    });

    // 4. Final Calculation and Merge with Info
    // If still 1x1, use Surface to guess.

    console.log("Calculated Dimensions (ID, Width, Length):");
    console.log("ID,Width,Length,Surface_Ref");

    const output = [];

    standsInfo.forEach(info => {
        const floor = floorStands[info.id];
        let width = 0;
        let length = 0;
        let note = "Not Found in Plan";

        if (floor) {
            width = floor.width;
            length = floor.length;

            // Refine if defaults (1x1)
            if (width === 1 && length === 1 && info.surface > 1) {
                // Try sqrt
                const side = Math.sqrt(info.surface);
                width = side; // decimals?
                length = side;
            } else if (width === 1 && info.surface > 1) {
                width = info.surface / length;
            } else if (length === 1 && info.surface > 1) {
                length = info.surface / width;
            }

            // Special user corrections
            if (info.id === "3") { width = 4; length = 4; }
            if (info.id === "24" && width < 5) { width = 5; length = 8; } // Known 5x8

            note = "Calculated";
        } else {
            // Fallback entirely to surface
            const side = Math.sqrt(info.surface || 9);
            width = side;
            length = side;
            note = "Estimated from Surface";
        }

        // Round
        width = Math.round(width * 10) / 10;
        length = Math.round(length * 10) / 10;

        console.log(`${info.id},${width},${length},${info.surface}`);
        output.push({ id: info.id, width, length, surface: info.surface });
    });

    // Save to CSV ? 
    // User asked to "calculate", formatted list is good.

} catch (e) {
    console.error(e);
}
