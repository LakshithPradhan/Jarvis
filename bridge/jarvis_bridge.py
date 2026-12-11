#!/usr/bin/env python3
"""
JARVIS Offline USB-Serial to WebSocket Bridge
Architecture: ESP32-S3 -> USB Serial (115200 baud NDJSON) -> Python Bridge -> Local WebSocket (ws://localhost:8765)
No Wi-Fi or cloud APIs required.
"""

import argparse
import asyncio
import json
import sys
from typing import Set

try:
    import serial  # type: ignore
    import serial.tools.list_ports  # type: ignore
    import websockets  # type: ignore
except ImportError:
    print("Missing dependencies. Install with: pip install pyserial websockets", file=sys.stderr)
    sys.exit(1)

CONNECTED_CLIENTS: Set = set()


async def broadcast(message: str) -> None:
    if not CONNECTED_CLIENTS:
        return
    dead = set()
    for ws in list(CONNECTED_CLIENTS):
        try:
            await ws.send(message)
        except Exception:
            dead.add(ws)
    CONNECTED_CLIENTS.difference_update(dead)


async def serial_reader_loop(ser: serial.Serial) -> None:
    loop = asyncio.get_running_loop()
    while True:
        try:
            raw_line = await loop.run_in_executor(None, ser.readline)
            if not raw_line:
                await asyncio.sleep(0.01)
                continue
            text = raw_line.decode("utf-8", errors="ignore").strip()
            if not text.startswith("{"):
                continue
            # Validate JSON before forwarding
            parsed = json.loads(text)
            await broadcast(json.dumps(parsed))
        except json.JSONDecodeError:
            continue
        except Exception as exc:
            err_packet = json.dumps({"type": "error", "message": f"Serial read error: {exc}"})
            await broadcast(err_packet)
            await asyncio.sleep(1.0)


async def ws_handler(websocket, ser: serial.Serial) -> None:
    CONNECTED_CLIENTS.add(websocket)
    print(f"[JARVIS Bridge] Dashboard client connected ({len(CONNECTED_CLIENTS)} active)")
    try:
        async for msg in websocket:
            try:
                cmd = json.loads(msg)
                if cmd.get("type") == "command":
                    line = json.dumps(cmd) + "\n"
                    ser.write(line.encode("utf-8"))
                    ser.flush()
            except Exception as exc:
                await websocket.send(json.dumps({"type": "error", "message": str(exc)}))
    finally:
        CONNECTED_CLIENTS.discard(websocket)
        print(f"[JARVIS Bridge] Dashboard client disconnected ({len(CONNECTED_CLIENTS)} active)")


async def main() -> None:
    parser = argparse.ArgumentParser(description="JARVIS ESP32-S3 USB Serial <-> WebSocket Bridge")
    parser.add_argument("--port", required=True, help="Serial port (e.g., COM5 or /dev/ttyACM0)")
    parser.add_argument("--baud", type=int, default=115200, help="Baud rate (default: 115200)")
    parser.add_argument("--ws-host", default="127.0.0.1", help="WebSocket bind host")
    parser.add_argument("--ws-port", type=int, default=8765, help="WebSocket port")
    args = parser.parse_args()

    print(f"[JARVIS Bridge] Opening serial {args.port} @ {args.baud} baud...")
    ser = serial.Serial(args.port, args.baud, timeout=0.1)

    server = await websockets.serve(lambda ws: ws_handler(ws, ser), args.ws_host, args.ws_port)
    print(f"[JARVIS Bridge] WebSocket listening on ws://{args.ws_host}:{args.ws_port}")

    try:
        await serial_reader_loop(ser)
    finally:
        server.close()
        await server.wait_closed()
        ser.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[JARVIS Bridge] Stopped.")
