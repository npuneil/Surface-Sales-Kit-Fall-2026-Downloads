"""Use installed Edge. --live loads the real model and runs every sample offline in the loaded tab."""
import argparse
import contextlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import tempfile
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


@contextlib.contextmanager
def local_site(port):
    root = Path(__file__).resolve().parents[1] / "docs"
    with ThreadingHTTPServer(("127.0.0.1", port), partial(QuietHandler, directory=root)) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--profile", type=Path, help="Dedicated test profile; never use a personal browser profile.")
    parser.add_argument("--url", help="Test the published site instead of a local HTTP server.")
    parser.add_argument("--port", type=int, default=0, help="Use a stable origin to reuse a dedicated test profile's model cache.")
    args = parser.parse_args()
    with contextlib.ExitStack() as stack:
        url = args.url or stack.enter_context(local_site(args.port))
        api = stack.enter_context(sync_playwright())
        profile = args.profile or stack.enter_context(tempfile.TemporaryDirectory())
        browser = api.chromium.launch_persistent_context(str(profile), channel="msedge", headless=True)
        stack.callback(browser.close)
        page = browser.new_page()
        remote = []
        page.on("request", lambda r: remote.append(urlsplit(r.url).hostname) if urlsplit(r.url).netloc != urlsplit(url).netloc else None)
        page.add_init_script("Object.defineProperty(navigator,'gpu',{value:undefined})")
        page.goto(url)
        page.wait_for_selector("#start:enabled")
        assert page.locator("#scenario option").count() == 9
        page.select_option("#scenario", "legal")
        assert "9.3" in page.input_value("#input")
        page.fill("#input", "Edited fictional notes.")
        page.click("#sample")
        assert "9.3" in page.input_value("#input")
        assert not remote, "The page contacted another origin before download consent."
        page.click("#start")
        page.wait_for_selector('#status[data-error="true"]')
        assert "WebGPU" in page.inner_text("#status")
        assert page.is_disabled("#run") and not remote
        print("PASS: scenarios, restore sample, no downloads before consent, unsupported GPU is not READY.", flush=True)
        page.close()
        if not args.live:
            return
        page = browser.new_page()
        page.on("pageerror", lambda e: print("Page error:", str(e).split("?")[0][:220], flush=True))
        page.on("requestfailed", lambda r: print("Failed request:", r.method, urlsplit(r.url).hostname,
                                                Path(urlsplit(r.url).path).name[:70], r.failure, flush=True))
        page.goto(url)
        for attempt in range(2):
            page.click("#start")
            page.wait_for_function("""() => !document.querySelector('#run').disabled ||
                document.querySelector('#status').dataset.error === 'true'""", timeout=900_000)
            if page.is_enabled("#run") or "retry the download" not in page.inner_text("#status") or attempt:
                break
            print("Retrying an interrupted download through the page.", flush=True)
        assert page.is_enabled("#run"), page.inner_text("#status")
        print(page.inner_text("#status"), flush=True)
        browser.set_offline(True)
        results = []
        ids = page.locator("#scenario option").evaluate_all("options => options.map(o=>o.value)")
        for scenario in ids:
            page.select_option("#scenario", scenario)
            for attempt in range(2):
                page.click("#run")
                page.wait_for_function("""() => !document.querySelector('#run').disabled ||
                    (!document.querySelector('#start').disabled && document.querySelector('#status').dataset.error === 'true')""",
                    timeout=300_000)
                state = page.inner_text("#run-status")
                if page.is_disabled("#run") and not attempt:
                    print(f"{scenario}: Edge released the model; using the visible recovery button offline.", flush=True)
                    page.click("#start")
                    page.wait_for_function("""() => !document.querySelector('#run').disabled ||
                        document.querySelector('#status').dataset.error === 'true'""", timeout=180_000)
                    assert page.is_enabled("#run"), page.inner_text("#status")
                    continue
                if state.startswith("Draft complete") or not state.startswith("Review needed"):
                    break
            metrics = page.inner_text("#metrics")
            print(f"{scenario}: {state} {metrics}", flush=True)
            if not state.startswith("Draft complete"):
                print("Fictional sample draft:", ascii(page.inner_text("#output")[:1400]), flush=True)
            results.append(state.startswith("Draft complete") and "WebGPU" in metrics and bool(page.inner_text("#output")))
        assert all(results), f"Only {sum(results)}/{len(results)} offline GPU samples passed."


if __name__ == "__main__":
    main()
