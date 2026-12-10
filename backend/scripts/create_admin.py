# Make the first admin. Run from C:\EduSync\backend:
#   uv run python -m scripts.create_admin
import getpass
import sys

from app.core.database import SessionLocal
from app.models.user import User, UserRole
from app.routes.admin import _hash


def main():
    name = input("Admin full name: ").strip()
    email = input("Admin email: ").strip().lower()
    pw = getpass.getpass("Password (min 10 chars, hidden): ")
    pw2 = getpass.getpass("Password again: ")
    if len(name) < 2 or "@" not in email:
        sys.exit("Bad name or email.")
    if pw != pw2 or len(pw) < 10:
        sys.exit("Passwords differ or too short (min 10).")

    db = SessionLocal()
    try:
        u = db.query(User).filter(User.email == email).first()
        if u:
            if input("Email exists. Make it admin and reset password? (yes/no): ") != "yes":
                sys.exit("Stopped.")
            u.role, u.hashed_password = UserRole.ADMIN, _hash(pw)
            u.is_active = u.is_verified = True
        else:
            db.add(User(full_name=name, email=email, hashed_password=_hash(pw),
                        role=UserRole.ADMIN, is_active=True, is_verified=True))
        db.commit()
        print("Admin ready:", email)
    finally:
        db.close()


if __name__ == "__main__":
    main()
