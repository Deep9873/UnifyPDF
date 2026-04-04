# Admin Access

UnifyPDF does not ship with a default admin email or password.

To access `/admin`, sign in with a normal user account and then promote that user in the database by setting:

- `adminRole` to a value other than `NONE`

Recommended role for full access:

- `SUPER_ADMIN`

Example SQL:

```sql
update users
set "adminRole" = 'SUPER_ADMIN'
where email = 'you@example.com';
```

After updating the role, sign out and sign back in so the refreshed session contains the admin role.
