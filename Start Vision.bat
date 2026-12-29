@echo off
cd /d "%~dp0"
call scripts\run.bat Qwen_Qwen3-VL-4B-Instruct-Q4_K_M.gguf 8192 mmproj-Qwen_Qwen3-VL-4B-Instruct-f16.gguf
