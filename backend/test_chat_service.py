from app.db.session import SessionLocal
from app.services.chat_service import generate_chat_response


def main():
    db = SessionLocal()

    try:
        question = (
            "Berapa jumlah task yang sudah selesai "
            "dan berapa task yang belum selesai?"
        )

        print("\n" + "=" * 50)
        print("USER")
        print("=" * 50)
        print(question)

        answer = generate_chat_response(
            db=db,
            message=question,
        )

        print("\n" + "=" * 50)
        print("CHATBOT RESPONSE")
        print("=" * 50)
        print(answer)
        print("=" * 50)

    except Exception as exc:
        print("\nCHAT TEST FAILED:")
        print(str(exc))

    finally:
        db.close()


if __name__ == "__main__":
    main()