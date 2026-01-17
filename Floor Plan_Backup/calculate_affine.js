
// Solve Affine Transform
// Lat = A*r + B*c + C
// Lon = D*r + E*c + F

// Points: (Row, Col) -> (Lat, Lon)
// P1: Stand 3 Start (51, 7)
const p1_grid = { r: 51, c: 7 };
const p1_geo = { lat: 36.74363668569546, lon: 5.0593729575046495 };

// P2: Stand 24 UL (12, 7)
const p2_grid = { r: 12, c: 7 };
const p2_geo = { lat: 36.744007417956325, lon: 5.059653577849133 };

// P3: Stand 18 UR (6, 32 + 3.46) -> (6, 35.46)
const p3_grid = { r: 6, c: 35.46 };
const p3_geo = { lat: 36.743869612213786, lon: 5.059938986860516 };

// P4: Stand 7 BR (51 + 3.46, 32 + 3.46) -> (54.46, 35.46)
const p4_grid = { r: 54.46, c: 35.46 };
const p4_geo = { lat: 36.74349743899839, lon: 5.059664911022821 };

const points = [
    { r: p1_grid.r, c: p1_grid.c, lat: p1_geo.lat, lon: p1_geo.lon },
    { r: p2_grid.r, c: p2_grid.c, lat: p2_geo.lat, lon: p2_geo.lon },
    { r: p3_grid.r, c: p3_grid.c, lat: p3_geo.lat, lon: p3_geo.lon },
    { r: p4_grid.r, c: p4_grid.c, lat: p4_geo.lat, lon: p4_geo.lon }
];

// Simple Gaussian Elimination or just average slopes since grid is regular?
// Slopes:
// Lat per Row (P2 -> P1, Col 7): (P1.lat - P2.lat) / (51 - 12)
const dLat_dr_1 = (p1_geo.lat - p2_geo.lat) / (p1_grid.r - p2_grid.r); // -0.00037 / 39 = -9.5e-6
// Lat per Row (P3 -> P4, Col 35.46): (P4.lat - P3.lat) / (54.46 - 6)
const dLat_dr_2 = (p4_geo.lat - p3_geo.lat) / (p4_grid.r - p3_grid.r); // -0.00037 / 48.46 = -7.6e-6

// Lat per Col (P2 -> P3?? No, P2 is Row 12, P3 is Row 6).
// We need multivariate regression.

function solve(data, outputKey) {
    // X = [r, c, 1]
    // Y = [val]
    // Solve (X'X)B = X'Y -> B = (X'X)^-1 X'Y
    // Or just cramer/substitution for 3 points. 4 points is overdetermined -> Least Squares.

    // Construct Matrices 
    // XtX
    let s_rr = 0, s_rc = 0, s_r = 0;
    let s_cc = 0, s_c = 0;
    let s_1 = data.length;

    let s_yr = 0, s_yc = 0, s_y = 0;

    data.forEach(p => {
        const y = p[outputKey];
        s_rr += p.r * p.r;
        s_rc += p.r * p.c;
        s_r += p.r;
        s_cc += p.c * p.c;
        s_c += p.c;

        s_yr += p.r * y;
        s_yc += p.c * y;
        s_y += y;
    });

    // Manual 3x3 Inverse?
    // Matrix A:
    // [ s_rr  s_rc  s_r ]
    // [ s_rc  s_cc  s_c ]
    // [ s_r   s_c   s_1 ]

    // Vector B:
    // [ s_yr ]
    // [ s_yc ]
    // [ s_y  ]

    const det = s_rr * (s_cc * s_1 - s_c * s_c) -
        s_rc * (s_rc * s_1 - s_c * s_r) +
        s_r * (s_rc * s_c - s_cc * s_r);

    const detX = s_yr * (s_cc * s_1 - s_c * s_c) -
        s_rc * (s_yc * s_1 - s_c * s_y) +
        s_r * (s_yc * s_c - s_cc * s_y); // Replaced Col 1

    // Actually this is Cramers Rule.
    // Better: Gaussian Elimination of Augmented Matrix.

    const M = [
        [s_rr, s_rc, s_r, s_yr],
        [s_rc, s_cc, s_c, s_yc],
        [s_r, s_c, s_1, s_y]
    ];

    // Forward Eliminate
    for (let i = 0; i < 3; i++) {
        // Pivot
        let pivot = M[i][i];
        for (let j = i + 1; j < 3; j++) {
            const factor = M[j][i] / pivot;
            for (let k = i; k < 4; k++) {
                M[j][k] -= factor * M[i][k];
            }
        }
    }

    // Back Substitute
    const C3 = M[2][3] / M[2][2]; // C
    const C2 = (M[1][3] - M[1][2] * C3) / M[1][1]; // B
    const C1 = (M[0][3] - M[0][2] * C3 - M[0][1] * C2) / M[0][0]; // A

    return { A: C1, B: C2, C: C3 };
}

const latCoeffs = solve(points, 'lat');
const lonCoeffs = solve(points, 'lon');

console.log('Lat Coeffs:', latCoeffs);
console.log('Lon Coeffs:', lonCoeffs);

// Verify P1
const p1_lat = latCoeffs.A * 51 + latCoeffs.B * 7 + latCoeffs.C;
const p1_lon = lonCoeffs.A * 51 + lonCoeffs.B * 7 + lonCoeffs.C;

console.log('P1 Calculated:', p1_lat, p1_lon);
console.log('P1 Target:    ', p1_geo.lat, p1_geo.lon);
