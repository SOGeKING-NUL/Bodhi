"""The Hugging Face files agree with each other and with the code. Run: python -m tests.test_ports_deploy"""

import re
from pathlib import Path

from tests import fakes

ROOT = Path(__file__).parents[1]
DOCKER = (ROOT / "Dockerfile.hf").read_text(encoding="utf-8")
README = (ROOT / "README.hf.md").read_text(encoding="utf-8")
GUIDE = (ROOT.parent / "docs" / "DEPLOYMENT.md").read_text(encoding="utf-8")
CODE = "\n".join(p.read_text(encoding="utf-8") for p in (ROOT / "src").rglob("*.py"))


def test_one_port_everywhere():
    assert README.startswith("---\n") and "app_port: 7860" in README
    assert "EXPOSE 7860" in DOCKER and '"--port", "7860"' in DOCKER


def test_the_image_copies_files_that_exist():
    sources = re.findall(r"^COPY (\S+)", DOCKER, re.M)
    assert sources and all((ROOT / s).exists() for s in sources), sources
    assert '"src.api.app:app"' in DOCKER and "--workers" not in DOCKER


def test_settings_match_the_code():
    listed = set(re.findall(r"^\| `(\w+)`", README, re.M))
    assert all(f'"{name}"' in CODE for name in listed), "the code never reads one of these"
    required = re.search(r"for name in \(([^)]+)\):\s+if not os\.getenv\(name\)", CODE)[1]
    assert {*re.findall(r'"(\w+)"', required), "REDIS_URL", "CLERK_FRONTEND_API_URL", "BODHI_ALLOWED_ORIGINS"} <= listed


def test_the_guide_quotes_real_output():
    for text in ("REDIS IS NOT REACHABLE", "sessions_survive_restart", "Authentication is not configured", " is required"):
        assert text in GUIDE and text in CODE, text


if __name__ == "__main__":
    fakes.run_all(globals())
