#target "InDesign"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"
#include "MT-FormulaLabel-UI.jsxinc"
#include "MT-FormulaLabel-Settings.jsxinc"
#include "MT-FormulaLabel-FileDigest.jsxinc"
#include "MT-FormulaLabel-Source.jsxinc"
#include "MT-FormulaLabel-Run.jsxinc"

MTFormulaLabelRun(false, new File($.fileName));
