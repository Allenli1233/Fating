FROM python:3.12-slim

WORKDIR /app

# 先装依赖（利用镜像层缓存），再拷源码
COPY pyproject.toml README.md ./
COPY app ./app
RUN pip install --no-cache-dir .

# 平台通过 $PORT 注入端口（Render 等）；本地默认 8000
ENV PORT=8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
