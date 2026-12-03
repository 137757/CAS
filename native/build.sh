#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
app="$root/dist/Study CAS.app"
contents="$app/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources" "$root/dist/swift-cache"
python3 "$root/native/bundle.py" "$contents/Resources"
cp "$root/native/Info.plist" "$contents/Info.plist"
swiftc -O -target "$(uname -m)-apple-macosx13.0" -module-cache-path "$root/dist/swift-cache" \
    "$root/native/main.swift" -o "$contents/MacOS/StudyCAS"
printf '%s\n' "$app"
