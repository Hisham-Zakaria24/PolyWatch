"""PolyWatch anomaly detection service (Python, stdlib only).

POST /detect  {"values": [..numbers..], "method": "zscore" | "ewma" | "both"}
GET  /health
"""
import json
import math
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("ANOMALY_PORT", "8001"))


def zscore_detect(values, threshold=3.0):
    n = len(values)
    if n < 5:
        return []
    mean = sum(values) / n
    std = math.sqrt(sum((v - mean) ** 2 for v in values) / n)
    if std == 0:
        return []
    out = []
    for i, v in enumerate(values):
        z = (v - mean) / std
        if abs(z) > threshold:
            out.append({"index": i, "value": v, "score": round(z, 3), "method": "zscore"})
    return out


def ewma_detect(values, alpha=0.3, k=3.0, warmup=5):
    """Flags points whose residual vs. the EWMA forecast exceeds k * running sigma."""
    n = len(values)
    if n <= warmup:
        return []
    head = values[:warmup]
    m = sum(head) / warmup
    var = sum((v - m) ** 2 for v in head) / warmup
    out = []
    for i in range(warmup, n):
        v = values[i]
        resid = v - m
        sigma = math.sqrt(var)
        if sigma > 0 and abs(resid) > k * sigma:
            out.append({"index": i, "value": v, "score": round(resid / sigma, 3), "method": "ewma"})
            # do not let the outlier pollute the baseline too much
            v = m + math.copysign(k * sigma, resid)
        m = alpha * v + (1 - alpha) * m
        var = alpha * (resid ** 2) + (1 - alpha) * var
    return out


def detect(values, method="both"):
    clean = [float(v) for v in values if isinstance(v, (int, float)) and math.isfinite(v)]
    result = []
    if method in ("zscore", "both"):
        result += zscore_detect(clean)
    if method in ("ewma", "both"):
        result += ewma_detect(clean)
    result.sort(key=lambda a: a["index"])
    return result


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            return self._send(200, {"status": "ok", "service": "anomaly"})
        self._send(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/detect":
            return self._send(404, {"error": "not found"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(length) or b"{}")
            values = data.get("values", [])
            if not isinstance(values, list):
                raise ValueError("values must be a list")
            method = data.get("method", "both")
            if method not in ("zscore", "ewma", "both"):
                raise ValueError("invalid method")
        except (ValueError, json.JSONDecodeError) as e:
            return self._send(400, {"error": str(e)})
        self._send(200, {"anomalies": detect(values, method), "count": len(values)})

    def log_message(self, fmt, *args):  # quiet logs
        pass


if __name__ == "__main__":
    print(f"[anomaly] listening on :{PORT}")
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
