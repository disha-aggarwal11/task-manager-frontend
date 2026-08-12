# Test Dashboard API
Write-Host "Testing Dashboard API..."

# First, let's get a token by logging in
$loginBody = @{
    email = "test@test.com"
    password = "password123"
    rememberMe = $true
} | ConvertTo-Json

try {
    $loginResponse = Invoke-RestMethod -Uri "http://localhost:8080/auth/login" `
        -Method POST `
        -Body $loginBody `
        -ContentType "application/json" `
        -SessionVariable session

    Write-Host "`n=== LOGIN RESPONSE ===" -ForegroundColor Green
    Write-Host ($loginResponse | ConvertTo-Json -Depth 10)

    $token = $loginResponse.accessToken

    # Now test the dashboard endpoint
    $dashboardResponse = Invoke-RestMethod -Uri "http://localhost:8080/dashboard" `
        -Method GET `
        -Headers @{
            "Authorization" = "Bearer $token"
        } `
        -WebSession $session

    Write-Host "`n=== DASHBOARD RESPONSE ===" -ForegroundColor Green
    Write-Host ($dashboardResponse | ConvertTo-Json -Depth 10)

    # Test tasks endpoint
    $tasksResponse = Invoke-RestMethod -Uri "http://localhost:8080/tasks/all" `
        -Method GET `
        -Headers @{
            "Authorization" = "Bearer $token"
        } `
        -WebSession $session

    Write-Host "`n=== TASKS RESPONSE ===" -ForegroundColor Green
    Write-Host ($tasksResponse | ConvertTo-Json -Depth 10)

    # Test profile endpoint
    $profileResponse = Invoke-RestMethod -Uri "http://localhost:8080/profile" `
        -Method GET `
        -Headers @{
            "Authorization" = "Bearer $token"
        } `
        -WebSession $session

    Write-Host "`n=== PROFILE RESPONSE ===" -ForegroundColor Green
    Write-Host ($profileResponse | ConvertTo-Json -Depth 10)

} catch {
    Write-Host "`nERROR: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response Body: $responseBody" -ForegroundColor Yellow
    }
}
