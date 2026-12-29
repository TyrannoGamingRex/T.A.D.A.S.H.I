@echo off
rem Used by the Start files: run.bat MODEL CONTEXT-SIZE [VISION-FILE]
cd /d "%~dp0.."
if not exist runtime\koboldcpp.exe goto missing
if not exist "models\%~1" goto missing
if not "%~3"=="" if not exist "models\%~3" goto missing
if exist user\key.js del user\key.js
if exist user\commands.on start "Tadashi Helper" /min powershell -NoProfile -ExecutionPolicy Bypass -File scripts\helper.ps1
set EYES=
if not "%~3"=="" set EYES=--mmproj "models\%~3"
echo Starting Tadashi. Keep this window open, it is his brain.
runtime\koboldcpp.exe --model "models\%~1" %EYES% --whispermodel models\whisper-small-q5_1.bin --ttsmodel models\Kokoro_no_espeak_Q4.gguf --usecpu --contextsize %~2 --host 127.0.0.1 --onready "start runtime\electron\electron.exe desktop"
echo.
echo Tadashi stopped. If you didn't close him, your PC may be low on memory: close other apps and try again.
pause
exit /b
:missing
echo Some files are missing. Run Setup first, and choose this version when it asks.
pause
