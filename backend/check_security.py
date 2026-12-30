
from datetime import timedelta

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
)


def main():
    print("=== SECURITY MODULE TEST ===")

    # 1. Test password hashing
    test_password = "Test-Password-Moonlay-2027!"

    hashed_password = hash_password(test_password)

    assert hashed_password != test_password
    print("[PASS] Argon2 password hashing")

    # 2. Test correct password verification
    assert verify_password(
        test_password,
        hashed_password,
    )
    print("[PASS] Correct password verification")

    # 3. Test incorrect password verification
    assert not verify_password(
        "Wrong-Password",
        hashed_password,
    )
    print("[PASS] Incorrect password rejection")

    # 4. Test JWT generation
    token = create_access_token(subject=1)
    assert isinstance(token, str)
    print("[PASS] JWT access token generation")

    # 5. Test JWT validation
    payload = decode_access_token(token)

    assert payload["sub"] == "1"
    assert payload["type"] == "access"
    print("[PASS] JWT access token validation")

    # 6. Test expired token rejection
    expired_token = create_access_token(
        subject=1,
        expires_delta=timedelta(seconds=-1),
    )

    try:
        decode_access_token(expired_token)
        raise AssertionError("Expired token was accepted.")
    except ValueError:
        print("[PASS] Expired JWT rejection")

    print("\n=== ALL SECURITY TESTS PASSED ===")


if __name__ == "__main__":
    main()
