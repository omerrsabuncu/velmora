@echo off
title Velmora cizim
cd /d "%~dp0"
set "B="
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do if exist "%%D\blender.exe" set "B=%%D\blender.exe"
if exist "%ProgramFiles(x86)%\Steam\steamapps\common\Blender\blender.exe" if not defined B set "B=%ProgramFiles(x86)%\Steam\steamapps\common\Blender\blender.exe"
if not defined B (
  echo.
  echo Blender bulunamadi. Once https://www.blender.org/download adresinden kur, sonra tekrar cift tikla.
  echo.
  pause
  exit /b
)
echo Bulunan: %B%
echo Pencereyi kapatma. Kapanirsa tekrar cift tikla, kaldigi yerden devam eder.
echo.
"%B%" -b --factory-startup -P ciz.py
echo.
pause
