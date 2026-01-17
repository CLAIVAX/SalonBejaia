
const XLSX = require('xlsx');

const filename = 'Stand Info.xlsx';
const targetIds = ['3', '24', '18', '7'];

try {
    const wb = XLSX.readFile(filename);
    const sheet = wb.Sheets[wb.SheetNames[0]]; // Assume first sheet
    const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    // Robust Header Search
    let headerRowIndex = -1;
    for (let i = 0; i < json.length; i++) {
        const row = json[i];
        let matchCount = 0;
        if (row.some(c => typeof c === 'string' && (c.toLowerCase().includes('company') || c.toLowerCase().includes('exposant')))) matchCount++;
        if (row.some(c => typeof c === 'string' && (c.toLowerCase().includes('size') || c.toLowerCase().includes('surface')))) matchCount++;
        if (matchCount >= 2) {
            headerRowIndex = i;
            break;
        }
    }

    if (headerRowIndex === -1) throw new Error("Header not found");

    const headers = json[headerRowIndex];
    const colMap = {};
    headers.forEach((h, i) => {
        if (typeof h === 'string') {
            const lowerH = h.toLowerCase();
            if (lowerH.includes('n°') || lowerH.includes('no')) colMap.id = i;
            if (lowerH.includes('surface') || lowerH.includes('size')) colMap.surface = i;
        }
    });

    console.log('Stand Dimensions:');
    targetIds.forEach(id => {
        // Find row with this ID
        // Scan data rows
        for (let i = headerRowIndex + 1; i < json.length; i++) {
            const row = json[i];
            const rowId = String(parseInt(row[colMap.id], 10));
            if (rowId === id) {
                const surface = row[colMap.surface];
                console.log(`Stand ${id}: Surface ${surface}`);
                return;
            }
        }
        console.log(`Stand ${id}: Not Found`);
    });

} catch (e) {
    console.error(e);
}
