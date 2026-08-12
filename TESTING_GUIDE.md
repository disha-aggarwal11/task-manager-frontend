# Testing Guide - Task Manager Application

## Quick Start

### 1. Start Backend
```bash
cd backend
./mvnw spring-boot:run
```
Backend runs on: `http://localhost:8080`

### 2. Start Frontend
```bash
npm run dev
```
Frontend runs on: `http://localhost:5173` (or check console output)

---

## Test Scenarios

### ✅ Test 1: User Isolation

**Objective**: Verify users only see their own tasks

**Steps**:
1. Create User A:
   - Go to signup page
   - Username: `userA`
   - Email: `usera@test.com`
   - Password: `password123`
   - Sign up

2. Create tasks for User A:
   - Create Task 1: "User A Task 1"
   - Create Task 2: "User A Task 2"
   - Note the task count

3. Logout and create User B:
   - Username: `userB`
   - Email: `userb@test.com`
   - Password: `password123`
   - Sign up

4. Create tasks for User B:
   - Create Task 1: "User B Task 1"
   - Create Task 2: "User B Task 2"

5. Verify User B dashboard:
   - Should show only 2 tasks
   - Should NOT show User A's tasks

6. Switch back to User A:
   - Logout
   - Login as `usera@test.com`
   - Should see only User A's 2 tasks
   - Should NOT see User B's tasks

**Expected**: ✅ Each user sees only their own tasks

---

### ✅ Test 2: Dashboard Counts

**Objective**: Verify all counts are accurate and update in real-time

**Steps**:
1. Login to your account
2. Note initial counts:
   - Total Tasks
   - Completed Tasks
   - Pending Tasks
   - Overdue Tasks

3. Create a new task:
   - Title: "Test Task"
   - Description: "Testing counts"
   - Due Date: (today's date)
   - Click Create

4. Verify counts updated:
   - Total Tasks: +1
   - Pending Tasks: +1

5. Mark task as complete:
   - Click checkbox next to task
   - Verify counts:
     - Completed Tasks: +1
     - Pending Tasks: -1

6. Create an overdue task:
   - Title: "Overdue Task"
   - Due Date: (yesterday's date)
   - Click Create

7. Verify:
   - Overdue Tasks: +1
   - Pending Tasks: +1

8. Delete a task:
   - Click trash icon
   - Confirm deletion
   - Verify Total Tasks: -1

**Expected**: ✅ All counts update immediately and accurately

---

### ✅ Test 3: Welcome Username

**Objective**: Verify actual username is displayed

**Steps**:
1. Signup with:
   - Username: `JohnDoe`
   - Email: `john@test.com`
   - Password: `password123`

2. After login, check dashboard header

**Expected**: ✅ "Welcome back, JohnDoe" (not "Welcome back, User")

---

### ✅ Test 4: Upcoming Deadlines

**Objective**: Verify upcoming deadlines widget shows real data

**Steps**:
1. Login to your account
2. Delete all existing tasks (start fresh)
3. Create tasks with different due dates:
   - Task 1: Title "Due Tomorrow", Due Date: (tomorrow)
   - Task 2: Title "Due Today", Due Date: (today)
   - Task 3: Title "Due Next Week", Due Date: (7 days from now)
   - Task 4: Title "No Due Date", Due Date: (leave empty)
   - Task 5: Title "Already Complete", Due Date: (tomorrow), mark as complete

4. Check "Upcoming Deadlines" widget on dashboard

**Expected**: 
✅ Should show tasks 1, 2, 3 (with due dates, not completed)
✅ Should NOT show Task 4 (no due date)
✅ Should NOT show Task 5 (already completed)
✅ Should be sorted with nearest due date first (Due Today should appear first)

---

### ✅ Test 5: Session Persistence (Without Remember Me)

**Objective**: Verify session with default refresh token

**Steps**:
1. Login WITHOUT checking "Remember Me"
2. Use the app normally for a few minutes
3. Refresh the browser (F5)

**Expected**: 
✅ You remain logged in
✅ Dashboard loads correctly
✅ Your tasks are visible

4. Wait 15 minutes (access token expires)
5. Try to perform an action (create/update task)

**Expected**:
✅ Action succeeds (token auto-refreshed)
✅ No redirect to login

6. Close browser completely
7. Reopen browser and go to app URL

**Expected**:
⚠️ May require login again after ~7 days (default refresh token expiry)

---

### ✅ Test 6: Session Persistence (With Remember Me)

**Objective**: Verify extended session with remember-me

**Steps**:
1. Login WITH "Remember Me" checked
2. Use the app normally
3. Close browser completely
4. Reopen browser after several minutes
5. Go to app URL

**Expected**: 
✅ You remain logged in
✅ No login required
✅ Session persists for 30 days

---

### ✅ Test 7: Authentication Flow

**Objective**: Test complete authentication cycle

**Steps**:

**7.1 Signup**:
1. Go to `/signup`
2. Fill form and submit
3. **Expected**: ✅ Redirect to login or dashboard

**7.2 Login**:
1. Go to `/login`
2. Enter credentials
3. **Expected**: ✅ Redirect to dashboard with tasks

**7.3 Refresh Token**:
1. Open DevTools → Application → Cookies
2. Verify `refreshToken` cookie exists
3. Wait 15+ minutes
4. Perform any action
5. **Expected**: ✅ Action succeeds without login prompt

**7.4 Logout**:
1. Click "Log Out" button
2. **Expected**: 
   - ✅ Redirect to login page
   - ✅ Cookie cleared
   - ✅ Cannot access dashboard

**7.5 Protected Routes**:
1. Logout if logged in
2. Try to access `/dashboard` directly
3. **Expected**: ✅ Redirect to `/login`

---

### ✅ Test 8: Task CRUD Operations

**Objective**: Verify all task operations work correctly

**Steps**:

**8.1 Create Task**:
1. Click "New Task" or "Create Task"
2. Fill in:
   - Title: "My New Task"
   - Description: "Testing create"
   - Due Date: (tomorrow)
3. Click "Create Task"
4. **Expected**: 
   - ✅ Success message appears
   - ✅ Task appears in list
   - ✅ Dashboard counts update

**8.2 Read Tasks**:
1. Verify task list loads
2. Check "Upcoming Deadlines" widget
3. **Expected**: 
   - ✅ All tasks visible
   - ✅ Tasks with due dates in upcoming deadlines

**8.3 Update Task**:
1. Click edit (pencil) icon on a task
2. Change title to "Updated Task"
3. Change due date
4. Click "Save Changes"
5. **Expected**:
   - ✅ Success message
   - ✅ Task shows new title and date
   - ✅ Dashboard updates if completion status changed

**8.4 Mark Complete**:
1. Click checkbox next to a pending task
2. **Expected**:
   - ✅ Task shows as completed (strikethrough)
   - ✅ Completed count increases
   - ✅ Pending count decreases
   - ✅ If overdue, overdue count decreases

**8.5 Mark Incomplete**:
1. Click checkbox next to a completed task
2. **Expected**:
   - ✅ Task shows as pending
   - ✅ Counts update accordingly

**8.6 Delete Task**:
1. Click trash icon on a task
2. Confirm deletion
3. **Expected**:
   - ✅ Task removed from list
   - ✅ Total tasks count decreases
   - ✅ Other counts adjust if needed

---

## Database Verification

### Check Database Directly (Optional)

If you have PostgreSQL access:

```sql
-- Connect to database
psql -U postgres -d taskdb

-- View all users
SELECT id, username, email FROM users;

-- View tasks for specific user (replace USER_ID)
SELECT id, title, completed, due_date, user_id 
FROM tasks 
WHERE user_id = USER_ID;

-- View task counts per user
SELECT u.username, 
       COUNT(t.id) as total,
       SUM(CASE WHEN t.completed THEN 1 ELSE 0 END) as completed,
       SUM(CASE WHEN NOT t.completed THEN 1 ELSE 0 END) as pending
FROM users u
LEFT JOIN tasks t ON t.user_id = u.id
GROUP BY u.username;
```

---

## API Testing (Using curl or Postman)

### 1. Signup
```bash
curl -X POST http://localhost:8080/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@test.com",
    "password": "password123"
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "test@test.com",
    "password": "password123",
    "rememberMe": true
  }'
```

Save the `accessToken` from response.

### 3. Get Dashboard
```bash
curl -X GET http://localhost:8080/dashboard \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -b cookies.txt
```

### 4. Get All Tasks
```bash
curl -X GET http://localhost:8080/tasks/all \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -b cookies.txt
```

### 5. Create Task
```bash
curl -X POST http://localhost:8080/tasks \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "title": "API Test Task",
    "description": "Created via API",
    "dueDate": "2026-08-15",
    "completed": false
  }'
```

### 6. Update Task
```bash
curl -X PATCH http://localhost:8080/tasks/TASK_ID \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "title": "Updated Task",
    "description": "Updated via API",
    "dueDate": "2026-08-20",
    "completed": true
  }'
```

### 7. Delete Task
```bash
curl -X DELETE http://localhost:8080/tasks/TASK_ID \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -b cookies.txt
```

### 8. Logout
```bash
curl -X POST http://localhost:8080/auth/logout \
  -b cookies.txt \
  -c cookies.txt
```

---

## Common Issues & Solutions

### Issue: "Unable to load dashboard"
**Solution**: 
- Verify backend is running on port 8080
- Check browser console for errors
- Verify you're logged in (check localStorage for 'token')

### Issue: "Session expired" after refresh
**Solution**:
- Check if refresh token cookie exists (DevTools → Application → Cookies)
- Verify backend `/auth/refresh-token` endpoint is working
- Check backend logs for token validation errors

### Issue: "Seeing other users' tasks"
**Solution**:
- This should NOT happen - indicates a bug
- Check backend logs for user email extraction
- Verify JWT token contains correct email
- Check TaskService methods are receiving userEmail

### Issue: "Counts not updating"
**Solution**:
- Hard refresh the page (Ctrl+F5)
- Check browser console for API errors
- Verify `loadDashboard()` is called after operations

---

## Performance Testing

### Load Testing Checklist:
- [ ] Create 100+ tasks for a single user
- [ ] Verify dashboard loads quickly
- [ ] Verify pagination works (if implemented)
- [ ] Check database query performance

### Concurrent Users:
- [ ] Login with multiple users simultaneously
- [ ] Verify no cross-user data leakage
- [ ] Check database connection pool

---

## Security Testing

### Authentication Security:
- [ ] Cannot access `/dashboard` without login
- [ ] Cannot access `/tasks/*` without token
- [ ] Invalid token returns 401
- [ ] Expired token triggers refresh
- [ ] Logout clears all session data

### Authorization Security:
- [ ] User A cannot update User B's task (try with API directly)
- [ ] User A cannot delete User B's task
- [ ] User A cannot view User B's task by ID

---

## Checklist: All Features Working

- [ ] User Isolation: Each user sees only their tasks
- [ ] Dashboard Counts: All 4 counts accurate and update in real-time
- [ ] Welcome Username: Shows actual username from backend
- [ ] Upcoming Deadlines: Shows real tasks with due dates, sorted correctly
- [ ] Session Persistence: Works with and without remember-me
- [ ] Authentication: Signup, login, refresh, logout all functional
- [ ] Protected Routes: Redirect to login when not authenticated
- [ ] Task CRUD: Create, read, update, delete, complete all working
- [ ] Auto-refresh: Dashboard updates after all operations

---

**All tests passing?** ✅ Application is ready for deployment!
