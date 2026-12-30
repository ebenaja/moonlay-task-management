
# Database Design
## Moonlay Task Management System

**Database:** PostgreSQL  
**ORM:** SQLAlchemy  
**Design:** Relational Database

---

## 1. Database Overview

The application uses PostgreSQL as its primary relational database.

The database consists of two main tables:

1. users
2. tasks

The users table stores account information and user details that can be assigned to tasks.

The tasks table stores task information and references the user responsible for each task.

## 2. Table: users

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary Key, Auto Increment | User identifier |
| full_name | VARCHAR(100) | NOT NULL | User's full name |
| email | VARCHAR(255) | NOT NULL, UNIQUE | User's email |
| password_hash | VARCHAR(255) | NOT NULL | Hashed password |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Update timestamp |

## 3. Table: tasks

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary Key, Auto Increment | Task identifier |
| title | VARCHAR(150) | NOT NULL | Task title |
| description | TEXT | NOT NULL | Task description |
| status | ENUM | NOT NULL | Task status |
| deadline | DATE | NOT NULL | Task deadline |
| assignee_id | INTEGER | Foreign Key, NOT NULL | Assigned user |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Update timestamp |

## 4. Task Status

The task status uses three predefined values:

| Value | Description |
|---|---|
| todo | Task has not started |
| in_progress | Task is currently being worked on |
| done | Task has been completed |

## 5. Entity Relationships

The relationship between users and tasks is one-to-many.

- One user can be assigned to multiple tasks.
- Each task references one user as its assignee.
- The assignee_id column in the tasks table references the id column in the users table.

## 6. Database Constraints

1. Each user must have a unique email address.
2. Every task must have a valid assignee.
3. Task status must use one of the predefined values.
4. Required task attributes cannot be null.
5. Foreign key constraints maintain referential integrity.

## 7. Database Design Considerations

- Passwords are stored as hashes, not plain text.
- User passwords must never be included in the assignee API response.
- The database uses foreign keys to maintain relationships.
- Timestamps record task and user creation and modification.
- The application updates updated_at whenever a record is modified.

## 8. Conclusion

The proposed database structure uses two normalized relational tables.

This design supports user authentication, assignee selection, task management, and the required CRUD operations.
