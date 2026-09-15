# Sistema.PER — Mailing, Address Management & `.PER` File Generation

Web application for managing subscriber/address records, processing delivery reports and generating fixed-width `.PER` files for postal/operational workflows.

The project combines a **Node.js + Express + MySQL** backend with a lightweight **HTML/CSS/JavaScript** frontend.

> Aplicação voltada ao gerenciamento de cadastros, análise de entregas/não entregas e geração de arquivos `.PER` a partir de dados estruturados.

---

## Overview

Sistema.PER was created to centralize operational tasks that would otherwise depend on spreadsheets and manual file preparation.

The current implementation includes:

- Address/subscriber CRUD
- Search and pagination
- Filtering by state and city
- Delivery / non-delivery report processing
- `.xls` / spreadsheet ingestion
- Delivery summary by edition
- Non-delivery reason aggregation
- `.PER` generation using fixed-width layouts
- CP1252 encoding for generated output
- Comparison against a reference `.PER` model

---

## Architecture

```text
┌─────────────────────────────┐
│ HTML / CSS / JavaScript UI  │
│ cadastro · dashboard · etc. │
└──────────────┬──────────────┘
               │ REST API
               ▼
┌─────────────────────────────┐
│      Node.js / Express      │
│ controllers · routes · svc  │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│            MySQL            │
│ addresses · delivery data   │
└─────────────────────────────┘
```

Repository structure:

```text
.
├── backend/
│   ├── assets/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middlewares/
│       ├── routes/
│       ├── services/
│       ├── app.js
│       └── server.js
├── frontend/
│   ├── css/
│   ├── js/
│   ├── cadastro.html
│   ├── dashboard.html
│   ├── login.html
│   ├── naoentregues.html
│   └── vercadastros.html
└── README.md
```

---

## Backend

The backend exposes REST endpoints for three main domains:

### Addresses

`/api/enderecos`

Supports address management with:

- create
- read
- update
- delete
- pagination
- free-text search
- filtering by UF/state
- filtering by city
- grouped totals by state/city

### Delivery reports

`/api/entregas`

Processes delivery/non-delivery reports and stores summaries by publication/edition.

The implementation can:

- read spreadsheet-based reports
- handle HTML-table formatted legacy reports
- normalize text for matching
- match records by subscriber code when available
- fall back to normalized name matching
- persist non-delivered records
- calculate delivered vs. non-delivered totals
- aggregate non-delivery reasons
- keep edition-level historical summaries

### `.PER` generation

`/api/per`

Generates `.PER` output from database records.

The generator includes:

- fixed-width field formatting
- left/right padding rules
- text normalization
- state-level totals
- address record generation
- model-based header/code reuse
- CP1252 output encoding
- optional byte-level comparison with a reference `.PER` file

---

## Main technologies

### Backend

- Node.js
- Express 5
- MySQL2
- Multer
- XLSX
- iconv-lite
- dotenv
- CORS

### Frontend

- HTML5
- CSS3
- JavaScript

### Database

- MySQL

---

## Local development

### Requirements

- Node.js 20+
- npm
- MySQL

### Backend setup

```bash
cd backend
npm install
```

Create a local `.env` file:

```env
PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=revista
DB_PORT=3306

# Optional: custom reference .PER file or directory
PER_MODEL_PATH=
```

Start in development mode:

```bash
npm run dev
```

Or:

```bash
npm start
```

Health check:

```text
GET /health
```

---

## Frontend

The frontend is intentionally lightweight and can be served using a local static server or integrated with the backend deployment.

Main screens currently include:

- Login
- Registration / address entry
- Dashboard
- Registered records
- Non-delivered records

---

## `.PER` generation notes

The generator works with fixed-size records and uses a reference model when available.

Important implementation details:

- output encoding: **Windows-1252 / CP1252**
- address data is normalized to uppercase
- diacritics are removed when required for output consistency
- field sizes are controlled with explicit padding/truncation
- generated content can be checked against a reference model byte-by-byte

This part of the project demonstrates work with **legacy file formats, encoding constraints and deterministic record layouts**.

---

## Delivery analysis

The delivery module converts imported operational reports into structured metrics such as:

- total registered addresses
- records found in the imported report
- non-delivered records
- unmatched records
- estimated delivered total
- non-delivery reasons
- per-edition history

This reduces manual comparison between mailing databases and returned delivery spreadsheets.

---

## Project status

Active / evolving project.

The repository reflects an operational prototype and may contain implementation areas that are still being refined.

---

## Portfolio value

This project demonstrates practical experience with:

- Node.js backend development
- REST API design
- MySQL integration
- CRUD and paginated queries
- spreadsheet/file processing
- legacy text encodings
- fixed-width file generation
- data normalization and reconciliation
- operational workflow automation

---

## Author

**Roger Schneider**  
Software Developer | AI Solutions

[LinkedIn](https://www.linkedin.com/in/roger-schneider-dev/) · [GitHub Profile](https://github.com/Schneider-Roger)
