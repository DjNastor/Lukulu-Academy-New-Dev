# Lukulu Academy Security Specification

## Data Invariants
1. User profile documents at `/users/{userId}` can only be read by the account owner, instructors (for roster visibility), or administrators.
2. Self-registration creates profiles strictly with `role: 'student'` and `enrolmentStatus: 'none'`; users cannot elevate their own role or approve their own enrolment.
3. Private course config (`/courses/{courseId}/privateConfig/{docId}`), including future tuition fields, is strictly restricted to administrators.
4. Enrolment applications can only be created with `status: 'pending'` and `applicantUid == request.auth.uid`; only administrators or instructors can approve or reject them.
5. Lesson completion records, assessment attempts, DAW projects, and submissions strictly bind `userId` to `request.auth.uid` on creation and preserve immutability of ownership and `createdAt`.
6. Certificates can only be created, updated, or deleted by administrators; students can only read their own certificates.
7. Every string field is bounded with explicit `.size()` limits, every ID validates `^[a-zA-Z0-9_\-]+$`, and timestamps enforce `request.time`.

## Negative Test Scenarios (Must Return PERMISSION_DENIED)
1. Student tries to create `/users/{uid}` with `role: 'admin'`.
2. Student tries to update own `/users/{uid}` to set `enrolmentStatus: 'approved'`.
3. Student tries to read another student's `/users/{otherUid}` profile.
4. Student tries to read `/courses/fl-production/privateConfig/pricing`.
5. Applicant tries to create `/applications/{id}` with `status: 'approved'`.
6. Applicant tries to update `/applications/{id}` to approve themselves.
7. Unauthenticated visitor tries to read `/applications` or `/users`.
8. Student tries to read or list another student's `/dawProjects`.
9. Student tries to submit `/submissions/{id}` with someone else's `userId`.
10. Student tries to update `/submissions/{id}` to set `status: 'passed'`.
11. Student tries to create a `/certificates/{id}` record for themselves.
12. Any write containing unexpected shadow fields (e.g., `isAdmin: true`) or oversized string payloads (> schema limit).
