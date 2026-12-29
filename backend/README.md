# Website backend

Needs Python 3.13 and a PostgreSQL 16 or newer database.

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env                 # then fill in DATABASE_URL
alembic upgrade head
python -m scripts.seed --publish     # sample content, shown straight away. Local work only
uvicorn app.main:app --reload        # http://localhost:8000/docs
```

| Command | Purpose |
|---|---|
| `python -m scripts.seed` | Sample content as drafts |
| `python -m scripts.seed_test_enquiries` | Eight made-up enquiries for trying the dashboard. `--remove` takes them out. Refused in production |
| `python -m scripts.create_admin --email a@b.com --name "Name"` | First owner. Needs Firebase |
| `python -m scripts.smoke --api https://… --site https://…` | Checks a site that is online. Changes nothing |
| `python -m scripts.erase_old_enquiries` | Removes customer details 12 months after closing |
| `alembic revision --autogenerate -m "what changed"` | New migration. Always read it before using it |

**Tests** empty their database, so its name must end in `_test`:

```bash
TEST_DATABASE_URL=postgresql://USER:PASSWORD@localhost/snf_test pytest
```

`requirements.txt` is made from `requirements.in` with `uv pip compile requirements.in -o requirements.txt`.
