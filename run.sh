#!/bin/bash
# Script para reiniciar la API y el frontend de una vez

cd "/mnt/c/Users/hidal/OneDrive/Desktop/spofiy fake/apps/api" || exit
echo "🔄 Reiniciando API..."
fuser -k 3001/tcp 2>/dev/null || true
npm run dev &
sleep 2

cd "/mnt/c/Users/hidal/OneDrive/Desktop/spofiy fake/apps/web" || exit
echo "🔄 Reiniciando Web (Ionic + Angular)..."
fuser -k 4200/tcp 2>/dev/null || true
npm start &
sleep 2

echo "✅ Servidores iniciados."
echo "   API:   http://127.0.0.1:3001"
echo "   Web:   http://127.0.0.1:4200"
echo "   Abre:  http://localhost:4200"