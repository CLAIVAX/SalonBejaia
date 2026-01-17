
function solve(data, outputKey) {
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

    const M2 = [
        [s_rr, s_rc, s_r, s_yr],
        [s_rc, s_cc, s_c, s_yc],
        [s_r, s_c, s_1, s_y]
    ];

    for (let i = 0; i < 3; i++) {
        let pivot = M2[i][i];
        for (let j = i + 1; j < 3; j++) {
            const factor = M2[j][i] / pivot;
            for (let k = i; k < 4; k++) M2[j][k] -= factor * M2[i][k];
        }
    }
    const C3 = M2[2][3] / M2[2][2];
    const C2 = (M2[1][3] - M2[1][2] * C3) / M2[1][1];
    const C1 = (M2[0][3] - M2[0][2] * C3 - M2[0][1] * C2) / M2[0][0];

    return { A: C1, B: C2, C: C3 };
}

const points = [
    { r: 52, c: 6, lat: 36.74363668569546, lon: 5.0593729575046495 },
    { r: 4, c: 6, lat: 36.744007417956325, lon: 5.059653577849133 },
    { r: 5, c: 35, lat: 36.743869612213786, lon: 5.059938986860516 },
    { r: 52, c: 35, lat: 36.74349743899839, lon: 5.059664911022821 }
];

console.log("Lat Coeffs:", solve(points, 'lat'));
console.log("Lon Coeffs:", solve(points, 'lon'));
