#!/bin/sh
set -e

echo "=== APR Service Backend Starting ==="
echo "Node version: $(node --version)"
echo "Working directory: $(pwd)"
echo "Contents:"
ls -la

echo ""
echo "=== Checking dist folder ==="
ls -la dist/ || echo "dist folder not found!"

echo ""
echo "=== Creating logs directory ==="
mkdir -p /app/logs
chmod 777 /app/logs
ls -la /app/logs

echo ""
echo "=== Environment Check ==="
echo "NODE_ENV: $NODE_ENV"
echo "PORT: $PORT"
echo "DB_HOST: $DB_HOST"
echo "DB_NAME: $DB_NAME"

echo ""
echo "=== Starting Application ==="
echo "Running: node dist/index.js"
node dist/index.js 2>&1 || {
    EXIT_CODE=$?
    echo ""
    echo "!!! Application crashed with exit code: $EXIT_CODE !!!"
    echo ""
    echo "=== Checking error log ==="
    if [ -f /app/logs/error.log ]; then
        echo "Last 50 lines of error.log:"
        tail -50 /app/logs/error.log
    else
        echo "No error.log found"
    fi
    exit $EXIT_CODE
}

