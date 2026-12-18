# College Library Management System — MongoDB Assignment 1

**Student:** Ananya Saxena  
**Roll No.:** 075007  
**Section:** K

## Project overview
A synthetic College Library Management System implemented in MongoDB. The project creates raw student, book, and borrowing data; cleans the records; stores relationships using MongoDB ObjectIds; validates data quality; and demonstrates common queries and aggregation with `$lookup`.

## Collections

| Collection | Purpose | Expected documents |
|---|---|---:|
| `Students_Raw` | Uncleaned student source data | 21 |
| `Books_Raw` | Uncleaned book source data | 31 |
| `Borrowings_Raw` | Uncleaned borrowing source data | 42 |
| `Students` | Cleaned student records | 20 |
| `Books` | Cleaned book records | 30 |
| `Borrowings` | Cleaned borrowing records | 40 |

## Files
- `assignment1_library_mongodb.js` — complete 221-line MongoDB Shell script (also duplicated under `src/`).
- `report/` — one-page PDF report and editable Word copy.
- `evidence/` — selected MongoDB Compass and Shell screenshots.

## Run the script
Run with MongoDB Shell (`mongosh`) connected to a MongoDB deployment:

```bash
mongosh "YOUR_MONGODB_CONNECTION_STRING" --file assignment1_library_mongodb.js
```

Replace the placeholder with your own connection string. Do not commit credentials or connection strings to GitHub.

**Important:** The script begins by dropping and recreating the `CollegeLibrary` database so that the dataset is reproducible. Running it again will erase and rebuild that database. Do not run it against a database containing data you need to keep. It does not intentionally target other databases.

## Data preparation and validation
The script deliberately introduces duplicate business keys, an invalid student year, a negative book quantity, and orphan borrowing references in the raw collections. It then deduplicates students and books, corrects the invalid year and negative quantity, excludes borrowing rows with missing student/book references, and stores valid references as ObjectIds.

The script prints cleaned document counts, duplicate/value/reference checks, and examples of filtering, projection, sorting, counting, and `$lookup` aggregation.

## Expected cleaned counts
- Students: 20
- Books: 30
- Borrowings: 40

Synthetic names, emails, and records are for academic demonstration only.
