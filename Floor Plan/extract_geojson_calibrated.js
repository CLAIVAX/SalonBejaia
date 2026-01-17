
const XLSX = require('xlsx');
const fs = require('fs');

// --- Configuration ---
const CONFIG = {
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metadataFile: 'Stand Info.xlsx',

    // Grid Bounds (Analyzed)
    grid: {
        minRow: 5,  // South End
        maxRow: 51, // North End
        minCol: 7,  // West End
        maxCol: 32  // East End
    },

    // Reference Points (Lat, Lon)
    // Mapped to Grid Corners
    anchors: {
        // Row 5 (MinRow), Col 7 (MinCol) -> South-West -> P2
        minR_minC: { lat: 36.74363668569546, lon: 5.0593729575046495 },

        // Row 5 (MinRow), Col 32 (MaxCol) -> South-East -> P1
        minR_maxC: { lat: 36.74349743899839, lon: 5.059664911022821 },

        // Row 51 (MaxRow), Col 7 (MinCol) -> North-West -> P3
        maxR_minC: { lat: 36.744007417956325, lon: 5.059653577849133 },

        // Row 51 (MaxRow), Col 32 (MaxCol) -> North-East -> P4
        maxR_maxC: { lat: 36.743869612213786, lon: 5.059938986860516 }
    }
};

// --- Helper: Bilinear Interpolation ---
function interpolate(val, min, max) {
    return min + (max - min) * val;
}

function gridToGeo(row, col) {
    // Normalize coordinates (0..1)
    const u = (col - CONFIG.grid.minCol) / (CONFIG.grid.maxCol - CONFIG.grid.minCol);
    const v = (row - CONFIG.grid.minRow) / (CONFIG.grid.maxRow - CONFIG.grid.minRow);

    // Interpolate Bounds along V (Row) for specific U (Col)?
    // Or full bilinear.
    // Lat = linear combination of 4 corners.

    // Top Edge (MinRow) Interpolation (Between P2 and P1)
    const latBottom = interpolate(u, CONFIG.anchors.minR_minC.lat, CONFIG.anchors.minR_maxC.lat);
    const lonBottom = interpolate(u, CONFIG.anchors.minR_minC.lon, CONFIG.anchors.minR_maxC.lon);

    // Bottom Edge (MaxRow) Interpolation (Between P3 and P4)
    const latTop = interpolate(u, CONFIG.anchors.maxR_minC.lat, CONFIG.anchors.maxR_maxC.lat);
    const lonTop = interpolate(u, CONFIG.anchors.maxR_minC.lon, CONFIG.anchors.maxR_maxC.lon);

    // Final Interpolation along V (Between Bottom and Top edges)
    const lat = interpolate(v, latBottom, latTop);
    const lon = interpolate(v, lonBottom, lonTop);

    return { lat, lon };
}

// --- Main Execution ---
try {
    console.log("Starting Calibrated GeoJSON extraction...");

    // 1. Load Metadata
    console.log(`Loading metadata from ${CONFIG.metadataFile}...`);
    let metadata = {};
    if (fs.existsSync(CONFIG.metadataFile)) {
        const metaWb = XLSX.readFile(CONFIG.metadataFile);
        const rawMeta = XLSX.utils.sheet_to_json(metaWb.Sheets[metaWb.SheetNames[0]]);
        // Simple heuristic map
        rawMeta.forEach(row => {
            // Find key starting with 'N'
            const idKey = Object.keys(row).find(k => k.toLowerCase().includes('stand') || k.toLowerCase().includes('n°'));
            if (idKey) {
                const id = row[idKey];
                metadata[id] = row;
            }
        });
    }

    // 2. Load Grid
    console.log(`Loading grid from ${CONFIG.excelFile}...`);
    const planWb = XLSX.readFile(CONFIG.excelFile);
    const sheet = planWb.Sheets[CONFIG.sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const features = [];
    const standRegex = /N°\s*(\d+)/i;

    for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = sheet[XLSX.utils.encode_cell({ r, c })];
            if (!cell || !cell.v) continue;
            const val = String(cell.v);
            const match = val.match(standRegex);

            if (match) {
                const standId = match[1];
                const meta = metadata[standId] || {};

                // Determine Geometry
                // We use the cell center? Or assume cell size = 1x1 in grid units?
                // The grid is 1m x 1m roughly.
                // Corners of this cell:
                // (r - 0.5, c - 0.5), (r - 0.5, c + 0.5), etc.
                // Note: Row indices are integers. Let's treat (r,c) as center.

                const cornersGrid = [
                    { r: r - 0.5, c: c - 0.5 }, // Top-Left (in Grid coords)
                    { r: r - 0.5, c: c + 0.5 }, // Top-Right
                    { r: r + 0.5, c: c + 0.5 }, // Bottom-Right
                    { r: r + 0.5, c: c - 0.5 }, // Bottom-Left
                    { r: r - 0.5, c: c - 0.5 }  // Close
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

    // 3. Output
    const geojson = {
        type: "FeatureCollection",
        features: features
    };

    const outputPath = 'floorplan.geojson';
    fs.writeFileSync(outputPath, JSON.stringify(geojson, null, 2));
    console.log(`Generated ${features.length} features in ${outputPath}`);

} catch (e) {
    console.error("Error:", e);
}
