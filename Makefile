.PHONY: run dev test

run:
	cd backend && uvicorn src.api.app:app --reload --host 0.0.0.0 --port 8000

dev:
	cd client && npm run dev

test:
	cd backend && python -m tests.test_core
