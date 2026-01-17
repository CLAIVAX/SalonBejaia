
const ExcelJS = require('exceljs');

const filename = 'Salon et Foire 2026.xlsx';
const sheetName = 'Salon regional 26';

async function findCalibrationPoints() {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filename);
    const sheet = workbook.getWorksheet(sheetName);

    const targets = ['3', '24', '18', '7'];
    const results = {};

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
            if (cell.value) {
                const match = String(cell.value).match(/N°\s*(\d+)\b/i);
                if (match && targets.includes(match[1])) {
                    results[match[1]] = { r: rowNumber, c: colNumber };
                }
            }
        });
    });

    function hasBorder(r, c, side) {
        const cell = sheet.getCell(r, c);
        if (!cell.border || !cell.border[side]) return false;
        return cell.border[side].style && cell.border[side].style !== 'none';
    }

    function getBox(id, r, c) {
        let leftC = c, rightC = c;
        while (leftC > 1 && !hasBorder(r, leftC, 'left') && !hasBorder(r, leftC - 1, 'right')) leftC--;
        while (rightC < 100 && !hasBorder(r, rightC, 'right') && !hasBorder(r, rightC + 1, 'left')) rightC++;

        let topR = r, bottomR = r;
        while (topR > 1 && !hasBorder(topR, c, 'top') && !hasBorder(topR - 1, c, 'bottom')) topR--;
        while (bottomR < 200 && !hasBorder(bottomR, c, 'bottom') && !hasBorder(bottomR + 1, c, 'top')) bottomR++;

        return { topR, leftC, bottomR, rightC };
    }

    const P1_3 = getBox('3', results['3'].r, results['3'].c);
    console.log(`P1: Stand 3 Bottom-Left is R${P1_3.bottomR}C${P1_3.leftC}`);

    const P2_24 = getBox('24', results['24'].r, results['24'].c);
    console.log(`P2: Stand 24 Upper-Left is R${P2_24.topR}C${P2_24.leftC}`);

    const P3_18 = getBox('18', results['18'].r, results['18'].c);
    console.log(`P3: Stand 18 Upper-Right is R${P3_18.topR}C${P3_18.rightC}`);

    const P4_7 = getBox('7', results['7'].r, results['7'].c);
    console.log(`P4: Stand 7 Bottom-Right is R${P4_7.bottomR}C${P4_7.rightC}`);
}

findCalibrationPoints().catch(console.error);
