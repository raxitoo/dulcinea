#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
cp ../Dulcinea.html .
trap 'rm -f Dulcinea.html icono_*.syso' EXIT
export CGO_ENABLED=0 GOFLAGS="-buildvcs=false"
go test .
for cpu in amd64 arm64; do
 go run github.com/akavel/rsrc@v0.10.2 -arch "$cpu" -ico ../Iconos/Dulcinea.ico -o "icono_windows_${cpu}.syso"
 win=../Dulcinea.exe
 if [ "$cpu" = arm64 ]; then win=../Dulcinea-ARM64.exe; fi
 GOOS=windows GOARCH=$cpu go build -trimpath -ldflags='-s -w -H windowsgui' -o "$win" .
 d="../Mac-$cpu/Dulcinea.app/Contents"
 mkdir -p "$d/MacOS" "$d/Resources" "../Linux-$cpu"
 GOOS=linux GOARCH=$cpu go build -trimpath -ldflags='-s -w' -o "../Linux-$cpu/Dulcinea" .
 GOOS=darwin GOARCH=$cpu go build -trimpath -ldflags='-s -w' -o "$d/MacOS/Dulcinea" .
 cp ../Iconos/Dulcinea.icns "$d/Resources/"
 cp Info.plist "$d/Info.plist"
done
