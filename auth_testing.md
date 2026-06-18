# Auth-Gated App Testing Playbook (Emergent Google Auth)

## Step 1: Create Test User & Session in MongoDB
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  is_admin: true,
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend
```bash
curl -X GET "$BASE_URL/api/auth/me" -H "Authorization: Bearer YOUR_SESSION_TOKEN"
```

## Step 3: Browser test via Playwright
```js
await page.context.add_cookies([{
  name: "session_token",
  value: "YOUR_SESSION_TOKEN",
  domain: "your-app.com",
  path: "/",
  httpOnly: true, secure: true, sameSite: "None"
}]);
await page.goto("https://your-app.com");
```

## Checklist
- users docs have `user_id` (custom UUID), `is_admin` boolean.
- user_sessions docs link via `user_id`.
- All Mongo queries use `{"_id": 0}` projection.
- `/api/auth/me` returns user data (200) with valid cookie or Bearer token.
