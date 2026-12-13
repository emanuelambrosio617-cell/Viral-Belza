# Security Specification — Salão Virar de Beleza

## 1. Data Invariants
1. **Super Admin Authority**: Only verified `emanuelambrosio617@gmail.com` or an existing `super_admin` in `/users/{uid}` can access `/settings/financial` (IBAN/bank details), `/auditLogs`, or assign/modify `super_admin` and `admin` roles.
2. **RBAC Hierarchy Isolation**: Users cannot elevate their own `role` or `customPermissions`. An `admin` may manage `gestor` and `operador` accounts, never `super_admin` or `admin`.
3. **PII & Financial Isolation**: `/settings/financial`, `/customers`, `/payments`, `/expenses`, `/contactMessages`, and `/auditLogs` are never publicly readable.
4. **Public Availability Without PII**: `/bookingSlots` exposes only `{appointmentId, employeeId, date, startMinutes, endMinutes, active}` so visitors can check real-time availability without accessing customer phone/email/name.
5. **Appointment State Integrity**: Public booking creation forces `status == 'pendente'` and `paymentStatus == 'pendente'`. Only `gestor`, `admin`, `super_admin` (or assigned `operador` for operational transitions) can advance appointment status.
6. **Immutable Audit Trail**: `/auditLogs` is append-only (`update` and `delete` always denied).

## 2. Adversarial Test Vectors ("Dirty Dozen")
1. **Self-Privilege Escalation on Signup**: New user attempts `create` on `/users/{uid}` with `role: 'super_admin'`. -> `PERMISSION_DENIED`.
2. **Self-Role Update**: `operador` attempts `update` on `/users/{uid}` changing `role` to `'admin'`. -> `PERMISSION_DENIED`.
3. **Admin Modifying Super Admin**: `admin` attempts `update` on a `super_admin` user document. -> `PERMISSION_DENIED`.
4. **Unauthenticated IBAN Read**: Anonymous client attempts `get` on `/settings/financial`. -> `PERMISSION_DENIED`.
5. **Operador Reading Financials**: `operador` without `view_financials` attempts `list` on `/payments` or `/expenses`. -> `PERMISSION_DENIED`.
6. **Public Scraping of Customers**: Anonymous or `cliente` user attempts `list` on `/customers`. -> `PERMISSION_DENIED`.
7. **Shadow Field Injection on Appointment**: Visitor submits booking with extra field `isFree: true` or `status: 'concluido'`. -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Attacker attempts `create` on `/contactMessages/{2KB_id}`. -> `PERMISSION_DENIED`.
9. **Audit Log Tampering**: Even `super_admin` attempts `update` or `delete` on `/auditLogs/{id}`. -> `PERMISSION_DENIED`.
10. **Email Spoofing**: Token with `email: 'emanuelambrosio617@gmail.com'` and `email_verified: false` attempts admin read. -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: User attempts to set `createdAt` to a past client timestamp. -> `PERMISSION_DENIED`.
12. **Operador Updating Unassigned Appointment**: `operador` attempts to update an appointment assigned to a different employee. -> `PERMISSION_DENIED`.
