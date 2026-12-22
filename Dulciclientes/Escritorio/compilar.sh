#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
cp ../Dulcinea.html .
trap 'rm -f Dulcinea.html icono_*.syso' EXIT
export CGO_ENABLED=0 GOFLAGS="-buildvcs=false"
go test .
versionador=(go run github.com/josephspurrier/goversioninfo/cmd/goversioninfo@v1.5.0)
if [[ -n "${GOVERSIONINFO:-}" ]]; then versionador=("$GOVERSIONINFO"); fi
for cpu in amd64 arm64; do
 flags=(-64)
 if [ "$cpu" = arm64 ]; then flags+=(-arm); fi
 "${versionador[@]}" "${flags[@]}" \
   -icon ../Iconos/Dulcinea.ico -product-name Dulciclientes -internal-name Dulciclientes -original-name Dulciclientes.exe \
   -description "Dulciclientes" -o "icono_windows_${cpu}.syso" ../../instalador/versioninfo.json
 win=../Dulciclientes.exe
 if [ "$cpu" = arm64 ]; then win=../Dulciclientes-ARM64.exe; fi
 GOOS=windows GOARCH=$cpu go build -trimpath -ldflags='-s -w -H windowsgui' -o "$win" .
 d="../Mac-$cpu/Dulciclientes.app/Contents"
 mkdir -p "$d/MacOS" "$d/Resources" "../Linux-$cpu"
 GOOS=linux GOARCH=$cpu go build -trimpath -ldflags='-s -w' -o "../Linux-$cpu/Dulciclientes" .
 GOOS=darwin GOARCH=$cpu go build -trimpath -ldflags='-s -w' -o "$d/MacOS/Dulciclientes" .
 cp ../../Clientes/Iconos/Dulcinea.icns "$d/Resources/"
 cp Info.plist "$d/Info.plist"
done
