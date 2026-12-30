
from getpass import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User


def main():
    email = input("Registered email: ").strip().lower()

    new_password = getpass("New password (minimum 12 characters): ")
    confirmation = getpass("Confirm new password: ")

    if len(new_password) < 12:
        print("Password must contain at least 12 characters.")
        return

    if new_password != confirmation:
        print("Passwords do not match.")
        return

    with SessionLocal() as db:
        user = db.scalar(
            select(User).where(User.email == email)
        )

        if user is None:
            print("User not found. Check the registered email.")
            return

        user.password_hash = hash_password(new_password)
        db.commit()

        print("Password successfully updated.")


if __name__ == "__main__":
    main()
