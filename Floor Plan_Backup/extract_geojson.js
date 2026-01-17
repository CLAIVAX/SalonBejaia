
const XLSX = require('xlsx');
const fs = require('fs');

// --- Configuration ---
const CONFIG = {
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metadataFile: 'Stand Info.xlsx',

    // Grid Bounds (Analyzed values)
    grid: {
        minRow: 5,  // South
        maxRow: 51, // North
        minCol: 7,  // West
        maxCol: 32  // East
    },

    // Reference Points (Mapped to Grid Corners)
    anchors: {
        // SW (Row 5, Col 7) -> P2
        minR_minC: { lat: 36.74363668569546, lon: 5.0593729575046495 },
        // SE (Row 5, Col 32) -> P1
        minR_maxC: { lat: 36.74349743899839, lon: 5.059664911022821 },
        // NW (Row 51, Col 7) -> P3
        maxR_minC: { lat: 36.744007417956325, lon: 5.059653577849133 },
        // NE (Row 51, Col 32) -> P4
        maxR_maxC: { lat: 36.743869612213786, lon: 5.059938986860516 }
    }
};

// --- Helpers ---
function interpolate(val, min, max) {
    return min + (max - min) * val;
}

function gridToGeo(row, col) {
    // Normalize coordinates (0..1)
    const u = (col - CONFIG.grid.minCol) / (CONFIG.grid.maxCol - CONFIG.grid.minCol);
    const v = (row - CONFIG.grid.minRow) / (CONFIG.grid.maxRow - CONFIG.grid.minRow);

    // Bilinear Interpolation
    const latBottom = interpolate(u, CONFIG.anchors.minR_minC.lat, CONFIG.anchors.minR_maxC.lat);
    const lonBottom = interpolate(u, CONFIG.anchors.minR_minC.lon, CONFIG.anchors.minR_maxC.lon);

    const latTop = interpolate(u, CONFIG.anchors.maxR_minC.lat, CONFIG.anchors.maxR_maxC.lat);
    const lonTop = interpolate(u, CONFIG.anchors.maxR_minC.lon, CONFIG.anchors.maxR_maxC.lon);

    const lat = interpolate(v, latBottom, latTop);
    const lon = interpolate(v, lonBottom, lonTop);

    return { lat, lon };
}

function calculateAverageScale() {
    // Lat Height (approx meters)
    const distLat = Math.abs(CONFIG.anchors.maxR_minC.lat - CONFIG.anchors.minR_minC.lat) * 111132;
    // Lon Width (approx meters)
    const latRad = ((CONFIG.anchors.minR_minC.lat + CONFIG.anchors.maxR_minC.lat) / 2) * Math.PI / 180;
    const distLon = Math.abs(CONFIG.anchors.maxR_maxC.lon - CONFIG.anchors.maxR_minC.lon) * 111132 * Math.cos(latRad);

    // Meters per Grid Unit
    const mPerRow = distLat / (CONFIG.grid.maxRow - CONFIG.grid.minRow);
    const mPerCol = distLon / (CONFIG.grid.maxCol - CONFIG.grid.minCol);

    return { mPerRow, mPerCol };
}

// --- Main ---
try {
    console.log("Starting Calibrated GeoJSON extraction...");

    // 1. Load Metadata (Robust)
    console.log(`Loading metadata from ${CONFIG.metadataFile}...`);
    const metadata = {};
    if (fs.existsSync(CONFIG.metadataFile)) {
        const metaWb = XLSX.readFile(CONFIG.metadataFile);
        const rawMeta = XLSX.utils.sheet_to_json(metaWb.Sheets[metaWb.SheetNames[0]], { header: 1 });

        let headerRowIndex = -1;
        for (let i = 0; i < rawMeta.length; i++) {
            const row = rawMeta[i];
            let matchCount = 0;
            if (row.some(c => typeof c === 'string' && (c.toLowerCase().includes('company') || c.toLowerCase().includes('exposant')))) matchCount++;
            if (row.some(c => typeof c === 'string' && (c.toLowerCase().includes('size') || c.toLowerCase().includes('surface')))) matchCount++;
            if (matchCount >= 2) {
                headerRowIndex = i;
                break;
            }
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
                const id = String(parseInt(idNode, 10)); // Normalize 03 -> "3"
                metadata[id] = {
                    'Exposant': colMap.exposant !== undefined ? row[colMap.exposant] : null,
                    'Surface': colMap.surface !== undefined ? row[colMap.surface] : null,
                    'État': colMap.status !== undefined ? row[colMap.status] : null
                };
            }
        }
    } else {
        console.warn("Metadata file not found.");
    }

    // 2. Load Grid
    console.log(`Loading grid from ${CONFIG.excelFile}...`);
    const planWb = XLSX.readFile(CONFIG.excelFile);
    const sheet = planWb.Sheets[CONFIG.sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref']);

    // Build Merge Map
    const mergeMap = {};
    (sheet['!merges'] || []).forEach(mRange => {
        // Key by Start Cell
        const key = XLSX.utils.encode_cell({ r: mRange.s.r, c: mRange.s.c });
        mergeMap[key] = {
            r: (mRange.s.r + mRange.e.r) / 2, // Center Row
            c: (mRange.s.c + mRange.e.c) / 2, // Center Col
            rSpan: mRange.e.r - mRange.s.r + 1,
            cSpan: mRange.e.c - mRange.s.c + 1
        };
    });

    const features = [];
    const standRegex = /N°\s*(\d+)/i;
    const scales = calculateAverageScale();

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

                let rCenter = r, cCenter = c;
                let halfRow = 0.5, halfCol = 0.5;

                // Check Merge
                const merge = mergeMap[cellKey];
                if (merge) {
                    rCenter = merge.r;
                    cCenter = merge.c;
                    halfRow = merge.rSpan / 2;
                    halfCol = merge.cSpan / 2;
                } else {
                    // Fallback to Surface-based size if not merged
                    let surface = parseFloat(meta['Surface']);
                    if (isNaN(surface)) surface = 9;
                    const sideM = Math.sqrt(surface);
                    const sideRows = sideM / scales.mPerRow;
                    const sideCols = sideM / scales.mPerCol;
                    halfRow = sideRows / 2;
                    halfCol = sideCols / 2;
                }

                // Corners: TL -> TR -> BR -> BL -> TL (Counter-Clockwise in Map Space)
                // Grid: 
                // TL (South-er): r - hR
                // BL (North-er): r + hR
                // Note: My GridToGeo maps Row 5 (South) to Row 51 (North).
                // So r-hR is South. r+hR is North.
                // Polygon Order: SW -> SE -> NE -> NW -> SW (CCW)

                const cornersGrid = [
                    { r: rCenter - halfRow, c: cCenter - halfCol }, // SW
                    { r: rCenter - halfRow, c: cCenter + halfCol }, // SE
                    { r: rCenter + halfRow, c: cCenter + halfCol }, // NE
                    { r: rCenter + halfRow, c: cCenter - halfCol }, // NW
                    { r: rCenter - halfRow, c: cCenter - halfCol }  // Close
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
