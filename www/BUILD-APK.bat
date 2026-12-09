@echo off
title Build Seller Portable Android APK
echo ====================================================
echo   Building Seller Portable (.APK) - MeatSales Pro KH
echo ====================================================
call npm install
call npx cap add android
call npx cap sync android
cd android
call gradlew.bat assembleDebug
echo.
echo [SUCCESS] File APK ready at:
echo androidappuildoutputsapkdebugapp-debug.apk
pause
