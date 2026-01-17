
const fs = require('fs');

const geojson = JSON.parse(fs.readFileSync('floorplan.geojson', 'utf8'));

const targetIds = ['2', '3'];
const filtered = geojson.features.filter(f => targetIds.includes(f.properties.id));

const result = {
    type: "FeatureCollection",
    features: filtered
};

console.log(JSON.stringify(result, null, 2));
