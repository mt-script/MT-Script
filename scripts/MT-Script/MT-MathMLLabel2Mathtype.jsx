#target "InDesign"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"
#include "MT-FormulaLabel-UI.jsxinc"
#include "MT-FormulaLabel-Settings.jsxinc"
#include "MT-FormulaLabel-FileDigest.jsxinc"
#include "MT-FormulaLabel-MathMLCore.jsxinc"
#include "MT-FormulaLabel-MathMLCompare.jsxinc"
#include "MT-FormulaLabel-Source.jsxinc"
#include "MT-FormulaLabel-Placement.jsxinc"
#include "MT-FormulaLabel-Run.jsxinc"

MTFormulaLabelRun(true, new File($.fileName), 'mathml');
