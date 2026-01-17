
const ExcelJS = require('exceljs');
const fs = require('fs');

// --- Final Calibration Coefficients ---
const CONFIG = {
    lat: { A: -0.000007819031607260314, B: -0.000004641955310912229, C: 36.74406883644277 },
    lon: { A: -0.00000583898535494158, B: 0.000010055198532908964, C: 5.059616428075632 },
    excelFile: 'Salon et Foire 2026.xlsx',
    sheetName: 'Salon regional 26',
    metaFile: 'Stand Info.xlsx'
};

function gridToGeo(r, c) {
    const lat = CONFIG.lat.A * r + CONFIG.lat.B * c + CONFIG.lat.C;
    const lon = CONFIG.lon.A * r + CONFIG.lon.B * c + CONFIG.lon.C;
    return { lat, lon };
}

async function run() {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(CONFIG.excelFile);
    const sheet = workbook.getWorksheet(CONFIG.sheetName);

    // 1. Get Metadata (Robustly)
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
            let cId = -1, cComp = -1, cArea = -1, cStatus = -1;
            rowH.forEach((h, i) => {
                if (typeof h === 'string') {
                    const l = h.toLowerCase();
                    if (l.includes('n°')) cId = i;
                    if (l.includes('company') || l.includes('exposant')) cComp = i;
                    if (l.includes('surface') || l.includes('area')) cArea = i;
                    if (l.includes('status')) cStatus = i;
                }
            });
            for (let i = head + 1; i < rawMeta.length; i++) {
                const r = rawMeta[i];
                if (r[cId]) {
                    metadata[String(parseInt(r[cId]))] = {
                        company: r[cComp] || '',
                        status: r[cStatus] || 'Unknown',
                        area: r[cArea]
                    };
                }
            }
        }
    }

    // 2. Scan All Stands via Borders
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

        const INSET = 0.05; // 5cm inset for separation
        const corners = [
            { r: topR + INSET, c: leftC + INSET },
            { r: topR + INSET, c: rightC + 1 - INSET },
            { r: bottomR + 1 - INSET, c: rightC + 1 - INSET },
            { r: bottomR + 1 - INSET, c: leftC + INSET },
            { r: topR + INSET, c: leftC + INSET }
        ];

        const coords = corners.map(p => {
            const geo = gridToGeo(p.r, p.c);
            return [geo.lon, geo.lat];
        });

        const meta = metadata[stand.id] || { company: '', status: 'Available', area: width * length };

        features.push({
            type: "Feature",
            id: parseInt(stand.id),
            properties: {
                id: stand.id,
                Exposant: meta.company,
                Status: meta.status,
                surface: meta.area || (width * length),
                width: width,
                height: length,
                description: `<strong>Stand ${stand.id}</strong><br>Exposant: ${meta.company}<br>Status: ${meta.status}<br>Surface: ${meta.area || (width * length)} m²<br>Dimensions : ${width} m x ${length} m`
            },
            geometry: {
                type: "Polygon",
                coordinates: [coords]
            }
        });
    }

    const geojson = { type: "FeatureCollection", features };
    fs.writeFileSync('floorplan.geojson', JSON.stringify(geojson, null, 2));
    console.log(`Generated floorplan.geojson with ${features.length} features.`);
}

run().catch(console.error);
