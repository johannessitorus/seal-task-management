# REST API Documentation

## Base URL

```text
http://localhost:3000/api
```

API diimplementasikan menggunakan Next.js Route Handlers. Endpoint yang membutuhkan authentication menggunakan session cookie dari Better Auth.

## Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/sign-up/email` | Register a new member |
| POST | `/auth/sign-in/email` | Sign in using email and password |
| POST | `/auth/sign-in/social` | Initiate Google or GitHub OAuth |
| GET | `/auth/callback/{provider}` | Handle OAuth callback |
| POST | `/auth/sign-out` | End the current session |
| GET | `/me` | Get authenticated user information |

### Register

```json
{
  "name": "Test Member",
  "email": "test@example.com",
  "password": "SealTest!2027"
}
```

### Login

```json
{
  "email": "member1@example.com",
  "password": "SealDemo!2027"
}
```

### Get Current User

```http
GET /api/me
```

Example response:

```json
{
  "id": "user-id",
  "name": "Demo Member One",
  "email": "member1@example.com",
  "role": "MEMBER"
}
```

## Project Management

| Method | Endpoint | Authorization | Success |
|---|---|---|---|
| GET | `/projects` | Authenticated | 200 |
| POST | `/projects` | Authenticated | 201 |
| GET | `/projects/{projectId}` | Owner, member, admin | 200 |
| PATCH | `/projects/{projectId}` | Owner or admin | 200 |
| DELETE | `/projects/{projectId}` | Owner or admin | 200 |

### Create Project

```json
{
  "name": "Website Project",
  "description": "Develop a responsive website"
}
```

Response structure:

```json
{
  "project": {
    "id": "project-id",
    "name": "Website Project",
    "description": "Develop a responsive website",
    "ownerId": "user-id"
  }
}
```

Respons di atas disederhanakan. Respons sebenarnya juga memuat informasi owner, membership, dan jumlah task.

## Project Membership

| Method | Endpoint | Authorization | Success |
|---|---|---|---|
| POST | `/projects/{projectId}/members` | Owner or admin | 201 |
| DELETE | `/projects/{projectId}/members/{userId}` | Owner or admin | 200 |

### Add Project Member

```json
{
  "email": "member2@example.com"
}
```

Project member harus terdaftar dalam sistem. Duplicate membership akan ditolak.

## Task Management

Gunakan prefix:

```text
/projects/{projectId}/tasks
```

| Method | Endpoint | Authorization | Success |
|---|---|---|---|
| GET | `/projects/{projectId}/tasks` | Project access | 200 |
| POST | `/projects/{projectId}/tasks` | Project access | 201 |
| GET | `/projects/{projectId}/tasks/{taskId}` | Project access | 200 |
| PATCH | `/projects/{projectId}/tasks/{taskId}` | Project access | 200 |
| DELETE | `/projects/{projectId}/tasks/{taskId}` | Project access | 200 |

Project access mencakup owner, project member, atau admin.

### Create Task

```json
{
  "title": "Implement login",
  "description": "Implement login and validation",
  "assigneeId": "project-member-user-id",
  "dueDate": "2027-01-15",
  "priority": "HIGH"
}
```

Gunakan due date hari ini atau tanggal mendatang ketika menjalankan pengujian.

Task baru otomatis berstatus TODO.

### Update Task Status

```json
{
  "status": "IN_PROGRESS"
}
```

Allowed transitions:

```text
TODO -> IN_PROGRESS -> DONE
```

Perubahan status yang tidak mengikuti workflow akan menghasilkan HTTP 409.

### Search and Filtering

```http
GET /api/projects/{projectId}/tasks?q=login&status=TODO&assigneeId=user-id
```

| Query Parameter | Description |
|---|---|
| q | Search by title or description |
| status | TODO, IN_PROGRESS, or DONE |
| assigneeId | Filter by assigned user |

Seluruh query parameter tersebut bersifat opsional.

## Attachment Management

| Method | Endpoint | Authorization | Success |
|---|---|---|---|
| GET | `/projects/{projectId}/tasks/{taskId}/attachments` | Project access | 200 |
| POST | `/projects/{projectId}/tasks/{taskId}/attachments` | Project access | 201 |
| GET | `/projects/{projectId}/tasks/{taskId}/attachments/{attachmentId}` | Project member only | 200 |
| DELETE | `/projects/{projectId}/tasks/{taskId}/attachments/{attachmentId}` | Project access | 200 |

### Upload Attachment

Content-Type:

```text
multipart/form-data
```

Form field:

| Field | Type | Required |
|---|---|---|
| file | Binary file | Yes |

Allowed file types:

- PDF
- PNG
- JPG/JPEG
- DOCX

Maximum file size: 2 MB.

Endpoint download mengembalikan binary file menggunakan header Content-Disposition.

Administrator yang bukan anggota project tidak dapat mengunduh attachment.

## Admin User Management

| Method | Endpoint | Authorization | Success |
|---|---|---|---|
| GET | `/admin/users` | ADMIN | 200 |
| PATCH | `/admin/users/{userId}` | ADMIN | 200 |
| DELETE | `/admin/users/{userId}` | ADMIN | 200 |

### Update User Role

```json
{
  "role": "ADMIN"
}
```

Allowed roles:

- ADMIN
- MEMBER

Perubahan role akan mencabut session aktif dari pengguna terkait. Administrator tidak diperbolehkan mengubah role atau menghapus dirinya sendiri.

## Error Responses

Custom application API menggunakan struktur error berikut:

```json
{
  "message": "Unauthorized"
}
```

| Status Code | Meaning |
|---|---|
| 400 | Invalid input or request |
| 401 | Authentication required |
| 403 | Insufficient permission |
| 404 | Resource not found |
| 409 | Conflict or invalid workflow |
| 413 | File size exceeds the limit |
| 415 | Unsupported Content-Type |
| 500 | Internal server error |

Endpoint Better Auth dapat menggunakan format response yang dikelola oleh library authentication tersebut.

## Testing API

API dapat diuji menggunakan browser, Postman, atau PowerShell.

Untuk protected endpoints, login terlebih dahulu dan pertahankan session cookie. Request JSON harus menggunakan `Content-Type: application/json`, sedangkan upload attachment menggunakan `multipart/form-data`.

Untuk request mutasi, gunakan origin yang sesuai dengan `BETTER_AUTH_URL`.