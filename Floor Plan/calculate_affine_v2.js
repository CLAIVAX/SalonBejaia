
const XLSX = require('xlsx');

// --- Configuration ---
const CONFIG = {
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metadataFile: 'Stand Info.xlsx',

    // User Points (Lat, Lon)
    // 1. Stand 3 Start (Top-Left)
    p1: { lat: 36.74363668569546, lon: 5.0593729575046495 },
    // 2. Stand 24 Upper-Left
    p2: { lat: 36.744007417956325, lon: 5.059653577849133 },
    // 3. Stand 18 Upper-Right
    p3: { lat: 36.743869612213786, lon: 5.059938986860516 },
    // 4. Stand 7 Bottom-Right
    p4: { lat: 36.74349743899839, lon: 5.059664911022821 }
};

// --- Helper: Solve Affine ---
function solve(data, outputKey) {
    let s_rr = 0, s_rc = 0, s_r = 0;
    let s_cc = 0, s_c = 0;
    let s_1 = data.length;
    let s_yr = 0, s_yc = 0, s_y = 0;

    data.forEach(p => {
        const y = p[outputKey];
        s_rr += p.r * p.r;
        s_rc += p.r * p.c;
        s_r += p.r;
        s_cc += p.c * p.c;
        s_c += p.c;
        s_yr += p.r * y;
        s_yc += p.c * y;
        s_y += y;
    });

    const M = [
        [s_rr, s_rc, s_r, s_yr],
        [s_rc, s_cc, s_c, s_yc],
        [s_r, s_c, s_1, s_y]
    ];

    // Gaussian Elimination
    for (let i = 0; i < 3; i++) {
        let pivot = M[i][i];
        for (let j = i + 1; j < 3; j++) {
            const factor = M[j][i] / pivot;
            for (let k = i; k < 4; k++) M[j][k] -= factor * M[i][k];
        }
    }
    const C3 = M[2][3] / M[2][2];
    const C2 = (M[1][3] - M[1][2] * C3) / M[1][1];
    const C1 = (M[0][3] - M[0][2] * C3 - M[0][1] * C2) / M[0][0];

    return { A: C1, B: C2, C: C3 };
}

try {
    // 1. Load Grid Locations
    const planWb = XLSX.readFile(CONFIG.excelFile);
    const sheet = planWb.Sheets[CONFIG.sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const standRegex = /N°\s*(\d+)/i;

    const locations = {}; // ID -> {r, c}
    for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = sheet[XLSX.utils.encode_cell({ r, c })];
            if (cell && cell.v) {
                const match = String(cell.v).match(standRegex);
                if (match) locations[match[1]] = { r, c };
            }
        }
    }

    // 2. Load Metadata Dimensions (Width/Length)
    const metaWb = XLSX.readFile(CONFIG.metadataFile);
    const rawMeta = XLSX.utils.sheet_to_json(metaWb.Sheets[metaWb.SheetNames[0]], { header: 1 });
    // Find Header Row
    let head = -1;
    for (let i = 0; i < rawMeta.length; i++) {
        if (rawMeta[i].some(c => typeof c === 'string' && c.toLowerCase().includes('company'))) {
            head = i; break;
        }
    }
    if (head === -1) head = 1; // From previous check it was row 1

    const headers = rawMeta[head];
    let cId = -1, cW = -1, cL = -1;
    headers.forEach((h, i) => {
        if (typeof h === 'string') {
            const low = h.toLowerCase();
            if (low.includes('n°') || low.includes('status')) cId = i; // Header is weirdly named "Stands Status" for ID col?
            if (low.includes('widht')) cW = i;
            if (low.includes('length')) cL = i;
        }
    });

    const dims = {};
    for (let i = head + 1; i < rawMeta.length; i++) {
        const row = rawMeta[i];
        if (!row) continue;
        const id = row[cId];
        if (id) dims[id] = { w: parseFloat(row[cW]), l: parseFloat(row[cL]) };
    }

    // 3. Define Grid Points
    // P1: Stand 3 Start -> (r, c)
    const s3 = locations['3'];
    const p1_grid = { r: s3.r, c: s3.c };

    // P2: Stand 24 UL -> (r, c)
    const s24 = locations['24'];
    const p2_grid = { r: s24.r, c: s24.c };

    // P3: Stand 18 UR -> (r, c + Width)
    const s18 = locations['18'];
    const d18 = dims['18'];
    // console.log("Stand 18 Dims:", d18);
    const p3_grid = { r: s18.r, c: s18.c + (d18 ? d18.w : 3) }; // Fallback width 3

    // P4: Stand 7 BR -> (r + Length, c + Width)
    const s7 = locations['7'];
    const d7 = dims['7'];
    // console.log("Stand 7 Dims:", d7);
    const p4_grid = {
        r: s7.r + (d7 ? d7.l : 3.5),
        c: s7.c + (d7 ? d7.w : 3.5)
    };

    console.log("Control Points (Grid -> Lat/Lon):");
    console.log(`P1 (Stand 3 TL): (${p1_grid.r}, ${p1_grid.c}) ->`, CONFIG.p1);
    console.log(`P2 (Stand 24 TL): (${p2_grid.r}, ${p2_grid.c}) ->`, CONFIG.p2);
    console.log(`P3 (Stand 18 UR): (${p3_grid.r}, ${p3_grid.c}) ->`, CONFIG.p3);
    console.log(`P4 (Stand 7 BR): (${p4_grid.r}, ${p4_grid.c}) ->`, CONFIG.p4);

    const points = [
        { r: p1_grid.r, c: p1_grid.c, lat: CONFIG.p1.lat, lon: CONFIG.p1.lon },
        { r: p2_grid.r, c: p2_grid.c, lat: CONFIG.p2.lat, lon: CONFIG.p2.lon },
        { r: p3_grid.r, c: p3_grid.c, lat: CONFIG.p3.lat, lon: CONFIG.p3.lon },
        { r: p4_grid.r, c: p4_grid.c, lat: CONFIG.p4.lat, lon: CONFIG.p4.lon }
    ];

    const latC = solve(points, 'lat');
    const lonC = solve(points, 'lon');

    console.log("New Coefficients:");
    console.log("Lat:", latC);
    console.log("Lon:", lonC);

} catch (e) {
    console.error(e);
}
