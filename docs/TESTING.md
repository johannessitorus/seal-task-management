# Testing and Validation

## Testing Overview

Pengujian dilakukan secara bertahap terhadap backend API, authentication, database, user interface, dan production build.

## Testing Environment

| Component | Version |
|---|---|
| Operating System | Windows |
| Node.js | 20.20.2 |
| npm | 10.8.2 |
| Next.js | 16.5.3 |
| Prisma | 7.10.1 |
| PostgreSQL | 16 |
| Docker | 29.9.2 |

## Verified Technical Validation

Final validation was performed on 21 December 2026.

| Validation | Result |
|---|---|
| PostgreSQL health check | Healthy |
| Prisma schema validation | Passed |
| Database migration status | Up to date |
| Prisma Client generation | Passed |
| ESLint | 0 errors, 0 warnings |
| TypeScript compilation | Passed |
| Production build | Passed |
| npm audit | 0 vulnerabilities reported |
| npm audit --omit=dev | 0 vulnerabilities reported |
| Production server startup | Passed |

Validation commands:

```bash
docker compose ps
npx prisma validate
npx prisma migrate status
npm run db:generate
npm run lint -- --max-warnings=0
npm run build
npm audit
npm audit --omit=dev
```

## Backend Functional Testing

Pengujian manual melalui HTTP request selama pengembangan mencakup skenario berikut.

| Module | Tested behavior | Result |
|---|---|---|
| Authentication | Unauthenticated access returns 401 | Passed |
| Authentication | Email login and logout | Passed |
| Registration | New account defaults to MEMBER | Passed |
| OAuth | Google and GitHub account creation | Passed |
| Authorization | Member accessing admin endpoint receives 403 | Passed |
| Authorization | Role escalation through registration prevented | Passed |
| Project | Create, update, read, and delete | Passed |
| Project | Non-member access restricted | Passed |
| Membership | Add and remove member | Passed |
| Membership | Duplicate membership rejected | Passed |
| Membership | Project owner removal prevented | Passed |
| Membership | Removal of member with assigned tasks rejected | Passed |
| Task | Create, update, search, filter and delete | Passed |
| Task | Invalid assignee and past due date rejected | Passed |
| Task | Sequential status transition | Passed |
| Task | Invalid status transition rejected | Passed |
| Attachment | PNG, JPG, PDF, and DOCX uploads | Passed |
| Attachment | Invalid format and oversized file rejected | Passed |
| Attachment | File download integrity verified | Passed |
| Attachment | Unauthorized download rejected | Passed |
| Attachment | Attachment deletion and task cascade deletion | Passed |
| Admin | User promotion and demotion | Passed |
| Admin | Session revocation after role change | Passed |
| Admin | Self-role change and self-deletion prevented | Passed |
| Admin | User and related data deletion | Passed |

## User Interface Acceptance Checklist

Checklist berikut digunakan untuk pengujian manual melalui browser.

- [ ] Login and registration.
- [ ] Google and GitHub OAuth.
- [ ] Protected page redirection.
- [ ] Project dashboard and project management.
- [ ] Task creation and editing.
- [ ] Kanban status workflow.
- [ ] Task search and filtering.
- [ ] Project membership management.
- [ ] Attachment upload and download.
- [ ] Administrator user management.
- [ ] Responsive layout.
- [ ] Loading, error, and empty states.

## Notes

Pengujian API dilakukan secara manual selama proses pengembangan. Final technical validation mencakup pemeriksaan database, linting, TypeScript, dependency audit, production build, dan startup server.

Proyek ini belum menyertakan automated end-to-end test suite. UI acceptance checklist digunakan untuk mencatat verifikasi manual sebelum submission.