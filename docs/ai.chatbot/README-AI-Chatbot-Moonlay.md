# Moonlay AI Chatbot

Technical documentation for the AI Assistant integrated into the Moonlay
Task Management application.

## 1. Overview

The Moonlay AI Chatbot is an integrated assistant that helps
authenticated users retrieve and understand information about their
tasks through natural-language questions, primarily in Indonesian.

The chatbot is designed for **read-only task information retrieval**. It
can summarize task data, find tasks by status or title, identify
deadlines, and retrieve assignee information. It does not create,
update, or delete tasks.

The implementation uses a **hybrid processing approach**:

-   Recognized task queries are handled by predefined backend query
    functions.
-   More flexible natural-language questions can be processed using
    Gemini Function Calling.
-   Database access is performed by approved backend functions using
    SQLAlchemy. Gemini does not receive direct database access and
    cannot execute arbitrary SQL.

## 2. Technology Stack

  -----------------------------------------------------------------------
  Component               Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js, React,         Chat interface and
                          TypeScript              conversation history

  Backend                 Python, FastAPI         Chat API,
                                                  authentication,
                                                  routing, and
                                                  orchestration

  ORM                     SQLAlchemy              Database queries and
                                                  persistence

  Database                PostgreSQL              Task data, users,
                                                  conversations, and
                                                  messages

  AI integration          Google Gen AI SDK       Gemini API integration
                          (`google-genai`) 3.12.0 

  AI model                Gemini                  Natural-language
                          (`gemini-3.8-flash`     understanding and
                          default)                response generation

  Configuration           Pydantic Settings       Loading and validating
  management              2.16.4                  backend environment
                                                  variables

  Authentication          JWT Bearer token        Authenticated access to
                                                  chat endpoints
  -----------------------------------------------------------------------

**Dependency version note:** The versions above are the versions
observed in the backend virtual environment during documentation
verification. The corresponding entries in `backend/requirements.txt` do
not currently pin explicit versions.

The Gemini API key and model configuration are kept on the backend and
supplied through environment variables. They must not be exposed in
frontend code or committed to the repository.

## 3. High-Level Architecture

The chatbot is implemented as part of the existing Moonlay Task
Management application.

``` mermaid
flowchart TD
    U[Authenticated User] --> UI[Next.js AI Assistant]
    UI -->|POST /api/v1/chat + Bearer JWT| API[FastAPI Chat API]
    API --> AUTH[JWT and Conversation Ownership Validation]
    AUTH --> CS[Chat Service]
    CS --> ROUTE{Recognized Task Query?}
    ROUTE -->|Yes| Q[Predefined SQLAlchemy Query]
    ROUTE -->|No| GEM[Gemini Interactions API]
    GEM -->|Approved Function Call| FH[Backend Function Handler]
    FH --> Q
    Q --> DB[(PostgreSQL)]
    DB --> Q
    Q -->|Structured Result| CS
    CS -->|Natural-language response when needed| GEM
    CS --> API
    API -->|Persist user and assistant messages| DB
    API --> UI
    UI --> U
```

### Main components

  -----------------------------------------------------------------------
  Component                           Responsibility
  ----------------------------------- -----------------------------------
  AI Assistant page                   Accepts user questions, displays
                                      answers, and manages the
                                      conversation list.

  Chat API                            Validates the JWT, checks
                                      conversation ownership, invokes the
                                      chat service, and persists
                                      messages.

  Chat service                        Routes recognized questions to
                                      direct queries or uses Gemini for
                                      more flexible language
                                      understanding.

  Task query service                  Executes predefined, read-only task
                                      queries through SQLAlchemy.

  Function handlers                   Validate and execute the approved
                                      functions requested through Gemini
                                      Function Calling.

  PostgreSQL                          Stores users, tasks, conversations,
                                      and messages.

  Gemini API                          Helps interpret flexible questions
                                      and formulate natural-language
                                      answers from function results.
  -----------------------------------------------------------------------

## 4. Hybrid Processing Approach

The chatbot uses two processing paths.

### 4.1 Direct query processing

When a question matches a recognized task-query pattern, the backend can
answer it using a predefined query function.

Examples include:

-   Showing unfinished tasks.
-   Counting tasks by status.
-   Listing tasks with a deadline today.
-   Searching for a task by title.
-   Finding the assignee of a task.

This path avoids an LLM call for questions that can be answered
deterministically from the database.

### 4.2 Gemini Function Calling

Questions that require more flexible natural-language understanding can
be routed to Gemini through the Google Gen AI SDK and Gemini
Interactions API.

The backend provides Gemini with system instructions and a fixed set of
available tools. Gemini may request a relevant function. The backend
then:

1.  Validates the requested function name and arguments.
2.  Finds the corresponding registered Python handler.
3.  Executes the approved read-only query through SQLAlchemy.
4.  Returns structured query results to Gemini.
5.  Receives a natural-language response based on those results.

Gemini does not connect directly to PostgreSQL, generate arbitrary SQL
for execution, or independently access application data.

## 5. Available Function Calling Tools

The backend exposes the following approved read-only functions:

  -----------------------------------------------------------------------
  Function                            Purpose
  ----------------------------------- -----------------------------------
  `get_task_summary`                  Retrieves task totals, counts by
                                      status, and deadline summary
                                      information.

  `get_tasks_by_status`               Retrieves tasks matching `todo`,
                                      `in_progress`, or `done`.

  `get_uncompleted_tasks`             Retrieves tasks that are not yet
                                      completed (`todo` or
                                      `in_progress`).

  `get_tasks_due_today`               Retrieves tasks whose deadline is
                                      today.

  `search_tasks_by_title`             Searches tasks using part or all of
                                      a task title.

  `get_task_assignee`                 Finds assignee information using a
                                      task title or keyword.
  -----------------------------------------------------------------------

These functions form an allowlist. Only registered backend handlers are
eligible for execution. The chatbot is not a task mutation interface.

## 6. Message Processing Workflow

A typical chat request follows this sequence:

1.  **Question submission** --- The user enters a question in the AI
    Assistant interface.
2.  **API request** --- The frontend sends the message to
    `POST /api/v1/chat`, including the conversation ID when continuing
    an existing conversation and a Bearer JWT.
3.  **Authentication** --- FastAPI validates the token and identifies
    the authenticated user.
4.  **Conversation ownership validation** --- If a conversation ID is
    supplied, the backend checks that the conversation belongs to the
    authenticated user.
5.  **Question routing** --- The chat service determines whether the
    question can be handled by a recognized direct-query path.
6.  **Query execution or Gemini processing** --- The backend executes a
    predefined query directly, or asks Gemini to select an approved
    function.
7.  **Function execution** --- For a Gemini function call, the backend
    validates and executes the registered handler.
8.  **Response construction** --- The result is returned directly or
    passed back to Gemini to formulate a natural-language response.
9.  **Persistence** --- The user message and assistant response are
    saved in the conversation.
10. **Frontend update** --- The API returns the response and
    conversation ID; the frontend displays the answer and updates the
    conversation history.

``` mermaid
sequenceDiagram
    actor User
    participant UI as Next.js AI Assistant
    participant API as FastAPI Chat API
    participant CS as Chat Service
    participant DB as PostgreSQL
    participant Gemini as Gemini Interactions API

    User->>UI: Enter a question
    UI->>API: POST /api/v1/chat + Bearer JWT
    API->>API: Validate JWT and conversation ownership
    API->>CS: Process message
    CS->>CS: Check recognized task-query patterns

    alt Recognized query
        CS->>DB: Execute predefined SQLAlchemy query
        DB-->>CS: Structured task data
    else Requires flexible language processing
        CS->>Gemini: Question + instructions + approved tools
        Gemini-->>CS: Function call request
        CS->>CS: Validate function and arguments
        CS->>DB: Execute approved query handler
        DB-->>CS: Structured task data
        CS->>Gemini: Return function result
        Gemini-->>CS: Natural-language answer
    end

    CS-->>API: Chat response
    API->>DB: Save user and assistant messages
    API-->>UI: Answer + conversation_id
    UI-->>User: Display answer
```

## 7. Database Integration and Conversation History

The chatbot uses the application's PostgreSQL database. Its conversation
history is stored separately from task records.

### 7.1 `chat_conversations`

This table stores conversation metadata.

  Field          Description
  -------------- --------------------------------------------------------
  `id`           Conversation identifier.
  `user_id`      User who owns the conversation; references `users.id`.
  `title`        Conversation title.
  `created_at`   Creation timestamp.
  `updated_at`   Last update timestamp.

### 7.2 `chat_messages`

This table stores individual messages.

  -----------------------------------------------------------------------
  Field                               Description
  ----------------------------------- -----------------------------------
  `id`                                Message identifier.

  `conversation_id`                   Parent conversation; references
                                      `chat_conversations.id`.

  `role`                              Message role, restricted to `user`
                                      or `assistant`.

  `content`                           Message text.

  `created_at`                        Message creation timestamp.
  -----------------------------------------------------------------------

The relationship between `chat_conversations` and `chat_messages` uses
cascading deletion. Deleting a conversation also deletes its associated
messages.

### 7.3 Conversation lifecycle

The chat API supports these operations:

  ---------------------------------------------------------------------------------------------------------
  Method                  Endpoint                                                  Description
  ----------------------- --------------------------------------------------------- -----------------------
  `GET`                   `/api/v1/chat/conversations`                              Lists conversations
                                                                                    belonging to the
                                                                                    authenticated user.

  `POST`                  `/api/v1/chat/conversations`                              Creates a conversation.

  `GET`                   `/api/v1/chat/conversations/{conversation_id}/messages`   Retrieves messages from
                                                                                    an owned conversation.

  `DELETE`                `/api/v1/chat/conversations/{conversation_id}`            Deletes an owned
                                                                                    conversation and its
                                                                                    messages.

  `POST`                  `/api/v1/chat`                                            Submits a message and
                                                                                    receives an assistant
                                                                                    response.
  ---------------------------------------------------------------------------------------------------------

## 8. Security and Data Isolation

Security checks are enforced by the backend rather than relying only on
the frontend.

### 8.1 JWT authentication

Chat endpoints require an authenticated user. The frontend sends the
access token in the HTTP `Authorization` header using the Bearer scheme.

### 8.2 Task ownership

Task queries are scoped to the authenticated task owner using
`tasks.owner_id`.

The application distinguishes:

-   `owner_id`: the user account that owns and manages the task.
-   `assignee_id`: the user assigned to work on the task.

Being an assignee does not automatically grant access to another user's
task. The chatbot's task queries follow the same ownership boundary.

### 8.3 Conversation ownership

Each conversation belongs to a user through
`chat_conversations.user_id`. Listing conversations, retrieving
messages, and deleting conversations are restricted to the authenticated
owner.

### 8.4 Read-only AI access

The chatbot's approved functions retrieve task information. They do not
create, update, or delete task records. Gemini does not receive direct
database credentials or arbitrary SQL execution access.

## 9. Date and Time Handling

Queries involving the meaning of "today", including tasks due today, use
the `Asia/Jakarta` timezone so that date-based results follow Western
Indonesian Time (WIB).

## 10. Configuration

The AI integration is configured through environment variables in the
backend.

Create or update the `backend/.env` file and configure the following
variables:

``` dotenv
GEMINI_API_KEY=<YOUR_GEMINI_API_KEY>
GEMINI_MODEL=gemini-3.8-flash
```

  -----------------------------------------------------------------------
  Variable                Description             Default
  ----------------------- ----------------------- -----------------------
  `GEMINI_API_KEY`        API key used to         Not configured (`None`)
                          authenticate with the   
                          Gemini API.             

  `GEMINI_MODEL`          Gemini model used for   `gemini-3.8-flash`
                          AI processing.          
  -----------------------------------------------------------------------

The settings are defined in `backend/app/core/config.py` using Pydantic
Settings. The API key is represented as a `SecretStr`, while the model
setting has a default value of `gemini-3.8-flash`.

**Security notes:**

-   Keep the Gemini API key private.
-   Do not commit the `backend/.env` file to the repository.
-   Do not expose Gemini credentials in frontend code or client-side
    environment variables.
-   Restart the backend after changing environment variables.

## 11. Running the AI Assistant

The AI Assistant runs as part of the main application; it is not a
separate service.

1.  Ensure PostgreSQL is running and the application's database schema
    is available.

2.  Configure the backend environment, including Gemini credentials for
    requests that require Gemini.

3.  Start the FastAPI backend from the `backend/` directory:

    ``` powershell
    .\.venv\Scripts\Activate.ps1
    python -m uvicorn app.main:app --reload --port 8001
    ```

4.  Start the Next.js frontend from the `frontend/` directory in another
    terminal:

    ``` powershell
    npm run dev
    ```

5.  Open `http://localhost:3000`, sign in, and select **AI Assistant**.

6.  Start a new conversation or reopen an existing one, then submit a
    question about tasks.

The backend API documentation is available at
`http://127.0.0.1:8001/docs` while the backend is running.

## 12. Example Questions

The following examples illustrate the intended task-information queries:

-   "Tampilkan semua task saya yang belum selesai."
-   "Berapa jumlah task yang sudah selesai?"
-   "Tugas apa saja yang deadlinenya hari ini?"
-   "Sebutkan judul task yang berstatus In Progress."
-   "Siapa assignee dari task \[judul task\]?"
-   "Kapan deadline task \[judul task\]?"

The answer depends on the task data available to the authenticated user.

## 13. Limitations and Operational Notes

-   The chatbot is designed for task information retrieval, not task
    creation or modification.
-   Task data is limited by the authenticated user's ownership scope.
-   Gemini-dependent questions require network access to the Gemini
    service and a valid backend API key/model configuration.
-   If Gemini is unavailable, requests that require Gemini may fail.
    Recognized direct-query requests can still be processed when the
    backend and database are available.
-   Natural-language response quality may vary for combined or ambiguous
    questions. Users can make a follow-up question to request a missing
    detail or clarify the intended result.

## 14. Related Documentation

-   [Main Project README](../../README.md)
-   [System Architecture](../02-system-architecture.md)
-   [Database Design](../03-database-design.md)
-   [API Testing](../04-api-testing.md)
-   [Entity Relationship Diagram](../Moonlay-Task-Management-ERD.png)
