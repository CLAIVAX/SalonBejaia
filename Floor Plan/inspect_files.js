
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const files = [
    'Salon et Foire 2026.xlsx',
    'Stand Info.xlsx'
];

files.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (!fs.existsSync(filePath)) {
        console.log(`File not found: ${file}`);
        return;
    }

    console.log(`\nAnalyzing ${file}:`);
    try {
        const workbook = XLSX.readFile(filePath);
        console.log(`Sheets: ${workbook.SheetNames.join(', ')}`);

        workbook.SheetNames.forEach(sheetName => {
            const sheet = workbook.Sheets[sheetName];
            console.log(`\n  Sheet: ${sheetName}`);
            const range = XLSX.utils.decode_range(sheet['!ref']);
            console.log(`  Range: ${sheet['!ref']} (Rows: ${range.e.r - range.s.r + 1}, Cols: ${range.e.c - range.s.c + 1})`);

            // Print first 10 rows as JSON to see structure
            const data = XLSX.utils.sheet_to_json(sheet, { header: 1, range: 10 });
            console.log('  Head (first 10 rows):');
            console.log(JSON.stringify(data, null, 2));

            // Check for merged cells (stands often use merged cells)
            if (sheet['!merges']) {
                console.log(`  Merged cells count: ${sheet['!merges'].length}`);
                console.log(`  First 5 merges:`, JSON.stringify(sheet['!merges'].slice(0, 5)));
            }
        });
    } catch (e) {
        console.log(`Error reading ${file}: ${e.message}`);
    }
});
