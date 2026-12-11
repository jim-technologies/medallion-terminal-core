"""Exercise browser-phase with stdin on a real controlling terminal."""

import errno
import os
import pty
import select
import shutil
import signal
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic

launcher = Path(sys.argv[1] if len(sys.argv) > 1 else "scripts/browser-phase").resolve()


def check(mode, scratch_parent, cancel=False):
    env = {**os.environ, "MEDALLION_TEST_BROWSER_NETNS": mode, "TMPDIR": scratch_parent}
    pid, terminal = pty.fork()
    if pid == 0:
        try:
            previous = os.tcgetpgrp(0)
            command = 'echo READY; IFS= read -r line; printf "READ <%s>\\n" "$line"'
            with subprocess.Popen([launcher, "sh", "-ec", command], env=env) as phase:
                print(f"LAUNCHER {phase.pid}", flush=True)
                status = phase.wait()
            print(
                f"STATUS {status}, RESTORED {os.tcgetpgrp(0) == previous}", flush=True
            )
        finally:
            os._exit(0)

    output = bytearray()
    child = None
    deadline = monotonic() + 8
    try:
        while monotonic() < deadline:
            if not select.select([terminal], [], [], max(0, deadline - monotonic()))[0]:
                break
            try:
                data = os.read(terminal, 4096)
            except OSError as error:
                if error.errno == errno.EIO:  # The last slave descriptor closed.
                    break
                raise
            output.extend(data)
            if child is None and b"READY\r\n" in output and b"LAUNCHER " in output:
                child = int(output.split(b"LAUNCHER ", 1)[1].splitlines()[0])
                if cancel:
                    try:
                        os.kill(child, signal.SIGTERM)
                    except ProcessLookupError:
                        pass  # The recorded exit status will show the early exit.
                else:
                    os.write(terminal, b"interactive input\n")
    finally:
        # Closing the PTY also hangs up any group that still has the terminal.
        os.close(terminal)
        os.waitpid(pid, 0)

    actual = output.decode()
    expected_network = (
        "host network (forced off)" if mode == "off" else "loopback namespace"
    )
    assert expected_network in actual, actual
    assert f"STATUS {143 if cancel else 0}, RESTORED True" in actual, actual
    if not cancel:
        assert "READ <interactive input>" in actual, actual
    assert not list(Path(scratch_parent).glob("browser-media.*")), actual
    print(
        f"PASS {mode} terminal {'restoration after launcher TERM' if cancel else 'input and restoration'}",
        flush=True,
    )


with TemporaryDirectory(prefix="browser-phase-tty.") as fixture:
    modes = ["off"]
    if (
        shutil.which("unshare")
        and shutil.which("ip")
        and subprocess.run(
            ["unshare", "-rn", "--", "ip", "link", "set", "lo", "up"],
            capture_output=True,
            check=False,
        ).returncode
        == 0
    ):
        modes.append("auto")
    else:
        print("SKIP loopback terminal cases (namespace unavailable)")
    failures = 0
    for mode in modes:
        for cancel in (False, True):
            try:
                check(mode, fixture, cancel)
            except AssertionError as error:
                print(
                    f"FAIL {mode} terminal {'TERM' if cancel else 'input'}\n{error}",
                    file=sys.stderr,
                )
                failures += 1
    sys.exit(bool(failures))
