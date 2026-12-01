# Surface Hybrid Intelligence - Sales Kit Fall 2026 Downloads

**[Download the 24 GB Surface Laptop Ultra setup EXE with the CUDA compiler option](https://github.com/npuneil/Surface-Sales-Kit-Fall-2026-Downloads/releases/download/v3.0.0-ultra24-setup.2/SurfaceSalesKitFall2026-Ultra24-Toolkit-Setup.exe)** (about 122 MB; no GitHub sign-in needed).

Run on a **24 GB Surface Laptop Ultra with NVIDIA RTX Spark**, plugged in and online, with other AI apps closed. The unsigned installer includes the app and downloads missing Phi-4 mini models and NVIDIA runtime libraries. It creates desktop and Start shortcuts. Windows 11 and a working NVIDIA driver must already be present.

**If you want the CUDA compiler:**

1. Wait until the Sales Kit `.exe` has finished downloading, then double-click it. Leave its window open.
2. At **“get the compiler”**, type **Y** and press **Enter**. Setup downloads NVIDIA's original **CUDA Toolkit 13.5 for Windows 11 ARM64** (about 2.6 GB), checks it and opens NVIDIA's wizard. If the compiler already works, setup skips this download.
3. In NVIDIA's wizard, leave **CUDA compiler (`nvcc`)** selected and finish. If NVIDIA asks you to restart Windows, restart and open Sales Kit setup again. **COMPILER VERIFIED** means the installed ARM64 `nvcc --version` succeeded. **READY** is a separate check that the Sales Kit demos actually ran on the GPU.

Already have `cuda_13.5.0_windows_arm64.exe` from NVIDIA? Place it next to the Sales Kit setup; the same SHA-256 check applies and no second toolkit download is needed. The NVIDIA wizard may require administrator approval; compiling CUDA C++ projects also needs a supported host C++ toolchain.

The compiler and full toolkit are not embedded or mirrored here. NVIDIA delivers them under its [own license](https://docs.nvidia.com/cuda/eula/index.html#attachment-a), from its [official Windows ARM64 download](https://developer.nvidia.com/cuda-downloads?target_os=Windows&target_arch=arm64&target_version=11&target_type=exe_local). Press Enter to skip this optional step if you only need the inference demos. Installing `nvcc` does not install Foundry Local's CUDA execution provider or resolve an HTTP 403 for that separate download.

**If Windows blocks installers or the Foundry provider returns HTTP 403:** [open the browser edition in Microsoft Edge](https://npuneil.github.io/Surface-Sales-Kit-Fall-2026-Downloads/). Select **Start local AI**, wait for the roughly **2.2 GB** model download and writing check, then choose a demo and select **Run on this device**. This option needs hardware WebGPU, not administrator rights, CUDA or a GitHub account. It uses Phi-4 mini, or Phi-3.5 mini for smaller graphics buffer limits. Keep the loaded tab open to run the recap and industry workflows offline. It does not install the compiler or certify the native GPU setup. Use fictional notes and review drafts before sharing.

The recap and all eight browser workflows generated drafts with networking disabled in a loaded Edge tab on a Snapdragon Surface using Phi-3.5 mini. The sample checks look for expected headings and details, not factual accuracy.

The first run needs internet and several GB of download/storage capacity. Once setup reports READY, drafting and all eight industry workflows use the shared GPU model offline. Code generation and the NPU demo remain disabled on this 24 GB configuration. This is an online setup executable, not a preloaded offline model archive or a guarantee of zero telemetry attempts.

The installer and app are unsigned and may trigger SmartScreen. This build session did not hardware-validate the installer on a 24 GB Ultra; setup checks real GPU model placement and live workflows on the destination before reporting READY.

See the [release notes and SHA-256 checksum](https://github.com/npuneil/Surface-Sales-Kit-Fall-2026-Downloads/releases/tag/v3.0.0-ultra24-setup.2). On failure, review `%LOCALAPPDATA%\SurfaceSalesKitFall2026\setup` and rerun setup to reuse downloads. `compiler.json` and `live-test.json` report different checks.