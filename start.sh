#!/bin/bash
cd "$(dirname "$0")"
echo "============================================"
echo "  RetroPlay - starting local server..."
echo "============================================"
python3 server.py &
sleep 2
xdg-open http://localhost:8000 >/dev/null 2>&1 &
wait
