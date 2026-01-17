
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const CONFIG = {
    infoFile: 'Stand Info.xlsx',
    dimsFile: 'stand_dims_box_scan.csv',
    outputFile: 'final_stand_data.csv'
};

try {
    console.log("Generating Final Stand Report...");

    // 1. Read Dimensions Scan (The "Box" dimensions)
    console.log(`Reading dimensions from ${CONFIG.dimsFile}...`);
    const dimsRaw = fs.readFileSync(CONFIG.dimsFile, 'utf8').split('\n').filter(l => l.trim().length > 0);
    const dimsHeader = dimsRaw[0].split(',');
    const dimsMap = {}; // ID -> { cols, rows }

    for (let i = 1; i < dimsRaw.length; i++) {
        const parts = dimsRaw[i].split(',');
        // CSV: ID,Width_m,Length_m,Top,Left,Right,Bottom
        // Width_m = Columns, Length_m = Rows
        const id = parts[0].trim();
        const cols = parts[1].trim();
        const rows = parts[2].trim();
        dimsMap[id] = { cols, rows };
    }

    // 2. Read Stand Info (Metadata) with Robust Header Search
    console.log(`Reading metadata from ${CONFIG.infoFile}...`);
    const wb = XLSX.readFile(CONFIG.infoFile);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 }); // Read as arrays

    // Find Header Row
    let headerRowIndex = -1;
    for (let i = 0; i < rawData.length; i++) {
        const row = rawData[i];
        if (row && row.some(c => typeof c === 'string' && (c.toLowerCase().includes('exposant') || c.toLowerCase().includes('company')))) {
            headerRowIndex = i;
            break;
        }
    }
    if (headerRowIndex === -1 && rawData.length > 0) headerRowIndex = 0; // Fallback

    const headers = rawData[headerRowIndex];
    let colId = -1, colComp = -1, colArea = -1;

    headers.forEach((h, i) => {
        if (typeof h === 'string') {
            const low = h.toLowerCase();
            if (low.includes('n°') || low.includes('no') || low.includes('stand')) colId = i;
            if (low.includes('exposant') || low.includes('company')) colComp = i;
            if (low.includes('surface') || low.includes('area')) colArea = i;
        }
    });

    const infoList = [];
    for (let i = headerRowIndex + 1; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || row.length === 0) continue;
        const idVal = row[colId];
        if (idVal) {
            infoList.push({
                "N°": idVal,
                "Exposant": row[colComp],
                "Surface": row[colArea]
            });
        }
    }

    // 3. Merge
    const mergedData = [];

    infoList.forEach(row => {
        const id = String(row["N°"]).trim();
        // Skip junk
        if (!parseInt(id)) return;

        const company = row["Exposant"] || "Unknown";
        const area = row["Surface"] || "";

        // Get Dims
        const dims = dimsMap[id] || { cols: "N/A", rows: "N/A" };

        mergedData.push({
            "Stand ID": id,
            "Company Name": company,
            "Area (m2)": area,
            "Columns": dims.cols,
            "Rows": dims.rows
        });
    });

    mergedData.sort((a, b) => parseInt(a["Stand ID"]) - parseInt(b["Stand ID"]));

    // 4. Output CSV
    const csvHeader = ["Stand ID", "Company Name", "Area (m2)", "Number of Columns", "Number of Rows"];
    let csvOut = csvHeader.join(',') + "\n";

    mergedData.forEach(item => {
        // simple CSV escaping
        const name = `"${String(item["Company Name"]).replace(/"/g, '""')}"`;
        const line = [
            item["Stand ID"],
            name,
            item["Area (m2)"],
            item["Columns"],
            item["Rows"]
        ].join(',');
        csvOut += line + "\n";
    });

    fs.writeFileSync(CONFIG.outputFile, csvOut);
    console.log(`Successfully saved ${mergedData.length} records to ${CONFIG.outputFile}`);

    // Print Table Sample
    console.log("\nSample Data:");
    console.log(csvHeader.join('\t'));
    mergedData.slice(0, 5).forEach(m => {
        console.log(`${m["Stand ID"]}\t${m["Company Name"].substring(0, 20)}\t${m["Area (m2)"]}\t${m["Columns"]}\t${m["Rows"]}`);
    });

} catch (e) {
    console.error("Error:", e);
}
