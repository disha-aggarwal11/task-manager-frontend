# Complete Task Manager Functionality Verification Script

$baseUrl = "http://localhost:8080"
$frontendUrl = "http://localhost:5174"

Write-Host "`n=== COMPLETE FUNCTIONALITY VERIFICATION ===" -ForegroundColor Cyan
Write-Host "Testing all identified issues...`n"

# Generate unique test user
$timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$username = "verify_$timestamp"
$email = "$username@test.com"
$password = "Test123!"

Write-Host "Test User: $username" -ForegroundColor Yellow
Write-Host "Email: $email`n" -ForegroundColor Yellow

# Issue 1: USER ISOLATION - Test user registration and login
Write-Host "[1/8] Testing User Registration and Login..." -ForegroundColor Green
try {
    $signupData = @{
        username = $username
        email = $email
        password = $password
    } | ConvertTo-Json

    $signupResponse = Invoke-RestMethod -Uri "$baseUrl/auth/signup" `
        -Method Post `
        -ContentType "application/json" `
        -Body $signupData
    
    Write-Host "  ✓ Signup successful" -ForegroundColor Green
    Write-Host "  Token: $($signupResponse.token.Substring(0, 20))..." -ForegroundColor Gray
    $token = $signupResponse.token
} catch {
    Write-Host "  ✗ Signup failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Test login
try {
    $loginData = @{
        email = $email
        password = $password
    } | ConvertTo-Json

    $loginResponse = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
        -Method Post `
        -ContentType "application/json" `
        -Body $loginData
    
    Write-Host "  ✓ Login successful" -ForegroundColor Green
    $token = $loginResponse.token
} catch {
    Write-Host "  ✗ Login failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Issue 3: WELCOME USERNAME - Test profile endpoint
Write-Host "`n[2/8] Testing Profile/Username Display..." -ForegroundColor Green
try {
    $headers = @{
        Authorization = "Bearer $token"
    }
    
    $profile = Invoke-RestMethod -Uri "$baseUrl/profile" `
        -Method Get `
        -Headers $headers
    
    Write-Host "  ✓ Profile retrieved" -ForegroundColor Green
    Write-Host "  Username: $($profile.username)" -ForegroundColor Gray
    Write-Host "  Email: $($profile.email)" -ForegroundColor Gray
    
    if ($profile.username -ne $username) {
        Write-Host "  ✗ Username mismatch!" -ForegroundColor Red
    }
} catch {
    Write-Host "  ✗ Profile fetch failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Issue 2: DASHBOARD COUNTS - Initial state should be zero
Write-Host "`n[3/8] Testing Initial Dashboard State (Should be Zero)..." -ForegroundColor Green
try {
    $dashboard = Invoke-RestMethod -Uri "$baseUrl/dashboard" `
        -Method Get `
        -Headers $headers
    
    Write-Host "  ✓ Dashboard fetched" -ForegroundColor Green
    Write-Host "  Total Tasks: $($dashboard.totalTasks)" -ForegroundColor Gray
    Write-Host "  Completed Tasks: $($dashboard.completedTasks)" -ForegroundColor Gray
    Write-Host "  Pending Tasks: $($dashboard.pendingTasks)" -ForegroundColor Gray
    Write-Host "  Overdue Tasks: $($dashboard.overdueTasks)" -ForegroundColor Gray
    Write-Host "  Upcoming Deadlines: $($dashboard.upcomingTasks.Count)" -ForegroundColor Gray
    
    if ($dashboard.totalTasks -ne 0) {
        Write-Host "  ⚠ Warning: New user should have 0 tasks" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ✗ Dashboard fetch failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Issue 1 & 8: USER ISOLATION + TASK CRUD - Create tasks
Write-Host "`n[4/8] Testing Task Creation..." -ForegroundColor Green

$tomorrow = (Get-Date).AddDays(1).ToString("yyyy-MM-dd")
$nextWeek = (Get-Date).AddDays(7).ToString("yyyy-MM-dd")
$yesterday = (Get-Date).AddDays(-1).ToString("yyyy-MM-dd")

$tasks = @(
    @{
        title = "Pending Task 1"
        description = "This is a pending task"
        status = "PENDING"
        priority = "HIGH"
        dueDate = $tomorrow
    },
    @{
        title = "Pending Task 2"
        description = "Another pending task"
        status = "PENDING"
        priority = "MEDIUM"
        dueDate = $nextWeek
    },
    @{
        title = "Overdue Task"
        description = "This task is overdue"
        status = "PENDING"
        priority = "HIGH"
        dueDate = $yesterday
    }
)

$createdTasks = @()
foreach ($task in $tasks) {
    try {
        $taskJson = $task | ConvertTo-Json
        $created = Invoke-RestMethod -Uri "$baseUrl/tasks" `
            -Method Post `
            -ContentType "application/json" `
            -Headers $headers `
            -Body $taskJson
        
        $createdTasks += $created
        Write-Host "  ✓ Created: $($created.title)" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ Failed to create task: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Issue 2 & 4: DASHBOARD COUNTS + UPCOMING DEADLINES - Verify after creation
Write-Host "`n[5/8] Testing Dashboard After Task Creation..." -ForegroundColor Green
try {
    $dashboard = Invoke-RestMethod -Uri "$baseUrl/dashboard" `
        -Method Get `
        -Headers $headers
    
    Write-Host "  ✓ Dashboard fetched" -ForegroundColor Green
    Write-Host "  Total Tasks: $($dashboard.totalTasks) (Expected: 3)" -ForegroundColor Gray
    Write-Host "  Completed Tasks: $($dashboard.completedTasks) (Expected: 0)" -ForegroundColor Gray
    Write-Host "  Pending Tasks: $($dashboard.pendingTasks) (Expected: 3)" -ForegroundColor Gray
    Write-Host "  Overdue Tasks: $($dashboard.overdueTasks) (Expected: 1)" -ForegroundColor Gray
    Write-Host "  Upcoming Deadlines: $($dashboard.upcomingTasks.Count) (Expected: 2-3)" -ForegroundColor Gray
    
    $issues = @()
    if ($dashboard.totalTasks -ne 3) { $issues += "Total tasks incorrect" }
    if ($dashboard.completedTasks -ne 0) { $issues += "Completed tasks incorrect" }
    if ($dashboard.pendingTasks -ne 3) { $issues += "Pending tasks incorrect" }
    if ($dashboard.overdueTasks -ne 1) { $issues += "Overdue tasks incorrect" }
    if ($dashboard.upcomingTasks.Count -eq 0) { $issues += "No upcoming deadlines" }
    
    if ($issues.Count -gt 0) {
        Write-Host "`n  ✗ ISSUES FOUND:" -ForegroundColor Red
        $issues | ForEach-Object { Write-Host "    - $_" -ForegroundColor Red }
    } else {
        Write-Host "`n  ✓ All dashboard counts correct!" -ForegroundColor Green
    }
    
    if ($dashboard.upcomingTasks.Count -gt 0) {
        Write-Host "`n  Upcoming Deadlines:" -ForegroundColor Cyan
        $dashboard.upcomingTasks | ForEach-Object {
            Write-Host "    - $($_.title) (Due: $($_.dueDate))" -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "  ✗ Dashboard fetch failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Issue 8: TASK CRUD - Mark task as complete
Write-Host "`n[6/8] Testing Task Completion..." -ForegroundColor Green
if ($createdTasks.Count -gt 0) {
    try {
        $taskToComplete = $createdTasks[0]
        $taskToComplete.status = "COMPLETED"
        
        $updateJson = $taskToComplete | ConvertTo-Json
        $updated = Invoke-RestMethod -Uri "$baseUrl/tasks/$($taskToComplete.id)" `
            -Method Put `
            -ContentType "application/json" `
            -Headers $headers `
            -Body $updateJson
        
        Write-Host "  ✓ Task marked as completed: $($updated.title)" -ForegroundColor Green
        
        # Verify dashboard updates
        $dashboard = Invoke-RestMethod -Uri "$baseUrl/dashboard" `
            -Method Get `
            -Headers $headers
        
        Write-Host "  Dashboard after completion:" -ForegroundColor Cyan
        Write-Host "    Total Tasks: $($dashboard.totalTasks) (Expected: 3)" -ForegroundColor Gray
        Write-Host "    Completed Tasks: $($dashboard.completedTasks) (Expected: 1)" -ForegroundColor Gray
        Write-Host "    Pending Tasks: $($dashboard.pendingTasks) (Expected: 2)" -ForegroundColor Gray
        
        if ($dashboard.completedTasks -ne 1 -or $dashboard.pendingTasks -ne 2) {
            Write-Host "  ✗ Dashboard not updating correctly after completion!" -ForegroundColor Red
        } else {
            Write-Host "  ✓ Dashboard updates correctly!" -ForegroundColor Green
        }
    } catch {
        Write-Host "  ✗ Task completion failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Issue 8: TASK CRUD - Delete task
Write-Host "`n[7/8] Testing Task Deletion..." -ForegroundColor Green
if ($createdTasks.Count -gt 1) {
    try {
        $taskToDelete = $createdTasks[1]
        Invoke-RestMethod -Uri "$baseUrl/tasks/$($taskToDelete.id)" `
            -Method Delete `
            -Headers $headers | Out-Null
        
        Write-Host "  ✓ Task deleted: $($taskToDelete.title)" -ForegroundColor Green
        
        # Verify dashboard updates
        $dashboard = Invoke-RestMethod -Uri "$baseUrl/dashboard" `
            -Method Get `
            -Headers $headers
        
        Write-Host "  Dashboard after deletion:" -ForegroundColor Cyan
        Write-Host "    Total Tasks: $($dashboard.totalTasks) (Expected: 2)" -ForegroundColor Gray
        Write-Host "    Completed Tasks: $($dashboard.completedTasks) (Expected: 1)" -ForegroundColor Gray
        Write-Host "    Pending Tasks: $($dashboard.pendingTasks) (Expected: 1)" -ForegroundColor Gray
        
        if ($dashboard.totalTasks -ne 2) {
            Write-Host "  ✗ Dashboard not updating correctly after deletion!" -ForegroundColor Red
        } else {
            Write-Host "  ✓ Dashboard updates correctly!" -ForegroundColor Green
        }
    } catch {
        Write-Host "  ✗ Task deletion failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Issue 1: USER ISOLATION - Create second user and verify isolation
Write-Host "`n[8/8] Testing User Isolation (User B cannot see User A's tasks)..." -ForegroundColor Green
try {
    $user2 = "isolated_$timestamp"
    $signupData2 = @{
        username = $user2
        email = "$user2@test.com"
        password = $password
    } | ConvertTo-Json

    $signupResponse2 = Invoke-RestMethod -Uri "$baseUrl/auth/signup" `
        -Method Post `
        -ContentType "application/json" `
        -Body $signupData2
    
    $token2 = $signupResponse2.token
    $headers2 = @{
        Authorization = "Bearer $token2"
    }
    
    Write-Host "  ✓ User B created: $user2" -ForegroundColor Green
    
    # Check User B's dashboard (should be empty)
    $dashboard2 = Invoke-RestMethod -Uri "$baseUrl/dashboard" `
        -Method Get `
        -Headers $headers2
    
    Write-Host "  User B's Dashboard:" -ForegroundColor Cyan
    Write-Host "    Total Tasks: $($dashboard2.totalTasks) (Expected: 0)" -ForegroundColor Gray
    Write-Host "    Completed Tasks: $($dashboard2.completedTasks) (Expected: 0)" -ForegroundColor Gray
    Write-Host "    Pending Tasks: $($dashboard2.pendingTasks) (Expected: 0)" -ForegroundColor Gray
    
    if ($dashboard2.totalTasks -ne 0) {
        Write-Host "  ✗ USER ISOLATION BROKEN! User B can see User A's tasks!" -ForegroundColor Red
    } else {
        Write-Host "  ✓ User isolation working correctly!" -ForegroundColor Green
    }
    
    # Get User B's tasks list
    $tasks2 = Invoke-RestMethod -Uri "$baseUrl/tasks" `
        -Method Get `
        -Headers $headers2
    
    if ($tasks2.Count -ne 0) {
        Write-Host "  ✗ User B can see $($tasks2.Count) tasks from other users!" -ForegroundColor Red
    } else {
        Write-Host "  ✓ User B's task list is correctly empty!" -ForegroundColor Green
    }
} catch {
    Write-Host "  ✗ User isolation test failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Final Summary
Write-Host "`n`n=== VERIFICATION SUMMARY ===" -ForegroundColor Cyan
Write-Host "Frontend URL: $frontendUrl" -ForegroundColor Yellow
Write-Host "Backend URL: $baseUrl" -ForegroundColor Yellow
Write-Host "`nTest completed. Check results above for any issues marked with ✗" -ForegroundColor White
Write-Host "`nTo test frontend:" -ForegroundColor White
Write-Host "  1. Open $frontendUrl in browser" -ForegroundColor Gray
Write-Host "  2. Login with: $email / $password" -ForegroundColor Gray
Write-Host "  3. Verify dashboard shows correct counts" -ForegroundColor Gray
Write-Host "  4. Verify welcome message shows: $username" -ForegroundColor Gray
Write-Host "  5. Verify upcoming deadlines are populated" -ForegroundColor Gray
