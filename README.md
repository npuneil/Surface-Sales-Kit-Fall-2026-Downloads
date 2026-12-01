# Surface Hybrid Intelligence - Sales Kit Fall 2026 Downloads

**[Download the 24 GB Surface Laptop Ultra setup EXE](https://github.com/npuneil/Surface-Sales-Kit-Fall-2026-Downloads/releases/download/v3.0.0-ultra24-setup.1/SurfaceSalesKitFall2026-Ultra24-Setup.exe)** (122 MB; no GitHub sign-in needed).

Run on a **24 GB Surface Laptop Ultra with NVIDIA RTX Spark**, plugged in and online, with other AI apps closed. The unsigned installer includes the app and downloads the required Phi-4 mini model and NVIDIA runtime libraries. It creates desktop and Start shortcuts. No admin rights, Python, .NET SDK, or full CUDA developer toolkit install is needed. Windows 11 and a working NVIDIA driver must already be present.

The first run needs internet and several GB of download/storage capacity. Once setup reports READY, drafting and all eight industry workflows use the shared GPU model offline. Code generation and the NPU demo remain disabled on this 24 GB configuration. This is an online setup executable, not a preloaded offline model archive or a guarantee of zero telemetry attempts.

The installer and app are unsigned and may trigger SmartScreen. This build session did not hardware-validate the installer on a 24 GB Ultra; setup checks real GPU model placement and live workflows on the destination before reporting READY.

See the [release notes and SHA-256 checksum](https://github.com/npuneil/Surface-Sales-Kit-Fall-2026-Downloads/releases/tag/v3.0.0-ultra24-setup.1). On failure, review `%LOCALAPPDATA%\SurfaceSalesKitFall2026\setup` and rerun setup to reuse downloads.