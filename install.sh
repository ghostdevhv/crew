#!/usr/bin/env bash
# crew installer: clone crew to ~/crew and start the guided setup.
set -euo pipefail
command -v git >/dev/null || { echo "Install Xcode command line tools first: xcode-select --install"; exit 1; }
if [ ! -d "$HOME/crew/.git" ]; then git clone https://github.com/ghostdevhv/crew "$HOME/crew"; else git -C "$HOME/crew" pull --ff-only; fi
mkdir -p "$HOME/.local/bin" && ln -sf "$HOME/crew/bin/crew" "$HOME/.local/bin/crew"
echo "Installed. 'crew' is in ~/.local/bin (add it to PATH if needed)."
if ! command -v claude >/dev/null; then echo "Installing Claude Code (the setup guide runs in it)"; curl -fsSL https://claude.ai/install.sh | bash; fi
echo "Starting the guided setup."
exec "$HOME/crew/bin/crew" setup
