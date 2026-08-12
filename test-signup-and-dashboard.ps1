# Test Signup and Dashboard API
Write-Host "Testing Signup and Dashboard API..."

# First, signup
$signupBody = @{
    username = "testuser"
    email = "testuser@test.com"
    password = "password123"
} | ConvertTo-Json

try {
    Write-Host "`n=== SIGNING UP ===" -ForegroundColor Cyan
    $signupResponse = Invoke-RestMethod -Uri "http://localhost:8080/auth/signup" `
        -Method POST `
        -Body $signupBody `
        -ContentType "application/json"

    Write-Host ($signupResponse | ConvertTo-Json -Depth 10)

    # Now login
    $loginBody = @{
        email = "testuser@test.com"
        password = "password123"
        rememberMe = $true
    } | ConvertTo-Json

    Write-Host "`n=== LOGGING IN ===" -ForegroundColor Cyan
    $loginResponse = Invoke-RestMethod -Uri "http://localhost:8080/auth/login" `
        -Method POST `
        -Body $loginBody `
        -ContentType "application/json" `
        -SessionVariable session

    Write-Host ($loginResponse | ConvertTo-Json -Depth 10)

    $token = $loginResponse.accessToken

    # Create a task
    $taskBody = @{
        title = "Test Task 1"
        description = "This is a test task"
        completed = $false
        dueDate = "2026-08-15"
    } | ConvertTo-Json

    Write-Host "`n=== CREATING TASK ===" -ForegroundColor Cyan
    $taskResponse = Invoke-RestMethod -Uri "http://localhost:8080/tasks" `
        -Method POST `
        -Body $taskBody `
        -ContentType "application/json" `
        -Headers @{
            "Authorization" = "Bearer $token"
        } `
        -WebSession $session

    Write-Host ($taskResponse | ConvertTo-Json -Depth 10)

    # Now test the dashboard endpoint
    Write-Host "`n=== GETTING DASHBOARD ===" -ForegroundColor Cyan
    $dashboardResponse = Invoke-RestMethod -Uri "http://localhost:8080/dashboard" `
        -Method GET `
        -Headers @{
            "Authorization" = "Bearer $token"
        } `
        -WebSession $session

    Write-Host "=== DASHBOARD RESPONSE ===" -ForegroundColor Green
    Write-Host ($dashboardResponse | ConvertTo-Json -Depth 10)

    # Test tasks endpoint
    Write-Host "`n=== GETTING ALL TASKS ===" -ForegroundColor Cyan
    $tasksResponse = Invoke-RestMethod -Uri "http://localhost:8080/tasks/all" `
        -Method GET `
        -Headers @{
            "Authorization" = "Bearer $token"
        } `
        -WebSession $session

    Write-Host "=== TASKS RESPONSE ===" -ForegroundColor Green
    Write-Host ($tasksResponse | ConvertTo-Json -Depth 10)

    # Test profile endpoint
    Write-Host "`n=== GETTING PROFILE ===" -ForegroundColor Cyan
    $profileResponse = Invoke-RestMethod -Uri "http://localhost:8080/profile" `
        -Method GET `
        -Headers @{
            "Authorization" = "Bearer $token"
        } `
        -WebSession $session

    Write-Host "=== PROFILE RESPONSE ===" -ForegroundColor Green
    Write-Host ($profileResponse | ConvertTo-Json -Depth 10)

} catch {
    Write-Host "`nERROR: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response Body: $responseBody" -ForegroundColor Yellow
    }
}
