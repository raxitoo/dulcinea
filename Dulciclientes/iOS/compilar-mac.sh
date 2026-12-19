#!/usr/bin/env bash
# macOS con Xcode, SDK de dispositivo y Python 3. Usa la interfaz propia de Dulcinea.
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
xcrun --sdk iphoneos clang -target arm64-apple-ios16.0 -isysroot "$(xcrun --sdk iphoneos --show-sdk-path)" \
 -fobjc-arc -Os -framework UIKit -framework WebKit -framework Foundation Dulcinea.m -o "$work/Dulcinea"
python3 empaquetar.py "$work/Dulcinea"
