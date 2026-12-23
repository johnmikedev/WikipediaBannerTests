#!/bin/sh
# Rebuild everything from the files in Data. Needs Python 3 with duckdb and scipy.
set -e
cd "$(dirname "$0")"
python3 Code/ReadLogs.py   # campaign logs to a list of tests
python3 Code/Labels.py     # what each test changed, in words
python3 Code/Analyse.py    # runs Sql/ and the statistics
python3 Code/PageData.py   # numbers for the page
python3 Code/Check.py      # works the main numbers out again
