#!/usr/bin/env python3
"""Supervise the website and dashboard together, cleaning up their process groups."""

import argparse
import os
import signal
import socket
import subprocess
import time
from environment import ROOT, initialize_database, prepare_environment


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
    """Run compiled services or all three development watchers until stopped."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["start", "dev"])
    args = parser.parse_args()
    python = prepare_environment()
    # Start builds only when an artifact is missing; explicit rebuilds use ./run.sh build.
    if args.mode == "start" and (
        not (ROOT / "dist/index.html").is_file()
        or not (ROOT / "admin_portal/static/editor.bundle.js").is_file()
    ):
        subprocess.run([str(ROOT / "run.sh"), "build"], cwd=ROOT, check=True)
    elif args.mode == "dev":
        subprocess.run(["npm", "run", "admin:assets"], cwd=ROOT, check=True)
    initialize_database(python)
    site_port = int(os.environ.get("OEG_WEB_PORT", "4321"))
    admin_port = int(os.environ.get("OEG_ADMIN_PORT", "8001"))
    if (
        not (0 < site_port < 65536 and 0 < admin_port < 65536)
        or site_port == admin_port
    ):
        raise SystemExit(
            "Usa puertos distintos entre 1 y 65535 para la web y el panel."
        )
    # Fail explicitly instead of letting Astro silently choose a different port.
    for port in (site_port, admin_port):
        with socket.socket() as check:
            check.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                check.bind(("127.0.0.1", port))
            except OSError as error:
                raise SystemExit(f"El puerto {port} ya está ocupado.") from error
    commands = []
    if args.mode == "dev":
        commands.append(["node", "scripts/admin/build_assets.mjs", "--watch"])
        commands.append(
            ["npm", "run", "dev", "--", "--ignore-lock", "--port", str(site_port)]
        )
        commands.append(
            [
                str(python),
                "admin_portal/manage.py",
                "runserver",
                f"127.0.0.1:{admin_port}",
            ]
        )
    else:
        commands.append(
            ["npm", "run", "preview", "--", "--ignore-lock", "--port", str(site_port)]
        )
        commands.append(
            [
                str(python),
                "admin_portal/manage.py",
                "serve_admin",
                "--port",
                str(admin_port),
            ]
        )
    environment = os.environ.copy()
    if args.mode == "dev":
        environment["OEG_ADMIN_DEBUG"] = "1"
    processes = []
    stopping = None

    def request_stop(number, frame):
        """Let the main loop clean up children on Ctrl+C or supervisor shutdown."""
        nonlocal stopping
        stopping = number

    previous = {
        sig: signal.signal(sig, request_stop) for sig in (signal.SIGINT, signal.SIGTERM)
    }
    print(
        f"Web OEG: http://127.0.0.1:{site_port}\nOEG Studio: http://127.0.0.1:{admin_port}\nCtrl+C detiene ambos servicios.",
        flush=True,
    )
    try:
        for command in commands:
            processes.append(
                subprocess.Popen(
                    command, cwd=ROOT, env=environment, start_new_session=True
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
