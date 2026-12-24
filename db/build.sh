#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
db="${1:-top500.db}"
rm -f "$db"
cat db/01_schema.sql db/02_extract.sql db/03_transform_load.sql db/04_verify.sql | sqlite3 -bail "$db"
