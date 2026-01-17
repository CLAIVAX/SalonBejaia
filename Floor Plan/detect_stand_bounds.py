
import openpyxl
import re
import csv
import sys

filename = 'Salon et Foire 2026.xlsx'
sheet_name = 'Salon regional 26'

print(f"Loading {filename}...")
try:
    wb = openpyxl.load_workbook(filename, data_only=True)
    sheet = wb[sheet_name]
except Exception as e:
    print(f"Error loading file: {e}")
    sys.exit(1)

stand_pat = re.compile(r"N°\s*(\d+)", re.IGNORECASE)
stands = []

# Iterate cells
# openpyxl uses 1-based indexing
for row in sheet.iter_rows():
    for cell in row:
        if cell.value:
            val_str = str(cell.value)
            match = stand_pat.search(val_str)
            if match:
                s_id = str(int(match.group(1))) # Normalize ID
                
                # Found Stand Start (Top-Left usually)
                r_start = cell.row
                c_start = cell.column
                
                # Detect Width (Expand Right)
                # Check right border of current cell, or left border of next cell
                width = 1
                curr_c = c_start
                
                # Max scan e.g. 20
                for _ in range(20):
                    curr_cell = sheet.cell(row=r_start, column=curr_c)
                    
                    # Check Border Right style
                    border = curr_cell.border
                    # If thick/medium/thin right border exists -> End
                    if border.right.style: 
                        break
                        
                    # Also check Next Cell Left Border
                    next_cell = sheet.cell(row=r_start, column=curr_c + 1)
                    if next_cell.border.left.style:
                        break
                        
                    width += 1
                    curr_c += 1
                    
                # Detect Height (Expand Down)
                height = 1
                curr_r = r_start
                for _ in range(20):
                    curr_cell = sheet.cell(row=curr_r, column=c_start)
                    
                    # Check Border Bottom style
                    border = curr_cell.border
                    if border.bottom.style:
                        break
                        
                    # Also check Next Cell Top Border
                    next_cell = sheet.cell(row=curr_r + 1, column=c_start)
                    if next_cell.border.top.style:
                        break
                        
                    height += 1
                    curr_r += 1

                stands.append({
                    'id': s_id,
                    'row': r_start,
                    'col': c_start,
                    'width': width,
                    'height': height,
                    'name': val_str
                })

# Sort by ID
stands.sort(key=lambda x: int(x['id']))

# Output
print("\nStand Analysis (Borders):")
print(f"{'ID':<5} {'Width':<8} {'Length':<8} {'Row':<5} {'Col':<5}")
print("-" * 40)

with open('stand_dimensions_borders.csv', 'w', newline='', encoding='utf-8') as f:
    writer = csv.writer(f)
    writer.writerow(['ID', 'Width_m', 'Length_m', 'Row', 'Col'])
    
    for s in stands:
        print(f"{s['id']:<5} {s['width']:<8} {s['height']:<8} {s['row']:<5} {s['col']:<5}")
        writer.writerow([s['id'], s['width'], s['height'], s['row'], s['col']])

print("-" * 40)
print(f"Total Stands: {len(stands)}")
