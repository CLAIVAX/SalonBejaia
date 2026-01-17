const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const CONFIG = {
    infoFile: 'Stand Info.xlsx',
    geojsonFile: 'floorplan.geojson',
    outputFile: 'floorplan.geojson' // Overwrite with updated properties
};

try {
    console.log("Updating GeoJSON Properties...");

    // 1. Read Stand Info (Metadata)
    console.log(`Reading metadata from ${CONFIG.infoFile}...`);
    const wb = XLSX.readFile(CONFIG.infoFile);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    // Find Header Row (expecting "Stand N°" and "Company")
    let headerRowIndex = -1;
    for (let i = 0; i < rawData.length; i++) {
        const row = rawData[i];
        if (row && row.some(c => typeof c === 'string' && (c.toLowerCase().includes('company') || c.toLowerCase().includes('exposant')))) {
            headerRowIndex = i;
            break;
        }
    }

    if (headerRowIndex === -1) {
        throw new Error("Could not find header row in Stand Info.xlsx");
    }

    const headers = rawData[headerRowIndex];
    let colId = -1, colComp = -1;

    headers.forEach((h, i) => {
        if (typeof h === 'string') {
            const low = h.toLowerCase();
            if (low.includes('n°') || low.includes('no') || low.includes('stand')) colId = i;
            if (low.includes('company') || low.includes('exposant')) colComp = i;
        }
    });

    const infoMap = {}; // ID -> Company Name
    for (let i = headerRowIndex + 1; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || row.length === 0) continue;
        const idVal = row[colId];
        const compVal = row[colComp];
        if (idVal) {
            infoMap[String(idVal).trim()] = (compVal && String(compVal).trim()) ? String(compVal).trim() : "Available";
        }
    }

    // 2. Read GeoJSON
    console.log(`Reading GeoJSON from ${CONFIG.geojsonFile}...`);
    const geojson = JSON.parse(fs.readFileSync(CONFIG.geojsonFile, 'utf8'));

    // 3. Update Properties
    geojson.features.forEach(feature => {
        const id = String(feature.properties.id).trim();
        const companyName = infoMap[id] || "Available";

        // Update title
        feature.properties.title = companyName;

        // Remove name property
        delete feature.properties.name;

        // Update description to reflect new company name if it contains "Exhibitor: ..."
        if (feature.properties.description) {
            feature.properties.description = feature.properties.description.replace(/Exhibitor: [^<]+/, `Exhibitor: ${companyName}`);
        }
    });

    // 4. Save updated GeoJSON
    fs.writeFileSync(CONFIG.outputFile, JSON.stringify(geojson, null, 2));
    console.log(`Successfully updated ${geojson.features.length} features in ${CONFIG.outputFile}`);

} catch (e) {
    console.error("Error:", e);
    process.exit(1);
}
