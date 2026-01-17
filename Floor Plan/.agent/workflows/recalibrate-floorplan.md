---
description: Recalibrate the Floor Plan GeoJSON based on Excel solid borders and physical reference points.
---

# Generic Floor Plan Recalibration Workflow

This workflow describes the logic for generating a spatially accurate GeoJSON floor plan from any high-level Excel grid data using an Affine Transformation for precise alignment.

## Required Inputs

| Component | Description |
| :--- | :--- |
| **Grid Layout File** | An Excel file containing a grid representation of the floor plan (where stands are defined by solid cell borders and contain IDs). |
| **Metadata File** | An Excel or CSV file containing descriptive data for each stand (e.g., Exhibitor names, Surface areas, IDs). |
| **Reference Points** | 4 geographic control points (Latitude, Longitude) corresponding to 4 specific grid corners: |
| | - **P1**: Grid Anchor 1 (e.g., Bottom-Left of a corner stand) |
| | - **P2**: Grid Anchor 2 (e.g., Top-Left of a corner stand) |
| | - **P3**: Grid Anchor 3 (e.g., Top-Right of a corner stand) |
| | - **P4**: Grid Anchor 4 (e.g., Bottom-Right of a corner stand) |
| **Scale Rule** | The physical dimension represented by a single cell (e.g., 1 Excel cell = 1 meter). |

## Step 1: Metric Scan (Grid Analysis)
1.  **Identify Stand Labels**: Scan the Grid Layout File for cell values matching the stand ID pattern.
2.  **Bounding Box Detection**: For each detected label:
    - Expand radially (Left, Right, Up, Down) from the label cell.
    - Stop at the first cell where a "solid" border style is detected.
    - Result: Precise `Top`, `Bottom`, `Left`, `Right` grid indices for the stand's boundaries.
3.  **Dimension Calculation**:
    - `Width = (Right - Left + 1) * [Scale Rule]`.
    - `Length = (Bottom - Top + 1) * [Scale Rule]`.

## Step 2: Spatial Translation Calibration
1.  **Corner Mapping**: Map the 4 user-provided geographic points (P1-P4) to their exact grid coordinates detected in Step 1.
2.  **Affine Transformation**: Solve for the transformation coefficients (A, B, C for Lat; D, E, F for Lon) using a least squares approach:
    - `Lat = A*GridRow + B*GridCol + C`
    - `Lon = D*GridRow + E*GridCol + F`
    - *This handles any rotation, scaling, or skew in the grid.*

## Step 3: GeoJSON Generation
1.  **Coordinate Projection**: Apply the transformation matrix to every corner of every stand's detected bounding box.
2.  **Data Merging**: Associate each spatial feature with its corresponding descriptive data from the Metadata File.
3.  **Geometry Construction**: Generate GeoJSON `Polygon` features.
4.  **Property Enrichment**: Add properties like `title`, `description`, `width`, `length`, and `surface` to enable interactive popups in map viewers.

## Step 4: Verification
1.  **Geometric Integrity**: Verify that the calculated areas in the GeoJSON match the provided metadata.
2.  **Visual Alignment**: Overlay the GeoJSON on a base map to ensure perfect alignment with physical landmarks or site boundaries.
