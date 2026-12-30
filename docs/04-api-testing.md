
# API Testing Documentation
## Moonlay Task Management System

**Backend:** FastAPI
**Database:** PostgreSQL 18
**Testing Tool:** Swagger UI
**Date:** 30 December 2026

---

## 1. Authentication Testing

| ID | Test Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| AUTH-01 | Login with valid credentials | 200 | 200 | PASS |
| AUTH-02 | Login with invalid credentials | 401 | 401 | PASS |
| AUTH-03 | Access profile with valid JWT | 200 | 200 | PASS |
| AUTH-04 | Access profile without JWT | 401 | 401 | PASS |
| AUTH-05 | Get users with valid JWT | 200 | 200 | PASS |
| AUTH-06 | Get users without JWT | 401 | 401 | PASS |

## 2. Task CRUD Testing

| ID | Test Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| CRUD-01 | Create task | 201 | 201 | PASS |
| CRUD-02 | Get all tasks | 200 | 200 | PASS |
| CRUD-03 | Get task by ID | 200 | 200 | PASS |
| CRUD-04 | Update task | 200 | 200 | PASS |
| CRUD-05 | Update task status | 200 | 200 | PASS |
| CRUD-06 | Delete task | 204 | 204 | PASS |
| CRUD-07 | Get deleted task | 404 | 404 | PASS |

## 3. Input Validation Testing

| ID | Test Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| VAL-01 | Assign task to nonexistent user | 404 | 404 | PASS |
| VAL-02 | Submit empty task title | 422 | 422 | PASS |
| VAL-03 | Submit invalid task status | 422 | 422 | PASS |

## 4. Validation Rules

### Task Status

The API accepts only the following status values:

- todo
- in_progress
- done

### Assignee Validation

Every task must reference an existing user through assignee_id.

### Task Title

Task title must contain at least one character and cannot exceed 150 characters.

## 5. Testing Conclusion

All authentication, task CRUD, and input validation scenarios listed above passed their expected HTTP status codes.

The API successfully handles valid requests and rejects invalid requests according to the defined validation rules.

Testing was conducted using FastAPI Swagger UI.
