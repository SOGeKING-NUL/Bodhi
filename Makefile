.PHONY: run dev test

run:
	cd backend && uvicorn src.api.app:app --reload --host 0.0.0.0 --port 8000

dev:
	cd client && npm run dev

test:
	cd backend && python -m tests.test_core && python -m tests.test_dialogue && python -m tests.test_interview_loop && python -m tests.test_abandoned && python -m tests.test_stt && python -m tests.test_ports_auth && python -m tests.test_ports_storage && python -m tests.test_ports_llm && python -m tests.test_ports_deploy && python -m tests.test_socket_interview
