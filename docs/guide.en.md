# MT-Script 1.0.0.4 — user guide

[Repository home](../README.md) · [Русское руководство](guide.ru.md) · [Full online manual](https://mtscript.ru/documents/item/en/what-is-mt-script)

## 1. Purpose and requirements

MT-Script connects Adobe InDesign layout work with the desktop MathType editor. Equations appear in the publication while their files are kept in the project folder. You can edit expressions, apply consistent settings, exchange LaTeX/MathML and prepare material for Word.

You need Windows, an installed version of InDesign and desktop MathType. Check supported InDesign releases and current licensing terms on the [website](https://mtscript.ru/mtscript/buy/en). An MT-Script license does not include InDesign or MathType licenses. The commands also need the helper applications in the complete distribution.

This repository contains script sources, not a complete installer. For your first installation, use the [official download page](https://mtscript.ru/mtscript/download/en).

## 2. Installation and first launch

### Using the installer

1. Open the InDesign version you intend to use. Each version has its own scripts folder.
2. Choose **Window → Utilities → Scripts**. Right-click **User** in the Scripts panel and open its folder in File Explorer.
3. Create an `MT-Install` folder. Keep `MT-Install.jsx`, `MTInstaller.exe` and `MT-Install.ini` from the installer package together in that folder.
4. Double-click `MT-Install.jsx` in the Scripts panel, check the destination and select **Install**. Restart InDesign after installation finishes.
5. Open a saved publication and choose **MT-Script → Preferences**.

### Installing the complete archive manually

Extract the **complete archive from the website**, preserving all subfolders. Open the user `Scripts Panel` folder through InDesign and place the entire `MT-Script` folder there. Run `MT-Dialog.jsx`, choose the language and InDesign version, and save the preferences. Then run `MT-Start.jsx`. To create the menu at every launch, copy `MT-Start.jsx` into `Startup Scripts`, next to `Scripts Panel` within the `Scripts` directory. Create `Startup Scripts` if it does not exist.

### MTFileTools and registration

Run `MT-Script/MTGateCC/MTFileTools.exe` from the full package manually once. Open its window through the tray icon. For a single-computer installation, the suggested address and port are normally sufficient. If the server is stopped, select **Start** and wait until it is running, then hide the window to the tray.

To start the helper with InDesign, copy `MT-FileTools-Startup.jsx` into `Startup Scripts`. In a normal local installation, the first command needing the helper also attempts to start it after the initial manual launch has been completed. Closing the window hides MTFileTools; use **Exit** in its tray menu to stop it.

For activation, select **MT-Script → Register MT-Script** and enter your serial number and the email address associated with the license. See the [registration instructions](https://mtscript.ru/documents/item/en/mt-script-registration).

## 3. Prepare your publication

Keep the InDesign document and equation folder together in a separate working project. Save the publication before configuring MT-Script for it. Keep working documents outside the installed program directory.

In **Preferences**, choose the equation format, InDesign version, MathType `.eqp` preferences file and scaling. Normally, keep equation scaling at **100%** and set symbol sizes in MathType. For automatic alignment, with the publication active, press **Ctrl+K → Composition** and clear **Skip by Leading**. If you have set leading manually in InDesign and need to retain it, disable the option that sets equation leading in MT-Script preferences.

Start with one equation in a copy of the document. Check the baseline, spacing, line breaks and overset text. Commands interpret an empty selection differently: some LaTeX/MathML operations can process the entire document when nothing is selected. Select the intended text or object explicitly when limiting an operation.

## 4. Main menu

<img src="images/main-menu-en.png" width="360" alt="MT-Script main menu in English">

| Command | Script | Purpose |
|---|---|---|
| Place equations at &lt;&lt; &gt;&gt; tags | [`MT-PasteEq.jsx`](../scripts/MT-Script/MT-PasteEq.jsx) | Replace tags with equation files from a folder you choose. |
| Unembed equations | [`MT-UnembedEq.jsx`](../scripts/MT-Script/MT-UnembedEq.jsx) | After placing a Word document with Ctrl+D, extract its embedded equations to a folder and link the images in the text to those files. |
| Insert a new equation | [`MT-NewEq.jsx`](../scripts/MT-Script/MT-NewEq.jsx) | Create an equation in MathType at the current insertion point. |
| Edit equation | [`MT-EditEq.jsx`](../scripts/MT-Script/MT-EditEq.jsx) | Open a placed equation in MathType for editing. |
| Check for duplicate equations | [`MT-ClearDoubleLinks.jsx`](../scripts/MT-Script/MT-ClearDoubleLinks.jsx) | Give copies of an equation their own linked files so you can edit each one independently. |
| Process text containing equations | [`MT-TreatEq.jsx`](../scripts/MT-Script/MT-TreatEq.jsx) | Align equations with the surrounding text. In InDesign, press Ctrl+K, select Composition, and clear “Skip by Leading.” |
| Remove Equation Text Wrap | [`MT-RemoveWrapping.jsx`](../scripts/MT-Script/MT-RemoveWrapping.jsx) | Remove text wrap from equations so the surrounding text is no longer displaced by their wrap settings. |
| Batch-convert equations | [`MT-Convert.jsx`](../scripts/MT-Script/MT-Convert.jsx) | Apply fonts and sizes from an .eqp file or save equations in a different format. |
| Find/Change in equations | [`MT-FindChange.jsx`](../scripts/MT-Script/MT-FindChange.jsx) | Find and replace symbols or formatting. Open “Advanced tools...” to target a particular part of an equation. |
| Export to Word | [`MT-InDesign2Word.jsx`](../scripts/MT-Script/MT-InDesign2Word.jsx) | Export the text and equations to an RTF file, then restore editable MathType objects in Word. |
| Apply MT-Script naming conventions | [`MT-RenameEqn.jsx`](../scripts/MT-Script/MT-RenameEqn.jsx) | Collect equation files from different documents in the new project’s folder, assign standard names, and update the links. |
| LaTeX → MathType | [`MT-Latex2MathType.jsx`](../scripts/MT-Script/MT-Latex2MathType.jsx) | Turn LaTeX expressions from a Word document or other text into editable equations in the layout. |
| MathType → LaTeX | [`MT-MathType2Latex.jsx`](../scripts/MT-Script/MT-MathType2Latex.jsx) | Replace equations with LaTeX text using the delimiters and character style you choose. |
| Write LaTeX to Labels | [`MT-Mathtype2LatexLable.jsx`](../scripts/MT-Script/MT-Mathtype2LatexLable.jsx) | Store LaTeX in frame labels before sending an IDML file for correction. The equation graphics stay in place. |
| Update MathType Equations from Labels (LaTex) | [`MT-LatexLabel2Mathtype.jsx`](../scripts/MT-Script/MT-LatexLabel2Mathtype.jsx) | Compare the corrected LaTeX labels with the current equations and update the ones that differ. |
| MathML → MathType | [`MT-MathML2Mathtype.jsx`](../scripts/MT-Script/MT-MathML2Mathtype.jsx) | Convert complete MathML blocks in the text into linked equation graphics. |
| MathType → MathML | [`MT-Mathtype2MathML.jsx`](../scripts/MT-Script/MT-Mathtype2MathML.jsx) | Replace each equation with a single line of MathML extracted from its file. |
| Write MathML to Labels | [`MT-Mathtype2MathMLLable.jsx`](../scripts/MT-Script/MT-Mathtype2MathMLLable.jsx) | Copy MathML to frame labels for editing in IDML while keeping the equations on the page. |
| Update MathType Equations from Labels (MathML) | [`MT-MathMLLabel2Mathtype.jsx`](../scripts/MT-Script/MT-MathMLLabel2Mathtype.jsx) | Compare the MathML in each label with the current equation data and apply valid changes. |
| MathType → Text | [`MT-Replacer.jsx`](../scripts/MT-Script/MT-Replacer.jsx) | Check whether an equation can be written as ordinary text. Replace suitable expressions with text, or keep the equations and add text beside them for review. Choose italic, bold, superscript and subscript formatting, or literal &lt;i&gt;, &lt;b&gt;, &lt;up&gt;, &lt;down&gt; tags for later processing. |
| Stop and Reset MTGateCC | [`MT-Cleaner.jsx`](../scripts/MT-Script/MT-Cleaner.jsx) | Release the helper after a job fails to finish. |
| MathTypeFontManager | `MathTypeFontManager.exe` | Open the application for managing MathType fonts and encodings. Download it, extract it to a folder of your choice and run it at least once. It can then be launched from the MT-Script menu. If the application is not found, an instruction dialog provides the developer’s website address. |
| Register MT-Script | — | Open the Registration tab in MTFileTools. The menu command becomes available when MT-Start can reach the helper. You can also open MTFileTools directly. |
| Preferences | [`MT-Dialog.jsx`](../scripts/MT-Script/MT-Dialog.jsx) | Choose placement settings, a MathType preferences file, LaTeX delimiters, and a character style for LaTeX text. |

The table lists user-facing commands. The `*Process.jsx` files and `.jsxinc` modules are implementation components used by the main scripts; start with the menu or the corresponding main script.

## 5. Common workflows

### A Word manuscript with MathType equations

Place the document in InDesign using **Ctrl+D**, select the relevant material and choose **Unembed equations**. Choose a folder next to the publication. The equations remain in the text and become linked to separate files. Check links and equation positioning, then use **Process text containing equations** for alignment.

For native Word OMML equations, first convert a copy of the DOCX with [DocxMathType](https://mtscript.ru/documents/item/en/docxmathtype) and inspect the result in Word. If equations have become ordinary pictures and no longer open for editing, consider [MTDocxRecovery](https://mtscript.ru/documents/item/en/mtdocxrecovery); recovery depends on retained equation data.

### Tagged text and an equation folder

A manuscript may contain `<<Eqn0001.eps>>` in place of an equation. Place the text, select the relevant passage including complete tags and choose **Place equations at << >> tags**. Select the folder holding the corresponding files. Check that filenames match and the links are available.

### Editing and consistent formatting

For a new equation, place the text cursor and choose **Insert a new equation**. Enter the expression in MathType, save it and close the equation window. To modify an existing one, select the placed equation and choose **Edit equation**.

If several instances share one file and must be edited independently, first use **Check for duplicate equations**. To change the fonts and sizes of a group, save MathType preferences as `.eqp` and apply them through **Batch-convert equations**, checking the selected processing scope.

### LaTeX, MathML and frame labels

Conversion commands put equation code into the text or create equations from textual code. **Write to Labels** commands keep the equation on the page while recording its code in the frame label. This is useful when exchanging an IDML file for editing. After changes to labels, use the matching update command, for LaTeX or MathML. Test a single selected equation first.

### Returning material to Word

**Export to Word** transfers material through RTF, followed by restoration of editable MathType objects in Word. A text cursor selects the complete story, including linked frames; select a continuous text range to export only part of it. Check equations and formatting in Word. The [online manual](https://mtscript.ru/documents/item/en/what-is-mt-script) provides the complete workflow.

## 6. MathType → Text: simple equations as editable text

The command checks each entire equation. Suitable expressions become editable InDesign letters, numbers, symbols and indices; unsupported two-dimensional structures remain MathType objects.

Select a continuous text range containing the equation anchor characters. A blinking insertion point is not a processing range; when multiple objects are selected, the first one is used. Equations must have accessible external EPS, WMF or GIF files named like `Eqn0042.wmf`, with readable MathML data. Unembed embedded equations first. An ordinary picture without MathML is insufficient.

![MathType to Text dialog](images/mathtype-to-text-dialog-en.webp)

| Dialog option | Effect |
|---|---|
| **Replace formulas with text** | Replaces suitable equations with their text representation. |
| **Insert text after the formula, separated by a space** | Keeps each equation and adds text next to it for comparison. |
| **Use the `<b>`, `<i>`, `<up>`, `<down>` tags** | Produces literal paired tags for later formatting. |
| **Apply bold, italic, superscript and subscript** | Applies the formatting immediately using InDesign text formatting. |
| **Text color on error (CMYK, %)** | Sets the error-marking color: each channel is 0–100, with up to two decimal places. Default red is 0, 100, 100, 0. |
| **Start / Cancel** | Processes the selected range / closes the dialog. |

For example, an italic `x` with subscript `1` may become `<i>x</i><down>1</down>` in tag mode. Direct-formatting mode produces italic text with a real subscript. When processing tags later, apply formatting to their contents and remove the tags themselves.

For an initial test, insert text next to equations. Inspect it, then return to the saved copy without those test insertions before running replacement. Otherwise, repeated runs can leave unwanted comparison text.

A diagonal fraction can become `a/b`. Horizontal-bar fractions, roots, matrices, limits, some accents, nested indices and other unsupported structures are skipped. The final report separates successful operations, skips and errors. Open the indicated `MT-Replacer.log` for details and inspect marked locations before publishing.

Saved dialog preferences are stored in `MT-Replacer.ini` next to the script. See [MathType → Text](https://mtscript.ru/documents/item/en/mathtype-to-text) for detailed restrictions and examples.

## 7. Launching MathTypeFontManager

Download the separate program from the [MathTypeFontManager page](https://mtscript.ru/documents/item/en/mathtypefontmanager), extract its complete package into a convenient folder and run it manually at least once. After its location has been registered, the **MathTypeFontManager** command in the MT-Script menu can open it. If it cannot be found, the menu displays instructions.

MathTypeFontManager helps with FontInfo, encodings and compatible font copies. Creating a font with the wizard requires a valid MT-Script license. The menu entry itself does not install the program or activate its licensed features.

## 8. Updating

Finish current operations, save publications and open equations, and back up the working project together with its equation files. Save your own modified files from the program folder separately. Close MTFileTools through **Exit** in the tray menu. Run the installer from the intended InDesign version and update the complete package. For manual installation, use the full archive and retain its structure.

Restart InDesign, check **Preferences**, the selected InDesign version and publication settings. If `MT-FileTools-Startup.jsx` is used in `Startup Scripts`, update that copy too. Test one equation in a copy of a document. See the [installation and update guide](https://mtscript.ru/documents/item/en/installation-of-mt-script-for-indesign) for settings migration details.

The version `1.0.0.4` identifies the package. Individual scripts and helper executables can use their own version numbers. Publishing documentation on GitHub does not change application update endpoints.

## 9. Troubleshooting

| Symptom | What to check |
|---|---|
| MT-Script menu is missing | Run `MT-Dialog.jsx` and `MT-Start.jsx` from the installed full package; check the correct InDesign version's `Startup Scripts`. |
| Cannot connect to the helper | Open MTFileTools from the complete package, wait until its server is running and retry. |
| An equation will not open | Check desktop MathType, the equation file and its InDesign link. |
| Alignment is unexpected | Check publication preferences, scaling and InDesign's **Skip by Leading** setting. |
| MathType → Text skipped an equation | Check the selected range, link, filename, retained MathML and supported structure using the log. |
| MathTypeFontManager will not launch | Run it manually from its current folder at least once, then retry the menu command. |

For support, email [mvlad48@gmail.com](mailto:mvlad48@gmail.com) with the package version, InDesign/MathType versions, command, exact message and a small example. This guide is based on the documentation at [mtscript.ru](https://mtscript.ru); the individual online chapters remain the full reference.
