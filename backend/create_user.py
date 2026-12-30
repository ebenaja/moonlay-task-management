
from getpass import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User


def main():
    print("=== CREATE APPLICATION USER ===")

    full_name = input("Full name: ").strip()
    email = input("Email: ").strip().lower()

    if not full_name or not email:
        print("Name and email are required.")
        return

    password = getpass("Password (minimum 8 characters): ")
    confirmation = getpass("Confirm password: ")

    if len(password) < 8:
        print("Password must contain at least 8 characters.")
        return

    if password != confirmation:
        print("Passwords do not match.")
        return

    with SessionLocal() as db:
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            print("Email is already registered.")
            return

        user = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        print("\n=== USER CREATED SUCCESSFULLY ===")
        print(f"ID   : {user.id}")
        print(f"Name : {user.full_name}")
        print(f"Email: {user.email}")


if __name__ == "__main__":
    main()
