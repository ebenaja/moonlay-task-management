# Moonlay Task Management

Aplikasi web untuk mengelola tugas (*task management*) yang dikembangkan sebagai pengerjaan **Front-End & Back-End Developer Intern Technical Test – Moonlay Technologies**.

Aplikasi ini menyediakan autentikasi pengguna, pengelolaan task, penugasan task kepada pengguna, dashboard statistik, riwayat task selesai, serta AI Assistant untuk membantu pengguna memperoleh informasi mengenai task.

## Daftar Isi

- [Project Overview](#project-overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database Design](#database-design)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation and Configuration](#installation-and-configuration)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [AI Assistant](#ai-assistant)
- [Authentication and Data Access](#authentication-and-data-access)
- [Testing Summary](#testing-summary)
- [Troubleshooting](#troubleshooting)

---

## Project Overview

Moonlay Task Management merupakan aplikasi *task management* berbasis web. Pengguna dapat membuat task, melihat daftar task, memperbarui informasi dan status task, menentukan assignee, serta menghapus task.

Setiap task memiliki informasi utama berupa:

- **Title** — judul task.
- **Description** — deskripsi atau detail pekerjaan.
- **Status** — status pengerjaan (`todo`, `in_progress`, atau `done`).
- **Deadline** — tanggal batas penyelesaian.
- **Assignee** — pengguna yang ditugaskan untuk mengerjakan task.

Aplikasi menggunakan Next.js sebagai frontend, FastAPI sebagai backend REST API, dan PostgreSQL sebagai database.

## Features

### Authentication

- Login menggunakan email dan password.
- Autentikasi API menggunakan JSON Web Token (JWT).
- Pengambilan informasi pengguna yang sedang login.
- Logout dan proteksi halaman yang memerlukan autentikasi.

### Task Management

- Menampilkan daftar task milik pengguna yang sedang login.
- Membuat task baru.
- Mengedit judul, deskripsi, deadline, status, dan assignee.
- Mengubah status task secara langsung melalui dropdown.
- Menghapus task.
- Mencari task berdasarkan judul atau informasi assignee.
- Memfilter daftar task berdasarkan status.

### Dashboard and Completed Tasks

- Menampilkan total task.
- Menampilkan jumlah task berdasarkan status.
- Menampilkan tingkat penyelesaian (*completion rate*).
- Menampilkan ringkasan deadline, termasuk task terlambat, jatuh tempo hari ini, dan deadline mendatang.
- Menampilkan daftar task yang berstatus selesai pada halaman Completed Tasks.

### Task Assignment and Ownership

- Memilih assignee dari daftar pengguna yang tersedia.
- Memisahkan pemilik task dan pengguna yang ditugaskan.
- Membatasi daftar dan operasi task berdasarkan pemilik task yang sedang login.

### AI Assistant

Dokumentasi teknis AI Assistant yang lebih terperinci tersedia pada `docs/ai.chatbot/README-AI-Chatbot-Moonlay.md`.

- Menampilkan task yang belum selesai.
- Memberikan ringkasan task berdasarkan status.
- Mencari task berdasarkan judul.
- Menampilkan informasi deadline.
- Mencari nama assignee berdasarkan judul task.
- Menyimpan riwayat percakapan per akun pengguna.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend framework | Next.js 16.5.3 |
| UI library | React 19.3.1 |
| Programming language (frontend) | TypeScript |
| Styling | Tailwind CSS 4 |
| HTTP client | Axios |
| Charts | Recharts |
| Icons | Lucide React |
| Notifications | Sonner |
| Backend framework | Python FastAPI |
| ORM | SQLAlchemy |
| Data validation and settings | Pydantic / Pydantic Settings |
| Database | PostgreSQL |
| PostgreSQL driver | Psycopg 3 |
| Authentication | PyJWT and Bearer JWT |
| Password hashing | pwdlib with Argon2 |
| AI integration | Google Gen AI SDK (`google-genai`) |
| AI model | Gemini; configured through the backend environment |

> Dependency versions should be taken from `frontend/package.json`, `frontend/package-lock.json`, and `backend/requirements.txt` when reproducing the environment.

## System Architecture

The application uses a client–server architecture. The Next.js frontend sends HTTP requests to the FastAPI backend. The backend validates authentication, applies business rules, and accesses PostgreSQL through SQLAlchemy. The AI Assistant uses approved backend query functions to retrieve task information and uses Gemini to formulate natural-language responses when required.

```mermaid
flowchart LR
    U[User / Browser] --> FE[Next.js Frontend]
    FE -->|HTTP + Bearer JWT| API[FastAPI REST API]
    API --> AUTH[Authentication and Authorization]
    API --> SVC[Application Services]
    AUTH --> DB[(PostgreSQL)]
    SVC --> DB
    SVC --> AI[AI Chat Service]
    AI -->|Function calling / Interactions| GEM[Gemini API]
    AI --> DB
```

Frontend and backend run separately during local development:

- Frontend: `http://localhost:3000`
- Backend: `http://127.0.0.1:8001`
- Swagger UI: `http://127.0.0.1:8001/docs`

## Database Design

Database utama menggunakan PostgreSQL. Tabel inti aplikasi adalah `users` dan `tasks`. Fitur AI Assistant menggunakan tabel `chat_conversations` dan `chat_messages` untuk menyimpan riwayat percakapan.

### Main Tables

| Table | Purpose | Main fields |
|---|---|---|
| `users` | Menyimpan akun pengguna | `id`, `full_name`, `email`, `password_hash`, timestamp |
| `tasks` | Menyimpan pekerjaan | `id`, `title`, `description`, `status`, `deadline`, `owner_id`, `assignee_id`, timestamp |
| `chat_conversations` | Menyimpan percakapan AI milik pengguna | `id`, `user_id`, `title`, `created_at`, `updated_at` |
| `chat_messages` | Menyimpan pesan dalam percakapan | `id`, `conversation_id`, `role`, `content`, `created_at` |

### Relationships

- `tasks.owner_id` mereferensikan `users.id` sebagai pemilik task.
- `tasks.assignee_id` mereferensikan `users.id` sebagai pengguna yang ditugaskan.
- `chat_conversations.user_id` mereferensikan `users.id` sebagai pemilik percakapan.
- `chat_messages.conversation_id` mereferensikan `chat_conversations.id`.
- Penghapusan percakapan menghapus pesan-pesan yang terkait melalui relasi *cascade*.

**Perbedaan `owner_id` dan `assignee_id`:** `owner_id` menentukan akun yang memiliki dan mengelola task. `assignee_id` menentukan pengguna yang ditugaskan untuk mengerjakan task. Mengganti assignee tidak mengubah pemilik task.

ERD proyek tersedia dalam tiga format: `docs/Moonlay-Task-Management-ERD.png` untuk tampilan, `docs/Moonlay-Task-Management-ERD.svg` untuk diagram vektor, dan `docs/Moonlay-Task-Management-ERD.dbml` untuk definisi DBML. Gunakan ERD tersebut sebagai dokumentasi relasi database dan cocokkan dengan skema database yang digunakan saat menjalankan aplikasi.

## Project Structure

Struktur tingkat atas repository:

```text
moonlay-task-management/
├── backend/
│   ├── app/
│   │   ├── api/                 # Authentication, users, tasks, and chat routes
│   │   ├── core/                # Application configuration and security
│   │   ├── db/                  # Database session and chat table setup
│   │   ├── models/              # SQLAlchemy models
│   │   ├── schemas/             # Pydantic schemas
│   │   ├── services/            # Application and AI query services
│   │   └── main.py              # FastAPI entry point
│   ├── database/                # SQL migration scripts
│   └── requirements.txt
│
├── frontend/
│   ├── src/                     # Next.js application source
│   ├── public/
│   ├── package.json
│   └── package-lock.json
│
├── docs/
│   ├── 01-requirements.md
│   ├── 02-system-architecture.md
│   ├── 03-database-design.md
│   ├── 04-api-testing.md
│   ├── Moonlay-Task-Management-ERD.dbml
│   ├── Moonlay-Task-Management-ERD.png
│   ├── Moonlay-Task-Management-ERD.svg
│   ├── ai.chatbot/
│   │   └── README-AI-Chatbot-Moonlay.md
│   └── evidence/
│
├── postman/
│   ├── Moonlay-Task-Management-API.postman_collection.json
│   ├── collections/
│   │   └── Moonlay Task Management API - Clean Documentation/
│   └── environments/
│       └── Moonlay Task Management - Clean Local Environment.environment.yaml
│
├── README.md
└── .gitignore
```

> Struktur di atas merangkum folder dan dokumen utama repository. File environment lokal yang berisi kredensial tidak disertakan dalam repository.

## Prerequisites

Install the following software before running the application:

- Python 3.14.x (the development environment used Python 3.14.7).
- Node.js and npm.
- PostgreSQL.
- Git.
- A Gemini API key if the AI Assistant is to be used.

The commands below use Windows PowerShell. On macOS/Linux, use the equivalent virtual-environment activation command for your shell.

## Installation and Configuration

### 1. Clone the Repository

```bash
git clone <REPOSITORY_URL>
cd moonlay-task-management
```

Replace `<REPOSITORY_URL>` with the actual Git repository URL.

### 2. Configure the Backend

Open a terminal in the project root, then create and activate a Python virtual environment:

```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks script activation for the current terminal session, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Create a local `.env` file inside the `backend/` directory. Configure the database connection, JWT signing secret, and Gemini credentials. Example values below are placeholders; never commit real credentials.

```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_NAME=moonlay_task_management
DB_USER=postgres
DB_PASSWORD=<YOUR_DB_PASSWORD>

JWT_SECRET_KEY=<GENERATE_A_LONG_RANDOM_SECRET>

# Optional: required for AI requests that use Gemini
GEMINI_API_KEY=<YOUR_GEMINI_API_KEY>
GEMINI_MODEL=gemini-3.8-flash
```

The backend reads these settings through Pydantic Settings in `backend/app/core/config.py`. `GEMINI_API_KEY` is optional at application configuration level, but it is needed for chatbot requests that require Gemini. `GEMINI_MODEL` defaults to `gemini-3.8-flash` when it is not overridden. Keep `.env` out of Git and do not paste its contents into issue trackers, screenshots, or documentation.

### 3. Configure the Frontend

Open another terminal and enter the frontend directory:

```powershell
cd frontend
npm install
```

Create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8001/api/v1
```

The frontend API client reads this variable as its Axios base URL. Restart the Next.js development server after changing the environment file.

## Database Setup

1. Start the PostgreSQL service.
2. Create a database named `moonlay_task_management` (or use another database name and update `DB_NAME` in `backend/.env`).
3. Ensure the base `users` and `tasks` tables are created according to the SQL schema used by the project.
4. Apply the SQL migration scripts in `backend/database/` in the order required by the database's current schema.
5. The task ownership migration `001_add_task_owner.sql` adds the `owner_id` column to an existing `tasks` table. Apply it only when that migration has not already been applied; do not run it repeatedly against a database that already has the column.

The backend initializes the chat storage tables during application startup. The `users` and `tasks` schema must be available before the application is used.

Example command for applying the ownership migration from the repository root (adjust the database name and PostgreSQL client configuration as needed):

```powershell
psql -U postgres -d moonlay_task_management -f .\backend\database\001_add_task_owner.sql
```

After migration, verify that `tasks` contains both `owner_id` and `assignee_id` and that existing task rows have valid owner references.

## Running the Application

Run the backend and frontend in separate terminals.

### Backend

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --port 8001
```

The API is available at:

- API root: `http://127.0.0.1:8001/`
- Health check: `http://127.0.0.1:8001/health`
- Swagger UI: `http://127.0.0.1:8001/docs`
- OpenAPI schema: `http://127.0.0.1:8001/openapi.json`

### Frontend

```powershell
cd frontend
npm run dev
```

Open the application at `http://localhost:3000`.

For a production build of the frontend:

```powershell
cd frontend
npm run build
npm run start
```

## API Documentation

The backend exposes REST endpoints under the `/api/v1` prefix. Interactive API documentation is generated by FastAPI and available at `/docs` while the backend is running.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Authenticate a user and return an access token |
| `GET` | `/api/v1/auth/me` | Retrieve the authenticated user's profile |

### Users

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/users/` | Retrieve users available for task assignment |

### Tasks

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/tasks/` | Create a task |
| `GET` | `/api/v1/tasks/` | Retrieve tasks owned by the authenticated user |
| `GET` | `/api/v1/tasks/{task_id}` | Retrieve a task by ID, subject to ownership access |
| `PUT` | `/api/v1/tasks/{task_id}` | Update task information |
| `PATCH` | `/api/v1/tasks/{task_id}/status` | Update task status |
| `DELETE` | `/api/v1/tasks/{task_id}` | Delete a task owned by the authenticated user |

### AI Chat and Conversation History

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/chat/conversations` | List conversations belonging to the authenticated user |
| `POST` | `/api/v1/chat/conversations` | Create a new conversation |
| `GET` | `/api/v1/chat/conversations/{conversation_id}/messages` | Retrieve messages from an owned conversation |
| `DELETE` | `/api/v1/chat/conversations/{conversation_id}` | Delete an owned conversation |
| `POST` | `/api/v1/chat` | Submit a chat message and receive an AI response |

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API root status |
| `GET` | `/health` | API health check |

### Postman Collection

Import these files into Postman:

- Collection: `postman/Moonlay-Task-Management-API.postman_collection.json`
- Environment: `postman/environments/Moonlay Task Management - Clean Local Environment.environment.yaml`

After importing, select the environment and fill in `user_email` and `user_password` locally in Postman. Keep those values out of the committed environment file. Run **Login - Save JWT Token** first; the collection's test script saves the returned token to `access_token` for subsequent authenticated requests.

For the task CRUD sequence, create a task before running requests that depend on `task_id`. The Create Task request saves the generated task ID automatically. The conversation requests similarly use `conversation_id` after a conversation has been created.

The source collection documentation is also retained under `postman/collections/`. Do not commit an environment containing real passwords, API keys, or access tokens.

## AI Assistant

AI Assistant merupakan fitur tambahan yang memungkinkan pengguna mencari dan memahami informasi task melalui pertanyaan berbahasa alami, terutama dalam Bahasa Indonesia. Chatbot menggunakan pendekatan **hybrid**, yaitu menggabungkan pemrosesan pertanyaan sederhana melalui query PostgreSQL langsung dan pemrosesan bahasa alami menggunakan Gemini Function Calling.

### Supported Query Scenarios

Contoh pertanyaan yang dapat diajukan:

- “Tampilkan semua task saya yang belum selesai.”
- “Berapa jumlah task yang sudah selesai?”
- “Tugas apa saja yang deadlinenya hari ini?”
- “Sebutkan judul task yang berstatus In Progress.”
- “Siapa assignee dari task [judul task]?”
- “Kapan deadline task [judul task]?”

### Architecture and Main Components

| Component | Responsibility |
|---|---|
| AI Assistant page (Next.js) | Menerima pertanyaan, menampilkan jawaban, dan mengelola daftar percakapan. |
| Chat API (FastAPI) | Memvalidasi JWT, memeriksa kepemilikan percakapan, memanggil chat service, dan menyimpan pesan. |
| Chat service | Mengidentifikasi pertanyaan yang dapat dijawab langsung atau memerlukan Gemini. |
| Task query service | Menjalankan fungsi query yang telah ditentukan menggunakan SQLAlchemy. |
| PostgreSQL | Menyimpan task, akun pengguna, percakapan, dan pesan. |
| Gemini API | Memahami pertanyaan yang lebih bebas dan menyusun jawaban menggunakan hasil function calling. |

### How the Chatbot Works

Alur pemrosesan satu pesan adalah sebagai berikut:

1. **User submits a question.** Pengguna mengetik pertanyaan pada halaman AI Assistant. Frontend mengirim pesan ke endpoint `POST /api/v1/chat`, bersama `conversation_id` apabila pesan merupakan bagian dari percakapan yang sudah ada. Request membawa Bearer token dari sesi pengguna.

2. **Authentication and conversation validation.** FastAPI memvalidasi token JWT untuk mengetahui akun yang sedang login. Jika request menyertakan `conversation_id`, backend memeriksa bahwa percakapan tersebut memang dimiliki oleh akun itu. Percakapan milik akun lain tidak dapat dibaca atau digunakan.

3. **Question routing (hybrid processing).** Chat service memeriksa apakah pertanyaan termasuk pola yang dapat dikenali, misalnya meminta ringkasan task, daftar task yang belum selesai, task berdasarkan status, task dengan deadline hari ini, pencarian judul, atau nama assignee. Pertanyaan yang dikenali dapat dijawab menggunakan fungsi query langsung ke PostgreSQL. Pendekatan ini menghindari pemanggilan LLM untuk kebutuhan yang hasilnya dapat dihitung secara deterministik.

4. **Gemini processing when needed.** Untuk pertanyaan yang lebih bebas atau membutuhkan pemahaman bahasa alami, backend memanggil Gemini melalui Google Gen AI SDK dan Gemini Interactions API. Backend mengirim instruksi sistem (*system instruction*) dan daftar fungsi (*tools*) yang telah diizinkan. Gemini menentukan fungsi mana yang relevan berdasarkan pertanyaan pengguna.

5. **Function execution by the backend.** Ketika Gemini meminta sebuah fungsi, backend memvalidasi nama fungsi dan argumennya, kemudian menjalankan handler Python yang telah didaftarkan. Model tidak diberi akses untuk membuat atau menjalankan SQL arbitrer. Hasil query PostgreSQL dikembalikan sebagai data terstruktur.

6. **Natural-language response.** Untuk alur Function Calling, backend mengirimkan hasil fungsi kembali ke Gemini agar disusun menjadi jawaban yang mudah dipahami. Jawaban chatbot menggunakan Bahasa Indonesia dan harus didasarkan pada hasil query, bukan mengarang informasi task.

7. **Persist conversation.** Setelah jawaban berhasil dibuat, backend menyimpan pesan pengguna dan jawaban assistant ke tabel `chat_messages`. Keduanya dihubungkan dengan percakapan pada `chat_conversations`. Judul percakapan pertama kali dapat diisi dari pesan awal pengguna.

8. **Display response.** Backend mengembalikan jawaban dan `conversation_id` ke frontend. Halaman AI Assistant menampilkan jawaban dan memperbarui riwayat percakapan.

### Processing Flow Diagram

```mermaid
sequenceDiagram
    actor User
    participant UI as Next.js AI Assistant
    participant API as FastAPI Chat API
    participant Chat as Chat Service
    participant DB as PostgreSQL
    participant Gemini as Gemini Interactions API

    User->>UI: Submit question
    UI->>API: POST /api/v1/chat + JWT
    API->>API: Validate JWT and conversation ownership
    API->>Chat: Process message
    Chat->>Chat: Detect recognized task intent

    alt Recognized task query
        Chat->>DB: Execute predefined SQLAlchemy query
        DB-->>Chat: Structured task data
    else Requires natural-language processing
        Chat->>Gemini: Message + system instruction + allowed tools
        Gemini-->>Chat: Function call request
        Chat->>DB: Execute approved query handler
        DB-->>Chat: Structured task data
        Chat->>Gemini: Return function result
        Gemini-->>Chat: Natural-language answer
    end

    Chat-->>API: Answer
    API->>DB: Save user and assistant messages
    API-->>UI: Answer + conversation_id
    UI-->>User: Display answer
```

### Available Function Calling Tools

The backend exposes a fixed set of read-only task query functions to Gemini:

| Function | Purpose |
|---|---|
| `get_task_summary` | Mengambil total task, jumlah task berdasarkan status, dan ringkasan deadline. |
| `get_tasks_by_status` | Mengambil task berdasarkan status `todo`, `in_progress`, atau `done`. |
| `get_uncompleted_tasks` | Mengambil task yang belum selesai (`todo` atau `in_progress`). |
| `get_tasks_due_today` | Mengambil task dengan deadline hari ini. |
| `search_tasks_by_title` | Mencari task berdasarkan sebagian atau seluruh judul. |
| `get_task_assignee` | Menemukan nama assignee berdasarkan judul atau kata kunci task. |

Fungsi-fungsi tersebut merupakan *allowlist*. Backend hanya menjalankan handler yang telah disediakan aplikasi. Gemini tidak memperoleh akses langsung ke database dan tidak dapat menggunakan chatbot untuk membuat, memperbarui, atau menghapus task.

### Data Isolation and Read-only Access

Chatbot hanya digunakan untuk membaca informasi task milik akun yang sedang login. Query task dibatasi berdasarkan pemilik task (`owner_id`) yang berasal dari identitas pengguna terautentikasi. `assignee_id` hanya menunjukkan pengguna yang ditugaskan pada task; penunjukan sebagai assignee tidak otomatis memberikan akses untuk melihat atau mengelola task milik akun lain.

Riwayat percakapan juga dipisahkan berdasarkan `chat_conversations.user_id`. Endpoint daftar percakapan, pengambilan pesan, dan penghapusan percakapan memeriksa kepemilikan akun. Dengan demikian, satu akun tidak dapat membuka riwayat percakapan akun lain.

### Date and Time Handling

Query yang berhubungan dengan tanggal, seperti pertanyaan mengenai deadline hari ini, menggunakan zona waktu `Asia/Jakarta` agar perhitungan tanggal mengikuti waktu Indonesia Barat.

### AI Configuration

Backend memerlukan Gemini API key dan nama model yang dikonfigurasi melalui environment variables. Gunakan nama field yang didefinisikan pada konfigurasi backend (`backend/app/core/config.py`). API key hanya digunakan di backend; jangan menaruhnya di source code frontend atau mengunggahnya ke repository.

### Running the AI Assistant

1. Isi konfigurasi Gemini pada `backend/.env` sesuai field yang digunakan aplikasi.
2. Pastikan PostgreSQL berjalan dan konfigurasi koneksi database benar.
3. Jalankan FastAPI backend.
4. Jalankan Next.js frontend.
5. Login ke aplikasi dan buka menu **AI Assistant**.
6. Buat percakapan baru atau buka percakapan yang sudah ada, lalu kirim pertanyaan mengenai task.

Pertanyaan yang menggunakan Gemini memerlukan koneksi internet ke layanan Gemini. Jika API key tidak tersedia atau layanan Gemini sedang tidak dapat diakses, permintaan yang membutuhkan LLM dapat gagal. Query langsung yang tidak memerlukan LLM tetap diproses melalui backend selama database tersedia.

## Authentication and Data Access

### JWT Authentication

- The login endpoint returns a Bearer access token.
- The frontend stores the token in `sessionStorage` under the key `moonlay_access_token`.
- The Axios API client attaches the token to protected API requests using the `Authorization: Bearer <token>` header.
- Logout removes the token from `sessionStorage`.

### Task Ownership

Task ownership and assignment are represented separately:

- `owner_id`: the user account that owns the task and controls its task operations.
- `assignee_id`: the user assigned to work on the task.

The backend derives task ownership from the authenticated user rather than accepting an owner ID from the client request. A user may assign a task to another registered user, but the task remains owned by the user who created it. This prevents task visibility and modification from being granted merely because a user is an assignee.

### Chat History Ownership

Each chat conversation belongs to a user through `chat_conversations.user_id`. Conversation listing, message retrieval, and conversation deletion are restricted to the authenticated owner of that conversation.

### Password and Secret Handling

- Passwords are hashed using Argon2 through `pwdlib`.
- Database credentials, JWT signing secrets, and Gemini API keys must be kept in local environment files.
- Do not commit `.env`, `.env.local`, database dumps containing personal data, access tokens, or API keys.
- Use a strong, unique JWT signing secret for each deployment environment.

## Testing Summary

The following scenarios have been manually tested during local backend and frontend integration testing:

| Area | Scenario | Observed result |
|---|---|---|
| Authentication | Login and retrieve authenticated profile | Passed |
| Task API | Create, read, update, status update, and delete | Passed |
| Task API | Retrieve a deleted task | Returned `404 Task not found` as expected |
| Data ownership | Different user cannot read another owner's task | Returned no task / not found as expected in the tested cases |
| Dashboard | Task totals and status statistics | Matched the task records used in testing |
| Frontend task flow | Create, edit, change status, delete, and reload | Passed |
| Search and filter | Search task and filter by status | Passed |
| Assignment | Change assignee without changing task owner | Passed; `owner_id` remained unchanged |
| Completed Tasks | Show completed tasks | Passed |
| AI Assistant | Query unfinished tasks, completed status, assignee, and deadline | Returned matching task information in the tested cases |
| Chat history | Refresh page and reopen an existing conversation | History remained available |
| Chat management | Create and delete a conversation | Passed |
| Session | Logout, access a protected route, sign in again | Redirected to login after logout; login restored access |

**AI response note:** In one manual test, a combined question asking for both the number and titles of completed tasks initially returned only the count. A follow-up question asking for the completed task title returned the correct task. This is a response-quality improvement opportunity rather than a failure of task data retrieval.

For the documented requirements, system architecture, database design, and API testing notes, see `docs/01-requirements.md`, `docs/02-system-architecture.md`, `docs/03-database-design.md`, and `docs/04-api-testing.md`. Supporting screenshots are available in `docs/evidence/`.

## Troubleshooting

### Frontend cannot connect to the backend

- Confirm that FastAPI is running on port `8001`.
- Confirm that `NEXT_PUBLIC_API_BASE_URL` points to `http://127.0.0.1:8001/api/v1`.
- Restart the Next.js development server after changing `.env.local`.
- Check the browser console and backend terminal for the actual error.

### Database connection error

- Confirm PostgreSQL is running.
- Check `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` in `backend/.env`.
- Confirm that the base tables and required migrations have been applied.

### Authentication error

- Sign in again to obtain a valid access token.
- Confirm the frontend and backend use the expected API base URL.
- If the JWT signing secret was changed, existing tokens are no longer valid; sign in again.

### AI Assistant is unavailable

- Confirm `GEMINI_API_KEY` is configured in the backend environment.
- Confirm that the configured Gemini model is valid for the API/project configuration.
- Restart the backend after changing environment variables.
- Check backend logs for provider or configuration errors. Do not share API keys in logs or screenshots.

---

## Submission Checklist

Before submitting the repository, verify that the following files are present and current:

- [ ] `README.md` — installation, configuration, running instructions, architecture, database, API, and AI Assistant explanation.
- [ ] `postman/Moonlay-Task-Management-API.postman_collection.json` — exported Postman Collection.
- [ ] `postman/environments/Moonlay Task Management - Clean Local Environment.environment.yaml` — clean environment template with blank credential/token values.
- [ ] `docs/Moonlay-Task-Management-ERD.png`, `.svg`, and `.dbml` — ERD files.
- [ ] `docs/01-requirements.md`, `docs/02-system-architecture.md`, `docs/03-database-design.md`, and `docs/04-api-testing.md` — supporting project documentation.
- [ ] `docs/ai.chatbot/README-AI-Chatbot-Moonlay.md` — detailed AI Assistant documentation.
- [ ] `docs/evidence/` — selected screenshots with credentials and tokens hidden.
- [ ] `.gitignore` excludes `.env`, `.env.local`, `.venv`, `node_modules`, build outputs, and sensitive files.
- [ ] No real password, JWT, database password, or Gemini API key is committed.
