from time import perf_counter

from app.db.session import SessionLocal
from app.services.chat_service import generate_chat_response


# Ganti judul ini jika task tersebut sudah tidak ada di database.
TASK_TITLE_FOR_ASSIGNEE_TEST = "Design error Handling V3 Testing"

TEST_CASES = [
    (
        "1. Menampilkan semua task yang belum selesai",
        "Tampilkan semua task yang statusnya belum selesai.",
    ),
    (
        "2. Menghitung task yang sudah selesai",
        "Berapa jumlah task yang sudah selesai?",
    ),
    (
        "3. Menampilkan task dengan deadline hari ini",
        "Tugas apa saja yang deadlinenya hari ini?",
    ),
    (
        "4. Mengetahui assignee berdasarkan judul task",
        f"Siapa assignee dari task {TASK_TITLE_FOR_ASSIGNEE_TEST}?",
    ),
]


def main() -> None:
    db = SessionLocal()

    try:
        print("\n" + "=" * 72)
        print("PENGUJIAN EMPAT SKENARIO CHATBOT MOONLAY")
        print("=" * 72)

        for title, question in TEST_CASES:
            print(f"\n{title}")
            print("-" * 72)
            print(f"USER: {question}")

            started = perf_counter()

            try:
                answer = generate_chat_response(
                    db=db,
                    message=question,
                )
                duration = perf_counter() - started

                print("\nCHATBOT:")
                print(answer)
                print(f"\nWaktu respons: {duration:.2f} detik")
                print("STATUS: BERHASIL MENERIMA RESPONS")

            except Exception as exc:
                duration = perf_counter() - started
                print("\nSTATUS: GAGAL")
                print(f"Error: {exc}")
                print(f"Waktu sebelum gagal: {duration:.2f} detik")

        print("\n" + "=" * 72)
        print("PENGUJIAN SELESAI")
        print("=" * 72)

    finally:
        db.close()


if __name__ == "__main__":
    main()
