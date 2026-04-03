FROM node:20-alpine AS frontend-builder

WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ .
RUN npm run build


FROM python:3.12-slim

WORKDIR /app

COPY pyproject.toml .
COPY daimon_web/ daimon_web/

RUN pip install --no-cache-dir .

# Copy built frontend into the expected location
COPY --from=frontend-builder /frontend/dist ./frontend/dist

EXPOSE 8000
CMD ["uvicorn", "daimon_web.main:app", "--host", "0.0.0.0", "--port", "8000"]
