#!/bin/bash
# 用法: tools/sheet.sh <目录名> <输出目录>  把截图拼成一张总览
cd "$(dirname "$0")/../shots/$1" && montage desktop-*.png -resize 640x -tile 3x -geometry +6+6 -quality 85 "$2/$1.jpg" && montage mobile-*.png -resize 260x -tile 5x -geometry +6+6 -quality 85 "$2/$1-m.jpg"
