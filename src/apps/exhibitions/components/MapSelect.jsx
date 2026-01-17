import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Search, Layers, Box, Compass, Maximize } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const STYLES = {
    // We will combine sources to allow easy toggling
    combined: {
        "version": 8,
        "sources": {
            "osm": {
                "type": "raster",
                "tiles": ["https://a.tile.openstreetmap.org/{z}/{x}/{y}.png"],
                "tileSize": 256,
                "attribution": "&copy; OpenStreetMap"
            },
            "satellite": {
                "type": "raster",
                "tiles": ["https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"],
                "tileSize": 256,
                "attribution": "&copy; Google"
            }
        },
        "layers": [
            { "id": "base-osm", "type": "raster", "source": "osm", "paint": { "raster-opacity": 0.9 } },
            { "id": "base-sat", "type": "raster", "source": "satellite", "layout": { "visibility": "none" } }
        ]
    }
};

const MapSelect = ({ onSelect }) => {
    const { t } = useTranslation();
    const mapContainer = useRef(null);
    const map = useRef(null);
    const [is3D, setIs3D] = useState(true);
    const [isSat, setIsSat] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [floorPlanData, setFloorPlanData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (map.current) return;

        map.current = new maplibregl.Map({
            container: mapContainer.current,
            style: STYLES.combined,
            center: [5.05963, 36.7438],
            zoom: 18,
            pitch: 45
        });

        // Exhibition Center Coordinates
        const CENTER_COORDS = [5.0597, 36.7437];
        const MAX_DISTANCE_METERS = 30;
        let userMarker = null;

        // Haversine Distance Formula
        const getDistance = (coord1, coord2) => {
            const R = 6371e3; // Earth radius in meters
            const φ1 = coord1[1] * Math.PI / 180;
            const φ2 = coord2[1] * Math.PI / 180;
            const Δφ = (coord2[1] - coord1[1]) * Math.PI / 180;
            const Δλ = (coord2[0] - coord1[0]) * Math.PI / 180;

            const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

            return R * c;
        };

        // Geolocation Tracking
        if (navigator.geolocation) {
            navigator.geolocation.watchPosition(
                (position) => {
                    const userCoords = [position.coords.longitude, position.coords.latitude];
                    const distance = getDistance(CENTER_COORDS, userCoords);

                    if (distance <= MAX_DISTANCE_METERS) {
                        // User is within range
                        if (!userMarker) {
                            // Create Marker if it doesn't exist
                            const el = document.createElement('div');
                            el.className = 'user-location-marker';

                            const dot = document.createElement('div');
                            dot.className = 'user-location-dot';

                            const pulse = document.createElement('div');
                            pulse.className = 'user-location-pulse';

                            el.appendChild(dot);
                            el.appendChild(pulse);

                            userMarker = new maplibregl.Marker({ element: el })
                                .setLngLat(userCoords)
                                .addTo(map.current);
                        } else {
                            // Update existing marker
                            userMarker.setLngLat(userCoords);
                            // Ensure it's visible (in case it was hidden?) - Markers are visible by default once added
                            userMarker.getElement().style.display = 'block';
                        }
                    } else {
                        // User is too far
                        if (userMarker) {
                            userMarker.getElement().style.display = 'none';
                        }
                    }
                },
                (error) => {
                    console.warn("Geolocation error:", error);
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 5000,
                    timeout: 5000
                }
            );
        }

        map.current.on('load', async () => {
            try {
                // Fetch GeoJSON
                const response = await fetch('/floorplan.geojson');
                const data = await response.json();
                setFloorPlanData(data);
                addStandsToMap(map.current, data, is3D);
                focusOnPlan(map.current, data);
            } catch (error) {
                console.error("Error loading floor plan:", error);
            } finally {
                setIsLoading(false);
            }
        });

        // Click handler
        map.current.on('click', 'stands-fill', (e) => {
            const props = e.features[0].properties;

            // Removed 'Disponible' check so all stands are clickable
            // if (props.Status !== 'Disponible') return;

            // Show popup
            new maplibregl.Popup()
                .setLngLat(e.lngLat)
                .setHTML(props.description || `<strong>Stand ${props.id}</strong>`)
                .addTo(map.current);

            // Trigger selection
            if (onSelect) {
                const standData = {
                    standId: props.id,
                    standType: props.type || 'Standard',
                    standSize: typeof props.surface === 'number' ? props.surface : parseFloat(props.surface || 9),
                    exposant: props.Exposant
                };
                onSelect(standData);
            }
        });

        // Hover cursor
        map.current.on('mouseenter', 'stands-fill', (e) => {
            map.current.getCanvas().style.cursor = 'pointer';
        });
        map.current.on('mouseleave', 'stands-fill', () => {
            map.current.getCanvas().style.cursor = '';
        });

    }, []);

    // Effect to handle 3D toggle updates
    useEffect(() => {
        if (!map.current || !map.current.getLayer('stands-extrusion')) return;

        const m = map.current;
        m.setPaintProperty('stands-extrusion', 'fill-extrusion-opacity', is3D ? 0.7 : 0);
        m.setPaintProperty('stands-fill', 'fill-opacity', is3D ? 0.2 : 0.6);
        m.setPaintProperty('stands-outline', 'line-opacity', is3D ? 0 : 0.8);

        if (is3D) {
            if (m.getPitch() === 0) m.easeTo({ pitch: 45 });
        } else {
            m.easeTo({ pitch: 0, bearing: 0 });
        }

    }, [is3D]);

    // Effect for Satellite Toggle
    useEffect(() => {
        if (!map.current || !map.current.getLayer('base-sat')) return;
        const visibility = isSat ? 'visible' : 'none';
        map.current.setLayoutProperty('base-sat', 'visibility', visibility);
    }, [isSat]);


    const addStandsToMap = (m, data, startIs3D) => {
        if (m.getSource('stands')) return;

        m.addSource('stands', { 'type': 'geojson', 'data': data, 'generateId': true });

        // All stands green '#10b981'
        const colorExpr = '#10b981';

        m.addLayer({
            'id': 'stands-extrusion',
            'type': 'fill-extrusion',
            'source': 'stands',
            'paint': {
                'fill-extrusion-color': colorExpr,
                'fill-extrusion-height': 1,
                'fill-extrusion-opacity': startIs3D ? 0.7 : 0,
                'fill-extrusion-base': 0
            }
        });

        m.addLayer({
            'id': 'stands-fill',
            'type': 'fill',
            'source': 'stands',
            'paint': {
                'fill-color': colorExpr,
                'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.9, startIs3D ? 0.2 : 0.6]
            }
        });

        m.addLayer({
            'id': 'stands-outline',
            'type': 'line',
            'source': 'stands',
            'paint': { 'line-color': '#ffffff', 'line-width': 1.5, 'line-opacity': startIs3D ? 0 : 0.8 }
        });

        // Entrance Markers (DOM-based)
        const entranceFeatures = data.features.filter(f => f.properties.type === 'entrance');

        entranceFeatures.forEach((entranceFeature) => {
            const el = document.createElement('div');
            el.className = 'entrance-marker';
            el.style.pointerEvents = 'none';

            const content = document.createElement('div');
            content.innerHTML = 'ENTRÉE / SORTIE';
            // Inline styles for the marker content
            Object.assign(content.style, {
                backgroundColor: 'white',
                color: '#dc2626',
                padding: '3px 6px',
                borderRadius: '3px',
                border: '1.5px solid #dc2626',
                fontWeight: 'bold',
                fontSize: '12px',
                textAlign: 'center',
                whiteSpace: 'nowrap',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                transformOrigin: 'center bottom',
                transition: 'transform 0.1s ease-out'
            });

            el.appendChild(content);

            new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat(entranceFeature.geometry.coordinates)
                .addTo(m);
        });

        // Zoom Scaling Logic (attached to map instance)
        const updateMarkerVisibility = () => {
            const zoom = m.getZoom();
            // Scale factor logic from preview
            let scale = Math.pow(2, zoom - 20.5);

            document.querySelectorAll('.entrance-marker').forEach(el => {
                if (zoom < 16) {
                    el.style.display = 'none';
                } else {
                    el.style.display = 'block';
                    if (el.firstChild) {
                        el.firstChild.style.transform = `scale(${scale})`;
                    }
                }
            });
        };

        m.on('zoom', updateMarkerVisibility);
        updateMarkerVisibility(); // Initial call
    };

    const focusOnPlan = (m, data) => {
        if (!data) return;
        const bounds = new maplibregl.LngLatBounds();
        data.features.forEach(f => {
            if (f.geometry.type === 'Polygon') f.geometry.coordinates[0].forEach(coord => bounds.extend(coord));
        });
        m.fitBounds(bounds, { padding: 100, duration: 1000 });
    };

    // Search Logic
    const handleSearch = (e) => {
        const query = e.target.value.toLowerCase();
        setSearchTerm(query);

        if (!query || !floorPlanData) {
            setSearchResults([]);
            return;
        }

        const filtered = floorPlanData.features.filter(f => {
            const props = f.properties;
            // Only search available stands? Or all? User said "Only stands with available... can be selected"
            // Assuming search should probably find RESERVED ones too so people can see who is there?
            // "User cannot show info of the stand with status=Reserve"
            // So search results for Reserved stands might be useless if they can't see info.
            // Let's hide Reserved from search too to be safe/consistent.
            // Removed 'Disponible' check for search as well
            // if (props.Status !== 'Disponible') return false;

            return props.id.toString().toLowerCase().includes(query) ||
                (props.Exposant && props.Exposant.toLowerCase().includes(query));
        }).slice(0, 5);

        setSearchResults(filtered);
    };

    const zoomToStand = (id) => {
        const feature = floorPlanData.features.find(f => f.properties.id.toString() === id.toString());
        if (feature) {
            const bounds = new maplibregl.LngLatBounds();
            feature.geometry.coordinates[0].forEach(coord => bounds.extend(coord));
            map.current.fitBounds(bounds, { padding: 150, duration: 1000 });

            const center = bounds.getCenter();
            new maplibregl.Popup()
                .setLngLat(center)
                .setHTML(feature.properties.description)
                .addTo(map.current);

            setSearchResults([]);
            setSearchTerm(`Stand ${id}`);
        }
    };

    return (
        <div className="relative w-full md:w-[90%] mx-auto h-[450px] md:h-[540px] rounded-xl overflow-hidden border border-gray-200">
            {/* Map Container */}
            <div ref={mapContainer} className="w-full h-full" />

            {/* Search Tool */}
            <div className="absolute top-4 left-4 right-4 md:right-auto z-10 w-auto md:w-80">
                <div className="bg-white/90 backdrop-blur-sm p-3 rounded-xl flex items-center shadow-lg border border-gray-100">
                    <Search size={18} className="text-gray-400 mr-2" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={handleSearch}
                        placeholder={t('stand_selection.search_placeholder')}
                        className="bg-transparent border-none outline-none w-full text-sm text-gray-800 placeholder-gray-400"
                    />
                </div>
                {/* Results Dropdown */}
                {searchResults.length > 0 && (
                    <div className="bg-white/95 backdrop-blur-sm mt-2 rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                        {searchResults.map(f => (
                            <div
                                key={f.properties.id}
                                onClick={() => zoomToStand(f.properties.id)}
                                className="p-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                            >
                                <div className="font-semibold text-sm text-gray-800">Stand {f.properties.id}</div>
                                <div className="text-xs text-gray-500">{f.properties.Exposant || 'Disponible'}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Tools */}
            <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
                <div className="bg-white/90 backdrop-blur-sm p-1 rounded-xl shadow-lg border border-gray-100 flex flex-col">
                    <button
                        onClick={() => setIsSat(!isSat)}
                        className={`p-2 hover:bg-gray-100 rounded-lg transition-colors ${isSat ? 'text-primary bg-indigo-50' : 'text-gray-600'}`}
                        title="Vue Satellite"
                    >
                        <Layers size={20} />
                    </button>
                    <button
                        onClick={() => setIs3D(!is3D)}
                        className={`p-2 hover:bg-gray-100 rounded-lg transition-colors ${is3D ? 'text-primary bg-indigo-50' : 'text-gray-600'}`}
                        title="3D"
                    >
                        <Box size={20} />
                    </button>
                    <button
                        onClick={() => map.current?.easeTo({ pitch: 0, bearing: 0 })}
                        className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
                        title="Reset View"
                    >
                        <Compass size={20} />
                    </button>
                </div>
                <div className="bg-white/90 backdrop-blur-sm p-1 rounded-xl shadow-lg border border-gray-100">
                    <button
                        onClick={() => focusOnPlan(map.current, floorPlanData)}
                        className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
                        title="Centrer"
                    >
                        <Maximize size={20} />
                    </button>
                </div>
            </div>



            {isLoading && (
                <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-50 backdrop-blur-sm">
                    <div className="text-gray-600 font-medium">Chargement du plan...</div>
                </div>
            )}
        </div>
    );
};

export default MapSelect;
