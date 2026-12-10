#!/bin/sh
# app 폴더를 GitHub Pages(gh-pages 브랜치)에 올려요.
# 앱을 고쳤다면 먼저 app/sw.js의 VERSION 숫자를 올리고 커밋한 뒤 실행하세요.
set -e
cd "$(dirname "$0")"
git push origin main
git push origin "$(git subtree split --prefix app main)":refs/heads/gh-pages --force
echo "배포 완료: https://rianmom.github.io/our-winter/ (반영까지 1분 정도 걸려요)"
