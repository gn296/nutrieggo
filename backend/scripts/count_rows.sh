#!/usr/bin/env bash
# Prints the number of rows in every table. Compare the lists before and after a restore.
set -euo pipefail
psql "${1:?give a database address}" -XAt -F ' ' -c "select table_name, (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', table_name), false, true, '')))[1] from information_schema.tables where table_schema = 'public' order by 1"
