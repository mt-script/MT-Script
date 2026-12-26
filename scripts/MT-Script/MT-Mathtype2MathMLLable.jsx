#target "InDesign"
/*
 * MT-Mathtype2MathMLLable.jsx
 * Версия 1.0.3, 10.12.2026. Самостоятельный ExtendScript ES3.
 *
 * Назначение: извлечь существующий MathML из EPS/WMF/GIF и записать
 * его в свойство label прямоугольного фрейма формулы.
 * Все необходимые функции находятся в этом файле.
 *
 * Область обработки:
 * - Есть выделение: выбранные фреймы либо rectangles выделенного текста/объекта.
 * - Ничего не выделено: вся активная публикация, включая истории и мастер-страницы.
 * - Одиночная текстовая каретка: пустая область, без перехода ко всей публикации.
 * - Прямое выделение EPS/WMF/Image: используется родительский фрейм.
 *
 * Чтение:
 * - EPS: комментарии MathType в PostScript, в том числе EPS с двоичным preview.
 *   С каждой строки снимается ровно один начальный %, затем байтовые части
 *   объединяются БЕЗ дополнительных пробелов и только после этого декодируются.
 *   Значащие пробелы, проценты, текст и значения атрибутов сохраняются.
 *   В уплотнённом XML MathType восстанавливаются однозначные разделители тегов
 *   и атрибутов. Текст, CDATA и значения атрибутов не переразмечаются.
 * - GIF: MathType003 Application Extension и комментарии формул MathType;
 *   байты длины подблоков не попадают в MathML.
 * - WMF: EscapeData комментариев MFCOMMENT; заголовки записей и выравнивание
 *   исключаются из извлекаемых данных.
 *
 * Сохраняется полный корневой элемент <math>...</math> (включая namespace).
 * Служебные комментарии MathType и внешняя XML-декларация не записываются.
 * Исходные переводы строк XML в WMF/GIF сохраняются внутри строкового label.
 * Если MathML отсутствует, MTEF не преобразуется: прежняя метка сохраняется.
 * Совпадающая метка не переписывается; другая заменяется после успешного чтения.
 * Потерянные и неактуальные внешние связи пропускаются.
 * Встроенная графика извлекается только из копии в скрытой временной публикации.
 *
 * Лимиты: исходный файл 64 МиБ, отдельный корень MathML — 8 388 608 единиц UTF-16.
 * Проверки не требуют установленного MathType, MTFileTools или MT-Script.
 *
 * Источники форматов:
 * https://www.w3.org/Graphics/GIF/spec-gif89a.txt
 * https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-wmf/a2f3ad96-e655-4f24-a371-d968aeb53852
 * https://community.adobe.com/questions-671/mathtype-equation-get-mathml-equations-from-mathtype-eps-835281
 */

(function () {
// BEGIN GENERATED MATHML VALIDATOR
/* Structural comparison of MathML labels. ExtendScript ES3.
 * XML reader and HTML/MathML entity table are reused from MT-Replacer 1.1.14.
 * The comparison never rewrites the label or uses a MathML-to-text conversion.
 * MathML layout indentation is ignored. Text in annotations and foreign
 * elements is preserved, including whitespace.
 */
function MTFormulaLabelMathMLCompare() {
    var MT_ENTITIES = {
        "$AElig": "\u00c6",
        "$AMP": "&",
        "$Aacute": "\u00c1",
        "$Abreve": "\u0102",
        "$Acirc": "\u00c2",
        "$Acy": "\u0410",
        "$Afr": "\ud835\udd04",
        "$Agrave": "\u00c0",
        "$Alpha": "\u0391",
        "$Amacr": "\u0100",
        "$And": "\u2a53",
        "$Aogon": "\u0104",
        "$Aopf": "\ud835\udd38",
        "$ApplyFunction": "\u2061",
        "$Aring": "\u00c5",
        "$Ascr": "\ud835\udc9c",
        "$Assign": "\u2254",
        "$Atilde": "\u00c3",
        "$Auml": "\u00c4",
        "$Backslash": "\u2216",
        "$Barv": "\u2ae7",
        "$Barwed": "\u2306",
        "$Bcy": "\u0411",
        "$Because": "\u2235",
        "$Bernoullis": "\u212c",
        "$Beta": "\u0392",
        "$Bfr": "\ud835\udd05",
        "$Bopf": "\ud835\udd39",
        "$Breve": "\u02d8",
        "$Bscr": "\u212c",
        "$Bumpeq": "\u224e",
        "$CHcy": "\u0427",
        "$COPY": "\u00a9",
        "$Cacute": "\u0106",
        "$Cap": "\u22d2",
        "$CapitalDifferentialD": "\u2145",
        "$Cayleys": "\u212d",
        "$Ccaron": "\u010c",
        "$Ccedil": "\u00c7",
        "$Ccirc": "\u0108",
        "$Cconint": "\u2230",
        "$Cdot": "\u010a",
        "$Cedilla": "\u00b8",
        "$CenterDot": "\u00b7",
        "$Cfr": "\u212d",
        "$Chi": "\u03a7",
        "$CircleDot": "\u2299",
        "$CircleMinus": "\u2296",
        "$CirclePlus": "\u2295",
        "$CircleTimes": "\u2297",
        "$ClockwiseContourIntegral": "\u2232",
        "$CloseCurlyDoubleQuote": "\u201d",
        "$CloseCurlyQuote": "\u2019",
        "$Colon": "\u2237",
        "$Colone": "\u2a74",
        "$Congruent": "\u2261",
        "$Conint": "\u222f",
        "$ContourIntegral": "\u222e",
        "$Copf": "\u2102",
        "$Coproduct": "\u2210",
        "$CounterClockwiseContourIntegral": "\u2233",
        "$Cross": "\u2a2f",
        "$Cscr": "\ud835\udc9e",
        "$Cup": "\u22d3",
        "$CupCap": "\u224d",
        "$DD": "\u2145",
        "$DDotrahd": "\u2911",
        "$DJcy": "\u0402",
        "$DScy": "\u0405",
        "$DZcy": "\u040f",
        "$Dagger": "\u2021",
        "$Darr": "\u21a1",
        "$Dashv": "\u2ae4",
        "$Dcaron": "\u010e",
        "$Dcy": "\u0414",
        "$Del": "\u2207",
        "$Delta": "\u0394",
        "$Dfr": "\ud835\udd07",
        "$DiacriticalAcute": "\u00b4",
        "$DiacriticalDot": "\u02d9",
        "$DiacriticalDoubleAcute": "\u02dd",
        "$DiacriticalGrave": "`",
        "$DiacriticalTilde": "\u02dc",
        "$Diamond": "\u22c4",
        "$DifferentialD": "\u2146",
        "$Dopf": "\ud835\udd3b",
        "$Dot": "\u00a8",
        "$DotDot": "\u20dc",
        "$DotEqual": "\u2250",
        "$DoubleContourIntegral": "\u222f",
        "$DoubleDot": "\u00a8",
        "$DoubleDownArrow": "\u21d3",
        "$DoubleLeftArrow": "\u21d0",
        "$DoubleLeftRightArrow": "\u21d4",
        "$DoubleLeftTee": "\u2ae4",
        "$DoubleLongLeftArrow": "\u27f8",
        "$DoubleLongLeftRightArrow": "\u27fa",
        "$DoubleLongRightArrow": "\u27f9",
        "$DoubleRightArrow": "\u21d2",
        "$DoubleRightTee": "\u22a8",
        "$DoubleUpArrow": "\u21d1",
        "$DoubleUpDownArrow": "\u21d5",
        "$DoubleVerticalBar": "\u2225",
        "$DownArrow": "\u2193",
        "$DownArrowBar": "\u2913",
        "$DownArrowUpArrow": "\u21f5",
        "$DownBreve": "\u0311",
        "$DownLeftRightVector": "\u2950",
        "$DownLeftTeeVector": "\u295e",
        "$DownLeftVector": "\u21bd",
        "$DownLeftVectorBar": "\u2956",
        "$DownRightTeeVector": "\u295f",
        "$DownRightVector": "\u21c1",
        "$DownRightVectorBar": "\u2957",
        "$DownTee": "\u22a4",
        "$DownTeeArrow": "\u21a7",
        "$Downarrow": "\u21d3",
        "$Dscr": "\ud835\udc9f",
        "$Dstrok": "\u0110",
        "$ENG": "\u014a",
        "$ETH": "\u00d0",
        "$Eacute": "\u00c9",
        "$Ecaron": "\u011a",
        "$Ecirc": "\u00ca",
        "$Ecy": "\u042d",
        "$Edot": "\u0116",
        "$Efr": "\ud835\udd08",
        "$Egrave": "\u00c8",
        "$Element": "\u2208",
        "$Emacr": "\u0112",
        "$EmptySmallSquare": "\u25fb",
        "$EmptyVerySmallSquare": "\u25ab",
        "$Eogon": "\u0118",
        "$Eopf": "\ud835\udd3c",
        "$Epsilon": "\u0395",
        "$Equal": "\u2a75",
        "$EqualTilde": "\u2242",
        "$Equilibrium": "\u21cc",
        "$Escr": "\u2130",
        "$Esim": "\u2a73",
        "$Eta": "\u0397",
        "$Euml": "\u00cb",
        "$Exists": "\u2203",
        "$ExponentialE": "\u2147",
        "$Fcy": "\u0424",
        "$Ffr": "\ud835\udd09",
        "$FilledSmallSquare": "\u25fc",
        "$FilledVerySmallSquare": "\u25aa",
        "$Fopf": "\ud835\udd3d",
        "$ForAll": "\u2200",
        "$Fouriertrf": "\u2131",
        "$Fscr": "\u2131",
        "$GJcy": "\u0403",
        "$GT": ">",
        "$Gamma": "\u0393",
        "$Gammad": "\u03dc",
        "$Gbreve": "\u011e",
        "$Gcedil": "\u0122",
        "$Gcirc": "\u011c",
        "$Gcy": "\u0413",
        "$Gdot": "\u0120",
        "$Gfr": "\ud835\udd0a",
        "$Gg": "\u22d9",
        "$Gopf": "\ud835\udd3e",
        "$GreaterEqual": "\u2265",
        "$GreaterEqualLess": "\u22db",
        "$GreaterFullEqual": "\u2267",
        "$GreaterGreater": "\u2aa2",
        "$GreaterLess": "\u2277",
        "$GreaterSlantEqual": "\u2a7e",
        "$GreaterTilde": "\u2273",
        "$Gscr": "\ud835\udca2",
        "$Gt": "\u226b",
        "$HARDcy": "\u042a",
        "$Hacek": "\u02c7",
        "$Hat": "^",
        "$Hcirc": "\u0124",
        "$Hfr": "\u210c",
        "$HilbertSpace": "\u210b",
        "$Hopf": "\u210d",
        "$HorizontalLine": "\u2500",
        "$Hscr": "\u210b",
        "$Hstrok": "\u0126",
        "$HumpDownHump": "\u224e",
        "$HumpEqual": "\u224f",
        "$IEcy": "\u0415",
        "$IJlig": "\u0132",
        "$IOcy": "\u0401",
        "$Iacute": "\u00cd",
        "$Icirc": "\u00ce",
        "$Icy": "\u0418",
        "$Idot": "\u0130",
        "$Ifr": "\u2111",
        "$Igrave": "\u00cc",
        "$Im": "\u2111",
        "$Imacr": "\u012a",
        "$ImaginaryI": "\u2148",
        "$Implies": "\u21d2",
        "$Int": "\u222c",
        "$Integral": "\u222b",
        "$Intersection": "\u22c2",
        "$InvisibleComma": "\u2063",
        "$InvisibleTimes": "\u2062",
        "$Iogon": "\u012e",
        "$Iopf": "\ud835\udd40",
        "$Iota": "\u0399",
        "$Iscr": "\u2110",
        "$Itilde": "\u0128",
        "$Iukcy": "\u0406",
        "$Iuml": "\u00cf",
        "$Jcirc": "\u0134",
        "$Jcy": "\u0419",
        "$Jfr": "\ud835\udd0d",
        "$Jopf": "\ud835\udd41",
        "$Jscr": "\ud835\udca5",
        "$Jsercy": "\u0408",
        "$Jukcy": "\u0404",
        "$KHcy": "\u0425",
        "$KJcy": "\u040c",
        "$Kappa": "\u039a",
        "$Kcedil": "\u0136",
        "$Kcy": "\u041a",
        "$Kfr": "\ud835\udd0e",
        "$Kopf": "\ud835\udd42",
        "$Kscr": "\ud835\udca6",
        "$LJcy": "\u0409",
        "$LT": "<",
        "$Lacute": "\u0139",
        "$Lambda": "\u039b",
        "$Lang": "\u27ea",
        "$Laplacetrf": "\u2112",
        "$Larr": "\u219e",
        "$Lcaron": "\u013d",
        "$Lcedil": "\u013b",
        "$Lcy": "\u041b",
        "$LeftAngleBracket": "\u27e8",
        "$LeftArrow": "\u2190",
        "$LeftArrowBar": "\u21e4",
        "$LeftArrowRightArrow": "\u21c6",
        "$LeftCeiling": "\u2308",
        "$LeftDoubleBracket": "\u27e6",
        "$LeftDownTeeVector": "\u2961",
        "$LeftDownVector": "\u21c3",
        "$LeftDownVectorBar": "\u2959",
        "$LeftFloor": "\u230a",
        "$LeftRightArrow": "\u2194",
        "$LeftRightVector": "\u294e",
        "$LeftTee": "\u22a3",
        "$LeftTeeArrow": "\u21a4",
        "$LeftTeeVector": "\u295a",
        "$LeftTriangle": "\u22b2",
        "$LeftTriangleBar": "\u29cf",
        "$LeftTriangleEqual": "\u22b4",
        "$LeftUpDownVector": "\u2951",
        "$LeftUpTeeVector": "\u2960",
        "$LeftUpVector": "\u21bf",
        "$LeftUpVectorBar": "\u2958",
        "$LeftVector": "\u21bc",
        "$LeftVectorBar": "\u2952",
        "$Leftarrow": "\u21d0",
        "$Leftrightarrow": "\u21d4",
        "$LessEqualGreater": "\u22da",
        "$LessFullEqual": "\u2266",
        "$LessGreater": "\u2276",
        "$LessLess": "\u2aa1",
        "$LessSlantEqual": "\u2a7d",
        "$LessTilde": "\u2272",
        "$Lfr": "\ud835\udd0f",
        "$Ll": "\u22d8",
        "$Lleftarrow": "\u21da",
        "$Lmidot": "\u013f",
        "$LongLeftArrow": "\u27f5",
        "$LongLeftRightArrow": "\u27f7",
        "$LongRightArrow": "\u27f6",
        "$Longleftarrow": "\u27f8",
        "$Longleftrightarrow": "\u27fa",
        "$Longrightarrow": "\u27f9",
        "$Lopf": "\ud835\udd43",
        "$LowerLeftArrow": "\u2199",
        "$LowerRightArrow": "\u2198",
        "$Lscr": "\u2112",
        "$Lsh": "\u21b0",
        "$Lstrok": "\u0141",
        "$Lt": "\u226a",
        "$Map": "\u2905",
        "$Mcy": "\u041c",
        "$MediumSpace": "\u205f",
        "$Mellintrf": "\u2133",
        "$Mfr": "\ud835\udd10",
        "$MinusPlus": "\u2213",
        "$Mopf": "\ud835\udd44",
        "$Mscr": "\u2133",
        "$Mu": "\u039c",
        "$NJcy": "\u040a",
        "$Nacute": "\u0143",
        "$Ncaron": "\u0147",
        "$Ncedil": "\u0145",
        "$Ncy": "\u041d",
        "$NegativeMediumSpace": "\u200b",
        "$NegativeThickSpace": "\u200b",
        "$NegativeThinSpace": "\u200b",
        "$NegativeVeryThinSpace": "\u200b",
        "$NestedGreaterGreater": "\u226b",
        "$NestedLessLess": "\u226a",
        "$NewLine": "\n",
        "$Nfr": "\ud835\udd11",
        "$NoBreak": "\u2060",
        "$NonBreakingSpace": "\u00a0",
        "$Nopf": "\u2115",
        "$Not": "\u2aec",
        "$NotCongruent": "\u2262",
        "$NotCupCap": "\u226d",
        "$NotDoubleVerticalBar": "\u2226",
        "$NotElement": "\u2209",
        "$NotEqual": "\u2260",
        "$NotEqualTilde": "\u2242\u0338",
        "$NotExists": "\u2204",
        "$NotGreater": "\u226f",
        "$NotGreaterEqual": "\u2271",
        "$NotGreaterFullEqual": "\u2267\u0338",
        "$NotGreaterGreater": "\u226b\u0338",
        "$NotGreaterLess": "\u2279",
        "$NotGreaterSlantEqual": "\u2a7e\u0338",
        "$NotGreaterTilde": "\u2275",
        "$NotHumpDownHump": "\u224e\u0338",
        "$NotHumpEqual": "\u224f\u0338",
        "$NotLeftTriangle": "\u22ea",
        "$NotLeftTriangleBar": "\u29cf\u0338",
        "$NotLeftTriangleEqual": "\u22ec",
        "$NotLess": "\u226e",
        "$NotLessEqual": "\u2270",
        "$NotLessGreater": "\u2278",
        "$NotLessLess": "\u226a\u0338",
        "$NotLessSlantEqual": "\u2a7d\u0338",
        "$NotLessTilde": "\u2274",
        "$NotNestedGreaterGreater": "\u2aa2\u0338",
        "$NotNestedLessLess": "\u2aa1\u0338",
        "$NotPrecedes": "\u2280",
        "$NotPrecedesEqual": "\u2aaf\u0338",
        "$NotPrecedesSlantEqual": "\u22e0",
        "$NotReverseElement": "\u220c",
        "$NotRightTriangle": "\u22eb",
        "$NotRightTriangleBar": "\u29d0\u0338",
        "$NotRightTriangleEqual": "\u22ed",
        "$NotSquareSubset": "\u228f\u0338",
        "$NotSquareSubsetEqual": "\u22e2",
        "$NotSquareSuperset": "\u2290\u0338",
        "$NotSquareSupersetEqual": "\u22e3",
        "$NotSubset": "\u2282\u20d2",
        "$NotSubsetEqual": "\u2288",
        "$NotSucceeds": "\u2281",
        "$NotSucceedsEqual": "\u2ab0\u0338",
        "$NotSucceedsSlantEqual": "\u22e1",
        "$NotSucceedsTilde": "\u227f\u0338",
        "$NotSuperset": "\u2283\u20d2",
        "$NotSupersetEqual": "\u2289",
        "$NotTilde": "\u2241",
        "$NotTildeEqual": "\u2244",
        "$NotTildeFullEqual": "\u2247",
        "$NotTildeTilde": "\u2249",
        "$NotVerticalBar": "\u2224",
        "$Nscr": "\ud835\udca9",
        "$Ntilde": "\u00d1",
        "$Nu": "\u039d",
        "$OElig": "\u0152",
        "$Oacute": "\u00d3",
        "$Ocirc": "\u00d4",
        "$Ocy": "\u041e",
        "$Odblac": "\u0150",
        "$Ofr": "\ud835\udd12",
        "$Ograve": "\u00d2",
        "$Omacr": "\u014c",
        "$Omega": "\u03a9",
        "$Omicron": "\u039f",
        "$Oopf": "\ud835\udd46",
        "$OpenCurlyDoubleQuote": "\u201c",
        "$OpenCurlyQuote": "\u2018",
        "$Or": "\u2a54",
        "$Oscr": "\ud835\udcaa",
        "$Oslash": "\u00d8",
        "$Otilde": "\u00d5",
        "$Otimes": "\u2a37",
        "$Ouml": "\u00d6",
        "$OverBar": "\u203e",
        "$OverBrace": "\u23de",
        "$OverBracket": "\u23b4",
        "$OverParenthesis": "\u23dc",
        "$PartialD": "\u2202",
        "$Pcy": "\u041f",
        "$Pfr": "\ud835\udd13",
        "$Phi": "\u03a6",
        "$Pi": "\u03a0",
        "$PlusMinus": "\u00b1",
        "$Poincareplane": "\u210c",
        "$Popf": "\u2119",
        "$Pr": "\u2abb",
        "$Precedes": "\u227a",
        "$PrecedesEqual": "\u2aaf",
        "$PrecedesSlantEqual": "\u227c",
        "$PrecedesTilde": "\u227e",
        "$Prime": "\u2033",
        "$Product": "\u220f",
        "$Proportion": "\u2237",
        "$Proportional": "\u221d",
        "$Pscr": "\ud835\udcab",
        "$Psi": "\u03a8",
        "$QUOT": "\"",
        "$Qfr": "\ud835\udd14",
        "$Qopf": "\u211a",
        "$Qscr": "\ud835\udcac",
        "$RBarr": "\u2910",
        "$REG": "\u00ae",
        "$Racute": "\u0154",
        "$Rang": "\u27eb",
        "$Rarr": "\u21a0",
        "$Rarrtl": "\u2916",
        "$Rcaron": "\u0158",
        "$Rcedil": "\u0156",
        "$Rcy": "\u0420",
        "$Re": "\u211c",
        "$ReverseElement": "\u220b",
        "$ReverseEquilibrium": "\u21cb",
        "$ReverseUpEquilibrium": "\u296f",
        "$Rfr": "\u211c",
        "$Rho": "\u03a1",
        "$RightAngleBracket": "\u27e9",
        "$RightArrow": "\u2192",
        "$RightArrowBar": "\u21e5",
        "$RightArrowLeftArrow": "\u21c4",
        "$RightCeiling": "\u2309",
        "$RightDoubleBracket": "\u27e7",
        "$RightDownTeeVector": "\u295d",
        "$RightDownVector": "\u21c2",
        "$RightDownVectorBar": "\u2955",
        "$RightFloor": "\u230b",
        "$RightTee": "\u22a2",
        "$RightTeeArrow": "\u21a6",
        "$RightTeeVector": "\u295b",
        "$RightTriangle": "\u22b3",
        "$RightTriangleBar": "\u29d0",
        "$RightTriangleEqual": "\u22b5",
        "$RightUpDownVector": "\u294f",
        "$RightUpTeeVector": "\u295c",
        "$RightUpVector": "\u21be",
        "$RightUpVectorBar": "\u2954",
        "$RightVector": "\u21c0",
        "$RightVectorBar": "\u2953",
        "$Rightarrow": "\u21d2",
        "$Ropf": "\u211d",
        "$RoundImplies": "\u2970",
        "$Rrightarrow": "\u21db",
        "$Rscr": "\u211b",
        "$Rsh": "\u21b1",
        "$RuleDelayed": "\u29f4",
        "$SHCHcy": "\u0429",
        "$SHcy": "\u0428",
        "$SOFTcy": "\u042c",
        "$Sacute": "\u015a",
        "$Sc": "\u2abc",
        "$Scaron": "\u0160",
        "$Scedil": "\u015e",
        "$Scirc": "\u015c",
        "$Scy": "\u0421",
        "$Sfr": "\ud835\udd16",
        "$ShortDownArrow": "\u2193",
        "$ShortLeftArrow": "\u2190",
        "$ShortRightArrow": "\u2192",
        "$ShortUpArrow": "\u2191",
        "$Sigma": "\u03a3",
        "$SmallCircle": "\u2218",
        "$Sopf": "\ud835\udd4a",
        "$Sqrt": "\u221a",
        "$Square": "\u25a1",
        "$SquareIntersection": "\u2293",
        "$SquareSubset": "\u228f",
        "$SquareSubsetEqual": "\u2291",
        "$SquareSuperset": "\u2290",
        "$SquareSupersetEqual": "\u2292",
        "$SquareUnion": "\u2294",
        "$Sscr": "\ud835\udcae",
        "$Star": "\u22c6",
        "$Sub": "\u22d0",
        "$Subset": "\u22d0",
        "$SubsetEqual": "\u2286",
        "$Succeeds": "\u227b",
        "$SucceedsEqual": "\u2ab0",
        "$SucceedsSlantEqual": "\u227d",
        "$SucceedsTilde": "\u227f",
        "$SuchThat": "\u220b",
        "$Sum": "\u2211",
        "$Sup": "\u22d1",
        "$Superset": "\u2283",
        "$SupersetEqual": "\u2287",
        "$Supset": "\u22d1",
        "$THORN": "\u00de",
        "$TRADE": "\u2122",
        "$TSHcy": "\u040b",
        "$TScy": "\u0426",
        "$Tab": "\t",
        "$Tau": "\u03a4",
        "$Tcaron": "\u0164",
        "$Tcedil": "\u0162",
        "$Tcy": "\u0422",
        "$Tfr": "\ud835\udd17",
        "$Therefore": "\u2234",
        "$Theta": "\u0398",
        "$ThickSpace": "\u205f\u200a",
        "$ThinSpace": "\u2009",
        "$Tilde": "\u223c",
        "$TildeEqual": "\u2243",
        "$TildeFullEqual": "\u2245",
        "$TildeTilde": "\u2248",
        "$Topf": "\ud835\udd4b",
        "$TripleDot": "\u20db",
        "$Tscr": "\ud835\udcaf",
        "$Tstrok": "\u0166",
        "$Uacute": "\u00da",
        "$Uarr": "\u219f",
        "$Uarrocir": "\u2949",
        "$Ubrcy": "\u040e",
        "$Ubreve": "\u016c",
        "$Ucirc": "\u00db",
        "$Ucy": "\u0423",
        "$Udblac": "\u0170",
        "$Ufr": "\ud835\udd18",
        "$Ugrave": "\u00d9",
        "$Umacr": "\u016a",
        "$UnderBar": "_",
        "$UnderBrace": "\u23df",
        "$UnderBracket": "\u23b5",
        "$UnderParenthesis": "\u23dd",
        "$Union": "\u22c3",
        "$UnionPlus": "\u228e",
        "$Uogon": "\u0172",
        "$Uopf": "\ud835\udd4c",
        "$UpArrow": "\u2191",
        "$UpArrowBar": "\u2912",
        "$UpArrowDownArrow": "\u21c5",
        "$UpDownArrow": "\u2195",
        "$UpEquilibrium": "\u296e",
        "$UpTee": "\u22a5",
        "$UpTeeArrow": "\u21a5",
        "$Uparrow": "\u21d1",
        "$Updownarrow": "\u21d5",
        "$UpperLeftArrow": "\u2196",
        "$UpperRightArrow": "\u2197",
        "$Upsi": "\u03d2",
        "$Upsilon": "\u03a5",
        "$Uring": "\u016e",
        "$Uscr": "\ud835\udcb0",
        "$Utilde": "\u0168",
        "$Uuml": "\u00dc",
        "$VDash": "\u22ab",
        "$Vbar": "\u2aeb",
        "$Vcy": "\u0412",
        "$Vdash": "\u22a9",
        "$Vdashl": "\u2ae6",
        "$Vee": "\u22c1",
        "$Verbar": "\u2016",
        "$Vert": "\u2016",
        "$VerticalBar": "\u2223",
        "$VerticalLine": "|",
        "$VerticalSeparator": "\u2758",
        "$VerticalTilde": "\u2240",
        "$VeryThinSpace": "\u200a",
        "$Vfr": "\ud835\udd19",
        "$Vopf": "\ud835\udd4d",
        "$Vscr": "\ud835\udcb1",
        "$Vvdash": "\u22aa",
        "$Wcirc": "\u0174",
        "$Wedge": "\u22c0",
        "$Wfr": "\ud835\udd1a",
        "$Wopf": "\ud835\udd4e",
        "$Wscr": "\ud835\udcb2",
        "$Xfr": "\ud835\udd1b",
        "$Xi": "\u039e",
        "$Xopf": "\ud835\udd4f",
        "$Xscr": "\ud835\udcb3",
        "$YAcy": "\u042f",
        "$YIcy": "\u0407",
        "$YUcy": "\u042e",
        "$Yacute": "\u00dd",
        "$Ycirc": "\u0176",
        "$Ycy": "\u042b",
        "$Yfr": "\ud835\udd1c",
        "$Yopf": "\ud835\udd50",
        "$Yscr": "\ud835\udcb4",
        "$Yuml": "\u0178",
        "$ZHcy": "\u0416",
        "$Zacute": "\u0179",
        "$Zcaron": "\u017d",
        "$Zcy": "\u0417",
        "$Zdot": "\u017b",
        "$ZeroWidthSpace": "\u200b",
        "$Zeta": "\u0396",
        "$Zfr": "\u2128",
        "$Zopf": "\u2124",
        "$Zscr": "\ud835\udcb5",
        "$aacute": "\u00e1",
        "$abreve": "\u0103",
        "$ac": "\u223e",
        "$acE": "\u223e\u0333",
        "$acd": "\u223f",
        "$acirc": "\u00e2",
        "$acute": "\u00b4",
        "$acy": "\u0430",
        "$aelig": "\u00e6",
        "$af": "\u2061",
        "$afr": "\ud835\udd1e",
        "$agrave": "\u00e0",
        "$alefsym": "\u2135",
        "$aleph": "\u2135",
        "$alpha": "\u03b1",
        "$amacr": "\u0101",
        "$amalg": "\u2a3f",
        "$amp": "&",
        "$and": "\u2227",
        "$andand": "\u2a55",
        "$andd": "\u2a5c",
        "$andslope": "\u2a58",
        "$andv": "\u2a5a",
        "$ang": "\u2220",
        "$ange": "\u29a4",
        "$angle": "\u2220",
        "$angmsd": "\u2221",
        "$angmsdaa": "\u29a8",
        "$angmsdab": "\u29a9",
        "$angmsdac": "\u29aa",
        "$angmsdad": "\u29ab",
        "$angmsdae": "\u29ac",
        "$angmsdaf": "\u29ad",
        "$angmsdag": "\u29ae",
        "$angmsdah": "\u29af",
        "$angrt": "\u221f",
        "$angrtvb": "\u22be",
        "$angrtvbd": "\u299d",
        "$angsph": "\u2222",
        "$angst": "\u00c5",
        "$angzarr": "\u237c",
        "$aogon": "\u0105",
        "$aopf": "\ud835\udd52",
        "$ap": "\u2248",
        "$apE": "\u2a70",
        "$apacir": "\u2a6f",
        "$ape": "\u224a",
        "$apid": "\u224b",
        "$apos": "'",
        "$approx": "\u2248",
        "$approxeq": "\u224a",
        "$aring": "\u00e5",
        "$ascr": "\ud835\udcb6",
        "$ast": "*",
        "$asymp": "\u2248",
        "$asympeq": "\u224d",
        "$atilde": "\u00e3",
        "$auml": "\u00e4",
        "$awconint": "\u2233",
        "$awint": "\u2a11",
        "$bNot": "\u2aed",
        "$backcong": "\u224c",
        "$backepsilon": "\u03f6",
        "$backprime": "\u2035",
        "$backsim": "\u223d",
        "$backsimeq": "\u22cd",
        "$barvee": "\u22bd",
        "$barwed": "\u2305",
        "$barwedge": "\u2305",
        "$bbrk": "\u23b5",
        "$bbrktbrk": "\u23b6",
        "$bcong": "\u224c",
        "$bcy": "\u0431",
        "$bdquo": "\u201e",
        "$becaus": "\u2235",
        "$because": "\u2235",
        "$bemptyv": "\u29b0",
        "$bepsi": "\u03f6",
        "$bernou": "\u212c",
        "$beta": "\u03b2",
        "$beth": "\u2136",
        "$between": "\u226c",
        "$bfr": "\ud835\udd1f",
        "$bigcap": "\u22c2",
        "$bigcirc": "\u25ef",
        "$bigcup": "\u22c3",
        "$bigodot": "\u2a00",
        "$bigoplus": "\u2a01",
        "$bigotimes": "\u2a02",
        "$bigsqcup": "\u2a06",
        "$bigstar": "\u2605",
        "$bigtriangledown": "\u25bd",
        "$bigtriangleup": "\u25b3",
        "$biguplus": "\u2a04",
        "$bigvee": "\u22c1",
        "$bigwedge": "\u22c0",
        "$bkarow": "\u290d",
        "$blacklozenge": "\u29eb",
        "$blacksquare": "\u25aa",
        "$blacktriangle": "\u25b4",
        "$blacktriangledown": "\u25be",
        "$blacktriangleleft": "\u25c2",
        "$blacktriangleright": "\u25b8",
        "$blank": "\u2423",
        "$blk12": "\u2592",
        "$blk14": "\u2591",
        "$blk34": "\u2593",
        "$block": "\u2588",
        "$bne": "=\u20e5",
        "$bnequiv": "\u2261\u20e5",
        "$bnot": "\u2310",
        "$bopf": "\ud835\udd53",
        "$bot": "\u22a5",
        "$bottom": "\u22a5",
        "$bowtie": "\u22c8",
        "$boxDL": "\u2557",
        "$boxDR": "\u2554",
        "$boxDl": "\u2556",
        "$boxDr": "\u2553",
        "$boxH": "\u2550",
        "$boxHD": "\u2566",
        "$boxHU": "\u2569",
        "$boxHd": "\u2564",
        "$boxHu": "\u2567",
        "$boxUL": "\u255d",
        "$boxUR": "\u255a",
        "$boxUl": "\u255c",
        "$boxUr": "\u2559",
        "$boxV": "\u2551",
        "$boxVH": "\u256c",
        "$boxVL": "\u2563",
        "$boxVR": "\u2560",
        "$boxVh": "\u256b",
        "$boxVl": "\u2562",
        "$boxVr": "\u255f",
        "$boxbox": "\u29c9",
        "$boxdL": "\u2555",
        "$boxdR": "\u2552",
        "$boxdl": "\u2510",
        "$boxdr": "\u250c",
        "$boxh": "\u2500",
        "$boxhD": "\u2565",
        "$boxhU": "\u2568",
        "$boxhd": "\u252c",
        "$boxhu": "\u2534",
        "$boxminus": "\u229f",
        "$boxplus": "\u229e",
        "$boxtimes": "\u22a0",
        "$boxuL": "\u255b",
        "$boxuR": "\u2558",
        "$boxul": "\u2518",
        "$boxur": "\u2514",
        "$boxv": "\u2502",
        "$boxvH": "\u256a",
        "$boxvL": "\u2561",
        "$boxvR": "\u255e",
        "$boxvh": "\u253c",
        "$boxvl": "\u2524",
        "$boxvr": "\u251c",
        "$bprime": "\u2035",
        "$breve": "\u02d8",
        "$brvbar": "\u00a6",
        "$bscr": "\ud835\udcb7",
        "$bsemi": "\u204f",
        "$bsim": "\u223d",
        "$bsime": "\u22cd",
        "$bsol": "\\",
        "$bsolb": "\u29c5",
        "$bsolhsub": "\u27c8",
        "$bull": "\u2022",
        "$bullet": "\u2022",
        "$bump": "\u224e",
        "$bumpE": "\u2aae",
        "$bumpe": "\u224f",
        "$bumpeq": "\u224f",
        "$cacute": "\u0107",
        "$cap": "\u2229",
        "$capand": "\u2a44",
        "$capbrcup": "\u2a49",
        "$capcap": "\u2a4b",
        "$capcup": "\u2a47",
        "$capdot": "\u2a40",
        "$caps": "\u2229\ufe00",
        "$caret": "\u2041",
        "$caron": "\u02c7",
        "$ccaps": "\u2a4d",
        "$ccaron": "\u010d",
        "$ccedil": "\u00e7",
        "$ccirc": "\u0109",
        "$ccups": "\u2a4c",
        "$ccupssm": "\u2a50",
        "$cdot": "\u010b",
        "$cedil": "\u00b8",
        "$cemptyv": "\u29b2",
        "$cent": "\u00a2",
        "$centerdot": "\u00b7",
        "$cfr": "\ud835\udd20",
        "$chcy": "\u0447",
        "$check": "\u2713",
        "$checkmark": "\u2713",
        "$chi": "\u03c7",
        "$cir": "\u25cb",
        "$cirE": "\u29c3",
        "$circ": "\u02c6",
        "$circeq": "\u2257",
        "$circlearrowleft": "\u21ba",
        "$circlearrowright": "\u21bb",
        "$circledR": "\u00ae",
        "$circledS": "\u24c8",
        "$circledast": "\u229b",
        "$circledcirc": "\u229a",
        "$circleddash": "\u229d",
        "$cire": "\u2257",
        "$cirfnint": "\u2a10",
        "$cirmid": "\u2aef",
        "$cirscir": "\u29c2",
        "$clubs": "\u2663",
        "$clubsuit": "\u2663",
        "$colon": ":",
        "$colone": "\u2254",
        "$coloneq": "\u2254",
        "$comma": ",",
        "$commat": "@",
        "$comp": "\u2201",
        "$compfn": "\u2218",
        "$complement": "\u2201",
        "$complexes": "\u2102",
        "$cong": "\u2245",
        "$congdot": "\u2a6d",
        "$conint": "\u222e",
        "$copf": "\ud835\udd54",
        "$coprod": "\u2210",
        "$copy": "\u00a9",
        "$copysr": "\u2117",
        "$crarr": "\u21b5",
        "$cross": "\u2717",
        "$cscr": "\ud835\udcb8",
        "$csub": "\u2acf",
        "$csube": "\u2ad1",
        "$csup": "\u2ad0",
        "$csupe": "\u2ad2",
        "$ctdot": "\u22ef",
        "$cudarrl": "\u2938",
        "$cudarrr": "\u2935",
        "$cuepr": "\u22de",
        "$cuesc": "\u22df",
        "$cularr": "\u21b6",
        "$cularrp": "\u293d",
        "$cup": "\u222a",
        "$cupbrcap": "\u2a48",
        "$cupcap": "\u2a46",
        "$cupcup": "\u2a4a",
        "$cupdot": "\u228d",
        "$cupor": "\u2a45",
        "$cups": "\u222a\ufe00",
        "$curarr": "\u21b7",
        "$curarrm": "\u293c",
        "$curlyeqprec": "\u22de",
        "$curlyeqsucc": "\u22df",
        "$curlyvee": "\u22ce",
        "$curlywedge": "\u22cf",
        "$curren": "\u00a4",
        "$curvearrowleft": "\u21b6",
        "$curvearrowright": "\u21b7",
        "$cuvee": "\u22ce",
        "$cuwed": "\u22cf",
        "$cwconint": "\u2232",
        "$cwint": "\u2231",
        "$cylcty": "\u232d",
        "$dArr": "\u21d3",
        "$dHar": "\u2965",
        "$dagger": "\u2020",
        "$daleth": "\u2138",
        "$darr": "\u2193",
        "$dash": "\u2010",
        "$dashv": "\u22a3",
        "$dbkarow": "\u290f",
        "$dblac": "\u02dd",
        "$dcaron": "\u010f",
        "$dcy": "\u0434",
        "$dd": "\u2146",
        "$ddagger": "\u2021",
        "$ddarr": "\u21ca",
        "$ddotseq": "\u2a77",
        "$deg": "\u00b0",
        "$delta": "\u03b4",
        "$demptyv": "\u29b1",
        "$dfisht": "\u297f",
        "$dfr": "\ud835\udd21",
        "$dharl": "\u21c3",
        "$dharr": "\u21c2",
        "$diam": "\u22c4",
        "$diamond": "\u22c4",
        "$diamondsuit": "\u2666",
        "$diams": "\u2666",
        "$die": "\u00a8",
        "$digamma": "\u03dd",
        "$disin": "\u22f2",
        "$div": "\u00f7",
        "$divide": "\u00f7",
        "$divideontimes": "\u22c7",
        "$divonx": "\u22c7",
        "$djcy": "\u0452",
        "$dlcorn": "\u231e",
        "$dlcrop": "\u230d",
        "$dollar": "$",
        "$dopf": "\ud835\udd55",
        "$dot": "\u02d9",
        "$doteq": "\u2250",
        "$doteqdot": "\u2251",
        "$dotminus": "\u2238",
        "$dotplus": "\u2214",
        "$dotsquare": "\u22a1",
        "$doublebarwedge": "\u2306",
        "$downarrow": "\u2193",
        "$downdownarrows": "\u21ca",
        "$downharpoonleft": "\u21c3",
        "$downharpoonright": "\u21c2",
        "$drbkarow": "\u2910",
        "$drcorn": "\u231f",
        "$drcrop": "\u230c",
        "$dscr": "\ud835\udcb9",
        "$dscy": "\u0455",
        "$dsol": "\u29f6",
        "$dstrok": "\u0111",
        "$dtdot": "\u22f1",
        "$dtri": "\u25bf",
        "$dtrif": "\u25be",
        "$duarr": "\u21f5",
        "$duhar": "\u296f",
        "$dwangle": "\u29a6",
        "$dzcy": "\u045f",
        "$dzigrarr": "\u27ff",
        "$eDDot": "\u2a77",
        "$eDot": "\u2251",
        "$eacute": "\u00e9",
        "$easter": "\u2a6e",
        "$ecaron": "\u011b",
        "$ecir": "\u2256",
        "$ecirc": "\u00ea",
        "$ecolon": "\u2255",
        "$ecy": "\u044d",
        "$edot": "\u0117",
        "$ee": "\u2147",
        "$efDot": "\u2252",
        "$efr": "\ud835\udd22",
        "$eg": "\u2a9a",
        "$egrave": "\u00e8",
        "$egs": "\u2a96",
        "$egsdot": "\u2a98",
        "$el": "\u2a99",
        "$elinters": "\u23e7",
        "$ell": "\u2113",
        "$els": "\u2a95",
        "$elsdot": "\u2a97",
        "$emacr": "\u0113",
        "$empty": "\u2205",
        "$emptyset": "\u2205",
        "$emptyv": "\u2205",
        "$emsp": "\u2003",
        "$emsp13": "\u2004",
        "$emsp14": "\u2005",
        "$eng": "\u014b",
        "$ensp": "\u2002",
        "$eogon": "\u0119",
        "$eopf": "\ud835\udd56",
        "$epar": "\u22d5",
        "$eparsl": "\u29e3",
        "$eplus": "\u2a71",
        "$epsi": "\u03b5",
        "$epsilon": "\u03b5",
        "$epsiv": "\u03f5",
        "$eqcirc": "\u2256",
        "$eqcolon": "\u2255",
        "$eqsim": "\u2242",
        "$eqslantgtr": "\u2a96",
        "$eqslantless": "\u2a95",
        "$equals": "=",
        "$equest": "\u225f",
        "$equiv": "\u2261",
        "$equivDD": "\u2a78",
        "$eqvparsl": "\u29e5",
        "$erDot": "\u2253",
        "$erarr": "\u2971",
        "$escr": "\u212f",
        "$esdot": "\u2250",
        "$esim": "\u2242",
        "$eta": "\u03b7",
        "$eth": "\u00f0",
        "$euml": "\u00eb",
        "$euro": "\u20ac",
        "$excl": "!",
        "$exist": "\u2203",
        "$expectation": "\u2130",
        "$exponentiale": "\u2147",
        "$fallingdotseq": "\u2252",
        "$fcy": "\u0444",
        "$female": "\u2640",
        "$ffilig": "\ufb03",
        "$fflig": "\ufb00",
        "$ffllig": "\ufb04",
        "$ffr": "\ud835\udd23",
        "$filig": "\ufb01",
        "$fjlig": "fj",
        "$flat": "\u266d",
        "$fllig": "\ufb02",
        "$fltns": "\u25b1",
        "$fnof": "\u0192",
        "$fopf": "\ud835\udd57",
        "$forall": "\u2200",
        "$fork": "\u22d4",
        "$forkv": "\u2ad9",
        "$fpartint": "\u2a0d",
        "$frac12": "\u00bd",
        "$frac13": "\u2153",
        "$frac14": "\u00bc",
        "$frac15": "\u2155",
        "$frac16": "\u2159",
        "$frac18": "\u215b",
        "$frac23": "\u2154",
        "$frac25": "\u2156",
        "$frac34": "\u00be",
        "$frac35": "\u2157",
        "$frac38": "\u215c",
        "$frac45": "\u2158",
        "$frac56": "\u215a",
        "$frac58": "\u215d",
        "$frac78": "\u215e",
        "$frasl": "\u2044",
        "$frown": "\u2322",
        "$fscr": "\ud835\udcbb",
        "$gE": "\u2267",
        "$gEl": "\u2a8c",
        "$gacute": "\u01f5",
        "$gamma": "\u03b3",
        "$gammad": "\u03dd",
        "$gap": "\u2a86",
        "$gbreve": "\u011f",
        "$gcirc": "\u011d",
        "$gcy": "\u0433",
        "$gdot": "\u0121",
        "$ge": "\u2265",
        "$gel": "\u22db",
        "$geq": "\u2265",
        "$geqq": "\u2267",
        "$geqslant": "\u2a7e",
        "$ges": "\u2a7e",
        "$gescc": "\u2aa9",
        "$gesdot": "\u2a80",
        "$gesdoto": "\u2a82",
        "$gesdotol": "\u2a84",
        "$gesl": "\u22db\ufe00",
        "$gesles": "\u2a94",
        "$gfr": "\ud835\udd24",
        "$gg": "\u226b",
        "$ggg": "\u22d9",
        "$gimel": "\u2137",
        "$gjcy": "\u0453",
        "$gl": "\u2277",
        "$glE": "\u2a92",
        "$gla": "\u2aa5",
        "$glj": "\u2aa4",
        "$gnE": "\u2269",
        "$gnap": "\u2a8a",
        "$gnapprox": "\u2a8a",
        "$gne": "\u2a88",
        "$gneq": "\u2a88",
        "$gneqq": "\u2269",
        "$gnsim": "\u22e7",
        "$gopf": "\ud835\udd58",
        "$grave": "`",
        "$gscr": "\u210a",
        "$gsim": "\u2273",
        "$gsime": "\u2a8e",
        "$gsiml": "\u2a90",
        "$gt": ">",
        "$gtcc": "\u2aa7",
        "$gtcir": "\u2a7a",
        "$gtdot": "\u22d7",
        "$gtlPar": "\u2995",
        "$gtquest": "\u2a7c",
        "$gtrapprox": "\u2a86",
        "$gtrarr": "\u2978",
        "$gtrdot": "\u22d7",
        "$gtreqless": "\u22db",
        "$gtreqqless": "\u2a8c",
        "$gtrless": "\u2277",
        "$gtrsim": "\u2273",
        "$gvertneqq": "\u2269\ufe00",
        "$gvnE": "\u2269\ufe00",
        "$hArr": "\u21d4",
        "$hairsp": "\u200a",
        "$half": "\u00bd",
        "$hamilt": "\u210b",
        "$hardcy": "\u044a",
        "$harr": "\u2194",
        "$harrcir": "\u2948",
        "$harrw": "\u21ad",
        "$hbar": "\u210f",
        "$hcirc": "\u0125",
        "$hearts": "\u2665",
        "$heartsuit": "\u2665",
        "$hellip": "\u2026",
        "$hercon": "\u22b9",
        "$hfr": "\ud835\udd25",
        "$hksearow": "\u2925",
        "$hkswarow": "\u2926",
        "$hoarr": "\u21ff",
        "$homtht": "\u223b",
        "$hookleftarrow": "\u21a9",
        "$hookrightarrow": "\u21aa",
        "$hopf": "\ud835\udd59",
        "$horbar": "\u2015",
        "$hscr": "\ud835\udcbd",
        "$hslash": "\u210f",
        "$hstrok": "\u0127",
        "$hybull": "\u2043",
        "$hyphen": "\u2010",
        "$iacute": "\u00ed",
        "$ic": "\u2063",
        "$icirc": "\u00ee",
        "$icy": "\u0438",
        "$iecy": "\u0435",
        "$iexcl": "\u00a1",
        "$iff": "\u21d4",
        "$ifr": "\ud835\udd26",
        "$igrave": "\u00ec",
        "$ii": "\u2148",
        "$iiiint": "\u2a0c",
        "$iiint": "\u222d",
        "$iinfin": "\u29dc",
        "$iiota": "\u2129",
        "$ijlig": "\u0133",
        "$imacr": "\u012b",
        "$image": "\u2111",
        "$imagline": "\u2110",
        "$imagpart": "\u2111",
        "$imath": "\u0131",
        "$imof": "\u22b7",
        "$imped": "\u01b5",
        "$in": "\u2208",
        "$incare": "\u2105",
        "$infin": "\u221e",
        "$infintie": "\u29dd",
        "$inodot": "\u0131",
        "$int": "\u222b",
        "$intcal": "\u22ba",
        "$integers": "\u2124",
        "$intercal": "\u22ba",
        "$intlarhk": "\u2a17",
        "$intprod": "\u2a3c",
        "$iocy": "\u0451",
        "$iogon": "\u012f",
        "$iopf": "\ud835\udd5a",
        "$iota": "\u03b9",
        "$iprod": "\u2a3c",
        "$iquest": "\u00bf",
        "$iscr": "\ud835\udcbe",
        "$isin": "\u2208",
        "$isinE": "\u22f9",
        "$isindot": "\u22f5",
        "$isins": "\u22f4",
        "$isinsv": "\u22f3",
        "$isinv": "\u2208",
        "$it": "\u2062",
        "$itilde": "\u0129",
        "$iukcy": "\u0456",
        "$iuml": "\u00ef",
        "$jcirc": "\u0135",
        "$jcy": "\u0439",
        "$jfr": "\ud835\udd27",
        "$jmath": "\u0237",
        "$jopf": "\ud835\udd5b",
        "$jscr": "\ud835\udcbf",
        "$jsercy": "\u0458",
        "$jukcy": "\u0454",
        "$kappa": "\u03ba",
        "$kappav": "\u03f0",
        "$kcedil": "\u0137",
        "$kcy": "\u043a",
        "$kfr": "\ud835\udd28",
        "$kgreen": "\u0138",
        "$khcy": "\u0445",
        "$kjcy": "\u045c",
        "$kopf": "\ud835\udd5c",
        "$kscr": "\ud835\udcc0",
        "$lAarr": "\u21da",
        "$lArr": "\u21d0",
        "$lAtail": "\u291b",
        "$lBarr": "\u290e",
        "$lE": "\u2266",
        "$lEg": "\u2a8b",
        "$lHar": "\u2962",
        "$lacute": "\u013a",
        "$laemptyv": "\u29b4",
        "$lagran": "\u2112",
        "$lambda": "\u03bb",
        "$lang": "\u27e8",
        "$langd": "\u2991",
        "$langle": "\u27e8",
        "$lap": "\u2a85",
        "$laquo": "\u00ab",
        "$larr": "\u2190",
        "$larrb": "\u21e4",
        "$larrbfs": "\u291f",
        "$larrfs": "\u291d",
        "$larrhk": "\u21a9",
        "$larrlp": "\u21ab",
        "$larrpl": "\u2939",
        "$larrsim": "\u2973",
        "$larrtl": "\u21a2",
        "$lat": "\u2aab",
        "$latail": "\u2919",
        "$late": "\u2aad",
        "$lates": "\u2aad\ufe00",
        "$lbarr": "\u290c",
        "$lbbrk": "\u2772",
        "$lbrace": "{",
        "$lbrack": "[",
        "$lbrke": "\u298b",
        "$lbrksld": "\u298f",
        "$lbrkslu": "\u298d",
        "$lcaron": "\u013e",
        "$lcedil": "\u013c",
        "$lceil": "\u2308",
        "$lcub": "{",
        "$lcy": "\u043b",
        "$ldca": "\u2936",
        "$ldquo": "\u201c",
        "$ldquor": "\u201e",
        "$ldrdhar": "\u2967",
        "$ldrushar": "\u294b",
        "$ldsh": "\u21b2",
        "$le": "\u2264",
        "$leftarrow": "\u2190",
        "$leftarrowtail": "\u21a2",
        "$leftharpoondown": "\u21bd",
        "$leftharpoonup": "\u21bc",
        "$leftleftarrows": "\u21c7",
        "$leftrightarrow": "\u2194",
        "$leftrightarrows": "\u21c6",
        "$leftrightharpoons": "\u21cb",
        "$leftrightsquigarrow": "\u21ad",
        "$leftthreetimes": "\u22cb",
        "$leg": "\u22da",
        "$leq": "\u2264",
        "$leqq": "\u2266",
        "$leqslant": "\u2a7d",
        "$les": "\u2a7d",
        "$lescc": "\u2aa8",
        "$lesdot": "\u2a7f",
        "$lesdoto": "\u2a81",
        "$lesdotor": "\u2a83",
        "$lesg": "\u22da\ufe00",
        "$lesges": "\u2a93",
        "$lessapprox": "\u2a85",
        "$lessdot": "\u22d6",
        "$lesseqgtr": "\u22da",
        "$lesseqqgtr": "\u2a8b",
        "$lessgtr": "\u2276",
        "$lesssim": "\u2272",
        "$lfisht": "\u297c",
        "$lfloor": "\u230a",
        "$lfr": "\ud835\udd29",
        "$lg": "\u2276",
        "$lgE": "\u2a91",
        "$lhard": "\u21bd",
        "$lharu": "\u21bc",
        "$lharul": "\u296a",
        "$lhblk": "\u2584",
        "$ljcy": "\u0459",
        "$ll": "\u226a",
        "$llarr": "\u21c7",
        "$llcorner": "\u231e",
        "$llhard": "\u296b",
        "$lltri": "\u25fa",
        "$lmidot": "\u0140",
        "$lmoust": "\u23b0",
        "$lmoustache": "\u23b0",
        "$lnE": "\u2268",
        "$lnap": "\u2a89",
        "$lnapprox": "\u2a89",
        "$lne": "\u2a87",
        "$lneq": "\u2a87",
        "$lneqq": "\u2268",
        "$lnsim": "\u22e6",
        "$loang": "\u27ec",
        "$loarr": "\u21fd",
        "$lobrk": "\u27e6",
        "$longleftarrow": "\u27f5",
        "$longleftrightarrow": "\u27f7",
        "$longmapsto": "\u27fc",
        "$longrightarrow": "\u27f6",
        "$looparrowleft": "\u21ab",
        "$looparrowright": "\u21ac",
        "$lopar": "\u2985",
        "$lopf": "\ud835\udd5d",
        "$loplus": "\u2a2d",
        "$lotimes": "\u2a34",
        "$lowast": "\u2217",
        "$lowbar": "_",
        "$loz": "\u25ca",
        "$lozenge": "\u25ca",
        "$lozf": "\u29eb",
        "$lpar": "(",
        "$lparlt": "\u2993",
        "$lrarr": "\u21c6",
        "$lrcorner": "\u231f",
        "$lrhar": "\u21cb",
        "$lrhard": "\u296d",
        "$lrm": "\u200e",
        "$lrtri": "\u22bf",
        "$lsaquo": "\u2039",
        "$lscr": "\ud835\udcc1",
        "$lsh": "\u21b0",
        "$lsim": "\u2272",
        "$lsime": "\u2a8d",
        "$lsimg": "\u2a8f",
        "$lsqb": "[",
        "$lsquo": "\u2018",
        "$lsquor": "\u201a",
        "$lstrok": "\u0142",
        "$lt": "<",
        "$ltcc": "\u2aa6",
        "$ltcir": "\u2a79",
        "$ltdot": "\u22d6",
        "$lthree": "\u22cb",
        "$ltimes": "\u22c9",
        "$ltlarr": "\u2976",
        "$ltquest": "\u2a7b",
        "$ltrPar": "\u2996",
        "$ltri": "\u25c3",
        "$ltrie": "\u22b4",
        "$ltrif": "\u25c2",
        "$lurdshar": "\u294a",
        "$luruhar": "\u2966",
        "$lvertneqq": "\u2268\ufe00",
        "$lvnE": "\u2268\ufe00",
        "$mDDot": "\u223a",
        "$macr": "\u00af",
        "$male": "\u2642",
        "$malt": "\u2720",
        "$maltese": "\u2720",
        "$map": "\u21a6",
        "$mapsto": "\u21a6",
        "$mapstodown": "\u21a7",
        "$mapstoleft": "\u21a4",
        "$mapstoup": "\u21a5",
        "$marker": "\u25ae",
        "$mcomma": "\u2a29",
        "$mcy": "\u043c",
        "$mdash": "\u2014",
        "$measuredangle": "\u2221",
        "$mfr": "\ud835\udd2a",
        "$mho": "\u2127",
        "$micro": "\u00b5",
        "$mid": "\u2223",
        "$midast": "*",
        "$midcir": "\u2af0",
        "$middot": "\u00b7",
        "$minus": "\u2212",
        "$minusb": "\u229f",
        "$minusd": "\u2238",
        "$minusdu": "\u2a2a",
        "$mlcp": "\u2adb",
        "$mldr": "\u2026",
        "$mnplus": "\u2213",
        "$models": "\u22a7",
        "$mopf": "\ud835\udd5e",
        "$mp": "\u2213",
        "$mscr": "\ud835\udcc2",
        "$mstpos": "\u223e",
        "$mu": "\u03bc",
        "$multimap": "\u22b8",
        "$mumap": "\u22b8",
        "$nGg": "\u22d9\u0338",
        "$nGt": "\u226b\u20d2",
        "$nGtv": "\u226b\u0338",
        "$nLeftarrow": "\u21cd",
        "$nLeftrightarrow": "\u21ce",
        "$nLl": "\u22d8\u0338",
        "$nLt": "\u226a\u20d2",
        "$nLtv": "\u226a\u0338",
        "$nRightarrow": "\u21cf",
        "$nVDash": "\u22af",
        "$nVdash": "\u22ae",
        "$nabla": "\u2207",
        "$nacute": "\u0144",
        "$nang": "\u2220\u20d2",
        "$nap": "\u2249",
        "$napE": "\u2a70\u0338",
        "$napid": "\u224b\u0338",
        "$napos": "\u0149",
        "$napprox": "\u2249",
        "$natur": "\u266e",
        "$natural": "\u266e",
        "$naturals": "\u2115",
        "$nbsp": "\u00a0",
        "$nbump": "\u224e\u0338",
        "$nbumpe": "\u224f\u0338",
        "$ncap": "\u2a43",
        "$ncaron": "\u0148",
        "$ncedil": "\u0146",
        "$ncong": "\u2247",
        "$ncongdot": "\u2a6d\u0338",
        "$ncup": "\u2a42",
        "$ncy": "\u043d",
        "$ndash": "\u2013",
        "$ne": "\u2260",
        "$neArr": "\u21d7",
        "$nearhk": "\u2924",
        "$nearr": "\u2197",
        "$nearrow": "\u2197",
        "$nedot": "\u2250\u0338",
        "$nequiv": "\u2262",
        "$nesear": "\u2928",
        "$nesim": "\u2242\u0338",
        "$nexist": "\u2204",
        "$nexists": "\u2204",
        "$nfr": "\ud835\udd2b",
        "$ngE": "\u2267\u0338",
        "$nge": "\u2271",
        "$ngeq": "\u2271",
        "$ngeqq": "\u2267\u0338",
        "$ngeqslant": "\u2a7e\u0338",
        "$nges": "\u2a7e\u0338",
        "$ngsim": "\u2275",
        "$ngt": "\u226f",
        "$ngtr": "\u226f",
        "$nhArr": "\u21ce",
        "$nharr": "\u21ae",
        "$nhpar": "\u2af2",
        "$ni": "\u220b",
        "$nis": "\u22fc",
        "$nisd": "\u22fa",
        "$niv": "\u220b",
        "$njcy": "\u045a",
        "$nlArr": "\u21cd",
        "$nlE": "\u2266\u0338",
        "$nlarr": "\u219a",
        "$nldr": "\u2025",
        "$nle": "\u2270",
        "$nleftarrow": "\u219a",
        "$nleftrightarrow": "\u21ae",
        "$nleq": "\u2270",
        "$nleqq": "\u2266\u0338",
        "$nleqslant": "\u2a7d\u0338",
        "$nles": "\u2a7d\u0338",
        "$nless": "\u226e",
        "$nlsim": "\u2274",
        "$nlt": "\u226e",
        "$nltri": "\u22ea",
        "$nltrie": "\u22ec",
        "$nmid": "\u2224",
        "$nopf": "\ud835\udd5f",
        "$not": "\u00ac",
        "$notin": "\u2209",
        "$notinE": "\u22f9\u0338",
        "$notindot": "\u22f5\u0338",
        "$notinva": "\u2209",
        "$notinvb": "\u22f7",
        "$notinvc": "\u22f6",
        "$notni": "\u220c",
        "$notniva": "\u220c",
        "$notnivb": "\u22fe",
        "$notnivc": "\u22fd",
        "$npar": "\u2226",
        "$nparallel": "\u2226",
        "$nparsl": "\u2afd\u20e5",
        "$npart": "\u2202\u0338",
        "$npolint": "\u2a14",
        "$npr": "\u2280",
        "$nprcue": "\u22e0",
        "$npre": "\u2aaf\u0338",
        "$nprec": "\u2280",
        "$npreceq": "\u2aaf\u0338",
        "$nrArr": "\u21cf",
        "$nrarr": "\u219b",
        "$nrarrc": "\u2933\u0338",
        "$nrarrw": "\u219d\u0338",
        "$nrightarrow": "\u219b",
        "$nrtri": "\u22eb",
        "$nrtrie": "\u22ed",
        "$nsc": "\u2281",
        "$nsccue": "\u22e1",
        "$nsce": "\u2ab0\u0338",
        "$nscr": "\ud835\udcc3",
        "$nshortmid": "\u2224",
        "$nshortparallel": "\u2226",
        "$nsim": "\u2241",
        "$nsime": "\u2244",
        "$nsimeq": "\u2244",
        "$nsmid": "\u2224",
        "$nspar": "\u2226",
        "$nsqsube": "\u22e2",
        "$nsqsupe": "\u22e3",
        "$nsub": "\u2284",
        "$nsubE": "\u2ac5\u0338",
        "$nsube": "\u2288",
        "$nsubset": "\u2282\u20d2",
        "$nsubseteq": "\u2288",
        "$nsubseteqq": "\u2ac5\u0338",
        "$nsucc": "\u2281",
        "$nsucceq": "\u2ab0\u0338",
        "$nsup": "\u2285",
        "$nsupE": "\u2ac6\u0338",
        "$nsupe": "\u2289",
        "$nsupset": "\u2283\u20d2",
        "$nsupseteq": "\u2289",
        "$nsupseteqq": "\u2ac6\u0338",
        "$ntgl": "\u2279",
        "$ntilde": "\u00f1",
        "$ntlg": "\u2278",
        "$ntriangleleft": "\u22ea",
        "$ntrianglelefteq": "\u22ec",
        "$ntriangleright": "\u22eb",
        "$ntrianglerighteq": "\u22ed",
        "$nu": "\u03bd",
        "$num": "#",
        "$numero": "\u2116",
        "$numsp": "\u2007",
        "$nvDash": "\u22ad",
        "$nvHarr": "\u2904",
        "$nvap": "\u224d\u20d2",
        "$nvdash": "\u22ac",
        "$nvge": "\u2265\u20d2",
        "$nvgt": ">\u20d2",
        "$nvinfin": "\u29de",
        "$nvlArr": "\u2902",
        "$nvle": "\u2264\u20d2",
        "$nvlt": "<\u20d2",
        "$nvltrie": "\u22b4\u20d2",
        "$nvrArr": "\u2903",
        "$nvrtrie": "\u22b5\u20d2",
        "$nvsim": "\u223c\u20d2",
        "$nwArr": "\u21d6",
        "$nwarhk": "\u2923",
        "$nwarr": "\u2196",
        "$nwarrow": "\u2196",
        "$nwnear": "\u2927",
        "$oS": "\u24c8",
        "$oacute": "\u00f3",
        "$oast": "\u229b",
        "$ocir": "\u229a",
        "$ocirc": "\u00f4",
        "$ocy": "\u043e",
        "$odash": "\u229d",
        "$odblac": "\u0151",
        "$odiv": "\u2a38",
        "$odot": "\u2299",
        "$odsold": "\u29bc",
        "$oelig": "\u0153",
        "$ofcir": "\u29bf",
        "$ofr": "\ud835\udd2c",
        "$ogon": "\u02db",
        "$ograve": "\u00f2",
        "$ogt": "\u29c1",
        "$ohbar": "\u29b5",
        "$ohm": "\u03a9",
        "$oint": "\u222e",
        "$olarr": "\u21ba",
        "$olcir": "\u29be",
        "$olcross": "\u29bb",
        "$oline": "\u203e",
        "$olt": "\u29c0",
        "$omacr": "\u014d",
        "$omega": "\u03c9",
        "$omicron": "\u03bf",
        "$omid": "\u29b6",
        "$ominus": "\u2296",
        "$oopf": "\ud835\udd60",
        "$opar": "\u29b7",
        "$operp": "\u29b9",
        "$oplus": "\u2295",
        "$or": "\u2228",
        "$orarr": "\u21bb",
        "$ord": "\u2a5d",
        "$order": "\u2134",
        "$orderof": "\u2134",
        "$ordf": "\u00aa",
        "$ordm": "\u00ba",
        "$origof": "\u22b6",
        "$oror": "\u2a56",
        "$orslope": "\u2a57",
        "$orv": "\u2a5b",
        "$oscr": "\u2134",
        "$oslash": "\u00f8",
        "$osol": "\u2298",
        "$otilde": "\u00f5",
        "$otimes": "\u2297",
        "$otimesas": "\u2a36",
        "$ouml": "\u00f6",
        "$ovbar": "\u233d",
        "$par": "\u2225",
        "$para": "\u00b6",
        "$parallel": "\u2225",
        "$parsim": "\u2af3",
        "$parsl": "\u2afd",
        "$part": "\u2202",
        "$pcy": "\u043f",
        "$percnt": "%",
        "$period": ".",
        "$permil": "\u2030",
        "$perp": "\u22a5",
        "$pertenk": "\u2031",
        "$pfr": "\ud835\udd2d",
        "$phi": "\u03c6",
        "$phiv": "\u03d5",
        "$phmmat": "\u2133",
        "$phone": "\u260e",
        "$pi": "\u03c0",
        "$pitchfork": "\u22d4",
        "$piv": "\u03d6",
        "$planck": "\u210f",
        "$planckh": "\u210e",
        "$plankv": "\u210f",
        "$plus": "+",
        "$plusacir": "\u2a23",
        "$plusb": "\u229e",
        "$pluscir": "\u2a22",
        "$plusdo": "\u2214",
        "$plusdu": "\u2a25",
        "$pluse": "\u2a72",
        "$plusmn": "\u00b1",
        "$plussim": "\u2a26",
        "$plustwo": "\u2a27",
        "$pm": "\u00b1",
        "$pointint": "\u2a15",
        "$popf": "\ud835\udd61",
        "$pound": "\u00a3",
        "$pr": "\u227a",
        "$prE": "\u2ab3",
        "$prap": "\u2ab7",
        "$prcue": "\u227c",
        "$pre": "\u2aaf",
        "$prec": "\u227a",
        "$precapprox": "\u2ab7",
        "$preccurlyeq": "\u227c",
        "$preceq": "\u2aaf",
        "$precnapprox": "\u2ab9",
        "$precneqq": "\u2ab5",
        "$precnsim": "\u22e8",
        "$precsim": "\u227e",
        "$prime": "\u2032",
        "$primes": "\u2119",
        "$prnE": "\u2ab5",
        "$prnap": "\u2ab9",
        "$prnsim": "\u22e8",
        "$prod": "\u220f",
        "$profalar": "\u232e",
        "$profline": "\u2312",
        "$profsurf": "\u2313",
        "$prop": "\u221d",
        "$propto": "\u221d",
        "$prsim": "\u227e",
        "$prurel": "\u22b0",
        "$pscr": "\ud835\udcc5",
        "$psi": "\u03c8",
        "$puncsp": "\u2008",
        "$qfr": "\ud835\udd2e",
        "$qint": "\u2a0c",
        "$qopf": "\ud835\udd62",
        "$qprime": "\u2057",
        "$qscr": "\ud835\udcc6",
        "$quaternions": "\u210d",
        "$quatint": "\u2a16",
        "$quest": "?",
        "$questeq": "\u225f",
        "$quot": "\"",
        "$rAarr": "\u21db",
        "$rArr": "\u21d2",
        "$rAtail": "\u291c",
        "$rBarr": "\u290f",
        "$rHar": "\u2964",
        "$race": "\u223d\u0331",
        "$racute": "\u0155",
        "$radic": "\u221a",
        "$raemptyv": "\u29b3",
        "$rang": "\u27e9",
        "$rangd": "\u2992",
        "$range": "\u29a5",
        "$rangle": "\u27e9",
        "$raquo": "\u00bb",
        "$rarr": "\u2192",
        "$rarrap": "\u2975",
        "$rarrb": "\u21e5",
        "$rarrbfs": "\u2920",
        "$rarrc": "\u2933",
        "$rarrfs": "\u291e",
        "$rarrhk": "\u21aa",
        "$rarrlp": "\u21ac",
        "$rarrpl": "\u2945",
        "$rarrsim": "\u2974",
        "$rarrtl": "\u21a3",
        "$rarrw": "\u219d",
        "$ratail": "\u291a",
        "$ratio": "\u2236",
        "$rationals": "\u211a",
        "$rbarr": "\u290d",
        "$rbbrk": "\u2773",
        "$rbrace": "}",
        "$rbrack": "]",
        "$rbrke": "\u298c",
        "$rbrksld": "\u298e",
        "$rbrkslu": "\u2990",
        "$rcaron": "\u0159",
        "$rcedil": "\u0157",
        "$rceil": "\u2309",
        "$rcub": "}",
        "$rcy": "\u0440",
        "$rdca": "\u2937",
        "$rdldhar": "\u2969",
        "$rdquo": "\u201d",
        "$rdquor": "\u201d",
        "$rdsh": "\u21b3",
        "$real": "\u211c",
        "$realine": "\u211b",
        "$realpart": "\u211c",
        "$reals": "\u211d",
        "$rect": "\u25ad",
        "$reg": "\u00ae",
        "$rfisht": "\u297d",
        "$rfloor": "\u230b",
        "$rfr": "\ud835\udd2f",
        "$rhard": "\u21c1",
        "$rharu": "\u21c0",
        "$rharul": "\u296c",
        "$rho": "\u03c1",
        "$rhov": "\u03f1",
        "$rightarrow": "\u2192",
        "$rightarrowtail": "\u21a3",
        "$rightharpoondown": "\u21c1",
        "$rightharpoonup": "\u21c0",
        "$rightleftarrows": "\u21c4",
        "$rightleftharpoons": "\u21cc",
        "$rightrightarrows": "\u21c9",
        "$rightsquigarrow": "\u219d",
        "$rightthreetimes": "\u22cc",
        "$ring": "\u02da",
        "$risingdotseq": "\u2253",
        "$rlarr": "\u21c4",
        "$rlhar": "\u21cc",
        "$rlm": "\u200f",
        "$rmoust": "\u23b1",
        "$rmoustache": "\u23b1",
        "$rnmid": "\u2aee",
        "$roang": "\u27ed",
        "$roarr": "\u21fe",
        "$robrk": "\u27e7",
        "$ropar": "\u2986",
        "$ropf": "\ud835\udd63",
        "$roplus": "\u2a2e",
        "$rotimes": "\u2a35",
        "$rpar": ")",
        "$rpargt": "\u2994",
        "$rppolint": "\u2a12",
        "$rrarr": "\u21c9",
        "$rsaquo": "\u203a",
        "$rscr": "\ud835\udcc7",
        "$rsh": "\u21b1",
        "$rsqb": "]",
        "$rsquo": "\u2019",
        "$rsquor": "\u2019",
        "$rthree": "\u22cc",
        "$rtimes": "\u22ca",
        "$rtri": "\u25b9",
        "$rtrie": "\u22b5",
        "$rtrif": "\u25b8",
        "$rtriltri": "\u29ce",
        "$ruluhar": "\u2968",
        "$rx": "\u211e",
        "$sacute": "\u015b",
        "$sbquo": "\u201a",
        "$sc": "\u227b",
        "$scE": "\u2ab4",
        "$scap": "\u2ab8",
        "$scaron": "\u0161",
        "$sccue": "\u227d",
        "$sce": "\u2ab0",
        "$scedil": "\u015f",
        "$scirc": "\u015d",
        "$scnE": "\u2ab6",
        "$scnap": "\u2aba",
        "$scnsim": "\u22e9",
        "$scpolint": "\u2a13",
        "$scsim": "\u227f",
        "$scy": "\u0441",
        "$sdot": "\u22c5",
        "$sdotb": "\u22a1",
        "$sdote": "\u2a66",
        "$seArr": "\u21d8",
        "$searhk": "\u2925",
        "$searr": "\u2198",
        "$searrow": "\u2198",
        "$sect": "\u00a7",
        "$semi": ";",
        "$seswar": "\u2929",
        "$setminus": "\u2216",
        "$setmn": "\u2216",
        "$sext": "\u2736",
        "$sfr": "\ud835\udd30",
        "$sfrown": "\u2322",
        "$sharp": "\u266f",
        "$shchcy": "\u0449",
        "$shcy": "\u0448",
        "$shortmid": "\u2223",
        "$shortparallel": "\u2225",
        "$shy": "\u00ad",
        "$sigma": "\u03c3",
        "$sigmaf": "\u03c2",
        "$sigmav": "\u03c2",
        "$sim": "\u223c",
        "$simdot": "\u2a6a",
        "$sime": "\u2243",
        "$simeq": "\u2243",
        "$simg": "\u2a9e",
        "$simgE": "\u2aa0",
        "$siml": "\u2a9d",
        "$simlE": "\u2a9f",
        "$simne": "\u2246",
        "$simplus": "\u2a24",
        "$simrarr": "\u2972",
        "$slarr": "\u2190",
        "$smallsetminus": "\u2216",
        "$smashp": "\u2a33",
        "$smeparsl": "\u29e4",
        "$smid": "\u2223",
        "$smile": "\u2323",
        "$smt": "\u2aaa",
        "$smte": "\u2aac",
        "$smtes": "\u2aac\ufe00",
        "$softcy": "\u044c",
        "$sol": "/",
        "$solb": "\u29c4",
        "$solbar": "\u233f",
        "$sopf": "\ud835\udd64",
        "$spades": "\u2660",
        "$spadesuit": "\u2660",
        "$spar": "\u2225",
        "$sqcap": "\u2293",
        "$sqcaps": "\u2293\ufe00",
        "$sqcup": "\u2294",
        "$sqcups": "\u2294\ufe00",
        "$sqsub": "\u228f",
        "$sqsube": "\u2291",
        "$sqsubset": "\u228f",
        "$sqsubseteq": "\u2291",
        "$sqsup": "\u2290",
        "$sqsupe": "\u2292",
        "$sqsupset": "\u2290",
        "$sqsupseteq": "\u2292",
        "$squ": "\u25a1",
        "$square": "\u25a1",
        "$squarf": "\u25aa",
        "$squf": "\u25aa",
        "$srarr": "\u2192",
        "$sscr": "\ud835\udcc8",
        "$ssetmn": "\u2216",
        "$ssmile": "\u2323",
        "$sstarf": "\u22c6",
        "$star": "\u2606",
        "$starf": "\u2605",
        "$straightepsilon": "\u03f5",
        "$straightphi": "\u03d5",
        "$strns": "\u00af",
        "$sub": "\u2282",
        "$subE": "\u2ac5",
        "$subdot": "\u2abd",
        "$sube": "\u2286",
        "$subedot": "\u2ac3",
        "$submult": "\u2ac1",
        "$subnE": "\u2acb",
        "$subne": "\u228a",
        "$subplus": "\u2abf",
        "$subrarr": "\u2979",
        "$subset": "\u2282",
        "$subseteq": "\u2286",
        "$subseteqq": "\u2ac5",
        "$subsetneq": "\u228a",
        "$subsetneqq": "\u2acb",
        "$subsim": "\u2ac7",
        "$subsub": "\u2ad5",
        "$subsup": "\u2ad3",
        "$succ": "\u227b",
        "$succapprox": "\u2ab8",
        "$succcurlyeq": "\u227d",
        "$succeq": "\u2ab0",
        "$succnapprox": "\u2aba",
        "$succneqq": "\u2ab6",
        "$succnsim": "\u22e9",
        "$succsim": "\u227f",
        "$sum": "\u2211",
        "$sung": "\u266a",
        "$sup": "\u2283",
        "$sup1": "\u00b9",
        "$sup2": "\u00b2",
        "$sup3": "\u00b3",
        "$supE": "\u2ac6",
        "$supdot": "\u2abe",
        "$supdsub": "\u2ad8",
        "$supe": "\u2287",
        "$supedot": "\u2ac4",
        "$suphsol": "\u27c9",
        "$suphsub": "\u2ad7",
        "$suplarr": "\u297b",
        "$supmult": "\u2ac2",
        "$supnE": "\u2acc",
        "$supne": "\u228b",
        "$supplus": "\u2ac0",
        "$supset": "\u2283",
        "$supseteq": "\u2287",
        "$supseteqq": "\u2ac6",
        "$supsetneq": "\u228b",
        "$supsetneqq": "\u2acc",
        "$supsim": "\u2ac8",
        "$supsub": "\u2ad4",
        "$supsup": "\u2ad6",
        "$swArr": "\u21d9",
        "$swarhk": "\u2926",
        "$swarr": "\u2199",
        "$swarrow": "\u2199",
        "$swnwar": "\u292a",
        "$szlig": "\u00df",
        "$target": "\u2316",
        "$tau": "\u03c4",
        "$tbrk": "\u23b4",
        "$tcaron": "\u0165",
        "$tcedil": "\u0163",
        "$tcy": "\u0442",
        "$tdot": "\u20db",
        "$telrec": "\u2315",
        "$tfr": "\ud835\udd31",
        "$there4": "\u2234",
        "$therefore": "\u2234",
        "$theta": "\u03b8",
        "$thetasym": "\u03d1",
        "$thetav": "\u03d1",
        "$thickapprox": "\u2248",
        "$thicksim": "\u223c",
        "$thinsp": "\u2009",
        "$thkap": "\u2248",
        "$thksim": "\u223c",
        "$thorn": "\u00fe",
        "$tilde": "\u02dc",
        "$times": "\u00d7",
        "$timesb": "\u22a0",
        "$timesbar": "\u2a31",
        "$timesd": "\u2a30",
        "$tint": "\u222d",
        "$toea": "\u2928",
        "$top": "\u22a4",
        "$topbot": "\u2336",
        "$topcir": "\u2af1",
        "$topf": "\ud835\udd65",
        "$topfork": "\u2ada",
        "$tosa": "\u2929",
        "$tprime": "\u2034",
        "$trade": "\u2122",
        "$triangle": "\u25b5",
        "$triangledown": "\u25bf",
        "$triangleleft": "\u25c3",
        "$trianglelefteq": "\u22b4",
        "$triangleq": "\u225c",
        "$triangleright": "\u25b9",
        "$trianglerighteq": "\u22b5",
        "$tridot": "\u25ec",
        "$trie": "\u225c",
        "$triminus": "\u2a3a",
        "$triplus": "\u2a39",
        "$trisb": "\u29cd",
        "$tritime": "\u2a3b",
        "$trpezium": "\u23e2",
        "$tscr": "\ud835\udcc9",
        "$tscy": "\u0446",
        "$tshcy": "\u045b",
        "$tstrok": "\u0167",
        "$twixt": "\u226c",
        "$twoheadleftarrow": "\u219e",
        "$twoheadrightarrow": "\u21a0",
        "$uArr": "\u21d1",
        "$uHar": "\u2963",
        "$uacute": "\u00fa",
        "$uarr": "\u2191",
        "$ubrcy": "\u045e",
        "$ubreve": "\u016d",
        "$ucirc": "\u00fb",
        "$ucy": "\u0443",
        "$udarr": "\u21c5",
        "$udblac": "\u0171",
        "$udhar": "\u296e",
        "$ufisht": "\u297e",
        "$ufr": "\ud835\udd32",
        "$ugrave": "\u00f9",
        "$uharl": "\u21bf",
        "$uharr": "\u21be",
        "$uhblk": "\u2580",
        "$ulcorn": "\u231c",
        "$ulcorner": "\u231c",
        "$ulcrop": "\u230f",
        "$ultri": "\u25f8",
        "$umacr": "\u016b",
        "$uml": "\u00a8",
        "$uogon": "\u0173",
        "$uopf": "\ud835\udd66",
        "$uparrow": "\u2191",
        "$updownarrow": "\u2195",
        "$upharpoonleft": "\u21bf",
        "$upharpoonright": "\u21be",
        "$uplus": "\u228e",
        "$upsi": "\u03c5",
        "$upsih": "\u03d2",
        "$upsilon": "\u03c5",
        "$upuparrows": "\u21c8",
        "$urcorn": "\u231d",
        "$urcorner": "\u231d",
        "$urcrop": "\u230e",
        "$uring": "\u016f",
        "$urtri": "\u25f9",
        "$uscr": "\ud835\udcca",
        "$utdot": "\u22f0",
        "$utilde": "\u0169",
        "$utri": "\u25b5",
        "$utrif": "\u25b4",
        "$uuarr": "\u21c8",
        "$uuml": "\u00fc",
        "$uwangle": "\u29a7",
        "$vArr": "\u21d5",
        "$vBar": "\u2ae8",
        "$vBarv": "\u2ae9",
        "$vDash": "\u22a8",
        "$vangrt": "\u299c",
        "$varepsilon": "\u03f5",
        "$varkappa": "\u03f0",
        "$varnothing": "\u2205",
        "$varphi": "\u03d5",
        "$varpi": "\u03d6",
        "$varpropto": "\u221d",
        "$varr": "\u2195",
        "$varrho": "\u03f1",
        "$varsigma": "\u03c2",
        "$varsubsetneq": "\u228a\ufe00",
        "$varsubsetneqq": "\u2acb\ufe00",
        "$varsupsetneq": "\u228b\ufe00",
        "$varsupsetneqq": "\u2acc\ufe00",
        "$vartheta": "\u03d1",
        "$vartriangleleft": "\u22b2",
        "$vartriangleright": "\u22b3",
        "$vcy": "\u0432",
        "$vdash": "\u22a2",
        "$vee": "\u2228",
        "$veebar": "\u22bb",
        "$veeeq": "\u225a",
        "$vellip": "\u22ee",
        "$verbar": "|",
        "$vert": "|",
        "$vfr": "\ud835\udd33",
        "$vltri": "\u22b2",
        "$vnsub": "\u2282\u20d2",
        "$vnsup": "\u2283\u20d2",
        "$vopf": "\ud835\udd67",
        "$vprop": "\u221d",
        "$vrtri": "\u22b3",
        "$vscr": "\ud835\udccb",
        "$vsubnE": "\u2acb\ufe00",
        "$vsubne": "\u228a\ufe00",
        "$vsupnE": "\u2acc\ufe00",
        "$vsupne": "\u228b\ufe00",
        "$vzigzag": "\u299a",
        "$wcirc": "\u0175",
        "$wedbar": "\u2a5f",
        "$wedge": "\u2227",
        "$wedgeq": "\u2259",
        "$weierp": "\u2118",
        "$wfr": "\ud835\udd34",
        "$wopf": "\ud835\udd68",
        "$wp": "\u2118",
        "$wr": "\u2240",
        "$wreath": "\u2240",
        "$wscr": "\ud835\udccc",
        "$xcap": "\u22c2",
        "$xcirc": "\u25ef",
        "$xcup": "\u22c3",
        "$xdtri": "\u25bd",
        "$xfr": "\ud835\udd35",
        "$xhArr": "\u27fa",
        "$xharr": "\u27f7",
        "$xi": "\u03be",
        "$xlArr": "\u27f8",
        "$xlarr": "\u27f5",
        "$xmap": "\u27fc",
        "$xnis": "\u22fb",
        "$xodot": "\u2a00",
        "$xopf": "\ud835\udd69",
        "$xoplus": "\u2a01",
        "$xotime": "\u2a02",
        "$xrArr": "\u27f9",
        "$xrarr": "\u27f6",
        "$xscr": "\ud835\udccd",
        "$xsqcup": "\u2a06",
        "$xuplus": "\u2a04",
        "$xutri": "\u25b3",
        "$xvee": "\u22c1",
        "$xwedge": "\u22c0",
        "$yacute": "\u00fd",
        "$yacy": "\u044f",
        "$ycirc": "\u0177",
        "$ycy": "\u044b",
        "$yen": "\u00a5",
        "$yfr": "\ud835\udd36",
        "$yicy": "\u0457",
        "$yopf": "\ud835\udd6a",
        "$yscr": "\ud835\udcce",
        "$yucy": "\u044e",
        "$yuml": "\u00ff",
        "$zacute": "\u017a",
        "$zcaron": "\u017e",
        "$zcy": "\u0437",
        "$zdot": "\u017c",
        "$zeetrf": "\u2128",
        "$zeta": "\u03b6",
        "$zfr": "\ud835\udd37",
        "$zhcy": "\u0436",
        "$zigrarr": "\u21dd",
        "$zopf": "\ud835\udd6b",
        "$zscr": "\ud835\udccf",
        "$zwj": "\u200d",
        "$zwnj": "\u200c"
    };

    function parseXMLMathML(xml, buildTree) {
        var MAX_INPUT = 8 * 1024 * 1024;
        var MAX_DEPTH = 256;
        var MAX_NODES = 100000;
        var XML_NS = "http://www.w3.org/XML/1998/namespace";
        var XMLNS_NS = "http://www.w3.org/2000/xmlns/";
        var pos = 0;
        var count = 0;
        var currentPath = "/";
        var notes = [];
        var own = Object.prototype.hasOwnProperty;

        function has(object, key) {
            return own.call(object, key);
        }

        function fail(code, message, offset, path) {
            var at = typeof offset === "number" ? offset : pos;
            var error = new Error(code + ": " + message + " (offset " + at + ")");
            error.mtXmlCode = code;
            error.mtXmlPath = path || currentPath || "/";
            error.mtXmlOffset = at;
            throw error;
        }

        function reserveNode(offset) {
            count++;
            if (count > MAX_NODES) {
                fail("XML_NODE_LIMIT", "More than " + MAX_NODES + " elements, attributes, or text nodes", offset);
            }
        }

        function isSpace(ch) {
            return ch === " " || ch === "\t" || ch === "\r" || ch === "\n";
        }

        function skipSpace() {
            var start = pos;
            while (pos < xml.length && isSpace(xml.charAt(pos))) pos++;
            return pos !== start;
        }

        function starts(value) {
            return xml.substr(pos, value.length) === value;
        }

        function pointAt(value, at, sourceOffset) {
            var first = value.charCodeAt(at);
            if (first >= 0xD800 && first <= 0xDBFF) {
                var second = value.charCodeAt(at + 1);
                if (!(second >= 0xDC00 && second <= 0xDFFF)) {
                    fail("XML_CHARACTER", "Unpaired high surrogate", sourceOffset + at);
                }
                return { value: 0x10000 + (first - 0xD800) * 1024 + second - 0xDC00, length: 2 };
            }
            if (first >= 0xDC00 && first <= 0xDFFF) {
                fail("XML_CHARACTER", "Unpaired low surrogate", sourceOffset + at);
            }
            return { value: first, length: 1 };
        }

        function isXMLCharacter(cp) {
            return cp === 9 || cp === 10 || cp === 13 ||
                (cp >= 0x20 && cp <= 0xD7FF) ||
                (cp >= 0xE000 && cp <= 0xFFFD) ||
                (cp >= 0x10000 && cp <= 0x10FFFF);
        }

        function validateCharacters(value, sourceOffset) {
            var at = 0;
            while (at < value.length) {
                var cp = pointAt(value, at, sourceOffset);
                if (!isXMLCharacter(cp.value)) {
                    fail("XML_CHARACTER", "Character is not permitted by XML 1.0", sourceOffset + at);
                }
                at += cp.length;
            }
        }

        function fromPoint(cp, sourceOffset) {
            if (!isXMLCharacter(cp)) {
                fail("XML_CHARACTER_REFERENCE", "Numeric reference is not a permitted XML 1.0 character", sourceOffset);
            }
            if (cp <= 0xFFFF) return String.fromCharCode(cp);
            cp -= 0x10000;
            return String.fromCharCode(0xD800 + Math.floor(cp / 1024), 0xDC00 + (cp % 1024));
        }

        function isNameStart(cp) {
            return cp === 58 || cp === 95 || (cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122) ||
                (cp >= 0xC0 && cp <= 0xD6) || (cp >= 0xD8 && cp <= 0xF6) ||
                (cp >= 0xF8 && cp <= 0x2FF) || (cp >= 0x370 && cp <= 0x37D) ||
                (cp >= 0x37F && cp <= 0x1FFF) || (cp >= 0x200C && cp <= 0x200D) ||
                (cp >= 0x2070 && cp <= 0x218F) || (cp >= 0x2C00 && cp <= 0x2FEF) ||
                (cp >= 0x3001 && cp <= 0xD7FF) || (cp >= 0xF900 && cp <= 0xFDCF) ||
                (cp >= 0xFDF0 && cp <= 0xFFFD) || (cp >= 0x10000 && cp <= 0xEFFFF);
        }

        function isNamePart(cp) {
            return isNameStart(cp) || cp === 45 || cp === 46 || (cp >= 48 && cp <= 57) || cp === 0xB7 ||
                (cp >= 0x300 && cp <= 0x36F) || (cp >= 0x203F && cp <= 0x2040);
        }

        function isNameString(value, sourceOffset) {
            if (value === "") return false;
            var at = 0;
            var cp = pointAt(value, at, sourceOffset);
            if (!isNameStart(cp.value)) return false;
            at += cp.length;
            while (at < value.length) {
                cp = pointAt(value, at, sourceOffset);
                if (!isNamePart(cp.value)) return false;
                at += cp.length;
            }
            return true;
        }

        function readName() {
            var begin = pos;
            if (pos >= xml.length) fail("XML_NAME", "Expected an XML name", begin);
            var cp = pointAt(xml, pos, 0);
            if (!isNameStart(cp.value)) fail("XML_NAME", "Expected an XML name", begin);
            pos += cp.length;
            while (pos < xml.length) {
                cp = pointAt(xml, pos, 0);
                if (!isNamePart(cp.value)) break;
                pos += cp.length;
            }
            return xml.substring(begin, pos);
        }

        function splitQName(qname, offset) {
            var colon = qname.indexOf(":");
            if (colon < 0) return { prefix: "", name: qname };
            if (colon === 0 || colon === qname.length - 1 || qname.indexOf(":", colon + 1) >= 0) {
                fail("XML_QNAME", "Invalid qualified name " + qname, offset);
            }
            var local = qname.substring(colon + 1);
            var first = pointAt(local, 0, offset + colon + 1);
            if (!isNameStart(first.value) || first.value === 58) {
                fail("XML_QNAME", "Invalid local name in " + qname, offset);
            }
            return { prefix: qname.substring(0, colon), name: local };
        }

        function normalizeLiteral(value, attribute) {
            // Normalize only literal source characters. Keep the original input
            // and offsets intact, and do not alter numeric character references.
            value = value.replace(/\r\n?/g, "\n");
            return attribute ? value.replace(/[\t\n]/g, " ") : value;
        }

        function decodeEntities(value, sourceOffset, attribute) {
            var parts = [];
            var begin = 0;
            var at = 0;
            while (at < value.length) {
                if (value.charAt(at) !== "&") {
                    at++;
                    continue;
                }
                if (at > begin) {
                    var literal = value.substring(begin, at);
                    validateCharacters(literal, sourceOffset + begin);
                    parts.push(normalizeLiteral(literal, attribute));
                }
                var end = value.indexOf(";", at + 1);
                if (end < 0) fail("XML_ENTITY", "Unterminated entity reference", sourceOffset + at);
                var entity = value.substring(at + 1, end);
                var decoded;
                if (/^#x[0-9A-Fa-f]+$/.test(entity)) {
                    decoded = fromPoint(parseInt(entity.substring(2), 16), sourceOffset + at);
                } else if (/^#[0-9]+$/.test(entity)) {
                    decoded = fromPoint(parseInt(entity.substring(1), 10), sourceOffset + at);
                } else if (entity === "lt") {
                    decoded = "<";
                } else if (entity === "gt") {
                    decoded = ">";
                } else if (entity === "amp") {
                    decoded = "&";
                } else if (entity === "quot") {
                    decoded = '"';
                } else if (entity === "apos") {
                    decoded = "'";
                } else {
                    if (!isNameString(entity, sourceOffset + at + 1)) {
                        fail("XML_ENTITY", "Invalid entity reference &" + entity + ";", sourceOffset + at);
                    }
                    if (typeof MT_ENTITIES === "undefined" || !MT_ENTITIES || !has(MT_ENTITIES, "$" + entity)) {
                        fail("XML_ENTITY", "Unknown entity reference &" + entity + ";", sourceOffset + at);
                    }
                    decoded = MT_ENTITIES["$" + entity];
                    if (typeof decoded !== "string") {
                        fail("XML_ENTITY_TABLE", "Entity mapping is not a string: " + entity, sourceOffset + at);
                    }
                    validateCharacters(decoded, sourceOffset + at);
                    if (attribute) decoded = decoded.replace(/[\t\r\n]/g, " ");
                }
                parts.push(decoded);
                at = end + 1;
                begin = at;
            }
            if (begin < value.length) {
                var tail = value.substring(begin);
                validateCharacters(tail, sourceOffset + begin);
                parts.push(normalizeLiteral(tail, attribute));
            }
            return parts.join("");
        }

        function readQuoted(decode, forbidLess) {
            var quote = xml.charAt(pos);
            if (quote !== '"' && quote !== "'") fail("XML_ATTRIBUTE", "Expected a quoted value");
            pos++;
            var begin = pos;
            var end = xml.indexOf(quote, begin);
            if (end < 0) fail("XML_ATTRIBUTE", "Unterminated quoted value", begin - 1);
            var value = xml.substring(begin, end);
            var less = forbidLess ? value.indexOf("<") : -1;
            if (less >= 0) fail("XML_ATTRIBUTE", "Unescaped < in an attribute value", begin + less);
            pos = end + 1;
            if (decode) return decodeEntities(value, begin, true);
            validateCharacters(value, begin);
            return value;
        }

        function readComment() {
            var begin = pos;
            var end = xml.indexOf("-->", pos + 4);
            if (end < 0) fail("XML_COMMENT", "Unterminated comment", begin);
            var value = xml.substring(pos + 4, end);
            if (value.indexOf("--") >= 0 || value.charAt(value.length - 1) === "-") {
                fail("XML_COMMENT", "Double hyphen is not permitted inside a comment", begin);
            }
            validateCharacters(value, pos + 4);
            pos = end + 3;
        }

        function readXMLDeclaration(begin) {
            var fields = [];
            while (true) {
                var separated = skipSpace();
                if (starts("?>")) {
                    pos += 2;
                    break;
                }
                if (!separated) fail("XML_DECLARATION", "Expected whitespace before declaration attribute");
                var at = pos;
                var name = readName();
                skipSpace();
                if (xml.charAt(pos) !== "=") fail("XML_DECLARATION", "Expected = after " + name);
                pos++;
                skipSpace();
                var value = readQuoted(false, true);
                fields.push({ name: name, value: value, offset: at });
                if (fields.length > 3) fail("XML_DECLARATION", "Too many declaration attributes", at);
            }
            if (!fields.length || fields[0].name !== "version" || fields[0].value !== "1.0") {
                fail("XML_DECLARATION", "Only an XML 1.0 declaration is supported", begin);
            }
            var next = 1;
            if (next < fields.length && fields[next].name === "encoding") {
                if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(fields[next].value)) {
                    fail("XML_DECLARATION", "Invalid encoding name", fields[next].offset);
                }
                next++;
            }
            if (next < fields.length && fields[next].name === "standalone") {
                if (fields[next].value !== "yes" && fields[next].value !== "no") {
                    fail("XML_DECLARATION", "Invalid standalone value", fields[next].offset);
                }
                next++;
            }
            if (next !== fields.length) {
                fail("XML_DECLARATION", "Invalid, repeated, or out-of-order declaration attribute", fields[next].offset);
            }
        }

        function readPI(allowDeclaration) {
            var begin = pos;
            pos += 2;
            var target = readName();
            if (target.indexOf(":") >= 0) {
                fail("XML_PI", "A processing-instruction target must not contain a colon", begin + 2);
            }
            if (target.toLowerCase() === "xml") {
                if (!allowDeclaration || target !== "xml") {
                    fail("XML_DECLARATION", "XML declaration is permitted only at the beginning", begin);
                }
                readXMLDeclaration(begin);
                return;
            }
            if (!starts("?>") && !isSpace(xml.charAt(pos))) {
                fail("XML_PI", "Expected whitespace after processing-instruction target", pos);
            }
            var end = xml.indexOf("?>", pos);
            if (end < 0) fail("XML_PI", "Unterminated processing instruction", begin);
            validateCharacters(xml.substring(pos, end), pos);
            pos = end + 2;
        }

        function readDoctype() {
            var begin = pos;
            pos += 9;
            if (!skipSpace()) fail("XML_DOCTYPE", "Expected whitespace after DOCTYPE", begin);
            readName();
            var separated = skipSpace();
            if (starts("SYSTEM") || starts("PUBLIC")) {
                if (!separated) fail("XML_DOCTYPE", "Expected whitespace before external identifier");
                var kind = starts("SYSTEM") ? "SYSTEM" : "PUBLIC";
                pos += kind.length;
                if (!skipSpace()) fail("XML_DOCTYPE", "Expected whitespace after " + kind);
                var identifier = readQuoted(false, false);
                if (kind === "PUBLIC") {
                    if (!/^[ \r\nA-Za-z0-9\-'()+,.\/:=?;!*#@$_%]*$/.test(identifier)) {
                        fail("XML_DOCTYPE", "Invalid public identifier", begin);
                    }
                    if (!skipSpace()) fail("XML_DOCTYPE", "Expected a system identifier after PUBLIC identifier");
                    readQuoted(false, false);
                }
                notes.push("DOCTYPE external identifier ignored; no external resource was loaded.");
                skipSpace();
            }
            if (xml.charAt(pos) === "[") {
                pos++;
                while (true) {
                    skipSpace();
                    if (xml.charAt(pos) === "]") {
                        pos++;
                        break;
                    }
                    if (starts("<!--")) {
                        readComment();
                    } else if (starts("<?")) {
                        readPI(false);
                    } else if (starts("<!ENTITY") || xml.charAt(pos) === "%") {
                        fail("XML_DTD_ENTITY", "Internal and parameter entity declarations are not supported");
                    } else {
                        fail("XML_DTD_SUBSET", "Internal DTD declarations are not supported");
                    }
                }
                skipSpace();
            }
            if (xml.charAt(pos) !== ">") fail("XML_DOCTYPE", "Expected the end of DOCTYPE", pos);
            pos++;
        }

        function resolvePrefix(scope, prefix, offset) {
            var frame = scope;
            var key = "$" + prefix;
            while (frame) {
                if (has(frame.bindings, key)) return frame.bindings[key];
                frame = frame.parent;
            }
            if (prefix === "") return "";
            fail("XML_NAMESPACE", "Unbound namespace prefix " + prefix, offset);
        }

        function declareNamespace(scope, prefix, uri, offset) {
            if (prefix === "xmlns" || uri === XMLNS_NS) {
                fail("XML_NAMESPACE", "The xmlns namespace is reserved", offset);
            }
            if (prefix === "xml") {
                if (uri !== XML_NS) fail("XML_NAMESPACE", "The xml prefix has a fixed namespace", offset);
            } else if (uri === XML_NS) {
                fail("XML_NAMESPACE", "Only the xml prefix may bind the XML namespace", offset);
            }
            if (prefix !== "" && uri === "") {
                fail("XML_NAMESPACE", "A namespace prefix cannot be bound to an empty URI", offset);
            }
            scope.bindings["$" + prefix] = uri;
        }

        function readElement(parentScope, depth, parentPath, siblings) {
            if (depth > MAX_DEPTH) fail("XML_DEPTH_LIMIT", "Element nesting exceeds " + MAX_DEPTH);
            var begin = pos;
            reserveNode(begin);
            pos++;
            var raw = readName();
            var name = splitQName(raw, begin + 1);
            var siblingKey = "$" + raw;
            var ordinal = has(siblings, siblingKey) ? siblings[siblingKey] + 1 : 1;
            siblings[siblingKey] = ordinal;
            var path = parentPath + "/" + raw + "[" + ordinal + "]";
            currentPath = path;
            if (name.prefix === "xmlns") fail("XML_NAMESPACE", "xmlns cannot be an element prefix", begin, path);
            var attributes = [];
            var rawAttributes = {};
            var selfClosing = false;
            while (true) {
                var separated = skipSpace();
                if (starts("/>")) {
                    pos += 2;
                    selfClosing = true;
                    break;
                }
                if (xml.charAt(pos) === ">") {
                    pos++;
                    break;
                }
                if (!separated) fail("XML_ATTRIBUTE", "Expected whitespace before an attribute");
                var attrOffset = pos;
                var attrRaw = readName();
                var attrName = splitQName(attrRaw, attrOffset);
                if (has(rawAttributes, "$" + attrRaw)) {
                    fail("XML_DUPLICATE_ATTRIBUTE", "Repeated attribute " + attrRaw, attrOffset);
                }
                rawAttributes["$" + attrRaw] = true;
                reserveNode(attrOffset);
                skipSpace();
                if (xml.charAt(pos) !== "=") fail("XML_ATTRIBUTE", "Expected = after " + attrRaw);
                pos++;
                skipSpace();
                attributes.push({
                    qname: attrRaw,
                    name: attrName.name,
                    prefix: attrName.prefix,
                    value: readQuoted(true, true),
                    offset: attrOffset
                });
            }
            var scope = { bindings: {}, parent: parentScope };
            var i;
            for (i = 0; i < attributes.length; i++) {
                var declaration = attributes[i];
                if (declaration.qname === "xmlns") {
                    declareNamespace(scope, "", declaration.value, declaration.offset);
                } else if (declaration.prefix === "xmlns") {
                    declareNamespace(scope, declaration.name, declaration.value, declaration.offset);
                }
            }
            // Keep only the root's expanded name for validation.
            // Resolve every namespace in both modes.
            var elementNS = resolvePrefix(scope, name.prefix, begin);
            var node = null;
            if (buildTree) {
                node = {name: name.name, ns: elementNS, attributeList: [], children: []};
            } else if (depth === 1) {
                node = {name: name.name, ns: elementNS};
            }
            var expandedAttributes = {};
            for (i = 0; i < attributes.length; i++) {
                var attribute = attributes[i];
                var declarationAttribute = attribute.qname === "xmlns" || attribute.prefix === "xmlns";
                var attributeNS = declarationAttribute ? XMLNS_NS :
                    (attribute.prefix === "" ? "" : resolvePrefix(scope, attribute.prefix, attribute.offset));
                var expandedKey = "$" + attributeNS + "|" + attribute.name;
                if (has(expandedAttributes, expandedKey)) {
                    fail("XML_DUPLICATE_ATTRIBUTE", "Repeated expanded attribute name " + attribute.qname, attribute.offset);
                }
                expandedAttributes[expandedKey] = true;
                if (buildTree) {
                    node.attributeList.push({name: attribute.name, ns: attributeNS, value: attribute.value});
                }
                if (attribute.prefix === "xml" && attribute.name === "space" &&
                    attribute.value !== "preserve" && attribute.value !== "default") {
                    fail("XML_ATTRIBUTE", "Invalid xml:space value", attribute.offset);
                }
            }
            if (selfClosing) return node;
            var childCounts = {};

            function addText(value, offset) {
                if (value === "") return;
                reserveNode(offset);
                if (buildTree) node.children.push({name: "#text", text: value});
            }

            while (pos < xml.length) {
                currentPath = path;
                if (starts("</")) {
                    var closingOffset = pos;
                    pos += 2;
                    var closeName = readName();
                    splitQName(closeName, closingOffset + 2);
                    skipSpace();
                    if (xml.charAt(pos) !== ">") fail("XML_CLOSE_TAG", "Expected > after closing name " + closeName);
                    pos++;
                    if (closeName !== raw) {
                        fail("XML_TAG_MISMATCH", "Expected </" + raw + ">, found </" + closeName + ">", closingOffset);
                    }
                    return node;
                }
                if (starts("<!--")) {
                    readComment();
                } else if (starts("<?")) {
                    readPI(false);
                } else if (starts("<![CDATA[")) {
                    var cdataOffset = pos + 9;
                    var cdataEnd = xml.indexOf("]]>", cdataOffset);
                    if (cdataEnd < 0) fail("XML_CDATA", "Unterminated CDATA section", pos);
                    var cdata = xml.substring(cdataOffset, cdataEnd);
                    validateCharacters(cdata, cdataOffset);
                    addText(normalizeLiteral(cdata, false), cdataOffset);
                    pos = cdataEnd + 3;
                } else if (starts("<!")) {
                    fail("XML_DECLARATION", "Declaration is not permitted inside an element");
                } else if (xml.charAt(pos) === "<") {
                    var child = readElement(scope, depth + 1, path, childCounts);
                    if (buildTree) node.children.push(child);
                } else {
                    var textOffset = pos;
                    var textEnd = xml.indexOf("<", pos);
                    if (textEnd < 0) textEnd = xml.length;
                    var rawText = xml.substring(pos, textEnd);
                    var cdataClose = rawText.indexOf("]]>");
                    if (cdataClose >= 0) fail("XML_TEXT", "]]> is not permitted in ordinary text", pos + cdataClose);
                    addText(decodeEntities(rawText, textOffset), textOffset);
                    pos = textEnd;
                }
            }
            fail("XML_CLOSE_TAG", "Missing closing tag </" + raw + ">", begin, path);
        }

        try {
            if (typeof xml !== "string") fail("XML_INPUT", "Input must be a string", 0, "/");
            if (xml.length > MAX_INPUT) fail("XML_INPUT_LIMIT", "Input exceeds " + MAX_INPUT + " UTF-16 code units", 0, "/");
            if (xml.charCodeAt(0) === 0xFEFF) pos++;
            var initialPosition = pos;
            var doctypeSeen = false;
            while (pos < xml.length) {
                skipSpace();
                if (starts("<!--")) {
                    readComment();
                } else if (starts("<?")) {
                    readPI(pos === initialPosition);
                } else if (starts("<!DOCTYPE")) {
                    if (doctypeSeen) fail("XML_DOCTYPE", "Only one DOCTYPE is permitted");
                    readDoctype();
                    doctypeSeen = true;
                } else {
                    break;
                }
            }
            if (xml.charAt(pos) !== "<" || starts("</") || starts("<!")) {
                fail("XML_ROOT", "Expected one root element", pos, "/");
            }
            var initialScope = { bindings: { "$xml": XML_NS }, parent: null };
            var root = readElement(initialScope, 1, "", {});
            currentPath = "/";
            while (pos < xml.length) {
                skipSpace();
                if (starts("<!--")) {
                    readComment();
                } else if (starts("<?")) {
                    readPI(false);
                } else {
                    break;
                }
            }
            if (pos !== xml.length) fail("XML_TRAILING_CONTENT", "Unexpected content after the root element", pos, "/");
            return { ok: true, node: root, notes: notes };
        } catch (error) {
            if (error && error.mtXmlCode) {
                return { ok: false, code: error.mtXmlCode, reason: error.message,
                    path: error.mtXmlPath, offset: error.mtXmlOffset, notes: notes };
            }
            return {
                ok: false,
                code: "XML_INTERNAL_ERROR",
                reason: "XML_INTERNAL_ERROR: " + String(error),
                path: currentPath || "/",
                offset: pos,
                notes: notes
            };
        }
    }

    var mathNS = 'http://www.w3.org/1998/Math/MathML';
    var xmlnsNS = 'http://www.w3.org/2000/xmlns/';
    var xmlNS = 'http://www.w3.org/XML/1998/namespace';
    var tokenNames = /^(?:mi|mn|mo|mtext|ms|ci|cn|csymbol)$/;

    function error(message) {
        var result = Error('MathML: ' + message);
        result.mtCode = 'MATHML_SYNTAX';
        result.mtEnglish = result.message;
        throw result;
    }

    function readMathMLRoot(text, buildTree) {
        var parsed = parseXMLMathML(text, buildTree);
        if (!parsed.ok) error(parsed.reason);
        var root = parsed.node;
        if (root.name !== 'math' || (root.ns !== '' && root.ns !== mathNS))
            error('Expected a MathML math root.');
        return root;
    }

    function normalize(text) {
        var root = readMathMLRoot(text, true);
        var parts = [];

        function field(value) {
            value = String(value);
            parts.push(String(value.length) + ':' + value);
        }

        function visit(node, preserve, legacyMathML, dataXML) {
            var ns = legacyMathML && node.ns === '' ? mathNS : node.ns;
            dataXML = dataXML || ns !== mathNS || node.name === 'annotation' || node.name === 'annotation-xml';
            var attributes = [], i, attribute, children = node.children;
            var onlyText = true, textParts = [], child, pending = '', retainWhitespace;
            function flush() {
                if (pending !== '' && (retainWhitespace || !/^[ \t\r\n]*$/.test(pending))) {
                    parts.push('T'); field(pending);
                }
                pending = '';
            }
            for (i = 0; i < node.attributeList.length; i++) {
                attribute = node.attributeList[i];
                if (attribute.ns === xmlnsNS) continue;
                if (attribute.ns === xmlNS && attribute.name === 'space') {
                    preserve = attribute.value === 'preserve';
                }
                attributes.push(attribute);
            }
            attributes.sort(function (a, b) {
                if (a.ns < b.ns) return -1;
                if (a.ns > b.ns) return 1;
                return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
            });
            parts.push('E'); field(ns); field(node.name);
            parts.push('A' + attributes.length + ':');
            for (i = 0; i < attributes.length; i++) {
                field(attributes[i].ns); field(attributes[i].name); field(attributes[i].value);
            }
            for (i = 0; i < children.length; i++) {
                child = children[i];
                if (child.name !== '#text') { onlyText = false; break; }
                textParts.push(child.text);
            }
            if (onlyText) {
                pending = textParts.join('');
                if (!dataXML && !preserve && tokenNames.test(node.name)) {
                    // MathML 3, 2.1.7: collapse XML whitespace, never remove
                    // the remaining space between words or trim NBSPs.
                    pending = pending.replace(/[ \t\r\n]+/g, ' ').replace(/^ | $/g, '');
                } else if (!dataXML && !preserve && node.name !== 'cs' &&
                        /^[ \t\r\n]*$/.test(pending)) pending = '';
                if (pending !== '') { parts.push('T'); field(pending); }
            } else {
                retainWhitespace = preserve || dataXML || tokenNames.test(node.name) || node.name === 'cs';
                for (i = 0; i < children.length; i++) {
                    child = children[i];
                    if (child.name === '#text') pending += child.text;
                    else { flush(); visit(child, preserve, legacyMathML && !dataXML, dataXML); }
                }
                flush();
            }
            parts.push('X');
        }

        visit(root, false, root.ns === '', false);
        return parts.join('');
    }

    return {
        validate: function (text) { readMathMLRoot(text, false); },
        normalize: normalize,
        equals: function (a, b) { return normalize(a) === normalize(b); }
    };
}
// END GENERATED MATHML VALIDATOR

/* MathML container reader. ES3; no InDesign objects or external libraries. */
function MTMathMLLabelCore() {
    var MAX_XML = 8 * 1024 * 1024;
    var MAX_XML_BYTES = 3 * MAX_XML;
    var validator = MTFormulaLabelMathMLCompare();
    // The scanner sees raw bytes before decoding. Non-ASCII name units are
    // kept intact here and checked by the structural XML validator.
    var tagNames = ('math semantics annotation annotation-xml mrow mi mn mo mtext ms mspace ' +
        'msup msub msubsup munder mover munderover mmultiscripts mprescripts none ' +
        'mfrac msqrt mroot mstyle merror mpadded mphantom mfenced menclose ' +
        'mtable mtr mlabeledtr mtd maligngroup malignmark maction ' +
        'mstack mlongdiv msgroup msrow mscarries mscarry msline ' +
        'apply ci cn csymbol bvar condition degree domainofapplication interval list matrix ' +
        'matrixrow set vector piecewise piece otherwise lambda bind share').split(' ');
    var attributeNames = ('display xmlns id class style href mathvariant mathsize mathcolor mathbackground ' +
        'displaystyle scriptlevel scriptsizemultiplier scriptminsize infixlinebreakstyle ' +
        'form fence separator lspace rspace stretchy symmetric maxsize minsize largeop movablelimits ' +
        'accent accentunder linebreak lineleading linebreakstyle linebreakmultchar indentalign ' +
        'indentshift indenttarget indentalignfirst indentshiftfirst indentalignlast indentshiftlast ' +
        'width height depth linebreak bevelled linethickness numalign denomalign ' +
        'subscriptshift superscriptshift open close separators notation voffset ' +
        'align rowalign columnalign groupalign alignmentscope columnwidth rowspacing columnspacing ' +
        'rowlines columnlines frame framespacing equalrows equalcolumns side minlabelspacing ' +
        'rowspan columnspan edge actiontype selection encoding definitionURL cd name ' +
        'type base order closure lquote rquote position shift charalign stackalign ' +
        'longdivstyle location crossout length leftoverhang rightoverhang decimalpoint').split(' ');
    var tags = {}, attrs = {}, repairTagPatterns = null, i;
    for (i = 0; i < tagNames.length; i++) tags['$' + tagNames[i]] = true;
    for (i = 0; i < attributeNames.length; i++) attrs['$' + attributeNames[i]] = true;
    tagNames.sort(function (a, b) { return b.length - a.length; });

    function fail(message) { throw Error(message); }
    function bounds(data, at, size, what) {
        if (at < 0 || size < 0 || at + size > data.length)
            fail('Повреждён или обрезан ' + what + '.');
    }
    function u16(data, at) {
        bounds(data, at, 2, 'двоичный заголовок');
        return data.charCodeAt(at) + data.charCodeAt(at + 1) * 256;
    }
    function u32(data, at) {
        bounds(data, at, 4, 'двоичный заголовок');
        return data.charCodeAt(at) + data.charCodeAt(at + 1) * 256 +
            data.charCodeAt(at + 2) * 65536 + data.charCodeAt(at + 3) * 16777216;
    }
    function isSpace(ch) { return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n'; }
    function localName(name) { return name.substring(name.lastIndexOf(':') + 1); }
    function xmlChar(cp) {
        return cp === 9 || cp === 10 || cp === 13 || (cp >= 32 && cp <= 0xD7FF) ||
            (cp >= 0xE000 && cp <= 0xFFFD) || (cp >= 0x10000 && cp <= 0x10FFFF);
    }
    function checkCharacters(text) {
        for (var p = 0; p < text.length; p++) {
            var cp = text.charCodeAt(p);
            if (cp >= 0xD800 && cp <= 0xDBFF) {
                var low = text.charCodeAt(++p);
                if (!(low >= 0xDC00 && low <= 0xDFFF)) fail('Непарный суррогат Unicode в MathML.');
                cp = 0x10000 + (cp - 0xD800) * 1024 + low - 0xDC00;
            }
            if (!xmlChar(cp)) fail('Недопустимый символ XML в MathML (позиция ' + p + ').');
        }
    }
    function checkEntities(text) {
        var from = 0, at, end, name, cp;
        while ((at = text.indexOf('&', from)) >= 0) {
            end = text.indexOf(';', at + 1);
            if (end < 0) fail('Незавершённая XML-сущность в MathML.');
            name = text.substring(at + 1, end);
            if (/^#x[0-9A-Fa-f]+$/.test(name)) cp = parseInt(name.substring(2), 16);
            else if (/^#[0-9]+$/.test(name)) cp = parseInt(name.substring(1), 10);
            else {
                if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(name)) fail('Некорректная XML-сущность: &' + name + ';');
                cp = 32;
            }
            if (!xmlChar(cp)) fail('Недопустимый код символа в XML-сущности: &' + name + ';');
            from = end + 1;
        }
    }
    function strictUTF8(bytes) {
        if (!/[^\x00-\x7F]/.test(bytes)) return bytes;
        var out = [], p = 0, a, b, cp, count, minimum, j;
        while (p < bytes.length) {
            a = bytes.charCodeAt(p++);
            if (a < 128) { out.push(String.fromCharCode(a)); continue; }
            if (a >= 0xC2 && a <= 0xDF) { cp = a & 31; count = 1; minimum = 0x80; }
            else if (a >= 0xE0 && a <= 0xEF) { cp = a & 15; count = 2; minimum = 0x800; }
            else if (a >= 0xF0 && a <= 0xF4) { cp = a & 7; count = 3; minimum = 0x10000; }
            else fail('Некорректная UTF-8 кодировка MathML.');
            if (p + count > bytes.length) fail('Оборвана UTF-8 последовательность в MathML.');
            for (j = 0; j < count; j++) {
                b = bytes.charCodeAt(p++);
                if (b < 0x80 || b > 0xBF) fail('Некорректная UTF-8 последовательность в MathML.');
                cp = cp * 64 + (b & 63);
            }
            if (cp < minimum || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF))
                fail('Некорректный код Unicode в MathML.');
            if (cp <= 0xFFFF) out.push(String.fromCharCode(cp));
            else { cp -= 0x10000; out.push(String.fromCharCode(0xD800 + Math.floor(cp / 1024), 0xDC00 + cp % 1024)); }
        }
        return out.join('');
    }
    function utf16View(bytes, endian, offset) {
        var out = [], a, b;
        for (var p = offset; p + 1 < bytes.length; p += 2) {
            a = bytes.charCodeAt(p); b = bytes.charCodeAt(p + 1);
            out.push(String.fromCharCode(endian === 'le' ? a + b * 256 : a * 256 + b));
        }
        return out.join('');
    }
    function legacyDecode(bytes, encoding) {
        var cp1251 = '\u0402\u0403\u201A\u0453\u201E\u2026\u2020\u2021\u20AC\u2030\u0409\u2039\u040A\u040C\u040B\u040F' +
            '\u0452\u2018\u2019\u201C\u201D\u2022\u2013\u2014\uFFFD\u2122\u0459\u203A\u045A\u045C\u045B\u045F' +
            '\u00A0\u040E\u045E\u0408\u00A4\u0490\u00A6\u00A7\u0401\u00A9\u0404\u00AB\u00AC\u00AD\u00AE\u0407' +
            '\u00B0\u00B1\u0406\u0456\u0491\u00B5\u00B6\u00B7\u0451\u2116\u0454\u00BB\u0458\u0405\u0455\u0457';
        var cp1252 = '\u20AC\uFFFD\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\uFFFD\u017D\uFFFD' +
            '\uFFFD\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\uFFFD\u017E\u0178';
        var out = [], cp, ch;
        for (var p = 0; p < bytes.length; p++) {
            cp = bytes.charCodeAt(p);
            if (cp < 128 || (encoding === 'windows-1252' && cp >= 160)) ch = String.fromCharCode(cp);
            else if (encoding === 'windows-1251') ch = cp >= 192 ? String.fromCharCode(cp + 848) : cp1251.charAt(cp - 128);
            else ch = cp1252.charAt(cp - 128);
            if (ch === '\uFFFD') fail('Неопределённый байт кодировки ' + encoding + '.');
            out.push(ch);
        }
        return out.join('');
    }
    function decodeRoot(root, mode, declared, bom) {
        if (bom && bom !== mode) fail('BOM не совпадает с кодировкой MathML.');
        var enc = String(declared || '').toLowerCase().replace(/_/g, '-');
        var result;
        if (bom === 'bytes' && enc && enc !== 'utf-8' && enc !== 'utf8')
            fail('BOM UTF-8 противоречит объявленной кодировке MathML.');
        if (mode !== 'bytes') {
            if (enc && enc !== 'utf-16' && enc !== 'utf16' && enc !== 'utf-16' + mode && enc !== 'utf16' + mode)
                fail('Объявленная кодировка MathML не совпадает с UTF-16' + mode.toUpperCase() + '.');
            result = root;
        } else if (/^(?:windows-?1251|cp1251)$/.test(enc)) result = legacyDecode(root, 'windows-1251');
        else if (/^(?:windows-?1252|cp1252)$/.test(enc)) result = legacyDecode(root, 'windows-1252');
        else {
            if (enc && enc !== 'utf-8' && enc !== 'utf8' && enc !== 'ascii' && enc !== 'us-ascii')
                fail('Неподдерживаемая или противоречивая кодировка MathML: ' + enc + '.');
            if (enc === 'ascii' || enc === 'us-ascii') {
                if (/[^\x00-\x7F]/.test(root)) fail('Не-ASCII символ в MathML с кодировкой ASCII.');
                result = root;
            } else result = strictUTF8(root);
        }
        checkCharacters(result);
        return result;
    }

    function epsPayloadOpen(pieces, text) {
        if (!pieces.length) return false;
        var pos = 0, at, t, markup, depth = 0;
        var lineEnds = [], length = 0, line = 0, n;
        for (n = 0; n < pieces.length; n++) { length += pieces[n].length; lineEnds.push(length); }
        while ((at = text.indexOf('<', pos)) >= 0) {
            while (line < lineEnds.length && at >= lineEnds[line]) line++;
            // Outside XML, a physical %% DSC line is EPS metadata. Its
            // apparent XML fragments must not change the next payload boundary.
            if (depth === 0 && line < pieces.length && pieces[line].charAt(0) === '%') {
                pos = lineEnds[line]; continue;
            }
            var tail = text.substring(at);
            var possibleRoot = /^<(?:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*:)?math(?:[ \t\r\n\/>A-Za-z_\u0080-\uFFFF]|$)/.test(tail);
            var xmlToken = depth > 0 || possibleRoot || /^<!--[ \t\r\n]*MathType@Translator@/.test(tail) ||
                /^[ \t\r\n]*$/.test(text.substring(pos, at));
            try { t = token(text, at); }
            catch (ignoredIncompleteToken) {
                if (xmlToken) return true;
                pos = at + 1; continue;
            }
            if (t.kind === 'tag') {
                markup = text.substring(at, t.end);
                if (depth === 0 && possibleRoot &&
                        /^<(?:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*:)?math(?:[ \t\r\n\/>])/.test(repairTag(markup))) {
                    if (!/\/>$/.test(markup)) depth = 1;
                } else if (depth > 0) {
                    if (markup.substr(0, 2) === '</') depth--;
                    else if (!/\/>$/.test(markup)) depth++;
                }
            }
            pos = t.end;
        }
        return depth > 0;
    }

    function mathTypeTranslator(bytes) {
        return /^(?:\xEF\xBB\xBF)?[ \t\r\n]*(?:<\?xml[^?]*\?>[ \t\r\n]*)?<!--[ \t\r\n]*MathType@Translator@\d+@\d+@[^@\r\n]*MathML[^@\r\n]*@/.test(bytes) &&
            /<!--[ \t\r\n]*MathType@End@\d+@\d+@-->/.test(bytes);
    }

    /* A physical EPS newline may split ANY byte sequence, including UTF-8.
       Strip exactly ONE transport '%' per line; NEVER trim or join with ' '. */
    function epsBlocks(bytes) {
        var ps = bytes;
        if (bytes.substr(0, 4) === '\xC5\xD0\xD3\xC6') {
            bounds(bytes, 0, 30, 'заголовок EPS с preview');
            var start = u32(bytes, 4), length = u32(bytes, 8);
            if (start < 30 || !length) fail('Некорректные границы PostScript-части EPS.');
            bounds(bytes, start, length, 'PostScript-раздел EPS');
            ps = bytes.substr(start, length);
        }
        if (ps.substr(0, 3) === '\xEF\xBB\xBF') ps = ps.substring(3);
        if (ps.substr(0, 4) !== '%!PS') fail('Файл не содержит корректный заголовок EPS/PostScript.');

        var blocks = [], pieces = [], marked = false;
        var stringDepth = 0, encoded = '', embeddedDepth = 0, scopes = [], dataLines = 0;
        var newline = /\r\n|\r|\n/g, next = 0, eol, line, data;
        function flush(joined) {
            if (pieces.length) {
                if (joined === undefined) joined = pieces.join('');
                var translator = mathTypeTranslator(joined);
                if (marked || translator || /^(?:\xEF\xBB\xBF)?[ \t\r\n]*(?:<\?xml[^?]*\?>[ \t\r\n]*)?<(?:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*:)?math(?:[ \t\r\n\/>]|$)/.test(joined))
                    blocks.push({bytes: joined, packed: marked || translator, tagged: marked, translator: translator});
                pieces = [];
            }
            marked = false;
        }

        function scanPostScript(text) {
            for (var p = 0; p < text.length; p++) {
                var ch = text.charAt(p);
                if (stringDepth) {
                    if (ch === '\\') p++;
                    else if (ch === '(') stringDepth++;
                    else if (ch === ')') stringDepth--;
                } else if (encoded === 'hex') {
                    if (ch === '>') encoded = '';
                } else if (encoded === 'a85') {
                    if (text.substr(p, 2) === '~>') { encoded = ''; p++; }
                } else if (ch === '%') break;
                else if (ch === '(') stringDepth = 1;
                else if (ch === '<') {
                    var pair = text.substr(p, 2);
                    if (pair === '<<') p++;
                    else if (pair === '<~') { encoded = 'a85'; p++; }
                    else encoded = 'hex';
                }
            }
        }

        while (next < ps.length) {
            var first = next;
            newline.lastIndex = first;
            eol = newline.exec(ps);
            line = ps.substring(first, eol ? eol.index : ps.length);
            next = eol ? newline.lastIndex : ps.length;
            if (first === 0) continue;
            if (dataLines) { dataLines--; continue; }
            if (stringDepth || encoded || line.charAt(0) !== '%') {
                flush();
                scanPostScript(line);
                continue;
            }
            var mathML = /^%[ \t]*MathType!MathML!/.test(line);
            var hasMTEFHeader = /^%(?:[ \t]*MathType(.)MTEF\1\d+\1\d+\1..[ \t]*|MTEF[ \t]+\d+.[ \t]*)$/.test(line);
            var boundary = /^%[ \t]*MathType!(?:Translator|End)!/.test(line);
            if (line.charAt(1) === '%' || mathML || hasMTEFHeader || boundary) {
                // Unmarked XML-looking comments must not consume a real DSC boundary.
                // Marked MathML may contain the same bytes on a wrapped transport line.
                var dsc = /^%%(?:Begin(Document|File|Resource):[ \t]*(.*)$|End(Document|File|Resource)(?:[ \t]|$))/.exec(line);
                var joined = pieces.length ? pieces.join('') : '';
                var legacyTranslator = !marked && (!blocks.mathTypeNative || dsc) && pieces.length &&
                    /^(?:\xEF\xBB\xBF)?[ \t]*(?:<\?xml[^?]*\?>[ \t]*)?<!--[ \t]*MathType@Translator@/.test(joined);
                if ((marked || legacyTranslator || (!dsc && blocks.mathTypeNative)) && epsPayloadOpen(pieces, joined)) {
                    if (!embeddedDepth) pieces.push(line.substring(1));
                    continue;
                }
                flush(joined);
                if (dsc && dsc[1]) {
                    // Count file resources and included documents, but also
                    // pair non-file resources so their ends cannot close a file.
                    var embedded = dsc[1] !== 'Resource' || /^file(?:[ \t]|$)/.test(dsc[2]);
                    scopes.push({type: dsc[1], embedded: embedded});
                    if (embedded) embeddedDepth++;
                } else if (dsc) {
                    var scope = scopes[scopes.length - 1];
                    if (scope && scope.type === dsc[3]) {
                        scopes.pop();
                        if (scope.embedded) embeddedDepth--;
                    }
                } else if ((data = /^%%Begin(Binary|Data):[ \t]*(\d+)(?:[ \t]+(ASCII|Hex|Binary))?(?:[ \t]+(Bytes|Lines))?[ \t]*$/i.exec(line))) {
                    var count = Number(data[2]);
                    if (String(data[4]).toLowerCase() === 'lines') dataLines = count;
                    else {
                        bounds(ps, next, count, 'двоичные данные PostScript');
                        next += count;
                    }
                } else if (!embeddedDepth && mathML) {
                    marked = true;
                } else if (!embeddedDepth && hasMTEFHeader) blocks.mathTypeNative = true;
                continue;
            }
            if (!embeddedDepth) pieces.push(line.substring(1));
        }
        flush();
        for (var i = 0; i < blocks.length; i++) {
            if (blocks[i].tagged) blocks.mathTypeTagged = true;
        }
        return blocks;
    }

    function gifBlocks(bytes) {
        if (bytes.substr(0, 6) !== 'GIF87a' && bytes.substr(0, 6) !== 'GIF89a') fail('Некорректный заголовок GIF.');
        bounds(bytes, 0, 13, 'заголовок GIF');
        var packed = bytes.charCodeAt(10), p = 13, blocks = [], ended = false;
        if (packed & 128) p += 3 * Math.pow(2, (packed & 7) + 1);
        bounds(bytes, 0, p, 'глобальная палитра GIF');
        function subblocks(keep) {
            var out = [], size;
            while (true) {
                bounds(bytes, p, 1, 'длина подблока GIF');
                size = bytes.charCodeAt(p++);
                if (!size) return keep ? out.join('') : '';
                bounds(bytes, p, size, 'подблок GIF');
                if (keep) out.push(bytes.substr(p, size));
                p += size;
            }
        }
        while (p < bytes.length) {
            var marker = bytes.charCodeAt(p++), label, count, id, data;
            if (marker === 0x3B) { ended = true; break; }
            if (marker === 0x2C) {
                bounds(bytes, p, 9, 'описатель изображения GIF');
                packed = bytes.charCodeAt(p + 8); p += 9;
                if (packed & 128) p += 3 * Math.pow(2, (packed & 7) + 1);
                bounds(bytes, 0, p + 1, 'палитра/LZW GIF');
                p++; subblocks(false);
            } else if (marker === 0x21) {
                bounds(bytes, p, 1, 'тип расширения GIF');
                label = bytes.charCodeAt(p++);
                if (label === 0xFF) {
                    bounds(bytes, p, 1, 'заголовок расширения GIF');
                    count = bytes.charCodeAt(p++);
                    if (count !== 11) fail('Некорректный размер Application Extension GIF.');
                    bounds(bytes, p, count, 'идентификатор расширения GIF');
                    id = bytes.substr(p, count); p += count;
                    data = subblocks(id === 'MathType003' || id === 'MathType001');
                    if (id === 'MathType003') {
                        blocks.push({bytes: data, packed: false, tagged: true});
                        blocks.mathTypeTagged = true;
                    } else if (id === 'MathType001' && data.length >= 5 &&
                            data.charCodeAt(0) >= 2 && data.charCodeAt(0) <= 5) blocks.mathTypeNative = true;
                } else if (label === 0xFE) blocks.push({bytes: subblocks(true), packed: false});
                else subblocks(false);
            } else fail('Неизвестный блок или повреждённая структура GIF.');
        }
        if (!ended) fail('В GIF отсутствует завершающий блок.');
        return blocks;
    }

    // BEGIN GENERATED WMF READER
    function wmfBlocks(bytes) {
        var start = bytes.substr(0, 4) === '\xD7\xCD\xC6\x9A' ? 22 : 0;
        bounds(bytes, start, 18, 'заголовок WMF');
        var type = u16(bytes, start), header = u16(bytes, start + 2), version = u16(bytes, start + 4);
        if ((type !== 1 && type !== 2) || header !== 9 || (version !== 0x100 && version !== 0x300))
            fail('Некорректный стандартный заголовок WMF.');
        var limit = start + u32(bytes, start + 6) * 2;
        if (limit < start + 24 || limit > bytes.length) fail('Некорректная длина WMF.');
        var p = start + 18, chunks = [], blocks = [], ended = false, nativeSequence = null;
        function flush() {
            if (chunks.length) blocks.push({bytes: chunks.join(''), packed: false});
            chunks = [];
        }
        function mtefVersion(value) { return value >= 2 && value <= 5; }
        function nativeComment(payload) {
            // The text of a split MathML comment can also begin with these
            // names. The binary fields distinguish the native records.
            if (payload.length >= 12 && payload.substr(0, 8) === 'MathType' &&
                    u16(payload, 8) === 0) return true;
            if (payload.length >= 13 && payload.substr(0, 10) === 'MathTypeUU' &&
                    mtefVersion(payload.charCodeAt(12))) {
                if (u16(payload, 10) === payload.length - 12 && payload.length >= 18 &&
                        payload.charCodeAt(payload.length - 1) === 0) blocks.mathTypeNative = true;
                return true;
            }
            if (payload.length < 19 || payload.substr(0, 8) !== 'AppsMFCC' ||
                    u16(payload, 8) !== 1) return false;
            var end = payload.indexOf('\x00', 18);
            if (end < 0) return false;
            var signature = payload.substring(18, end);
            var match = /^(Design Science(?:, Inc\.)?\/MTEF)(?:\/|$)/.exec(signature);
            var key = match ? match[1] : signature;
            if (!match && key !== 'Design Science, Inc.') return false;
            var total = u32(payload, 10), count = u32(payload, 14);
            if (payload.length > 0x7FFE || count !== payload.length - end - 1 || !total || count > total) {
                nativeSequence = null;
                return true;
            }
            if (!nativeSequence) nativeSequence = {key: key, total: total, size: 0, version: 0};
            if (nativeSequence.key !== key || nativeSequence.total !== total ||
                    nativeSequence.size + count > total) {
                nativeSequence = null;
                return true;
            }
            if (!nativeSequence.size && count) nativeSequence.version = payload.charCodeAt(end + 1);
            nativeSequence.size += count;
            if (nativeSequence.size === total) {
                if (total >= 6 && mtefVersion(nativeSequence.version) &&
                        payload.charCodeAt(payload.length - 1) === 0) blocks.mathTypeNative = true;
                nativeSequence = null;
            }
            return true;
        }
        while (p < limit) {
            if (p + 6 > limit) fail('Обрезана запись WMF.');
            var size = u32(bytes, p) * 2, fn = u16(bytes, p + 4), count;
            if (size < 6 || p + size > limit) fail('Повреждена длина записи WMF.');
            if (fn === 0) {
                if (size !== 6 || p + size !== limit) fail('Некорректная завершающая запись WMF.');
                ended = true;
                flush();
                break;
            }
            if (fn === 0x0626) {
                if (size < 10) fail('Обрезана запись META_ESCAPE в WMF.');
                count = u16(bytes, p + 8);
                if (10 + count > size) fail('Повреждена длина комментария WMF.');
                if (u16(bytes, p + 6) === 15) {
                    var payload = bytes.substr(p + 10, count);
                    if (nativeComment(payload)) flush();
                    else chunks.push(payload);
                } else flush();
            } else flush();
            p += size;
        }
        if (!ended) fail('В WMF отсутствует завершающая запись.');
        return blocks;
    }
    // END GENERATED WMF READER

    function token(text, at) {
        var end, p, ch, quote = '', subset = 0;
        if (text.substr(at, 4) === '<!--') {
            end = text.indexOf('-->', at + 4);
            if (end < 0) fail('Незакрытый XML-комментарий в MathML.');
            return {kind: 'comment', end: end + 3};
        }
        if (text.substr(at, 9) === '<![CDATA[') {
            end = text.indexOf(']]>', at + 9);
            if (end < 0) fail('Незакрытая секция CDATA в MathML.');
            return {kind: 'cdata', end: end + 3};
        }
        if (text.substr(at, 2) === '<?') {
            end = text.indexOf('?>', at + 2);
            if (end < 0) fail('Незакрытая инструкция XML в MathML.');
            return {kind: 'pi', end: end + 2};
        }
        var dtd = text.substr(at, 9) === '<!DOCTYPE';
        for (p = at + 1; p < text.length; p++) {
            ch = text.charAt(p);
            // A literal '<' cannot occur even inside an XML attribute value.
            // Reject a pseudo-tag in non-XML metadata before it swallows math.
            if (!dtd && ch === '<') fail('Повреждён тег MathML.');
            if (quote) { if (ch === quote) quote = ''; }
            else if (dtd && (text.substr(p, 4) === '<!--' || text.substr(p, 2) === '<?')) p = token(text, p).end - 1;
            else if (ch === '"' || ch === "'") quote = ch;
            else if (dtd && ch === '[') subset++;
            else if (dtd && ch === ']') subset--;
            else if (ch === '>' && subset === 0) return {kind: dtd ? 'doctype' : 'tag', end: p + 1};
        }
        fail('Незакрытый тег MathML.');
    }

    /* Restore syntax ONLY in tagged MathType EPS blocks. Text, CDATA and
       quoted attribute values are never compacted, split or rewritten. */
    function repairTag(markup) {
        if (markup.substr(0, 2) === '</' || markup.substr(0, 2) === '<!') return markup;
        var match = /^<([A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.:\u0080-\uFFFF-]*)/.exec(markup);
        if (!match) return markup;
        var name = match[1], pos = match[0].length, rest, n, prefix, suffix, possible = [];
        if (markup.charAt(pos) === '=' && !tags['$' + localName(name)]) {
            if (!repairTagPatterns) {
                var patterns = [];
                for (n = 0; n < tagNames.length; n++)
                    patterns.push(new RegExp('^((?:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*:)?)' + tagNames[n] + '(.+)$'));
                repairTagPatterns = patterns;
            }
            for (n = 0; n < tagNames.length; n++) {
                var split = repairTagPatterns[n].exec(name);
                if (!split) continue;
                suffix = split[2];
                if (attrs['$' + suffix] || /^xmlns:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*$/.test(suffix) ||
                        /^xml:(?:space|lang|base)$/.test(suffix))
                    possible.push([split[1] + tagNames[n], suffix]);
            }
            if (possible.length === 1) {
                name = possible[0][0];
                markup = '<' + name + ' ' + possible[0][1] + markup.substring(pos);
                pos = name.length + 1;
            }
        }
        var out = markup.substring(0, pos), space, attr, q, end;
        while (pos < markup.length) {
            rest = markup.substring(pos);
            attr = /^([ \t\r\n]*)([A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.:\u0080-\uFFFF-]*)[ \t\r\n]*=[ \t\r\n]*(["'])/.exec(rest);
            if (!attr) { out += rest; break; }
            if (!attr[1]) out += ' ';
            end = markup.indexOf(attr[3], pos + attr[0].length);
            if (end < 0) { out += rest; break; }
            out += markup.substring(pos, end + 1); pos = end + 1;
        }
        return out;
    }

    function parseTag(markup) {
        var close = /^<\/([A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.:\u0080-\uFFFF-]*)[ \t\r\n]*>$/.exec(markup);
        if (close) return {name: close[1], close: true, empty: false };
        var open = /^<([A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.:\u0080-\uFFFF-]*)/.exec(markup);
        if (!open) fail('Некорректный тег MathML: ' + markup.substring(0, 100));
        var pos = open[0].length, attr, end, seen = {}, rest, value;
        while (pos < markup.length) {
            rest = markup.substring(pos);
            if (/^[ \t\r\n]*\/?\>$/.test(rest))
                return {name: open[1], close: false, empty: /\/>$/.test(rest)};
            attr = /^[ \t\r\n]+([A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.:\u0080-\uFFFF-]*)[ \t\r\n]*=[ \t\r\n]*(["'])/.exec(rest);
            if (!attr) fail('Некорректные разделители или атрибуты тега ' + open[1] + '.');
            if (seen['$' + attr[1]]) fail('Повторный атрибут ' + attr[1] + ' в MathML.');
            seen['$' + attr[1]] = true;
            end = markup.indexOf(attr[2], pos + attr[0].length);
            if (end < 0) fail('Незакрытое значение атрибута MathML.');
            value = markup.substring(pos + attr[0].length, end);
            if (value.indexOf('<') >= 0) fail('Символ < внутри значения атрибута MathML.');
            checkEntities(value);
            pos = end + 1;
        }
        fail('Незавершённый открывающий тег MathML.');
    }

    function scanRoots(text, packed, mode, bytes, offset) {
        var pos = 0, at, t, markup, parsed, stack = [], roots = [], pieces = [], rootStart = -1;
        var declared = '', repairs = 0, p, raw, encoding, bom = '', bomStart = -1;
        function localBOM(at) {
            var p = at, unit = mode === 'bytes' ? 1 : 2;
            while (p > pos && isSpace(text.charAt(p - 1))) p--;
            var byteAt = offset + p * unit;
            if (byteAt >= 3 && bytes.substr(byteAt - 3, 3) === '\xEF\xBB\xBF')
                return {mode: 'bytes', start: byteAt - 3};
            if (byteAt >= 2 && bytes.substr(byteAt - 2, 2) === '\xFF\xFE')
                return {mode: 'le', start: byteAt - 2};
            if (byteAt >= 2 && bytes.substr(byteAt - 2, 2) === '\xFE\xFF')
                return {mode: 'be', start: byteAt - 2};
            return null;
        }
        try {
        while ((at = text.indexOf('<', pos)) >= 0) {
            if (rootStart < 0) {
                var marker = localBOM(at);
                if (marker && /^<[A-Za-z_!\/?\u0080-\uFFFF]/.test(text.substr(at, 2))) {
                    bom = marker.mode; bomStart = marker.start; declared = '';
                }
            }
            if (rootStart >= 0) {
                raw = text.substring(pos, at); checkEntities(raw);
                if (raw.indexOf(']]>') >= 0) fail('Последовательность ]]> вне CDATA в MathML.');
                pieces.push(raw);
                if (at - rootStart > (mode === 'bytes' ? MAX_XML_BYTES : MAX_XML)) fail('MathML превышает допустимые 8 388 608 единиц UTF-16.');
            }
            try { t = token(text, at); }
            catch (e) {
                if (rootStart >= 0 || /^<(?:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*:)?math/.test(text.substring(at))) throw e;
                pos = at + 1; continue;
            }
            markup = text.substring(at, t.end);
            if (t.kind === 'pi' && rootStart < 0 && /^<\?xml(?:[ \t\r\n]|version=)/.test(markup)) {
                encoding = /\bencoding[ \t\r\n]*=[ \t\r\n]*(["'])([^"']+)\1/.exec(markup);
                declared = encoding ? encoding[2] : '';
            }
            if (t.kind === 'tag') {
                var repaired = packed ? repairTag(markup) : markup;
                if (rootStart < 0 && !/^<(?:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*:)?math(?:[ \t\r\n\/>]|[A-Za-z_\u0080-\uFFFF])/.test(repaired)) {
                    pos = t.end; continue;
                }
                parsed = parseTag(repaired);
                if (rootStart < 0) {
                    if (localName(parsed.name) !== 'math' || parsed.close) { pos = t.end; continue; }
                    rootStart = at; pieces = []; repairs = 0;
                }
                if (repaired !== markup) repairs++;
                if (parsed.close) {
                    if (!stack.length || stack[stack.length - 1] !== parsed.name) fail('Несогласованные открывающий и закрывающий теги MathML.');
                    stack.pop();
                } else if (!parsed.empty) stack.push(parsed.name);
                pieces.push(repaired);
                if (!stack.length) {
                    var root = pieces.join('');
                    if (root.length > (mode === 'bytes' ? MAX_XML_BYTES : MAX_XML)) fail('MathML превышает допустимые 8 388 608 единиц UTF-16.');
                    var decoded = decodeRoot(root, mode, declared, bom);
                    if (decoded.length > MAX_XML) fail('MathML превышает допустимые 8 388 608 единиц UTF-16.');
                    try { validator.validate(decoded); }
                    catch (error) { fail('Некорректный XML в MathML.\n' + error.message); }
                    roots.push({mathml: decoded, repairs: repairs,
                        start: rootStart, end: t.end, bom: bom, bomStart: bomStart});
                    rootStart = -1; pieces = []; declared = ''; bom = ''; bomStart = -1;
                }
            } else if (rootStart >= 0) {
                if (t.kind === 'doctype') fail('DOCTYPE внутри корня MathML.');
                if (t.kind === 'comment') {
                    var body = markup.substring(4, markup.length - 3);
                    if (body.indexOf('--') >= 0 || body.charAt(body.length - 1) === '-')
                        fail('Недопустимое содержимое XML-комментария.');
                }
                if (t.kind === 'pi') {
                    if (!/^<\?[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.:\u0080-\uFFFF-]*(?:[ \t\r\n][\s\S]*)?\?>$/.test(markup))
                        fail('Некорректная инструкция XML внутри MathML.');
                    if (/^<\?xml(?:[ \t\r\n]|\?>)/i.test(markup)) fail('XML-декларация внутри MathML.');
                }
                pieces.push(markup);
            }
            pos = t.end;
        }
        if (rootStart >= 0 || stack.length) fail('Корневой элемент MathML не закрыт.');
        } catch (error) {
            error.mtXMLStart = rootStart >= 0 ? rootStart : at;
            error.mtBOM = bom; error.mtBOMStart = bomStart;
            throw error;
        }
        return roots;
    }

    function utf16MathOffsets(bytes, encodedName) {
        var offsets = 0, at = -1;
        while (offsets !== 3 && (at = bytes.indexOf(encodedName, at + 1)) >= 0)
            offsets |= 1 << (at & 1);
        return offsets;
    }

    function extractBlock(block) {
        var bytes = block.bytes, modes = [{mode: 'bytes', text: bytes, offset: 0}], hits = [], failures = [];
        if (bytes.indexOf('<\x00') >= 0 || bytes.indexOf('\x00<') >= 0) {
            // Each UTF-16 view needs an aligned literal 'math' to pass the root search.
            var leOffsets = utf16MathOffsets(bytes, 'm\x00a\x00t\x00h\x00');
            var beOffsets = utf16MathOffsets(bytes, '\x00m\x00a\x00t\x00h');
            for (var offset = 0; offset < 2; offset++) {
                if (leOffsets & (1 << offset))
                    modes.push({mode: 'le', text: utf16View(bytes, 'le', offset), offset: offset});
                if (beOffsets & (1 << offset))
                    modes.push({mode: 'be', text: utf16View(bytes, 'be', offset), offset: offset});
            }
        }
        for (var n = 0; n < modes.length; n++) {
            var candidate = modes[n];
            if (!/<(?:[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_.\u0080-\uFFFF-]*:)?math/.test(candidate.text)) continue;
            try {
                var found = scanRoots(candidate.text, block.packed, candidate.mode, bytes, candidate.offset);
                for (var j = 0; j < found.length; j++) {
                    found[j].start = candidate.offset + found[j].start * (candidate.mode === 'bytes' ? 1 : 2);
                    found[j].end = candidate.offset + found[j].end * (candidate.mode === 'bytes' ? 1 : 2);
                    found[j].mode = candidate.mode;
                    hits.push(found[j]);
                }
            } catch (e) {
                failures.push({error: e, mode: candidate.mode, bom: e.mtBOM, bomStart: e.mtBOMStart,
                    start: candidate.offset + e.mtXMLStart * (candidate.mode === 'bytes' ? 1 : 2)});
            }
        }
        if (!hits.length && failures.length) throw failures[0].error;
        // One scan yields non-overlapping roots in file order.
        if (modes.length === 1) return hits;
        function matchesBOM(hit, marker) {
            return hit.mode === marker.bom && (marker.bom === 'bytes' || (hit.start - marker.bomStart) % 2 === 0);
        }
        var filtered = [], h;
        for (n = 0; n < hits.length; n++) {
            var shadowed = false;
            for (h = 0; h < hits.length; h++) {
                if (h !== n && hits[h].bom && hits[n].start >= hits[h].start - 1 &&
                        hits[n].end <= hits[h].end + 1 && !matchesBOM(hits[n], hits[h])) {
                    shadowed = true; break;
                }
            }
            if (!shadowed) filtered.push(hits[n]);
        }
        hits = filtered;
        hits.sort(function (a, b) { return a.start - b.start || b.end - a.end; });
        var accepted = [], contained;
        for (n = 0; n < hits.length; n++) {
            contained = false;
            for (h = 0; h < accepted.length; h++) {
                // A shifted opposite-endian view can lose the first '<' and
                // mistake a nested <math> for another independent equation.
                if (hits[n].start > accepted[h].start + 1 && hits[n].end <= accepted[h].end + 1) {
                    contained = true; break;
                }
            }
            if (!contained) accepted.push(hits[n]);
        }
        for (n = 0; n < failures.length; n++) {
            contained = false;
            for (h = 0; h < accepted.length; h++) {
                if (failures[n].bom && Math.abs(failures[n].start - accepted[h].start) <= 1 &&
                        !matchesBOM(accepted[h], failures[n])) continue;
                if (failures[n].mode !== accepted[h].mode && failures[n].start >= accepted[h].start - 1 &&
                        failures[n].start < accepted[h].end) { contained = true; break; }
            }
            if (!contained) throw failures[n].error;
        }
        return accepted;
    }
    function extract(bytes, format) {
        var ext = String(format || '').toLowerCase().replace(/^\./, '');
        var blocks;
        if (ext === 'eps') blocks = epsBlocks(bytes);
        else if (ext === 'gif') blocks = gifBlocks(bytes);
        else if (ext === 'wmf') blocks = wmfBlocks(bytes);
        else fail('Поддерживаются только EPS, WMF и GIF.');
        var result = null;
        for (var p = 0; p < blocks.length; p++) {
            var block = blocks[p];
            if (blocks.mathTypeTagged && !block.tagged) continue;
            if (!block.tagged && !blocks.mathTypeNative && !block.translator && !mathTypeTranslator(block.bytes))
                continue;
            var found = extractBlock(block);
            for (var j = 0; j < found.length; j++) {
                if (!result) result = found[j];
                else if (result.mathml !== found[j].mathml)
                    fail('В файле найдены разные блоки MathML или неоднозначная кодировка.');
            }
        }
        return result;
    }
    return {extract: extract};
}

function MTMathMLLabelMain() {
    var TITLE = 'MT-Mathtype2MathMLLable';
    var MAX_FILE_SIZE = 64 * 1024 * 1024;
    var core = MTMathMLLabelCore();
    var doc = null, docKey = '', progress = null, cancelled = false, stopped = false, closing = false;
    var tempRoot = null, tempSerial = 0;
    var details = [], scopeName = '', frames = [], lastPaint = 0;
    var paintedPhase, paintedPath, paintedMaximum, paintedValue, paintedCounter;
    var hostVersion = parseFloat(app.version);
    var counts = {visited: 0, candidates: 0, found: 0, written: 0, same: 0,
        noMathML: 0, other: 0, errors: 0, repairs: 0};

    function message(error) {
        return String(error && error.message ? error.message : error);
    }

    function valid(value) {
        try { return value !== undefined && value !== null && value.isValid !== false; }
        catch (ignored) { return false; }
    }

    function optional(value, property) {
        try { return valid(value) ? value[property] : null; }
        catch (ignored) { return null; }
    }

    function kind(value) {
        try { return value.constructor.name; }
        catch (ignored) { return ''; }
    }

    function concrete(value) {
        if (!valid(value)) throw Error('Объект InDesign недоступен.');
        if (!value.getElements) return value;
        var objects = value.getElements();
        if (objects.length !== 1 || !valid(objects[0]))
            throw Error('Объект InDesign недоступен или неоднозначен.');
        return objects[0];
    }

    function item(collection, index) {
        return concrete(collection.item ? collection.item(index) : collection[index]);
    }

    function numericId(value) {
        try {
            // ExtendScript can delay an unsupported-property error until coercion.
            var id = value.id;
            if (id !== null && id !== undefined) {
                id = Number(id);
                if (isFinite(id)) return id;
            }
        } catch (unavailableId) {}
        return undefined;
    }

    function identity(value) {
        if (!valid(value)) return '';
        var type = kind(value), id, specifier;
        // Text ranges and anchors use a specifier. A cell ID can be local to its table.
        if (!/^(Cell|Character|InsertionPoint|Line|Paragraph|Text|TextColumn|TextStyleRange|Word)$/.test(type)) {
            id = numericId(value);
            if (id !== undefined) return type + ':id=' + String(id);
        }
        try {
            value = concrete(value);
            specifier = value.toSpecifier();
            if (typeof specifier === 'string' && specifier.length) return kind(value) + ':specifier=' + specifier;
        } catch (unavailableSpecifier) {}
        return '';
    }

    function requireIdentity(value, role) {
        var key = identity(value);
        if (!key) throw Error('Не удалось определить объект InDesign (' + role + ', тип: ' +
            (kind(value) || 'неизвестен') + ').');
        return key;
    }

    function documentOf(value) {
        var count = 0;
        while (valid(value) && count++ < 150) {
            if (kind(value) === 'Document') return concrete(value);
            value = optional(value, 'parent');
        }
        return null;
    }

    function ensureDocument() {
        if (valid(doc) && docKey && identity(doc) === docKey) return;
        var error = Error('Исходная публикация закрыта или больше недоступна.');
        error.mtFatal = true;
        throw error;
    }

    function sameDocument(value) {
        return valid(value) && identity(value) === docKey;
    }

    function sourceName(row) {
        if (!row) return '';
        return (row.name || row.path || '') + (row.embedded ? ' (встроено)' : '') +
            (row.frameId !== undefined ? ' [фрейм ' + row.frameId + ']' : '');
    }

    function detail(row, text) {
        var name = sourceName(row);
        details.push((name ? name + '\n' : '') + text);
    }

    function createProgress() {
        var window = new Window('palette', TITLE, undefined, {closeButton: true});
        window.orientation = 'column';
        window.alignChildren = ['fill', 'top'];
        window.phase = window.add('statictext', undefined, 'Поиск формул');
        window.phase.preferredSize = [520, 24];
        window.pathText = window.add('statictext', undefined, '');
        window.pathText.preferredSize = [520, 22];
        window.bar = window.add('progressbar', undefined, 0, 1);
        window.bar.preferredSize = [520, 18];
        window.counter = window.add('statictext', undefined, '');
        window.counter.preferredSize = [520, 22];
        window.cancelButton = window.add('button', undefined, 'Отмена');
        window.cancelButton.onClick = function () {
            cancelled = true;
            window.cancelButton.enabled = false;
            window.phase.text = 'Остановка после текущей формулы';
        };
        window.onClose = function () {
            if (!closing) cancelled = true;
            return true;
        };
        window.show();
        window.update();
        return window;
    }

    function update(phase, done, total, name, force) {
        if (cancelled) return false;
        if (!progress) return true;
        var now = new Date().getTime();
        if (!force && now >= lastPaint && now - lastPaint < 150) return true;
        var pathText = name || '', maximum = Math.max(1, total), value = Math.min(done, maximum);
        var counterText = total ? done + ' / ' + total : 'Пожалуйста, подождите';
        var boundsChanged = maximum !== paintedMaximum;
        if (phase !== paintedPhase) progress.phase.text = phase;
        if (pathText !== paintedPath) progress.pathText.text = pathText;
        if (boundsChanged) {
            progress.bar.value = 0;
            progress.bar.maxvalue = maximum;
        }
        if (boundsChanged || value !== paintedValue) progress.bar.value = value;
        if (counterText !== paintedCounter) progress.counter.text = counterText;
        progress.update();
        lastPaint = new Date().getTime();
        paintedPhase = phase;
        paintedPath = pathText;
        paintedMaximum = maximum;
        paintedValue = value;
        paintedCounter = counterText;
        return !cancelled;
    }

    function collect(selection) {
        var found = [], seen = {}, textSeen = {}, steps = 0;
        function pulse() {
            if (steps++ % 32 === 0) update('Поиск формул', 0, 0, '', false);
            return !cancelled;
        }
        function addFrame(frame) {
            if (!valid(frame) || kind(frame) !== 'Rectangle') return;
            var key = '$' + requireIdentity(frame, 'фрейм');
            if (!seen[key] && sameDocument(documentOf(frame))) {
                seen[key] = true;
                found.push(concrete(frame));
            }
        }
        function addGraphic(graphic) {
            addFrame(optional(graphic, 'parent'));
        }
        function visit(collection, action) {
            if (!collection) return;
            for (var i = 0; i < collection.length && pulse(); i++) action(item(collection, i));
        }
        function visitText(owner) {
            if (cancelled) return;
            var key = '$' + String(owner.toSpecifier());
            if (textSeen[key]) return;
            textSeen[key] = true;
            var graphics = optional(owner, 'allGraphics');
            visit(graphics, addGraphic);
            if (!graphics || !graphics.length) {
                visit(optional(owner, 'allPageItems'), function (pageItem) {
                    addFrame(pageItem);
                    if (kind(pageItem) === 'Group') visit(optional(pageItem, 'allGraphics'), addGraphic);
                });
            }
            visit(optional(owner, 'tables'), function (table) {
                visit(optional(table, 'cells'), visitText);
            });
            visit(optional(owner, 'footnotes'), visitText);
            var ownerKind = kind(owner);
            // .endnotes is a Story/Cell collection. An unsupported specifier
            // can throw on .length after reading the property has succeeded.
            if (hostVersion >= 13 && /^(Story|Cell)$/.test(ownerKind))
                visit(optional(owner, 'endnotes'), visitText);
            if (/^(Cell|Footnote|Endnote)$/.test(ownerKind)) {
                var texts = optional(owner, 'texts');
                if (texts && texts.length && pulse()) visitText(item(texts, 0));
            }
        }
        function selectedRectangles(selected) {
            var type = kind(selected);
            if (type === 'Rectangle') { addFrame(selected); return; }
            if (/^(EPS|WMF|Image)$/.test(type)) { addGraphic(selected); return; }
            if (type === 'InsertionPoint') return;
            if (type === 'Row' || type === 'Column') {
                visit(optional(selected, 'cells'), selectedRectangles);
                return;
            }
            visit(optional(selected, 'rectangles'), addFrame);
            if (type === 'Group') visit(optional(selected, 'allGraphics'), addGraphic);
        }
        ensureDocument();
        if (selection.length) {
            if (selection.length === 1 && kind(selection[0]) === 'InsertionPoint') return found;
            visit(selection, selectedRectangles);
        } else {
            visit(doc.allGraphics, addGraphic);
            visit(doc.stories, visitText);
            visit(doc.masterSpreads, function (spread) {
                visit(optional(spread, 'allGraphics'), addGraphic);
                visit(optional(spread, 'textFrames'), visitText);
            });
        }
        return found;
    }

    function pathKey(path) {
        var value = String(path);
        return /windows/i.test(String($.os)) ? value.toLowerCase() : value;
    }

    function nativeFile(path) {
        var value = String(path);
        if (File.fs === 'Windows' && /^(?:[A-Za-z]:[\\\/]|\\\\)/.test(value))
            value = value.replace(/%/g, '%25');
        return new File(value);
    }

    function extension(name) {
        var match = /\.(eps|wmf|gif)$/i.exec(String(name || ''));
        return match ? match[1].toLowerCase() : '';
    }

    function graphicFormat(graphic) {
        var type = kind(graphic);
        if (type === 'EPS' || type === 'WMF') return type.toLowerCase();
        return /\bGIF\b/i.test(String(optional(graphic, 'imageTypeName'))) ? 'gif' : '';
    }

    function currentGraphic(frame) {
        var graphics = frame.graphics;
        if (graphics.length !== 1) return null;
        var graphic = item(graphics, 0), frameKey = requireIdentity(frame, 'фрейм');
        return identity(optional(graphic, 'parent')) === frameKey ? graphic : null;
    }

    function stat(path) {
        var file = nativeFile(path);
        if (!file.exists) throw Error('Исходный файл недоступен:\n' + file.fsName);
        var size = Number(file.length), modified = optional(file, 'modified');
        var stamp = modified ? modified.getTime() : null;
        if (!isFinite(size) || size <= 0) throw Error('Исходный файл пуст или его размер недоступен:\n' + file.fsName);
        if (size > MAX_FILE_SIZE) throw Error('Файл превышает допустимые 64 МБ:\n' + file.fsName);
        if (typeof stamp !== 'number' || !isFinite(stamp))
            throw Error('Не удалось определить время изменения файла:\n' + file.fsName);
        return {size: size, stamp: stamp};
    }

    function sameStat(a, b) {
        return a.size === b.size && a.stamp === b.stamp;
    }

    function checkFile(path, expected) {
        if (!sameStat(stat(path), expected))
            throw Error('Исходный файл изменился во время обработки:\n' + path);
    }

    function snapshot(frame) {
        ensureDocument();
        if (!valid(frame) || !sameDocument(documentOf(frame))) return null;
        var graphic = currentGraphic(frame);
        if (!graphic) return null;
        var link = optional(graphic, 'itemLink'), format = graphicFormat(graphic);
        if (!valid(link)) {
            if (format) throw Error('У графики формулы нет доступной связи.');
            return null;
        }
        var name = String(link.name), rawPath = optional(link, 'filePath');
        var path = rawPath ? nativeFile(rawPath).fsName : '';
        var ext = extension(path) || extension(name) || format;
        if (!ext) return null;
        var embedded = link.status === LinkStatus.LINK_EMBEDDED;
        var row = {frame: frame, graphic: graphic, link: link, frameId: numericId(frame),
            frameKey: requireIdentity(frame, 'фрейм'), graphicKey: requireIdentity(graphic, 'графика'),
            linkKey: requireIdentity(link, 'связь'),
            parentKey: requireIdentity(optional(frame, 'parent'), 'родительский объект фрейма'),
            oldLabel: String(frame.label), name: name,
            path: path, ext: ext, embedded: embedded, sourceStat: null};
        if (!embedded) {
            if (link.status !== LinkStatus.NORMAL || !path)
                throw Error('Связь потеряна или неактуальна. Сначала проверьте ее в панели «Связи».\n' + name);
            row.sourceStat = stat(path);
        }
        return row;
    }

    function checkSource(row) {
        ensureDocument();
        var frame = row.frame;
        if (!valid(frame) || identity(frame) !== row.frameKey || !sameDocument(documentOf(frame)) ||
            identity(frame.parent) !== row.parentKey || String(frame.label) !== row.oldLabel)
            throw Error('Исходный фрейм, его положение или метка изменились во время обработки.');
        var graphic = currentGraphic(frame), link = optional(graphic, 'itemLink');
        if (!valid(graphic) || identity(graphic) !== row.graphicKey || !valid(link) ||
            identity(link) !== row.linkKey || String(link.name) !== row.name ||
            link.status !== (row.embedded ? LinkStatus.LINK_EMBEDDED : LinkStatus.NORMAL))
            throw Error('Исходная графика или ее связь изменились во время обработки.');
        var rawPath = optional(link, 'filePath');
        var path = rawPath ? nativeFile(rawPath).fsName : '';
        if (pathKey(path) !== pathKey(row.path)) throw Error('Путь исходной связи изменился во время обработки.');
        if (!row.embedded) checkFile(row.path, row.sourceStat);
    }

    function readBinary(path, expected, original) {
        checkFile(path, expected);
        var file = nativeFile(path), opened = false, data = '', failure = null;
        try {
            file.encoding = 'BINARY';
            opened = file.open('r');
            if (!opened) throw Error('Не удалось открыть файл:\n' + path + '\n' + String(file.error || ''));
            // open() может распознать BOM; повторная установка и seek возвращают исходные байты.
            file.encoding = 'BINARY';
            if (!file.seek(0, 0)) throw Error('Не удалось перейти к началу файла:\n' + path);
            if (typeof original === 'string') {
                var chunkSize = 1024 * 1024;
                for (var offset = 0; offset < original.length; offset += chunkSize) {
                    var length = Math.min(chunkSize, original.length - offset);
                    if (file.read(length) !== original.substr(offset, length))
                        throw Error('Содержимое исходного файла изменилось во время обработки:\n' + path);
                }
            } else data = file.read(expected.size);
            if (file.error || (typeof original !== 'string' && data.length !== expected.size) ||
                    Number(file.length) !== expected.size)
                throw Error('Файл прочитан не полностью или изменился во время чтения:\n' + path);
        } catch (error) { failure = error; }
        finally {
            if (opened) {
                try {
                    if (!file.close()) throw Error('Не удалось закрыть прочитанный файл:\n' + path);
                } catch (closeError) {
                    failure = Error((failure ? message(failure) + '\n' : '') + message(closeError));
                }
            }
        }
        if (failure) throw failure;
        checkFile(path, expected);
        return data;
    }

    function newTempFolder() {
        var attempt, root, folder;
        if (!tempRoot) {
            for (attempt = 0; attempt < 30; attempt++) {
                root = new Folder(Folder.temp.fullName + '/MT-MathMLLabel-' +
                    new Date().getTime() + '-' + Math.floor(Math.random() * 2147483647));
                if (!root.exists && root.create()) { tempRoot = root; break; }
            }
            if (!tempRoot) throw Error('Не удалось создать временную папку для встроенных формул.');
        }
        do {
            folder = new Folder(tempRoot.fullName + '/formula-' + (++tempSerial));
        } while (folder.exists);
        if (!folder.create()) throw Error('Не удалось создать временную папку:\n' + folder.fsName);
        return folder;
    }

    function extractEmbedded(row) {
        var folder = newTempFolder(), hidden = null, hiddenKey = '', copy = null, output = null;
        var data = null, failure = null, cleanupErrors = [];
        function captureOutput() {
            if (!valid(copy)) return;
            var graphic = currentGraphic(copy), link = optional(graphic, 'itemLink');
            if (!valid(link) || link.status !== LinkStatus.NORMAL) return;
            var path = optional(link, 'filePath');
            if (!path) return;
            var file = nativeFile(path);
            if (file.alias || pathKey(file.parent.fsName) !== pathKey(folder.fsName)) return;
            output = file;
        }
        try {
            checkSource(row);
            hidden = app.documents.add(false);
            hiddenKey = identity(hidden);
            if (!hiddenKey || hidden.saved || hidden.layoutWindows.length !== 0 || sameDocument(hidden))
                throw Error('Не удалось создать отдельную скрытую публикацию для встроенной формулы.');
            var resolved = concrete(hidden);
            if (identity(resolved) !== hiddenKey)
                throw Error('Скрытая публикация изменилась при разрешении объекта InDesign.');
            hidden = resolved;
            copy = concrete(row.frame.duplicate(hidden.pages.item(0)));
            if (identity(documentOf(copy)) !== hiddenKey)
                throw Error('Копия встроенной формулы оказалась вне временной публикации.');
            var graphic = currentGraphic(copy), link = optional(graphic, 'itemLink');
            if (!valid(link) || link.status !== LinkStatus.LINK_EMBEDDED)
                throw Error('Копия формулы не содержит ожидаемую встроенную связь.');
            var previousInteraction = app.scriptPreferences.userInteractionLevel;
            try {
                app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
                link.unembed(folder);
            } finally {
                try { app.scriptPreferences.userInteractionLevel = previousInteraction; }
                catch (restoreError) {
                    var interactionError = Error('Не удалось восстановить режим взаимодействия InDesign.\n' + message(restoreError));
                    interactionError.mtFatal = true;
                    throw interactionError;
                }
            }
            captureOutput();
            if (!output || !output.exists)
                throw Error('Не удалось получить файл встроенной формулы во временной папке.');
            data = readBinary(output.fsName, stat(output.fsName));
        } catch (error) { failure = error; }
        finally {
            // Если unembed записал файл и затем сообщил ошибку, учитываем только подтвержденный путь копии.
            try { if (!output) captureOutput(); }
            catch (captureError) { cleanupErrors.push(message(captureError)); }
            if (valid(hidden)) {
                try {
                    if (!hiddenKey || identity(hidden) !== hiddenKey || hidden.saved ||
                        hidden.layoutWindows.length !== 0 || sameDocument(hidden))
                        throw Error('Временную публикацию нельзя безопасно закрыть.');
                    hidden.close(SaveOptions.NO);
                } catch (closeError) {
                    cleanupErrors.push('Не удалось закрыть временную публикацию: ' + message(closeError));
                    if (!failure) failure = Error('Не удалось завершить чтение встроенной формулы.');
                    failure.mtFatal = true;
                }
            }
            if (output) {
                try {
                    if (output.exists && !output.remove())
                        cleanupErrors.push('Не удалось удалить временный файл: ' + output.fsName);
                } catch (removeError) { cleanupErrors.push(message(removeError)); }
            }
            try {
                if (folder.exists && !folder.remove())
                    cleanupErrors.push('Временная папка осталась на диске: ' + folder.fsName);
            } catch (folderError) { cleanupErrors.push(message(folderError)); }
            if (cleanupErrors.length) detail(row, cleanupErrors.join('\n'));
        }
        if (failure) throw failure;
        checkSource(row);
        return data;
    }

    function writeLabel(row, mathml, sourceBytes) {
        checkSource(row);
        if (row.oldLabel === mathml) {
            if (!row.embedded) readBinary(row.path, row.sourceStat, sourceBytes);
            counts.same++;
            return;
        }
        var attempted = false;
        try {
            app.doScript(function () {
                checkSource(row);
                if (!row.embedded) readBinary(row.path, row.sourceStat, sourceBytes);
                attempted = true;
                row.frame.label = mathml;
                if (String(row.frame.label) !== mathml)
                    throw Error('InDesign не сохранил полную строку MathML в свойстве label.');
                ensureDocument();
            }, ScriptLanguage.JAVASCRIPT, [], UndoModes.ENTIRE_SCRIPT,
                row.frameId === undefined ? TITLE : TITLE + ' [' + row.frameId + ']');
        } catch (writeError) {
            if (attempted) {
                try {
                    ensureDocument();
                    if (!valid(row.frame) || identity(row.frame) !== row.frameKey ||
                        !sameDocument(documentOf(row.frame))) throw Error('Исходный фрейм больше недоступен.');
                    if (String(row.frame.label) !== row.oldLabel) row.frame.label = row.oldLabel;
                    if (String(row.frame.label) !== row.oldLabel)
                        throw Error('Не удалось восстановить прежнее значение label.');
                } catch (restoreError) {
                    var fatal = Error(message(writeError) + '\nВосстановление прежней метки: ' + message(restoreError));
                    fatal.mtFatal = true;
                    throw fatal;
                }
            }
            throw writeError;
        }
        counts.written++;
    }

    function report() {
        var lines = [cancelled ? 'Обработка остановлена.' : (stopped ? 'Обработка прервана.' : 'Обработка завершена.'),
            'Область: ' + scopeName,
            'Обработано фреймов: ' + counts.visited + ' из ' + frames.length,
            'Проверено EPS/WMF/GIF: ' + counts.candidates,
            'Найден MathML: ' + counts.found,
            'Записано меток: ' + counts.written,
            'Метки уже совпадали: ' + counts.same,
            'Файлов без MathML: ' + counts.noMathML,
            'Других объектов: ' + counts.other,
            'Ошибок: ' + counts.errors];
        if (counts.repairs) lines.push('Восстановлена разметка EPS: ' + counts.repairs + ' формул.');
        if (!frames.length && !counts.errors && !cancelled)
            lines.push('В указанной области нет прямоугольников с формулами.');
        if (details.length) {
            try {
                var window = new Window('dialog', TITLE);
                window.orientation = 'column';
                window.alignChildren = ['fill', 'top'];
                var summary = window.add('statictext', undefined, lines.join('\n'), {multiline: true});
                summary.preferredSize = [720, 215];
                window.add('statictext', undefined, 'Подробности можно выделить и скопировать (Ctrl+A, Ctrl+C):');
                var text = window.add('edittext', undefined, details.join('\n\n'),
                    {multiline: true, scrolling: true, readonly: true});
                text.preferredSize = [720, 300];
                var buttons = window.add('group');
                buttons.alignment = 'right';
                buttons.add('button', undefined, 'Закрыть', {name: 'ok'});
                window.show();
                return;
            } catch (reportError) {
                alert(lines.join('\n') + '\n\n' + details.join('\n\n'), TITLE);
                return;
            }
        }
        alert(lines.join('\n'), TITLE);
    }

    if (!app.documents.length) { alert('Сначала откройте публикацию InDesign.', TITLE); return; }
    try {
        doc = concrete(app.activeDocument);
        docKey = identity(doc);
        ensureDocument();
        var liveSelection = app.selection, selection = [], i;
        for (i = 0; i < liveSelection.length; i++) selection.push(concrete(liveSelection[i]));
        scopeName = selection.length ? 'выделение' : 'вся публикация';
        progress = createProgress();
        frames = collect(selection);
        if (!cancelled) update('Чтение MathML и запись меток', 0, frames.length, '', true);
        for (i = 0; i < frames.length && !cancelled; i++) {
            var row = {frameId: numericId(frames[i])};
            if (!update('Чтение MathML и запись меток', i, frames.length, '', false)) break;
            counts.visited++;
            try {
                var candidate = snapshot(frames[i]);
                if (!candidate) { counts.other++; continue; }
                row = candidate;
                counts.candidates++;
                if (!update('Чтение MathML и запись меток', i, frames.length, row.name, false)) break;
                var bytes = row.embedded ? extractEmbedded(row) : readBinary(row.path, row.sourceStat);
                var result = core.extract(bytes, row.ext);
                if (!result) {
                    counts.noMathML++;
                    detail(row, 'Комментарий MathML не найден. Прежняя метка сохранена.');
                    continue;
                }
                if (!result.mathml || typeof result.mathml !== 'string')
                    throw Error('Не удалось сформировать полную строку MathML.');
                counts.found++;
                if (result.repairs > 0) counts.repairs++;
                // События кнопки «Отмена» обслуживаются перед очередной записью.
                if (!update('Запись метки MathML', i, frames.length, row.name, false)) break;
                writeLabel(row, result.mathml, bytes);
            } catch (error) {
                counts.errors++;
                detail(row, message(error));
                if (error && error.mtFatal) { stopped = true; break; }
            } finally {
                bytes = null;
            }
        }
        if (!cancelled) update('Завершение', counts.visited, frames.length, '', true);
    } catch (error) {
        stopped = true;
        counts.errors++;
        detail(null, message(error));
    } finally {
        if (progress) {
            closing = true;
            try { progress.close(); }
            catch (closeError) { detail(null, 'Не удалось закрыть окно прогресса: ' + message(closeError)); }
        }
        if (tempRoot) {
            try {
                if (tempRoot.exists && !tempRoot.remove())
                    detail(null, 'Временная папка осталась на диске: ' + tempRoot.fsName);
            } catch (cleanupError) { detail(null, 'Очистка временной папки: ' + message(cleanupError)); }
        }
    }
    report();
}

MTMathMLLabelMain();

}());
