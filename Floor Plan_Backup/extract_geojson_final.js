
const XLSX = require('xlsx');
const fs = require('fs');

// --- Configuration ---
const CONFIG = {
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metadataFile: 'Stand Info.xlsx',

    // New Coefficients from calculate_affine_v2.js
    latCoeffs: { A: -0.000008360047763996078, B: -0.000005262244298812139, C: 36.74412207010152 },
    lonCoeffs: { A: -0.000006319627645918311, B: 0.000009947775935485985, C: 5.05964258004621 }
};

// --- Helpers ---
function gridToGeo(r, c) {
    const lat = CONFIG.latCoeffs.A * r + CONFIG.latCoeffs.B * c + CONFIG.latCoeffs.C;
    const lon = CONFIG.lonCoeffs.A * r + CONFIG.lonCoeffs.B * c + CONFIG.lonCoeffs.C;
    return { lat, lon };
}

// --- Main ---
try {
    console.log("Starting Final GeoJSON extraction (Metadata Driven)...");

    // 1. Load Metadata (Including Width/Length)
    console.log(`Loading metadata from ${CONFIG.metadataFile}...`);
    const metadata = {};
    if (fs.existsSync(CONFIG.metadataFile)) {
        const metaWb = XLSX.readFile(CONFIG.metadataFile);
        const rawMeta = XLSX.utils.sheet_to_json(metaWb.Sheets[metaWb.SheetNames[0]], { header: 1 });

        let headerRowIndex = -1;
        for (let i = 0; i < rawMeta.length; i++) {
            const row = rawMeta[i];
            if (row && row.some(c => typeof c === 'string' && (c.toLowerCase().includes('company') || c.toLowerCase().includes('exposant')))) {
                headerRowIndex = i;
                break;
            }
        }
        if (headerRowIndex === -1 && rawMeta.length > 0) headerRowIndex = 0;

        const colMap = {};
        const headers = rawMeta[headerRowIndex];
        headers.forEach((h, i) => {
            if (typeof h === 'string') {
                const lowerH = h.toLowerCase();
                if (lowerH.includes('n°') || lowerH.includes('status')) colMap.id = i;
                if (lowerH.includes('exposant') || lowerH.includes('company')) colMap.exposant = i;
                if (lowerH.includes('surface') || lowerH.includes('size')) colMap.surface = i;
                if (lowerH.includes('widht') || lowerH.includes('width')) colMap.width = i;
                if (lowerH.includes('length') || lowerH.includes('height')) colMap.length = i;
                if (lowerH.includes('etat') || lowerH.includes('état') || lowerH.includes('status')) colMap.status = i;
            }
        });

        for (let i = headerRowIndex + 1; i < rawMeta.length; i++) {
            const row = rawMeta[i];
            if (!row || row.length === 0) continue;
            const idNode = row[colMap.id];
            if (idNode) {
                const id = String(parseInt(idNode));
                metadata[id] = {
                    'Exposant': colMap.exposant !== undefined ? row[colMap.exposant] : null,
                    'Surface': colMap.surface !== undefined ? row[colMap.surface] : null,
                    'Width': colMap.width !== undefined ? parseFloat(row[colMap.width]) : null,
                    'Length': colMap.length !== undefined ? parseFloat(row[colMap.length]) : null,
                    'État': colMap.status !== undefined ? row[colMap.status] : null
                };
            }
        }
    }

    // 2. Load Grid
    console.log(`Loading grid from ${CONFIG.excelFile}...`);
    const planWb = XLSX.readFile(CONFIG.excelFile);
    const sheet = planWb.Sheets[CONFIG.sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref']);

    // Scan & Locate Stands
    const standRegex = /N°\s*(\d+)/i;
    const floorStands = [];

    for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
            const cellKey = XLSX.utils.encode_cell({ r, c });
            const cell = sheet[cellKey];
            if (!cell || !cell.v) continue;
            const match = String(cell.v).match(standRegex);

            if (match) {
                const id = String(parseInt(match[1], 10));
                floorStands.push({ id, r, c });
            }
        }
    }

    // 3. Generate Features
    const features = [];
    floorStands.forEach(s => {
        const meta = metadata[s.id] || {};
        const surface = parseFloat(meta['Surface']) || 9; // Fallback

        // PRIORITY: Use Metadata Width/Length
        let width = meta['Width'];
        let height = meta['Length'];

        // If missing, fallback to logic (or defaults)
        if (!width || !height) {
            // Sqrt fallback
            const side = Math.sqrt(surface);
            if (!width) width = side;
            if (!height) height = side;
        }

        // Generate Geometry
        // "Top-Left" Anchor
        const cornersGrid = [
            { r: s.r, c: s.c },           // TL
            { r: s.r, c: s.c + width },   // TR
            { r: s.r + height, c: s.c + width }, // BR
            { r: s.r + height, c: s.c },  // BL
            { r: s.r, c: s.c }            // Close
        ];

        const cornersGeo = cornersGrid.map(p => {
            const geo = gridToGeo(p.r, p.c);
            return [geo.lon, geo.lat];
        });

        features.push({
            type: "Feature",
            properties: {
                id: s.id,
                title: meta['Exposant'] || `Stand ${s.id}`,
                name: meta['Exposant'] || `Stand ${s.id}`,
                description: `<strong>Stand ${s.id}</strong><br>
Exhibitor: ${meta['Exposant'] || 'Available'}<br>
Surface: ${surface} m²<br>
Status: ${meta['État'] || 'Unknown'}<br>
Dimensions: ${Math.round(width * 10) / 10}m x ${Math.round(height * 10) / 10}m<br>
Location: Row ${s.r}, Col ${s.c}`,
                surface: surface,
                width: width,
                height: height,
                status: meta['État'] || 'Unknown',
                grid_row: s.r,
                grid_col: s.c
            },
            geometry: {
                type: "Polygon",
                coordinates: [cornersGeo]
            }
        });
    });

    const geojson = { type: "FeatureCollection", features: features };
    fs.writeFileSync('floorplan.geojson', JSON.stringify(geojson, null, 2));
    console.log(`Generated ${features.length} features in floorplan.geojson`);

} catch (e) {
    console.error("Error:", e);
}
