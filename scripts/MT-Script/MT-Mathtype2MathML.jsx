/* MT-Mathtype2MathML.jsx, synchronous InDesign ExtendScript / ES3.
 * Local extraction of embedded MathML from EPS/WMF/GIF, without MTFileTools or other services.
 * Every occurrence is snapshotted before replacement. Source files are never written.
 * Expected preparation errors skip an occurrence. A DOM mutation failure aborts and
 * rolls back the entire named batch. Success records are published after commit.
 * UI/progress/journal and selection mechanics originate in the supplied MT-MathType2Latex script.
 */
#target "InDesign"
// Dependency-free: MathML parser and InDesign routines are bundled below.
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

(function () {
    // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
    var mtHostVersion = parseFloat(app.version);
    var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;

    // Модуль загружается рядом с выполняемым JSX только в тех версиях,
    // где этому скрипту нужен старый вариант операции.
    var MTCS4DocumentId;
    if (mtIsCS4) {
        // Exactly the original compatibility implementation, included inline.
        var mtLegacy = ((function (moduleFile) {

    // Имена файлов Windows сравниваются без учёта регистра. На других
    // системах сохраняем регистр, в том числе на чувствительных к нему томах.
    var windows = File.fs === 'Windows';


    function pathKey(path) {
        var value = String(path);
        return windows ? value.toLowerCase() : value;
    }


    var sessionFolderPattern = /^mt-script-cs4-(?:[0-9]+-){2}[0-9]+$/i;
    var markerPattern = /^document-([1-9][0-9]*)[.]jsx$/i;
    var cleanupName = 'cleanup.jsx';
    var cleanupToolsName = 'cleanup-tools.jsx';
    var markerSource = '// MT-Script CS4 document marker.\n';


    function fileHandler(listener, eventType) {
        if (listener.eventType !== eventType) return null;
        var handler = listener.handler;
        return handler && typeof handler !== 'function' && handler.fsName ? handler : null;
    }


    function sessionCleanupListener() {
        var listeners = app.eventListeners, i, handler, folder;
        for (i = 0; i < listeners.length; i++) {
            handler = fileHandler(listeners.item(i), 'afterClose');
            if (!handler || pathKey(handler.name) !== cleanupName) continue;
            folder = handler.parent;
            if (!folder.alias && sessionFolderPattern.test(folder.name) &&
                    pathKey(folder.parent.fsName) === pathKey(Folder.temp.fsName)) return listeners.item(i);
        }
        return null;
    }


    function writeScript(file, body) {
        file.encoding = 'UTF-8';
        if (!file.open('w')) {
            throw Error('CS4: не удалось создать временный JSX / Cannot create temporary JSX: ' + file.fsName);
        }

        var written, closed;
        try {
            written = file.write(body);
        } finally {
            closed = file.close();
        }
        if (!written || !closed) {
            throw Error('CS4: не удалось записать временный JSX / Cannot write temporary JSX: ' + file.fsName);
        }
    }


    /**
     * Файловый afterClose определяет выделенную папку именно активного сеанса.
     * В CS4 обработчики событий существуют до завершения InDesign, на диск
     * документа не сохраняются. Метки приложения могут пережить перезапуск,
     * поэтому каталог сеанса узнаём по живому обработчику, а не по метке.
     */
    function createSessionFolder() {
        var id = new Date().getTime() + '-' + Math.floor(Math.random() * 2147483647);
        var counter = 0, folder;
        do {
            folder = new Folder(Folder.temp.fullName + '/mt-script-cs4-' + id + '-' + (++counter));
        } while (folder.exists);
        if (!folder.create()) {
            throw Error('CS4: не удалось создать временную папку / Cannot create temporary folder: ' + folder.fsName);
        }

        var cleanup = new File(folder.fullName + '/' + cleanupName);
        var toolsCopy = new File(folder.fullName + '/' + cleanupToolsName);
        var copyStarted = false;
        try {
            // Уборка работает после переноса установки даже без исходного JSX.
            // Храним копию модуля рядом с собственным обработчиком afterClose.
            if (toolsCopy.exists) throw Error('CS4: файл уборки уже существует / Cleanup tools already exist: ' + toolsCopy.fsName);
            copyStarted = true;
            if (!moduleFile.copy(toolsCopy)) {
                throw Error('CS4: не удалось скопировать модуль уборки / Cannot copy cleanup tools: ' + toolsCopy.fsName);
            }
            // Используем отдельный реальный JSX, чтобы обработчик работал и в
            // основном, и в именованных движках. Ошибка уборки не мешает закрытию.
            // Полное имя в URI хранит буквальный % как %25. Это сохраняет
            // пути с именами вроде «папка%20формул» при новом вызове File.
            var cleanupPath = stringLiteral(cleanup.fullName).replace(/[\x80-\uffff]/g, unicodeEscape);
            var modulePath = stringLiteral(toolsCopy.fullName).replace(/[\x80-\uffff]/g, unicodeEscape);
            writeScript(cleanup,
                '(function () {\n' +
                '    try {\n' +
                '        var cleanupFile = new File(' + cleanupPath + ');\n' +
                '        var moduleFile = new File(' + modulePath + ');\n' +
                '        var createTools = $.evalFile(moduleFile);\n' +
                '        createTools(moduleFile).cleanupClosedDocuments(cleanupFile);\n' +
                '    } catch (ignoredCleanupError) {}\n' +
                '})();\n');
            app.addEventListener('afterClose', cleanup, false);
        } catch (err) {
            // При неудачной установке не оставляем файл, если обработчик
            // достоверно не зарегистрирован. Живой обработчик сохраняет файл.
            try {
                var registered = sessionCleanupListener();
                if (!registered || pathKey(registered.handler.fsName) !== pathKey(cleanup.fsName)) {
                    if (cleanup.exists) cleanup.remove();
                    if (copyStarted && toolsCopy.exists && !toolsCopy.alias) toolsCopy.remove();
                    folder.remove();
                }
            } catch (ignoredCleanupError) {}
            throw err;
        }
        return folder;
    }


    function documentMarker(doc, folder) {
        var listeners = doc.eventListeners, i, handler;
        for (i = 0; i < listeners.length; i++) {
            handler = fileHandler(listeners.item(i), 'beforeClose');
            if (handler && pathKey(handler.parent.fsName) === pathKey(folder.fsName) &&
                    markerPattern.test(handler.name)) return handler;
        }
        return null;
    }


    function hasMarkerContents(file) {
        // Проверяем и точное содержимое. Другой файл с похожим именем
        // остаётся на месте даже внутри служебной временной папки.
        if (file.length > markerSource.length + 4) return false;
        file.encoding = 'UTF-8';
        if (!file.open('r')) return false;
        try {
            return file.read(markerSource.length + 2).replace(/\r\n/g, '\n') === markerSource;
        } finally {
            file.close();
        }
    }


    /**
     * Удаляем только файлы закрытых документов из выделенной папки сеанса.
     * При ошибке чтения списка документов или их событий удаление не начнётся.
     * beforeClose сам ничего не удаляет: запрос на закрытие ещё может отмениться.
     */
    function cleanupClosedDocuments(cleanupFile) {
        var registered = sessionCleanupListener();
        if (!registered || pathKey(registered.handler.fsName) !== pathKey(cleanupFile.fsName)) return;

        var folder = cleanupFile.parent;
        var liveMarkers = {}, openNames = {}, liveCount = 0, i, doc, name, marker;
        for (i = 0; i < app.documents.length; i++) {
            doc = app.documents.item(i);
            name = '$' + pathKey(doc.name);
            // По имени может разрешиться другой экземпляр. Пока в CS4
            // открыты одноимённые документы, уборку откладываем целиком.
            if (openNames[name]) return;
            openNames[name] = true;
            marker = documentMarker(doc, folder);
            if (marker) {
                liveMarkers[pathKey(marker.name)] = true;
                liveCount++;
            }
        }

        var entries = folder.getFiles(), entry;
        for (i = 0; i < entries.length; i++) {
            entry = entries[i];
            if (entry instanceof File && !entry.alias && markerPattern.test(entry.name) &&
                    !liveMarkers[pathKey(entry.name)] && hasMarkerContents(entry)) entry.remove();
        }

        // Без открытых документов обработчик больше не нужен. Сначала убираем
        // регистрацию. Если ОС удерживает исполняемый файл, оставляем его в
        // выделенной временной папке и не трогаем файлы других сеансов.
        if (!liveCount) {
            registered.remove();
            cleanupFile.remove();
            // Старый afterClose при обновлении на месте загружает установленный
            // модуль. Удаляем только копию, из которой запущена текущая уборка.
            var toolsCopy = new File(folder.fullName + '/' + cleanupToolsName);
            if (!toolsCopy.alias && pathKey(moduleFile.fsName) === pathKey(toolsCopy.fsName)) {
                toolsCopy.remove();
            }
            folder.remove();
        }
    }


    function reserveDocumentNumber() {
        var numberKey = 'MT-Script.CS4.DocumentNumber.v2';
        var stored = app.extractLabel(numberKey);
        var last = stored ? Number(stored) :
            Number(app.extractLabel('MT-Script.CS4.DocumentInstances.v1').split('\n')[0]);

        if (!isFinite(last) || last < 0 || last !== Math.floor(last) || last >= 2147483647) {
            throw Error('CS4: недопустимый номер публикации / Invalid document number.');
        }

        // Резервируем номер до записи файла и добавления события. При ошибке
        // возможен пропуск номера, но прежний номер никогда не выдаётся снова.
        app.insertLabel(numberKey, String(last + 1));
        return last + 1;
    }


    /**
     * Номер экземпляра записан в имени файла, прикреплённого к самому
     * открытому документу. Имя INDD и native EventListener.id не участвуют
     * в вычислении номера, поэтому Save As и повторное использование ID
     * события не связывают документ с запросом другого экземпляра.
     *
     * onlyExisting используется при обратном вызове и ничего не создаёт.
     */
    function documentId(doc, onlyExisting) {
        if (!doc || !doc.isValid) {
            if (onlyExisting) return null;
            throw Error('CS4: документ закрыт / Document is closed.');
        }

        // В CS4 app.activeDocument может разрешаться по имени. Два открытых
        // одноимённых INDD не позволяют доказать принадлежность ссылки.
        var name = pathKey(doc.name), matching = 0, i;
        for (i = 0; i < app.documents.length; i++) {
            if (pathKey(app.documents.item(i).name) === name) matching++;
        }
        if (matching !== 1) {
            if (onlyExisting) return null;
            throw Error('CS4: невозможно однозначно определить публикацию / ' +
                'Cannot uniquely identify the open document: ' + doc.name);
        }

        var registered = sessionCleanupListener();
        var folder = registered ? registered.handler.parent : null;
        var marker = folder ? documentMarker(doc, folder) : null;
        if (marker) return Number(markerPattern.exec(marker.name)[1]);
        if (onlyExisting) return null;

        var number = reserveDocumentNumber();
        if (!folder) folder = createSessionFolder();
        marker = new File(folder.fullName + '/document-' + number + '.jsx');
        if (marker.exists) {
            throw Error('CS4: временная метка уже существует / Document marker already exists: ' + marker.fsName);
        }

        // В этом обработчике нет действий с документом или файлами.
        try {
            writeScript(marker, markerSource);
        } catch (writeError) {
            try {
                if (marker.exists) marker.remove();
            } catch (ignoredCleanupError) {}
            throw writeError;
        }

        try {
            doc.addEventListener('beforeClose', marker, false);
        } catch (listenerError) {
            try {
                // При сбое регистрации проверяем, осталась ли живая ссылка
                // на файл. Ошибка чтения DOM сохраняет файл до afterClose.
                var attached = documentMarker(doc, folder);
                if (!attached || pathKey(attached.fsName) !== pathKey(marker.fsName)) marker.remove();
            } catch (ignoredCleanupError) {}
            throw listenerError;
        }
        return number;
    }


    /**
     * До CS5 объект страницы может быть непосредственным родителем фрейма.
     * Для группы поднимаемся по parent, для символа привязки переходим к
     * содержащему его текстовому фрейму. У вытесненного текста фрейма нет.
     * На монтажном столе цепочка заканчивается разворотом, а не страницей.
     */
    function parentPage(item) {
        var current = item, kind, frames;
        while (current && current.isValid) {
            kind = current.constructor.name;
            if (kind === 'Page') return current;
            if (kind === 'Spread' || kind === 'MasterSpread' ||
                    kind === 'Document' || kind === 'Application') {
                return null;
            }

            if (kind === 'Character' || kind === 'InsertionPoint') {
                frames = current.parentTextFrames;
                if (!frames || !frames.length) return null;
                current = frames[0];
            } else {
                current = current.parent;
            }
        }
        return null;
    }


    /**
     * Подготавливает строковый литерал JavaScript для пути и для одного
     * аргумента. Передаём текст как данные, включая кавычки, обратную косую
     * черту, переводы строк и разделители Unicode U+2028/U+2029.
     */
    function stringLiteral(value) {
        return '"' + String(value).replace(/["\\\x00-\x1f\u2028\u2029]/g, unicodeEscape) + '"';
    }


    function unicodeEscape(ch) {
        var digits = ch.charCodeAt(0).toString(16);
        return '\\u' + ('0000' + digits).slice(-4);
    }


    /**
     * В руководстве Adobe для CS4–CS6 позиционные аргументы doScript
     * документированы для вызова верхнего уровня. Выполняем такой вызов
     * отдельной короткой программой, сохраняя File, язык и массив строк.
     * Целевой JSX сам выбирает свой #targetengine. Внешние scriptArgs,
     * включая идентификаторы запроса и блокировки, не перезаписываются.
     */
    function doFileWithArguments(file, args) {
        var values = [], i;
        for (i = 0; i < args.length; i++) {
            values.push(stringLiteral(args[i]));
        }
        // Конструктору File передаём URI, чтобы сохранить буквальные проценты в пути.
        var command = 'app.doScript(new File(' + stringLiteral(file.fullName) +
            '), ScriptLanguage.JAVASCRIPT, [' + values.join(',') + ']);';
        return app.doScript(command, ScriptLanguage.JAVASCRIPT);
    }


    return {
        documentId: documentId,
        cleanupClosedDocuments: cleanupClosedDocuments,
        parentPage: parentPage,
        doFileWithArguments: doFileWithArguments
    };
}))(new File($.fileName));
        MTCS4DocumentId = mtLegacy.documentId;
    }



function MTCreateUI(folder) {
    var pairs = [], api = {ru: false, language: 'English'};
    function safe(value) { try { return value === null || value === undefined ? '' : String(value); } catch (ignored) { return ''; } }
    function property(value, key) { try { return value && value[key]; } catch (ignored) { return undefined; } }
    function choose(value) {
        api.ru = /^(Russian|ru)$/i.test(safe(value).replace(/^\s+|\s+$/g, ''));
        api.language = api.ru ? 'Russian' : 'English';
    }
    function loadFolder(parent) {
        choose('English');
        if (!parent) return api.language;
        var file, opened = false, raw = '', problem = '', i, section = '', m, value, lines, text = '', start = 0, little;
        try {
            parent = new Folder(parent.fsName || parent.fullName || String(parent));
            file = new File(parent.fullName + '/mtscript.ini');
            if (!file.exists) return api.language;
            file.encoding = 'BINARY';
            if (!file.open('r')) return api.language;
            opened = true;
            // File.open can detect an encoding and skip its BOM; read all original bytes.
            file.encoding = 'BINARY';
            if (!file.seek(0, 0)) return api.language;
            raw = file.read();
            problem = file.error;
            if (problem || typeof raw !== 'string' || raw.length !== Number(file.length)) return api.language;
            if (raw.substr(0, 2) === '\xFF\xFE' || raw.substr(0, 2) === '\xFE\xFF' ||
                (raw.length > 1 && (raw.charCodeAt(0) === 0 || raw.charCodeAt(1) === 0))) {
                little = raw.substr(0, 2) === '\xFF\xFE' || (raw.substr(0, 2) !== '\xFE\xFF' && raw.charCodeAt(1) === 0);
                start = raw.substr(0, 2) === '\xFF\xFE' || raw.substr(0, 2) === '\xFE\xFF' ? 2 : 0;
                if ((raw.length - start) % 2) return api.language;
                for (i = start; i < raw.length; i += 2)
                    text += String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) << 8) :
                        (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1));
            } else {
                // Section/key/language names are ASCII in UTF-8 and legacy ANSI files.
                text = raw.substr(0, 3) === '\xEF\xBB\xBF' ? raw.substring(3) : raw;
            }
            lines = text.split(/\r\n|\r|\n/);
            for (i = 0; i < lines.length; i++) {
                m = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
                if (m) { section = m[1].replace(/^\s+|\s+$/g, '').toLowerCase(); continue; }
                if (section !== 'general') continue;
                m = /^\s*Language\s*=\s*(.*?)\s*$/i.exec(lines[i]);
                if (m) {
                    value = m[1];
                    if (value.length > 1 && ((value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') ||
                        (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'"))) value = value.substring(1, value.length - 1);
                    choose(value);
                }
            }
            // Retain compatibility with the existing 18-line settings format.
            if (!section && lines.length > 14 && /^(PC|Mac)$/i.test(lines[13].replace(/^\s+|\s+$/g, '')))
                choose(lines[14]);
        } catch (ignoredRead) {
            choose('English');
        } finally {
            if (opened) { try { if (!file.close()) choose('English'); } catch (ignoredClose) { choose('English'); } }
        }
        return api.language;
    }
    function text(en, russian) { return api.ru ? russian : en; }
    function record(original, en, russian) {
        original = safe(original);
        if (russian === undefined) russian = en;
        if (!original) return original;
        var i;
        for (i = 0; i < pairs.length; i++) if (pairs[i][0] === original) { pairs[i][1] = safe(en); pairs[i][2] = safe(russian); return original; }
        pairs.push([original, safe(en), safe(russian)]);
        return original; // The original message returned to reports/logs is unchanged.
    }
    function attach(error, en, russian) {
        var original = safe(property(error, 'message')) || safe(error);
        record(original, en, russian);
        try { error.mtUiMessage = text(en, russian === undefined ? en : russian); } catch (ignoredAttach) {}
        return error; // Never change Error.message, codes or original metadata.
    }
    function prefix(error, en, russian) {
        var original = safe(property(error, 'message')) || safe(error), tail;
        if (original.indexOf(en) === 0) tail = original.substring(en.length);
        else if (original.indexOf(russian) === 0) tail = original.substring(russian.length);
        else return error;
        return attach(error, en + tail, russian + tail);
    }
    function display(value) {
        var result = safe(value), i, at, end, positions = [], pair, paths = [], combined = [], match, pathPattern, j, inPath;
        var bilingual = /[\u0400-\u04ff].*[ \t]\/[ \t]+[A-Za-z]|[A-Za-z].*[ \t]\/[ \t]+[\u0400-\u04ff]/;
        // Keep the existing combined Russian/English constructions unchanged.
        pathPattern = /[^\r\n]+/g;
        while ((match = pathPattern.exec(result)) !== null) if (bilingual.test(match[0])) combined.push([match.index, match.index + match[0].length]);
        // A user path/name can contain the same words as a registered message.
        pathPattern = /(?:[A-Za-z]:[\\\/]|\\\\|\b[A-Za-z][A-Za-z0-9+.-]*:\/\/)[^\r\n]*/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index, match.index + match[0].length]);
        pathPattern = /(?:^|[\s"'=])(\/[^\s\/][^\r\n]*)/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index + match[0].length - match[1].length, match.index + match[0].length]);
        pathPattern = /(?:^|\r\n|\r|\n)(?:fileName|File|Файл|Path|Путь|Folder|Папка):[ \t]*([^\r\n]*)/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index + match[0].length - match[1].length, match.index + match[0].length]);
        pathPattern = /\b(?:name|fileName|file|path|folder)=([^;|\r\n]*?)(?=:[ \t]|[ \t]*;[ \t]|[ \t]*\|[ \t]|$)/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index + match[0].length - match[1].length, match.index + match[0].length]);
        // Translate recorded complete messages once, without rescanning translated text.
        for (i = 0; i < pairs.length; i++) {
            pair = pairs[i]; at = 0;
            while ((at = result.indexOf(pair[0], at)) >= 0) {
                inPath = false;
                for (j = 0; j < paths.length; j++) if (at >= paths[j][0] && at < paths[j][1]) { inPath = true; break; }
                for (j = 0; !inPath && j < combined.length; j++) if (at < combined[j][1] && at + pair[0].length > combined[j][0]) inPath = true;
                if (!inPath) positions.push({at: at, end: at + pair[0].length, value: text(pair[1], pair[2])});
                at += pair[0].length;
            }
        }
        positions.sort(function(a, b) { return a.at - b.at || b.end - a.end; });
        var out = [], cursor = 0;
        for (i = 0; i < positions.length; i++) {
            pair = positions[i];
            if (pair.at < cursor) continue;
            out.push(result.substring(cursor, pair.at), pair.value); cursor = pair.end;
        }
        out.push(result.substring(cursor));
        result = out.join('');
        return result.replace(/(^|\r\n|\r|\n)(name|number|line|fileName):([^\r\n]*)/g, function(all, before, key, detail) {
            if (bilingual.test(all)) return all;
            return before + (api.ru ? ({name: 'Тип', number: 'Номер', line: 'Строка', fileName: 'Файл'})[key] : key) + ':' + detail;
        });
    }
    function errorText(error) {
        var result = safe(property(error, 'mtUiMessage')) || display(safe(property(error, 'message')) || safe(error));
        var keys = ['number', 'line', 'fileName'], labels = ['Номер', 'Строка', 'Файл'], i, value;
        for (i = 0; i < keys.length; i++) {
            value = property(error, keys[i]);
            if (value !== null && value !== undefined && safe(value) !== '')
                result += '\n' + (api.ru ? labels[i] : keys[i]) + ': ' + safe(value);
        }
        return result;
    }
    function localize(value) {
        var result = value && typeof value === 'object' ? (api.ru && value.ru !== undefined ? value.ru : value.en) : value;
        result = safe(result);
        var args = arguments;
        return result.replace(/%(\d+)/g, function(all, index) { index = Number(index); return index > 0 && index < args.length ? safe(args[index]) : all; });
    }
    api.text = text; api.record = record; api.attach = attach; api.prefix = prefix; api.display = display;
    api.errorText = errorText; api.localize = localize; api.loadFolder = loadFolder;
    api.setLanguage = choose;
    loadFolder(folder);
    return api;
}
var MTUI = MTCreateUI(null); // No INI read; all executable functionality is in this JSX.


var title = 'MT-Mathtype2MathML';
var scriptFile = new File($.fileName), scriptFolder = scriptFile.parent;
var requestId = String(new Date().getTime()) + '-' + String(Math.floor(Math.random() * 2147483647));
var targetDoc = null, settings = {language: MTUI.language, showProgress: true};
var settingsErrors = [];
var perfStarted = new Date().getTime();
try { if (app.documents.length) targetDoc = app.activeDocument; } catch (ignoredActiveDocument) {}
var mtCS4OriginalId = null, mtCS4IdentityError = null;
if (mtIsCS4 && targetDoc) {
    try {
        // Фиксируем экземпляр до открытия временных документов и вызовов
        // MTFileTools. При дальнейших проверках новый маркер создавать нельзя.
        targetDoc = targetDoc.getElements()[0];
        mtCS4OriginalId = MTCS4DocumentId(targetDoc);
    } catch (captureError) {
        mtCS4IdentityError = captureError;
    }
}

// No external settings files or services. The target style is MT-LaTex.
settings = {language: MTUI.language, showProgress: true};
MTUI.setLanguage(settings.language);
        function MTCreateProgress(title, enabled) {
            // MT-PROGRESS-THROTTLE-250: общий предел перерисовки для всех фаз.
            var w = null, failed = false, closing = false, cancelRequested = false;
            var lastCompleted = 0, logicalTotal = 0, lastPaint = 0;
            var paintedPhase = null, paintedPath = null, paintedTotal = -1, paintedCompleted = -1;
            var paintedCount = null, paintedVisible = null;
            function warn(error) {
                try {
                    if (MTJournal) MTJournal.write('WARN', 'PROGRESS_UI', title, String(error));
                    else $.writeln('[' + title + ' progress] ' + String(error));
                } catch (ignoredProgressLog) {}
            }
            function close() {
                var old = w;
                w = null;
                closing = true;
                if (old) try { old.close(); }
                catch (closeError) { w = old; failed = true; warn(closeError); }
                lastCompleted = 0;
                logicalTotal = 0;
                lastPaint = 0;
                paintedPhase = null;
                paintedPath = null;
                paintedTotal = -1;
                paintedCompleted = -1;
                paintedCount = null;
                paintedVisible = null;
            }
            function update(phase, completed, total, path, force) {
                if (!enabled || failed || cancelRequested) return;
                try {
                    total = Math.max(0, Number(total) || 0);
                    completed = Math.max(0, Math.min(total, Number(completed) || 0));
                    lastCompleted = completed;
                    logicalTotal = total;
                    var now = new Date().getTime();
                    var elapsed = now - lastPaint;
                    if (w && !force && elapsed >= 0 && elapsed < 250) return;
                    if (!w) {
                        closing = false;
                        w = new Window('palette', title, undefined, {closeButton: false});
                        w.orientation = 'column';
                        w.alignChildren = ['fill', 'top'];
                        w.onClose = function() { return closing; };
                        w.phaseText = w.add('statictext', undefined, '');
                        w.phaseText.preferredSize = [520, 24];
                        w.fileText = w.add('statictext', undefined, '');
                        w.fileText.preferredSize = [520, 22];
                        w.bar = w.add('progressbar', undefined);
                        w.bar.preferredSize = [520, 18];
                        w.countText = w.add('statictext', undefined, '');
                        w.countText.preferredSize = [520, 22];
                        w.cancelButton = w.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                        w.cancelButton.onClick = function() {
                            if (!w || closing || cancelRequested) return;
                            cancelRequested = true;
                            try {
                                w.cancelButton.enabled = false;
                                w.phaseText.text = MTUI.text('Stopping after the current step', 'Остановка после текущего этапа');
                            } catch (progressError) { warn(progressError); }
                        };
                    }
                    // Нативный File читается только тогда, когда UI действительно обновляется.
                    var pathText = path ? File.decode(new File(path).name) : '';
                    var countText = total ? completed + ' / ' + total + ' (' + Math.floor(completed * 100 / total) + '%)' :
                        'Пожалуйста, подождите / Please wait';
                    var visible = total > 0;
                    var maxValue = Math.max(1, total);
                    if (phase !== paintedPhase) w.phaseText.text = MTUI.display(phase);
                    if (pathText !== paintedPath) w.fileText.text = pathText;
                    if (maxValue !== Math.max(1, paintedTotal)) {
                        // Сначала уменьшаем значение, если новый максимум меньше старого значения.
                        if (paintedCompleted > maxValue) { w.bar.value = 0; paintedCompleted = 0; }
                        w.bar.maxvalue = maxValue;
                    } else if (paintedTotal < 0) w.bar.maxvalue = maxValue;
                    if (completed !== paintedCompleted) w.bar.value = completed;
                    if (visible !== paintedVisible) w.bar.visible = visible;
                    if (countText !== paintedCount) w.countText.text = countText;
                    if (!w.visible) { w.show(); w.active = true; }
                    if (w.visible) w.update();
                    lastPaint = new Date().getTime();
                    paintedPhase = phase;
                    paintedPath = pathText;
                    paintedTotal = total;
                    paintedCompleted = completed;
                    paintedCount = countText;
                    paintedVisible = visible;
                } catch (progressError) {
                    failed = true;
                    close();
                    warn(progressError);
                }
            }
            return {update: update, close: close, cancelled: function() { return cancelRequested; }};
        }

        // In-memory diagnostics only: standalone converter does not create a journal.
        var MTJournal = {
            bind: function(){}, write: function(){return true;}, allows: function(){return false;},
            error: function(){}, errorInfo: function(e){return String(e && e.message !== undefined ? e.message : e);},
            path: function(){return '';}, finish: function(){}, failed: function(){return false;}
        };

// Everything below is local to this invocation: there is no resident job state,
// shared INI command, MathType process, timer, callback, or second JSX script.
var progress = MTCreateProgress(title, settings.showProgress);
var rows = [], ready = [], results = [], notes = [], sourceCount = 0;
var skipped = 0, replaced = 0, simplified = 0, overflowCount = 0;
var adapter = null, temporaryRoot = null, temporaryDocuments = [];
var committed = false, mutationStarted = false, rollbackConfirmed = false;
var transactionName = title + ' [' + requestId + ']';
var savedPreferences = [], fatal = '', rollbackFailure = '', logFailed = false;
var touchedRows = [];
var resultPositions = {}, latexStyle = null;
var perfEnabled = MTJournal.allows('PERF'), perfSince = perfStarted, perfPhase = 'settings', perfFields = [];

function text(en, ru) { return MTUI.text(en, ru); }
function trim(value) { return String(value).replace(/^\s+|\s+$/g, ''); }
function optional(value, name) { try { return value[name]; } catch (ignored) { return null; } }
function kind(value) { try { return value.constructor.name; } catch (ignored) { return ''; } }
function valid(value) {
    try { return value !== null && value !== undefined && value.isValid !== false; }
    catch (ignored) { return false; }
}
function concrete(value) {
    if (!valid(value)) throw Error(text('The object is no longer available.', 'Объект больше недоступен.'));
    return value.getElements ? value.getElements()[0] : value;
}
function list(collection) {
    var out = [], i;
    if (!collection) return out;
    for (i = 0; i < collection.length; i++) out.push(concrete(collection.item ? collection.item(i) : collection[i]));
    return out;
}
function identity(value) {
    value = concrete(value);
    var type = kind(value), id;
    if (mtHostVersion >= 6 && mtHostVersion < 9 && type === 'Cell') {
        // Смещения вставок и места замен различаем по таблице и ячейке.
        // У двух ячеек из разных таблиц может совпасть Cell.id.
        return 'Table:' + String(value.parentRow.parent.id) + ':Cell:' + String(value.id);
    }
    // Text ranges are addressed by specifier; Character has no DOM id.
    if (/^(Character|InsertionPoint|Text|TextStyleRange|TextColumn|Paragraph|Line|Word)$/.test(type))
        return String(value.toSpecifier());
    // Resolve the primitive here: a host property must not escape this try.
    try {
        id = value.id;
        if (id !== null && id !== undefined) {
            id = Number(id);
            if (isFinite(id)) return type + ':' + String(id);
        }
    } catch (ignoredIdentity) {}
    return String(value.toSpecifier());
}
function normalizedPath(value) {
    var result = new File(String(value)).fsName;
    return String($.os).toLowerCase().indexOf('windows') >= 0 ? result.toLowerCase() : result;
}
function errorInfo(error) { return MTJournal.errorInfo(error); }
function audit(level, action, subject, detail) {
    if (!MTJournal.write(level, action, subject || '', 'RequestId=' + requestId + '; ' + (detail || '')))
        logFailed = true;
}
function advance(phase, done, total, path, force) {
    progress.update(phase, done, total, path || '', force);
    return !progress.cancelled();
}

/** ASCII INI keys can be inspected in legacy ANSI and UTF-8 byte strings.
 * Keep the original bytes and encoding for a possible local-only update.
 */
function readSettingsBytes(file) {
    if (!file || !file.exists) return null;
    var input = new File(file.fullName), opened = false, raw;
    try {
        input.encoding = 'BINARY';
        if (!input.open('r')) throw Error('Read settings: ' + input.fsName + '; ' + input.error);
        opened = true;
        input.encoding = 'BINARY';
        if (!input.seek(0, 0)) throw Error('Seek settings: ' + input.fsName);
        raw = input.read();
        if (input.error || typeof raw !== 'string' || raw.length !== Number(input.length))
            throw Error('Read settings: ' + input.fsName + '; ' + input.error);
        return raw;
    } finally { if (opened && !input.close()) throw Error('Close settings: ' + input.fsName); }
}
function decodeSettings(raw, file) {
    if (raw === null) return {source: '', prefix: '\xFF\xFE', little: true};
    var source = '', i, start = 0, little = null;
    if (raw.substr(0, 2) === '\xFF\xFE' || raw.substr(0, 2) === '\xFE\xFF' ||
        (raw.length > 1 && (raw.charCodeAt(0) === 0 || raw.charCodeAt(1) === 0))) {
        little = raw.substr(0, 2) === '\xFF\xFE' ||
            (raw.substr(0, 2) !== '\xFE\xFF' && raw.charCodeAt(1) === 0);
        start = /^(\xFF\xFE|\xFE\xFF)/.test(raw) ? 2 : 0;
        if ((raw.length - start) % 2) throw Error('Odd UTF-16 settings length: ' + file.fsName);
        for (i = start; i < raw.length; i += 2)
            source += String.fromCharCode(little ? (raw.charCodeAt(i) & 255) + ((raw.charCodeAt(i + 1) & 255) << 8) :
                ((raw.charCodeAt(i) & 255) << 8) + (raw.charCodeAt(i + 1) & 255));
    } else {
        start = raw.substr(0, 3) === '\xEF\xBB\xBF' ? 3 : 0;
        source = raw.substring(start);
    }
    return {source: source, prefix: raw.substring(0, start), little: little};
}
function encodeSettings(source, fmt) {
    if (fmt.little === null) return fmt.prefix + source;
    var bytes = [fmt.prefix], i, code;
    for (i = 0; i < source.length; i++) {
        code = source.charCodeAt(i);
        bytes.push(String.fromCharCode(fmt.little ? code & 255 : code >>> 8,
            fmt.little ? code >>> 8 : code & 255));
    }
    return bytes.join('');
}
function settingsLines(file) {
    var raw = readSettingsBytes(file);
    return raw === null ? null : decodeSettings(raw, file).source.split(/\r\n|\r|\n/);
}
function settingsFile(folder) {
    return new File(folder.fullName + '/mtscript.ini');
}
function latexDelimiters(value) {
    var token = trim(value.replace(/^(["'])([\s\S]*)\1$/, '$2')).toLowerCase();
    if (token === 'parentheses') return {open: '\\(', close: '\\)'};
    if (token === 'singledollar') return {open: '$', close: '$'};
    return {open: '\\[', close: '\\]'};
}
function mergeSettings(file, destination, isLocal) {
    var lines = settingsLines(file), section = '', hasSection = false, i, match, key, value;
    if (!lines) return;
    function set(name, rawValue) {
        var clean = trim(rawValue);
        if (clean.length > 1 && ((clean.charAt(0) === '"' && clean.charAt(clean.length - 1) === '"') ||
            (clean.charAt(0) === "'" && clean.charAt(clean.length - 1) === "'"))) clean = clean.substring(1, clean.length - 1);
        if (name === 'language') {
            if (!/^(Russian|English|ru|en)$/i.test(clean)) throw Error('Invalid General/Language: ' + file.fsName);
            destination.language = /^(Russian|ru)$/i.test(clean) ? 'Russian' : 'English';
        } else {
            if (!/^(true|false|1|0)$/i.test(clean)) throw Error('Invalid General/ShowProgress: ' + file.fsName);
            destination.showProgress = /^(true|1)$/i.test(clean);
        }
    }
    for (i = 0; i < lines.length; i++) {
        match = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
        if (match) { section = trim(match[1]).toLowerCase(); hasSection = true; continue; }
        if (section !== 'general' && !(isLocal && section === 'latex2mathtype')) continue;
        match = /^\s*([^=]+)\s*=\s*(.*?)\s*$/.exec(lines[i]);
        if (!match) continue;
        key = trim(match[1]).toLowerCase(); value = match[2];
        if (section === 'general' && (key === 'language' || key === 'showprogress')) set(key, value);
        // Use the same publication setting as the reverse conversion.
        if (section === 'latex2mathtype' && key === 'delimiter') destination.latexTags = latexDelimiters(value);
    }
    if (!hasSection && lines.length > 14 && /^(PC|Mac)$/i.test(trim(lines[13]))) {
        set('language', lines[14]); set('showprogress', lines[7]);
    }
}
function loadSettings(document) {
    var values = {language: MTUI.language, showProgress: true, latexTags: latexDelimiters('')},
        globalFile = settingsFile(scriptFolder);
    mergeSettings(globalFile, values, false);
    var folder = optional(document, 'filePath');
    if (folder) {
        var localFile = settingsFile(folder);
        if (normalizedPath(localFile.fsName) !== normalizedPath(globalFile.fsName)) mergeSettings(localFile, values, true);
    }
    return values;
}

function publicationSettingsFile(document) {
    var path = optional(document, 'filePath');
    if (!optional(document, 'saved') || !path)
        throw Error(text('Save the publication before converting MathType to MathML.',
            'Сохраните публикацию перед преобразованием MathType в MathML.'));
    var folder = new Folder(path.fullName);
    if (!folder.exists)
        throw Error(text('Publication folder is unavailable. ', 'Папка публикации недоступна. ') + folder.fsName);
    var publication = folder.alias ? folder.resolve() : folder;
    var kit = scriptFolder.alias ? scriptFolder.resolve() : scriptFolder;
    var file = settingsFile(folder), globalFile = settingsFile(scriptFolder);
    var globalTarget = globalFile.alias ? globalFile.resolve() : globalFile;
    var localTarget = publication && folder.alias ? new File(publication.fullName + '/' + file.name) : file;
    if (!publication || !kit || !globalTarget || file.alias || localTarget.alias ||
        normalizedPath(publication.fsName) === normalizedPath(kit.fsName) ||
        normalizedPath(localTarget.fsName) === normalizedPath(globalTarget.fsName))
        throw Error(text('A separate local settings file is required. ',
            'Требуется отдельный локальный файл настроек. ') + file.fsName);
    return file;
}
function styleSetting(source) {
    var lines = source.split(/\r\n|\r|\n/), section = '', value = '', i, match;
    for (i = 0; i < lines.length; i++) {
        match = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
        if (match) { section = trim(match[1]).toLowerCase(); continue; }
        if (section !== 'mathtype2latex') continue;
        match = /^\s*CharacterStyle\s*=\s*(.*?)\s*$/i.exec(lines[i]);
        if (match) value = match[1].replace(/^(["'])([\s\S]*)\1$/, '$2');
    }
    return value;
}
function migrateLegacySettings(source, newline, file) {
    var lines = source.split(/\r\n|\r|\n/), i, j, row, out = [], legacy = false;
    for (i = 0; i < lines.length; i++) {
        if (/^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.test(lines[i])) return source;
        if (trim(lines[i]) && !/^\s*[;#]/.test(lines[i])) legacy = true;
    }
    if (!legacy) return source;
    // The final split entry after one terminating line break is not a field.
    if (/[\r\n]$/.test(source)) lines.pop();
    if (lines.length < 15 || !/^(PC|Mac)$/i.test(trim(lines[13])) ||
        !/^(Russian|English|ru|en)$/i.test(trim(lines[14])))
        throw Error(text('Unrecognized local settings file. ', 'Неизвестный формат локального файла настроек. ') + file.fsName);
    // Indices match the positional schema used by MT-Dialog and the R7 scripts.
    var sections = [
        ['General', [7, 'ShowProgress'], [9, 'ShowGateStatus'], [13, 'Platform'], [14, 'Language']],
        ['Equations', [1, 'BaselineShift'], [2, 'SpaceAbove'], [3, 'SpaceBelow'], [4, 'ApplyLeading'],
            [5, 'ScalePercent'], [6, 'ApplyScale'], [8, 'CheckDuplicates'], [10, 'UseSingleLineSpaceBelow'],
            [11, 'SingleLineSpaceBelow'], [12, 'CheckParagraphTransitions'], [16, 'Format']],
        ['Conversion', [15, 'PreferencesFile'], [17, 'LastPreferencesFile']]
    ];
    if (lines[0]) out.push('; ' + lines[0]);
    for (i = 18; i < lines.length; i++) if (lines[i]) out.push('; ' + lines[i]);
    for (i = 0; i < sections.length; i++) {
        row = sections[i];
        if (row[1][0] >= lines.length) continue;
        out.push('[' + row[0] + ']');
        for (j = 1; j < row.length; j++)
            if (row[j][0] < lines.length) out.push(row[j][1] + '=' + lines[row[j][0]]);
        out.push('');
    }
    return out.join(newline);
}
function writeStyleSetting(source, value, file) {
    var newline = (source.match(/\r\n|\r|\n/) || ['\r\n'])[0];
    source = migrateLegacySettings(source, newline, file);
    var lines = source.match(/[^\r\n]+(?:\r\n|\r|\n)?|\r\n|\r|\n/g) || [];
    var section = '', found = false, insertAt = -1, key = 'CharacterStyle=' + value, i, match, line;
    for (i = 0; i < lines.length; i++) {
        line = lines[i].replace(/[\r\n]+$/, '');
        match = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(line);
        if (match) section = trim(match[1]).toLowerCase();
        if (section !== 'mathtype2latex') continue;
        insertAt = i + 1;
        if (!match && /^\s*CharacterStyle\s*=/i.test(line)) {
            lines[i] = found ? '' : key + lines[i].substring(line.length);
            found = true;
        }
    }
    if (!found) {
        if (insertAt < 0) {
            if (source && !/[\r\n]$/.test(source)) lines.push(newline);
            if (source) lines.push(newline);
            lines.push('[MathType2MathML]' + newline + key + newline);
        } else {
            if (!/[\r\n]$/.test(lines[insertAt - 1])) lines[insertAt - 1] += newline;
            lines.splice(insertAt, 0, key + newline);
        }
    }
    return lines.join('');
}
function installStyleSettings(file, previous, updated) {
    var path = file.fullName, name = File.decode(file.name);
    var tmpPath = path + '.mt-tmp-' + requestId, oldPath = path + '.mt-rollback-' + requestId;
    var tmp = new File(tmpPath), backup = new File(oldPath);
    if (tmp.exists || backup.exists || tmp.alias || backup.alias)
        throw Error(text('A temporary settings name is already in use. ',
            'Имя временного файла настроек уже занято. ') + file.fsName);
    var opened = false, moved = false, installed = false, tempCreated = false, tempWritten = false, detail, current;
    var changed = text('Local settings changed during the update. ', 'Локальные настройки изменились во время записи. ') + file.fsName;
    try {
        tmp.encoding = 'BINARY';
        if (!tmp.open('w')) throw Error('Write settings: ' + tmp.fsName + '; ' + tmp.error);
        opened = true;
        tempCreated = true;
        try {
            tmp.encoding = 'BINARY';
            if (!tmp.write(updated) || tmp.error) throw Error('Write settings: ' + tmp.fsName + '; ' + tmp.error);
            tempWritten = true;
        } finally {
            if (!tmp.close()) throw Error('Close settings: ' + tmp.fsName + '; ' + tmp.error);
            opened = false;
        }
        if (readSettingsBytes(tmp) !== updated) throw Error('Verify settings: ' + tmp.fsName);
        current = new File(path);
        if (current.alias || readSettingsBytes(current) !== previous) throw Error(changed);
        if (previous !== null) {
            current = new File(path);
            if (current.alias) throw Error(changed);
            if (!current.rename(File.decode(backup.name))) throw Error('Back up settings: ' + file.fsName);
            moved = true;
            backup = new File(oldPath);
            if (backup.alias || readSettingsBytes(backup) !== previous) throw Error(changed);
        }
        tmp = new File(tmpPath);
        if (tmp.alias || readSettingsBytes(tmp) !== updated) {
            detail = text('Staged settings changed before installation. ', 'Временный файл настроек изменился перед установкой. ') + tmp.fsName;
            tmp = null;
            throw Error(detail);
        }
        current = new File(path);
        if (current.alias || current.exists || !tmp.rename(name))
            throw Error('Install settings: ' + file.fsName);
        installed = true;
        current = new File(path);
        if (current.alias || readSettingsBytes(current) !== updated) throw Error('Verify settings: ' + file.fsName);
    } catch (error) {
        detail = errorInfo(error);
        try {
            current = new File(path);
            if (installed) {
                if (current.alias || !current.exists || readSettingsBytes(current) !== updated)
                    throw Error('Local settings changed after installation: ' + file.fsName);
                if (!current.remove()) throw Error('Remove failed settings: ' + file.fsName);
            }
            current = new File(path);
            if (moved && (current.alias || current.exists || !new File(oldPath).rename(name)))
                throw Error('Restore settings: ' + file.fsName);
        } catch (restoreError) {
            detail += '\n' + errorInfo(restoreError);
            if (moved) detail += '\n' + text('Settings backup: ', 'Резервная копия настроек: ') + backup.fsName;
        }
        throw Error(detail);
    } finally {
        if (opened) try { tmp.close(); } catch (ignoreClose) {}
        try {
            current = new File(tmpPath);
            if (tmp && tempCreated && !current.alias && current.exists &&
                    (!tempWritten || readSettingsBytes(current) === updated) && !current.remove())
                audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', tmpPath, '');
        } catch (cleanupError) { audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', tmpPath, errorInfo(cleanupError)); }
    }
    if (moved) try {
        if (!new File(oldPath).remove()) audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', oldPath, '');
    } catch (backupError) { audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', oldPath, errorInfo(backupError)); }
}
function resolveCharacterStyle(value) {
    if (!value) return null;
    var names = value.split('/'), container = targetDoc, style, i;
    try {
        for (i = 0; i < names.length; i++) names[i] = decodeURIComponent(names[i]);
    } catch (badEncoding) { return null; }
    for (i = 0; i < names.length - 1; i++) {
        if (!names[i]) return null;
        container = container.characterStyleGroups.itemByName(names[i]);
        if (!valid(container) || String(container.name) !== names[i]) return null;
    }
    if (!names[i]) return null;
    style = container.characterStyles.itemByName(names[i]);
    if (!valid(style) || String(style.name) !== names[i] ||
        String(style.id) === String(targetDoc.characterStyles.item(0).id)) return null;
    return concrete(style);
}
function prepareMathMLStyle() {
    // The same MT-LaTex character style and the same application path as the
    // original script. No write to mtscript.ini or dependency on MT-Dialog.
    ensureDocument();
    var style = resolveCharacterStyle('MT-LaTex');
    if (style) return style;
    var font = app.fonts.itemByName('Consolas\tRegular');
    if (!valid(font) || Number(font.status) !== Number(FontStatus.INSTALLED))
        throw Error(text('Consolas Regular must be installed to create MT-LaTex.',
            'Для создания стиля MT-LaTex требуется установленный шрифт Consolas Regular.'));
    style = targetDoc.characterStyles.add({name:'MT-LaTex'});
    try {
        style.appliedFont = font;
        style.fontStyle = 'Regular';
        style.pointSize = '10pt';
    } catch (e) {
        try { style.remove(); } catch (ignored) {}
        throw e;
    }
    return style;
}

function documentOf(value) {
    var current = value, count = 0;
    while (valid(current) && count++ < 150) {
        if (kind(current) === 'Document') return current;
        current = optional(current, 'parent');
    }
    throw Error(text('Unable to determine the equation document.', 'Не удалось определить публикацию формулы.'));
}
// Вызов с true только читает существующий маркер. Документ, заново
// открытый по тому же пути, считается другой публикацией.
function mtSameCS4Document(candidate) {
    return mtCS4OriginalId !== null &&
        MTCS4DocumentId(candidate, true) === mtCS4OriginalId;
}


function ensureDocument() {
    if (mtIsCS4) {
        if (mtCS4IdentityError) throw mtCS4IdentityError;
        if (mtCS4OriginalId === null) {
            throw Error(text('Unable to identify the open CS4 document.',
                'Не удалось определить исходную публикацию CS4.'));
        }
    }
    if (!valid(targetDoc) || (mtIsCS4 && !mtSameCS4Document(targetDoc))) throw Error(text('The original document has been closed.', 'Исходная публикация закрыта.'));
    var documents = list(app.documents), i;
    // В CS4 у Document нет id. Ключ сеанса отличает исходную публикацию
    // от временного документа, создаваемого для извлечения встроенной формулы.
    for (i = 0; i < documents.length; i++) {
        if (mtIsCS4 ? mtSameCS4Document(documents[i]) :
                String(documents[i].id) === String(targetDoc.id)) return;
    }
    throw Error(text('The original document has been closed.', 'Исходная публикация закрыта.'));
}

function addGraphics(container, output) {
    var collection = optional(container, 'allGraphics'), i;
    if (!collection) return false;
    var phase = text('Collecting equation sources', 'Сбор исходных формул');
    for (i = 0; i < collection.length; i++) {
        if (i % 32 === 0 && !advance(phase, i, collection.length, '')) break;
        output.push(concrete(collection.item ? collection.item(i) : collection[i]));
    }
    return true;
}
function collectGraphics(selection) {
    var output = [], i, j, items, object, type;
    var phase = text('Collecting equation sources', 'Сбор исходных формул');
    if (!selection.length) {
        addGraphics(targetDoc, output);
        if (progress.cancelled()) return output;
        // Supplement Document.allGraphics with story/master scopes. This also
        // covers overset stories and master objects without relying on pages.
        items = list(optional(targetDoc, 'stories'));
        for (i = 0; i < items.length; i++) {
            if (!advance(phase, i, items.length, '')) return output;
            addGraphics(items[i], output);
            if (progress.cancelled()) return output;
        }
        items = list(optional(targetDoc, 'masterSpreads'));
        for (i = 0; i < items.length; i++) {
            if (!advance(phase, i, items.length, '')) return output;
            addGraphics(items[i], output);
            if (progress.cancelled()) return output;
        }
        return output;
    }
    phase = text('Collecting selected graphics', 'Сбор изображений выделения');
    for (i = 0; i < selection.length; i++) {
        if (!advance(phase, i, selection.length, '')) return output;
        object = concrete(selection[i]); type = kind(object);
        // A cursor is an empty selection scope; it NEVER widens to the story or document.
        if (type === 'InsertionPoint') continue;
        if (/^(EPS|WMF|Image)$/.test(type)) { output.push(object); continue; }
        if (/^(Row|Column)$/.test(type)) {
            items = list(optional(object, 'cells'));
            for (j = 0; j < items.length; j++) {
                if (!advance(phase, i, selection.length, '')) return output;
                addGraphics(items[j], output);
                if (progress.cancelled()) return output;
            }
        } else if (!addGraphics(object, output)) {
            audit('WARNING', 'UNSUPPORTED_SELECTION', type, 'Specifier=' + object.toSpecifier());
            notes.push(text('Unsupported selected object: ', 'Не поддерживается выделенный объект: ') + type);
        } else if (progress.cancelled()) return output;
    }
    return output;
}
function anchorOf(frame) {
    var child = frame, parent, count = 0;
    while (valid(child) && count++ < 150) {
        parent = optional(child, 'parent');
        if (kind(parent) === 'Character') return {root: child, character: concrete(parent)};
        if (!valid(parent) || /^(Page|Spread|MasterSpread|Document|Application|Cell)$/.test(kind(parent))) return null;
        child = parent;
    }
    return null;
}
function graphicCellOf(frame) {
    // В CS4–CS6 формула внутри ячейки привязана к символу её текста.
    // Обработчик anchorOf ниже распознаёт эту привязку. Отдельный тип
    // графической ячейки и его преобразование появились только в CC 2015.
    if (mtHostVersion >= 6 && mtHostVersion < 9) {
        return null;
    }

    var current = frame, count = 0;
    while (valid(current) && count++ < 150) {
        if (kind(current) === 'Character') return null;
        if (kind(current) === 'Cell')
            return Number(current.cellType) === Number(CellTypeEnum.GRAPHIC_TYPE_CELL) ? concrete(current) : null;
        if (/^(Page|Spread|MasterSpread|Document)$/.test(kind(current))) return null;
        current = optional(current, 'parent');
    }
    return null;
}
function textOwner(character) {
    var current = optional(character, 'parent'), count = 0;
    while (valid(current) && count++ < 150) {
        if (/^(Cell|Footnote|Endnote|Story|XmlStory)$/.test(kind(current))) return concrete(current);
        current = optional(current, 'parent');
    }
    var story = optional(character, 'parentStory');
    if (valid(story)) return concrete(story);
    throw Error(text('Unable to identify the anchor text container.', 'Не удалось определить текстовый контейнер привязки.'));
}
function characterIndexInOwner(character, owner) {
    // Character.index can be expressed in a containing text object's domain.
    // Resolve both references before comparing, then fall back to a local scan
    // rather than using an index from another cell, footnote, or story.
    var target = concrete(character).toSpecifier(), guess = Number(character.index), candidate, i;
    if (isFinite(guess) && guess >= 0 && guess < owner.characters.length) {
        candidate = concrete(owner.characters.item(guess));
        if (candidate.toSpecifier() === target) return guess;
    }
    for (i = 0; i < owner.characters.length; i++) {
        candidate = concrete(owner.characters.item(i));
        if (candidate.toSpecifier() === target) return i;
    }
    throw Error(text('The anchor is not in its recorded text container.', 'Привязка отсутствует в её текстовом контейнере.'));
}
function textNestingDepth(owner) {
    var current = owner, depth = 0, count = 0;
    while (valid(current) && count++ < 150) {
        if (/^(Cell|Footnote|Endnote|Story|XmlStory)$/.test(kind(current))) depth++;
        if (kind(current) === 'Document') break;
        current = optional(current, 'parent');
    }
    return depth;
}
function frameById(id) {
    var direct = optional(targetDoc, 'pageItems'), item;
    if (direct && typeof direct.itemByID === 'function') {
        try { item = direct.itemByID(id); if (valid(item) && String(item.id) === String(id)) return concrete(item); }
        catch (ignoredDirectLookup) {}
    }
    var all = list(targetDoc.allPageItems), i;
    for (i = 0; i < all.length; i++) if (String(all[i].id) === String(id)) return all[i];
    throw Error(text('The equation frame is unavailable: ', 'Фрейм формулы недоступен: ') + id);
}
function frameGraphic(frame, graphicId) {
    var graphics = list(frame.graphics);
    if (graphics.length !== 1 || String(graphics[0].id) !== String(graphicId))
        throw Error(text('The equation frame contents have changed.', 'Содержимое фрейма формулы изменилось.'));
    return graphics[0];
}
function skip(row, action, error) {
    skipped++;
    var detail = errorInfo(error), label = row ? row.sourceLabel : '';
    if (row) detail = 'GraphicId=' + row.graphicId + '; FrameId=' + row.frameId + '; ' + detail;
    audit('ERROR', action, label, detail);
    notes.push(label + (label ? '\n' : '') + detail);
}
function sourceStat(file) {
    var modified = optional(file, 'modified');
    return {size: Number(file.length), modified: modified ? modified.getTime() : null};
}
function assertSourceStat(row) {
    var file = new File(row.inputPath), stat;
    if (!file.exists) throw Error('Source file not found: ' + file.fsName);
    stat = sourceStat(file);
    if (stat.size !== row.stat.size || (stat.modified !== null && row.stat.modified !== null && stat.modified !== row.stat.modified))
        throw Error(text('The source file changed during conversion.', 'Исходный файл изменился во время преобразования.'));
}
function assertExternalLinkCurrent(link) {
    // Only a NORMAL external link identifies the file version currently placed
    // in the document. Reading a stale link's disk path would convert a newer
    // equation instead of the equation the user can still see in InDesign.
    if (link.status !== LinkStatus.NORMAL)
        throw Error(text('The external equation link is not current; update or restore it before conversion. Status=',
            'Внешняя ссылка на формулу неактуальна; обновите или восстановите её перед преобразованием. Статус=') + String(link.status));
}
function snapshotRow(graphic) {
    var link = graphic.itemLink;
    if (!valid(link) || !/^Eqn\d+\.(eps|wmf|gif)$/i.test(String(link.name))) return null;
    var frame = concrete(graphic.parent), embedded = link.status === LinkStatus.LINK_EMBEDDED;
    var historicalPath = optional(link, 'filePath'), name = String(link.name), row;
    if (mtIsCS4 ? !mtSameCS4Document(documentOf(frame)) :
            String(documentOf(frame).id) !== String(targetDoc.id)) {
        throw Error('Graphic belongs to another document');
    }
    frameGraphic(frame, graphic.id);
    historicalPath = historicalPath === null || historicalPath === undefined ? '' : String(historicalPath);
    row = {graphic: concrete(graphic), frame: frame, graphicId: graphic.id, frameId: frame.id,
        linkId: link.id, embedded: embedded, linkName: name, historicalPath: historicalPath,
        sourcePath: historicalPath, sourceLabel: historicalPath || (name + (embedded ? ' [embedded; original path unavailable]' : '')),
        extension: /\.(eps|wmf|gif)$/i.exec(name)[1].toLowerCase(), inputPath: '', temporaryPath: '',
        latex: '', wrapped: '', diagnostics: [], status: '', nativeRequestId: '', result: null,
        frameBounds: listNumbers(frame.geometricBounds), originalParent: identity(frame.parent),
        originalParentKind: kind(frame.parent), originalTextOwnerId: null};
    if (row.originalParentKind === 'Character') {
        var originalOwner = textOwner(frame.parent);
        if (mtHostVersion >= 6 && mtHostVersion < 9 && kind(originalOwner) === 'Cell') {
            row.originalTextOwnerId = identity(originalOwner);
        } else {
            row.originalTextOwnerId = optional(originalOwner, 'id');
        }
        row.originalTextOwnerKind = kind(originalOwner);
    }
    if (!embedded) {
        assertExternalLinkCurrent(link);
        if (!historicalPath) throw Error('Missing source file path: ' + name);
        var file = new File(historicalPath);
        if (!/^Eqn\d+\.(eps|wmf|gif)$/i.test(File.decode(file.name))) throw Error('Invalid source equation name: ' + file.fsName);
        if (!file.exists) throw Error('Source file not found: ' + file.fsName);
        if (/\.(eps|wmf|gif)$/i.exec(File.decode(file.name))[1].toLowerCase() !== row.extension)
            throw Error('Link extension differs from source extension');
        row.inputPath = file.fsName; row.stat = sourceStat(file);
    }
    return row;
}
function listNumbers(values) {
    var output = [], i, value;
    for (i = 0; i < values.length; i++) {
        value = Number(values[i]);
        if (!isFinite(value)) throw Error('Invalid equation geometry: ' + values[i]);
        output.push(value);
    }
    return output;
}
function ensureTemporaryRoot() {
    if (!temporaryRoot) {
        var candidate = new Folder(Folder.temp.fullName + '/MT-Mathtype2MathML-' + requestId);
        // Publish the cleanup reference only after our successful creation.
        // An existing path or a failed/throwing create never becomes ours.
        if (candidate.exists || !candidate.create()) throw Error('Cannot create private extraction folder: ' + candidate.fsName);
        temporaryRoot = candidate;
    }
    return temporaryRoot;
}
function extractLinkQuietly(link, folder) {
    var preferences = app.scriptPreferences,
        interaction = preferences.userInteractionLevel,
        failed = false,
        extractionError;
    try {
        preferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
        link.unembed(folder);
    } catch (nativeError) {
        failed = true;
        extractionError = nativeError;
    }
    try {
        preferences.userInteractionLevel = interaction;
    } catch (restoreError) {
        MTJournal.error('RESTORE_INTERACTION', restoreError);
        try {
            preferences.userInteractionLevel = interaction;
        } catch (retryError) {
            savedPreferences.push({object: preferences, name: 'userInteractionLevel', value: interaction});
            var detail = text('Unable to restore the InDesign interaction level: ',
                'Не удалось восстановить режим взаимодействия InDesign: ') + errorInfo(retryError);
            if (failed) detail = errorInfo(extractionError) + '\n' + detail;
            var fatal = Error(detail);
            fatal.mtInteractionFailure = true;
            throw fatal;
        }
    }
    if (failed) throw extractionError;
}
function isCS4HiddenDocument(document) {
    return valid(document) && !document.saved && document.layoutWindows.length === 0;
}

function requireCS4TemporaryDocument(document, instance) {
    if (instance === null || !isCS4HiddenDocument(document) ||
            MTCS4DocumentId(document, true) !== instance) {
        throw Error(text('The temporary publication cannot be identified safely.',
            'Не удалось подтвердить экземпляр временной публикации.'));
    }
}

function extractEmbedded(row, ordinal) {
    var folder = new Folder(ensureTemporaryRoot().fullName + '/embedded-' + ordinal),
        hidden = null, duplicate = null, failed = false;
    var hiddenInstance = null;
    if (folder.exists || !folder.create()) throw Error('Cannot create embedded extraction folder: ' + folder.fsName);
    try {
        hidden = app.documents.add(false);
        if (mtIsCS4) {
            // Обработчик afterNew может сохранить документ или открыть окно.
            // Полученный объект должен оставаться новым скрытым документом.
            if (!isCS4HiddenDocument(hidden)) {
                hidden = null;
                throw Error(text('The application did not return a new hidden publication.',
                    'Приложение не вернуло новую скрытую публикацию.'));
            }
            // В CS4 спецификатор скрытого INDD адресуется по имени. Храним
            // метку экземпляра, чтобы повторное открытие не подменило его.
            hiddenInstance = MTCS4DocumentId(hidden);
            // Событие создания временного INDD может изменить открытые документы.
            ensureDocument();
            if (!mtSameCS4Document(documentOf(row.frame))) {
                throw Error(text('The source equation no longer belongs to the original publication.',
                    'Исходная формула больше не принадлежит исходной публикации.'));
            }
        } else {
            temporaryDocuments.push(hidden);
        }
        // Duplicate ONLY the formula frame. The actual publication stays embedded.
        duplicate = concrete(row.frame.duplicate(hidden.pages.item(0)));
        if (mtIsCS4) requireCS4TemporaryDocument(documentOf(duplicate), hiddenInstance);
        var graphics = list(duplicate.allGraphics);
        if (graphics.length !== 1) throw Error('Embedded duplicate does not contain exactly one graphic');
        var link = graphics[0].itemLink;
        if (!valid(link) || link.status !== LinkStatus.LINK_EMBEDDED) throw Error('Embedded duplicate lost its embedded link');
        extractLinkQuietly(link, folder);
        graphics = list(duplicate.allGraphics);
        if (graphics.length !== 1 || graphics[0].itemLink.status === LinkStatus.LINK_EMBEDDED)
            throw Error('Temporary unembed did not produce an external source');
        var file = new File(graphics[0].itemLink.filePath);
        if (!file.exists || normalizedPath(file.parent.fsName) !== normalizedPath(folder.fsName))
            throw Error('Temporary unembed output is outside the private extraction folder');
        if (!/^Eqn\d+\.(eps|wmf|gif)$/i.test(File.decode(file.name))) throw Error('Invalid extracted equation filename: ' + file.fsName);
        row.inputPath = file.fsName; row.temporaryPath = file.fsName; row.stat = sourceStat(file);
        audit('OK', 'EXTRACT_EMBEDDED_COPY', row.sourceLabel,
            'GraphicId=' + row.graphicId + '; HistoricalPath=' + row.historicalPath + '; TemporaryPath=' + row.temporaryPath);
    } catch (extractError) {
        failed = true;
        throw extractError;
    } finally {
        if (hidden && valid(hidden)) try {
            if (mtIsCS4) requireCS4TemporaryDocument(hidden, hiddenInstance);
            hidden.close(SaveOptions.NO);
        } catch (closeError) {
            // В CS4 заново закрываем только экземпляры, закрытие которых
            // не подтвердилось. Успешно закрытая ссылка здесь не сохраняется.
            if (mtIsCS4) temporaryDocuments.push({document: hidden, instance: hiddenInstance});
            if (!failed) throw closeError;
            // The general cleanup retries closing this registered temporary document.
            audit('WARNING', 'CLOSE_TEMP_DOCUMENT', '', errorInfo(closeError));
        }
    }
}
function diagnosticDetail(diagnostic) {
    return 'severity=' + diagnostic.severity + '; code=' + diagnostic.code + '; sourcePosition=' + diagnostic.sourcePosition +
        '; byteOffset=' + diagnostic.byteOffset + '; encountered=' + diagnostic.encountered + '; action=' + diagnostic.action +
        '; lost=' + diagnostic.lost;
}
// All source parsing is local. No MTFileTools, MathType, subprocesses or service.
var MMLReader = MTMathMLLabelCore();
var MMLValidator = MTFormulaLabelMathMLCompare();
function MTReadEquationBytes(row) {
    var f = new File(row.inputPath), opened=false, bytes='', failed='';
    if (!f.exists || f.alias) throw Error('Source equation is unavailable: '+f.fsName);
    assertSourceStat(row);
    if (Number(f.length)>64*1024*1024) throw Error('Source equation exceeds 64 MiB');
    try {
        f.encoding='BINARY';
        if (!f.open('r')) throw Error('Unable to open '+f.fsName+'; '+f.error);
        opened=true; f.encoding='BINARY';
        if (!f.seek(0,0)) throw Error('Unable to seek '+f.fsName);
        bytes=f.read(); failed=f.error;
        if (failed || typeof bytes!=='string' || bytes.length!==Number(f.length))
            throw Error('Incomplete binary read: '+f.fsName+'; '+failed);
    } finally {
        if(opened && !f.close()) throw Error('Cannot close source equation: '+f.fsName);
    }
    assertSourceStat(row);
    return bytes;
}
// Preserve the XML value of newlines but never insert a hard line/paragraph break
// into the InDesign text. Between XML tokens a line separator becomes a space;
// in text/quoted attributes it becomes a character reference; in CDATA it is
// emitted between CDATA sections. The resulting string is still valid XML.
function MTFlattenMathML(xml) {
    // XML 1.0 normalizes literal CR and CRLF to LF before parsing; preserve
    // their *semantic values* without inserting a hard InDesign line break.
    // Literal line breaks in attributes normalize to SP, unlike character refs.
    var output=[], i=0, n=xml.length, q='', tag=false, next, fragment, c, ln;
    function width(at) { return xml.charAt(at)==='\r' && xml.charAt(at+1)==='\n' ? 2 : 1; }
    function code(at) {
        var c=xml.charAt(at);
        return c==='\r'||c==='\n' ? 'A' : c==='\u2028'?'2028':'2029';
    }
    while(i<n) {
        if(!tag && xml.substr(i,9)==='<![CDATA[') {
            next=xml.indexOf(']]>',i+9);
            if(next<0) throw Error('Unclosed MathML CDATA');
            fragment=xml.substring(i+9,next);
            // Match XML CRLF normalization, then lift controls from CDATA into
            // character references between CDATA segments.
            fragment=fragment.replace(/\r\n|\r|\n|\u2028|\u2029/g,function(x){
                var v=x==='\r'||x==='\r\n'||x==='\n'?'A':x==='\u2028'?'2028':'2029';
                return ']]>&#x'+v+';<![CDATA[';
            });
            output.push('<![CDATA[',fragment,']]>');
            i=next+3;continue;
        }
        if(!tag && (xml.substr(i,4)==='<!--'||xml.substr(i,2)==='<?')) {
            var comment=xml.substr(i,4)==='<!--', endToken=comment?'-->':'?>';
            next=xml.indexOf(endToken,i+(comment?4:2));
            if(next<0) throw Error('Unclosed MathML comment/instruction');
            fragment=xml.substring(i,next+endToken.length);
            // A PI's syntactic whitespace before the data may be flattened.
            // Character references cannot preserve line breaks in PI or comment data.
            var data=comment ? fragment : fragment.replace(/^<\?[^ \t\r\n?]+[ \t\r\n]*/, '');
            if(/[\r\n\u2028\u2029]/.test(data))
                throw Error(text('Cannot export MathML as a single line without changing an XML comment or processing instruction.',
                    'Невозможно записать MathML одной строкой без изменения XML-комментария или инструкции обработки.'));
            output.push(fragment.replace(/\r\n|[\r\n]/g,' '));
            i=next+endToken.length;continue;
        }
        c=xml.charAt(i);
        if(!tag){
            if(c==='<'){tag=true;output.push(c);i++;continue;}
            if(c==='\r'||c==='\n'||c==='\u2028'||c==='\u2029'){
                output.push('&#x'+code(i)+';');i+=width(i);continue;
            }
            output.push(c);i++;continue;
        }
        if(q) {
            if(c===q)q='';
            else if(c==='\r'||c==='\n'){
                // XML 1.0 normalizes literal CR/LF in attributes to spaces.
                output.push(' ');i+=width(i);continue;
            } else if(c==='\u2028'||c==='\u2029'){
                // These separators are data in XML 1.0 attribute values.
                output.push('&#x'+code(i)+';');i++;continue;
            }
        } else {
            if(c==='"'||c==="'")q=c;
            else if(c==='>')tag=false;
            else if(c==='\r'||c==='\n'||c==='\u2028'||c==='\u2029'){
                output.push(' ');i+=width(i);continue;
            }
        }
        output.push(c);i++;
    }
    if(tag||q)throw Error('Unterminated MathML tag');
    var result=output.join('');
    if(/[\r\n\u2028\u2029\uFFFC\x00-\x08\x0B\x0C\x0E-\x1F]/.test(result))
        throw Error('MathML contains an unsupported InDesign text character');
    if(result.length>8*1024*1024)throw Error('MathML text exceeds 8 MiB');
    return result;
}
/* SHA-256 of the exact BINARY read, adapted from the existing
 * MT-FormulaLabel-FileDigest.jsxinc. No external file/module dependency. */
// SHA-256 over the bytes of a placed or generated file, using bounded memory (ExtendScript ES3).
function MTFormulaLabelFileDigest(file, expectedSize) {
    if (!file || typeof file.fullName !== 'string')
        throw Error('An InDesign File object is required for the byte check.');
    if (typeof expectedSize !== 'number' || !isFinite(expectedSize) || expectedSize < 0 ||
            expectedSize !== Math.floor(expectedSize) || expectedSize > 9007199254740991)
        throw Error('Invalid expected file size for the byte check.');

    var input = new File(file.fullName);
    var state = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var constants = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var words = new Array(64);

    function fileError(reason, nativeError) {
        var detail = input.error || (nativeError && nativeError.message) || '';
        var message = reason + ' ' + input.fsName + (detail ? ' (' + detail + ')' : '');
        var error = Error(message);
        error.mtEnglish = message;
        return error;
    }

    function compress(bytes, offset) {
        var i, p, q, r, s, x, y, sigma0, sigma1, t1, t2;
        for (i = 0; i < 16; i++) {
            p = bytes.charCodeAt(offset++);
            q = bytes.charCodeAt(offset++);
            r = bytes.charCodeAt(offset++);
            s = bytes.charCodeAt(offset++);
            if ((p | q | r | s) > 255) throw fileError('Invalid binary input:');
            words[i] = (p << 24) | (q << 16) | (r << 8) | s;
        }
        for (i = 16; i < 64; i++) {
            x = words[i - 15];
            y = words[i - 2];
            sigma0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
            sigma1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
            words[i] = (words[i - 16] + sigma0 + words[i - 7] + sigma1) | 0;
        }
        var a = state[0], b = state[1], c = state[2], d = state[3];
        var e = state[4], f = state[5], g = state[6], h = state[7];
        for (i = 0; i < 64; i++) {
            sigma1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
            t1 = (h + sigma1 + ((e & f) ^ (~e & g)) + constants[i] + words[i]) | 0;
            sigma0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
            t2 = (sigma0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
            h = g; g = f; f = e; e = (d + t1) | 0;
            d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        state[0] = (state[0] + a) | 0; state[1] = (state[1] + b) | 0;
        state[2] = (state[2] + c) | 0; state[3] = (state[3] + d) | 0;
        state[4] = (state[4] + e) | 0; state[5] = (state[5] + f) | 0;
        state[6] = (state[6] + g) | 0; state[7] = (state[7] + h) | 0;
    }

    function bigEndianWord(value) {
        return String.fromCharCode((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
    }

    var opened = false, failure = null, remaining = expectedSize;
    var chunk, wanted, offset, tail = '', i, hex = '';
    try {
        if (!input.exists || Number(input.length) !== expectedSize) throw fileError('Unexpected file size:');
        input.encoding = 'BINARY';
        opened = input.open('r');
        if (!opened) throw fileError('Cannot open file:');
        // open() can detect a BOM, select a text encoding and advance past its bytes.
        input.encoding = 'BINARY';
        if (!input.seek(0, 0)) throw fileError('Cannot rewind file:');
        while (remaining > 0) {
            wanted = Math.min(32768, remaining);
            chunk = input.read(wanted);
            if (input.error || typeof chunk !== 'string' || chunk.length !== wanted)
                throw fileError('Incomplete binary file read:');
            for (offset = 0; offset + 64 <= wanted; offset += 64) compress(chunk, offset);
            if (offset < wanted) tail = chunk.substring(offset);
            remaining -= wanted;
        }
        if (Number(input.length) !== expectedSize) throw fileError('File size changed during byte check:');
    } catch (err) {
        failure = err && err.mtEnglish ? err : fileError('Cannot read file for the byte check:', err);
    } finally {
        if (opened) {
            try {
                if (!input.close() && !failure) failure = fileError('Cannot close file:');
            } catch (closeError) {
                if (!failure) failure = fileError('Cannot close file:', closeError);
            }
        }
    }
    if (failure) throw failure;

    tail += String.fromCharCode(128);
    while (tail.length % 64 !== 56) tail += String.fromCharCode(0);
    tail += bigEndianWord(Math.floor(expectedSize / 536870912)) + bigEndianWord((expectedSize % 536870912) * 8);
    for (offset = 0; offset < tail.length; offset += 64) compress(tail, offset);
    for (i = 0; i < state.length; i++) hex += ('00000000' + (state[i] >>> 0).toString(16)).slice(-8);
    return hex;
}

function MTMathMLBinarySHA256(bytes) {
    if (typeof bytes !== 'string' || bytes.length > 64 * 1024 * 1024)
        throw Error('Invalid source bytes for SHA-256');
    var state = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var constants = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var words = new Array(64);

    function compress(bytes, offset) {
        var i, p, q, r, s, x, y, sigma0, sigma1, t1, t2;
        for (i = 0; i < 16; i++) {
            p = bytes.charCodeAt(offset++);
            q = bytes.charCodeAt(offset++);
            r = bytes.charCodeAt(offset++);
            s = bytes.charCodeAt(offset++);
            if ((p | q | r | s) > 255) throw Error('Invalid binary source byte');
            words[i] = (p << 24) | (q << 16) | (r << 8) | s;
        }
        for (i = 16; i < 64; i++) {
            x = words[i - 15];
            y = words[i - 2];
            sigma0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
            sigma1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
            words[i] = (words[i - 16] + sigma0 + words[i - 7] + sigma1) | 0;
        }
        var a = state[0], b = state[1], c = state[2], d = state[3];
        var e = state[4], f = state[5], g = state[6], h = state[7];
        for (i = 0; i < 64; i++) {
            sigma1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
            t1 = (h + sigma1 + ((e & f) ^ (~e & g)) + constants[i] + words[i]) | 0;
            sigma0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
            t2 = (sigma0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
            h = g; g = f; f = e; e = (d + t1) | 0;
            d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        state[0] = (state[0] + a) | 0; state[1] = (state[1] + b) | 0;
        state[2] = (state[2] + c) | 0; state[3] = (state[3] + d) | 0;
        state[4] = (state[4] + e) | 0; state[5] = (state[5] + f) | 0;
        state[6] = (state[6] + g) | 0; state[7] = (state[7] + h) | 0;
    }

    function bigEndianWord(value) {
        return String.fromCharCode((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
    }

    var expectedSize = bytes.length, offset = 0, i, hex = '', tail;
    for (; offset + 64 <= expectedSize; offset += 64) compress(bytes, offset);
    tail = bytes.substring(offset);
    tail += String.fromCharCode(128);
    while (tail.length % 64 !== 56) tail += String.fromCharCode(0);
    tail += bigEndianWord(Math.floor(expectedSize / 536870912)) + bigEndianWord((expectedSize % 536870912) * 8);
    for (offset = 0; offset < tail.length; offset += 64) compress(tail, offset);
    for (i = 0; i < state.length; i++) hex += ('00000000' + (state[i] >>> 0).toString(16)).slice(-8);
    return hex;
}

function convertBatch(batch) {
    var i,row,bytes,found;
    for(i=0;i<batch.length;i++) {
        row=batch[i]; bytes='';
        try {
            validateContext(row);
            bytes=MTReadEquationBytes(row);
            row.sourceSHA256=MTMathMLBinarySHA256(bytes);
            found=MMLReader.extract(bytes,row.extension);
            if(!found || typeof found.mathml!=='string' || !found.mathml)
                throw Error('No embedded MathML was found in the MathType equation');
            row.wrapped=MTFlattenMathML(found.mathml);
            // Validate a second time after canonical one-line serialization.
            MMLValidator.validate(row.wrapped);
            row.converted=true;
            row.status='exact';row.diagnostics=[];
            audit('OK','MATHML_EXTRACT',row.sourceLabel,'GraphicId='+row.graphicId+
                '; xml_chars='+row.wrapped.length+'; repairs='+(found.repairs||0));
        } catch(e) {skip(row,'MATHML_EXTRACT_FAILED',e);}
        bytes='';
    }
}

function validateContext(row) {
    ensureDocument();
    if (!valid(row.frame) || !valid(row.graphic) || String(row.frame.id) !== String(row.frameId) ||
        String(row.graphic.id) !== String(row.graphicId)) throw Error('Original equation was removed or replaced');
    if (mtIsCS4 ? !mtSameCS4Document(documentOf(row.frame)) :
            String(documentOf(row.frame).id) !== String(targetDoc.id)) {
        throw Error('Original equation was moved');
    }
    // Before our first mutation, require the exact captured position. Once
    // our transaction expands earlier text, its own index shifts are allowed.
    if (!mutationStarted && identity(row.frame.parent) !== row.originalParent)
        throw Error('Original equation position changed during preparation');
    if (row.originalParentKind === 'Character') {
        if (kind(row.frame.parent) !== 'Character') throw Error('Original equation anchor changed');
        var currentOwner = textOwner(row.frame.parent), currentOwnerId = optional(currentOwner, 'id');
        if (mtHostVersion >= 6 && mtHostVersion < 9 && kind(currentOwner) === 'Cell') {
            currentOwnerId = identity(currentOwner);
        }
        if (kind(currentOwner) !== row.originalTextOwnerKind ||
            (row.originalTextOwnerId !== null && row.originalTextOwnerId !== undefined &&
                String(currentOwnerId) !== String(row.originalTextOwnerId))) throw Error('Original text container changed');
    } else if (identity(row.frame.parent) !== row.originalParent) throw Error('Original equation container changed');
    var graphic = frameGraphic(row.frame, row.graphicId), link = graphic.itemLink;
    if (!valid(link) || String(link.id) !== String(row.linkId) || String(link.name) !== row.linkName ||
        (link.status === LinkStatus.LINK_EMBEDDED) !== row.embedded) throw Error('Original source link changed');
    if (!row.embedded) assertExternalLinkCurrent(link);
    var path = optional(link, 'filePath'); path = path === null || path === undefined ? '' : String(path);
    if (path !== row.historicalPath && (!path || !row.historicalPath || normalizedPath(path) !== normalizedPath(row.historicalPath)))
        throw Error('Original source path changed');
    assertSourceStat(row);
    return graphic;
}
// A raw MathML root needs no MathML delimiter or escape-prefix checks.
function validateMathMLOpening(owner, start) { return; }

function preflight(row) {
    validateContext(row);
    var cell = graphicCellOf(row.frame), anchor = anchorOf(row.frame), owner;
    row.cell = cell; row.cellId = cell ? cell.id : null;
    if (cell) {
        if (typeof cell.convertCellType !== 'function') throw Error('Graphic-cell conversion is unavailable');
        row.orderKey = 'cell:' + identity(cell); row.orderIndex = -1; row.orderDepth = textNestingDepth(cell);
    } else if (anchor && String(anchor.root.id) === String(row.frameId)) {
        owner = textOwner(anchor.character);
        row.orderKey = 'text:' + identity(owner); row.orderIndex = characterIndexInOwner(anchor.character, owner);
        row.orderDepth = textNestingDepth(owner);
        if (!isFinite(row.orderIndex) || row.orderIndex < 0) throw Error('Invalid anchor text index');
        validateMathMLOpening(owner, row.orderIndex);
    } else {
        if (optional(row.frame, 'contentType') === null) throw Error('The equation frame cannot contain text');
        row.orderKey = 'frame:' + row.frameId; row.orderIndex = -1; row.orderDepth = 0;
    }
    return row;
}
function rememberPreference(object, name, value) {
    savedPreferences.push({object: object, name: name, value: object[name]});
    object[name] = value;
}
function restorePreferences() {
    var i, entry;
    for (i = savedPreferences.length - 1; i >= 0; i--) {
        entry = savedPreferences[i];
        try { entry.object[entry.name] = entry.value; }
        catch (restoreError) { audit('ERROR', 'RESTORE_PREFERENCE', entry.name, errorInfo(restoreError)); }
    }
    savedPreferences = [];
}
function charactersText(range) {
    var value = range.contents;
    return value instanceof Array ? value.join('') : String(value);
}
// Register immediately before the first write. A setter can mutate the
// document and then throw, before this row is added to results. A graphic
// cell can be converted and then replaced in the same row.
function beginMutation(row) {
    if (!touchedRows.length || touchedRows[touchedRows.length - 1] !== row) touchedRows.push(row);
    mutationStarted = true;
}
function shiftResultPositions(ownerKey, start, delta) {
    var group = resultPositions['$' + ownerKey], i, entry, threshold;
    if (!group || delta === 0) return;
    threshold = start - group.shift;
    // Right-to-left replacement ordinarily shifts every earlier result in this
    // container. If live indices differ, update just the starts past the marker.
    if (threshold < group.minimum) {
        group.shift += delta;
        return;
    }
    for (i = 0; i < group.items.length; i++) {
        entry = group.items[i];
        if (entry.position > threshold) entry.position += delta;
    }
}
function trackResultPosition(result) {
    var key = '$' + result.ownerKey;
    var group = resultPositions[key];
    if (!group) group = resultPositions[key] = {items: [], shift: 0, minimum: result.start};
    // Keep each stored position relative to the container's accumulated shift.
    result.position = result.start - group.shift;
    group.minimum = Math.min(group.minimum, result.position);
    group.items.push(result);
}
function verifyMathMLStyle(range) {
    var applied = range.appliedCharacterStyle, values = applied instanceof Array ? applied : [applied], i;
    if (values.length) {
        for (i = 0; i < values.length; i++)
            if (!valid(values[i]) || String(values[i].id) !== String(latexStyle.id)) break;
        if (i === values.length) return;
    }
    throw Error(text('The MathML character style was not applied to the whole replacement.',
        'Ко всему вставленному тексту MathML не применён заданный символьный стиль.'));
}
function applyMathMLStyle(result) {
    var range = verifyTextResult(result);
    range.appliedCharacterStyle = latexStyle;
    range.clearOverrides(OverrideType.CHARACTER_ONLY);
    verifyTextResult(result);
}
// Adobe InDesign may expose a Character range's contents as a native array,
// even when it describes one contiguous Text object.  Resolve the actual Text
// unit before comparing the string and before applying the character style.
// This changes only DOM readback, not the MathML written into the publication.
function MTResultTextUnit(range) {
    try {
        var collection = range.texts;
        if (collection && typeof collection.everyItem === 'function') {
            var items = collection.everyItem().getElements();
            if (items && items.length === 1 && valid(items[0])) return items[0];
        }
    } catch (ignoredTextResolution) {}
    return null;
}
function MTResultMismatchDetail(expected, actual, mode, start, count) {
    var i = 0, limit = Math.min(expected.length, actual.length), left, right;
    while (i < limit && expected.charCodeAt(i) === actual.charCodeAt(i)) i++;
    function quote(value) {
        return value.replace(/[\\\r\n\t\x00-\x1f\u2028\u2029]/g, function(ch) {
            var number = ch.charCodeAt(0).toString(16).toUpperCase();
            while (number.length < 4) number = '0' + number;
            return '\\u' + number;
        });
    }
    left = quote(expected.substring(Math.max(0, i - 15), Math.min(expected.length, i + 25)));
    right = quote(actual.substring(Math.max(0, i - 15), Math.min(actual.length, i + 25)));
    return ' [mode=' + mode + '; start=' + start + '; rangeCharacters=' + count +
        '; expectedLength=' + expected.length + '; readLength=' + actual.length +
        '; firstDifference=' + i + '; expected="' + left + '"; read="' + right + '"]';
}
function verifyTextResult(result) {
    if (!valid(result.owner)) throw Error('Result text container disappeared');
    var count = result.length === undefined ? result.text.length : result.length;
    var start = result.position === undefined ? result.start :
        result.position + resultPositions['$' + result.ownerKey].shift;
    if (!isFinite(count) || count < 1 || !isFinite(start) || start < 0)
        throw Error('Invalid MathML result text range');
    var range = result.owner.characters.itemByRange(start, start + count - 1);
    if (!valid(range)) throw Error('The inserted MathML range is unavailable');
    var nativeText = MTResultTextUnit(range), actual = '';
    if (nativeText) {
        actual = charactersText(nativeText);
        if (actual === result.text) return nativeText;
    }
    var direct = charactersText(range);
    if (direct === result.text) return range;
    if (!nativeText) actual = direct;

    // InDesign may append one implicit final paragraph return to the Story.
    // Only that EXACT extra character is permitted.  A small/overset frame's
    // .contents is truncated, so it must NOT be used to prove full-story text.
    if (result.type === 'frame' && count > 1 && valid(result.frame) &&
        String(result.frame.contents) !== result.text + '\r' &&
        (actual === result.text + '\r' || direct === result.text + '\r')) {
        var exactRange = result.owner.characters.itemByRange(start, start + count - 2);
        if (valid(exactRange)) {
            var exactText = MTResultTextUnit(exactRange);
            if (exactText && charactersText(exactText) === result.text) {
                result.length = count - 1;
                return exactText;
            }
            if (charactersText(exactRange) === result.text) {
                result.length = count - 1;
                return exactRange;
            }
        }
    }
    throw Error('Inserted MathML does not match the conversion result' +
        MTResultMismatchDetail(result.text, actual, result.type || 'unknown', start, count));
}
function replaceAnchor(row, anchor) {
    var marker = concrete(anchor.character), owner = textOwner(marker), start = characterIndexInOwner(marker, owner);
    var ownerKey = identity(owner);
    var previousCount = owner.characters.length;
    if (!isFinite(start) || start < 0) throw Error('Invalid live anchor index');
    // The first replacement in this container sees its original length.
    // Subsequent replacements already include the earlier inserted XML.
    // A converted graphic cell has no original text anchor to check.
    if (row.originalParentKind === 'Character' && !resultPositions['$' + ownerKey])
        row.originalOwnerLength = previousCount;
    beginMutation(row);
    marker.contents = row.wrapped;
    var insertedCount = owner.characters.length - previousCount + 1;
    if (insertedCount <= 0) throw Error('Invalid inserted character count');
    var result = {owner: owner, ownerKey: ownerKey, start: start, length: insertedCount, text: row.wrapped, type: 'anchor'};
    applyMathMLStyle(result);
    shiftResultPositions(ownerKey, start, insertedCount - 1);
    row.result = result;
    if (valid(row.graphic) || valid(row.frame)) throw Error('The source anchored equation was not removed');
}
function replaceFrame(row) {
    var frame = row.frame, bounds = listNumbers(frame.geometricBounds), parentKey = identity(frame.parent);
    var source = frameGraphic(frame, row.graphicId);
    beginMutation(row);
    source.remove();
    frame.contentType = ContentType.TEXT_TYPE;
    frame = frameById(row.frameId);
    if (kind(frame) !== 'TextFrame') throw Error('Equation frame did not become a text frame');
    // No fitting or auto-enlargement: code remains complete even if overset.
    if (typeof AutoSizingTypeEnum !== 'undefined') frame.textFramePreferences.autoSizingType = AutoSizingTypeEnum.OFF;
    frame.contents = row.wrapped;
    var owner = concrete(frame.parentStory);
    row.result = {owner: owner, ownerKey: identity(owner), start: 0, length: owner.characters.length,
        text: row.wrapped, type: 'frame', frame: frame};
    applyMathMLStyle(row.result);
    var current = listNumbers(frame.geometricBounds), i;
    for (i = 0; i < bounds.length; i++) if (Math.abs(current[i] - bounds[i]) > 0.001) throw Error('Text conversion changed frame geometry');
    // frame.contents may contain only visible text when the tiny former
    // equation frame overflows.  Full XML was verified in parentStory before
    // and after styling; recheck it there rather than comparing a clipped view.
    if (identity(frame.parent) !== parentKey) throw Error('Text frame parent changed');
    verifyTextResult(row.result);
}
function applyRow(row) {
    validateContext(row);
    // Size and modification time alone cannot detect a same-size source rewrite.
    var sourceNow = MTFormulaLabelFileDigest(new File(row.inputPath), row.stat.size);
    if (String(sourceNow).toLowerCase() !== String(row.sourceSHA256).toLowerCase())
        throw Error(text('The equation bytes changed before replacement.',
            'Байты исходной формулы изменились перед заменой.')); 
    if (row.cell && Number(row.cell.cellType) === Number(CellTypeEnum.GRAPHIC_TYPE_CELL)) {
        beginMutation(row);
        row.cell.convertCellType(CellTypeEnum.TEXT_TYPE_CELL, true);
        // Preserve-data conversion makes the existing page item inline. Its ID
        // must survive; never replace the whole cell contents blindly.
        row.frame = frameById(row.frameId);
        row.graphic = frameGraphic(row.frame, row.graphicId);
    }
    var anchor = anchorOf(row.frame);
    if (anchor && String(anchor.root.id) === String(row.frameId)) replaceAnchor(row, anchor);
    else replaceFrame(row); // Nested anchored groups retain ALL their siblings.
    trackResultPosition(row.result);
    results.push(row);
}
function verifyBatch() {
    ensureDocument();
    var i, row, phase = text('Verifying replacements', 'Проверка замен');
    for (i = 0; i < results.length; i++) {
        if (i % 64 === 0 && !advance(phase, i, results.length, '')) return;
        row = results[i]; verifyMathMLStyle(verifyTextResult(row.result));
        if (valid(row.graphic) && String(row.graphic.id) === String(row.graphicId))
            throw Error('Source graphic still exists after replacement: ' + row.graphicId);
        if (row.result.type === 'frame') row.overflow = row.result.frame.overflows === true;
        else row.overflow = optional(row.result.owner, 'overflows') === true;
    }
    // A click queued during the final DOM verification must still reach the
    // existing rollback path before main commits the undo transaction.
    advance(phase, results.length, results.length, '', true);
}
function applyPreparedBatch() {
    // InDesign's "Use Typographer's Quotes" option silently changes the ASCII
    // delimiters of XML attributes (U+0027/U+0022) into curly quotes on text
    // insertion. The resulting text is not valid MathML even though its length
    // is unchanged. Disable this document setting ONLY while inserting XML.
    // Always restore the user's setting, including on error/cancellation.
    var quotePrefs = targetDoc.textPreferences;
    var savedTypographersQuotes = quotePrefs.typographersQuotes;
    try {
        quotePrefs.typographersQuotes = false;
        if (quotePrefs.typographersQuotes !== false)
            throw Error('Cannot disable InDesign typographic quote substitution');
        var i;
        for (i = 0; i < ready.length; i++) {
            if (!advance(text('Replacing equations with MathML', 'Замена формул текстом MathML'), i,
                    ready.length, ready[i].sourceLabel)) return;
            // DO NOT catch-and-continue after mutation. One failed DOM operation
            // invalidates the named transaction; the caller owns its rollback.
            applyRow(ready[i]);
        }
        if (!advance(text('Verifying replacements', 'Проверка замен'), 0, results.length, '', true)) return;
        perfStep('verify_replacements');
        verifyBatch();
    } finally {
        quotePrefs.typographersQuotes = savedTypographersQuotes;
    }
}
// Undo may restore a formula with new DOM references. Resolve only this
// equation, by its original link or frame ID if the old graphic is stale.
function restoredGraphic(row) {
    var graphic = row.graphic, link, frame;
    if (valid(graphic) && String(graphic.id) === String(row.graphicId)) return graphic;
    try {
        link = targetDoc.links.itemByID(row.linkId);
        if (valid(link)) {
            graphic = link.parent;
            if (valid(graphic) && String(graphic.id) === String(row.graphicId)) return graphic;
        }
    } catch (ignoredLinkLookup) {}
    frame = row.frame;
    if (!valid(frame) || String(frame.id) !== String(row.frameId)) {
        try { frame = targetDoc.pageItems.itemByID(row.frameId); }
        catch (ignoredFrameLookup) { return null; }
    }
    if (!valid(frame) || String(frame.id) !== String(row.frameId)) return null;
    return frameGraphic(frame, row.graphicId);
}
function restoredSources() {
    var i, row, graphic, frame, link;
    for (i = 0; i < touchedRows.length; i++) {
        row = touchedRows[i]; graphic = restoredGraphic(row);
        if (!valid(graphic)) return false;
        frame = graphic.parent; link = graphic.itemLink;
        if (!valid(frame) || !valid(link) ||
            String(frame.id) !== String(row.frameId) || String(link.id) !== String(row.linkId) ||
            String(link.name) !== row.linkName || (link.status === LinkStatus.LINK_EMBEDDED) !== row.embedded ||
            identity(frame.parent) !== row.originalParent) return false;
        if (row.originalOwnerLength !== undefined) {
            var restoredOwner = textOwner(frame.parent);
            if ('text:' + identity(restoredOwner) !== row.orderKey ||
                restoredOwner.characters.length !== row.originalOwnerLength) return false;
        }
        if (row.cellId !== null && row.cellId !== undefined) {
            var restoredCell = graphicCellOf(frame);
            if (!valid(restoredCell) || String(restoredCell.id) !== String(row.cellId)) return false;
        }
        var restoredBounds = listNumbers(frame.geometricBounds), b;
        for (b = 0; b < row.frameBounds.length; b++) if (Math.abs(restoredBounds[b] - row.frameBounds[b]) > 0.001) return false;
    }
    return true;
}
function rollbackBatch() {
    ensureDocument();
    if (!mutationStarted) { rollbackConfirmed = true; return; }
    // Some host errors may already have reverted the transaction. Never undo
    // an unrelated user's action when our unique step is absent.
    var ownsStep = String(targetDoc.undoName) === transactionName;
    if (ownsStep) targetDoc.undo();
    if (!restoredSources()) {
        if (!ownsStep) throw Error(text('Owned undo step is unavailable; automatic rollback cannot be confirmed.',
            'Собственное действие Undo недоступно; автоматический откат не подтверждён.'));
        throw Error(text('Rollback verification failed; inspect the document before continuing.',
            'Проверка отката не пройдена; проверьте публикацию перед продолжением.'));
    }
    rollbackConfirmed = true;
    audit('WARNING', 'BATCH_ROLLED_BACK', targetDoc.name, 'Prepared=' + ready.length +
        '; Replaced=0; CheckedEquations=' + touchedRows.length);
}
function attemptRollback() {
    try {
        rollbackBatch();
    } catch (rollbackError) {
        rollbackFailure = errorInfo(rollbackError);
        // CS4 может потерять объект публикации, пока обрабатывается ошибка.
        // Тема записи вторична. Сохраняем причину отказа отката и исходную ошибку.
        audit('ERROR', 'ROLLBACK_FAILED', mtIsCS4 ? (optional(targetDoc, 'name') || '') :
            targetDoc.name, rollbackFailure);
    }
}
function removeTemporary(entry) {
    if (entry instanceof Folder) {
        var children = entry.getFiles(), i;
        for (i = 0; i < children.length; i++) removeTemporary(children[i]);
    }
    if (entry.exists && !entry.remove()) throw Error('Cannot remove temporary entry: ' + entry.fsName);
}
function cleanupTemporary() {
    var i;
    var keepTemporary = false;
    for (i = 0; i < temporaryDocuments.length; i++) {
        try {
            if (mtIsCS4) {
                var entry = temporaryDocuments[i];
                if (valid(entry.document)) {
                    requireCS4TemporaryDocument(entry.document, entry.instance);
                    entry.document.close(SaveOptions.NO);
                }
            } else {
                if (valid(temporaryDocuments[i])) temporaryDocuments[i].close(SaveOptions.NO);
            }
        } catch (closeError) {
            if (mtIsCS4) keepTemporary = true;
            audit('WARNING', 'CLOSE_TEMP_DOCUMENT', '', errorInfo(closeError));
            notes.push(errorInfo(closeError));
        }
    }
    if (mtIsCS4 && keepTemporary) {
        // Открытый временный документ может ссылаться на извлечённый файл.
        var retained = text('Temporary files retained: ', 'Временные файлы сохранены: ') + temporaryRoot.fsName;
        audit('WARNING', 'TEMP_CLEANUP', temporaryRoot.fsName, retained);
        notes.push(retained);
        return;
    }
    if (temporaryRoot && temporaryRoot.exists) {
        try { removeTemporary(temporaryRoot); }
        catch (cleanupError) { audit('WARNING', 'TEMP_CLEANUP', temporaryRoot.fsName, errorInfo(cleanupError)); notes.push(errorInfo(cleanupError)); }
    }
}
function commitLog() {
    var i, row;
    for (i = 0; i < results.length; i++) {
        row = results[i]; replaced++;
        if (row.status === 'simplified') simplified++;
        if (row.overflow) {
            overflowCount++;
            audit('WARNING', 'TEXT_OVERFLOW', row.sourceLabel, 'GraphicId=' + row.graphicId +
                '; Full MathML is stored; some text is overset; ' + row.wrapped);
        }
        // This is deliberately AFTER the transaction and final verification.
        audit('OK', 'REPLACED_WITH_MATHML', row.sourceLabel, 'GraphicId=' + row.graphicId + '; FrameId=' + row.frameId +
            '; LinkId=' + row.linkId + '; NativeRequestId=' + row.nativeRequestId + '; status=' + row.status +
            '; TemporaryPath=' + row.temporaryPath + '; Successfully replaced with ' + row.wrapped);
    }
}
function showReport() {
    var countKnown = committed || !mutationStarted || rollbackConfirmed;
    var report = text('Equation candidates: ', 'Кандидатов формул: ') + sourceCount + '\n' +
        (countKnown ? text('Replaced with MathML: ', 'Заменено на MathML: ') + replaced :
            text('The number of applied replacements could not be verified.',
                'Не удалось подтвердить число применённых замен.')) + '\n' +
        text('Skipped with errors: ', 'Пропущено с ошибками: ') + skipped;
    if (countKnown && sourceCount > replaced + skipped)
        report += '\n' + text('Not applied: ', 'Не применено: ') + (sourceCount - replaced - skipped);
    if (progress.cancelled()) report += '\n' + text('Cancelled by the user.', 'Остановлено пользователем.');
    if (simplified) report += '\n' + text('Converted with simplifications: ', 'Преобразовано с упрощениями: ') + simplified;
    if (overflowCount) report += '\n' + text('Text overflow warnings: ', 'Предупреждений о переполнении текста: ') + overflowCount;
    if (fatal) report += '\n\n' + MTUI.display(fatal);
    if (rollbackConfirmed && mutationStarted) report += '\n' + text('All replacements in this batch were rolled back.', 'Все замены этого пакета отменены.');
    if (rollbackFailure) report += '\n\n' + MTUI.display(rollbackFailure);
    if (notes.length) {
        report += '\n\n' + text('Details:', 'Подробности:');
        var i, budget = 10000;
        for (i = 0; i < notes.length && budget > 0; i++) {
            var line = MTUI.display(notes[i]);
            report += '\n\n' + line.substr(0, Math.min(line.length, budget)); budget -= line.length;
        }
        if (i < notes.length || budget < 0)
            report += '\n\n' + text('The details shown here were shortened.', 'Подробности в этом окне сокращены.');
    }
    var logPath = MTJournal.path();
    if (logPath) report += '\n\n' + text('Log: ', 'Журнал: ') + logPath;
    if (logFailed || MTJournal.failed()) report += '\n\n' + text('Some log records could not be written.', 'Не удалось записать часть записей журнала.');
    // Dialog matches the source scripts and keeps long diagnostics scrollable.
    var window = new Window('dialog', title);
    window.orientation = 'column'; window.alignChildren = ['fill', 'top'];
    var field = window.add('edittext', undefined, report, {multiline: true, readonly: true, scrolling: true});
    field.preferredSize = [700, 430];
    window.add('button', undefined, 'OK', {name: 'ok'});
    window.show();
}

function perfStep(nextPhase) {
    if (!perfEnabled) return;
    var now = new Date().getTime();
    if (perfPhase) perfFields.push(perfPhase + '_ms=' + Math.max(0, now - perfSince));
    perfSince = now;
    perfPhase = nextPhase;
}
function reportPerf() {
    if (!perfEnabled) return;
    perfStep('');
    var status = fatal || rollbackFailure ? 'FAILED' : progress.cancelled() ? 'CANCELLED' :
        !sourceCount ? 'EMPTY' : (skipped || simplified || overflowCount) ? 'PARTIAL' : 'SUCCESS';
    MTJournal.write('PERF', 'PERF_MATHTYPE2MATHML', '', 'status=' + status +
        '; total_ms=' + Math.max(0, perfSince - perfStarted) + '; selected=' + sourceCount +
        '; replaced=' + (rollbackFailure && !committed ? 'unknown' : replaced) + '; skipped=' + skipped +
        '; ' + perfFields.join('; '));
}
function main() {
    perfStep('collect_graphics');
    if (!targetDoc) throw Error(text('Open a document first.', 'Сначала откройте публикацию.'));
    ensureDocument();
    var i, graphic, row, key, seen = {};
    for (i = 0; i < settingsErrors.length; i++) throw settingsErrors[i];
    if (!advance(text('Collecting equation sources', 'Сбор исходных формул'), 0, 0, '', true)) return;
    var selection = list(app.selection);
    audit('BEGIN', 'COLLECT', targetDoc.name, 'Scope=' + (selection.length ? 'Selection' : 'Document'));
    var graphics = collectGraphics(selection);
    if (progress.cancelled()) return;
    perfStep('prepare_sources');
    for (i = 0; i < graphics.length; i++) {
        graphic = graphics[i]; key = '$' + identity(graphic);
        if (seen[key]) continue;
        seen[key] = true;
        if (!advance(text('Checking equation sources', 'Проверка исходных формул'), i, graphics.length, '')) return;
        var link = optional(graphic, 'itemLink');
        if (!valid(link) || !/^Eqn\d+\.(eps|wmf|gif)$/i.test(String(link.name))) continue;
        sourceCount++; row = null;
        try {
            row = snapshotRow(graphic);
            if (row.embedded) extractEmbedded(row, sourceCount);
            rows.push(row);
        } catch (prepareError) {
            if (prepareError && prepareError.mtInteractionFailure) throw prepareError;
            skip(row || {sourceLabel: String(optional(link, 'filePath') || link.name), graphicId: optional(graphic, 'id'),
                frameId: optional(optional(graphic, 'parent'), 'id')}, 'PREPARE_FAILED', prepareError);
        }
    }
    graphics = null; seen = null;
    perfStep('convert_mtef_to_latex');
    for (i = 0; i < rows.length; i++) {
        row = rows[i];
        if (!advance(text('Converting MTEF to MathML', 'Преобразование MTEF в MathML'), i, rows.length, row.sourceLabel)) return;
        convertBatch([row]);
    }
    perfStep('preflight');
    for (i = 0; i < rows.length; i++) if (rows[i].converted) {
        if (!advance(text('Checking text placement', 'Проверка размещения в тексте'), i, rows.length, rows[i].sourceLabel)) return;
        try { ready.push(preflight(rows[i])); }
        catch (contextError) { skip(rows[i], 'CONTEXT_CHANGED', contextError); }
    }
    // No live app.selection, document.currentSelection, or external callback is
    // consulted once preparation finishes. Each text container is independent.
    ready.sort(function(a, b) {
        // Outer text runs first. Later cell/footnote edits do not shift the
        // parent story's table/footnote markers or its inserted result ranges.
        if (a.orderDepth !== b.orderDepth) return a.orderDepth - b.orderDepth;
        if (a.orderKey < b.orderKey) return -1;
        if (a.orderKey > b.orderKey) return 1;
        return b.orderIndex - a.orderIndex;
    });
    audit('OK', 'PREPARED', targetDoc.name, 'Candidates=' + sourceCount + '; Ready=' + ready.length + '; Skipped=' + skipped);
    if (!ready.length || !advance(text('Replacing equations with MathML', 'Замена формул текстом MathML'),
            0, ready.length, '', true)) return;
    perfStep('apply_replacements');
    // The default style and its saved local setting are document setup. The
    // formula transaction can be undone without leaving a stale INI reference.
    latexStyle = prepareMathMLStyle();
    rememberPreference(app.scriptPreferences, 'enableRedraw', false);
    try {
        app.doScript(applyPreparedBatch, ScriptLanguage.JAVASCRIPT, [], UndoModes.ENTIRE_SCRIPT, transactionName);
    } catch (mutationError) {
        perfStep('rollback');
        attemptRollback();
        throw mutationError;
    }
    if (progress.cancelled()) {
        perfStep('rollback');
        attemptRollback();
        return;
    }
    committed = true;
    perfStep('commit_report');
    commitLog();
}

// MT-MATHTYPE2MATHML-ENTRY: tests may replace this final entry block in memory.
try {
    main();
} catch (error) {
    fatal = errorInfo(error);
    audit('ERROR', committed ? 'POST_COMMIT_ERROR' : 'RUN_FAILED', targetDoc ? optional(targetDoc, 'name') : '', fatal);
} finally {
    perfStep('restore_and_cleanup');
    restorePreferences();
    cleanupTemporary();
    progress.close();
    audit('END', 'RUN', targetDoc ? optional(targetDoc, 'name') : '', 'Committed=' + committed +
        '; Replaced=' + replaced + '; Skipped=' + skipped + '; Cancelled=' + progress.cancelled() + '; RollbackConfirmed=' + rollbackConfirmed);
    reportPerf();
    MTJournal.finish();
}
showReport();
})();
