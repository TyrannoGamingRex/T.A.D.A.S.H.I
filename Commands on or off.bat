@echo off
cd /d "%~dp0"
if not exist user mkdir user
if exist user\commands.on (
  del user\commands.on
  echo Computer commands are now OFF.
) else (
  echo on> user\commands.on
  echo Computer commands are now ON. Tadashi can open apps, type and click when you ask.
)
echo Restart Tadashi for this to take effect.
pause
