# Module 1: User Authentication and Authorization (`user-auth`)

> **Authoritative Contracts**: Refer to [FLIGHTTRUST-INTEGRATION-CONTRACTS.md](../../../docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md) for exact entity, DTO, and API definitions.

## 1. Module Overview
Handles user registration, login, logout, password hashing, JWT token generation/validation, Bearer authentication, and role-based authorization (`Customer`, `Admin`).

## 2. Functional Requirements
- Register new customers with `FullName`, `Email`, `PhoneNumber`, `Password`, `ConfirmPassword`.
- Authenticate users with `Email` and `Password`, returning a signed JWT and `AuthUserDto`.
- Hash passwords using BCrypt/PBKDF2; never store plain-text passwords.
- Attach `Authorization: Bearer {token}` via Angular `JwtInterceptor`.
- Protect routes with `AuthGuard` and `AdminGuard`.
- Enforce `[Authorize]` and `[Authorize(Roles = "Admin")]` on backend endpoints.

## 3. Database Dependencies
- `User` (`UserId`, `FullName`, `Email`, `PhoneNumber`, `PasswordHash`, `Role`, `CreatedAt`).

## 4. DTOs & API Endpoints
- **DTOs**: `RegisterRequestDto`, `RegisterResponseDto`, `LoginRequestDto`, `LoginResponseDto`, `AuthUserDto`, `UserProfileDto`.
- **Endpoints** (`AuthController` `/api/auth`):
  - `POST /api/auth/register` (Public) -> `201 Created` (`ApiResponse<RegisterResponseDto>`)
  - `POST /api/auth/login` (Public) -> `200 OK` (`ApiResponse<LoginResponseDto>`)
  - `GET /api/auth/me` (`[Authorize]`) -> `200 OK` (`ApiResponse<UserProfileDto>`)

### Sample Login Request & Response
```json
// POST /api/auth/login
{
  "email": "aarav@example.com",
  "password": "Password@123"
}
```
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2026-12-28T17:30:00Z",
    "user": {
      "userId": 1,
      "fullName": "Aarav Sharma",
      "email": "aarav@example.com",
      "role": "Customer"
    }
  },
  "errors": null
}
```

## 5. Validation, Error Handling & Integration
- Duplicate email returns `409 Conflict`.
- Invalid credentials or expired/invalid JWT returns `401 Unauthorized`.
- Insufficient role returns `403 Forbidden`.
- **Integration**: Provides JWT & `AuthUserDto` to all protected modules.
