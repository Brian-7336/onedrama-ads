"""사이트를 내 컴퓨터에서 여는 서버.

    python tools/serve.py [포트]      (기본 5173)

python -m http.server 와 같지만 두 가지가 다르다.
1. 내 컴퓨터(127.0.0.1)에서만 열린다.
2. 소재 준비 화면에서 만든 세로 예고편을 작품 폴더에 바로 저장한다 (PUT).
   받는 곳은 광고_드라마목록/<CP>/<작품>/ 안, 파일 이름은 「…_광고용_세로예고편.mp4」「…_광고용_세로예고편_1분.mp4」뿐이다.
   CP가 준 원본이나 다른 파일은 덮어쓰지 못한다.
"""
import http.server
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAVE_ROOT = os.path.join(ROOT, '광고_드라마목록')
NAME = re.compile(r'^[^\\/:*?"<>|]+_광고용_세로예고편(_1분)?\.(mp4|webm)$')
MAX = 1024 * 1024 * 1024
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
ORIGINS = {'http://localhost:%d' % PORT, 'http://127.0.0.1:%d' % PORT}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def _reply(self, code, text):
        body = text.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_PUT(self):
        # 이 사이트에서 보낸 것만 받는다 (다른 웹 페이지가 몰래 보내는 것을 막는다).
        if self.headers.get('Origin') not in ORIGINS:
            return self._reply(403, '이 사이트에서 보낸 요청만 받습니다')
        rel = urllib.parse.unquote(self.path.split('?')[0]).lstrip('/')
        full = os.path.normpath(os.path.join(ROOT, rel))
        folder, name = os.path.dirname(full), os.path.basename(full)
        parts = os.path.relpath(full, SAVE_ROOT).split(os.sep)
        if parts[0] == '..' or len(parts) != 3 or not os.path.isdir(folder):
            return self._reply(400, '광고_드라마목록/<CP>/<작품>/ 폴더에만 저장합니다')
        if not NAME.match(name):
            return self._reply(400, '세로 예고편 파일 이름만 받습니다')
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > MAX:
            return self._reply(400, '파일 크기가 맞지 않습니다')
        tmp = full + '.part'
        try:
            with open(tmp, 'wb') as f:
                left = n
                while left > 0:
                    chunk = self.rfile.read(min(left, 1 << 20))
                    if not chunk:
                        raise IOError('받다가 끊겼습니다')
                    f.write(chunk)
                    left -= len(chunk)
            os.replace(tmp, full)
        except Exception as e:  # noqa: BLE001
            if os.path.exists(tmp):
                os.remove(tmp)
            return self._reply(500, '저장하지 못했습니다: %s' % e)
        self._reply(200, os.path.relpath(full, ROOT).replace(os.sep, '/'))


if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print('http://localhost:%d  (끄려면 Ctrl+C)' % PORT)
    srv.serve_forever()
