
# Requirement Analysis
## Moonlay Task Management System

**Project:** Simple Task Management App  
**Program:** Moonlay Technologies Internship 2027  
**Position:** Fullstack Developer Intern  
**Analysis Date:** 30 December 2026

---

## 1. Project Overview

Moonlay Task Management System merupakan aplikasi berbasis web yang dirancang untuk membantu pengguna mengelola dan memantau pekerjaan atau tugas secara terstruktur.

Aplikasi menyediakan fitur untuk membuat, melihat, memperbarui, dan menghapus task, serta mengelola status dan penanggung jawab setiap task.

## 2. Project Objectives

1. Membangun aplikasi manajemen tugas berbasis web.
2. Mengimplementasikan operasi CRUD pada data task.
3. Mengimplementasikan autentikasi menggunakan JWT.
4. Mengintegrasikan frontend dengan REST API.
5. Menyimpan data aplikasi menggunakan PostgreSQL.
6. Menyediakan dokumentasi API dan ERD.

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Programming Language (Frontend) | TypeScript |
| Backend | Python FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JSON Web Token (JWT) |
| API Documentation & Testing | Postman |
| Version Control | Git & GitHub |
| ERD Design | dbdiagram.io |

## 4. Functional Requirements

| ID | Requirement | Description | Priority |
|---|---|---|---|
| FR-01 | User Authentication | User dapat melakukan login ke aplikasi. | High |
| FR-02 | JWT Authentication | Backend melakukan validasi JWT pada endpoint yang dilindungi. | High |
| FR-03 | View Tasks | User dapat melihat seluruh daftar task. | High |
| FR-04 | Create Task | User dapat membuat task baru. | High |
| FR-05 | Update Task | User dapat memperbarui informasi task. | High |
| FR-06 | Delete Task | User dapat menghapus task. | High |
| FR-07 | Update Status | User dapat mengubah status task. | High |
| FR-08 | Assign User | User dapat memilih assignee melalui dropdown dari data API. | High |
| FR-09 | Get Users | Backend menyediakan endpoint untuk mendapatkan daftar user. | High |

## 5. Task Data Requirements

Setiap task memiliki informasi berikut:

| Attribute | Data Type | Description |
|---|---|---|
| id | Integer | Unique identifier task |
| title | String | Judul task |
| description | Text | Deskripsi task |
| status | Enum | Todo, In Progress, Done |
| deadline | Date | Batas waktu penyelesaian |
| assignee_id | Integer | Referensi user yang bertanggung jawab |
| created_at | Timestamp | Waktu task dibuat |
| updated_at | Timestamp | Waktu task diperbarui |

## 6. Non-Functional Requirements

1. Usability: Antarmuka harus mudah dipahami dan digunakan.
2. Maintainability: Source code disusun secara modular dan mudah dipelihara.
3. Security: Endpoint yang dilindungi harus menggunakan validasi JWT.
4. Data Integrity: Data task dan user disimpan secara konsisten dalam PostgreSQL.
5. Reliability: Operasi CRUD harus berjalan sesuai kebutuhan.
6. Responsiveness: Antarmuka dapat digunakan pada desktop maupun perangkat mobile.

## 7. Deliverables

1. Source code frontend menggunakan Next.js.
2. Source code backend menggunakan Python FastAPI.
3. Database PostgreSQL.
4. Postman Collection berisi endpoint dan contoh request/response.
5. Entity Relationship Diagram (ERD).
6. README.md berisi deskripsi dan instruksi menjalankan aplikasi.

## 8. Project Scope

### In Scope
- Login sederhana.
- JWT Authentication.
- Task Management (CRUD).
- Task Status Management.
- User / Assignee Management.
- PostgreSQL Integration.
- REST API Documentation.
- Entity Relationship Diagram.

### Optional Scope
- AI Chatbot untuk menjawab pertanyaan seputar data task.

AI Chatbot akan dipertimbangkan setelah seluruh kebutuhan utama berhasil diimplementasikan dan diuji.

## 9. Acceptance Criteria

Aplikasi dinyatakan memenuhi kebutuhan utama apabila:

1. User dapat melakukan login.
2. User dapat melihat seluruh task.
3. User dapat menambahkan task baru.
4. User dapat mengedit task.
5. User dapat menghapus task.
6. User dapat mengubah status task.
7. User dapat memilih assignee berdasarkan data dari API.
8. Seluruh data tersimpan dan dapat diakses melalui PostgreSQL.
9. Endpoint dapat diuji menggunakan Postman.
10. Dokumentasi ERD dan README tersedia.
