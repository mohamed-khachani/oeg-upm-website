#!/usr/bin/env python3
"""Supervise the website and dashboard together, cleaning up their process groups."""

import argparse
import os
import signal
import socket
import subprocess
import time
from pathlib import Path
from environment import PORTAL, ROOT, initialize_database, prepare_environment


def signal_group(process, number):
    """Signal a child session, falling back to individual members on restricted hosts."""
    try:
        os.killpg(process.pid, number)
    except ProcessLookupError:
        return
    except PermissionError:
        # Some macOS sandbox profiles reject group signals but allow child PID signals.
        members = subprocess.check_output(["ps", "-axo", "pid=,pgid="], text=True)
        for row in members.splitlines():
            pid, group = map(int, row.split())
            if group == process.pid:
                try:
                    os.kill(pid, number)
                except ProcessLookupError:
                    pass


def stop_processes(processes):
    """Stop complete child groups, including Node watchers and Django's reloader."""
    for process in processes:
        signal_group(process, signal.SIGTERM)
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline and any(p.poll() is None for p in processes):
        time.sleep(0.1)
    for process in processes:
        signal_group(process, signal.SIGKILL)
        process.wait()


def main():
    """Supervise independent React/Django and Astro projects, with a safe live dev mirror."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["start", "dev"])
    args = parser.parse_args()
    python = prepare_environment()
    if args.mode == "start" and (
        not (ROOT / "dist/index.html").is_file()
        or not (PORTAL / "dist/.vite/manifest.json").is_file()
    ):
        subprocess.run([str(ROOT / "run.sh"), "build"], cwd=ROOT, check=True)
    initialize_database(python)
    site_port = int(os.environ.get("OEG_WEB_PORT", "4321"))
    admin_port = int(os.environ.get("OEG_ADMIN_PORT", "8001"))
    react_port = int(os.environ.get("OEG_REACT_PORT", "5173"))
    ports = [site_port, admin_port] + ([react_port] if args.mode == "dev" else [])
    if len(set(ports)) != len(ports) or any(not 0 < port < 65536 for port in ports):
        raise SystemExit("Configura puertos diferentes entre 1 y 65535.")
    for port in ports:
        with socket.socket() as check:
            check.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                check.bind(("127.0.0.1", port))
            except OSError as error:
                raise SystemExit(f"El puerto {port} ya está ocupado.") from error
    environment = os.environ.copy()
    commands = []
    if args.mode == "dev":
        environment.update(
            OEG_ADMIN_DEBUG="1",
            OEG_LOCAL_PREVIEW="1",
            OEG_LOCAL_PREVIEW_URL=f"http://127.0.0.1:{site_port}",
            OEG_FRONTEND_DEV_URL=f"http://127.0.0.1:{react_port}/studio",
            OEG_REACT_PORT=str(react_port),
        )
        subprocess.run(
            [python, PORTAL / "manage.py", "live_site", "--once"],
            cwd=ROOT,
            env=environment,
            check=True,
        )
        state = Path(os.environ.get("OEG_ADMIN_STATE", PORTAL / ".data")).resolve()
        live = state / "live/site"
        commands = [
            ([str(python), str(PORTAL / "manage.py"), "live_site"], ROOT),
            (["npm", "run", "dev", "--", "--port", str(react_port)], PORTAL),
            (
                [
                    "node",
                    str(live / "node_modules/astro/bin/astro.mjs"),
                    "dev",
                    "--host",
                    "127.0.0.1",
                    "--ignore-lock",
                    "--port",
                    str(site_port),
                ],
                live,
            ),
            (
                [
                    str(python),
                    str(PORTAL / "manage.py"),
                    "runserver",
                    f"127.0.0.1:{admin_port}",
                ],
                ROOT,
            ),
        ]
    else:
        environment["OEG_LOCAL_PREVIEW"] = "0"
        environment.pop("OEG_FRONTEND_DEV_URL", None)
        commands = [
            (
                [
                    "npm",
                    "run",
                    "preview",
                    "--",
                    "--ignore-lock",
                    "--port",
                    str(site_port),
                ],
                ROOT,
            ),
            (
                [
                    str(python),
                    str(PORTAL / "manage.py"),
                    "serve_admin",
                    "--port",
                    str(admin_port),
                ],
                ROOT,
            ),
        ]
    processes = []
    stopping = None

    def request_stop(number, frame):
        """Ask the supervisor to stop all owned process groups without leaving watchers."""
        nonlocal stopping
        stopping = number

    previous = {
        sig: signal.signal(sig, request_stop) for sig in (signal.SIGINT, signal.SIGTERM)
    }
    print(
        f"Web OEG: http://127.0.0.1:{site_port}\nPortal React: http://127.0.0.1:{admin_port}\nCtrl+C detiene ambos proyectos.",
        flush=True,
    )
    try:
        for command, cwd in commands:
            processes.append(
                subprocess.Popen(
                    command, cwd=cwd, env=environment, start_new_session=True
                )
            )
        while not stopping:
            for process in processes:
                code = process.poll()
                if code is not None:
                    print(
                        f"Un servicio terminó (código {code}); cerrando el resto.",
                        flush=True,
                    )
                    return code or 1
            time.sleep(0.2)
        return 128 + stopping
    finally:
        stop_processes(processes)
        for sig, handler in previous.items():
            signal.signal(sig, handler)


if __name__ == "__main__":
    raise SystemExit(main())
