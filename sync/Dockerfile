FROM python:3.12-slim

WORKDIR /app

COPY pyproject.toml .
COPY daimon/ daimon/

RUN pip install --no-cache-dir .

CMD ["daimon", "sync"]
