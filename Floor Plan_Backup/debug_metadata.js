
const XLSX = require('xlsx');
const filename = 'Stand Info.xlsx';
const wb = XLSX.readFile(filename);
const sheet = wb.Sheets[wb.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }); // Array of arrays
console.log("First 3 rows:");
console.log(JSON.stringify(data.slice(0, 20), null, 2));
