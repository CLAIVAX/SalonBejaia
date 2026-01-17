
import sys
import os

try:
    import pandas as pd
    import openpyxl
    print("Pandas and openpyxl are installed.")
except ImportError as e:
    print(f"Missing dependency: {e}")
    sys.exit(1)

files = [
    r"c:\Users\pc\Desktop\MyApps\Floor Plan\Salon et Foire 2026.xlsx",
    r"c:\Users\pc\Desktop\MyApps\Floor Plan\Stand Info.xlsx"
]

for f in files:
    if not os.path.exists(f):
        print(f"File not found: {f}")
        continue
    
    print(f"\nAnalyzing {os.path.basename(f)}:")
    try:
        xl = pd.ExcelFile(f)
        print(f"Sheets: {xl.sheet_names}")
        for sheet in xl.sheet_names:
            df = xl.parse(sheet, nrows=5)
            print(f"  Sheet '{sheet}' head:")
            print(df.columns.tolist())
            print(df.head())
    except Exception as e:
        print(f"Error reading {f}: {e}")
