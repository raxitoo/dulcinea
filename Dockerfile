FROM python:3.12-slim
WORKDIR /opt/dulcinea
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -u 10001 -r caja && mkdir /datos && chown caja /datos
COPY app ./app
USER caja
ENV DUL_DATA=/datos DUL_HOST=0.0.0.0 DUL_PORT=3180 DUL_HTTPS=1
CMD ["python","app/server.py"]
