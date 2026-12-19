@echo off
rem === 本地试玩：用 Workshop Tools 模式直接加载本地 addon（不上传工坊）===
rem 先确认已经关闭 Dota 2（同一时间只能有一个实例）。
set "DOTA=D:\SteamLibrary\steamapps\common\dota 2 beta\game\bin\win64\dota2.exe"
if not exist "%DOTA%" (
  echo Dota 2 not found: %DOTA%
  pause
  exit /b 1
)
start "" "%DOTA%" -novid -disable_stall_monitor -tools -addon dota_roguelike -console -insecure -dev -uidev -vconport 29000 +sv_cheats 1 +developer 1 +dota_launch_custom_game dota_roguelike rogue_arena
