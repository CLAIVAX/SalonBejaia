
const XLSX = require('xlsx');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

console.log("Reading file with cellStyles: true...");
// Read with style options
const wb = XLSX.readFile(filename, { cellStyles: true, cellNF: true, cellDates: true });
const sheet = wb.Sheets[sheetName];

// Stand 4 is at H52 (Row 51, Col 7) - Wait, previous log said P52?
// Let's re-verify Stand 4 location from previous step output (Step 417 says Row 51, Col 15 -> P52).
// Step 417: "Grid Position: Stand 4 is at Row 51, Col 15 (P52)"

const cellAddr = 'P52';
const cell = sheet[cellAddr];

console.log(`Inspecting Cell ${cellAddr}:`);
console.log("Value:", cell ? cell.v : "null");
console.log("Style Object keys:", cell && cell.s ? Object.keys(cell.s) : "No style object");

if (cell && cell.s && cell.s.border) {
    console.log("Border Info:", JSON.stringify(cell.s.border, null, 2));
} else {
    console.log("No specific border info found on this cell.");
}

// Check neighbor P53 (Right)
const nextCell = sheet['Q52'];
console.log("Neighbor Q52 Style:", nextCell && nextCell.s ? JSON.stringify(nextCell.s.border) : "None");
