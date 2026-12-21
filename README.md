# SEAL Task Management

A fullstack web application for collaborative project and task management, developed as part of the SEAL Fullstack Developer Internship Technical Test — Batch 1, 2027.

## Project Overview

SEAL Task Management provides a centralized workspace where users can create projects, collaborate with project members, manage tasks, track progress, and share supporting documents.

Aplikasi ini menggunakan satu codebase Next.js untuk mengintegrasikan frontend dan backend dengan PostgreSQL sebagai relational database.

## Features

- Email and password authentication.
- Google and GitHub OAuth authentication.
- Role-Based Access Control (RBAC).
- Project management and member collaboration.
- Task management with Kanban Board.
- Sequential task status workflow.
- Task search and filtering.
- Secure file attachment management.
- Admin user management.
- Responsive user interface with loading, error, and empty states.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Fullstack framework and App Router |
| React | User interface |
| TypeScript | Type safety |
| PostgreSQL 16 | Relational database |
| Prisma ORM 7 | Database access and migration |
| Better Auth | Authentication and session management |
| Argon2id | Password hashing |
| Tailwind CSS | UI styling |
| Zod | Server-side input validation |
| Lucide React | Interface icons |
| Docker Compose | Local database environment |
| ESLint | Code quality validation |

## Getting Started

### Prerequisites

- Node.js 22 or newer recommended
- npm
- Git
- Docker Desktop with Docker Compose

Pengembangan awal dilakukan menggunakan Node.js 20.20.2. Versi Node.js 22 atau lebih baru direkomendasikan untuk memenuhi persyaratan engine dependency Prisma tertentu.

### Clone Repository

```bash
git clone https://github.com/johannessitorus/seal-task-management.git
cd seal-task-management
```

### Install Dependencies

```bash
npm ci
```

### Environment Setup

Buat file `.env` berdasarkan `.env.example`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Konfigurasi environment variables:

```env
POSTGRES_USER=seal_user
POSTGRES_PASSWORD=your_local_password
POSTGRES_DB=seal_task_management

DATABASE_URL=postgresql://seal_user:your_local_password@127.0.0.1:5433/seal_task_management?schema=public

BETTER_AUTH_SECRET=replace-with-random-secret
BETTER_AUTH_URL=http://localhost:3000

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

Generate authentication secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Masukkan hasilnya ke dalam `BETTER_AUTH_SECRET`.

Pastikan username dan password PostgreSQL sesuai dengan `DATABASE_URL`. File `.env` tidak boleh di-commit ke repository.

### OAuth Configuration

Google dan GitHub OAuth membutuhkan credential yang dibuat melalui platform masing-masing.

| Parameter | Callback URL |
|---|---|
| Google OAuth | `http://localhost:3000/api/auth/callback/google` |
| GitHub OAuth | `http://localhost:3000/api/auth/callback/github` |

Untuk Google, tambahkan `http://localhost:3000` sebagai authorized JavaScript origin jika diperlukan. Apabila OAuth consent screen masih menggunakan Testing status, tambahkan akun pengujian pada konfigurasi audience.

Masukkan Client ID dan Client Secret ke dalam `.env`.

Login email dan password tetap tersedia tanpa OAuth credential. Untuk menguji fitur Google dan GitHub OAuth, credential provider yang sesuai harus dikonfigurasi.

### Start PostgreSQL

```bash
docker compose up -d
docker compose ps
```

PostgreSQL berjalan pada port lokal `5433`, menggunakan persistent Docker volume.

### Database Migration and Seeding

```bash
npm run db:generate
npx prisma migrate deploy
npm run db:seed
```

Seeder akan membuat:

- 1 administrator.
- 2 members.
- 2 projects.
- 6 tasks dengan status TODO, IN_PROGRESS, dan DONE.

Seeder hanya ditujukan untuk local development dan demonstration.

### Run Development Server

```bash
npm run dev
```

Open: http://localhost:3000

### Production Mode

```bash
npm run build
npm run start
```

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| ADMIN | admin@example.com | SealDemo!2027 |
| MEMBER | member1@example.com | SealDemo!2027 |
| MEMBER | member2@example.com | SealDemo!2027 |

Akun tersebut dibuat menggunakan database seeder untuk keperluan demonstrasi lokal.

## User Roles and Permissions

| Feature | Member | Project Owner | Admin |
|---|---|---|---|
| Create project | Yes | Yes | Yes |
| View participating projects | Yes | Yes | Yes |
| View all projects | No | No | Yes |
| Update project | No | Yes | Yes |
| Delete project | No | Yes | Yes |
| Manage project members | No | Yes | Yes |
| Manage accessible project tasks | Yes | Yes | Yes |
| Download attachment | Project member only | Yes | If project member |
| Manage users | No | No | Yes |

Project Owner bukan role global tambahan. Owner merupakan pengguna yang membuat atau memiliki suatu project.

Authorization diterapkan pada server melalui authentication guard, project access validation, dan service layer. Pembatasan akses tidak hanya diterapkan melalui tampilan UI.

## System Architecture

Aplikasi menggunakan modular fullstack architecture dalam satu codebase Next.js. Frontend berkomunikasi dengan backend melalui REST API yang disediakan oleh Next.js Route Handlers.

```mermaid
flowchart TD
    U[User Browser]
    UI[Next.js Frontend]
    AUTH[Better Auth]
    API[Next.js Route Handlers]
    GUARD[Authentication and Authorization]
    VALIDATION[Zod Validation]
    SERVICE[Business Logic Services]
    ORM[Prisma ORM]
    DB[(PostgreSQL)]
    GOOGLE[Google OAuth]
    GITHUB[GitHub OAuth]

    U --> UI
    UI --> AUTH
    UI --> API
    AUTH --> GOOGLE
    AUTH --> GITHUB
    AUTH --> ORM
    API --> GUARD
    GUARD --> VALIDATION
    VALIDATION --> SERVICE
    SERVICE --> ORM
    ORM --> DB
```

### Architecture Components

| Component | Responsibility |
|---|---|
| Frontend | Menampilkan halaman dan menangani interaksi pengguna |
| Route Handlers | Menerima HTTP request dan mengembalikan response |
| Authentication Guard | Memvalidasi session dan role pengguna |
| Validation Layer | Memvalidasi request body, query, dan attachment |
| Service Layer | Menjalankan business logic aplikasi |
| Prisma ORM | Mengelola akses database dan relasi |
| PostgreSQL | Menyimpan data aplikasi dan authentication |

## Database Design

### Entity Relationship Diagram

ERD berikut menampilkan tabel utama aplikasi beserta tabel pendukung authentication. Atribut yang ditampilkan difokuskan pada struktur data penting dan relasi antarentitas.

```mermaid
erDiagram
    USERS ||--o{ ACCOUNTS : has
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECT_MEMBERS : joins
    USERS o|--o{ TASKS : creates
    PROJECTS ||--o{ PROJECT_MEMBERS : contains
    PROJECTS ||--o{ TASKS : contains
    PROJECT_MEMBERS ||--o{ TASKS : assigned
    TASKS ||--o{ ATTACHMENTS : has

    USERS {
        string id PK
        string name
        string email UK
        boolean email_verified
        string image
        enum role
        datetime created_at
        datetime updated_at
    }

    ACCOUNTS {
        string id PK
        string user_id FK
        string account_id
        string provider_id
        string password
        string access_token
        string refresh_token
    }

    SESSIONS {
        string id PK
        string user_id FK
        string token UK
        datetime expires_at
    }

    VERIFICATIONS {
        string id PK
        string identifier
        string value
        datetime expires_at
    }

    PROJECTS {
        string id PK
        string name
        string description
        string owner_id FK
        datetime created_at
        datetime updated_at
    }

    PROJECT_MEMBERS {
        string project_id PK, FK
        string user_id PK, FK
        datetime joined_at
    }

    TASKS {
        string id PK
        string project_id FK
        string assignee_id FK
        string created_by_id FK
        string title
        string description
        enum status
        enum priority
        date due_date
        datetime created_at
        datetime updated_at
    }

    ATTACHMENTS {
        string id PK
        string task_id FK
        string filename
        string mime_type
        int size_bytes
        bytes file_data
        datetime created_at
    }
```

### Database Integrity

- Email pengguna menggunakan unique constraint.
- Project membership menggunakan composite primary key dari `project_id` dan `user_id`.
- Assignee task menggunakan composite foreign key yang mereferensikan project membership.
- Penghapusan task menyebabkan attachment terkait ikut terhapus.
- Index digunakan pada atribut relasi dan pencarian yang sering digunakan.
- Migration menyediakan struktur database yang dapat direproduksi.

Implementasi database lengkap dapat dilihat pada [Prisma Schema](prisma/schema.prisma).

## Business Rules

### Project Management

- Pengguna yang membuat project otomatis menjadi owner dan anggota project.
- Project owner dan administrator dapat mengelola membership.
- Anggota project ditambahkan menggunakan alamat email yang sudah terdaftar.
- Owner tidak dapat dihapus dari project membership.
- Anggota yang masih memiliki task harus melakukan reassignment sebelum dihapus.
- Project hanya dapat dihapus oleh owner atau administrator.

### Task Management

- Task wajib memiliki title, description, assignee, due date, dan priority.
- Assignee wajib menjadi anggota project terkait.
- Due date baru tidak boleh lebih awal dari tanggal saat ini.
- Priority terdiri atas LOW, MEDIUM, dan HIGH.
- Task baru memiliki status TODO.

### Status Workflow

```mermaid
flowchart LR
    TODO[To Do] --> PROGRESS[In Progress]
    PROGRESS --> DONE[Done]
```

Perubahan status hanya dapat dilakukan secara berurutan. Perpindahan langsung dari TODO ke DONE maupun perpindahan mundur ditolak oleh server.

### Attachment Management

- Tipe file yang diperbolehkan: PDF, PNG, JPG/JPEG, dan DOCX.
- Ukuran maksimal file adalah 2 MB.
- Validasi dilakukan pada ukuran, extension, MIME type, dan isi file di server.
- File disimpan dalam PostgreSQL menggunakan field Bytes.
- Download hanya diperbolehkan untuk anggota project.

### Admin Management

- Administrator dapat melihat seluruh pengguna.
- Administrator dapat mengubah role dan menghapus pengguna lain.
- Administrator tidak dapat mengubah role atau menghapus dirinya sendiri.
- Session pengguna dicabut ketika role pengguna berubah.
- Penghapusan user juga menangani project miliknya dan task yang ditugaskan kepadanya.

## Security Implementation

- Password hashing menggunakan Argon2id.
- Authentication berbasis database session.
- Session cookie menggunakan HttpOnly.
- Server-side role and membership authorization.
- Same-origin validation untuk request mutasi aplikasi.
- Input validation menggunakan Zod.
- File signature and size validation.
- Database constraints untuk menjaga integritas relasi.
- Environment credentials tidak disimpan dalam repository.

## Project Structure

```text
seal-task-management/
├── docs/
│   ├── API.md
│   └── TESTING.md
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── (protected)/
│   │   ├── api/
│   │   ├── login/
│   │   └── register/
│   ├── components/
│   ├── lib/
│   ├── services/
│   ├── types/
│   └── validations/
├── .env.example
├── docker-compose.yml
├── package.json
├── prisma.config.ts
└── README.md
```

## Documentation

- [REST API Documentation](docs/API.md)
- [Testing and Validation](docs/TESTING.md)
- [Database Schema](prisma/schema.prisma)

## Implementation Notes

Aplikasi dikembangkan untuk memenuhi scope technical test dalam batas waktu tiga hari. Task workflow menggunakan action button pada Kanban Board, bukan drag-and-drop, untuk memastikan perubahan status tetap mengikuti aturan bisnis.

Attachment disimpan dalam database untuk menyederhanakan instalasi lokal. Pada pengembangan berskala lebih besar, object storage dapat dipertimbangkan.

## Developer

- Johannes Christian Pratama Sitorus
- Undergraduate Student — D3 Teknologi Informasi
- Institut Teknologi Del
- GitHub: [johannessitorus](https://github.com/johannessitorus)

Developed for the SEAL Fullstack Developer Internship Technical Test — Batch 1, 2027.