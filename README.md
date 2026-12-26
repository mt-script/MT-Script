# MT-Script — MathType equations in Adobe InDesign

[English](README.md) · [Русский](README.ru.md)

**Package version: 1.0.0.4** · Windows · Adobe InDesign + desktop MathType

MT-Script brings equation placement, editing and batch processing into the InDesign workflow. It is designed for scientific books, journals, textbooks and other publications containing MathType equations.

**[Download the complete Windows package](https://mtscript.ru/mtscript/download/en)** · **[User guide](docs/guide.en.md)** · **[License and activation](https://mtscript.ru/mtscript/buy/en)**

## What you can do

- Place equations from tagged text and extract linked equation files from imported Word documents.
- Create and edit equations in MathType from the InDesign document.
- Align equations with text, remove equation text wrap and apply consistent formatting in a batch.
- Find and replace inside equations and separate duplicate links before independent editing.
- Convert between MathType and LaTeX or MathML; store equation code in frame labels and update equations from edited labels.
- Convert suitable simple equations to editable InDesign text, with character formatting or paired formatting tags.
- Export an article or selected text to Word and launch MathTypeFontManager from the MT-Script menu.

<img src="docs/images/main-menu-en.png" width="360" alt="MT-Script menu in Adobe InDesign">

## Start here

1. Install a supported Windows version of Adobe InDesign and desktop MathType.
2. Get the **complete installer or distribution archive** from the [download page](https://mtscript.ru/mtscript/download/en).
3. Start installation from the InDesign version you intend to use. Follow the [installation guide](https://mtscript.ru/documents/item/en/installation-of-mt-script-for-indesign).
4. Open a saved publication, configure **MT-Script → Preferences**, start the MTFileTools helper and activate your license.
5. Test one equation in a copy of your publication before processing an entire article.

The [local guide](docs/guide.en.md) covers setup, all 24 menu commands, common workflows, MathType → Text, updates and troubleshooting. The [full online manual](https://mtscript.ru/documents/item/en/what-is-mt-script) contains the individual command chapters.

## What this repository contains

| Location | Contents |
|---|---|
| [`scripts/MT-Script/`](scripts/MT-Script/) | 32 `.jsx` scripts and 18 `.jsxinc` modules from package 1.0.0.4, with their original bytes and filenames |
| [`scripts/MT-Script/Picts/`](scripts/MT-Script/Picts/) | Images used by the Find/Change interface |
| [`scripts/MT-Script/mt-script.version`](scripts/MT-Script/mt-script.version) | Package version marker |
| [`docs/`](docs/) | English and Russian guides and screenshots |

This is a public documentation and script-source repository. **GitHub's “Download ZIP” downloads these repository files, not the complete working distribution.** The helper applications (`MTFileTools.exe`, `MTGateCC.exe`, `MTUpdater.exe`, `MTCleaner.exe`, `MTHealth.exe`), their implementation source, encoding tables and runtime configuration are not included. Use the full package from the website for installation. Some scripts need the helper programs and supporting data from that package.

## Licensing

MT-Script is a licensed product. The published purchase terms describe an annual license for one computer, starting with successful activation. A valid MT-Script license also enables licensed font generation in MathTypeFontManager. Current terms and ordering information are on the [official website](https://mtscript.ru/mtscript/buy/en).

Publishing the scripts here does not assign an open-source license to this repository or to the closed applications. See [NOTICE.md](NOTICE.md).

## Related tools

| Tool | Purpose |
|---|---|
| [DocxMathType](https://mtscript.ru/documents/item/en/docxmathtype) | Convert Word OMML equations to MathType objects |
| [IDMLBridge](https://mtscript.ru/documents/item/en/idmlbridge) | Convert between LaTeX projects and InDesign IDML |
| [MathTypeFontManager](https://mtscript.ru/documents/item/en/mathtypefontmanager) | Configure MathType font encodings and prepare compatible font copies |
| [MTDocxRecovery](https://mtscript.ru/documents/item/en/mtdocxrecovery) | Restore editable MathType objects from retained equation data in DOCX |

## Help and project links

[Website](https://mtscript.ru) · [GitHub organization](https://github.com/mt-script) · [YouTube](https://www.youtube.com/@mt-script) · [Email support](mailto:mvlad48@gmail.com)

For a problem report, include the package version, InDesign and MathType versions, the command used, the exact message and a small reproducible example. Send license or activation questions directly to the developer.

MT-Script is independently developed and complements MathType and Adobe InDesign. It does not replace either application. Third-party names and trademarks belong to their owners; see [NOTICE.md](NOTICE.md).
