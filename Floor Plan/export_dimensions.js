
const fs = require('fs');

try {
    const geojson = JSON.parse(fs.readFileSync('floorplan.geojson', 'utf8'));

    // Header
    let csvContent = "ID,Name,Surface_m2,Width_m,Length_m,Status,Grid_Row,Grid_Col\n";

    // Sort by ID
    const features = geojson.features.sort((a, b) => {
        return parseInt(a.properties.id) - parseInt(b.properties.id);
    });

    features.forEach(f => {
        const p = f.properties;
        // Escape name for CSV
        const name = `"${(p.name || '').replace(/"/g, '""')}"`;

        const row = [
            p.id,
            name,
            p.surface,
            p.width,
            p.height, // Length
            p.status,
            p.grid_row,
            p.grid_col
        ].join(',');

        csvContent += row + "\n";
    });

    fs.writeFileSync('stand_dimensions_final.csv', csvContent);
    console.log("Successfully saved stand_dimensions_final.csv");

} catch (e) {
    console.error("Error generating CSV:", e);
}
