
const ExcelJS = require('exceljs');
const fs = require('fs');

// --- P1-ONLY CONFIG ---
const CONFIG = {
    // Anchor Point P1 (Stand 3 Bottom-Left)
    p1: {
        grid: { r: 52, c: 6 },
        geo: { lon: 5.0593729575046495, lat: 36.74363668569546 }
    },
    // Meters to Degrees at ~36.7N
    scales: {
        latPerMeter: 1 / 110940, // ~36.7N
        lonPerMeter: 1 / 89255,  // ~36.7N * cos(36.7)
    },
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metaFile: 'Stand Info.xlsx'
};

function gridToGeo(r, c) {
    const dRows = CONFIG.p1.grid.r - r; // Row decreasing = Moving North
    const dCols = c - CONFIG.p1.grid.c; // Col increasing = Moving East

    const lat = CONFIG.p1.geo.lat + (dRows * CONFIG.scales.latPerMeter);
    const lon = CONFIG.p1.geo.lon + (dCols * CONFIG.scales.lonPerMeter);
    return { lat, lon };
}

async function run() {
    console.log("Loading Workbooks...");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(CONFIG.excelFile);
    const sheet = workbook.getWorksheet(CONFIG.sheetName);

    // 1. Load Metadata
    const metadata = {};
    if (fs.existsSync(CONFIG.metaFile)) {
        const XLSX = require('xlsx');
        const metaWb = XLSX.readFile(CONFIG.metaFile);
        const rawMeta = XLSX.utils.sheet_to_json(metaWb.Sheets[metaWb.SheetNames[0]], { header: 1 });

        let head = -1;
        for (let i = 0; i < rawMeta.length; i++) {
            if (rawMeta[i].some(c => typeof c === 'string' && (c.toLowerCase().includes('company') || c.toLowerCase().includes('exposant')))) {
                head = i; break;
            }
        }
        if (head !== -1) {
            const rowH = rawMeta[head];
            let cId = -1, cComp = -1, cArea = -1;
            rowH.forEach((h, i) => {
                if (typeof h === 'string') {
                    const l = h.toLowerCase();
                    if (l.includes('n°') || l.includes('status')) cId = i;
                    if (l.includes('company') || l.includes('exposant')) cComp = i;
                    if (l.includes('surface') || l.includes('area')) cArea = i;
                }
            });
            for (let i = head + 1; i < rawMeta.length; i++) {
                const r = rawMeta[i];
                if (r[cId]) metadata[String(parseInt(r[cId]))] = { company: r[cComp], area: r[cArea] };
            }
        }
    }

    // 2. Scan All Stands
    const standRegex = /N°\s*(\d+)\b/i;
    const stands = [];
    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value && standRegex.test(String(cell.value))) {
                const match = String(cell.value).match(standRegex);
                stands.push({ id: match[1], r: rowNumber, c: colNumber });
            }
        });
    });

    console.log(`Found ${stands.length} stands. Processing...`);

    function hasBorder(r, c, side) {
        const cell = sheet.getCell(r, c);
        if (!cell.border || !cell.border[side]) return false;
        return cell.border[side].style && cell.border[side].style !== 'none';
    }

    const features = [];
    for (const stand of stands) {
        let leftC = stand.c, rightC = stand.c;
        while (leftC > 1 && !hasBorder(stand.r, leftC, 'left') && !hasBorder(stand.r, leftC - 1, 'right')) leftC--;
        while (rightC < 100 && !hasBorder(stand.r, rightC, 'right') && !hasBorder(stand.r, rightC + 1, 'left')) rightC++;

        let topR = stand.r, bottomR = stand.r;
        while (topR > 1 && !hasBorder(topR, stand.c, 'top') && !hasBorder(topR - 1, stand.c, 'bottom')) topR--;
        while (bottomR < 200 && !hasBorder(bottomR, stand.c, 'bottom') && !hasBorder(bottomR + 1, stand.c, 'top')) bottomR++;

        const width = rightC - leftC + 1;
        const length = bottomR - topR + 1;

        const corners = [
            { r: topR, c: leftC },
            { r: topR, c: rightC + 1 },
            { r: bottomR + 1, c: rightC + 1 },
            { r: bottomR + 1, c: leftC },
            { r: topR, c: leftC }
        ];

        const coords = corners.map(p => {
            const geo = gridToGeo(p.r, p.c);
            return [geo.lon, geo.lat];
        });

        const meta = metadata[stand.id] || { company: 'Available', area: width * length };

        features.push({
            type: "Feature",
            id: parseInt(stand.id),
            properties: {
                id: stand.id,
                title: meta.company || `Stand ${stand.id}`,
                name: meta.company || `Stand ${stand.id}`,
                surface: meta.area,
                width: width,
                height: length,
                description: `<strong>Stand ${stand.id}</strong><br>Exhibitor: ${meta.company}<br>Surface: ${meta.area} m²<br>Size: ${width}m x ${length}m`
            },
            geometry: {
                type: "Polygon",
                coordinates: [coords]
            }
        });
    }

    const geojson = { type: "FeatureCollection", features };
    fs.writeFileSync('floorplan.geojson', JSON.stringify(geojson, null, 2));
    console.log(`Generated floorplan.geojson (P1-Only Anchor) with ${features.length} features.`);
}

run().catch(console.error);
