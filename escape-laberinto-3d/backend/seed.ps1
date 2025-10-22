 = @'
{
  "username": "player1",
  "level": "1-1",
  "time_taken": 42.5,
  "score": 9000
}
'@;
 = @'
{
  "username": "player2",
  "level": "1-2",
  "time_taken": 37.2,
  "score": 12345
}
'@;
Invoke-RestMethod -Method Post -ContentType 'application/json' -Body  -Uri 'http://localhost:3000/scores' | Out-Null
Invoke-RestMethod -Method Post -ContentType 'application/json' -Body  -Uri 'http://localhost:3000/scores' | Out-Null
 = Invoke-RestMethod -Method Get -Uri 'http://localhost:3000/users'
 = Invoke-RestMethod -Method Get -Uri 'http://localhost:3000/scores'
[pscustomobject]@{ users = ; scores =  } | ConvertTo-Json -Compress | Set-Content seed-output.json -Encoding utf8
