# EduSync - tiny safe migration. Adds new columns to OLD tables.
# Safe to run every start. IF NOT EXISTS = no double.
from sqlalchemy import text

STATEMENTS = [
    "ALTER TABLE assignments ADD COLUMN IF NOT EXISTS max_marks INTEGER DEFAULT 10",
    "ALTER TABLE submissions ADD COLUMN IF NOT EXISTS file_name VARCHAR(255)",
    "ALTER TABLE submissions ADD COLUMN IF NOT EXISTS file_path VARCHAR(500)",
    "ALTER TABLE submissions ADD COLUMN IF NOT EXISTS marks DOUBLE PRECISION",
    "ALTER TABLE submissions ADD COLUMN IF NOT EXISTS remark VARCHAR(500)",
    "ALTER TABLE submissions ADD COLUMN IF NOT EXISTS graded_at TIMESTAMP",
]

def ensure_assignment_columns(engine):
    try:
        with engine.begin() as conn:
            for s in STATEMENTS:
                conn.execute(text(s))
        print("Assignment columns OK.")
    except Exception as e:
        print("Assignment column migration FAILED:", e)
