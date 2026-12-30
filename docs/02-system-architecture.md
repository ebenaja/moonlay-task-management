
# System Architecture
## Moonlay Task Management System

**Project:** Simple Task Management App  
**Architecture:** Three-Tier Architecture  
**Frontend:** Next.js + TypeScript  
**Backend:** Python + FastAPI  
**Database:** PostgreSQL  
**Date:** 30 December 2026

---

## 1. Architecture Overview

The Moonlay Task Management System uses a three-tier architecture consisting of:

1. Presentation Layer
2. Application Layer
3. Data Layer

Each layer has its own responsibility and communicates through defined interfaces.

## 2. System Architecture Diagram

```mermaid
flowchart TB
    U[User / Browser]

    subgraph PL["Presentation Layer"]
        FE[Next.js Frontend]
        UI[Login Page / Task Dashboard]
    end

    subgraph AL["Application Layer"]
        API[FastAPI REST API]
        AUTH[Authentication / JWT]
        BL[Task Business Logic]
        ORM[SQLAlchemy ORM]
    end

    subgraph DL["Data Layer"]
        DB[(PostgreSQL Database)]
        USERS[Users Table]
        TASKS[Tasks Table]
    end

    U --> FE
    FE --> UI
    UI <-->|HTTP / JSON| API
    API --> AUTH
    API --> BL
    BL --> ORM
    ORM <--> DB
    DB --- USERS
    DB --- TASKS
```

## 3. Architecture Components

### 3.1 Presentation Layer

Technology: Next.js and TypeScript.

Responsibilities:

- Display the login interface.
- Display the task dashboard.
- Display the task list.
- Provide forms for creating and editing tasks.
- Allow users to update task status.
- Provide an assignee dropdown using user data retrieved from the API.
- Communicate with the backend through HTTP requests.

### 3.2 Application Layer

Technology: Python and FastAPI.

Responsibilities:

- Provide REST API endpoints.
- Handle user authentication.
- Generate and validate JWT tokens.
- Process task CRUD operations.
- Retrieve user data for assignee selection.
- Validate incoming requests.
- Communicate with PostgreSQL through SQLAlchemy.

### 3.3 Data Layer

Technology: PostgreSQL.

Responsibilities:

- Store user information.
- Store task information.
- Maintain relationships between users and tasks.
- Ensure data consistency through database constraints.

## 4. Authentication Flow

The authentication process follows these steps:

1. User enters email and password on the login page.
2. Next.js sends the credentials to the authentication endpoint.
3. FastAPI validates the user credentials.
4. FastAPI generates a JWT access token.
5. The token is returned to the frontend.
6. The frontend includes the token in the Authorization header when accessing protected endpoints.
7. FastAPI validates the token before processing protected requests.

Example Authorization Header:

`Authorization: Bearer <access_token>`

## 5. Task Management Flow

1. User opens the task dashboard.
2. Frontend requests task data from the backend.
3. Backend retrieves task records from PostgreSQL.
4. Backend returns task data in JSON format.
5. Frontend displays the task list.
6. User can create, update, delete, or change the status of a task.
7. Backend processes the requested operation and updates PostgreSQL.
8. Updated data is returned to the frontend.

## 6. Assignee Data Flow

1. Frontend requests the list of users from the user API.
2. Backend retrieves user records from PostgreSQL.
3. Backend returns user data.
4. Frontend displays the available users in an assignee dropdown.
5. When a task is created or updated, the selected user's ID is sent as `assignee_id`.
6. Backend validates the selected user and stores the relationship in PostgreSQL.

## 7. Communication Protocol

| Source | Destination | Protocol | Data Format |
|---|---|---|---|
| Browser | Next.js | HTTPS/HTTP | HTML, CSS, JavaScript |
| Next.js | FastAPI | HTTP/REST | JSON |
| FastAPI | PostgreSQL | PostgreSQL connection | SQL |
| FastAPI | SQLAlchemy | ORM | Python Objects |

## 8. Security Considerations

- Passwords must be stored as secure password hashes.
- JWT tokens must be validated on protected endpoints.
- Secret keys must be stored in environment variables.
- Database credentials must not be committed to GitHub.
- Incoming data must be validated before database operations.
- Errors must be handled without exposing sensitive information.

## 9. Design Summary

The proposed architecture separates the frontend, backend, and database into independent layers.

This separation improves code organization, maintainability, testing, and future development.
