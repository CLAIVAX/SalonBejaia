
const fs = require('fs');
const geojson = JSON.parse(fs.readFileSync('floorplan.geojson', 'utf8'));

console.log(`Total Features: ${geojson.features.length}`);
const sample = geojson.features[0];
console.log('First Feature Properties:', JSON.stringify(sample.properties, null, 2));

// Check coordinates roughly
const coords = sample.geometry.coordinates[0][0];
console.log(`First Coordinate (Lon, Lat): ${coords.join(', ')}`);
