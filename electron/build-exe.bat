@echo off
chcp 65001 >nul
echo ================================================
echo   CET-6 词汇学习系统 - EXE 打包工具
echo ================================================
echo.

cd /d "%~dp0"

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到 Node.js，请先安装 Node.js
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)

echo [信息] Node.js 版本：
node --version
echo.

echo [1/3] 安装 Electron 依赖...
call npm install
if %errorlevel% neq 0 (
    echo [错误] 依赖安装失败，请检查网络连接
    pause
    exit /b 1
)

echo.
echo [2/3] 正在打包为 EXE 文件...
echo 提示：首次打包可能需要下载 Electron 二进制文件（约100MB）
echo.

call npx electron-builder --win portable
if %errorlevel% neq 0 (
    echo.
    echo [错误] 打包失败
    echo 常见问题：
    echo 1. 网络连接问题导致 Electron 下载失败
    echo 2. 磁盘空间不足
    echo 3. 杀毒软件拦截
    pause
    exit /b 1
)

echo.
echo ================================================
echo   [3/3] 打包完成！
echo ================================================
echo.
echo 文件位置：
echo   便携版：electron\dist\CET-6 词汇学习.exe
echo.
echo 你可以：
echo   1. 直接双击 exe 文件运行
echo   2. 将 exe 文件复制到其他位置使用
echo   3. 分发给其他 Windows 用户直接使用
echo.
echo 提示：运行 build-exe-installer.bat 可生成安装版
echo.
pause