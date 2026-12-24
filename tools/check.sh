#!/bin/bash
# 独显截图 + 总览拼图: tools/check.sh <目录名> <输出目录>
cd "$(dirname "$0")/.."; __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia node tools/shot.mjs demos/$1 && tools/sheet.sh $1 $2
