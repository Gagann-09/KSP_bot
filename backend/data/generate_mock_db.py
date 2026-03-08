"""
generate_mock_db.py
Generates a SQLite database (ksp_records.db) with Officers and FIR_Records tables.
"""

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "ksp_records.db")

officers_data = [
    {"badge_id": "KSP-101", "name": "Inspector Ramesh Gowda", "rank": "Inspector", "station": "Indiranagar PS"},
    {"badge_id": "KSP-102", "name": "Sub-Inspector Priya Patil", "rank": "Sub-Inspector", "station": "Koramangala PS"},
    {"badge_id": "KSP-103", "name": "Inspector Syed Ali", "rank": "Inspector", "station": "Whitefield PS"},
]

fir_data = [
    {"fir_number": "FIR-2026-001", "date": "2026-03-01", "ipc": "IPC 379", "crime_type": "Vehicle Theft", "location": "100ft Road, Indiranagar", "status": "Open", "officer": "KSP-101"},
    {"fir_number": "FIR-2026-002", "date": "2026-03-03", "ipc": "IPC 420", "crime_type": "Cyber Fraud", "location": "Sony World Signal", "status": "Investigating", "officer": "KSP-102"},
    {"fir_number": "FIR-2026-003", "date": "2026-03-05", "ipc": "IPC 392", "crime_type": "Chain Snatching", "location": "ITPL Gate", "status": "Closed", "officer": "KSP-103"},
    {"fir_number": "FIR-2026-004", "date": "2026-03-06", "ipc": "IPC 302", "crime_type": "Homicide", "location": "Domlur Bridge", "status": "Open", "officer": "KSP-101"},
    {"fir_number": "FIR-2026-005", "date": "2026-03-07", "ipc": "IPC 452", "crime_type": "House Trespass", "location": "12th Main, Indiranagar", "status": "Investigating", "officer": "KSP-102"},
]


def main():
    # Remove existing DB to start fresh
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Create Officers table
    cursor.execute("""
        CREATE TABLE Officers (
            badge_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            rank TEXT NOT NULL,
            station TEXT NOT NULL
        )
    """)

    # Create FIR_Records table
    cursor.execute("""
        CREATE TABLE FIR_Records (
            fir_number TEXT PRIMARY KEY,
            date TEXT NOT NULL,
            ipc TEXT NOT NULL,
            crime_type TEXT NOT NULL,
            location TEXT NOT NULL,
            status TEXT NOT NULL,
            officer TEXT NOT NULL,
            FOREIGN KEY (officer) REFERENCES Officers(badge_id)
        )
    """)

    # Insert officers
    for o in officers_data:
        cursor.execute(
            "INSERT INTO Officers (badge_id, name, rank, station) VALUES (?, ?, ?, ?)",
            (o["badge_id"], o["name"], o["rank"], o["station"]),
        )

    # Insert FIR records
    for f in fir_data:
        cursor.execute(
            "INSERT INTO FIR_Records (fir_number, date, ipc, crime_type, location, status, officer) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (f["fir_number"], f["date"], f["ipc"], f["crime_type"], f["location"], f["status"], f["officer"]),
        )

    conn.commit()
    conn.close()
    print(f"✅ Database created at {DB_PATH}")
    print(f"   - Officers: {len(officers_data)} rows")
    print(f"   - FIR_Records: {len(fir_data)} rows")


if __name__ == "__main__":
    main()
