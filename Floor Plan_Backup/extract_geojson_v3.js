
const XLSX = require('xlsx');
const fs = require('fs');

// --- Configuration ---
const CONFIG = {
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metadataFile: 'Stand Info.xlsx',

    // Affine Matrix Coefficients (Calculated from Anchors)
    latCoeffs: { A: -0.000008397764689318426, B: -0.000005242142691000175, C: 36.74412327641246 },
    lonCoeffs: { A: -0.000006260941319111013, B: 0.000009864015084501242, C: 5.05964143922285 },

    // Grid Bounds for global iteration (approx)
    range: { minR: 0, maxR: 100, minC: 0, maxC: 100 }
};

// --- Helpers ---
function gridToGeo(r, c) {
    const lat = CONFIG.latCoeffs.A * r + CONFIG.latCoeffs.B * c + CONFIG.latCoeffs.C;
    const lon = CONFIG.lonCoeffs.A * r + CONFIG.lonCoeffs.B * c + CONFIG.lonCoeffs.C;
    return { lat, lon };
}

// --- Main ---
try {
    console.log("Starting Recalibrated GeoJSON extraction (v3)...");

    // 1. Load Metadata
    console.log(`Loading metadata from ${CONFIG.metadataFile}...`);
    const metadata = {};
    if (fs.existsSync(CONFIG.metadataFile)) {
        const metaWb = XLSX.readFile(CONFIG.metadataFile);
        const rawMeta = XLSX.utils.sheet_to_json(metaWb.Sheets[metaWb.SheetNames[0]], { header: 1 });

        // Find Headers
        let headerRowIndex = -1;
        for (let i = 0; i < rawMeta.length; i++) {
            const row = rawMeta[i];
            let matchCount = 0;
            if (row.some(c => typeof c === 'string' && (c.toLowerCase().includes('company') || c.toLowerCase().includes('exposant')))) matchCount++;
            if (row.some(c => typeof c === 'string' && (c.toLowerCase().includes('size') || c.toLowerCase().includes('surface')))) matchCount++;
            if (matchCount >= 2) { headerRowIndex = i; break; }
        }

        const colMap = {};
        if (headerRowIndex !== -1) {
            const headers = rawMeta[headerRowIndex];
            headers.forEach((h, i) => {
                if (typeof h === 'string') {
                    const lowerH = h.toLowerCase();
                    if (lowerH.includes('n°') || lowerH.includes('no')) colMap.id = i;
                    if (lowerH.includes('exposant') || lowerH.includes('company')) colMap.exposant = i;
                    if (lowerH.includes('surface') || lowerH.includes('size')) colMap.surface = i;
                    if (lowerH.includes('etat') || lowerH.includes('état') || lowerH.includes('status')) colMap.status = i;
                }
            });
        }
        if (colMap.id === undefined) colMap.id = 0;

        for (let i = headerRowIndex + 1; i < rawMeta.length; i++) {
            const row = rawMeta[i];
            if (!row || row.length === 0) continue;
            const idNode = row[colMap.id];
            if (idNode) {
                const id = String(parseInt(idNode, 10));
                metadata[id] = {
                    'Exposant': colMap.exposant !== undefined ? row[colMap.exposant] : null,
                    'Surface': colMap.surface !== undefined ? row[colMap.surface] : null,
                    'État': colMap.status !== undefined ? row[colMap.status] : null
                };
            }
        }
    }

    // 2. Load Grid
    console.log(`Loading grid from ${CONFIG.excelFile}...`);
    const planWb = XLSX.readFile(CONFIG.excelFile);
    const sheet = planWb.Sheets[CONFIG.sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref']); // Use actual bounds

    // Build Merge Map
    const mergeMap = {};
    (sheet['!merges'] || []).forEach(mRange => {
        const key = XLSX.utils.encode_cell({ r: mRange.s.r, c: mRange.s.c });
        // Store Dimensions for Top-Left anchor
        mergeMap[key] = {
            rSpan: mRange.e.r - mRange.s.r + 1,
            cSpan: mRange.e.c - mRange.s.c + 1
        };
    });

    const features = [];
    const standRegex = /N°\s*(\d+)/i;

    // Iterate
    for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
            const cellKey = XLSX.utils.encode_cell({ r, c });
            const cell = sheet[cellKey];
            if (!cell || !cell.v) continue;
            const val = String(cell.v);
            const match = val.match(standRegex);

            if (match) {
                const standId = String(parseInt(match[1], 10));
                const meta = metadata[standId] || {};

                // Determine Dimensions (Grid Units)
                // Anchor is ALWAYS Top-Left (r, c)
                let height = 0, width = 0;

                const merge = mergeMap[cellKey];
                if (merge) {
                    height = merge.rSpan; // e.g. 8 rows
                    width = merge.cSpan;  // e.g. 1 col
                } else {
                    // Fallback using Surface (m2)
                    // Assuming roughly 1x1 grid unit per meter, but we can be smarter?
                    // Let's stick to sqrt(surface) as a safe fallback for "Side Length"
                    let surface = parseFloat(meta['Surface']);
                    if (isNaN(surface)) surface = 9;
                    const side = Math.sqrt(surface);
                    height = side;
                    width = side;
                }

                // Generate Corners based on Top-Left Anchor
                // (r, c) -> Top-Left
                // (r+h, c) -> Bottom-Left
                // (r+h, c+w) -> Bottom-Right
                // (r, c+w) -> Top-Right
                // Note: The GridToGeo transformation handles the rotation/skew.
                // We just pass the Grid Coordinates.

                const cornersGrid = [
                    { r: r, c: c },           // TL
                    { r: r, c: c + width },   // TR
                    { r: r + height, c: c + width }, // BR
                    { r: r + height, c: c },  // BL
                    { r: r, c: c }            // Close
                ];

                const cornersGeo = cornersGrid.map(p => {
                    const geo = gridToGeo(p.r, p.c);
                    return [geo.lon, geo.lat];
                });

                features.push({
                    type: "Feature",
                    properties: {
                        id: standId,
                        name: meta['Exposant'] || `Stand ${standId}`,
                        surface: parseFloat(meta['Surface']) || 0,
                        status: meta['État'] || 'Unknown',
                        grid_row: r,
                        grid_col: c
                    },
                    geometry: {
                        type: "Polygon",
                        coordinates: [cornersGeo]
                    }
                });
            }
        }
    }

    const geojson = { type: "FeatureCollection", features: features };
    fs.writeFileSync('floorplan.geojson', JSON.stringify(geojson, null, 2));
    console.log(`Generated ${features.length} features in floorplan.geojson`);

} catch (e) {
    console.error("Error:", e);
}
