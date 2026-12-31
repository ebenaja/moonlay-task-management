
from getpass import getpass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User


TEST_EMAIL = "account.b.test@example.com"
TEST_NAME = "Account B Test"


def main():
    password = getpass("Masukkan password untuk Account B: ")
    confirmation = getpass("Konfirmasi password: ")

    if password != confirmation:
        print("Password tidak cocok.")
        return

    if len(password) < 12:
        print("Password minimal 12 karakter.")
        return

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(User.email == TEST_EMAIL)
        )

        if existing_user:
            print("Account B sudah tersedia.")
            print(f"User ID: {existing_user.id}")
            print(f"Email: {existing_user.email}")
            return

        test_user = User(
            full_name=TEST_NAME,
            email=TEST_EMAIL,
            password_hash=hash_password(password),
        )

        db.add(test_user)
        db.commit()
        db.refresh(test_user)

        print("\nAccount B berhasil dibuat.")
        print(f"User ID: {test_user.id}")
        print(f"Nama: {test_user.full_name}")
        print(f"Email: {test_user.email}")
        print("Password tersimpan menggunakan Argon2.")

    except IntegrityError:
        db.rollback()
        print("Gagal membuat akun: email sudah digunakan.")

    except Exception as exc:
        db.rollback()
        print(f"Gagal membuat akun: {exc}")

    finally:
        db.close()


if __name__ == "__main__":
    main()
