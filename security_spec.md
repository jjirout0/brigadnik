# Security Specification — Brigádník

## 1. Data Invariants

1. **Ownership Isolation**: Every `/jobs/{jobId}` and `/shifts/{shiftId}` document MUST belong to an authenticated, email-verified user (`ownerId == request.auth.uid`). No user may read, list, create, update, or delete another user's jobs or shifts.
2. **Referential Integrity**: A `/shifts/{shiftId}` document cannot be created or reassigned to a `jobId` that does not exist in `/jobs/{jobId}` or is owned by a different user.
3. **Immutable Ownership & Creation Time**: `ownerId` and `createdAt` are immutable after document creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Strict Schema & Volumetric Bounds**: No shadow fields are permitted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update). All string fields and document IDs have strict length and regex bounds. Numeric fields (`hourlyRate`, `hours`, `breakMinutes`, `earnings`) have finite domain bounds.
5. **No Client-Delegated List Queries**: `allow list` explicitly checks `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads

1. **Identity Spoofing on Job Create**: Authenticated user `uid_A` creates `/jobs/job1` with `ownerId: "uid_B"`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/jobs/job1`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection (Ghost Field)**: User creates `/jobs/job1` with valid fields plus `isAdmin: true`. Expected: `PERMISSION_DENIED`.
4. **ID Poisoning**: User creates `/jobs/../../evil$id` or a 200-char ID. Expected: `PERMISSION_DENIED`.
5. **Orphan Shift Creation**: User creates `/shifts/shift1` pointing to non-existent `jobId: "missing_job"`. Expected: `PERMISSION_DENIED`.
6. **Cross-Tenant Shift Attachment**: User `uid_A` creates `/shifts/shift1` with `ownerId: "uid_A"` but `jobId: "job_owned_by_B"`. Expected: `PERMISSION_DENIED`.
7. **Immutable Owner Tampering**: User updates `/jobs/job1` attempting to change `ownerId` to `"uid_B"`. Expected: `PERMISSION_DENIED`.
8. **Client-Spoofed Timestamp**: User creates `/shifts/shift1` with a forged `createdAt` timestamp not equal to `request.time`. Expected: `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: User updates `/shifts/shift1` setting `hours: 9999` or `note: "<1MB string>"`. Expected: `PERMISSION_DENIED`.
10. **Invalid Date Format**: User creates `/shifts/shift1` with `date: "12/07/2026"`. Expected: `PERMISSION_DENIED`.
11. **Cross-Tenant Read/Get**: User `uid_A` reads `/shifts/shift_owned_by_B`. Expected: `PERMISSION_DENIED`.
12. **Blanket List Query**: User `uid_A` queries `/shifts` without `where('ownerId', '==', 'uid_A')`. Expected: `PERMISSION_DENIED`.
