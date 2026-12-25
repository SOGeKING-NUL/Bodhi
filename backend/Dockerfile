FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src/ ./src/

RUN useradd -m -u 1000 bodhi
USER bodhi
EXPOSE 8000

# One worker: live calls are held in this process. Scale by running more containers
# behind sticky routing, not by adding workers.
CMD ["uvicorn", "src.api.app:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "*"]
