import sqlite3

conn = sqlite3.connect('smartedu.db')
cur = conn.cursor()

# Check user columns
cur.execute('PRAGMA table_info(users)')
cols = {r[1] for r in cur.fetchall()}
print('User columns:', sorted(cols))

# Check all tables
cur.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
tables = [r[0] for r in cur.fetchall()]
print('Tables:', tables)

# Check attendance orphans
cur.execute("""
    SELECT a.id, a.user_id,
           CASE WHEN u.id IS NULL THEN 'ORPHAN' ELSE 'OK' END as linked
    FROM attendance_records a
    LEFT JOIN users u ON u.id = a.user_id
""")
print('Attendance check:')
for r in cur.fetchall():
    print(' ', r)

# Check enrollments orphans
cur.execute("""
    SELECT e.id, e.user_id,
           CASE WHEN u.id IS NULL THEN 'ORPHAN' ELSE 'OK' END as linked
    FROM enrollments e
    LEFT JOIN users u ON u.id = e.user_id
""")
print('Enrollment check:')
for r in cur.fetchall():
    print(' ', r)

conn.close()
print('Done.')
