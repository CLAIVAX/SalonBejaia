
const XLSX = require('xlsx');
const filename = 'Stand Info.xlsx';
const wb = XLSX.readFile(filename);
const sheet = wb.Sheets[wb.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

console.log("Rows 0-5:");
for (let i = 0; i < 6; i++) {
    console.log(`Row ${i}:`, JSON.stringify(data[i]));
}
