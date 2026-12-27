# Projenin backend imajıyla aynı Python sürümü ve aynı bağımlılıklar + test araçları
FROM python:3.11-slim
COPY backend/requirements.txt /req/requirements.txt
COPY tests/backend/requirements-test.txt /req/requirements-test.txt
RUN pip install --no-cache-dir -r /req/requirements.txt -r /req/requirements-test.txt
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
# main.py "static" klasörünü çalışma dizinine göre arıyor, bu yüzden /app
WORKDIR /app
ENTRYPOINT ["python", "-m", "pytest", "-c", "/tests/pytest.ini", "--rootdir=/tests", "/tests"]
