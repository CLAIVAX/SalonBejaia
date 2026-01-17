
const fs = require('fs');

try {
    const geojson = JSON.parse(fs.readFileSync('floorplan.geojson', 'utf8'));

    // Header
    // 1 cell = 1 meter, so Width = Col Span, Height = Row Span
    let csvContent = "ID,Name,Col_Span,Row_Span\n";

    // Sort by ID
    const features = geojson.features.sort((a, b) => {
        return parseInt(a.properties.id) - parseInt(b.properties.id);
    });

    features.forEach(f => {
        const p = f.properties;
        const name = `"${(p.name || '').replace(/"/g, '""')}"`;

        // Round to nearest integer for grid cells (though usually they are integers or .5)
        // If the user wants precise 1m=1cell count, we return the dimension value.
        // Assuming "number of columns" implies an integer count?
        // Most dimensions are integer, some are X.5. 
        // I will provide the exact calculated value as "Span".

        const row = [
            p.id,
            name,
            p.width,  // Width in meters = Width in columns
            p.height  // Height in meters = Height in rows
        ].join(',');

        csvContent += row + "\n";
    });

    fs.writeFileSync('stand_grid_spans.csv', csvContent);
    console.log("Successfully saved stand_grid_spans.csv");

} catch (e) {
    console.error("Error generating CSV:", e);
}
