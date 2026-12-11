"""Execute the actual D1 SQL against a disposable SQLite DB; no cloud access."""
import json
import sqlite3
import sys

request = json.load(sys.stdin)
with sqlite3.connect(request["filename"]) as db:
    db.row_factory = sqlite3.Row
    if request["mode"] == "script":
        db.executescript(request["sql"])
        result = None
    else:
        cursor = db.execute(request["sql"], request.get("args", []))
        rows = [dict(row) for row in cursor.fetchall()]
        result = {"results": rows, "meta": {"last_row_id": cursor.lastrowid}}
    print(json.dumps(result))
