import sqlite3,sys,hashlib,json
from pathlib import Path
sqlfile,migration,dbfile=sys.argv[1:]
con=sqlite3.connect(dbfile)
# Only this disposable local rehearsal database uses relaxed disk durability.
con.execute('PRAGMA journal_mode=MEMORY')
con.execute('PRAGMA synchronous=OFF')
con.executescript(Path(sqlfile).read_text(encoding='utf-8'))
assert con.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
def anchors():
 return {table:hashlib.sha256(json.dumps(con.execute(f'SELECT id,url,published_at FROM {table} ORDER BY id').fetchall(),ensure_ascii=False).encode()).hexdigest() for table in ['articles','media_items']}
before=anchors()
counts={t:con.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0] for t in before}
con.executescript(Path(migration).read_text(encoding='utf-8'))
assert anchors()==before,'Migration changed existing URL or date anchors'
assert con.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
for table in before:
 assert con.execute(f'SELECT COUNT(*) FROM {table} WHERE source_published_at IS NOT NULL').fetchone()[0]==0
con.close()
print(json.dumps({'restore_integrity':'ok','migration_anchors_preserved':True,'counts':counts}))
