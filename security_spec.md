# Security Specification — Aadrash Result Management System

## 1. Data Invariants
1. **Default Deny**: Every Firestore path not explicitly matched is denied for both read and write.
2. **Admin-Only Writes**: Only verified administrators (`email == 'upadhayaybasant22@gmail.com' && email_verified == true` OR listed in `/admins/{uid}`) may create, update, or delete schools, result sheets, students, backup logs, or admin entries.
3. **Published Public Portal Reads**: Students/parents without authentication may read ONLY documents where `isPublished == true` (for sheets and student records) and the public school profile header. Admin records (`/admins/{uid}`) and backup logs (`/schools/{schoolId}/backups/{backupId}`) are strictly admin-only.
4. **Master Gate**: Every write to `/schools/{schoolId}/sheets/{sheetId}/students/{studentId}` verifies parent sheet existence via `exists(...)` on update/delete or `existsAfter(...)`/parent existence on create.
5. **Strict Key & Size Enforcement**: Every create enforces `hasAll` and `hasOnly` with exact field types, string `.size()` limits, bounded list sizes (subjects <= 30, academicYears <= 30, sections <= 30), and ID regex `^[a-zA-Z0-9_\-]+$`.
6. **Temporal & Ownership Integrity**: `createdAt` and `updatedAt` are strictly checked against `request.time`; `ownerId` matches `request.auth.uid` on create and remains immutable on update (unless overridden by verified admin).

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Student Edit**: `{ name: "Hacked Name" }` sent to `students/st_1` without auth.
2. **Non-Admin Authenticated Edit**: Signed-in random Gmail user writing to `sheets/sheet_class5_2081`.
3. **Spoofed Unverified Admin Email**: Auth token has `email: "upadhayaybasant22@gmail.com"` with `email_verified: false`.
4. **Self-Assigned Admin Escalation**: Non-admin user calling `setDoc` on `/admins/{theirUid}` with `{ role: "superadmin" }`.
5. **Shadow Ghost Field Injection**: Admin creating a student doc with extra unexpected key `{ isHacked: true }`.
6. **ID Poisoning Attack**: Writing to `sheets/` with a 200-char or special-char document ID (`bad$id!@#`).
7. **Unbounded Subjects Array (DoW)**: Creating a sheet with 50 subjects (> MAX 30).
8. **Invalid Type Poisoning**: Updating `studentCount` from number to string `"twenty-seven"`.
9. **Client-Forged Timestamp**: Setting `createdAt` to a past client timestamp instead of `serverTimestamp()`.
10. **Unpublished Sheet Snooping**: Unauthenticated user reading a sheet where `isPublished == false`.
11. **Backup Log Snooping**: Unauthenticated or non-admin user listing `/schools/aadarsh/backups`.
12. **Admin Record Enumeration**: Non-admin user reading or listing `/admins`.
