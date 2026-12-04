# Privacy policy

Hue MD collects no personal data. It has no telemetry, no analytics and no accounts. It sends no data to anyone.

This policy applies to every part of Hue MD: the `hue-md` npm package and command, the editor plugins (VS Code, Obsidian, Joplin, Notepad++, Neovim, Emacs), the browser extension and userscript for GitHub, the GitHub Action, the Claude plugins and the website.

## What each part does with your data

- **The command line tool and the libraries** read the files you give them and write output where you tell them. All work happens on your computer. They make no network calls.
- **The editor plugins** render the document that is open in your editor. All work happens in the editor. They make no network calls and store no data.
- **The browser extension and the userscript** run only on pages of github.com. They change how Hue MD text looks on the page. They read nothing else, store nothing and send nothing. The extension asks for no permissions beyond showing on github.com.
- **The GitHub Action** runs in your own repository's workflow. It reads and writes files in that repository only.
- **The Claude plugins** (Hue MD and Hue MD Writer) give Claude instructions for writing Hue MD. Hue MD Writer contains only text. When Claude checks a file, it can run the `hue-md` command with `npx`, which downloads the package from npm. The full Claude Code plugin adds a preview pane that renders on your computer. Neither plugin sends your files anywhere. What you share with Claude is covered by Anthropic's own terms and privacy policy, not by this one.
- **The website** (spingras.github.io/hue-md) renders the playground in your browser. It sets no cookies and has no analytics. It keeps only your light or dark theme choice, in your browser's local storage.

## Services that Hue MD uses

Other services deliver Hue MD to you. Each one has its own privacy policy:

- GitHub hosts the code, the releases and the website (GitHub Pages).
- npm delivers the `hue-md` and `joplin-plugin-hue-md` packages.
- The VS Code Marketplace, Open VSX, the Obsidian and Joplin plugin directories and Anthropic's Claude plugin directory list the plugins.

## Contact

For a question about privacy, open an issue at https://github.com/spingras/hue-md/issues.

## Changes

A change to this policy is made in this file. Its history is in git.

Last change: 4 December 2026.
