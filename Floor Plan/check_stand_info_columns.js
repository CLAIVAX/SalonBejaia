
const XLSX = require('xlsx');

const filename = 'Stand Info.xlsx';

try {
    const wb = XLSX.readFile(filename);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json(sheet);

    console.log("Checking first 3 rows of Stand Info.xlsx:");
    if (rawData.length > 0) {
        console.log("Keys:", Object.keys(rawData[0]));
        console.log("Row 0:", JSON.stringify(rawData[0], null, 2));
        console.log("Row 1:", JSON.stringify(rawData[1], null, 2));
        console.log("Row 2:", JSON.stringify(rawData[2], null, 2));
    } else {
        console.log("File is empty or could not be parsed.");
    }
} catch (e) {
    console.error("Error reading file:", e);
}
