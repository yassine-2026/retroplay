#!/usr/bin/env python3
"""RetroPlay — خادم محلي بسيط للموقع (يشتغل على الحاسوب والهاتف عبر الشبكة)."""
import http.server
import socketserver
import socket
import os
import sys

PORT = 8000
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # نسكوت اللوغ باش يبقى النظيف


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


if __name__ == "__main__":
    try:
        with Server(("0.0.0.0", PORT), Handler) as httpd:
            ip = lan_ip()
            print("=" * 52)
            print("  🕹️  ريترو بلاي — الخادم يشتغل!")
            print("=" * 52)
            print(f"  على هذا الحاسوب : http://localhost:{PORT}")
            if ip:
                print(f"  على الهاتف (نفس الوايفاي) : http://{ip}:{PORT}")
            print("=" * 52)
            print("  للإيقاف: اضغط Ctrl+C")
            print("=" * 52)
            sys.stdout.flush()
            httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nتم إيقاف الخادم.")
    except OSError as e:
        print(f"خطأ: المنفذ {PORT} مستعمل — {e}")
