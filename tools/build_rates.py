"""Rebuild rates.js with Python 3. Optionally pass a directory of cached Treasury CSVs."""
from datetime import datetime
from decimal import Decimal
from pathlib import Path
import csv
import io
import json
import sys
from urllib.request import urlopen

ROOT = "https://home.treasury.gov"
FILES = {"1990-2024": ROOT + "/system/files/276/yield-curve-rates-1990-2024.csv"}
for year in (2025, 2026):
    FILES[str(year)] = (ROOT + "/resource-center/data-chart-center/interest-rates/"
                        f"daily-treasury-rates.csv/{year}/all?type=daily_treasury_yield_curve"
                        f"&field_tdr_date_value={year}&page&_format=csv")
COLUMNS = ["3 Mo", "6 Mo", "1 Yr", "2 Yr", "3 Yr", "5 Yr", "7 Yr", "10 Yr"]
FIRST, LAST = "1990-01", "2026-11"


def load():
    months = {}
    for key, url in FILES.items():
        if len(sys.argv) > 1:
            raw = (Path(sys.argv[1]) / (key + ".csv")).read_bytes()
        else:
            with urlopen(url, timeout=40) as response:
                raw = response.read()
        for row in csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))):
            fmt = "%m/%d/%y" if len(row["Date"].split("/")[-1]) == 2 else "%m/%d/%Y"
            day = datetime.strptime(row["Date"], fmt).date().isoformat()
            month = day[:7]
            if FIRST <= month <= LAST and (month not in months or day > months[month][0]):
                months[month] = (day, row)
    result = []
    for index, (month, (day, row)) in enumerate(sorted(months.items())):
        assert month == f"{1990 + index // 12}-{index % 12 + 1:02d}", month
        values = [Decimal(row[c]) * 100 for c in COLUMNS]
        assert all(0 <= v <= 1000 and v == int(v) for v in values), day
        result.append([day, *map(int, values)])
    assert result[0][0][:7] == FIRST and result[-1][0][:7] == LAST
    return result


if __name__ == "__main__":
    rows = load()
    header = "// Treasury month ends, in basis points. " + ", ".join(COLUMNS) + ".\n"
    js = header + "const treasury = [\n" + ",\n".join(json.dumps(r) for r in rows) + "\n];\n"
    (Path(__file__).resolve().parents[1] / "rates.js").write_text(js, encoding="utf-8")
    print(len(rows), rows[0], rows[-1])
    print("Extremes of the 10Y minus 2Y spread")
    for fn in (min, max):
        print(fn(rows, key=lambda r: r[8] - r[4]))
